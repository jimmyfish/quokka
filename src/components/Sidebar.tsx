import "./Sidebar.css";
import { useStore } from "../store";
import { useVersion, clientData } from "../lib/data";
import { PROFILER, pluginMeta, sortPlugins } from "../lib/plugins";
import { recording } from "../lib/profile";
import type { ClientInfo, DeviceInfo } from "../types";
import {
  Activity,
  Apple,
  Bot,
  Bug,
  ChevronDown,
  ChevronRight,
  Database,
  Globe,
  KeyRound,
  Layers,
  Monitor,
  Navigation,
  Puzzle,
  ScrollText,
  Smartphone,
  ico,
} from "./Icon";

function osIcon(os: string) {
  if (os === "Android") return <Bot {...ico} className="ico os-android" />;
  if (os === "iOS") return <Apple {...ico} className="ico os-ios" />;
  if (os === "MacOS" || os === "Windows") return <Monitor {...ico} className="ico os-other" />;
  return <Smartphone {...ico} className="ico" />;
}

function pluginIcon(id: string) {
  switch (pluginMeta(id).pane ?? id) {
    case "network":
      return <Globe {...ico} />;
    case "prefs":
      return <KeyRound {...ico} />;
    case "databases":
      return <Database {...ico} />;
    case "layout":
    case "inspector":
      return <Layers {...ico} />;
    case "Navigation":
      return <Navigation {...ico} />;
    case "CrashReporter":
      return <Bug {...ico} />;
    default:
      return <Puzzle {...ico} />;
  }
}

function kindLabel(d: DeviceInfo): string {
  switch (d.kind) {
    case "emulator":
      return "Emulator";
    case "simulator":
      return "Simulator";
    case "physical":
      return "Device";
    default:
      return d.os;
  }
}

/** The network count beside the plugin: how many requests so far. */
function NetCount({ client }: { client: string }) {
  useVersion(`net:${client}`);
  const n = clientData(client).net.list.length;
  return n ? <span className="count">{n}</span> : null;
}

/** Beside the profiler while it records, so a recording left running is never forgotten. */
function RecLabel({ client }: { client: string }) {
  useVersion(`prof:${client}`);
  return recording(client)?.running ? <span className="count sb-rec">recording</span> : null;
}

function AppRows({ c }: { c: ClientInfo }) {
  const sel = useStore((s) => s.selection);
  const collapsed = useStore((s) => !!s.collapsed[`app:${c.id}`]);
  const st = useStore.getState();
  return (
    <>
      <div className="row app-row" style={{ "--indent": "12px" } as React.CSSProperties}>
        <button type="button" className="row-main" onClick={() => st.toggle(`app:${c.id}`)} aria-expanded={!collapsed}>
          {collapsed ? <ChevronRight {...ico} className="ico caret" /> : <ChevronDown {...ico} className="ico caret" />}
          <span className="app-badge" aria-hidden="true">
            {c.app.slice(0, 1).toUpperCase()}
          </span>
          <span className="name" title={c.appId ?? c.app}>
            {c.app}
          </span>
          {!c.ready && <span className="spinner sb-spin" />}
        </button>
      </div>
      {!collapsed && (
        <div className="row" style={{ "--indent": "36px" } as React.CSSProperties} aria-current={sel?.kind === "client" && sel.client === c.id && sel.plugin === PROFILER ? "page" : undefined}>
          <button type="button" className="row-main" onClick={() => st.select({ kind: "client", client: c.id, plugin: PROFILER })}>
            <Activity {...ico} />
            <span className="name">Profiler</span>
            <RecLabel client={c.id} />
          </button>
        </div>
      )}
      {!collapsed &&
        sortPlugins(c.plugins).map((p) => (
          <div key={p} className="row" style={{ "--indent": "36px" } as React.CSSProperties} aria-current={sel?.kind === "client" && sel.client === c.id && sel.plugin === p ? "page" : undefined}>
            <button type="button" className="row-main" onClick={() => st.select({ kind: "client", client: c.id, plugin: p })}>
              {pluginIcon(p)}
              <span className="name">{pluginMeta(p).title}</span>
              {p === "Network" && <NetCount client={c.id} />}
            </button>
          </div>
        ))}
    </>
  );
}

function DeviceRows({ d, apps }: { d: DeviceInfo; apps: ClientInfo[] }) {
  const sel = useStore((s) => s.selection);
  const collapsed = useStore((s) => !!s.collapsed[`dev:${d.serial}`]);
  const unseen = useStore((s) => s.unseenCrashes[d.serial] ?? 0);
  const st = useStore.getState();
  const ok = d.state === "device" || d.state === "connected";
  const devicePlugins = d.kind !== "dummy";
  const cur = (p: "logs" | "crashes" | "automator") => (sel?.kind === "device" && sel.serial === d.serial && sel.plugin === p ? "page" : undefined);
  return (
    <div className="dev">
      <div className="row dev-row">
        <button type="button" className="row-main" onClick={() => st.toggle(`dev:${d.serial}`)} aria-expanded={!collapsed} title={d.detail}>
          {collapsed ? <ChevronRight {...ico} className="ico caret" /> : <ChevronDown {...ico} className="ico caret" />}
          {osIcon(d.os)}
          <span className="name">{d.title}</span>
          <span className="dev-kind">{kindLabel(d)}</span>
          {!ok && <span className="dot warn" title={d.detail} />}
        </button>
      </div>
      {!collapsed && (
        <>
          {!ok && <div className="dev-note">{d.detail}</div>}
          {devicePlugins && (
            <>
              <div className="row" style={{ "--indent": "12px" } as React.CSSProperties} aria-current={cur("logs")}>
                <button type="button" className="row-main" onClick={() => st.select({ kind: "device", serial: d.serial, plugin: "logs" })}>
                  <ScrollText {...ico} />
                  <span className="name">Logs</span>
                </button>
              </div>
              {d.os === "Android" && (
                <div className="row" style={{ "--indent": "12px" } as React.CSSProperties} aria-current={cur("automator")}>
                  <button type="button" className="row-main" onClick={() => st.select({ kind: "device", serial: d.serial, plugin: "automator" })}>
                    <Layers {...ico} />
                    <span className="name">UI Automator</span>
                  </button>
                </div>
              )}
            </>
          )}
          <div className="row" style={{ "--indent": "12px" } as React.CSSProperties} aria-current={cur("crashes")}>
            <button type="button" className="row-main" onClick={() => st.select({ kind: "device", serial: d.serial, plugin: "crashes" })}>
              <Bug {...ico} />
              <span className="name">Crashes</span>
              {unseen > 0 && <span className="badge">{unseen}</span>}
            </button>
          </div>
          {apps.map((c) => (
            <AppRows key={c.id} c={c} />
          ))}
          {ok && apps.length === 0 && <div className="dev-note">No app connected</div>}
        </>
      )}
    </div>
  );
}

export function Sidebar({ onResizeStart }: { onResizeStart: (e: React.MouseEvent) => void }) {
  const devices = useStore((s) => s.devices);
  const clients = useStore((s) => s.clients);
  const status = useStore((s) => s.status);
  const byDevice = new Map<string, ClientInfo[]>();
  for (const c of clients) {
    const l = byDevice.get(c.deviceId) ?? [];
    l.push(c);
    byDevice.set(c.deviceId, l);
  }
  return (
    <aside className="sidebar">
      <div className="side-head">
        <h2>Devices</h2>
        <span className="muted">{devices.length || ""}</span>
      </div>
      <div className="tree">
        {devices.length === 0 ? (
          <div className="empty side-empty">
            <strong>No devices</strong>
            <p>
              {status?.adbError && status.adbError.startsWith("adb not found")
                ? "adb was not found. Install Android platform-tools, or start an iOS simulator."
                : "Plug in a phone with USB debugging on, or start an emulator or a simulator."}
            </p>
          </div>
        ) : (
          devices.map((d) => <DeviceRows key={d.serial} d={d} apps={byDevice.get(d.serial) ?? []} />)
        )}
      </div>
      <div className="side-resize" onMouseDown={onResizeStart} role="separator" aria-orientation="vertical" aria-label="Resize sidebar" />
    </aside>
  );
}
