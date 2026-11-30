import "./Modals.css";
import { useEffect, useState, type ReactNode } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { getVersion } from "@tauri-apps/api/app";
import { useStore } from "../store";
import { api, errText } from "../lib/api";
import { systemFonts } from "../lib/fonts";
import { BUILTIN, DEFAULT_SCHEME, FAMILIES, SCHEMES, schemeSwatch, type BuiltinId } from "../lib/themes";
import { HISTORY_SIZES } from "../lib/history";
import type { Settings } from "../types";
import { Cable, Download, FolderOpen, Network, ShieldCheck, Smartphone, Type, ico } from "./Icon";

function useEsc(close: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [close]);
}

function SetItem({ label, desc, htmlFor, children }: { label: ReactNode; desc?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="set-item">
      <div className="set-text">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span className="set-label">{label}</span>}
        {desc && <span className="desc">{desc}</span>}
      </div>
      <div className="set-ctl">{children}</div>
    </div>
  );
}

function SchemeRow(p: { id: string; label: string; value: string; onChange: (id: string) => void }) {
  const [bg, ...dots] = schemeSwatch(p.value);
  return (
    <SetItem label={p.label} htmlFor={p.id}>
      <span className="scheme-dots" aria-hidden="true" style={{ background: bg }}>
        {dots.map((c, i) => (
          <i key={i} style={{ background: c }} />
        ))}
      </span>
      <select id={p.id} className="field set-scheme" value={p.value} onChange={(e) => p.onChange(e.target.value)}>
        <optgroup label="quokka">
          {(Object.keys(BUILTIN) as BuiltinId[]).map((id) => (
            <option key={id} value={id}>
              {BUILTIN[id].name}
            </option>
          ))}
        </optgroup>
        {FAMILIES.map((f) => (
          <optgroup key={f} label={f}>
            {SCHEMES.filter((s) => s.family === f).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </SetItem>
  );
}

function FontRow(p: { id: string; label: string; desc: string; placeholder: string; fonts: string[]; font?: string; size: number; sizes: number[]; onFont: (v: string | undefined) => void; onSize: (n: number) => void }) {
  return (
    <SetItem label={p.label} desc={p.desc} htmlFor={p.id}>
      <input id={p.id} className="field set-font" list={`${p.id}-list`} placeholder={p.placeholder} spellCheck={false} value={p.font ?? ""} onChange={(e) => p.onFont(e.target.value.trim() ? e.target.value : undefined)} />
      <datalist id={`${p.id}-list`}>
        {p.fonts.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <select className="field set-size" aria-label={`${p.label} size`} value={p.size} onChange={(e) => p.onSize(Number(e.target.value))}>
        {p.sizes.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </SetItem>
  );
}

const UI_FONTS = ["SF Pro", "Helvetica Neue", "Avenir Next", "Inter", "Georgia"];
const MONO_FONTS = ["SF Mono", "Menlo", "Monaco", "Courier New", "JetBrains Mono"];

function AppearancePane() {
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.setSettings);
  const theme = settings.theme ?? "auto";
  const [fonts, setFonts] = useState({ all: UI_FONTS, mono: MONO_FONTS });
  useEffect(() => {
    let live = true;
    void systemFonts().then((f) => {
      if (live && f.all.length) setFonts({ all: f.all, mono: f.mono.length ? f.mono : MONO_FONTS });
    });
    return () => {
      live = false;
    };
  }, []);
  const size = (def: number, key: keyof Settings) => (n: number) => void set({ [key]: n === def ? undefined : n });
  return (
    <div className="set-pane">
      <h3>Appearance</h3>
      <div className="set-list">
        <SetItem label="Theme">
          <div className="seg seg--lg" role="group" aria-label="Theme">
            {(["auto", "light", "dark"] as const).map((t) => (
              <button key={t} type="button" aria-pressed={theme === t} onClick={() => void set({ theme: t === "auto" ? undefined : t })}>
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </SetItem>
        {theme === "auto" ? (
          <>
            <SchemeRow id="set-scheme-light" label="Light theme" value={settings.lightScheme ?? DEFAULT_SCHEME.light} onChange={(lightScheme) => void set({ lightScheme })} />
            <SchemeRow id="set-scheme-dark" label="Dark theme" value={settings.darkScheme ?? DEFAULT_SCHEME.dark} onChange={(darkScheme) => void set({ darkScheme })} />
          </>
        ) : (
          <SchemeRow
            id="set-scheme"
            label="Color scheme"
            value={(theme === "dark" ? settings.darkScheme : settings.lightScheme) ?? DEFAULT_SCHEME[theme]}
            onChange={(v) => void set(theme === "dark" ? { darkScheme: v } : { lightScheme: v })}
          />
        )}
        <FontRow id="set-ui-font" label="Interface font" desc="Menus, the sidebar, dialogs" placeholder="System default" fonts={fonts.all} font={settings.fontUi} size={settings.fontSizeUi ?? 14} sizes={[12, 13, 14, 15, 16]} onFont={(fontUi) => void set({ fontUi })} onSize={size(14, "fontSizeUi")} />
        <FontRow id="set-table-font" label="Table font" desc="Logs, requests, database rows" placeholder="System monospace" fonts={fonts.all} font={settings.fontTable} size={settings.fontSizeTable ?? 13} sizes={[11, 12, 13, 14, 15, 16]} onFont={(fontTable) => void set({ fontTable })} onSize={size(13, "fontSizeTable")} />
        <FontRow id="set-code-font" label="Code font" desc="Bodies, JSON, SQL, mocks" placeholder="System monospace" fonts={fonts.mono} font={settings.fontMono} size={settings.fontSizeCode ?? 13} sizes={[11, 12, 13, 14, 15, 16, 18]} onFont={(fontMono) => void set({ fontMono })} onSize={size(13, "fontSizeCode")} />
        <div className="set-sample" aria-label="Sample">
          <span className="set-sample-ui">
            Network <span className="muted">quokka sample on Pixel 8</span>
          </span>
          <code className="set-sample-table">
            12:40:37 <span className="m-get">GET</span> <span className="st-2">200</span> /todos/1
          </code>
          <code>
            <span className="j-key">&quot;title&quot;</span>
            <span className="j-punct">: </span>
            <span className="j-str">&quot;delectus aut autem&quot;</span>
          </code>
        </div>
      </div>
      <button
        type="button"
        className="link set-reset"
        onClick={() => void set({ theme: undefined, lightScheme: undefined, darkScheme: undefined, fontUi: undefined, fontTable: undefined, fontMono: undefined, fontSizeUi: undefined, fontSizeTable: undefined, fontSizeCode: undefined })}
      >
        Reset to defaults
      </button>
    </div>
  );
}

function DevicesPane() {
  const settings = useStore((s) => s.settings);
  const status = useStore((s) => s.status);
  const set = useStore((s) => s.setSettings);
  return (
    <div className="set-pane">
      <h3>Devices</h3>
      <div className="set-list">
        <SetItem label="Android" desc="Emulators and phones through adb" htmlFor="set-android">
          <input id="set-android" className="switch" type="checkbox" role="switch" checked={settings.enableAndroid} onChange={(e) => void set({ enableAndroid: e.target.checked })} />
        </SetItem>
        <SetItem label="iOS simulators" desc="Through Xcode’s simctl" htmlFor="set-ios">
          <input id="set-ios" className="switch" type="checkbox" role="switch" checked={settings.enableIos} onChange={(e) => void set({ enableIos: e.target.checked })} />
        </SetItem>
        <SetItem label="adb" desc="Leave empty to find it automatically" htmlFor="set-adb">
          <input id="set-adb" className="field set-path" placeholder={status?.adb ?? "Found automatically"} value={settings.adbPath} onChange={(e) => void set({ adbPath: e.target.value })} spellCheck={false} />
        </SetItem>
      </div>
    </div>
  );
}

/** A port: written to settings while it holds a valid number that is not the other port. */
function PortField({ id, value, other, onChange }: { id: string; value: number; other: number; onChange: (n: number) => void }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return (
    <input
      id={id}
      className="field set-port"
      inputMode="numeric"
      value={v}
      onChange={(e) => {
        const t = e.target.value.replace(/\D/g, "").slice(0, 5);
        setV(t);
        const n = Number(t);
        if (n > 0 && n < 65536 && n !== other) onChange(n);
      }}
      onBlur={() => setV(String(value))}
    />
  );
}

function ConnectionsPane() {
  const settings = useStore((s) => s.settings);
  const status = useStore((s) => s.status);
  const set = useStore((s) => s.setSettings);
  const [confirmReset, setConfirmReset] = useState(false);
  const restart = !!status && (status.insecurePort !== settings.insecurePort || status.securePort !== settings.securePort);
  const reset = async () => {
    try {
      const st = await api.resetCertificates();
      useStore.setState({ status: st });
      useStore.getState().flash("New certificate authority made. Apps redo the exchange on their next connection.");
      setConfirmReset(false);
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };
  return (
    <div className="set-pane">
      <h3>Connections</h3>
      <div className="set-list">
        <SetItem label="Certificate exchange port" desc="The Flipper SDK connects here first" htmlFor="set-port-in">
          <PortField id="set-port-in" value={settings.insecurePort} other={settings.securePort} onChange={(insecurePort) => void set({ insecurePort })} />
        </SetItem>
        <SetItem label="Secure port" desc="Mutual TLS, after the exchange" htmlFor="set-port-sec">
          <PortField id="set-port-sec" value={settings.securePort} other={settings.insecurePort} onChange={(securePort) => void set({ securePort })} />
        </SetItem>
      </div>
      <p className="st-hint">
        Apps use 9089 and 9088 unless they set FLIPPER_ALT_INSECURE_PORT and FLIPPER_ALT_SECURE_PORT.
        {restart && <strong className="st-warn"> Restart quokka to listen on the new ports.</strong>}
      </p>
      <div className="set-list">
        <SetItem label="Certificate authority" desc="Signs each app’s certificate; kept on this Mac only">
          <button type="button" className="btn" onClick={() => status?.certsDir && void revealItemInDir(status.certsDir).catch((e) => useStore.getState().flash(errText(e)))}>
            <FolderOpen {...ico} />
            Show in Finder
          </button>
        </SetItem>
        <SetItem label="Make a new one" desc={confirmReset ? "Every app’s certificate stops working; each redoes the exchange after two failed connections" : "Apps redo the exchange automatically"}>
          {confirmReset ? (
            <>
              <button type="button" className="btn btn--quiet" onClick={() => setConfirmReset(false)}>
                Keep it
              </button>
              <button type="button" className="btn btn--danger" onClick={() => void reset()}>
                Make a new one
              </button>
            </>
          ) : (
            <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
              <ShieldCheck {...ico} />
              New authority…
            </button>
          )}
        </SetItem>
      </div>
    </div>
  );
}

function NetworkPrefsPane() {
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.setSettings);
  const limit = settings.historyLimit;
  // settings.json may hold a size the menu does not offer: show it too, so the select tells the truth
  const sizes = HISTORY_SIZES.includes(limit) ? HISTORY_SIZES : [...HISTORY_SIZES, limit].sort((a, b) => a - b);
  return (
    <div className="set-pane">
      <h3>Network</h3>
      <div className="set-list">
        <SetItem label="Response history" desc="Responses kept per app, on disk and across restarts" htmlFor="set-history">
          <select id="set-history" className="field set-history" value={limit} onChange={(e) => void set({ historyLimit: Number(e.target.value) })}>
            {sizes.map((n) => (
              <option key={n} value={n}>
                {n.toLocaleString()}
              </option>
            ))}
          </select>
        </SetItem>
      </div>
      <p className="st-hint">A smaller size drops the oldest saved responses. Each one keeps its bodies, so a large history can take a lot of disk and memory.</p>
    </div>
  );
}

type Section = "appearance" | "devices" | "connections" | "network";

/** Settings apply as they change; there is nothing to save. */
function SettingsDialog({ close }: { close: () => void }) {
  const [section, setSection] = useState<Section>("appearance");
  useEsc(close);
  const items: [Section, string, ReactNode][] = [
    ["appearance", "Appearance", <Type {...ico} key="a" />],
    ["devices", "Devices", <Smartphone {...ico} key="d" />],
    ["connections", "Connections", <Cable {...ico} key="c" />],
    ["network", "Network", <Network {...ico} key="n" />],
  ];
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="dialog wide st-dialog" role="dialog" aria-modal="true" aria-label="Settings">
        <h3>Settings</h3>
        <div className="vars settings">
          <ul>
            {items.map(([k, label, icon]) => (
              <li key={k}>
                <button type="button" aria-current={section === k} onClick={() => setSection(k)}>
                  {icon}
                  {label}
                </button>
              </li>
            ))}
          </ul>
          {section === "devices" ? <DevicesPane /> : section === "connections" ? <ConnectionsPane /> : section === "network" ? <NetworkPrefsPane /> : <AppearancePane />}
        </div>
        <footer>
          <button type="button" className="btn btn--primary" onClick={close}>
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}

function AboutDialog({ close }: { close: () => void }) {
  const [version, setVersion] = useState("");
  useEsc(close);
  useEffect(() => {
    void getVersion().then(setVersion).catch(() => {});
  }, []);
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="dialog ab-dialog" role="dialog" aria-label="About quokka">
        <img src="/app-icon.png" alt="" className="ab-icon" />
        <h3>quokka</h3>
        <p className="muted">Version {version}</p>
        <p>A debugger for mobile apps built with the Flipper SDK: logs, network, preferences, databases and the view tree of Android and iOS apps.</p>
        <p className="muted ab-small">Meta archived Flipper; quokka speaks its protocol, so apps with the Flipper SDK connect unchanged. Built with Tauri, React and Rust.</p>
        <footer>
          <button type="button" className="btn btn--primary" onClick={close}>
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}

function ScreenshotDialog({ serial, data, close }: { serial: string; data: string; close: () => void }) {
  useEsc(close);
  const device = useStore((s) => s.devices.find((d) => d.serial === serial));
  const saveIt = async () => {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const path = await save({ defaultPath: `${(device?.title ?? "screen").replace(/[^\w.-]+/g, "-")}-${stamp}.png`, filters: [{ name: "PNG", extensions: ["png"] }] });
    if (!path) return;
    try {
      await api.writeBinaryFile(path, data);
      useStore.getState().flash("Screenshot saved");
      close();
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="dialog sh-dialog" role="dialog" aria-label="Screenshot">
        <h3>{device?.title ?? "Screenshot"}</h3>
        <img className="sh-img" src={`data:image/png;base64,${data}`} alt={`Screenshot of ${device?.title ?? serial}`} />
        <footer>
          <button type="button" className="btn" onClick={close}>
            Close
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void saveIt()}>
            <Download {...ico} />
            Save…
          </button>
        </footer>
      </div>
    </div>
  );
}

export function Modals() {
  const modal = useStore((s) => s.modal);
  const close = () => useStore.getState().openModal(null);
  if (!modal) return null;
  if (modal.kind === "settings") return <SettingsDialog close={close} />;
  if (modal.kind === "about") return <AboutDialog close={close} />;
  if (modal.kind === "screenshot") return <ScreenshotDialog serial={modal.serial} data={modal.data} close={close} />;
  return null;
}
