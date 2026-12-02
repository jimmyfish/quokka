import "./App.css";
import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { autoSelect, useStore } from "./store";
import { Sidebar } from "./components/Sidebar";
import { Modals } from "./components/Modals";
import { LogsPane } from "./components/LogsPane";
import { CrashesPane } from "./components/CrashesPane";
import { NetworkPane } from "./components/NetworkPane";
import { PrefsPane } from "./components/PrefsPane";
import { DatabasesPane } from "./components/DatabasesPane";
import { InspectorPane } from "./components/InspectorPane";
import { LayoutPane } from "./components/LayoutPane";
import { AutomatorPane } from "./components/AutomatorPane";
import { ProfilerPane } from "./components/ProfilerPane";
import { PluginConsole } from "./components/PluginConsole";
import { ConnectionsPane } from "./components/ConnectionsPane";
import { WorkHead } from "./components/WorkHead";
import { ServerCard } from "./components/ServerCard";
import { DevChip } from "./components/DevChip";
import { UpdateChip } from "./components/UpdateChip";
import { useUpdates } from "./updates";
import { pluginMeta } from "./lib/plugins";
import { DEFAULT_SCHEME, findScheme, isDark, schemeTokens } from "./lib/themes";
import { Cable, ListTree, PanelLeft, Settings2, ico, icoLg } from "./components/Icon";

const SIDEBAR_DEFAULT = 280;
const SIDEBAR_MIN = 220;
const SIDEBAR_MAX = 520;

/**
 * Theme picks the look (Auto follows the OS), the look picks a slot, the slot holds a colour scheme.
 * Built-in schemes are tokens.css under data-theme; any other scheme also writes its tokens inline on :root.
 */
function useTheme() {
  const theme = useStore((st) => st.settings.theme) ?? "auto";
  const lightScheme = useStore((st) => st.settings.lightScheme) ?? DEFAULT_SCHEME.light;
  const darkScheme = useStore((st) => st.settings.darkScheme) ?? DEFAULT_SCHEME.dark;
  const [osDark, setOsDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setOsDark(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    const look = theme === "auto" ? (osDark ? "dark" : "light") : theme;
    const id = look === "dark" ? darkScheme : lightScheme;
    const scheme = findScheme(id);
    const vars = scheme ? schemeTokens(scheme) : {};
    root.dataset.theme = scheme ? (isDark(scheme) ? "dark" : "light") : id === "quokka-dark" ? "dark" : id === "quokka-light" ? "light" : look;
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
    return () => {
      for (const k of Object.keys(vars)) root.style.removeProperty(k);
    };
  }, [theme, osDark, lightScheme, darkScheme]);
}

const UI_FALLBACK = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO_FALLBACK = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
/** A family picked in Settings ("JetBrains Mono") becomes a quoted stack with system fallbacks; a full stack is used as is. */
function stack(font: string | undefined, fallback: string): string | undefined {
  const f = font?.trim();
  if (!f) return undefined;
  return f.includes(",") ? f : `"${f.replace(/"/g, "")}", ${fallback}`;
}

/** The three user fonts and their sizes as tokens on <html>; empty settings keep the CSS defaults. */
function useTypeTokens() {
  const s = useStore((st) => st.settings);
  useEffect(() => {
    const root = document.documentElement.style;
    const set = (prop: string, v: string | undefined) => (v ? root.setProperty(prop, v) : root.removeProperty(prop));
    set("--font-ui", stack(s.fontUi, UI_FALLBACK));
    set("--font-table", stack(s.fontTable, MONO_FALLBACK));
    set("--font-mono", stack(s.fontMono, MONO_FALLBACK));
    set("--font-size-ui", s.fontSizeUi ? `${s.fontSizeUi}px` : undefined);
    set("--font-size-table", s.fontSizeTable ? `${s.fontSizeTable}px` : undefined);
    set("--font-size-code", s.fontSizeCode ? `${s.fontSizeCode}px` : undefined);
  }, [s.fontUi, s.fontTable, s.fontMono, s.fontSizeUi, s.fontSizeTable, s.fontSizeCode]);
}

/**
 * Title strip, right of the native traffic lights: the chips (dev build, or an update to act on), then the sidebar
 * toggle beside Settings. The toggle and Settings keep one place whether a chip shows or not. Drag it to move the window.
 */
function AppStrip() {
  const settingsOpen = useStore((s) => s.modal?.kind === "settings");
  const sidebarShown = useStore((s) => !s.settings.sidebarHidden);
  const st = useStore.getState();
  return (
    <div className="app-strip" data-tauri-drag-region>
      <div className="strip-end">
        <div className="strip-chips">
          <DevChip />
          <UpdateChip />
        </div>
        <div className="strip-layout" role="group" aria-label="Layout">
          <button
            type="button"
            className="icon-btn"
            title="Sidebar  ⌘\"
            aria-label={sidebarShown ? "Hide sidebar" : "Show sidebar"}
            aria-pressed={sidebarShown}
            onClick={() => void st.setSettings({ sidebarHidden: sidebarShown })}
          >
            <PanelLeft {...ico} />
          </button>
        </div>
        <button type="button" className="icon-btn strip-settings" title="Settings  ⌘," aria-label="Settings" aria-expanded={settingsOpen} onClick={() => st.openModal({ kind: "settings" })}>
          <Settings2 {...ico} />
        </button>
      </div>
    </div>
  );
}

function Work() {
  const sel = useStore((s) => s.selection);
  const client = useStore((s) => (sel?.kind === "client" ? s.clients.find((c) => c.id === sel.client) : undefined));
  const device = useStore((s) => (sel?.kind === "device" ? s.devices.find((d) => d.serial === sel.serial) : undefined));
  if (!sel)
    return (
      <div className="state">
        <div className="empty">
          <img className="empty-mark" src="/app-icon.png" alt="" />
          <strong>No device or app yet</strong>
          <p>Start an Android emulator or an iOS simulator, then open a debug build of an app that has the Flipper SDK. It connects automatically.</p>
          <button type="button" className="link" onClick={() => useStore.getState().select({ kind: "connections" })}>
            How apps connect
          </button>
        </div>
      </div>
    );
  if (sel.kind === "connections") return <ConnectionsPane />;
  if (sel.kind === "device") {
    if (!device)
      return (
        <div className="state">
          <div className="empty">
            <strong>Device disconnected</strong>
          </div>
        </div>
      );
    return (
      <>
        <WorkHead device={device} />
        {sel.plugin === "logs" ? (
          <LogsPane key={device.serial} serial={device.serial} />
        ) : sel.plugin === "automator" ? (
          <AutomatorPane key={device.serial} serial={device.serial} />
        ) : (
          <CrashesPane key={device.serial} serial={device.serial} />
        )}
      </>
    );
  }
  if (!client)
    return (
      <div className="state">
        <div className="empty">
          <strong>App disconnected</strong>
          <p>It shows up again when the app reconnects.</p>
        </div>
      </div>
    );
  if (!client.ready)
    return (
      <div className="state">
        <div className="empty">
          <span className="spinner" />
          <strong>Asking {client.app} for its plugins</strong>
        </div>
      </div>
    );
  const meta = pluginMeta(sel.plugin);
  const k = `${client.id}:${sel.plugin}`;
  return (
    <>
      <WorkHead client={client} plugin={sel.plugin} />
      {meta.pane === "network" ? (
        <NetworkPane key={k} client={client} />
      ) : meta.pane === "prefs" ? (
        <PrefsPane key={k} client={client} />
      ) : meta.pane === "databases" ? (
        <DatabasesPane key={k} client={client} />
      ) : meta.pane === "layout" ? (
        <LayoutPane key={k} client={client} />
      ) : meta.pane === "inspector" ? (
        <InspectorPane key={k} client={client} />
      ) : meta.pane === "profiler" ? (
        <ProfilerPane key={k} client={client} />
      ) : (
        <PluginConsole key={k} client={client} plugin={sel.plugin} />
      )}
    </>
  );
}

export default function App() {
  const loaded = useStore((s) => s.loaded);
  const toast = useStore((s) => s.toast);
  const sel = useStore((s) => s.selection);
  const settings = useStore((s) => s.settings);
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const width = liveWidth ?? settings.sidebarWidth ?? SIDEBAR_DEFAULT;
  useTheme();
  useTypeTokens();

  useEffect(() => {
    void useStore.getState().init();
  }, []);

  // On macOS the View menu owns ⌘\ and ⇧⌘L (lib.rs); elsewhere there is no app menu, so the keys are caught here.
  useEffect(() => {
    if (/Mac/.test(navigator.platform)) return;
    const on = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const s = useStore.getState();
      if (e.key === "\\" && !e.shiftKey) {
        e.preventDefault();
        void s.setSettings({ sidebarHidden: !s.settings.sidebarHidden });
      } else if (e.shiftKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        s.flipNetDetail();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  // Updates: one quiet check once settings have loaded (Settings > Updates can turn it off), and
  // "Check for Updates…" in the app menu, which opens the chip's popover or Settings > Updates
  useEffect(() => {
    if (!loaded || useStore.getState().settings.autoUpdateCheck === false) return;
    void useUpdates.getState().check({ quiet: true });
  }, [loaded]);
  useEffect(() => {
    const unlisten = listen("menu:check-updates", async () => {
      const u = useUpdates.getState();
      const busy = ["downloading", "installing", "ready"].includes(u.state.kind);
      const s = busy ? u.state : await u.check();
      if (s.kind === "available" || busy) u.setPopover(true);
      else useStore.getState().openModal({ kind: "settings", section: "updates" });
    });
    return () => {
      void unlisten.then((off) => off());
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.compact) root.dataset.density = "compact";
    else delete root.dataset.density;
  }, [settings.compact]);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const x0 = e.clientX;
    const w0 = width;
    let w = w0;
    document.body.classList.add("col-resizing");
    const move = (ev: MouseEvent) => {
      w = Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, w0 + ev.clientX - x0));
      setLiveWidth(w);
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      document.body.classList.remove("col-resizing");
      void useStore.getState().setSettings({ sidebarWidth: w });
      setLiveWidth(null);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  if (!loaded) return <div className="boot" />;
  const onConnections = sel?.kind === "connections";
  const sidebarHidden = !!settings.sidebarHidden;

  return (
    <div className="app" data-sidebar={sidebarHidden ? "hidden" : undefined}>
      <AppStrip />
      <nav className="rail" aria-label="Sections">
        <button
          type="button"
          className="rail-item"
          aria-label="Devices and apps"
          title="Devices and apps"
          aria-current={!onConnections ? "page" : undefined}
          onClick={() => {
            const s = useStore.getState();
            // the rail is the way back to a hidden sidebar
            if (s.settings.sidebarHidden) void s.setSettings({ sidebarHidden: false });
            if (s.selection?.kind === "connections") {
              s.select(null);
              autoSelect();
            }
          }}
        >
          <ListTree {...icoLg} />
        </button>
        <button type="button" className="rail-item" aria-label="Connections" title="Connections" aria-current={onConnections ? "page" : undefined} onClick={() => useStore.getState().select({ kind: "connections" })}>
          <Cable {...icoLg} />
        </button>
        <ServerCard />
      </nav>
      <div className="panel" style={{ gridTemplateColumns: sidebarHidden ? "minmax(0, 1fr)" : `${width}px minmax(0, 1fr)` }}>
        {!sidebarHidden && <Sidebar onResizeStart={startResize} />}
        <main className="work">
          <Work />
        </main>
      </div>
      <Modals />
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
