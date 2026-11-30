import "./Modals.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { openUrl, revealItemInDir } from "@tauri-apps/plugin-opener";
import { useStore, type SettingsSection } from "../store";
import { useUpdates } from "../updates";
import { DEV_BUILD, type DevBuild } from "../build";
import { RELEASES_URL, REPO_URL, mb, noteLines, releaseDate } from "../lib/updater";
import { api, errText } from "../lib/api";
import { systemFonts } from "../lib/fonts";
import { BUILTIN, DEFAULT_SCHEME, FAMILIES, SCHEMES, schemeSwatch, type BuiltinId } from "../lib/themes";
import { HISTORY_SIZES } from "../lib/history";
import type { Settings } from "../types";
import { Cable, ChevronDown, CircleArrowDown, CircleCheck, CircleDot, Copy, Download, ExternalLink, FolderOpen, Github, LoaderCircle, Network, RefreshCw, Settings2, ShieldCheck, Smartphone, TriangleAlert, Type, X, ico } from "./Icon";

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

/** "3 min ago", for the last update check. */
function ago(at: number): string {
  const min = Math.round((Date.now() - at) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} h ago` : new Date(at).toLocaleDateString();
}

/**
 * The quokka sunbathing: rays turning slowly behind the icon, its shadow on the sand. A click makes it hop.
 * Tops About and Settings > Updates (approved previews .hallmark/preview/about.html and updates.html).
 */
function Sun() {
  const ref = useRef<HTMLDivElement>(null);
  const hop = () => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("hop");
    void el.offsetWidth;
    el.classList.add("hop");
  };
  return (
    <div className="about-sun" ref={ref} aria-hidden="true" onClick={hop}>
      <span className="rays" />
      <span className="sand" />
      <img src="/app-icon.png" alt="" />
    </div>
  );
}

function ExtLink({ label, url }: { label: string; url: string }) {
  return (
    <button type="button" className="upd-link" onClick={() => void openUrl(url)}>
      {label}
      <ExternalLink {...ico} />
    </button>
  );
}

/** Settings > Updates: a hero card (the sun, the version, one status pill, the next step), then the launch check switch. */
function UpdatesPane() {
  const auto = useStore((s) => s.settings.autoUpdateCheck !== false);
  const set = useStore((s) => s.setSettings);
  const u = useUpdates();
  const st = u.state;
  const spin = <LoaderCircle {...ico} className="ico upd-spin" />;
  const checkAgain = (
    <button type="button" className="btn" disabled={st.kind === "checking"} onClick={() => void u.check()}>
      <RefreshCw {...ico} />
      Check again
    </button>
  );

  // the pill: its colour class, icon and text
  let pill: [string, ReactNode, string];
  let sub: string;
  let action: ReactNode = checkAgain;
  let progress: number | undefined;
  if (DEV_BUILD) {
    pill = ["dev", null, "dev build"];
    sub = DEV_BUILD.branch ? `Branch ${DEV_BUILD.branch}. Updates are off here.` : "Updates are off here.";
    action = <ExtLink label="Get the release" url={`${RELEASES_URL}/latest`} />;
  } else if (st.kind === "checking") {
    pill = ["busy", spin, "Checking"];
    sub = "Asking GitHub what’s new…";
  } else if (st.kind === "current") {
    pill = ["ok", <CircleCheck {...ico} />, "Up to date"];
    sub = `Nothing newer out there.${u.checkedAt ? ` Checked ${ago(u.checkedAt)}.` : ""}`;
  } else if (st.kind === "available") {
    const date = releaseDate(st.date);
    pill = ["new", <CircleArrowDown {...ico} />, `${st.version} is out`];
    sub = date ? `Released ${date}. Grab it whenever.` : "Grab it whenever.";
    action = (
      <button type="button" className="btn btn--primary" onClick={() => void u.install()}>
        <CircleArrowDown {...ico} />
        Install update
      </button>
    );
  } else if (st.kind === "downloading") {
    const pct = st.total ? Math.floor((st.received / st.total) * 100) : undefined;
    pill = ["busy", spin, `Downloading ${st.version}${pct !== undefined ? `, ${pct}%` : "…"}`];
    sub = `${st.total ? `${mb(st.received)} of ${mb(st.total)} MB` : `${mb(st.received)} MB`}. Go on, keep working.`;
    action = null;
    progress = (pct ?? 0) / 100;
  } else if (st.kind === "installing") {
    pill = ["busy", spin, `Installing ${st.version}`];
    sub = "Downloaded, and the signature checks out.";
    action = null;
    progress = 1;
  } else if (st.kind === "ready") {
    pill = ["ok", <CircleCheck {...ico} />, `${st.version} is in`];
    sub = "Restart quokka to finish.";
    action = (
      <button type="button" className="btn btn--primary" onClick={() => void u.restart()}>
        <RefreshCw {...ico} />
        Restart now
      </button>
    );
  } else if (st.kind === "error") {
    const install = u.failed === "install";
    pill = ["bad", <TriangleAlert {...ico} />, install ? `Couldn’t install ${u.target ?? "the update"}` : "Couldn’t check for updates"];
    sub = st.message;
    if (install)
      action = (
        <button type="button" className="btn" onClick={() => void u.install()}>
          Try again
        </button>
      );
  } else {
    pill = ["", null, "Not checked yet"];
    sub = "Hit the button to take a look.";
    action = (
      <button type="button" className="btn" onClick={() => void u.check()}>
        <RefreshCw {...ico} />
        Check for updates
      </button>
    );
  }

  return (
    <div className="set-pane">
      <h3>Updates</h3>
      <div className="upd-hero" aria-live="polite">
        <Sun />
        <div className="upd-hero-name">
          quokka <code>{DEV_BUILD?.describe || u.version}</code>
        </div>
        <span className={`upd-pill ${pill[0]}`}>
          {pill[1]}
          {pill[2]}
        </span>
        <p className="upd-hero-sub" title={sub}>
          {sub}
        </p>
        {progress !== undefined && <i className="upd-hero-prog" style={{ "--p": progress } as CSSProperties} />}
        {action && <div className="upd-hero-ctl">{action}</div>}
      </div>
      <div className="set-list">
        <div className="set-item" aria-disabled={DEV_BUILD ? "true" : undefined}>
          <div className="set-text">
            <label htmlFor="set-auto-update">Check automatically</label>
            <span className="desc">{DEV_BUILD ? "Off in dev builds, so nothing overwrites this one" : "Look for a new version every time quokka wakes up"}</span>
          </div>
          <div className="set-ctl">
            {DEV_BUILD ? (
              <input id="set-auto-update" className="switch" type="checkbox" role="switch" checked={false} disabled readOnly />
            ) : (
              <input id="set-auto-update" className="switch" type="checkbox" role="switch" checked={auto} onChange={(e) => void set({ autoUpdateCheck: e.target.checked ? undefined : false })} />
            )}
          </div>
        </div>
        <SetItem label="Release notes" desc="What’s new, version by version">
          <ExtLink label="Open on GitHub" url={RELEASES_URL} />
        </SetItem>
      </div>
    </div>
  );
}

/** Settings apply as they change; there is nothing to save. */
function SettingsDialog({ open, close }: { open: { section?: SettingsSection }; close: () => void }) {
  const [section, setSection] = useState<SettingsSection>(open.section ?? "appearance");
  // "Check for Updates…" can ask for Updates again while Settings is open on another section:
  // each request is a new modal object, so this runs even when the section asked for is the same
  useEffect(() => {
    if (open.section) setSection(open.section);
  }, [open]);
  useEsc(close);
  const items: [SettingsSection, string, ReactNode][] = [
    ["appearance", "Appearance", <Type {...ico} key="a" />],
    ["devices", "Devices", <Smartphone {...ico} key="d" />],
    ["connections", "Connections", <Cable {...ico} key="c" />],
    ["network", "Network", <Network {...ico} key="n" />],
    ["updates", "Updates", <CircleArrowDown {...ico} key="u" />],
  ];
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="dialog wide st-dialog" role="dialog" aria-modal="true" aria-labelledby="st-title" aria-describedby="st-sub">
        <div className="st-head">
          <span className="st-tile">
            <Settings2 {...ico} />
          </span>
          <div className="st-title">
            <h3 id="st-title">Settings</h3>
            <p className="st-sub" id="st-sub">
              Changes apply as you make them
            </p>
          </div>
          <button type="button" className="icon-btn st-close" aria-label="Close" title="Close  Esc" onClick={close}>
            <X {...ico} />
          </button>
        </div>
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
          {section === "devices" ? <DevicesPane /> : section === "connections" ? <ConnectionsPane /> : section === "network" ? <NetworkPrefsPane /> : section === "updates" ? <UpdatesPane /> : <AppearancePane />}
        </div>
      </div>
    </div>
  );
}

/**
 * About quokka, opened from the app menu (approved preview .hallmark/preview/about.html, ypacapy's taste).
 * The update card reads the same store as the title-strip chip and Settings > Updates, written as the device
 * log line quokka shows all day.
 */
function AboutDialog({ close }: { close: () => void }) {
  useEsc(close);
  const version = useUpdates((u) => u.version);
  const [copied, setCopied] = useState(false);
  // opening About is a good moment to look: check once if nothing has been checked yet
  useEffect(() => {
    const u = useUpdates.getState();
    if (u.state.kind === "idle") void u.check();
  }, []);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(t);
  }, [copied]);
  // a dev build shows the commit it runs from (v0.1.0-3-g3de83da+), not the tauri.conf.json version
  const shown = DEV_BUILD?.describe || (version && `v${version}`);
  const copyVersion = () => {
    const text = DEV_BUILD
      ? `quokka ${version} dev (${[DEV_BUILD.describe, DEV_BUILD.branch && `branch ${DEV_BUILD.branch}`].filter(Boolean).join(", ")})`
      : `quokka ${version}`;
    void navigator.clipboard.writeText(text).then(() => setCopied(true));
  };
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="about" role="dialog" aria-modal="true" aria-labelledby="about-name">
        <button type="button" className="icon-btn about-close" aria-label="Close" onClick={close}>
          <X {...ico} />
        </button>
        <header className="about-hero">
          <Sun />
          <h2 className="about-name" id="about-name">
            quokka
          </h2>
          <p className="about-tag">Smiles back at your crash logs.</p>
          {shown && (
            <div className="about-verline">
              {DEV_BUILD && <span className="build-tag">dev</span>}
              <button type="button" className="about-ver" title="Copy version" data-copied={copied || undefined} onClick={copyVersion}>
                {copied ? "Copied" : shown}
                <Copy {...ico} />
              </button>
            </div>
          )}
        </header>
        <div className="about-body">
          {DEV_BUILD ? <BuildCard b={DEV_BUILD} /> : <UpdateCard />}
          <nav className="about-links" aria-label="Links">
            <button type="button" className="btn btn--quiet" onClick={() => void openUrl(REPO_URL)}>
              <Github {...ico} />
              GitHub
            </button>
            <button type="button" className="btn btn--quiet" onClick={() => void openUrl(`${REPO_URL}/issues/new`)}>
              <CircleDot {...ico} />
              Report an issue
            </button>
          </nav>
          <p className="about-foot">A debugger for apps with the Flipper SDK. Meta archived Flipper; quokka speaks its protocol, so those apps connect unchanged.</p>
        </div>
      </div>
    </div>
  );
}

const CHECK_LINE = "GET releases/latest";
type Level = "info" | "debug" | "warn" | "error";
const LETTER: Record<Level, string> = { info: "I", debug: "D", warn: "W", error: "E" };

/** One device log line: level, tag, message, what came back on the right, optional progress along its bottom edge. */
function Line({ lv = "info", tag = "updater", msg, status, progress }: { lv?: Level; tag?: string; msg: string; status: ReactNode; progress?: number }) {
  return (
    <div className={`about-res-line lv-${lv}`}>
      <b className="lv">{LETTER[lv]}</b>
      <span className="tag">{tag}:</span>
      <span className="msg">{msg}</span>
      {status}
      {progress !== undefined && <i className="about-prog" style={{ "--p": progress } as CSSProperties} />}
    </div>
  );
}

const Status = ({ kind = "", children }: { kind?: string; children: ReactNode }) => <span className={`status ${kind}`.trim()}>{children}</span>;
const Wait = ({ label }: { label: string }) => (
  <span className="status wait">
    <LoaderCircle {...ico} className="ico upd-spin" />
    {label}
  </span>
);
const Text = ({ main, sub }: { main: ReactNode; sub?: ReactNode }) => (
  <p className="about-upd-text">
    {main}
    {sub && <span className="sub">{sub}</span>}
  </p>
);

/** A dev build in place of the update card: where it comes from, and that updates are off. */
function BuildCard({ b }: { b: DevBuild }) {
  const at = new Date(b.at).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="about-res" aria-label="Build">
      <Line lv="debug" tag="build" msg="describe" status={<Status kind="dev">dev build</Status>} />
      <dl>
        {b.describe && (
          <>
            <dt>version</dt>
            <dd>
              {b.describe}
              {b.tag && b.ahead > 0 && (
                <span className="muted">
                  {" "}
                  {b.ahead} commit{b.ahead === 1 ? "" : "s"} after {b.tag}
                </span>
              )}
            </dd>
          </>
        )}
        {b.branch && (
          <>
            <dt>branch</dt>
            <dd>{b.branch}</dd>
          </>
        )}
        {b.sha && (
          <>
            <dt>commit</dt>
            <dd>
              {b.sha}
              {b.dirty && <span className="muted"> + uncommitted changes</span>}
            </dd>
          </>
        )}
        <dt>{b.serve ? "started" : "built"}</dt>
        <dd>{at}</dd>
        <dt>updates</dt>
        <dd className="warn">off in dev builds</dd>
      </dl>
    </div>
  );
}

/** Updates as a log line: the check, the download, the install; the result and the next step under it. */
function UpdateCard() {
  const u = useUpdates();
  const st = u.state;
  const current = u.version || "…";
  const checkAgain = (
    <button type="button" className="btn" disabled={st.kind === "checking"} onClick={() => void u.check()}>
      <RefreshCw {...ico} />
      Check again
    </button>
  );
  let line: ReactNode;
  let body: ReactNode;
  if (st.kind === "available") {
    const date = releaseDate(st.date);
    line = <Line msg={CHECK_LINE} status={<Status>1 update</Status>} />;
    body = (
      <>
        <Text main={<strong>quokka {st.version} is out</strong>} sub={`You’re on ${st.current}.${date ? ` Released ${date}.` : ""}`} />
        <Notes notes={st.notes} />
        <div className="about-upd-row">
          <ExtLink label="Release notes" url={`${RELEASES_URL}/tag/v${st.version}`} />
          <button type="button" className="btn btn--primary" onClick={() => void u.install()}>
            <CircleArrowDown {...ico} />
            Install update
          </button>
        </div>
      </>
    );
  } else if (st.kind === "downloading") {
    const pct = st.total ? Math.floor((st.received / st.total) * 100) : undefined;
    line = <Line msg={`download ${st.version}`} status={<Status kind="busy">{pct !== undefined ? `${pct}%` : "running"}</Status>} progress={(pct ?? 0) / 100} />;
    body = (
      <div className="about-upd-row">
        <Text
          main={`Downloading ${st.version}${pct !== undefined ? `, ${pct}%` : "…"}`}
          sub={`${st.total ? `${mb(st.received)} of ${mb(st.total)} MB` : `${mb(st.received)} MB`}. Go on, keep working.`}
        />
      </div>
    );
  } else if (st.kind === "installing") {
    line = <Line msg={`verify ${st.version}`} status={<Wait label="verifying" />} progress={1} />;
    body = (
      <div className="about-upd-row">
        <Text main={`Installing ${st.version}…`} sub="Downloaded, and the signature checks out." />
      </div>
    );
  } else if (st.kind === "ready") {
    line = <Line msg={`install ${st.version}`} status={<Status kind="busy">awaiting restart</Status>} />;
    body = (
      <div className="about-upd-row">
        <Text main={<strong>{st.version} is in</strong>} sub="Restart quokka to finish." />
        <button type="button" className="btn btn--primary" onClick={() => void u.restart()}>
          <RefreshCw {...ico} />
          Restart now
        </button>
      </div>
    );
  } else if (st.kind === "error" && u.failed === "install") {
    line = <Line lv="error" msg={`install ${u.target ?? "update"}`} status={<Status kind="fail">rolled back</Status>} />;
    body = (
      <>
        <p className="upd-err">{st.message}</p>
        <div className="about-upd-row">
          <Text main={`${current} is unchanged`} sub="Nothing was replaced." />
          <button type="button" className="btn" onClick={() => void u.install()}>
            Try again
          </button>
        </div>
      </>
    );
  } else if (st.kind === "error") {
    line = <Line lv="warn" msg={CHECK_LINE} status={<Status kind="fail">failed</Status>} />;
    body = (
      <>
        <p className="upd-err">{st.message}</p>
        <div className="about-upd-row">
          <ExtLink label="Download from GitHub" url={`${RELEASES_URL}/latest`} />
          <button type="button" className="btn" onClick={() => void u.check()}>
            Try again
          </button>
        </div>
      </>
    );
  } else if (st.kind === "current") {
    line = <Line msg={CHECK_LINE} status={<Status kind="none">no update</Status>} />;
    body = (
      <div className="about-upd-row">
        <Text main="You’re on the latest. Back to sunbathing." sub={u.checkedAt ? `Checked ${ago(u.checkedAt)}` : undefined} />
        {checkAgain}
      </div>
    );
  } else {
    // checking, or idle for the moment before the first check starts
    line = <Line msg={CHECK_LINE} status={<Wait label="running" />} />;
    body = (
      <div className="about-upd-row">
        <Text main="Asking GitHub what’s new…" sub={REPO_URL.replace(/^https:\/\//, "")} />
        {checkAgain}
      </div>
    );
  }
  return (
    <div className="about-res about-upd" aria-label="Updates" aria-live="polite">
      {line}
      <div className="about-upd-body">{body}</div>
    </div>
  );
}

/** Notes longer than this fold behind "Show all n changes". */
const NOTES_SHOWN = 3;

/** Release notes: the first few changes, the rest behind "Show all n changes" in a list that scrolls. */
function Notes({ notes }: { notes?: string }) {
  const lines = noteLines(notes);
  const [open, setOpen] = useState(false);
  if (!lines.length) return null;
  const more = lines.length > NOTES_SHOWN;
  return (
    <div className="about-notes" data-open={open || undefined}>
      <ul className="upd-notes">
        {(open ? lines : lines.slice(0, NOTES_SHOWN)).map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      {more && (
        <button type="button" className="upd-link about-notes-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : `Show all ${lines.length} changes`}
          <ChevronDown {...ico} />
        </button>
      )}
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
  if (modal.kind === "settings") return <SettingsDialog open={modal} close={close} />;
  if (modal.kind === "about") return <AboutDialog close={close} />;
  if (modal.kind === "screenshot") return <ScreenshotDialog serial={modal.serial} data={modal.data} close={close} />;
  return null;
}
