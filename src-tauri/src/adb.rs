//! adb, as a command line tool (Flipper talks to the adb server through adbkit; the CLI does the same work
//! and needs no protocol code here). A Finder-launched app has no shell PATH, so adb is looked for in the
//! usual SDK folders and Homebrew before PATH.

use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::Duration;

use tokio::process::Command;

use crate::certs;

const ADB: &str = if cfg!(windows) { "adb.exe" } else { "adb" };

/// An adb command. On Windows it gets no console window: the app is a GUI program, so each adb call
/// would otherwise flash one, and device discovery calls adb every few seconds.
pub fn command(adb: &Path) -> Command {
    #[allow(unused_mut)]
    let mut c = Command::new(adb);
    #[cfg(windows)]
    {
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        c.creation_flags(CREATE_NO_WINDOW);
    }
    c
}

pub fn find(configured: &str) -> Option<PathBuf> {
    let mut cands: Vec<PathBuf> = Vec::new();
    if !configured.trim().is_empty() {
        cands.push(PathBuf::from(configured.trim()));
    }
    for var in ["ANDROID_HOME", "ANDROID_SDK_ROOT"] {
        if let Some(v) = std::env::var_os(var) {
            cands.push(PathBuf::from(v).join("platform-tools").join(ADB));
        }
    }
    // Android Studio's default SDK folder on Windows
    #[cfg(windows)]
    if let Some(v) = std::env::var_os("LOCALAPPDATA") {
        cands.push(PathBuf::from(v).join("Android").join("Sdk").join("platform-tools").join(ADB));
    }
    if let Some(home) = crate::paths::home_dir() {
        cands.push(home.join("Library/Android/sdk/platform-tools").join(ADB));
        cands.push(home.join("Android/Sdk/platform-tools").join(ADB));
    }
    #[cfg(unix)]
    {
        cands.push("/opt/homebrew/bin/adb".into());
        cands.push("/usr/local/bin/adb".into());
    }
    if let Some(path) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&path) {
            cands.push(dir.join(ADB));
        }
    }
    cands.into_iter().find(|p| is_executable(p))
}

fn is_executable(p: &Path) -> bool {
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::metadata(p).map(|m| m.is_file() && m.permissions().mode() & 0o111 != 0).unwrap_or(false)
    }
    #[cfg(not(unix))]
    {
        p.is_file()
    }
}

/// Runs adb with a deadline; stdout as bytes, or stderr as the error.
pub async fn run_raw(adb: &Path, args: &[&str], secs: u64) -> Result<Vec<u8>, String> {
    let fut = command(adb).args(args).stdin(Stdio::null()).kill_on_drop(true).output();
    let out = tokio::time::timeout(Duration::from_secs(secs), fut)
        .await
        .map_err(|_| format!("adb {} timed out", args.join(" ")))?
        .map_err(|e| format!("Could not run adb: {e}"))?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(if err.is_empty() { format!("adb {} failed", args.join(" ")) } else { err });
    }
    Ok(out.stdout)
}

pub async fn run(adb: &Path, args: &[&str]) -> Result<String, String> {
    run_raw(adb, args, 20).await.map(|b| String::from_utf8_lossy(&b).into_owned())
}

#[derive(Clone, Debug)]
pub struct AdbDevice {
    pub serial: String,
    /// "device", "offline", "unauthorized", ...
    pub state: String,
    pub model: Option<String>,
}

/// `adb devices -l`: one line per device, `serial  state  key:value ...`.
pub async fn devices(adb: &Path) -> Result<Vec<AdbDevice>, String> {
    let out = run(adb, &["devices", "-l"]).await?;
    Ok(parse_devices(&out))
}

fn parse_devices(out: &str) -> Vec<AdbDevice> {
    out.lines()
        .filter(|l| !l.starts_with("List of devices") && !l.starts_with('*') && !l.trim().is_empty())
        .filter_map(|l| {
            let mut parts = l.split_whitespace();
            let serial = parts.next()?.to_string();
            let state = parts.next()?.to_string();
            let model = parts.find_map(|p| p.strip_prefix("model:")).map(|m| m.replace('_', " "));
            Some(AdbDevice { serial, state, model })
        })
        .collect()
}

/// Makes the device's localhost:port reach ours, so the app connects as if quokka were on the phone.
pub async fn reverse(adb: &Path, serial: &str, port: u16) -> Result<(), String> {
    let spec = format!("tcp:{port}");
    run(adb, &["-s", serial, "reverse", &spec, &spec]).await.map(|_| ())
}

pub async fn shell(adb: &Path, serial: &str, cmd: &str) -> Result<String, String> {
    run(adb, &["-s", serial, "shell", cmd]).await
}

/// The Developer options overlays drawn by the device's renderer: (name, system property, value when on, value when off).
/// `adb shell` may set `debug.*` properties without root.
const OVERLAYS: [(&str, &str, &str, &str); 3] = [
    ("overdraw", "debug.hwui.overdraw", "show", "false"),
    ("gpuBars", "debug.hwui.profile", "visual_bars", "false"),
    ("layoutBounds", "debug.layout", "true", "false"),
];

/// Asks every running app to reread the system properties (IBinder.SYSPROPS_TRANSACTION, `_SPR`), as the
/// Developer options screen does, so an overlay turns on or off without restarting the app.
const POKE_APPS: &str = "service call activity 1599295570 > /dev/null 2>&1";

/// Which overlays are on, by name.
pub async fn overlays(adb: &Path, serial: &str) -> Result<std::collections::BTreeMap<String, bool>, String> {
    let cmd = OVERLAYS.iter().map(|(_, prop, _, _)| format!("getprop {prop}; echo .")).collect::<Vec<_>>().join("; ");
    let out = shell(adb, serial, &cmd).await?;
    Ok(parse_overlays(&out))
}

fn parse_overlays(out: &str) -> std::collections::BTreeMap<String, bool> {
    // each value is followed by a "." line, so an unset property (an empty line) keeps its place
    let mut vals = Vec::new();
    let mut cur = "";
    for line in out.lines().map(str::trim) {
        if line == "." {
            vals.push(cur);
            cur = "";
        } else if !line.is_empty() {
            cur = line;
        }
    }
    OVERLAYS.iter().zip(vals.into_iter().chain(std::iter::repeat(""))).map(|((name, _, on, _), v)| (name.to_string(), v == *on)).collect()
}

/// Turns one overlay on or off and returns them all.
pub async fn set_overlay(adb: &Path, serial: &str, name: &str, on: bool) -> Result<std::collections::BTreeMap<String, bool>, String> {
    let (_, prop, v_on, v_off) = OVERLAYS.iter().find(|(n, ..)| *n == name).ok_or_else(|| format!("No overlay named {name:?}"))?;
    shell(adb, serial, &format!("setprop {prop} {}; {POKE_APPS}", if on { v_on } else { v_off })).await?;
    overlays(adb, serial).await
}

pub async fn screenshot(adb: &Path, serial: &str) -> Result<Vec<u8>, String> {
    let png = run_raw(adb, &["-s", serial, "exec-out", "screencap", "-p"], 20).await?;
    if png.len() < 8 || &png[1..4] != b"PNG" {
        return Err("The device did not return a PNG screenshot".into());
    }
    Ok(png)
}

/// Where `ui_dump` has uiautomator write the screen's hierarchy, with a number of its own per dump so two quokka
/// windows never read or delete each other's file; removed before and after.
fn ui_dump_path() -> String {
    static N: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
    format!("/data/local/tmp/quokka-ui-{}-{}.xml", std::process::id(), N.fetch_add(1, std::sync::atomic::Ordering::Relaxed))
}

/// One dump at a time per device: Android lets a single UiAutomation connect, and a second `uiautomator dump`
/// started while one runs dies with `IllegalStateException: UiAutomationService … already registered!` (and leaves a
/// FATAL EXCEPTION in logcat).
fn dump_lock(serial: &str) -> std::sync::Arc<tokio::sync::Mutex<()>> {
    static LOCKS: std::sync::OnceLock<std::sync::Mutex<std::collections::HashMap<String, std::sync::Arc<tokio::sync::Mutex<()>>>>> = std::sync::OnceLock::new();
    let mut map = LOCKS.get_or_init(Default::default).lock().unwrap_or_else(|e| e.into_inner());
    map.entry(serial.to_string()).or_default().clone()
}

/// The accessibility tree of whatever is on screen, as `uiautomator dump` writes it: the XML Appium's UiAutomator2
/// driver reads too. Needs no SDK in the app. uiautomator prints its errors (`ERROR: could not get idle state.`) on
/// stdout and still exits 0, so a reply without the XML is the error.
pub async fn ui_dump(adb: &Path, serial: &str) -> Result<String, String> {
    let lock = dump_lock(serial);
    let _one = lock.lock().await;
    let f = ui_dump_path();
    let script = format!("rm -f {f}; uiautomator dump {f} 2>&1; cat {f} 2>/dev/null; rm -f {f}");
    // the last dump's connection can take a moment to go away; anything else holding UiAutomation (an Appium
    // session, Android Studio's inspector) keeps it, so give up after a few tries and say who to stop
    for attempt in 0..3 {
        if attempt > 0 {
            tokio::time::sleep(Duration::from_millis(700)).await;
        }
        // adb hands exec-out's arguments to the device shell as one line, so the script goes as is
        let out = run_raw(adb, &["-s", serial, "exec-out", &script], 30).await?;
        let text = String::from_utf8_lossy(&out);
        if let Some(at) = text.find("<?xml").or_else(|| text.find("<hierarchy")) {
            return Ok(text[at..].trim_end().to_string());
        }
        let msg = text.lines().map(str::trim).find(|l| !l.is_empty() && !l.starts_with("UI hierchary dumped")).unwrap_or("");
        // a crash on connect ("already registered") or no file at all: the connection was busy, try again
        if text.contains("already registered") || msg.is_empty() {
            continue;
        }
        return Err(msg.to_string());
    }
    Err("Another tool holds UI automation on this device (an Appium session or Android Studio's inspector). Stop it, then try again.".into())
}

#[derive(Debug)]
pub enum RunAsError {
    /// run-as refused (not debuggable, not an app, no permission): `su` may still work on a rooted device
    Refused(String),
    Other(String),
}

impl std::fmt::Display for RunAsError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            RunAsError::Refused(m) | RunAsError::Other(m) => f.write_str(m),
        }
    }
}

/// `echo '<command>' | <runner>`, the same shell line Flipper sends (androidContainerUtility.tsx), and the
/// same reading of run-as's complaints.
async fn exec_with(adb: &Path, serial: &str, app: &str, command: &str, runner: &str) -> Result<String, RunAsError> {
    let out = shell(adb, serial, &format!("echo '{command}' | {runner}")).await.map_err(RunAsError::Other)?;
    let low = out.to_lowercase();
    if out.contains("not an application") {
        return Err(RunAsError::Refused(format!(
            "Android package {app} is not an application. Either run adb as root or add an <application> tag to AndroidManifest.xml"
        )));
    }
    if out.contains("debuggable") {
        return Err(RunAsError::Refused(format!(
            "Android app {app} is not debuggable. Add android:debuggable=\"true\" to the application section of AndroidManifest.xml"
        )));
    }
    if low.contains("not permitted") {
        return Err(RunAsError::Other(format!("This device ({serial}) does not support adb shell run-as")));
    }
    if low.contains("permission denied") {
        return Err(RunAsError::Refused("No permission to run-as the application. Either run adb as root or allow running as app".into()));
    }
    Ok(out)
}

async fn exec_as_app(adb: &Path, serial: &str, app: &str, command: &str) -> Result<String, String> {
    match exec_with(adb, serial, app, command, &format!("run-as '{app}'")).await {
        Ok(v) => Ok(v),
        // rooted device: run the command directly
        Err(RunAsError::Refused(m)) => exec_with(adb, serial, app, command, "su").await.map_err(|_| m),
        Err(RunAsError::Other(m)) => Err(m),
    }
}

fn check_args(app: &str, path: &str) -> Result<(), String> {
    if !certs::valid_app_name(app) {
        return Err(format!("Disallowed run-as user: {app}"));
    }
    if path.contains('\'') {
        return Err(format!("The file path contains a single quote, which adb shell can't pass safely: {path}"));
    }
    Ok(())
}

/// Reads a file from the app's sandbox.
pub async fn pull(adb: &Path, serial: &str, app: &str, path: &str) -> Result<String, String> {
    check_args(app, path)?;
    exec_as_app(adb, serial, app, &format!("cat '{path}'")).await
}

/// Writes a text file (a PEM certificate) into the app's sandbox.
pub async fn push(adb: &Path, serial: &str, app: &str, path: &str, contents: &str) -> Result<(), String> {
    check_args(app, path)?;
    if contents.contains('"') || contents.contains('\'') {
        return Err("The file content contains quotes, which adb shell can't pass safely".into());
    }
    exec_as_app(adb, serial, app, &format!("echo \"{contents}\" > '{path}' && chmod 644 '{path}'")).await.map(|_| ())
}

/// Which connected device made this CSR: the one whose `<dir>app.csr` matches it
/// (AndroidCertificateProvider.getTargetDeviceId).
pub async fn device_with_csr(adb: &Path, serials: &[String], app: &str, dir: &str, csr: &str) -> Result<String, String> {
    if serials.is_empty() {
        return Err("No Android devices found through adb".into());
    }
    let want = certs::sanitize(csr);
    let path = format!("{dir}{}", certs::CSR_FILE);
    let mut first_err = None;
    let mut matches = Vec::new();
    for s in serials {
        match pull(adb, s, app, &path).await {
            Ok(found) if certs::sanitize(&found) == want => matches.push(s.clone()),
            Ok(_) => {}
            Err(e) => {
                first_err.get_or_insert(e);
            }
        }
    }
    match matches.into_iter().next() {
        Some(s) => Ok(s),
        None => Err(first_err.unwrap_or_else(|| format!("No matching device found for app: {app}"))),
    }
}

/// One `adb logcat -v threadtime` line:
/// `11-28 21:09:12.345  1234  5678 I SomeTag : message`
pub struct LogLine {
    pub date: String,
    pub pid: i64,
    pub tid: i64,
    pub level: &'static str,
    pub tag: String,
    pub message: String,
}

pub fn parse_logcat(line: &str) -> Option<LogLine> {
    let line = line.trim_end_matches(['\r', '\n']);
    if line.len() < 20 || line.starts_with("---------") {
        return None;
    }
    let (date, rest) = line.split_at_checked(18)?;
    let mut it = rest.split_whitespace();
    let pid = it.next()?.parse().ok()?;
    let tid = it.next()?.parse().ok()?;
    let lv = it.next()?;
    let level = match lv {
        "V" => "verbose",
        "D" => "debug",
        "I" => "info",
        "W" => "warn",
        "E" => "error",
        "F" | "A" => "fatal",
        _ => return None,
    };
    // tag and message: after the level letter, "Tag   : message" (the tag may hold spaces)
    let after = rest.splitn(2, &format!(" {lv} ")).nth(1)?;
    let (tag, msg) = after.split_once(": ").unwrap_or((after.trim_end_matches(':'), ""));
    Some(LogLine { date: date.trim().to_string(), pid, tid, level, tag: tag.trim().to_string(), message: msg.to_string() })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_devices() {
        let d = parse_devices("List of devices attached\nemulator-5554          device product:sdk_gphone64_arm64 model:sdk_gphone64_arm64 device:emu64a transport_id:1\nR58M  unauthorized usb:1-1 transport_id:2\n\n");
        assert_eq!(d.len(), 2);
        assert_eq!(d[0].serial, "emulator-5554");
        assert_eq!(d[0].model.as_deref(), Some("sdk gphone64 arm64"));
        assert_eq!(d[1].state, "unauthorized");
    }

    #[test]
    fn parses_overlays() {
        let o = parse_overlays("show\r\n.\r\n\n.\ntrue\n.\n");
        assert_eq!(o["overdraw"], true);
        assert_eq!(o["gpuBars"], false);
        assert_eq!(o["layoutBounds"], true);
        let o = parse_overlays("false\n.\nvisual_bars\n.\n");
        assert_eq!((o["overdraw"], o["gpuBars"], o["layoutBounds"]), (false, true, false));
    }

    #[test]
    fn parses_logcat() {
        let l = parse_logcat("11-28 21:09:12.345  1234  5678 I ActivityManager: Start proc 42:com.x/u0a1").unwrap();
        assert_eq!(l.pid, 1234);
        assert_eq!(l.level, "info");
        assert_eq!(l.tag, "ActivityManager");
        assert_eq!(l.message, "Start proc 42:com.x/u0a1");
        let l = parse_logcat("11-28 21:09:12.345  1234  5678 E AndroidRuntime  : FATAL EXCEPTION: main").unwrap();
        assert_eq!(l.tag, "AndroidRuntime");
        assert_eq!(l.message, "FATAL EXCEPTION: main");
        assert!(parse_logcat("--------- beginning of main").is_none());
    }
}
