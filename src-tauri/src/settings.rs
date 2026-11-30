//! settings.json: the few values Rust acts on (ports, adb, which platforms to watch), typed, plus whatever the
//! frontend keeps there (theme, sidebar width), passed through untouched.

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::sync::RwLock;

use crate::paths;

fn yes() -> bool {
    true
}
fn insecure_default() -> u16 {
    9089
}
fn secure_default() -> u16 {
    9088
}
fn history_default() -> usize {
    crate::appdata::HISTORY_DEFAULT
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    /// Certificate exchange, plain WebSocket. FlipperKit's default (FLIPPER_ALT_INSECURE_PORT).
    #[serde(default = "insecure_default")]
    pub insecure_port: u16,
    /// Everything after the exchange, WebSocket over mutual TLS (FLIPPER_ALT_SECURE_PORT).
    #[serde(default = "secure_default")]
    pub secure_port: u16,
    #[serde(default = "yes")]
    pub enable_android: bool,
    #[serde(default = "yes")]
    pub enable_ios: bool,
    /// Full path to adb; empty means look in ANDROID_HOME, the usual SDK folders, Homebrew and PATH.
    #[serde(default)]
    pub adb_path: String,
    /// Responses kept per app in its history file; clamped to `appdata::HISTORY_MIN..=HISTORY_MAX` when used.
    #[serde(default = "history_default")]
    pub history_limit: usize,
    #[serde(flatten)]
    pub ui: Map<String, Value>,
}

impl Default for Settings {
    fn default() -> Self {
        serde_json::from_value(Value::Object(Map::new())).expect("defaults")
    }
}

#[derive(Default)]
pub struct SettingsState(pub RwLock<Settings>);

impl SettingsState {
    pub fn get(&self) -> Settings {
        self.0.read().map(|s| s.clone()).unwrap_or_default()
    }
}

pub fn read_file() -> Result<Settings, String> {
    let path = paths::config_dir()?.join("settings.json");
    if !path.exists() {
        return Ok(Settings::default());
    }
    let text = std::fs::read_to_string(&path).map_err(|e| format!("Could not read {}: {e}", path.display()))?;
    serde_json::from_str(&text).map_err(|e| format!("{} is not valid: {e}", path.display()))
}

#[tauri::command]
pub fn load_settings(state: tauri::State<'_, SettingsState>) -> Settings {
    state.get()
}

/// Saves the whole object. Port changes take effect on the next launch (the frontend says so).
#[tauri::command]
pub fn save_settings(settings: Settings, state: tauri::State<'_, SettingsState>) -> Result<(), String> {
    let path = paths::config_dir()?.join("settings.json");
    let text = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    paths::write_atomic(&path, text.as_bytes())?;
    if let Ok(mut s) = state.0.write() {
        *s = settings;
    }
    Ok(())
}
