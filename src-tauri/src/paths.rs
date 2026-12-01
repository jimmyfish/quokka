//! Where quokka keeps its files: `~/.config/quokka`, on macOS too, so the one folder is easy to
//! find, back up and remove. On Windows `~` is `%USERPROFILE%`. Debug builds (`bun tauri dev`) use `~/.config/quokka_dev`, so hacking on the app
//! never touches the real CA that apps already trust.

use std::path::{Path, PathBuf};

pub const APP_DIR: &str = if cfg!(debug_assertions) { "quokka_dev" } else { "quokka" };

/// `HOME`, or on Windows, which does not set it, `USERPROFILE`. Without this fallback setup failed
/// and the installed Windows app closed before its window opened.
pub fn home_dir() -> Option<PathBuf> {
    let home = std::env::var_os("HOME").map(PathBuf::from).filter(|p| p.is_absolute());
    #[cfg(windows)]
    let home = home.or_else(|| std::env::var_os("USERPROFILE").map(PathBuf::from).filter(|p| p.is_absolute()));
    home
}

pub fn config_dir() -> Result<PathBuf, String> {
    let home = home_dir().ok_or("cannot find the home folder")?;
    let dir = home.join(".config").join(APP_DIR);
    ensure_private_dir(&dir)?;
    Ok(dir)
}

/// The CA key lives here: whoever holds it can impersonate quokka to every app that trusts it.
pub fn certs_dir() -> Result<PathBuf, String> {
    let dir = config_dir()?.join("certs");
    ensure_private_dir(&dir)?;
    Ok(dir)
}

fn ensure_private_dir(dir: &Path) -> Result<(), String> {
    if !dir.exists() {
        std::fs::create_dir_all(dir).map_err(|e| format!("Could not create {}: {e}", dir.display()))?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = std::fs::set_permissions(dir, std::fs::Permissions::from_mode(0o700));
        }
    }
    Ok(())
}

/// Writes through a temp file and a rename, so a crash never leaves half a file.
pub fn write_atomic(path: &Path, contents: &[u8]) -> Result<(), String> {
    let tmp = path.with_extension("tmp");
    std::fs::write(&tmp, contents).map_err(|e| format!("Could not write {}: {e}", tmp.display()))?;
    std::fs::rename(&tmp, path).map_err(|e| format!("Could not write {}: {e}", path.display()))
}

#[tauri::command]
pub fn config_path() -> Result<String, String> {
    Ok(config_dir()?.to_string_lossy().into_owned())
}

/// Export: the frontend picks the path with the save dialog, Rust writes the text.
#[tauri::command]
pub async fn write_text_file(path: String, contents: String) -> Result<(), String> {
    tokio::task::spawn_blocking(move || std::fs::write(&path, contents).map_err(|e| format!("Could not write {path}: {e}")))
        .await
        .map_err(|e| e.to_string())?
}

/// Export: a screenshot or a response body (base64), written where the save dialog said.
#[tauri::command]
pub async fn write_binary_file(path: String, base64: String) -> Result<(), String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64.as_bytes()).map_err(|e| format!("Bad data: {e}"))?;
    tokio::task::spawn_blocking(move || std::fs::write(&path, bytes).map_err(|e| format!("Could not write {path}: {e}")))
        .await
        .map_err(|e| e.to_string())?
}
