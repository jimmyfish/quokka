//! What the window can ask: lists, calls into a connected app, screenshots, and the certificate reset.

use std::collections::BTreeMap;
use std::time::Duration;

use base64::Engine;
use serde_json::Value;
use tauri::State;

use crate::core::{ClientInfo, ConnRecord, CoreRef, DeviceInfo, ServerStatus};
use crate::{adb, ios, paths};

pub struct CoreState(pub CoreRef);

#[tauri::command]
pub fn server_status(core: State<'_, CoreState>) -> ServerStatus {
    core.0.status.lock().map(|s| s.clone()).unwrap_or_default()
}

#[tauri::command]
pub fn list_devices(core: State<'_, CoreState>) -> Vec<DeviceInfo> {
    core.0.devices()
}

#[tauri::command]
pub fn list_clients(core: State<'_, CoreState>) -> Vec<ClientInfo> {
    core.0.clients()
}

#[tauri::command]
pub fn connection_log(core: State<'_, CoreState>) -> Vec<ConnRecord> {
    core.0.records()
}

/// A raw call into the app: `method` is the SDK's own (`execute`, `getPlugins`, `isMethodSupported`, ...).
/// Plugin calls are `execute` with `{api, method, params}`.
#[tauri::command]
pub async fn client_call(core: State<'_, CoreState>, client: String, method: String, params: Option<Value>, timeout_ms: Option<u64>) -> Result<Value, String> {
    let conn = core.0.client(&client).ok_or("The app is no longer connected")?;
    conn.call(&method, params, Duration::from_millis(timeout_ms.unwrap_or(30_000))).await
}

/// Fire and forget: `init` / `deinit` a plugin, or `execute` without waiting for the answer.
#[tauri::command]
pub fn client_send(core: State<'_, CoreState>, client: String, method: String, params: Option<Value>) -> Result<(), String> {
    let conn = core.0.client(&client).ok_or("The app is no longer connected")?;
    conn.send(&method, params)
}

/// A PNG of the device's screen, base64.
#[tauri::command]
pub async fn screenshot(core: State<'_, CoreState>, serial: String) -> Result<String, String> {
    let d = core.0.device(&serial).ok_or("The device is gone")?;
    let png = match (d.os.as_str(), d.kind.as_str()) {
        ("Android", "emulator" | "physical") => {
            let adb = crate::core::adb_path(&core.0).ok_or("adb not found")?;
            adb::screenshot(&adb, &serial).await?
        }
        ("iOS", "simulator") => ios::screenshot(&serial).await?,
        // a phone: through WebDriverAgent, when it runs
        ("iOS", "physical") => return crate::wda::screenshot(&crate::wda::Target { udid: &serial, simulator: false }).await,
        _ => return Err("quokka can't take screenshots of this device".into()),
    };
    Ok(base64::engine::general_purpose::STANDARD.encode(png))
}

/// The adb path for an Android device, or why it has none; `what` starts the error ("Overlays need").
fn android_device(core: &CoreState, serial: &str, what: &str) -> Result<std::path::PathBuf, String> {
    let d = core.0.device(serial).ok_or("The device is gone")?;
    if d.os != "Android" || !matches!(d.kind.as_str(), "emulator" | "physical") {
        return Err(format!("{what} an Android device or emulator reached through adb"));
    }
    crate::core::adb_path(&core.0).ok_or_else(|| "adb not found".into())
}

/// The device's GPU and layout debug overlays (Developer options): which are on, by name.
#[tauri::command]
pub async fn debug_overlays(core: State<'_, CoreState>, serial: String) -> Result<BTreeMap<String, bool>, String> {
    let adb = android_device(&core, &serial, "Overlays need")?;
    adb::overlays(&adb, &serial).await
}

/// Turns one overlay (`overdraw`, `gpuBars`, `layoutBounds`) on or off; returns them all.
#[tauri::command]
pub async fn set_debug_overlay(core: State<'_, CoreState>, serial: String, name: String, on: bool) -> Result<BTreeMap<String, bool>, String> {
    let adb = android_device(&core, &serial, "Overlays need")?;
    adb::set_overlay(&adb, &serial, &name, on).await
}

/// The screen's accessibility tree for the UI Automator page, any app, no SDK: `uiautomator dump` on Android,
/// WebDriverAgent's page source (XCUIElementType XML) on an iPhone or a simulator.
#[tauri::command]
pub async fn ui_dump(core: State<'_, CoreState>, serial: String) -> Result<String, String> {
    if let Some(t) = wda_target(&core, &serial) {
        return crate::wda::source(&t).await;
    }
    let adb = android_device(&core, &serial, "UI Automator needs")?;
    adb::ui_dump(&adb, &serial).await
}

/// An iOS device WebDriverAgent can run on.
fn wda_target<'a>(core: &CoreState, serial: &'a str) -> Option<crate::wda::Target<'a>> {
    let d = core.0.device(serial)?;
    (d.os == "iOS" && matches!(d.kind.as_str(), "physical" | "simulator")).then(|| crate::wda::Target { udid: serial, simulator: d.kind == "simulator" })
}

/// Starts WebDriverAgent on an iPhone or simulator from Appium's earlier build; resolves once it answers.
#[tauri::command]
pub async fn wda_start(core: State<'_, CoreState>, serial: String) -> Result<(), String> {
    let t = wda_target(&core, &serial).ok_or("WebDriverAgent runs on iPhones and iOS simulators")?;
    crate::wda::start(&t).await
}

/// Stops the WebDriverAgent quokka started on this device.
#[tauri::command]
pub fn wda_stop(serial: String) {
    crate::wda::stop(&serial);
}

/// Clears the device's log buffer (`adb logcat -c`); simulators keep no buffer to clear.
#[tauri::command]
pub async fn clear_device_logs(core: State<'_, CoreState>, serial: String) -> Result<(), String> {
    let d = core.0.device(&serial).ok_or("The device is gone")?;
    if d.os == "Android" && d.kind != "dummy" {
        let adb = crate::core::adb_path(&core.0).ok_or("adb not found")?;
        adb::run(&adb, &["-s", &serial, "logcat", "-c"]).await?;
    }
    Ok(())
}

/// A new CA: apps holding the old certificates fail twice, then redo the exchange by themselves.
#[tauri::command]
pub async fn reset_certificates(core: State<'_, CoreState>) -> Result<ServerStatus, String> {
    let dir = paths::certs_dir()?;
    let _ = std::fs::remove_file(dir.join("ca.crt"));
    let _ = std::fs::remove_file(dir.join("ca.key"));
    let a = tokio::task::spawn_blocking(crate::certs::Authority::load_or_create).await.map_err(|e| e.to_string())??;
    {
        let mut st = core.0.status.lock().map_err(|e| e.to_string())?;
        st.ca_expires = a.ca_not_after;
    }
    *core.0.authority.write().map_err(|e| e.to_string())? = Some(std::sync::Arc::new(a));
    core.0.record("info", "", "", "", "Made a new certificate authority. Connected apps will redo the certificate exchange.");
    Ok(core.0.status.lock().map(|s| s.clone()).unwrap_or_default())
}
