import "./AutomatorPane.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, errText } from "../lib/api";
import { parseUiDump, type UaTree } from "../lib/locators";
import { useStore } from "../store";
import { useThreeCols } from "./LayoutPane";
import { VirtualList } from "./VirtualList";
import { SkelPhone, SkelSide, SkelTree } from "./ViewSkeleton";
import { rowChars, treeMinWidth } from "./treeWidth";
import { AttrsHeadTools, CopyButton, JsonBlock, LocError, LocatorList, SearchBy, StepControls, useAttrsView, useLocatorSearch } from "./Locators";
import { Camera, ChevronDown, ChevronRight, Copy, RefreshCw, ico } from "./Icon";

const ROW = 24;

interface Reading {
  tree: UaTree;
  xml: string;
  /** the screenshot, base64 PNG; null when it could not be taken */
  shot: string | null;
  /** the screenshot came back black: the app set FLAG_SECURE on this screen */
  blocked: boolean;
  at: number;
}

/** True when the image is black all over, as screencap returns a FLAG_SECURE window. */
function isBlack(b64: string): Promise<boolean> {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 24;
        c.height = 48;
        const g = c.getContext("2d");
        if (!g) return done(false);
        g.drawImage(img, 0, 0, c.width, c.height);
        const px = g.getImageData(0, 0, c.width, c.height).data;
        for (let i = 0; i < px.length; i += 4) if (px[i] > 8 || px[i + 1] > 8 || px[i + 2] > 8) return done(false);
        done(true);
      } catch {
        done(false);
      }
    };
    img.onerror = () => done(false);
    img.src = `data:image/png;base64,${b64}`;
  });
}

/** One read of the screen: the hierarchy and a screenshot, side by side. */
async function readScreen(serial: string): Promise<Reading> {
  const [xml, shot] = await Promise.all([api.uiDump(serial), api.screenshot(serial).catch(() => null)]);
  const tree = parseUiDump(xml);
  const blocked = shot ? await isBlack(shot) : false;
  return { tree, xml, shot, blocked, at: Date.now() };
}

const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
const short = (cls: string) => cls.split(".").pop() ?? cls;
const kindOf = (v: string) => (v === "true" || v === "false" ? "boolean" : /^-?\d+(\.\d+)?$/.test(v) ? "number" : "text");

/** What a tree row shows after the class: the id's entry name, the text, the content description. */
function inlineOf(n: { rid?: string; text?: string; desc?: string }): [string, string][] {
  const out: [string, string][] = [];
  if (n.rid) out.push(["id", n.rid.replace(/^.*:id\//, "")]);
  if (n.text) out.push(["text", `"${n.text}"`]);
  if (n.desc) out.push(["desc", `"${n.desc}"`]);
  return out;
}

/** The ancestors of a key like `0/1/3`: `r`, `0`, `0/1`. */
const ancestors = (key: string) => {
  const parts = key.split("/");
  return ["r", ...parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join("/"))];
};

/** UI Automator: whatever is on an Android screen, read through adb (`uiautomator dump`), with no SDK in the app.
 *  The same tree Appium's UiAutomator2 driver reads, so its locators are the ones a test will use. */
export function AutomatorPane({ serial }: { serial: string }) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [json, setJson] = useAttrsView();
  const cols = useThreeCols("split:ua");
  const tree = reading?.tree ?? null;
  const ios = useStore((st) => st.devices.find((d) => d.serial === serial)?.os === "iOS");

  // one read at a time: a second call (React's double mount in dev, a quick re-open) joins the one on its way
  const inflight = useRef<Promise<Reading> | null>(null);
  const read = async () => {
    setBusy(true);
    try {
      const p = inflight.current ?? (inflight.current = readScreen(serial).finally(() => (inflight.current = null)));
      const r = await p;
      setReading(r);
      setError(null);
      // a view picked before stays picked if it is still there
      setPicked((p) => (p != null && r.tree.nodes.has(p) ? p : null));
    } catch (e) {
      setError(errText(e));
      // a failed refresh keeps the last reading on screen and says why
      if (reading) useStore.getState().flash(errText(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void read();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serial]);

  const open = (key: string) => {
    setCollapsed((c) => {
      const s = new Set(c);
      for (const a of ancestors(key)) s.delete(a);
      return s;
    });
  };
  const s = useLocatorSearch(tree, (key) => {
    setPicked(key);
    open(key);
  });
  const nameQ = s.by === "name" ? s.q.trim().toLowerCase() : "";

  const rows = useMemo(() => {
    const out: { key: string; depth: number }[] = [];
    if (!tree) return out;
    const walk = (key: string, depth: number) => {
      const n = tree.nodes.get(key);
      if (!n || out.length > 20000) return;
      if (key !== tree.root) {
        if (!nameQ || [n.cls, n.text, n.rid, n.desc].some((x) => x?.toLowerCase().includes(nameQ))) out.push({ key, depth: nameQ ? 0 : depth });
      }
      if (nameQ || !collapsed.has(key)) for (const c of n.children) walk(c, depth + 1);
    };
    walk(tree.root, -1);
    return out;
  }, [tree, collapsed, nameQ]);

  const box = (key: string | null) => {
    const b = key != null ? tree?.bounds.get(key) : undefined;
    if (!b || !size) return null;
    return { left: `${(b.x / size.w) * 100}%`, top: `${(b.y / size.h) * 100}%`, width: `${(b.width / size.w) * 100}%`, height: `${(b.height / size.h) * 100}%` };
  };

  /** Click on the screenshot: the smallest view under the pointer, as Appium Inspector picks. */
  const pickAt = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tree || !size) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * size.w;
    const y = ((e.clientY - r.top) / r.height) * size.h;
    let best: string | null = null;
    let area = Infinity;
    for (const [key, b] of tree.bounds) {
      if (x < b.x || y < b.y || x > b.x + b.width || y > b.y + b.height) continue;
      const a = b.width * b.height;
      if (a <= area) {
        best = key;
        area = a;
      }
    }
    if (best != null) {
      setPicked(best);
      open(best);
    }
  };

  const count = busy ? (
    <span role="status">{ios ? "Reading the screen through WebDriverAgent" : "Reading the screen: uiautomator dump, then a screenshot"}</span>
  ) : reading ? (
    `Read at ${time(reading.at)}`
  ) : (
    ""
  );

  const bar = (
    <>
      <div className="pane-bar">
        <SearchBy s={s} os="android" nameLabel="Text" placeholder="Find a view by class, text or id" disabled={!reading || busy} />
        {s.active && !busy && <StepControls s={s} />}
        {reading && !busy ? (
          <CopyButton bare text={() => reading.xml} label="Copy the screen's XML source" />
        ) : (
          <button type="button" className="icon-btn" aria-label="Copy the screen's XML source" disabled>
            <Copy {...ico} />
          </button>
        )}
        <button type="button" className="icon-btn" title="Read the screen again" aria-label="Read the screen again" disabled={busy} onClick={() => void read()}>
          <RefreshCw {...ico} />
        </button>
        {(!s.active || busy) && <span className="count">{count}</span>}
      </div>
      <LocError s={s} />
    </>
  );

  // every read, the first and each refresh: the page's own shape, and nothing to click until the screen is in
  if (busy || (!reading && !error))
    return (
      <div className="pane">
        {bar}
        <div className="split ui-split" style={cols.style} aria-busy="true" aria-label="Reading the screen">
          <SkelTree className="pane" />
          <div className="split-handle" aria-hidden="true" />
          <div className="ui-shot" aria-hidden="true">
            <SkelPhone />
          </div>
          <div className="split-handle" aria-hidden="true" />
          <SkelSide />
        </div>
      </div>
    );

  if (!reading)
    return (
      <div className="pane">
        {bar}
        <div className="state">
          <div className="empty">
            {error && !busy ? (
              <>
                <strong>Could not read the screen</strong>
                <p className="ui-err">{error}</p>
                <p>Something on screen keeps animating, or the device is locked. Pause it, or turn animations off in Developer options, then try again.</p>
                <button type="button" className="btn" onClick={() => void read()}>
                  Try again
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    );

  const pickedNode = picked != null ? reading.tree.nodes.get(picked) : undefined;
  const attrs = picked != null ? reading.tree.attrs.get(picked) : undefined;
  const pickedIdx = picked != null ? rows.findIndex((r) => r.key === picked) : -1;
  const treeWidth = treeMinWidth(rows.map((r) => ({ depth: r.depth, chars: rowChars(reading.tree.nodes.get(r.key)!.cls, inlineOf(reading.tree.nodes.get(r.key)!)) })));
  const attrsJson = () => Object.fromEntries(Object.entries(attrs ?? {}).map(([k, v]) => [k, v === "true" ? true : v === "false" ? false : v]));

  return (
    <div className="pane">
      {bar}
      <div className="split ui-split" style={cols.style}>
        <div className="pane">
          <VirtualList
            count={rows.length}
            rowHeight={ROW}
            reveal={pickedIdx}
            className="ui-tree"
            minWidth={treeWidth}
            render={(i) => {
              const { key, depth } = rows[i];
              const n = reading.tree.nodes.get(key)!;
              const kids = n.children.length > 0 && !nameQ;
              const inline = inlineOf(n);
              return (
                <div
                  key={key}
                  className={`vrow ui-row${i === pickedIdx ? " cur" : ""}${s.active && s.hitSet.has(key) ? " loc-hit" : ""}`}
                  style={{ height: ROW, paddingLeft: 8 + depth * 14 }}
                  aria-selected={picked === key}
                  onClick={() => setPicked(key)}
                  onMouseEnter={() => setHover(key)}
                  onMouseLeave={() => setHover(null)}
                >
                  <button
                    type="button"
                    className="ui-caret"
                    aria-label={collapsed.has(key) ? "Expand" : "Collapse"}
                    style={{ visibility: kids ? "visible" : "hidden" }}
                    tabIndex={kids ? 0 : -1}
                    onClick={(e) => {
                      e.stopPropagation();
                      const c = new Set(collapsed);
                      if (c.has(key)) c.delete(key);
                      else c.add(key);
                      setCollapsed(c);
                    }}
                  >
                    {collapsed.has(key) ? <ChevronRight {...ico} /> : <ChevronDown {...ico} />}
                  </button>
                  <span className="grow">
                    <span className="ui-name">{n.cls}</span>
                    {inline.slice(0, 2).map(([k, v]) => (
                      <span key={k} className="ui-inline">
                        {" "}
                        {k}=<span className="j-str">{v}</span>
                      </span>
                    ))}
                  </span>
                </div>
              );
            }}
          />
        </div>
        {cols.handle(0)}
        <div className="ui-shot">
          <div className="ui-shot-body">
            {reading.shot && !reading.blocked ? (
              <div className="ui-frame" onClick={pickAt}>
                <img
                  src={`data:image/png;base64,${reading.shot}`}
                  alt="Screenshot of the device's screen"
                  draggable={false}
                  onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                />
                {s.active && [...s.hitSet].map((k) => k !== picked && box(k) && <div key={k} className="ui-box ui-box--hover" style={box(k)!} />)}
                {hover != null && hover !== picked && !s.active && box(hover) && <div className="ui-box ui-box--hover" style={box(hover)!} />}
                {picked != null && box(picked) && <div className="ui-box" style={box(picked)!} />}
              </div>
            ) : (
              <div className="empty ua-blocked">
                <Camera {...ico} />
                {reading.blocked ? (
                  <>
                    <strong>This screen blocks screenshots</strong>
                    <p>The app sets FLAG_SECURE here. The tree and locators still work; pick views in the tree.</p>
                  </>
                ) : (
                  <>
                    <strong>No screenshot</strong>
                    <p>screencap did not answer. The tree and locators still work; pick views in the tree.</p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        {cols.handle(1)}
        <section className="detail ui-attrs" aria-label="Attributes">
          {pickedNode && attrs ? (
            <>
              <div className="detail-head">
                <span className="title">{short(pickedNode.cls)}</span>
                <AttrsHeadTools json={json} setJson={setJson} value={attrsJson} />
              </div>
              <div className="detail-body">
                <LocatorList tree={reading.tree} pick={pickedNode.key} flipper={false} />
                <h4>Attributes</h4>
                {json ? (
                  <JsonBlock value={attrsJson()} />
                ) : (
                  Object.entries(attrs).map(([k, v]) => (
                    <div key={k} className="ui-attr">
                      <span className="j-key">{k}</span>
                      <span className={`ui-val t-${kindOf(v)}`}>{v}</span>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="empty">
              <p>Pick a view in the tree or on the screenshot.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
