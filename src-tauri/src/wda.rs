//! WebDriverAgent (WDA), the XCTest runner Appium's XCUITest driver puts on an iPhone: the UI Automator page reads
//! the screen's accessibility tree (`GET /source`, XCUIElementType XML, as Appium Inspector shows it) and a
//! screenshot (`GET /screenshot`) from it, with no SDK in the app.
//!
//! - Reaching it. WDA serves HTTP on port 8100. On a physical iPhone the port is reached through usbmuxd (iphone.rs
//!   `connect`), as `iproxy` would; a simulator shares the Mac's loopback, so it is `127.0.0.1:8100`.
//! - Starting it. Testers who run Appium already have WDA built and signed for their phone: xcodebuild left a
//!   `WebDriverAgentRunner_iphoneos….xctestrun` in DerivedData. `xcodebuild test-without-building` with that file
//!   starts the runner again with no build and no signing. It keeps running until stopped (or quokka quits).

use std::collections::HashMap;
use std::path::PathBuf;
use std::process::Stdio;
use std::sync::Mutex;
use std::time::{Duration, SystemTime};

use serde_json::Value;
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};
use tokio::process::{Child, Command};

pub const PORT: u16 = 8100;

/// Where the device is: its UDID, and whether it is a simulator (loopback) or a phone (usbmuxd).
pub struct Target<'a> {
    pub udid: &'a str,
    pub simulator: bool,
}

// ---------------- HTTP, by hand: one request per connection ----------------

async fn exchange<S: AsyncRead + AsyncWrite + Unpin>(mut s: S, method: &str, path: &str, body: Option<&str>) -> Result<Vec<u8>, String> {
    let body = body.unwrap_or("");
    let head = format!(
        "{method} {path} HTTP/1.1\r\nHost: localhost:{PORT}\r\nAccept: application/json\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body.len()
    );
    s.write_all(head.as_bytes()).await.map_err(|e| format!("WebDriverAgent: {e}"))?;
    s.write_all(body.as_bytes()).await.map_err(|e| format!("WebDriverAgent: {e}"))?;
    let mut out = Vec::new();
    s.read_to_end(&mut out).await.map_err(|e| format!("WebDriverAgent: {e}"))?;
    Ok(out)
}

/// The body of an HTTP/1.1 response, de-chunked; the status code beside it.
fn parse_response(raw: &[u8]) -> Result<(u16, Vec<u8>), String> {
    let split = raw.windows(4).position(|w| w == b"\r\n\r\n").ok_or("WebDriverAgent sent no HTTP response")?;
    let head = String::from_utf8_lossy(&raw[..split]);
    let status = head.split_whitespace().nth(1).and_then(|c| c.parse().ok()).ok_or("WebDriverAgent sent a bad status line")?;
    let mut body = raw[split + 4..].to_vec();
    if head.lines().any(|l| l.to_ascii_lowercase().starts_with("transfer-encoding:") && l.to_ascii_lowercase().contains("chunked")) {
        let mut plain = Vec::new();
        let mut at = 0;
        while let Some(end) = body[at..].windows(2).position(|w| w == b"\r\n") {
            let size = usize::from_str_radix(String::from_utf8_lossy(&body[at..at + end]).split(';').next().unwrap_or("").trim(), 16).map_err(|_| "WebDriverAgent sent a bad chunk")?;
            at += end + 2;
            if size == 0 || at + size > body.len() {
                break;
            }
            plain.extend_from_slice(&body[at..at + size]);
            at += size + 2;
        }
        body = plain;
    }
    Ok((status, body))
}

/// One call to WDA; its JSON `value`, or WDA's own error message.
pub async fn call(t: &Target<'_>, method: &str, path: &str, body: Option<&str>, secs: u64) -> Result<Value, String> {
    let fut = async {
        if t.simulator {
            let s = tokio::net::TcpStream::connect(("127.0.0.1", PORT)).await.map_err(|_| NOT_RUNNING.to_string())?;
            exchange(s, method, path, body).await
        } else {
            #[cfg(target_os = "macos")]
            {
                let id = crate::iphone::device_id(t.udid).ok_or("The iPhone is not connected over USB")?;
                let s = crate::iphone::connect(id, PORT).await.map_err(|e| if e == "refused" { NOT_RUNNING.to_string() } else { e })?;
                exchange(s, method, path, body).await
            }
            #[cfg(not(target_os = "macos"))]
            Err::<Vec<u8>, String>("iPhones need macOS".into())
        }
    };
    let raw = tokio::time::timeout(Duration::from_secs(secs), fut).await.map_err(|_| format!("WebDriverAgent did not answer {path} in {secs} s"))??;
    let (status, body) = parse_response(&raw)?;
    let v: Value = serde_json::from_slice(&body).map_err(|_| format!("WebDriverAgent answered {path} with HTTP {status} and no JSON"))?;
    let value = v.get("value").cloned().unwrap_or(Value::Null);
    if status >= 400 || value.get("error").is_some() {
        let msg = value.get("message").and_then(|m| m.as_str()).or_else(|| value.get("error").and_then(|m| m.as_str())).unwrap_or("error");
        return Err(format!("WebDriverAgent: {}", msg.lines().next().unwrap_or(msg)));
    }
    Ok(value)
}

pub const NOT_RUNNING: &str = "WebDriverAgent is not running on this device";

/// The screen's accessibility tree, as XML.
pub async fn source(t: &Target<'_>) -> Result<String, String> {
    let v = call(t, "GET", "/source?format=xml", None, 60).await?;
    v.as_str().map(str::to_string).ok_or_else(|| "WebDriverAgent sent no page source".into())
}

/// A PNG of the screen, base64.
pub async fn screenshot(t: &Target<'_>) -> Result<String, String> {
    let v = call(t, "GET", "/screenshot", None, 30).await?;
    v.as_str().map(|s| s.replace(['\n', '\r'], "")).ok_or_else(|| "WebDriverAgent sent no screenshot".into())
}

// ---------------- starting the runner ----------------

/// Runners quokka started, by UDID.
static RUNNERS: Mutex<Option<HashMap<String, Child>>> = Mutex::new(None);

/// The newest WebDriverAgentRunner .xctestrun xcodebuild left in DerivedData, for a phone or a simulator.
pub fn find_xctestrun(simulator: bool) -> Option<PathBuf> {
    let root = dirs_home()?.join("Library/Developer/Xcode/DerivedData");
    let want = if simulator { "iphonesimulator" } else { "iphoneos" };
    let mut best: Option<(SystemTime, PathBuf)> = None;
    for dd in std::fs::read_dir(root).ok()?.flatten() {
        let products = dd.path().join("Build/Products");
        let Ok(files) = std::fs::read_dir(&products) else { continue };
        for f in files.flatten() {
            let name = f.file_name().to_string_lossy().to_string();
            if !(name.starts_with("WebDriverAgentRunner") && name.contains(want) && name.ends_with(".xctestrun")) {
                continue;
            }
            let at = f.metadata().and_then(|m| m.modified()).unwrap_or(SystemTime::UNIX_EPOCH);
            if best.as_ref().map_or(true, |(t, _)| at > *t) {
                best = Some((at, f.path()));
            }
        }
    }
    best.map(|(_, p)| p)
}

fn dirs_home() -> Option<PathBuf> {
    std::env::var_os("HOME").map(PathBuf::from)
}

/// Starts WDA from Appium's earlier build and waits until it answers. Returns at once if it already does.
pub async fn start(t: &Target<'_>) -> Result<(), String> {
    if call(t, "GET", "/status", None, 5).await.is_ok() {
        return Ok(());
    }
    let xctestrun = find_xctestrun(t.simulator).ok_or(
        "No WebDriverAgent build found in Xcode's DerivedData. Run one Appium session on this device first (it builds and signs WebDriverAgent), then try again.",
    )?;
    if !std::path::Path::new("/usr/bin/xcodebuild").exists() {
        return Err("Starting WebDriverAgent needs Xcode".into());
    }
    stop(t.udid);
    let mut child = Command::new("/usr/bin/xcodebuild")
        .arg("test-without-building")
        .arg("-xctestrun")
        .arg(&xctestrun)
        .arg("-destination")
        .arg(format!("id={}", t.udid))
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(|e| format!("Could not run xcodebuild: {e}"))?;
    // keep the last lines it prints, to say why if it stops
    let tail = std::sync::Arc::new(Mutex::new(Vec::<String>::new()));
    for pipe in [child.stdout.take().map(|p| Box::new(p) as Box<dyn AsyncRead + Unpin + Send>), child.stderr.take().map(|p| Box::new(p) as Box<dyn AsyncRead + Unpin + Send>)].into_iter().flatten() {
        let tail = tail.clone();
        tauri::async_runtime::spawn(async move {
            use tokio::io::AsyncBufReadExt;
            let mut lines = tokio::io::BufReader::new(pipe).lines();
            while let Ok(Some(l)) = lines.next_line().await {
                if let Ok(mut t) = tail.lock() {
                    t.push(l);
                    let n = t.len();
                    if n > 40 {
                        t.drain(..n - 40);
                    }
                }
            }
        });
    }
    if let Ok(mut r) = RUNNERS.lock() {
        r.get_or_insert_with(HashMap::new).insert(t.udid.to_string(), child);
    }
    for _ in 0..90 {
        tokio::time::sleep(Duration::from_secs(1)).await;
        if call(t, "GET", "/status", None, 3).await.is_ok() {
            return Ok(());
        }
        let exited = RUNNERS.lock().ok().and_then(|mut r| r.as_mut().and_then(|m| m.get_mut(t.udid)).map(|c| matches!(c.try_wait(), Ok(Some(_))))).unwrap_or(true);
        if exited {
            let lines = tail.lock().map(|t| t.clone()).unwrap_or_default();
            let why = lines.iter().rev().find(|l| l.contains("error") || l.contains("Error") || l.contains("failed")).or(lines.last()).cloned().unwrap_or_default();
            stop(t.udid);
            return Err(if why.is_empty() { "xcodebuild stopped before WebDriverAgent answered".into() } else { format!("xcodebuild: {}", why.trim()) });
        }
    }
    stop(t.udid);
    Err("WebDriverAgent did not answer within 90 s. Unlock the iPhone and trust the developer in Settings, then try again.".into())
}

/// Stops a runner quokka started for this device.
pub fn stop(udid: &str) {
    if let Some(mut c) = RUNNERS.lock().ok().and_then(|mut r| r.as_mut().and_then(|m| m.remove(udid))) {
        let _ = c.start_kill();
    }
}

/// Stops every runner quokka started, when it quits.
pub fn stop_all() {
    if let Some(m) = RUNNERS.lock().ok().and_then(|mut r| r.take()) {
        for (_, mut c) in m {
            let _ = c.start_kill();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plain_body() {
        let raw = b"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: 13\r\n\r\n{\"value\":\"x\"}";
        let (s, b) = parse_response(raw).unwrap();
        assert_eq!(s, 200);
        assert_eq!(b, b"{\"value\":\"x\"}");
    }

    #[test]
    fn chunked_body() {
        let raw = b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n5\r\n{\"val\r\n8\r\nue\":\"x\"}\r\n0\r\n\r\n";
        let (_, b) = parse_response(raw).unwrap();
        assert_eq!(b, b"{\"value\":\"x\"}");
    }

    #[tokio::test]
    async fn over_a_socket() {
        // a fake WDA on a loopback port answers /source the way the real one does
        let l = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = l.local_addr().unwrap().port();
        tokio::spawn(async move {
            let (mut s, _) = l.accept().await.unwrap();
            let mut buf = [0u8; 1024];
            let n = s.read(&mut buf).await.unwrap();
            assert!(String::from_utf8_lossy(&buf[..n]).starts_with("GET /source?format=xml HTTP/1.1\r\n"));
            let body = r#"{"value":"<?xml version=\"1.0\"?><XCUIElementTypeApplication name=\"Sample\"/>","sessionId":null}"#;
            s.write_all(format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{body}", body.len()).as_bytes()).await.unwrap();
        });
        let s = tokio::net::TcpStream::connect(("127.0.0.1", port)).await.unwrap();
        let raw = exchange(s, "GET", "/source?format=xml", None).await.unwrap();
        let (_, b) = parse_response(&raw).unwrap();
        let v: Value = serde_json::from_slice(&b).unwrap();
        assert!(v["value"].as_str().unwrap().contains("XCUIElementTypeApplication"));
    }
}
