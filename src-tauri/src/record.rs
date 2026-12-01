//! Screen recording: `adb shell screenrecord` on Android (stops by itself at 3 minutes), `simctl io recordVideo`
//! on iOS simulators (no limit). Both stop cleanly on SIGINT, which finishes the file. The video waits in a temp
//! folder until the review dialog saves or discards it; the folder is emptied when quokka starts.

use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use serde::Serialize;
use tauri::State;
use tokio::io::AsyncReadExt;
use tokio::process::{Child, Command};

use crate::adb;
use crate::commands::CoreState;

/// Android keeps one file on the device; each recording overwrites it and quokka removes it after the pull.
const REMOTE: &str = "/sdcard/quokka-rec.mp4";
/// screenrecord's own `--time-limit` default.
const ANDROID_LIMIT: Duration = Duration::from_secs(180);

enum Source {
    Android { adb: PathBuf },
    Ios,
}

struct Rec {
    child: Child,
    source: Source,
    local: PathBuf,
    started: Instant,
}

#[derive(Default)]
pub struct RecState {
    live: Mutex<HashMap<String, Rec>>,
    /// files the user saved this session: the only paths `reveal_recording` opens
    saved: Mutex<HashSet<PathBuf>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Recording {
    pub path: String,
    pub bytes: u64,
    pub ms: u64,
    /// "mp4" or "mov"
    pub ext: String,
    /// Android stopped it at its 3-minute limit
    pub capped: bool,
}

pub fn dir() -> PathBuf {
    std::env::temp_dir().join(format!("{}-rec", crate::paths::APP_DIR))
}

/// Leftovers from a session that quit with a recording unsaved.
pub fn clear_dir() {
    let _ = std::fs::remove_dir_all(dir());
}

/// A path the frontend passed back: it must be a file quokka recorded.
fn own_file(path: &str) -> Result<PathBuf, String> {
    let p = PathBuf::from(path);
    let base = dir().canonicalize().map_err(|_| "The recording is gone".to_string())?;
    let real = p.canonicalize().map_err(|_| "The recording is gone".to_string())?;
    if real.parent() != Some(base.as_path()) {
        return Err("Not a quokka recording".into());
    }
    Ok(real)
}

async fn stderr_of(child: &mut Child) -> String {
    let mut s = String::new();
    if let Some(mut e) = child.stderr.take() {
        let _ = e.read_to_string(&mut s).await;
    }
    if let Some(mut o) = child.stdout.take() {
        let _ = o.read_to_string(&mut s).await;
    }
    s.trim().to_string()
}

/// Waits for the recorder to exit; kills it if it will not.
async fn wait_exit(child: &mut Child, secs: u64) -> Result<(), String> {
    match tokio::time::timeout(Duration::from_secs(secs), child.wait()).await {
        Ok(_) => Ok(()),
        Err(_) => {
            let _ = child.kill().await;
            Err("The recorder did not stop in time".into())
        }
    }
}

#[tauri::command]
pub async fn start_recording(core: State<'_, CoreState>, rec: State<'_, RecState>, serial: String) -> Result<(), String> {
    if rec.live.lock().map_err(|e| e.to_string())?.contains_key(&serial) {
        return Err("Already recording this device".into());
    }
    let d = core.0.device(&serial).ok_or("The device is gone")?;
    std::fs::create_dir_all(dir()).map_err(|e| format!("Could not make the recordings folder: {e}"))?;
    let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0);
    let (mut cmd, source, ext) = match (d.os.as_str(), d.kind.as_str()) {
        ("Android", "emulator" | "physical") => {
            let adb = crate::core::adb_path(&core.0).ok_or("adb not found")?;
            let mut c = adb::command(&adb);
            c.args(["-s", &serial, "shell", "screenrecord", REMOTE]);
            (c, Source::Android { adb }, "mp4")
        }
        ("iOS", "simulator") => (Command::new("/usr/bin/xcrun"), Source::Ios, "mov"),
        _ => return Err("quokka can't record this device".into()),
    };
    let local = dir().join(format!("rec-{stamp}.{ext}"));
    if matches!(source, Source::Ios) {
        let out = local.to_string_lossy().into_owned();
        cmd.args(["simctl", "io", &serial, "recordVideo", "--codec=h264", "--force", &out]);
    }
    let mut child = cmd
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(|e| format!("Could not start the recorder: {e}"))?;
    // a recorder that cannot record (no screenrecord, simulator not booted) exits at once
    tokio::time::sleep(Duration::from_millis(700)).await;
    if let Ok(Some(_)) = child.try_wait() {
        let why = stderr_of(&mut child).await;
        return Err(if why.is_empty() { "The recorder stopped as soon as it started".into() } else { format!("Could not record: {why}") });
    }
    rec.live.lock().map_err(|e| e.to_string())?.insert(serial, Rec { child, source, local, started: Instant::now() });
    Ok(())
}

#[tauri::command]
pub async fn stop_recording(rec: State<'_, RecState>, serial: String) -> Result<Recording, String> {
    let mut r = rec.live.lock().map_err(|e| e.to_string())?.remove(&serial).ok_or("Not recording this device")?;
    let ms = r.started.elapsed().as_millis() as u64;
    let mut capped = false;
    match &r.source {
        Source::Android { adb } => {
            capped = r.started.elapsed() >= ANDROID_LIMIT - Duration::from_secs(1);
            if r.child.try_wait().ok().flatten().is_none() {
                // SIGINT lets screenrecord write the MP4's index; a kill would leave a file that will not play
                let _ = adb::run(adb, &["-s", &serial, "shell", "pkill -INT screenrecord || kill -INT $(pidof screenrecord)"]).await;
            }
            wait_exit(&mut r.child, 10).await?;
            let out = r.local.to_string_lossy().into_owned();
            let pulled = adb::run_raw(adb, &["-s", &serial, "pull", REMOTE, &out], 120).await;
            let _ = adb::run(adb, &["-s", &serial, "shell", "rm", "-f", REMOTE]).await;
            pulled.map_err(|e| format!("Could not copy the recording off the device: {e}"))?;
        }
        Source::Ios => {
            if let Some(pid) = r.child.id() {
                let _ = Command::new("/bin/kill").args(["-INT", &pid.to_string()]).status().await;
            }
            wait_exit(&mut r.child, 15).await?;
        }
    }
    let bytes = std::fs::metadata(&r.local).map(|m| m.len()).unwrap_or(0);
    if bytes == 0 {
        let _ = std::fs::remove_file(&r.local);
        return Err("The recording came back empty".into());
    }
    let ext = r.local.extension().and_then(|e| e.to_str()).unwrap_or("mp4").to_string();
    Ok(Recording { path: r.local.to_string_lossy().into_owned(), bytes, ms: if capped { ANDROID_LIMIT.as_millis() as u64 } else { ms }, ext, capped })
}

/// Drops a recording in progress (the device went away): the recorder is killed and its files removed.
#[tauri::command]
pub async fn cancel_recording(rec: State<'_, RecState>, serial: String) -> Result<(), String> {
    let r = rec.live.lock().map_err(|e| e.to_string())?.remove(&serial);
    if let Some(mut r) = r {
        let _ = r.child.kill().await;
        if let Source::Android { adb } = &r.source {
            let _ = adb::run_raw(adb, &["-s", &serial, "shell", "rm", "-f", REMOTE], 5).await;
        }
        let _ = std::fs::remove_file(&r.local);
    }
    Ok(())
}

/// The video's bytes, for the review dialog's player.
#[tauri::command]
pub async fn read_recording(path: String) -> Result<tauri::ipc::Response, String> {
    let p = own_file(&path)?;
    let bytes = tokio::fs::read(&p).await.map_err(|e| format!("Could not read the recording: {e}"))?;
    Ok(tauri::ipc::Response::new(bytes))
}

/// Copies the recording to `dest`; it stays in the temp folder until the dialog closes.
#[tauri::command]
pub async fn save_recording(rec: State<'_, RecState>, path: String, dest: String) -> Result<(), String> {
    let src = own_file(&path)?;
    let to = PathBuf::from(&dest);
    let t = to.clone();
    tokio::task::spawn_blocking(move || std::fs::copy(&src, &t))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| format!("Couldn’t save to {}: {}", parent_name(&to), plain_io(&e)))?;
    rec.saved.lock().map_err(|e| e.to_string())?.insert(to);
    Ok(())
}

/// Writes the screenshot dialog's PNG (base64) to `dest` and remembers it, so `reveal_recording` can show it in Finder.
#[tauri::command]
pub async fn save_screenshot(rec: State<'_, RecState>, dest: String, base64: String) -> Result<(), String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.as_bytes()).map_err(|e| format!("Bad data: {e}"))?;
    let to = PathBuf::from(&dest);
    let t = to.clone();
    tokio::task::spawn_blocking(move || std::fs::write(&t, bytes))
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| format!("Couldn’t save to {}: {}", parent_name(&to), plain_io(&e)))?;
    rec.saved.lock().map_err(|e| e.to_string())?.insert(to);
    Ok(())
}

/// Whether a file `save_recording` or `save_screenshot` wrote is still there. Once it is gone (deleted or moved
/// in Finder, say) it is forgotten, so `reveal_recording` no longer opens that path.
#[tauri::command]
pub fn saved_file_exists(rec: State<'_, RecState>, path: String) -> Result<bool, String> {
    let p = PathBuf::from(&path);
    let mut saved = rec.saved.lock().map_err(|e| e.to_string())?;
    if !saved.contains(&p) {
        return Ok(false);
    }
    if p.exists() {
        return Ok(true);
    }
    saved.remove(&p);
    Ok(false)
}

#[tauri::command]
pub fn discard_recording(path: String) -> Result<(), String> {
    let p = own_file(&path)?;
    std::fs::remove_file(&p).map_err(|e| format!("Could not delete the recording: {e}"))
}

/// Show in Finder, for a file `save_recording` wrote.
#[tauri::command]
pub fn reveal_recording(rec: State<'_, RecState>, path: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    if !rec.saved.lock().map_err(|e| e.to_string())?.contains(&p) {
        return Err("quokka did not save that file".into());
    }
    tauri_plugin_opener::reveal_item_in_dir(&p).map_err(|e| e.to_string())
}

fn parent_name(p: &Path) -> String {
    p.parent().and_then(|d| d.file_name()).map(|n| n.to_string_lossy().into_owned()).unwrap_or_else(|| "that folder".into())
}

fn plain_io(e: &std::io::Error) -> String {
    match e.kind() {
        std::io::ErrorKind::PermissionDenied => "permission denied".into(),
        std::io::ErrorKind::NotFound => "the folder is gone".into(),
        _ => e.to_string(),
    }
}
