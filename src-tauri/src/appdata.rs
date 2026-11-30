//! Per-app files under `~/.config/quokka/apps/`: the response history (JSON lines, the last 200 kept) and the
//! mocked responses (one JSON file). An app is keyed by its OS and id, so the history of `com.example` on
//! Android outlives every connection and restart.

use std::collections::HashMap;
use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;

use serde_json::Value;

use crate::paths;

pub const HISTORY_LIMIT: usize = 200;

/// Lines in each history file, counted once and then kept: appending must not read the whole file.
static LINES: Mutex<Option<HashMap<String, usize>>> = Mutex::new(None);

fn app_dir(app: &str) -> Result<PathBuf, String> {
    let key: String = app.chars().map(|c| if c.is_ascii_alphanumeric() || "._-".contains(c) { c } else { '_' }).collect();
    if key.is_empty() || key.starts_with('.') {
        return Err("Bad app key".into());
    }
    let dir = paths::config_dir()?.join("apps").join(key);
    std::fs::create_dir_all(&dir).map_err(|e| format!("Could not create {}: {e}", dir.display()))?;
    Ok(dir)
}

fn read_lines(path: &PathBuf) -> Vec<String> {
    std::fs::read_to_string(path).map(|s| s.lines().filter(|l| !l.trim().is_empty()).map(String::from).collect()).unwrap_or_default()
}

/// Keeps only the newest `HISTORY_LIMIT` lines.
fn trim(path: &PathBuf, lines: Vec<String>) -> Result<usize, String> {
    let keep: Vec<String> = lines.into_iter().rev().take(HISTORY_LIMIT).collect::<Vec<_>>().into_iter().rev().collect();
    let mut text = keep.join("\n");
    if !text.is_empty() {
        text.push('\n');
    }
    paths::write_atomic(path, text.as_bytes())?;
    Ok(keep.len())
}

fn append_blocking(app: &str, entry: &Value) -> Result<(), String> {
    let path = app_dir(app)?.join("history.jsonl");
    let line = serde_json::to_string(entry).map_err(|e| e.to_string())?;
    let mut guard = LINES.lock().map_err(|e| e.to_string())?;
    let counts = guard.get_or_insert_with(HashMap::new);
    let n = match counts.get(app) {
        Some(n) => *n,
        None => read_lines(&path).len(),
    };
    let mut f = std::fs::OpenOptions::new().create(true).append(true).open(&path).map_err(|e| format!("Could not write {}: {e}", path.display()))?;
    f.write_all(format!("{line}\n").as_bytes()).map_err(|e| e.to_string())?;
    drop(f);
    // trim in batches: rewriting up to 200 bodies on every response would be wasteful
    let n = if n + 1 >= HISTORY_LIMIT * 2 { trim(&path, read_lines(&path))? } else { n + 1 };
    counts.insert(app.to_string(), n);
    Ok(())
}

/// Saves one finished response.
#[tauri::command]
pub async fn history_append(app: String, entry: Value) -> Result<(), String> {
    tokio::task::spawn_blocking(move || append_blocking(&app, &entry)).await.map_err(|e| e.to_string())?
}

/// The newest `HISTORY_LIMIT` responses, oldest first. Lines that fail to parse are skipped.
#[tauri::command]
pub async fn history_load(app: String) -> Result<Vec<Value>, String> {
    tokio::task::spawn_blocking(move || {
        let path = app_dir(&app)?.join("history.jsonl");
        let lines = read_lines(&path);
        let skip = lines.len().saturating_sub(HISTORY_LIMIT);
        Ok(lines.iter().skip(skip).filter_map(|l| serde_json::from_str(l).ok()).collect())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn history_clear(app: String) -> Result<(), String> {
    tokio::task::spawn_blocking(move || {
        let path = app_dir(&app)?.join("history.jsonl");
        let _ = std::fs::remove_file(&path);
        if let Ok(mut g) = LINES.lock() {
            g.get_or_insert_with(HashMap::new).insert(app, 0);
        }
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn mocks_load(app: String) -> Result<Value, String> {
    tokio::task::spawn_blocking(move || {
        let path = app_dir(&app)?.join("mocks.json");
        match std::fs::read_to_string(&path) {
            Ok(s) => serde_json::from_str(&s).map_err(|e| format!("{} is not valid JSON: {e}", path.display())),
            Err(_) => Ok(Value::Array(vec![])),
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn mocks_save(app: String, mocks: Value) -> Result<(), String> {
    tokio::task::spawn_blocking(move || {
        let path = app_dir(&app)?.join("mocks.json");
        let text = serde_json::to_string_pretty(&mocks).map_err(|e| e.to_string())?;
        paths::write_atomic(&path, text.as_bytes())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_newest_lines() {
        let dir = std::env::temp_dir().join(format!("quokka-trim-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("h.jsonl");
        let lines: Vec<String> = (0..450).map(|i| format!("{{\"n\":{i}}}")).collect();
        assert_eq!(trim(&path, lines).unwrap(), HISTORY_LIMIT);
        let back = read_lines(&path);
        assert_eq!(back.first().unwrap(), "{\"n\":250}");
        assert_eq!(back.last().unwrap(), "{\"n\":449}");
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn rejects_path_tricks() {
        assert!(app_dir("..").is_err());
        assert!(app_dir("").is_err());
    }
}
