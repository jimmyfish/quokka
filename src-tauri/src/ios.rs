//! iOS simulators through `xcrun simctl` (Xcode). Simulators share the Mac's loopback, so apps reach our ports
//! directly, and their sandbox is a folder on this disk, so the certificate exchange is a file write.
//! Physical iPhones need idb and usbmux port forwarding: not supported yet.

use std::process::Stdio;
use std::time::Duration;

use serde_json::Value;
use tokio::process::Command;

#[derive(Clone, Debug)]
pub struct Simulator {
    pub udid: String,
    pub name: String,
    pub runtime: String,
}

pub async fn xcrun_available() -> bool {
    std::path::Path::new("/usr/bin/xcrun").exists()
}

pub(crate) async fn simctl(args: &[&str], secs: u64) -> Result<Vec<u8>, String> {
    let fut = Command::new("/usr/bin/xcrun").arg("simctl").args(args).stdin(Stdio::null()).kill_on_drop(true).output();
    let out = tokio::time::timeout(Duration::from_secs(secs), fut)
        .await
        .map_err(|_| "xcrun simctl timed out".to_string())?
        .map_err(|e| format!("Could not run xcrun: {e}"))?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
    }
    Ok(out.stdout)
}

/// Booted simulators: `simctl list devices booted --json` is `{devices: {<runtime id>: [{udid, name, state}]}}`.
pub async fn booted() -> Result<Vec<Simulator>, String> {
    let out = simctl(&["list", "devices", "booted", "--json"], 20).await?;
    let v: Value = serde_json::from_slice(&out).map_err(|e| format!("simctl output: {e}"))?;
    let mut sims = Vec::new();
    if let Some(map) = v.get("devices").and_then(|d| d.as_object()) {
        for (runtime, list) in map {
            for d in list.as_array().into_iter().flatten() {
                if d.get("state").and_then(|s| s.as_str()) != Some("Booted") {
                    continue;
                }
                let (Some(udid), Some(name)) = (d.get("udid").and_then(|s| s.as_str()), d.get("name").and_then(|s| s.as_str())) else {
                    continue;
                };
                sims.push(Simulator { udid: udid.into(), name: name.into(), runtime: runtime_label(runtime) });
            }
        }
    }
    Ok(sims)
}

/// `com.apple.CoreSimulator.SimRuntime.iOS-18-2` to `iOS 18.2`.
fn runtime_label(id: &str) -> String {
    let tail = id.rsplit('.').next().unwrap_or(id);
    match tail.split_once('-') {
        Some((os, ver)) => format!("{os} {}", ver.replace('-', ".")),
        None => tail.to_string(),
    }
}

pub async fn screenshot(udid: &str) -> Result<Vec<u8>, String> {
    let dir = std::env::temp_dir().join(format!("quokka-shot-{}", std::process::id()));
    let _ = std::fs::create_dir_all(&dir);
    let file = dir.join(format!("{udid}.png"));
    let path = file.to_string_lossy().into_owned();
    simctl(&["io", udid, "screenshot", "--type=png", &path], 30).await?;
    let bytes = tokio::fs::read(&file).await.map_err(|e| format!("Could not read the screenshot: {e}"))?;
    let _ = tokio::fs::remove_file(&file).await;
    Ok(bytes)
}

/// The log stream of a simulator's apps (IOSBridge.startLogListener's arguments).
pub fn log_command(udid: &str) -> Command {
    let mut c = Command::new("/usr/bin/xcrun");
    c.args(["simctl", "spawn", udid, "log", "stream", "--style", "json", "--predicate", "senderImagePath contains \"Containers\"", "--debug", "--info"]);
    c.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null()).kill_on_drop(true);
    c
}

/// Splits `log stream --style json` output (a banner line, then one JSON array that never closes) into its
/// objects as they arrive.
#[derive(Default)]
pub struct JsonObjects {
    buf: String,
    depth: usize,
    in_str: bool,
    esc: bool,
    start: Option<usize>,
}

impl JsonObjects {
    pub fn push(&mut self, chunk: &str, mut out: impl FnMut(Value)) {
        let base = self.buf.len();
        self.buf.push_str(chunk);
        let bytes = self.buf.as_bytes().to_vec();
        let mut consumed = 0;
        for (i, &b) in bytes.iter().enumerate().skip(base) {
            if self.in_str {
                if self.esc {
                    self.esc = false;
                } else if b == b'\\' {
                    self.esc = true;
                } else if b == b'"' {
                    self.in_str = false;
                }
                continue;
            }
            match b {
                b'"' if self.depth > 0 => self.in_str = true,
                b'{' => {
                    if self.depth == 0 {
                        self.start = Some(i);
                    }
                    self.depth += 1;
                }
                b'}' if self.depth > 0 => {
                    self.depth -= 1;
                    if self.depth == 0 {
                        if let Some(s) = self.start.take() {
                            if let Ok(v) = serde_json::from_str(&self.buf[s..=i]) {
                                out(v);
                            }
                        }
                        consumed = i + 1;
                    }
                }
                _ => {}
            }
        }
        if self.depth == 0 {
            self.buf.clear();
        } else if let Some(s) = self.start {
            if s > 0 {
                self.buf.drain(..s);
                self.start = Some(0);
            }
        } else if consumed > 0 {
            self.buf.drain(..consumed);
        }
    }
}

/// One entry of the JSON log stream, read as iOSLogListener.parseJsonLogEntry does.
pub fn parse_entry(v: &Value) -> Option<(String, i64, i64, &'static str, String, String)> {
    let mut msg = v.get("eventMessage")?.as_str()?.to_string();
    let mut level = match v.get("messageType").and_then(|s| s.as_str()).unwrap_or("") {
        "Default" | "Debug" => "debug",
        "Info" => "info",
        "Error" => "error",
        "Fault" => "fatal",
        "Notice" => "verbose",
        _ => "unknown",
    };
    for (p, l) in [("[debug]", "debug"), ("[info]", "info"), ("[warn]", "warn"), ("[error]", "error")] {
        if let Some(rest) = msg.strip_prefix(p) {
            level = l;
            msg = rest.to_string();
            break;
        }
    }
    let tag = v.get("processImagePath").and_then(|s| s.as_str()).and_then(|p| p.rsplit('/').next()).unwrap_or("").to_string();
    let date = v.get("timestamp").and_then(|s| s.as_str()).unwrap_or("").to_string();
    let pid = v.get("processID").and_then(|n| n.as_i64()).unwrap_or(0);
    let tid = v.get("threadID").and_then(|n| n.as_i64()).unwrap_or(0);
    Some((date, pid, tid, level, tag, msg))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_the_stream() {
        let mut j = JsonObjects::default();
        let mut got = Vec::new();
        j.push("Filtering the log data using \"x\"\n[{\"eventMessage\":\"a }\",\"n\":{\"k\":1}}", |v| got.push(v));
        j.push(",{\"eventMessage\":\"b", |v| got.push(v));
        j.push("\\\"c\"}", |v| got.push(v));
        assert_eq!(got.len(), 2);
        assert_eq!(got[1]["eventMessage"], "b\"c");
    }

    #[test]
    fn labels_runtimes() {
        assert_eq!(runtime_label("com.apple.CoreSimulator.SimRuntime.iOS-18-2"), "iOS 18.2");
    }
}
