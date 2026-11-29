//! The hub: devices (adb, simulators, and the stand-ins apps bring with them), connected apps ("clients"),
//! the call/response plumbing to them, and what the window is told.
//!
//! Window events:
//! - `devices`, `clients`: the whole list, whenever it changes
//! - `device:logs`: device log lines, batched
//! - `client:messages`: `execute` messages from apps (`{client, api, method, params}`), batched
//! - `client:error`: an error an app reported outside any call (crash reporter)
//! - `conn:record`: one line of the connection log (certificate exchange, TLS, plugins)

use std::collections::{HashMap, HashSet, VecDeque};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, RwLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Serialize;
use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager};
use tokio::io::{AsyncBufReadExt, AsyncReadExt, BufReader};
use tokio::sync::{mpsc, oneshot};

use crate::certs::Authority;
use crate::settings::SettingsState;
use crate::{adb, ios};

pub fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceInfo {
    pub serial: String,
    pub title: String,
    /// "Android", "iOS", "MacOS", ...
    pub os: String,
    /// "emulator", "physical", "simulator", or "dummy" (known only through an app that connected)
    pub kind: String,
    /// adb's state for Android ("device", "unauthorized", "offline"); "connected" otherwise
    pub state: String,
    pub detail: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClientInfo {
    pub id: String,
    pub app: String,
    pub app_id: Option<String>,
    pub os: String,
    pub device: String,
    pub device_id: String,
    pub sdk_version: Option<i64>,
    pub medium: String,
    pub plugins: Vec<String>,
    pub background_plugins: Vec<String>,
    /// false until the plugin list arrived
    pub ready: bool,
    pub connected_at: u64,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnRecord {
    pub time: u64,
    /// "info", "warning", "error"
    pub level: &'static str,
    pub app: String,
    pub device: String,
    pub os: String,
    pub message: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEntry {
    pub serial: String,
    pub date: String,
    pub at: u64,
    pub pid: i64,
    pub tid: i64,
    pub level: &'static str,
    pub tag: String,
    pub message: String,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClientMessage {
    pub client: String,
    pub api: String,
    pub method: String,
    pub params: Value,
    pub at: u64,
    pub bytes: usize,
}

#[derive(Clone, Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerStatus {
    pub insecure_port: u16,
    pub secure_port: u16,
    pub listening: bool,
    pub errors: Vec<String>,
    pub certs_dir: String,
    pub ca_expires: i64,
    pub adb: Option<String>,
    pub adb_error: Option<String>,
    pub xcrun: bool,
}

pub struct ClientConn {
    pub info: Mutex<ClientInfo>,
    /// raw JSON text to send; the socket task writes it
    tx: mpsc::UnboundedSender<String>,
    pending: Mutex<HashMap<u64, oneshot::Sender<Result<Value, String>>>>,
    next_id: AtomicU64,
    /// which socket this is, so a stale socket closing never removes its replacement
    pub seq: u64,
}

impl ClientConn {
    pub fn new(info: ClientInfo, tx: mpsc::UnboundedSender<String>, seq: u64) -> Self {
        Self { info: Mutex::new(info), tx, pending: Mutex::new(HashMap::new()), next_id: AtomicU64::new(0), seq }
    }

    pub fn id(&self) -> String {
        self.info.lock().map(|i| i.id.clone()).unwrap_or_default()
    }

    pub fn send(&self, method: &str, params: Option<Value>) -> Result<(), String> {
        let mut msg = json!({ "method": method });
        if let Some(p) = params {
            msg["params"] = p;
        }
        self.tx.send(msg.to_string()).map_err(|_| "The app is no longer connected".to_string())
    }

    /// `{id, method, params}`, answered by `{id, success}` or `{id, error}`.
    pub async fn call(&self, method: &str, params: Option<Value>, timeout: Duration) -> Result<Value, String> {
        let id = self.next_id.fetch_add(1, Ordering::Relaxed);
        let (tx, rx) = oneshot::channel();
        if let Ok(mut p) = self.pending.lock() {
            p.insert(id, tx);
        }
        let mut msg = json!({ "id": id, "method": method });
        if let Some(p) = params {
            msg["params"] = p;
        }
        if self.tx.send(msg.to_string()).is_err() {
            self.forget(id);
            return Err("The app is no longer connected".into());
        }
        match tokio::time::timeout(timeout, rx).await {
            Ok(Ok(r)) => r,
            Ok(Err(_)) => Err("The app disconnected before it answered".into()),
            Err(_) => {
                self.forget(id);
                Err(format!("The app did not answer {method} in {}s", timeout.as_secs()))
            }
        }
    }

    fn forget(&self, id: u64) {
        if let Ok(mut p) = self.pending.lock() {
            p.remove(&id);
        }
    }

    /// A message with a numeric id is the answer to one of our calls.
    pub fn resolve(&self, id: u64, msg: &Value) {
        let tx = self.pending.lock().ok().and_then(|mut p| p.remove(&id));
        if let Some(tx) = tx {
            let r = match msg.get("error") {
                Some(e) if !e.is_null() => Err(error_text(e)),
                _ => Ok(msg.get("success").cloned().unwrap_or(Value::Null)),
            };
            let _ = tx.send(r);
        }
    }

    pub fn close_pending(&self) {
        if let Ok(mut p) = self.pending.lock() {
            p.clear();
        }
    }
}

/// An app's error object (`{message, stacktrace, name}`) as one line.
pub fn error_text(e: &Value) -> String {
    match e.get("message").and_then(|m| m.as_str()) {
        Some(m) => m.to_string(),
        None => e.as_str().map(String::from).unwrap_or_else(|| e.to_string()),
    }
}

pub struct Core {
    pub app: AppHandle,
    pub authority: RwLock<Option<Arc<Authority>>>,
    pub status: Mutex<ServerStatus>,
    devices: Mutex<HashMap<String, DeviceInfo>>,
    log_tasks: Mutex<HashMap<String, tokio::task::AbortHandle>>,
    clients: Mutex<HashMap<String, Arc<ClientConn>>>,
    records: Mutex<VecDeque<ConnRecord>>,
    logs_out: Mutex<Vec<LogEntry>>,
    msgs_out: Mutex<Vec<ClientMessage>>,
    seq: AtomicU64,
}

pub type CoreRef = Arc<Core>;

impl Core {
    pub fn new(app: AppHandle) -> CoreRef {
        Arc::new(Self {
            app,
            authority: RwLock::new(None),
            status: Mutex::new(ServerStatus::default()),
            devices: Mutex::new(HashMap::new()),
            log_tasks: Mutex::new(HashMap::new()),
            clients: Mutex::new(HashMap::new()),
            records: Mutex::new(VecDeque::new()),
            logs_out: Mutex::new(Vec::new()),
            msgs_out: Mutex::new(Vec::new()),
            seq: AtomicU64::new(1),
        })
    }

    pub fn settings(&self) -> crate::settings::Settings {
        self.app.state::<SettingsState>().get()
    }

    pub fn next_seq(&self) -> u64 {
        self.seq.fetch_add(1, Ordering::Relaxed)
    }

    pub fn authority(&self) -> Option<Arc<Authority>> {
        self.authority.read().ok().and_then(|a| a.clone())
    }

    // ---------- connection log ----------

    pub fn record(&self, level: &'static str, app: &str, device: &str, os: &str, message: impl Into<String>) {
        let r = ConnRecord { time: now_ms(), level, app: app.into(), device: device.into(), os: os.into(), message: message.into() };
        if let Ok(mut q) = self.records.lock() {
            q.push_back(r.clone());
            while q.len() > 2000 {
                q.pop_front();
            }
        }
        let _ = self.app.emit("conn:record", r);
    }

    pub fn records(&self) -> Vec<ConnRecord> {
        self.records.lock().map(|q| q.iter().cloned().collect()).unwrap_or_default()
    }

    // ---------- devices ----------

    pub fn devices(&self) -> Vec<DeviceInfo> {
        let mut v: Vec<_> = self.devices.lock().map(|d| d.values().cloned().collect()).unwrap_or_default();
        v.sort_by(|a, b| a.title.cmp(&b.title).then(a.serial.cmp(&b.serial)));
        v
    }

    pub fn device(&self, serial: &str) -> Option<DeviceInfo> {
        self.devices.lock().ok().and_then(|d| d.get(serial).cloned())
    }

    fn emit_devices(&self) {
        let _ = self.app.emit("devices", self.devices());
    }

    pub fn upsert_device(&self, d: DeviceInfo) {
        let changed = self
            .devices
            .lock()
            .map(|mut m| {
                let old = m.insert(d.serial.clone(), d.clone());
                old.map(|o| o.state != d.state || o.title != d.title || o.kind != d.kind).unwrap_or(true)
            })
            .unwrap_or(false);
        if changed {
            self.emit_devices();
        }
    }

    pub fn remove_device(&self, serial: &str) {
        let removed = self.devices.lock().map(|mut m| m.remove(serial).is_some()).unwrap_or(false);
        if let Some(h) = self.log_tasks.lock().ok().and_then(|mut t| t.remove(serial)) {
            h.abort();
        }
        if removed {
            self.emit_devices();
        }
    }

    /// An app connected from a device we don't see (no adb, a physical iPhone, a desktop app): stand in for it.
    pub fn ensure_dummy_device(&self, serial: &str, title: &str, os: &str) {
        if self.device(serial).is_some() {
            return;
        }
        self.upsert_device(DeviceInfo {
            serial: serial.into(),
            title: title.into(),
            os: os.into(),
            kind: "dummy".into(),
            state: "connected".into(),
            detail: "Known through a connected app".into(),
        });
    }

    // ---------- clients ----------

    pub fn clients(&self) -> Vec<ClientInfo> {
        let mut v: Vec<_> = self
            .clients
            .lock()
            .map(|c| c.values().filter_map(|c| c.info.lock().ok().map(|i| i.clone())).collect())
            .unwrap_or_default();
        v.sort_by(|a, b| a.app.cmp(&b.app).then(a.id.cmp(&b.id)));
        v
    }

    pub fn emit_clients(&self) {
        let _ = self.app.emit("clients", self.clients());
    }

    pub fn client(&self, id: &str) -> Option<Arc<ClientConn>> {
        self.clients.lock().ok().and_then(|c| c.get(id).cloned())
    }

    /// Adds a connected app; one already there under the same id (a zombie socket) is closed and replaced.
    pub fn add_client(&self, conn: Arc<ClientConn>) {
        let id = conn.id();
        let old = self.clients.lock().ok().and_then(|mut c| c.insert(id, conn));
        if let Some(old) = old {
            old.close_pending();
            let _ = old.tx.send(String::new()); // empty: the socket task closes on it
        }
        self.emit_clients();
    }

    pub fn remove_client(&self, id: &str, seq: u64) {
        let removed = self
            .clients
            .lock()
            .ok()
            .and_then(|mut c| if c.get(id).map(|x| x.seq == seq).unwrap_or(false) { c.remove(id) } else { None });
        if let Some(conn) = removed {
            conn.close_pending();
            let (device_id, still) = {
                let info = conn.info.lock().map(|i| i.clone()).ok();
                let did = info.map(|i| i.device_id).unwrap_or_default();
                let still = self.clients().iter().any(|c| c.device_id == did);
                (did, still)
            };
            if !still && self.device(&device_id).map(|d| d.kind == "dummy").unwrap_or(false) {
                self.remove_device(&device_id);
            }
            self.emit_clients();
        }
    }

    pub fn push_message(&self, m: ClientMessage) {
        if let Ok(mut q) = self.msgs_out.lock() {
            q.push(m);
        }
    }

    fn push_log(&self, e: LogEntry) {
        if let Ok(mut q) = self.logs_out.lock() {
            // a flood the window can't keep up with: drop the oldest unsent lines, never block the reader
            if q.len() > 50_000 {
                q.drain(..10_000);
            }
            q.push(e);
        }
    }

    /// Asks a freshly connected app which plugins it has (retried, as Flipper's Client.loadPlugins).
    pub async fn load_plugins(self: &Arc<Self>, conn: Arc<ClientConn>) {
        let (app, device, os) = conn.info.lock().map(|i| (i.app.clone(), i.device.clone(), i.os.clone())).unwrap_or_default();
        let mut plugins = None;
        for attempt in 0..5 {
            match conn.call("getPlugins", None, Duration::from_secs(5)).await {
                Ok(v) => {
                    plugins = Some(strings(v.get("plugins")));
                    break;
                }
                Err(e) => {
                    self.record("warning", &app, &device, &os, format!("Fetching plugins failed (attempt {}): {e}", attempt + 1));
                    if self.client(&conn.id()).map(|c| c.seq != conn.seq).unwrap_or(true) {
                        return;
                    }
                    tokio::time::sleep(Duration::from_secs(1)).await;
                }
            }
        }
        let Some(plugins) = plugins else {
            self.record("error", &app, &device, &os, "Could not fetch the app's plugins. Restart the app.");
            return;
        };
        let background = conn
            .call("getBackgroundPlugins", None, Duration::from_secs(5))
            .await
            .map(|v| strings(v.get("plugins")))
            .unwrap_or_default();
        self.record("info", &app, &device, &os, format!("Plugins: {}", plugins.join(", ")));
        if let Ok(mut i) = conn.info.lock() {
            i.plugins = plugins;
            i.background_plugins = background;
            i.ready = true;
        }
        self.emit_clients();
    }
}

fn strings(v: Option<&Value>) -> Vec<String> {
    v.and_then(|p| p.as_array())
        .map(|a| a.iter().filter_map(|s| s.as_str().map(String::from)).collect())
        .unwrap_or_default()
}

/// Sends what piled up since the last tick, at most ~12 times a second.
pub fn start_flusher(core: CoreRef) {
    tauri::async_runtime::spawn(async move {
        let mut tick = tokio::time::interval(Duration::from_millis(80));
        loop {
            tick.tick().await;
            let logs = core.logs_out.lock().map(|mut q| std::mem::take(&mut *q)).unwrap_or_default();
            if !logs.is_empty() {
                let _ = core.app.emit("device:logs", logs);
            }
            let msgs = core.msgs_out.lock().map(|mut q| std::mem::take(&mut *q)).unwrap_or_default();
            if !msgs.is_empty() {
                let _ = core.app.emit("client:messages", msgs);
            }
        }
    });
}

// ---------- device discovery ----------

pub fn adb_path(core: &Core) -> Option<PathBuf> {
    adb::find(&core.settings().adb_path)
}

/// Polls adb and simctl. New Android devices get `adb reverse` for both ports and a logcat reader;
/// new simulators get a log stream.
pub fn start_discovery(core: CoreRef) {
    tauri::async_runtime::spawn(async move {
        let mut android_seen: HashSet<String> = HashSet::new();
        let mut reversed: HashSet<String> = HashSet::new();
        let mut ios_seen: HashSet<String> = HashSet::new();
        let xcrun = ios::xcrun_available().await;
        if let Ok(mut s) = core.status.lock() {
            s.xcrun = xcrun;
        }
        loop {
            let settings = core.settings();
            // ---- Android ----
            let adb = if settings.enable_android { adb_path(&core) } else { None };
            let mut adb_error = None;
            let mut now_android = HashSet::new();
            if let Some(adb) = &adb {
                match adb::devices(adb).await {
                    Ok(list) => {
                        for d in list {
                            now_android.insert(d.serial.clone());
                            let emulator = d.serial.starts_with("emulator-");
                            let title = d.model.clone().unwrap_or_else(|| d.serial.clone());
                            let detail = match d.state.as_str() {
                                "device" => d.serial.clone(),
                                "unauthorized" => "Unauthorized: allow USB debugging on the device".into(),
                                "offline" => "Offline".into(),
                                s => s.to_string(),
                            };
                            core.upsert_device(DeviceInfo {
                                serial: d.serial.clone(),
                                title,
                                os: "Android".into(),
                                kind: if emulator { "emulator" } else { "physical" }.into(),
                                state: d.state.clone(),
                                detail,
                            });
                            if d.state == "device" && !reversed.contains(&d.serial) {
                                let mut ok = true;
                                for port in [settings.insecure_port, settings.secure_port] {
                                    if let Err(e) = adb::reverse(adb, &d.serial, port).await {
                                        ok = false;
                                        core.record("warning", "", &d.serial, "Android", format!("adb reverse tcp:{port} failed: {e}"));
                                    }
                                }
                                if ok {
                                    core.record("info", "", &d.serial, "Android", format!("Forwarded ports {} and {} with adb reverse", settings.insecure_port, settings.secure_port));
                                    reversed.insert(d.serial.clone());
                                }
                            }
                            if d.state == "device" && !core.has_log_task(&d.serial) {
                                start_logcat(core.clone(), adb.clone(), d.serial.clone());
                            }
                        }
                    }
                    Err(e) => adb_error = Some(e),
                }
            } else if settings.enable_android {
                adb_error = Some("adb not found. Install Android platform-tools, or set its path in Settings.".into());
            }
            for gone in android_seen.difference(&now_android) {
                reversed.remove(gone);
                core.remove_device(gone);
            }
            android_seen = now_android;
            if let Ok(mut s) = core.status.lock() {
                s.adb = adb.as_ref().map(|p| p.to_string_lossy().into_owned());
                s.adb_error = adb_error;
            }

            // ---- iOS simulators ----
            let mut now_ios = HashSet::new();
            if settings.enable_ios && xcrun {
                if let Ok(sims) = ios::booted().await {
                    for s in sims {
                        now_ios.insert(s.udid.clone());
                        if !ios_seen.contains(&s.udid) {
                            core.upsert_device(DeviceInfo {
                                serial: s.udid.clone(),
                                title: s.name.clone(),
                                os: "iOS".into(),
                                kind: "simulator".into(),
                                state: "connected".into(),
                                detail: s.runtime.clone(),
                            });
                            start_simlog(core.clone(), s.udid.clone());
                        }
                    }
                }
            }
            for gone in ios_seen.difference(&now_ios) {
                core.remove_device(gone);
            }
            ios_seen = now_ios;

            tokio::time::sleep(Duration::from_secs(2)).await;
        }
    });
}

impl Core {
    fn has_log_task(&self, serial: &str) -> bool {
        self.log_tasks.lock().map(|t| t.get(serial).map(|h| !h.is_finished()).unwrap_or(false)).unwrap_or(false)
    }
}

fn register_log_task(core: &Core, serial: &str, h: tokio::task::AbortHandle) {
    if let Some(old) = core.log_tasks.lock().ok().and_then(|mut t| t.insert(serial.to_string(), h)) {
        old.abort();
    }
}

/// `adb logcat -v threadtime -T 1`: from now on (Flipper clears the device's buffer; we don't).
/// Restarts while the device stays connected.
fn start_logcat(core: CoreRef, adb: PathBuf, serial: String) {
    let c = core.clone();
    let s = serial.clone();
    let task = tauri::async_runtime::spawn(async move {
        loop {
            let child = tokio::process::Command::new(&adb)
                .args(["-s", &s, "logcat", "-v", "threadtime", "-T", "1"])
                .stdin(std::process::Stdio::null())
                .stdout(std::process::Stdio::piped())
                .stderr(std::process::Stdio::null())
                .kill_on_drop(true)
                .spawn();
            if let Ok(mut child) = child {
                if let Some(out) = child.stdout.take() {
                    let mut lines = BufReader::new(out).lines();
                    while let Ok(Some(line)) = lines.next_line().await {
                        if let Some(l) = adb::parse_logcat(&line) {
                            c.push_log(LogEntry { serial: s.clone(), date: l.date, at: now_ms(), pid: l.pid, tid: l.tid, level: l.level, tag: l.tag, message: l.message });
                        }
                    }
                }
                let _ = child.kill().await;
            }
            if c.device(&s).map(|d| d.state != "device").unwrap_or(true) {
                break;
            }
            tokio::time::sleep(Duration::from_secs(2)).await;
        }
    });
    register_log_task(&core, &serial, task.inner().abort_handle());
}

fn start_simlog(core: CoreRef, udid: String) {
    let c = core.clone();
    let u = udid.clone();
    let task = tauri::async_runtime::spawn(async move {
        loop {
            if let Ok(mut child) = ios::log_command(&u).spawn() {
                if let Some(mut out) = child.stdout.take() {
                    let mut split = ios::JsonObjects::default();
                    let mut buf = vec![0u8; 64 * 1024];
                    let mut carry: Vec<u8> = Vec::new();
                    while let Ok(n) = out.read(&mut buf).await {
                        if n == 0 {
                            break;
                        }
                        carry.extend_from_slice(&buf[..n]);
                        // feed only whole UTF-8 sequences
                        let valid = match std::str::from_utf8(&carry) {
                            Ok(_) => carry.len(),
                            Err(e) => e.valid_up_to(),
                        };
                        let text = String::from_utf8_lossy(&carry[..valid]).into_owned();
                        carry.drain(..valid);
                        split.push(&text, |v| {
                            if let Some((date, pid, tid, level, tag, message)) = ios::parse_entry(&v) {
                                c.push_log(LogEntry { serial: u.clone(), date, at: now_ms(), pid, tid, level, tag, message });
                            }
                        });
                    }
                }
                let _ = child.kill().await;
            }
            if c.device(&u).is_none() {
                break;
            }
            tokio::time::sleep(Duration::from_secs(2)).await;
        }
    });
    register_log_task(&core, &udid, task.inner().abort_handle());
}
