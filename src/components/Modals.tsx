import "./Modals.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { desktopDir, downloadDir, join, pictureDir, videoDir } from "@tauri-apps/api/path";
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
import { clock } from "../lib/screenrec";
import type { RecordFolder, Recording, Settings, ShotFolder } from "../types";
import { Cable, Check, ChevronDown, ChevronUp, CircleAlert, CircleArrowDown, CircleCheck, CircleDot, Copy, Download, ExternalLink, Folder, FolderOpen, Github, Image, Info, LoaderCircle, Network, Pause, Play, RefreshCw, Settings2, ShieldCheck, Smartphone, Trash2, TriangleAlert, Type, X, ico } from "./Icon";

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

const SHOT_FOLDERS: { id: ShotFolder; dir: () => Promise<string> }[] = [
  { id: "picture", dir: pictureDir },
  { id: "desktop", dir: desktopDir },
  { id: "download", dir: downloadDir },
];
const COPIED_MS = 1500;

/** After a save, the file can be deleted or moved in Finder. When quokka comes back to the front, and before Show in
 *  Finder, check it is still there; if not, `gone` puts the dialog back to unsaved so Save works again. */
function useSavedFile(savedTo: string | null, gone: () => void) {
  useEffect(() => {
    if (!savedTo) return;
    const check = () => void api.savedFileExists(savedTo).then((ok) => !ok && gone()).catch(() => {});
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [savedTo, gone]);
  return useCallback(async () => {
    if (!savedTo) return;
    if (!(await api.savedFileExists(savedTo).catch(() => false))) return gone();
    await api.revealRecording(savedTo).catch((e) => useStore.getState().flash(errText(e)));
  }, [savedTo, gone]);
}
/** bytes in a base64 string, without decoding it */
const b64Bytes = (b: string) => Math.floor((b.length * 3) / 4) - (b.endsWith("==") ? 2 : b.endsWith("=") ? 1 : 0);
const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`);

/** The screenshot dialog (approved 2026-12-01, preview .hallmark/preview/screenshot.html): the recording dialog's card,
 *  the shot on its dark stage with a shutter blink and Retake under it, three figures, Copy and a split Save. */
function ScreenshotDialog({ serial, title, app, at: firstAt, data: firstData, close }: { serial: string; title: string; app?: string; at: number; data: string; close: () => void }) {
  const [data, setData] = useState(firstData);
  const [at, setAt] = useState(firstAt);
  const [shotN, setShotN] = useState(0);
  const [dims, setDims] = useState<[number, number] | null>(null);
  const [retaking, setRetaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<"ready" | "menu" | "saving" | "saved">("ready");
  const [note, setNote] = useState<Note | null>(null);
  const [savedTo, setSavedTo] = useState<string | null>(null);
  const reveal = useSavedFile(
    savedTo,
    useCallback(() => {
      setSavedTo(null);
      setMode("ready");
    }, []),
  );
  const [dirs, setDirs] = useState<Partial<Record<ShotFolder, string>>>({});
  const folder = useStore((s) => s.settings.shotFolder ?? "picture");
  const copyTimer = useRef(0);

  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  const name = `${title.replace(/[^\w.-]+/g, "-")}-${stamp}.png`;
  const size = kb(b64Bytes(data));
  const label = (f: ShotFolder) => (dirs[f] ? lastPart(dirs[f]!) : f === "picture" ? "Pictures" : f === "desktop" ? "Desktop" : "Downloads");
  const busy = retaking || mode === "saving";

  useEffect(() => {
    void Promise.all(SHOT_FOLDERS.map(async (f) => [f.id, await f.dir().catch(() => "")] as const)).then((l) => setDirs(Object.fromEntries(l.filter(([, v]) => v))));
    return () => window.clearTimeout(copyTimer.current);
  }, []);

  const tryClose = useCallback(() => {
    if (mode === "menu") setMode("ready");
    else close();
  }, [mode, close]);
  useEsc(tryClose);

  const copy = async () => {
    try {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setNote(null);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch (e) {
      setNote({ tone: "error", text: `Couldn’t copy: ${errText(e)}` });
    }
  };
  const retake = async () => {
    if (busy) return;
    setRetaking(true);
    setMode((m) => (m === "menu" ? "ready" : m));
    try {
      const next = await api.screenshot(serial);
      setData(next);
      setAt(Date.now());
      setShotN((n) => n + 1);
      setDims(null);
      setNote(null);
      setCopied(false);
      setSavedTo(null);
      setMode("ready");
    } catch (e) {
      setNote({ tone: "error", text: `Couldn’t take another: ${errText(e)}. This shot is still here.` });
    } finally {
      setRetaking(false);
    }
  };
  const saveTo = async (dest: string) => {
    setMode("saving");
    setNote(null);
    try {
      await api.saveScreenshot(dest, data);
      setSavedTo(dest);
      setMode("saved");
    } catch (e) {
      setMode("ready");
      setNote({ tone: "error", text: `${errText(e)}. Pick another folder.` });
    }
  };
  const saveAs = async () => {
    setMode("ready");
    const dir = dirs[folder];
    const dest = await save({ defaultPath: dir ? await join(dir, name) : name, filters: [{ name: "PNG", extensions: ["png"] }] });
    if (dest) await saveTo(dest);
  };
  const saveDefault = async () => {
    const dir = dirs[folder];
    if (!dir) return void saveAs();
    await saveTo(await join(dir, name));
  };
  const pickFolder = async (f: ShotFolder) => {
    setMode("ready");
    if (f !== folder) await useStore.getState().setSettings({ shotFolder: f });
    const dir = dirs[f];
    if (dir) await saveTo(await join(dir, name));
  };

  // ⌘C copies (unless text is selected), ⌘S saves, ⌘R takes another
  const keys = useRef({ copy, retake, saveDefault, mode, busy });
  keys.current = { copy, retake, saveDefault, mode, busy };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!e.metaKey || e.shiftKey || e.altKey || e.ctrlKey) return;
      const k = keys.current;
      const key = e.key.toLowerCase();
      if (key === "c" && !window.getSelection()?.toString()) {
        e.preventDefault();
        if (!k.busy) void k.copy();
      } else if (key === "s") {
        e.preventDefault();
        if (!k.busy && k.mode !== "saved") void k.saveDefault();
      } else if (key === "r") {
        e.preventDefault();
        void k.retake();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const NoteIcon = note ? NOTE_ICON[note.tone] : null;
  const wide = !!dims && dims[0] > dims[1];
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && tryClose()}>
      <div className="rec" role="dialog" aria-modal="true" aria-labelledby="shot-title">
        <div className="rec-stage">
          <div
            key={shotN}
            className="rec-screen shot-screen"
            data-wide={wide || undefined}
            data-busy={retaking || undefined}
            style={dims ? { aspectRatio: `${dims[0]} / ${dims[1]}` } : undefined}
          >
            <img
              src={`data:image/png;base64,${data}`}
              alt={`Screenshot of ${title}`}
              onLoad={(e) => {
                const i = e.currentTarget;
                if (i.naturalWidth) setDims([i.naturalWidth, i.naturalHeight]);
              }}
            />
            {retaking && <span className="spinner" aria-label="Taking another screenshot" />}
          </div>
          <div className="shot-ctl">
            <button type="button" className="shot-retake" title="Take another (⌘R)" disabled={busy} aria-busy={retaking || undefined} onClick={() => void retake()}>
              {retaking ? (
                <>
                  <span className="spinner" />
                  Taking another…
                </>
              ) : (
                <>
                  <RefreshCw {...ico} />
                  Retake
                </>
              )}
            </button>
            <kbd>⌘R</kbd>
          </div>
        </div>
        <div className="rec-side">
          <button type="button" className="icon-btn rec-close" aria-label="Close" title="Close (Esc)" onClick={close}>
            <X {...ico} />
          </button>
          <header className="rec-head">
            <h2 id="shot-title">{title}</h2>
            <p>
              {app ? `${app}, captured` : "Captured"} today at {pad(d.getHours())}:{pad(d.getMinutes())}
            </p>
          </header>
          <dl className="rec-stats">
            <div>
              <dt>Width</dt>
              <dd>{dims ? dims[0] : "–"}</dd>
            </div>
            <div>
              <dt>Height</dt>
              <dd>{dims ? dims[1] : "–"}</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{size}</dd>
            </div>
          </dl>
          <div className="rec-file">
            <span>{name}</span>
            <span className="muted">PNG, as the device sent it</span>
          </div>
          <div className="shot-note" aria-live="polite">
            {note && NoteIcon && (
              <p className="rec-note" data-tone={note.tone}>
                <NoteIcon {...ico} />
                <span>{note.text}</span>
              </p>
            )}
          </div>
          <footer className="rec-foot">
            {copied ? (
              <button type="button" className="shot-copy" data-done onClick={() => void copy()}>
                <Check {...ico} />
                Copied
              </button>
            ) : (
              <button type="button" className="shot-copy" title="Copy to clipboard (⌘C)" disabled={busy} onClick={() => void copy()}>
                <Copy {...ico} />
                Copy
              </button>
            )}
            <div className="rec-save" data-saved={mode === "saved" || undefined}>
              {mode === "saved" ? (
                <button type="button" className="rec-save-main" onClick={() => void reveal()}>
                  <Check {...ico} />
                  <b>Saved to {savedTo ? lastPart(savedTo.slice(0, savedTo.length - lastPart(savedTo).length)) : label(folder)}</b>
                  <small>Show in Finder</small>
                </button>
              ) : mode === "saving" ? (
                <button type="button" className="rec-save-main" aria-busy="true" disabled style={{ "--p": 1 } as CSSProperties}>
                  <Download {...ico} />
                  <b>Saving…</b>
                  <small>to {label(folder)}</small>
                </button>
              ) : (
                <button type="button" className="rec-save-main" title="Save (⌘S)" disabled={busy} onClick={() => void saveDefault()}>
                  <Download {...ico} />
                  <b>Save PNG</b>
                  <small>
                    to {label(folder)}, {size}
                  </small>
                </button>
              )}
              {mode !== "saved" && (
                <button
                  type="button"
                  className="rec-save-more"
                  aria-label="Save somewhere else"
                  aria-haspopup="menu"
                  aria-expanded={mode === "menu"}
                  disabled={busy}
                  onClick={() => setMode(mode === "menu" ? "ready" : "menu")}
                >
                  <ChevronUp {...ico} />
                </button>
              )}
              {mode === "menu" && (
                <div className="menu" role="menu">
                  {SHOT_FOLDERS.filter((f) => dirs[f.id]).map((f) => (
                    <button key={f.id} type="button" role="menuitemradio" aria-checked={f.id === folder} onClick={() => void pickFolder(f.id)}>
                      <Folder {...ico} />
                      <span>{label(f.id)}</span>
                      {f.id === folder && <Check {...ico} className="ico rec-on" />}
                    </button>
                  ))}
                  <hr />
                  <button type="button" role="menuitem" onClick={() => void saveAs()}>
                    <Download {...ico} />
                    <span>Save as…</span>
                  </button>
                </div>
              )}
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

const FOLDERS: { id: RecordFolder; dir: () => Promise<string> }[] = [
  { id: "video", dir: videoDir },
  { id: "desktop", dir: desktopDir },
  { id: "download", dir: downloadDir },
];
const HOLD_MS = 900;
const lastPart = (p: string) => p.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || p;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Note = { tone: "warn" | "error" | "ok"; text: string };
const NOTE_ICON = { warn: Info, error: CircleAlert, ok: Check } as const;

/** The review dialog after a recording stops: the video on a dark stage, three figures, hold-to-discard and a split Save. */
function RecordingDialog({ title, app, at, rec, close }: { title: string; app?: string; at: number; rec: Recording; close: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(rec.ms / 1000);
  const [dims, setDims] = useState<[number, number] | null>(null);
  const [mode, setMode] = useState<"ready" | "menu" | "ask" | "saving" | "saved">("ready");
  const [holding, setHolding] = useState(false);
  const capNote: Note | null = rec.capped ? { tone: "warn", text: "Android stopped it at the 3-minute limit." } : null;
  const [note, setNote] = useState<Note | null>(capNote);
  const [savedTo, setSavedTo] = useState<string | null>(null);
  const reveal = useSavedFile(
    savedTo,
    useCallback(() => {
      setSavedTo(null);
      setMode("ready");
    }, []),
  );
  const [dirs, setDirs] = useState<Partial<Record<RecordFolder, string>>>({});
  const folder = useStore((s) => s.settings.recordFolder ?? "video");
  const holdTimer = useRef(0);
  const noteBefore = useRef<Note | null>(null);

  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}-${pad(d.getMinutes())}`;
  const name = `${title.replace(/[^\w.-]+/g, "-")}-${stamp}.${rec.ext}`;
  const label = (f: RecordFolder) => (dirs[f] ? lastPart(dirs[f]!) : f === "video" ? "Movies" : f === "desktop" ? "Desktop" : "Downloads");

  useEffect(() => {
    let u: string | null = null;
    api
      .readRecording(rec.path)
      .then((buf) => {
        u = URL.createObjectURL(new Blob([buf], { type: rec.ext === "mov" ? "video/quicktime" : "video/mp4" }));
        setUrl(u);
      })
      .catch((e) => setLoadErr(errText(e)));
    void Promise.all(FOLDERS.map(async (f) => [f.id, await f.dir().catch(() => "")] as const)).then((l) => setDirs(Object.fromEntries(l.filter(([, v]) => v))));
    return () => {
      if (u) URL.revokeObjectURL(u);
    };
  }, [rec.path, rec.ext]);

  const finish = useCallback(
    (flashMsg?: string) => {
      void api.discardRecording(rec.path).catch(() => {});
      if (flashMsg) useStore.getState().flash(flashMsg);
      close();
    },
    [rec.path, close],
  );
  // Close, Esc, a click outside: free once saved, otherwise ask; Esc while asking means keep it
  const tryClose = useCallback(() => {
    if (mode === "saved") finish();
    else if (mode === "ask") setMode("ready");
    else if (mode === "menu") setMode("ready");
    else if (mode !== "saving") setMode("ask");
  }, [mode, finish]);
  useEsc(tryClose);

  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  }, []);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === " " && !t.closest("button, input, select, textarea")) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [toggle]);

  // hold to discard
  const holdStart = () => {
    if (mode === "saving") return;
    if (reducedMotion()) {
      setMode("ask");
      return;
    }
    setHolding(true);
    noteBefore.current = note;
    setNote({ tone: "error", text: "Keep holding to discard. Let go to keep it." });
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => finish("Recording discarded"), HOLD_MS);
  };
  const holdEnd = () => {
    window.clearTimeout(holdTimer.current);
    if (!holding) return;
    setHolding(false);
    setNote(noteBefore.current);
  };
  useEffect(() => () => window.clearTimeout(holdTimer.current), []);

  const saveTo = async (dest: string) => {
    setMode("saving");
    setNote(capNote);
    try {
      await api.saveRecording(rec.path, dest);
      setSavedTo(dest);
      setMode("saved");
    } catch (e) {
      setMode("ready");
      setNote({ tone: "error", text: `${errText(e)}. Pick another folder.` });
    }
  };
  const saveDefault = async () => {
    const dir = dirs[folder];
    if (!dir) return void saveAs();
    await saveTo(await join(dir, name));
  };
  const pickFolder = async (f: RecordFolder) => {
    setMode("ready");
    if (f !== folder) await useStore.getState().setSettings({ recordFolder: f });
    const dir = dirs[f];
    if (dir) await saveTo(await join(dir, name));
  };
  const saveAs = async () => {
    setMode("ready");
    const dir = dirs[folder];
    const dest = await save({ defaultPath: dir ? await join(dir, name) : name, filters: [{ name: rec.ext.toUpperCase(), extensions: [rec.ext] }] });
    if (dest) await saveTo(dest);
  };
  const saveFrame = async () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    const data = c.toDataURL("image/png").split(",")[1];
    const dir = dirs[folder];
    const file = `${name.replace(/\.\w+$/, "")}-frame-${clock(v.currentTime).replace(":", "-")}.png`;
    const dest = await save({ defaultPath: dir ? await join(dir, file) : file, filters: [{ name: "PNG", extensions: ["png"] }] });
    if (!dest) return;
    try {
      await api.writeBinaryFile(dest, data);
      useStore.getState().flash("Frame saved");
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };

  const NoteIcon = note ? NOTE_ICON[note.tone] : null;
  const size = `${(rec.bytes / (1024 * 1024)).toFixed(1)} MB`;
  const PlayIcon = playing ? Pause : Play;
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && tryClose()}>
      <div className="rec" role="dialog" aria-modal="true" aria-labelledby="rec-title">
        <div className="rec-stage">
          <div className="rec-screen" data-playing={playing || undefined} style={dims ? { aspectRatio: `${dims[0]} / ${dims[1]}` } : undefined}>
            {url && (
              <video
                ref={video}
                src={url}
                playsInline
                preload="auto"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth) setDims([v.videoWidth, v.videoHeight]);
                  if (Number.isFinite(v.duration) && v.duration > 0) setDur(v.duration);
                }}
                onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onClick={toggle}
              />
            )}
            {loadErr ? (
              <p>{loadErr}</p>
            ) : !url ? (
              <span className="spinner" aria-label="Loading the video" />
            ) : (
              <button type="button" className="rec-big" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
                <PlayIcon {...ico} className={playing ? "ico" : "ico rec-play"} />
              </button>
            )}
          </div>
          <div className="rec-ctl">
            <button type="button" className="icon-btn" aria-label={playing ? "Pause" : "Play"} title={`${playing ? "Pause" : "Play"} (Space)`} disabled={!url} onClick={toggle}>
              <PlayIcon {...ico} className="ico fill" />
            </button>
            <input
              type="range"
              min={0}
              max={dur}
              step={0.1}
              value={Math.min(pos, dur)}
              aria-label="Position"
              disabled={!url}
              onChange={(e) => {
                const t = Number(e.target.value);
                setPos(t);
                if (video.current) video.current.currentTime = t;
              }}
            />
            <span>
              <b>{clock(pos)}</b> / {clock(dur)}
            </span>
            <button type="button" className="icon-btn" aria-label="Save this frame as PNG" title="Save this frame as PNG" disabled={!url} onClick={() => void saveFrame()}>
              <Image {...ico} />
            </button>
          </div>
        </div>
        <div className="rec-side">
          <button type="button" className="icon-btn rec-close" aria-label="Close" title="Close" onClick={tryClose}>
            <X {...ico} />
          </button>
          <header className="rec-head">
            <h2 id="rec-title">{title}</h2>
            <p>
              {app ? `${app}, recorded` : "Recorded"} today at {pad(d.getHours())}:{pad(d.getMinutes())}
            </p>
          </header>
          <dl className="rec-stats">
            <div>
              <dt>Length</dt>
              <dd>{clock(dur)}</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{size}</dd>
            </div>
            <div>
              <dt>Format</dt>
              <dd>{rec.ext.toUpperCase()}</dd>
            </div>
          </dl>
          <div className="rec-file">
            <span>{name}</span>
            <span className="muted">{dims ? `${dims[0]} × ${dims[1]}, H.264` : "H.264"}</span>
          </div>
          <div aria-live="polite">
            {note && NoteIcon && (
              <p className="rec-note" data-tone={note.tone}>
                <NoteIcon {...ico} />
                <span>{note.text}</span>
              </p>
            )}
          </div>
          <footer className="rec-foot">
            {mode === "ask" ? (
              <>
                <p>Throw this recording away?</p>
                <button type="button" className="btn" autoFocus onClick={() => setMode("ready")}>
                  Keep it
                </button>
                <button type="button" className="btn btn--danger" onClick={() => finish("Recording discarded")}>
                  Discard
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={holding ? "rec-trash is-holding" : "rec-trash"}
                  aria-label="Hold to discard"
                  title="Hold to discard"
                  disabled={mode === "saving"}
                  onPointerDown={holdStart}
                  onPointerUp={holdEnd}
                  onPointerLeave={holdEnd}
                  onKeyDown={(e) => {
                    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                      e.preventDefault();
                      holdStart();
                    }
                  }}
                  onKeyUp={(e) => (e.key === " " || e.key === "Enter") && holdEnd()}
                >
                  <Trash2 {...ico} />
                </button>
                <div className="rec-save" data-saved={mode === "saved" || undefined}>
                  {mode === "saved" ? (
                    <button type="button" className="rec-save-main" onClick={() => void reveal()}>
                      <Check {...ico} />
                      <b>Saved to {savedTo ? lastPart(savedTo.slice(0, savedTo.length - lastPart(savedTo).length)) : label(folder)}</b>
                      <small>Show in Finder</small>
                    </button>
                  ) : mode === "saving" ? (
                    <button type="button" className="rec-save-main" aria-busy="true" disabled style={{ "--p": 1 } as CSSProperties}>
                      <Download {...ico} />
                      <b>Saving…</b>
                      <small>to {label(folder)}</small>
                    </button>
                  ) : (
                    <button type="button" className="rec-save-main" onClick={() => void saveDefault()}>
                      <Download {...ico} />
                      <b>Save video</b>
                      <small>
                        to {label(folder)}, {size}
                      </small>
                    </button>
                  )}
                  {mode !== "saved" && (
                    <button
                      type="button"
                      className="rec-save-more"
                      aria-label="Save somewhere else"
                      aria-haspopup="menu"
                      aria-expanded={mode === "menu"}
                      disabled={mode === "saving"}
                      onClick={() => setMode(mode === "menu" ? "ready" : "menu")}
                    >
                      <ChevronUp {...ico} />
                    </button>
                  )}
                  {mode === "menu" && (
                    <div className="menu" role="menu">
                      {FOLDERS.filter((f) => dirs[f.id]).map((f) => (
                        <button key={f.id} type="button" role="menuitemradio" aria-checked={f.id === folder} onClick={() => void pickFolder(f.id)}>
                          <Folder {...ico} />
                          <span>{label(f.id)}</span>
                          {f.id === folder && <Check {...ico} className="ico rec-on" />}
                        </button>
                      ))}
                      <hr />
                      <button type="button" role="menuitem" onClick={() => void saveAs()}>
                        <Download {...ico} />
                        <span>Save as…</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </footer>
        </div>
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
  if (modal.kind === "screenshot") return <ScreenshotDialog serial={modal.serial} title={modal.title} app={modal.app} at={modal.at} data={modal.data} close={close} />;
  if (modal.kind === "recording") return <RecordingDialog key={modal.rec.path} title={modal.title} app={modal.app} at={modal.at} rec={modal.rec} close={close} />;
  return null;
}
