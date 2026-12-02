//! Physical iPhones over USB, without idb.
//!
//! - Ports. A debug build of FlipperKit on a real device (FlipperClient.mm, `start`) runs FKPortForwardingServer:
//!   the app connects to its own `127.0.0.1:9088/9089`, and the forwarder carries each connection over a PeerTalk
//!   channel it listens for on device ports `9078/9079` (older SDKs: `8088/8089` over `8078/8079`). We are the Mac
//!   end of that channel, as Flipper's PortForwardingMacApp (FKPortForwardingClient.m) is: connect to the channel
//!   port through usbmuxd, and for every pipe the device opens, open a TCP connection to our own server.
//! - Certificates. The app's sandbox is on the phone, so the exchange copies the files into its data container
//!   with `xcrun devicectl device copy to` (Xcode 15 or later). The app must be development-signed.
//!
//! usbmuxd speaks plist messages behind a 16-byte little-endian header (PTUSBHub.m). PeerTalk frames have a
//! 16-byte big-endian header (PTProtocol.m).

use std::collections::HashMap;
use std::process::Stdio;
use std::sync::Mutex;
use std::time::Duration;

use plist::{Dictionary, Value};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpStream, UnixStream};
use tokio::process::Command;
use tokio::sync::mpsc;
use tauri::async_runtime::JoinHandle;
use tokio::task::JoinSet;

use crate::certs;
use crate::core::CoreRef;

const USBMUXD: &str = "/var/run/usbmuxd";
const PLIST_PROTOCOL: u32 = 1;
const PLIST_MESSAGE: u32 = 8;

const PT_VERSION: u32 = 1;
const OPEN_PIPE: u32 = 201;
const WRITE_TO_PIPE: u32 = 202;
const CLOSE_PIPE: u32 = 203;
/// FKPortForwardingServer sends what one socket read returns; anything near this is a broken stream.
const MAX_FRAME: u32 = 64 * 1024 * 1024;

const RETRY: Duration = Duration::from_secs(1);

/// Which side of our server a device channel port leads to. Flipper forwards both pairs the SDKs have used.
#[derive(Clone, Copy)]
enum Role {
    Secure,
    Insecure,
}
const CHANNELS: [(u16, Role); 4] = [(9078, Role::Secure), (9079, Role::Insecure), (8078, Role::Secure), (8079, Role::Insecure)];

/// USB-attached iPhones, by usbmuxd device id: their UDID.
static ATTACHED: Mutex<Option<HashMap<u64, String>>> = Mutex::new(None);

/// The usbmuxd device id of a USB-attached iPhone, by UDID.
pub(crate) fn device_id(udid: &str) -> Option<u64> {
    ATTACHED.lock().ok()?.as_ref()?.iter().find(|(_, u)| u.as_str() == udid).map(|(id, _)| *id)
}

fn attached_udids() -> Vec<String> {
    let mut v: Vec<String> = ATTACHED.lock().ok().and_then(|m| m.as_ref().map(|m| m.values().cloned().collect())).unwrap_or_default();
    v.sort();
    v.dedup();
    v
}

// ---------------- usbmuxd ----------------

async fn send_plist(s: &mut UnixStream, tag: u32, msg: Dictionary) -> Result<(), String> {
    let mut body = Vec::new();
    Value::Dictionary(msg).to_writer_xml(&mut body).map_err(|e| format!("usbmuxd message: {e}"))?;
    let mut pkt = Vec::with_capacity(16 + body.len());
    for n in [16 + body.len() as u32, PLIST_PROTOCOL, PLIST_MESSAGE, tag] {
        pkt.extend_from_slice(&n.to_le_bytes());
    }
    pkt.extend_from_slice(&body);
    s.write_all(&pkt).await.map_err(|e| format!("usbmuxd: {e}"))
}

async fn recv_plist(s: &mut UnixStream) -> Result<Dictionary, String> {
    let mut head = [0u8; 16];
    s.read_exact(&mut head).await.map_err(|e| format!("usbmuxd: {e}"))?;
    let size = u32::from_le_bytes([head[0], head[1], head[2], head[3]]);
    if !(16..=MAX_FRAME).contains(&size) {
        return Err(format!("usbmuxd sent a packet of {size} bytes"));
    }
    let mut body = vec![0u8; size as usize - 16];
    s.read_exact(&mut body).await.map_err(|e| format!("usbmuxd: {e}"))?;
    Value::from_reader(std::io::Cursor::new(body))
        .map_err(|e| format!("usbmuxd reply: {e}"))?
        .into_dictionary()
        .ok_or_else(|| "usbmuxd reply is not a dictionary".to_string())
}

fn request(kind: &str) -> Dictionary {
    let mut d = Dictionary::new();
    d.insert("MessageType".into(), kind.into());
    d.insert("ProgName".into(), "quokka".into());
    d.insert("ClientVersionString".into(), "quokka".into());
    d
}

/// A usbmuxd `Result`: 0 is OK (1 bad command, 2 bad device, 3 connection refused, 6 bad version).
fn result_code(d: &Dictionary) -> Option<u64> {
    d.get("Number").and_then(|n| n.as_unsigned_integer())
}

/// A raw byte stream to `port` on the device: usbmuxd's `Connect`, after which the socket is the tunnel.
pub(crate) async fn connect(device_id: u64, port: u16) -> Result<UnixStream, String> {
    let mut s = UnixStream::connect(USBMUXD).await.map_err(|e| format!("usbmuxd: {e}"))?;
    let mut msg = request("Connect");
    msg.insert("DeviceID".into(), Value::Integer(device_id.into()));
    // the port in network byte order, read as a little-endian integer
    msg.insert("PortNumber".into(), Value::Integer((port.swap_bytes() as u64).into()));
    send_plist(&mut s, 1, msg).await?;
    let reply = recv_plist(&mut s).await?;
    match result_code(&reply) {
        Some(0) => Ok(s),
        Some(3) => Err("refused".into()),
        Some(n) => Err(format!("usbmuxd Connect failed ({n})")),
        None => Err("usbmuxd Connect: no result".into()),
    }
}

/// Watches usbmuxd for iPhones plugged in over USB and keeps a tunnel to each. Reconnects to usbmuxd if it
/// restarts. Wi-Fi-paired devices are left out: the forwarder is meant for a cable.
pub fn start(core: CoreRef) {
    tauri::async_runtime::spawn(async move {
        let mut said_missing = false;
        loop {
            match listen(&core).await {
                Ok(()) => {}
                Err(e) if !said_missing => {
                    said_missing = true;
                    core.record("warning", "", "", "iOS", format!("Cannot watch for iPhones over USB: {e}"));
                }
                Err(_) => {}
            }
            if let Ok(mut m) = ATTACHED.lock() {
                *m = None;
            }
            tokio::time::sleep(Duration::from_secs(5)).await;
        }
    });
}

async fn listen(core: &CoreRef) -> Result<(), String> {
    let mut s = UnixStream::connect(USBMUXD).await.map_err(|e| format!("{USBMUXD}: {e}"))?;
    send_plist(&mut s, 1, request("Listen")).await?;
    let reply = recv_plist(&mut s).await?;
    if result_code(&reply) != Some(0) {
        return Err(format!("usbmuxd Listen failed ({:?})", result_code(&reply)));
    }
    if let Ok(mut m) = ATTACHED.lock() {
        *m = Some(HashMap::new());
    }
    let mut tunnels: HashMap<u64, Vec<JoinHandle<()>>> = HashMap::new();
    let out = loop {
        let msg = match recv_plist(&mut s).await {
            Ok(m) => m,
            Err(e) => break Err(e),
        };
        let id = msg.get("DeviceID").and_then(|n| n.as_unsigned_integer());
        match (msg.get("MessageType").and_then(|t| t.as_string()), id) {
            (Some("Attached"), Some(id)) => {
                let props = msg.get("Properties").and_then(|p| p.as_dictionary());
                let usb = props.and_then(|p| p.get("ConnectionType")).and_then(|c| c.as_string()) == Some("USB");
                let Some(udid) = props.and_then(|p| p.get("SerialNumber")).and_then(|u| u.as_string()).map(str::to_string) else { continue };
                if !usb || tunnels.contains_key(&id) {
                    continue;
                }
                if let Ok(mut m) = ATTACHED.lock() {
                    m.get_or_insert_with(HashMap::new).insert(id, udid.clone());
                }
                core.record("info", "", &udid, "iOS", "iPhone connected over USB");
                // a device of its own, so pages that need no app (UI Automator) are there before any app connects
                core.upsert_device(crate::core::DeviceInfo {
                    serial: udid.clone(),
                    title: "iPhone".into(),
                    os: "iOS".into(),
                    kind: "physical".into(),
                    state: "connected".into(),
                    detail: "Connected over USB".into(),
                });
                {
                    let (core, udid) = (core.clone(), udid.clone());
                    tauri::async_runtime::spawn(async move {
                        if let Some(name) = device_name(&udid).await {
                            if let Some(mut d) = core.device(&udid) {
                                d.title = name;
                                core.upsert_device(d);
                            }
                        }
                    });
                }
                let handles = CHANNELS.iter().map(|&(port, role)| tauri::async_runtime::spawn(tunnel(core.clone(), id, udid.clone(), port, role))).collect();
                tunnels.insert(id, handles);
            }
            (Some("Detached"), Some(id)) => {
                for h in tunnels.remove(&id).into_iter().flatten() {
                    h.abort();
                }
                let udid = ATTACHED.lock().ok().and_then(|mut m| m.as_mut().and_then(|m| m.remove(&id)));
                if let Some(udid) = udid {
                    core.record("info", "", &udid, "iOS", "iPhone disconnected");
                    crate::wda::stop(&udid);
                    // apps still listed on it keep a stand-in device until they go too
                    if core.clients().iter().any(|c| c.device_id == udid) {
                        if let Some(mut d) = core.device(&udid) {
                            d.kind = "dummy".into();
                            d.detail = "Known through a connected app".into();
                            core.upsert_device(d);
                        }
                    } else {
                        core.remove_device(&udid);
                    }
                }
            }
            _ => {}
        }
    };
    for h in tunnels.into_values().flatten() {
        h.abort();
    }
    out
}

// ---------------- the PeerTalk channel ----------------

fn frame(kind: u32, tag: u32, payload: &[u8]) -> Vec<u8> {
    let mut f = Vec::with_capacity(16 + payload.len());
    for n in [PT_VERSION, kind, tag, payload.len() as u32] {
        f.extend_from_slice(&n.to_be_bytes());
    }
    f.extend_from_slice(payload);
    f
}

/// Keeps the channel to one device port open while the phone is attached: the app opens its forwarder when it
/// starts, so until then the device refuses and we try again.
async fn tunnel(core: CoreRef, device_id: u64, udid: String, port: u16, role: Role) {
    loop {
        if core.settings().enable_ios {
            if let Ok(s) = connect(device_id, port).await {
                let local = match role {
                    Role::Secure => core.settings().secure_port,
                    Role::Insecure => core.settings().insecure_port,
                };
                core.record("info", "", &udid, "iOS", format!("Forwarding the app's port {} to {local} over USB", port + 10));
                carry(s, local).await;
            }
        }
        tokio::time::sleep(RETRY).await;
    }
}

/// One channel, until either end closes it: the device opens, writes to and closes numbered pipes.
async fn carry(s: UnixStream, local: u16) {
    let (mut rd, mut wr) = s.into_split();
    let (ftx, mut frx) = mpsc::unbounded_channel::<Vec<u8>>();
    let mut pipes: HashMap<u32, mpsc::UnboundedSender<Vec<u8>>> = HashMap::new();
    let mut tasks = JoinSet::new();
    tasks.spawn(async move {
        while let Some(f) = frx.recv().await {
            if wr.write_all(&f).await.is_err() {
                break;
            }
        }
    });
    loop {
        let mut head = [0u8; 16];
        if rd.read_exact(&mut head).await.is_err() {
            break;
        }
        let word = |i: usize| u32::from_be_bytes([head[i], head[i + 1], head[i + 2], head[i + 3]]);
        let (version, kind, tag, size) = (word(0), word(4), word(8), word(12));
        if version != PT_VERSION || size > MAX_FRAME {
            break;
        }
        let mut payload = vec![0u8; size as usize];
        if rd.read_exact(&mut payload).await.is_err() {
            break;
        }
        match kind {
            OPEN_PIPE => {
                let (tx, rx) = mpsc::unbounded_channel();
                pipes.insert(tag, tx);
                tasks.spawn(pipe(tag, rx, ftx.clone(), local));
            }
            WRITE_TO_PIPE => {
                if let Some(tx) = pipes.get(&tag) {
                    let _ = tx.send(payload);
                }
            }
            // dropping the sender lets the pipe finish writing, then close our side
            CLOSE_PIPE => {
                pipes.remove(&tag);
            }
            _ => {}
        }
    }
    tasks.abort_all();
}

/// One app connection: device bytes to our server, and our server's bytes back as frames with the pipe's tag.
async fn pipe(tag: u32, mut from_device: mpsc::UnboundedReceiver<Vec<u8>>, to_device: mpsc::UnboundedSender<Vec<u8>>, local: u16) {
    let Ok(tcp) = TcpStream::connect(("127.0.0.1", local)).await else {
        let _ = to_device.send(frame(CLOSE_PIPE, tag, &[]));
        return;
    };
    let _ = tcp.set_nodelay(true);
    let (mut r, mut w) = tcp.into_split();
    let up = async {
        let mut buf = vec![0u8; 64 * 1024];
        loop {
            match r.read(&mut buf).await {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    if to_device.send(frame(WRITE_TO_PIPE, tag, &buf[..n])).is_err() {
                        return;
                    }
                }
            }
        }
        let _ = to_device.send(frame(CLOSE_PIPE, tag, &[]));
    };
    let down = async {
        while let Some(d) = from_device.recv().await {
            if w.write_all(&d).await.is_err() {
                break;
            }
        }
        let _ = w.shutdown().await;
    };
    tokio::join!(up, down);
}

// ---------------- certificate exchange ----------------

/// The part of an on-device sandbox path inside the app's data container:
/// `/var/mobile/Containers/Data/Application/<uuid>/Documents/x/` is `Documents/x/`
/// (Flipper's getRelativePathInAppContainer).
fn container_path(dest: &str) -> Result<String, String> {
    let rest = dest.split_once("/Application/").map(|(_, r)| r).ok_or_else(|| format!("Path didn't match expected pattern: {dest}"))?;
    let rel = rest.split_once('/').map(|(_, r)| r).unwrap_or("");
    if rel.split('/').any(|p| p == "..") {
        return Err(format!("Disallowed destination: {dest}"));
    }
    Ok(rel.to_string())
}

/// The name the owner gave the iPhone ("Jimmy's iPhone"), from `devicectl list devices`; None without Xcode 15.
async fn device_name(udid: &str) -> Option<String> {
    let out = std::env::temp_dir().join(format!("quokka-devices-{}.json", std::process::id()));
    let out_s = out.to_string_lossy().to_string();
    devicectl(&["list", "devices", "--json-output", &out_s]).await.ok()?;
    let text = std::fs::read_to_string(&out).ok();
    let _ = std::fs::remove_file(&out);
    let v: serde_json::Value = serde_json::from_str(&text?).ok()?;
    v["result"]["devices"].as_array()?.iter().find(|d| d["hardwareProperties"]["udid"].as_str() == Some(udid)).and_then(|d| d["deviceProperties"]["name"].as_str()).map(str::to_string)
}

async fn devicectl(args: &[&str]) -> Result<(), String> {
    let fut = Command::new("/usr/bin/xcrun").arg("devicectl").args(args).stdin(Stdio::null()).kill_on_drop(true).output();
    let out = tokio::time::timeout(Duration::from_secs(60), fut)
        .await
        .map_err(|_| "xcrun devicectl timed out".to_string())?
        .map_err(|e| format!("Could not run xcrun: {e}"))?;
    if out.status.success() {
        return Ok(());
    }
    let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
    if err.contains("unable to find utility") {
        return Err("xcrun devicectl not found: physical iPhones need Xcode 15 or later, not only the Command Line Tools".into());
    }
    Err(format!("devicectl: {err}"))
}

fn copy_args<'a>(dir: &'a str, udid: &'a str, bundle: &'a str, source: &'a str, destination: &'a str) -> [&'a str; 13] {
    [
        "device", "copy", dir, "--device", udid, "--domain-type", "appDataContainer", "--domain-identifier", bundle, "--source", source, "--destination", destination,
    ]
}

fn scratch_dir() -> Result<std::path::PathBuf, String> {
    let dir = std::env::temp_dir().join(format!("quokka-iphone-{}-{}", std::process::id(), crate::core::now_ms()));
    std::fs::create_dir_all(&dir).map_err(|e| format!("Could not create {}: {e}", dir.display()))?;
    Ok(dir)
}

/// The attached iPhone whose copy of the app holds this CSR: the only one, or the one whose `app.csr` matches.
async fn device_with_csr(bundle: &str, rel: &str, csr: &str) -> Result<String, String> {
    let udids = attached_udids();
    match udids.len() {
        0 => return Err("No iPhone is connected over USB. Plug it in, unlock it and trust this Mac.".into()),
        1 => return Ok(udids[0].clone()),
        _ => {}
    }
    let dir = scratch_dir()?;
    let want = certs::sanitize(csr);
    let src = format!("{rel}{}", certs::CSR_FILE);
    let mut found = None;
    let mut first_err = None;
    for udid in &udids {
        let local = dir.join(format!("{udid}.csr"));
        let local_s = local.to_string_lossy().into_owned();
        match devicectl(&copy_args("from", udid, bundle, &src, &local_s)).await {
            Ok(()) => {
                if tokio::fs::read_to_string(&local).await.map(|t| certs::sanitize(&t) == want).unwrap_or(false) {
                    found = Some(udid.clone());
                    break;
                }
            }
            Err(e) => {
                first_err.get_or_insert(e);
            }
        }
    }
    let _ = tokio::fs::remove_dir_all(&dir).await;
    found.ok_or_else(|| first_err.unwrap_or_else(|| format!("No matching device found for app: {bundle}")))
}

/// Puts the CA and the app's certificate in its sandbox on the phone. Returns the phone's UDID, the device id
/// the app uses from now on.
pub async fn deliver(bundle: &str, dest: &str, csr: &str, ca: &str, cert: &str) -> Result<String, String> {
    let rel = container_path(dest)?;
    let udid = device_with_csr(bundle, &rel, csr).await?;
    let dir = scratch_dir()?;
    let mut res = Ok(());
    for (name, text) in [(certs::DEVICE_CA_FILE, ca), (certs::DEVICE_CLIENT_CERT_FILE, cert)] {
        let local = dir.join(name);
        if let Err(e) = tokio::fs::write(&local, text).await {
            res = Err(format!("Could not write {}: {e}", local.display()));
            break;
        }
        let local_s = local.to_string_lossy().into_owned();
        let to = format!("{rel}{name}");
        if let Err(e) = devicectl(&copy_args("to", &udid, bundle, &local_s, &to)).await {
            res = Err(e);
            break;
        }
    }
    let _ = tokio::fs::remove_dir_all(&dir).await;
    res.map(|_| udid)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_path_inside_the_container() {
        assert_eq!(container_path("/var/mobile/Containers/Data/Application/0A1B-2C/Documents/sonar/").unwrap(), "Documents/sonar/");
        assert!(container_path("/tmp/x/").is_err());
        assert!(container_path("/var/mobile/Containers/Data/Application/0A1B/../../etc/").is_err());
    }

    #[test]
    fn frames_are_big_endian() {
        assert_eq!(frame(WRITE_TO_PIPE, 7, b"hi"), [0, 0, 0, 1, 0, 0, 0, 202, 0, 0, 0, 7, 0, 0, 0, 2, b'h', b'i']);
    }
}
