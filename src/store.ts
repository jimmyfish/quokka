import { create } from "zustand";
import { listen } from "@tauri-apps/api/event";
import { api, appKey } from "./lib/api";
import { HISTORY_DEFAULT, loadHistory, recordResponse, setHistoryLimit } from "./lib/history";
import { syncMocks } from "./lib/mocks";
import { stopRecording } from "./lib/profile";
import { listenData } from "./lib/data";
import { PROFILER, pluginMeta, sortPlugins } from "./lib/plugins";
import type { ClientInfo, ConnRecord, Crash, DeviceInfo, Recording, Selection, ServerStatus, Settings } from "./types";

/** Settings sections, in sidebar order. */
export type SettingsSection = "appearance" | "devices" | "connections" | "network" | "updates";

export type Modal = { kind: "settings"; section?: SettingsSection } | { kind: "about" } | { kind: "screenshot"; serial: string; title: string; app?: string; at: number; data: string }
  | { kind: "recording"; title: string; app?: string; at: number; rec: Recording }
  | null;

interface State {
  loaded: boolean;
  settings: Settings;
  status: ServerStatus | null;
  devices: DeviceInfo[];
  clients: ClientInfo[];
  records: ConnRecord[];
  selection: Selection;
  modal: Modal;
  toast: string | null;
  /** collapsed device / app rows in the sidebar */
  collapsed: Record<string, boolean>;
  /** crashes not yet seen, per device */
  unseenCrashes: Record<string, number>;

  init(): Promise<void>;
  setSettings(patch: Partial<Settings>): Promise<void>;
  /** ⇧⌘L: flip the Network detail between right and bottom; does nothing while another pane is shown. */
  flipNetDetail(): void;
  select(sel: Selection): void;
  openModal(m: Modal): void;
  flash(msg: string): void;
  toggle(key: string): void;
}

const DEFAULTS: Settings = { insecurePort: 9089, securePort: 9088, enableAndroid: true, enableIos: true, adbPath: "", historyLimit: HISTORY_DEFAULT };

/** Plugins started on each connection: `${client}@${connectedAt}` → plugin ids sent `init`. */
const started = new Map<string, Set<string>>();
const connKey = (c: ClientInfo) => `${c.id}@${c.connectedAt}`;

function startPlugin(c: ClientInfo, plugin: string) {
  // quokka's own panes (the profiler) are not plugins in the app
  if (!c.plugins.includes(plugin)) return;
  const key = connKey(c);
  let s = started.get(key);
  if (!s) started.set(key, (s = new Set()));
  if (s.has(plugin)) return;
  s.add(plugin);
  void api.send(c.id, "init", { plugin }).catch(() => {});
  // the SDK drops its mocks on every disconnect: hand them over again once Network is listening
  if (plugin === "Network") void syncMocks(c).catch(() => {});
}

function stopPlugin(c: ClientInfo, plugin: string) {
  const s = started.get(connKey(c));
  if (!s?.has(plugin)) return;
  s.delete(plugin);
  void api.send(c.id, "deinit", { plugin }).catch(() => {});
}

/** When an app's plugin list arrives: start every plugin that is cheap to keep running, so Network records
 *  from the first request on. Busy ones (UI debugger, images) start when opened. */
function onClients(list: ClientInfo[]) {
  for (const c of list) {
    if (!c.ready) continue;
    if (c.plugins.includes("Network")) void loadHistory(appKey(c));
    for (const p of c.plugins) if (!pluginMeta(p).heavy || c.backgroundPlugins.includes(p)) startPlugin(c, p);
  }
  const live = new Set(list.map(connKey));
  for (const k of [...started.keys()]) if (!live.has(k)) started.delete(k);
  // an app that is gone stops being profiled
  const ids = new Set(list.map((c) => c.id));
  for (const id of profiled) if (!ids.has(id)) stopRecording(id);
  profiled = ids;
}

let profiled = new Set<string>();
let toastTimer = 0;
let initStarted = false;

export const useStore = create<State>((set, get) => ({
  loaded: false,
  settings: DEFAULTS,
  status: null,
  devices: [],
  clients: [],
  records: [],
  selection: null,
  modal: null,
  toast: null,
  collapsed: {},
  unseenCrashes: {},

  async init() {
    // React StrictMode mounts twice in dev: listen once, or every event is handled twice
    if (initStarted) return;
    initStarted = true;
    const [settings, status, devices, clients, records] = await Promise.all([
      api.loadSettings().catch(() => DEFAULTS),
      api.serverStatus().catch(() => null),
      api.listDevices().catch(() => []),
      api.listClients().catch(() => []),
      api.connectionLog().catch(() => []),
    ]);
    set({ settings: { ...DEFAULTS, ...settings }, status, devices, clients, records, loaded: true });
    setHistoryLimit(get().settings.historyLimit);
    onClients(clients);
    autoSelect();

    void listen<DeviceInfo[]>("devices", (e) => {
      set({ devices: e.payload });
      autoSelect();
    });
    void listen<ClientInfo[]>("clients", (e) => {
      const before = get().clients;
      set({ clients: e.payload });
      onClients(e.payload);
      // the selected app went away and came back under the same id: keep it; gone for good: fall back to its device
      const sel = get().selection;
      if (sel?.kind === "client" && !e.payload.some((c) => c.id === sel.client)) {
        const gone = before.find((c) => c.id === sel.client);
        if (gone && get().devices.some((d) => d.serial === gone.deviceId)) set({ selection: { kind: "device", serial: gone.deviceId, plugin: "logs" } });
      } else if (sel?.kind === "client") {
        // reconnected: the plugin it shows must be started again on the new connection
        const c = e.payload.find((x) => x.id === sel.client);
        if (c?.ready && c.plugins.includes(sel.plugin)) startPlugin(c, sel.plugin);
      }
      autoSelect();
    });
    void listen<ConnRecord>("conn:record", (e) => set((s) => ({ records: [...s.records.slice(-1999), e.payload] })));
    void listen<ServerStatus>("server:status", (e) => set({ status: e.payload }));
    void listen("menu:settings", () => get().openModal({ kind: "settings" }));
    void listen("menu:about", () => get().openModal({ kind: "about" }));
    void listen("menu:toggle-sidebar", () => void get().setSettings({ sidebarHidden: !get().settings.sidebarHidden }));
    void listen("menu:flip-detail", () => get().flipNetDetail());
    // the server starts after the window: catch its status if the event came first
    window.setTimeout(() => void api.serverStatus().then((status) => set({ status })).catch(() => {}), 1500);

    listenData({
      resolveClient: (id) => {
        const c = get().clients.find((x) => x.id === id);
        return c ? { serial: c.deviceId, app: c.app } : undefined;
      },
      onCrash: (c: Omit<Crash, "id">) => {
        const sel = get().selection;
        if (sel?.kind === "device" && sel.serial === c.serial && sel.plugin === "crashes") return;
        set((s) => ({ unseenCrashes: { ...s.unseenCrashes, [c.serial]: (s.unseenCrashes[c.serial] ?? 0) + 1 } }));
        get().flash(`${c.app ? c.app + " crashed" : "Crash"}: ${c.name}`);
      },
      onResponse: (client, r) => {
        const c = get().clients.find((x) => x.id === client);
        if (c) recordResponse(appKey(c), r);
      },
    });
  },

  flipNetDetail() {
    const sel = get().selection;
    if (sel?.kind !== "client" || pluginMeta(sel.plugin).pane !== "network") return;
    void get().setSettings({ detailBottom: !get().settings.detailBottom });
  },
  async setSettings(patch) {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    if (patch.historyLimit != null) setHistoryLimit(patch.historyLimit);
    try {
      await api.saveSettings(settings);
    } catch (e) {
      get().flash(String(e));
    }
  },

  select(sel) {
    const prev = get().selection;
    if (prev?.kind === "client" && !(sel?.kind === "client" && sel.client === prev.client && sel.plugin === prev.plugin)) {
      const c = get().clients.find((x) => x.id === prev.client);
      if (c && pluginMeta(prev.plugin).heavy && !c.backgroundPlugins.includes(prev.plugin)) stopPlugin(c, prev.plugin);
    }
    if (sel?.kind === "client") {
      const c = get().clients.find((x) => x.id === sel.client);
      if (c?.ready) startPlugin(c, sel.plugin);
    }
    if (sel?.kind === "device" && sel.plugin === "crashes") set((s) => ({ unseenCrashes: { ...s.unseenCrashes, [sel.serial]: 0 } }));
    set({ selection: sel });
  },

  openModal(m) {
    set({ modal: m });
  },

  flash(msg) {
    set({ toast: msg });
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => set({ toast: null }), 3200);
  },

  toggle(key) {
    set((s) => ({ collapsed: { ...s.collapsed, [key]: !s.collapsed[key] } }));
  },
}));

/** Nothing chosen yet: the first app's Network (or first plugin), else the first device's logs. */
export function autoSelect() {
  const s = useStore.getState();
  if (s.selection) return;
  const c = s.clients.find((x) => x.ready && x.plugins.length);
  if (c) {
    const shown = sortPlugins(c.plugins);
    s.select({ kind: "client", client: c.id, plugin: shown.includes("Network") ? "Network" : shown[0] ?? PROFILER });
    return;
  }
  const d = s.devices.find((x) => x.kind !== "dummy");
  if (d) s.select({ kind: "device", serial: d.serial, plugin: "logs" });
}

// Dev only: this module holds live event listeners, so a hot swap would leave the old ones running next to
// the new. Reload the page instead.
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
