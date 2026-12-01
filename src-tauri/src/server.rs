//! The two servers FlipperKit apps connect to, with the wire protocol of Flipper's flipper-server
//! (ServerWebSocket.tsx, SecureServerWebSocket.tsx, ServerController.tsx):
//!
//! - insecure (default 9089), plain WebSocket: the certificate exchange only. The app connects with
//!   `?os=&device=&device_id=unknown&app=&app_id=&sdk_version=&medium=` and sends
//!   `{method: "signCertificate", csr, destination, medium, logs, timestamp}`. We sign the CSR, put
//!   `sonarCA.crt` and `device.crt` in its sandbox at `destination`, and answer `{deviceId}`.
//!   It then sends `signCertificateAck` and closes.
//! - secure (default 9088), WebSocket over TLS with a client certificate our CA signed. The same query plus
//!   `csr` (base64) and `csr_path`. From here on it's JSON both ways: our calls `{id, method, params}`,
//!   its answers `{id, success|error}`, and its own `{method: "execute", params: {api, method, params}}`.
//!
//! Both listen on loopback only: apps reach them through `adb reverse`, the simulator's shared loopback, or
//! the USB tunnel to a physical iPhone (src/iphone.rs). Flipper listens on every interface; nothing on the
//! network needs these ports.

use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;

use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use tokio::io::{AsyncRead, AsyncWrite};
use tokio::net::TcpListener;
use tokio::sync::mpsc;
use tokio_tungstenite::tungstenite::handshake::server::{Request, Response};
use tokio_tungstenite::tungstenite::protocol::WebSocketConfig;
use tokio_tungstenite::tungstenite::Message;

use crate::certs::{self, Authority};
use crate::core::{now_ms, ClientConn, ClientInfo, ClientMessage, CoreRef};
use crate::{adb, paths};

#[derive(Clone, Debug)]
pub struct ClientQuery {
    pub os: String,
    pub device: String,
    pub device_id: String,
    pub app: String,
    pub app_id: Option<String>,
    pub sdk_version: Option<i64>,
    pub medium: String,
    pub csr: Option<String>,
    pub csr_path: Option<String>,
}

fn pct_decode(s: &str, plus_is_space: bool) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        match b[i] {
            b'%' if i + 2 < b.len() => {
                let hex = std::str::from_utf8(&b[i + 1..i + 3]).ok().and_then(|h| u8::from_str_radix(h, 16).ok());
                match hex {
                    Some(v) => {
                        out.push(v);
                        i += 3;
                        continue;
                    }
                    None => out.push(b'%'),
                }
            }
            b'+' if plus_is_space => out.push(b' '),
            c => out.push(c),
        }
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Reads the connection query as Node's querystring did for Flipper. `csr` is base64 the SDK did not
/// URL-escape, so its `+` stays a `+`.
pub fn parse_query(q: &str, secure: bool) -> Result<ClientQuery, String> {
    let mut m: HashMap<String, String> = HashMap::new();
    for pair in q.split('&') {
        let (k, v) = pair.split_once('=').unwrap_or((pair, ""));
        let key = pct_decode(k, true);
        let val = pct_decode(v, key != "csr");
        m.entry(key).or_insert(val);
    }
    let need = |k: &str| m.get(k).cloned().ok_or_else(|| format!("The connection query has no {k}"));
    let os = need("os")?;
    if !["Android", "iOS", "MacOS", "Metro", "Windows"].contains(&os.as_str()) {
        return Err(format!("Unsupported OS: {os}"));
    }
    let medium = match m.get("medium").map(|s| s.trim()) {
        None | Some("") | Some("1") => "FS_ACCESS",
        Some("2") => "WWW",
        Some("3") => "NONE",
        Some(x) => return Err(format!("Unsupported exchange medium: {x}")),
    };
    let csr = if secure {
        m.get("csr").and_then(|c| {
            use base64::Engine;
            let clean: String = c.chars().filter(|ch| !ch.is_whitespace()).collect();
            base64::engine::general_purpose::STANDARD.decode(clean.as_bytes()).ok().map(|b| String::from_utf8_lossy(&b).into_owned())
        })
    } else {
        None
    };
    Ok(ClientQuery {
        os,
        device: need("device")?,
        device_id: need("device_id")?,
        app: need("app")?,
        app_id: m.get("app_id").cloned(),
        sdk_version: m.get("sdk_version").and_then(|s| s.parse().ok()),
        medium: medium.into(),
        csr,
        csr_path: if secure { m.get("csr_path").cloned() } else { None },
    })
}

/// JavaScript's `escape()`, which Flipper's buildClientId applies to the app name.
fn js_escape(s: &str) -> String {
    let mut out = String::new();
    for ch in s.chars() {
        let c = ch as u32;
        if ch.is_ascii_alphanumeric() || "@*_+-./".contains(ch) {
            out.push(ch);
        } else if c < 256 {
            out.push_str(&format!("%{c:02X}"));
        } else {
            let mut buf = [0u16; 2];
            for u in ch.encode_utf16(&mut buf) {
                out.push_str(&format!("%u{:04X}", u));
            }
        }
    }
    out
}

/// `app#os#device#device_id`, Flipper's client id.
pub fn client_id(app: &str, os: &str, device: &str, device_id: &str) -> String {
    format!("{}#{os}#{device}#{device_id}", js_escape(app))
}

/// Old Android SDKs (< 3) name the app as they please; Flipper marks them so the swap is understood.
fn app_name(q: &ClientQuery) -> String {
    if q.os == "Android" && q.sdk_version.unwrap_or(0) < 3 {
        format!("{} (Outdated SDK)", q.app)
    } else {
        q.app.clone()
    }
}

fn ws_config() -> WebSocketConfig {
    // apps send big frames (layout snapshots, response bodies): no limit, as Flipper (2^53 - 1)
    WebSocketConfig::default().max_message_size(None).max_frame_size(None)
}

async fn bind(port: u16) -> Result<Vec<TcpListener>, String> {
    let mut out = Vec::new();
    let v4: SocketAddr = ([127, 0, 0, 1], port).into();
    out.push(TcpListener::bind(v4).await.map_err(|e| format!("Port {port}: {e}"))?);
    // "localhost" may resolve to ::1 first; take it too when the system has it
    let v6: SocketAddr = (std::net::Ipv6Addr::LOCALHOST, port).into();
    if let Ok(l) = TcpListener::bind(v6).await {
        out.push(l);
    }
    Ok(out)
}

/// Loads the CA and starts both servers. Errors (a port in use: Flipper still running?) land in the status.
pub async fn start(core: CoreRef) {
    let s = core.settings();
    {
        let mut st = core.status.lock().unwrap();
        st.insecure_port = s.insecure_port;
        st.secure_port = s.secure_port;
        st.certs_dir = paths::certs_dir().map(|p| p.to_string_lossy().into_owned()).unwrap_or_default();
    }
    match tokio::task::spawn_blocking(Authority::load_or_create).await.map_err(|e| e.to_string()).and_then(|r| r) {
        Ok(a) => {
            core.status.lock().unwrap().ca_expires = a.ca_not_after;
            *core.authority.write().unwrap() = Some(Arc::new(a));
        }
        Err(e) => {
            core.status.lock().unwrap().errors.push(format!("Certificates: {e}"));
            emit_status(&core);
            return;
        }
    }
    let mut ok = true;
    match bind(s.insecure_port).await {
        Ok(ls) => {
            for l in ls {
                tauri::async_runtime::spawn(accept_insecure(core.clone(), l));
            }
        }
        Err(e) => {
            ok = false;
            core.status.lock().unwrap().errors.push(format!("{e}. Is Flipper or another quokka running?"));
        }
    }
    match bind(s.secure_port).await {
        Ok(ls) => {
            for l in ls {
                tauri::async_runtime::spawn(accept_secure(core.clone(), l));
            }
        }
        Err(e) => {
            ok = false;
            core.status.lock().unwrap().errors.push(format!("{e}. Is Flipper or another quokka running?"));
        }
    }
    core.status.lock().unwrap().listening = ok;
    core.record("info", "", "", "", format!("Listening on {} (certificate exchange) and {} (secure)", s.insecure_port, s.secure_port));
    emit_status(&core);
}

pub fn emit_status(core: &CoreRef) {
    use tauri::Emitter;
    let st = core.status.lock().map(|s| s.clone()).unwrap_or_default();
    let _ = core.app.emit("server:status", st);
}

/// Accepts the WebSocket upgrade and keeps the request's query string.
async fn upgrade<S: AsyncRead + AsyncWrite + Unpin>(stream: S) -> Result<(tokio_tungstenite::WebSocketStream<S>, String), String> {
    let mut query = String::new();
    let cb = |req: &Request, resp: Response| {
        query = req.uri().query().unwrap_or("").to_string();
        Ok(resp)
    };
    let ws = tokio_tungstenite::accept_hdr_async_with_config(stream, cb, Some(ws_config())).await.map_err(|e| e.to_string())?;
    Ok((ws, query))
}

// ---------------- insecure: certificate exchange ----------------

async fn accept_insecure(core: CoreRef, listener: TcpListener) {
    loop {
        let Ok((tcp, _)) = listener.accept().await else { continue };
        let core = core.clone();
        tauri::async_runtime::spawn(async move {
            let Ok((ws, query)) = upgrade(tcp).await else { return };
            let q = match parse_query(&query, false) {
                Ok(q) => q,
                // not a Flipper client (or a broken one): close without noise
                Err(_) => return,
            };
            core.record("info", &q.app, &q.device, &q.os, format!("Certificate exchange connection ({}, medium {})", q.os, q.medium));
            let (mut sink, mut stream) = ws.split();
            while let Some(Ok(msg)) = stream.next().await {
                let text = match msg {
                    Message::Text(t) => t.to_string(),
                    Message::Binary(b) => String::from_utf8_lossy(&b).into_owned(),
                    Message::Close(_) => break,
                    _ => continue,
                };
                let Ok(v) = serde_json::from_str::<Value>(&text) else { continue };
                match v.get("method").and_then(|m| m.as_str()) {
                    Some("signCertificate") => {
                        device_logs(&core, &q, v.get("logs"));
                        if let Some(ts) = v.get("timestamp").and_then(|t| t.as_i64()) {
                            let skew = (now_ms() as i64 - ts).abs();
                            if skew > 24 * 3600 * 1000 {
                                core.record("warning", &q.app, &q.device, &q.os, "The device clock is more than a day off. Check its date and time settings.");
                            }
                        }
                        let csr = v.get("csr").and_then(|c| c.as_str()).unwrap_or("");
                        let dest = v.get("destination").and_then(|c| c.as_str()).unwrap_or("");
                        let reply = match process_csr(&core, &q, csr, dest).await {
                            Ok(device_id) => {
                                core.record("info", &q.app, &q.device, &q.os, format!("Certificates delivered. Device id: '{device_id}'"));
                                json!({ "deviceId": device_id })
                            }
                            Err(e) => {
                                core.record("error", &q.app, &q.device, &q.os, format!("Certificate exchange failed: {e}"));
                                json!({})
                            }
                        };
                        if sink.send(Message::text(reply.to_string())).await.is_err() {
                            break;
                        }
                    }
                    Some("signCertificateAck") => {
                        device_logs(&core, &q, v.get("logs"));
                        let has = v.get("hasRequiredFiles").and_then(|b| b.as_bool());
                        let is_err = v.get("isError").and_then(|b| b.as_bool()).unwrap_or(false);
                        let level = if is_err || has == Some(false) { "warning" } else { "info" };
                        let msg = match (is_err, has) {
                            (true, _) => "The app could not use the certificates".to_string(),
                            (_, Some(false)) => "The app says certificate files are missing after the exchange".to_string(),
                            _ => "The app has its certificates; it will now connect securely".to_string(),
                        };
                        core.record(level, &q.app, &q.device, &q.os, msg);
                    }
                    _ => {}
                }
            }
        });
    }
}

/// The SDK's own connection log, sent with the exchange: lines of `<ms>:<info|warning|error>:<text>`.
fn device_logs(core: &CoreRef, q: &ClientQuery, logs: Option<&Value>) {
    let Some(arr) = logs.and_then(|l| l.as_array()) else { return };
    // only the tail: the SDK resends everything since launch
    for l in arr.iter().rev().take(20).collect::<Vec<_>>().into_iter().rev() {
        let Some(s) = l.as_str() else { continue };
        let mut parts = s.splitn(3, ':');
        let (_, lvl, text) = (parts.next(), parts.next(), parts.next());
        let level = match lvl {
            Some("error") => "error",
            Some("warning") => "warning",
            _ => "info",
        };
        core.record(level, &q.app, &q.device, &q.os, format!("[app] {}", text.unwrap_or(s)));
    }
}

/// Signs the CSR and puts the CA and the app's certificate where it asked; returns the device id the app
/// must use from now on (CertificateProvider.processCertificateSigningRequest).
async fn process_csr(core: &CoreRef, q: &ClientQuery, csr: &str, dest: &str) -> Result<String, String> {
    if q.medium != "FS_ACCESS" {
        return Err(format!("Exchange medium {} is not supported; quokka writes certificates to the app's sandbox (FS_ACCESS)", q.medium));
    }
    let auth = core.authority().ok_or("The certificate authority is not ready")?;
    let csr = certs::sanitize(csr);
    let (app, client_cert) = auth.sign_csr(&csr)?;
    core.record("info", &q.app, &q.device, &q.os, format!("Signed a certificate for {app}"));
    match q.os.as_str() {
        "Android" => {
            let adb = crate::core::adb_path(core).ok_or("adb not found: quokka needs it to reach the app's sandbox")?;
            let serials: Vec<String> = adb::devices(&adb).await?.into_iter().filter(|d| d.state == "device").map(|d| d.serial).collect();
            let serial = adb::device_with_csr(&adb, &serials, &app, dest, &csr).await?;
            adb::push(&adb, &serial, &app, &format!("{dest}{}", certs::DEVICE_CA_FILE), &auth.ca_pem).await?;
            adb::push(&adb, &serial, &app, &format!("{dest}{}", certs::DEVICE_CLIENT_CERT_FILE), &client_cert).await?;
            Ok(serial)
        }
        "iOS" => {
            // a simulator's sandbox is a folder on this Mac: .../CoreSimulator/Devices/<udid>/data/Containers/...
            let sim = dest.split("/Devices/").nth(1).and_then(|r| r.split('/').next()).filter(|u| !u.is_empty());
            if let Some(udid) = sim {
                write_local(dest, &auth.ca_pem, &client_cert).await?;
                return Ok(udid.to_string());
            }
            // otherwise it is on a phone, reached over USB
            #[cfg(target_os = "macos")]
            return crate::iphone::deliver(&app, dest, &csr, &auth.ca_pem, &client_cert).await;
            #[cfg(not(target_os = "macos"))]
            Err("Physical iPhones need a Mac".into())
        }
        "MacOS" | "Windows" => {
            write_local(dest, &auth.ca_pem, &client_cert).await?;
            Ok(String::new())
        }
        os => Err(format!("{os} does not support the certificate exchange")),
    }
}

async fn write_local(dest: &str, ca: &str, cert: &str) -> Result<(), String> {
    if dest.contains("..") {
        return Err(format!("Disallowed destination: {dest}"));
    }
    let dir = std::path::PathBuf::from(dest);
    if !dir.is_absolute() {
        return Err(format!("Destination is not an absolute path: {dest}"));
    }
    tokio::fs::create_dir_all(&dir).await.map_err(|e| format!("Could not create {dest}: {e}"))?;
    tokio::fs::write(dir.join(certs::DEVICE_CA_FILE), ca).await.map_err(|e| format!("Could not write the CA certificate: {e}"))?;
    tokio::fs::write(dir.join(certs::DEVICE_CLIENT_CERT_FILE), cert).await.map_err(|e| format!("Could not write the client certificate: {e}"))
}

// ---------------- secure: the app connection ----------------

async fn accept_secure(core: CoreRef, listener: TcpListener) {
    loop {
        let Ok((tcp, peer)) = listener.accept().await else { continue };
        let core = core.clone();
        tauri::async_runtime::spawn(async move {
            let Some(auth) = core.authority() else { return };
            let acceptor = tokio_rustls::TlsAcceptor::from(auth.server.clone());
            let tls = match tokio::time::timeout(Duration::from_secs(15), acceptor.accept(tcp)).await {
                Ok(Ok(s)) => s,
                Ok(Err(e)) => {
                    core.record(
                        "warning",
                        "",
                        "",
                        "",
                        format!("TLS handshake from {peer} failed: {e}. An app with certificates from Flipper or an older quokka CA redoes the exchange after two failures."),
                    );
                    return;
                }
                Err(_) => return,
            };
            let Ok((ws, query)) = upgrade(tls).await else { return };
            let q = match parse_query(&query, true) {
                Ok(q) => q,
                Err(e) => {
                    core.record("warning", "", "", "", format!("Secure connection rejected: {e}"));
                    return;
                }
            };
            serve_client(core, ws, q).await;
        });
    }
}

async fn serve_client<S: AsyncRead + AsyncWrite + Unpin + Send + 'static>(core: CoreRef, ws: tokio_tungstenite::WebSocketStream<S>, mut q: ClientQuery) {
    let settings = core.settings();
    if (q.os == "Android" && !settings.enable_android) || (q.os == "iOS" && !settings.enable_ios) {
        core.record("error", &q.app, &q.device, &q.os, format!("Refused: {} support is turned off in Settings", q.os));
        return;
    }
    // Android emulators can change serial between runs: find the device by the CSR it keeps (addConnection)
    if q.os == "Android" {
        if let (Some(csr), Some(path)) = (q.csr.clone(), q.csr_path.clone()) {
            if core.device(&q.device_id).is_none() {
                if let (Some(adb), Ok(app)) = (crate::core::adb_path(&core), certs::csr_app_id(&csr)) {
                    let serials: Vec<String> = core.devices().into_iter().filter(|d| d.os == "Android" && d.state == "device").map(|d| d.serial).collect();
                    if let Ok(serial) = adb::device_with_csr(&adb, &serials, &app, &path, &csr).await {
                        core.record("info", &q.app, &q.device, &q.os, format!("Found {app} on {serial} by its certificate"));
                        q.device_id = serial;
                    }
                }
            }
        }
    }
    let app = app_name(&q);
    let id = client_id(&app, &q.os, &q.device, &q.device_id);
    core.ensure_dummy_device(&q.device_id, &q.device, &q.os);

    let (tx, mut rx) = mpsc::unbounded_channel::<String>();
    let seq = core.next_seq();
    let conn = Arc::new(ClientConn::new(
        ClientInfo {
            id: id.clone(),
            app: app.clone(),
            app_id: q.app_id.clone(),
            os: q.os.clone(),
            device: q.device.clone(),
            device_id: q.device_id.clone(),
            sdk_version: q.sdk_version,
            medium: q.medium.clone(),
            plugins: vec![],
            background_plugins: vec![],
            ready: false,
            connected_at: now_ms(),
        },
        tx,
        seq,
    ));
    core.add_client(conn.clone());
    core.record("info", &app, &q.device, &q.os, format!("Connected securely as {id}"));

    let (mut sink, mut stream) = ws.split();
    let writer = tauri::async_runtime::spawn(async move {
        while let Some(text) = rx.recv().await {
            if text.is_empty() {
                // replaced by a newer connection from the same app
                let _ = sink.send(Message::Close(None)).await;
                break;
            }
            if sink.send(Message::text(text)).await.is_err() {
                break;
            }
        }
    });

    {
        let core = core.clone();
        let conn = conn.clone();
        tauri::async_runtime::spawn(async move { core.load_plugins(conn).await });
    }

    while let Some(msg) = stream.next().await {
        let text = match msg {
            Ok(Message::Text(t)) => t.to_string(),
            Ok(Message::Binary(b)) => String::from_utf8_lossy(&b).into_owned(),
            Ok(Message::Close(_)) | Err(_) => break,
            Ok(_) => continue,
        };
        let Ok(v) = serde_json::from_str::<Value>(&text) else {
            core.record("warning", &app, &q.device, &q.os, "The app sent a message that is not JSON");
            continue;
        };
        if let Some(mid) = v.get("id").and_then(|i| i.as_u64()) {
            conn.resolve(mid, &v);
            continue;
        }
        if let Some(err) = v.get("error").filter(|e| !e.is_null()) {
            use tauri::Emitter;
            let _ = core.app.emit("client:error", json!({ "client": id, "error": err, "at": now_ms() }));
            continue;
        }
        match v.get("method").and_then(|m| m.as_str()) {
            Some("execute") => {
                let p = v.get("params").cloned().unwrap_or(Value::Null);
                let api = p.get("api").and_then(|s| s.as_str()).unwrap_or("").to_string();
                let method = p.get("method").and_then(|s| s.as_str()).unwrap_or("").to_string();
                let params = p.get("params").cloned().unwrap_or(Value::Null);
                core.push_message(ClientMessage { client: id.clone(), api, method, params, at: now_ms(), bytes: text.len() });
            }
            Some("refreshPlugins") => {
                let core = core.clone();
                let conn = conn.clone();
                tauri::async_runtime::spawn(async move { core.load_plugins(conn).await });
            }
            _ => {}
        }
    }
    writer.abort();
    core.remove_client(&id, seq);
    core.record("info", &app, &q.device, &q.os, "Disconnected");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_queries_like_node() {
        let q = parse_query("os=Android&device=Pixel+7&device_id=emulator-5554&app=My%20App&sdk_version=4&medium=1&csr=PD4+&csr_path=%2Fdata%2F", true).unwrap();
        assert_eq!(q.device, "Pixel 7");
        assert_eq!(q.app, "My App");
        assert_eq!(q.sdk_version, Some(4));
        assert_eq!(q.medium, "FS_ACCESS");
        assert_eq!(q.csr_path.as_deref(), Some("/data/"));
        assert_eq!(q.csr.as_deref(), Some("<>>"));
        assert!(parse_query("os=Linux&device=a&device_id=b&app=c", false).is_err());
        assert!(parse_query("os=iOS&device=a&app=c", false).is_err());
    }

    #[test]
    fn builds_flipper_client_ids() {
        assert_eq!(client_id("My App", "Android", "Pixel", "emu-1"), "My%20App#Android#Pixel#emu-1");
        assert_eq!(client_id("Ünï", "iOS", "d", ""), "%DCn%EF#iOS#d#");
    }
}
