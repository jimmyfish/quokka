import "./AutomatorPane.css";
import { useEffect, useRef, useState } from "react";
import { api, errText } from "../lib/api";
import { parseUiDump, type UaTree } from "../lib/locators/sources";
import type { LocNode } from "../lib/locators/tree";
import { useStore } from "../store";
import { useThreeCols } from "./useThreeCols";
import { ShotFrame, ViewTree, useViewTree } from "./ViewTree";
import { SkelPhone, SkelSide, SkelTree } from "./ViewSkeleton";
import { AttrsHeadTools, CopyButton, JsonBlock, LocError, LocatorList, SearchBy, StepControls, useAttrsView, useLocatorSearch } from "./Locators";
import { Camera, RefreshCw, ico } from "./Icon";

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
function inlineOf(n: LocNode): [string, string][] {
  const out: [string, string][] = [];
  if (n.rid) out.push(["id", n.rid.replace(/^.*:id\//, "")]);
  if (n.text) out.push(["text", `"${n.text}"`]);
  if (n.desc) out.push(["desc", `"${n.desc}"`]);
  return out;
}

/** UI Automator: whatever is on an Android screen, read through adb (`uiautomator dump`), with no SDK in the app.
 *  The same tree Appium's UiAutomator2 driver reads, so its locators are the ones a test will use. */
export function AutomatorPane({ serial }: { serial: string }) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [json, setJson] = useAttrsView();
  const cols = useThreeCols("split:ua");
  const tree = reading?.tree ?? null;
  const v = useViewTree(tree);
  const s = useLocatorSearch(tree, v.reveal);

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
      v.setPicked((p) => (p != null && r.tree.nodes.has(p) ? p : null));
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

  const box = (key: string) => {
    const b = tree?.bounds.get(key);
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
    if (best != null) v.reveal(best);
  };

  const count = busy ? <span role="status">Reading the screen: uiautomator dump, then a screenshot</span> : reading ? `Read at ${time(reading.at)}` : "";

  const bar = (
    <>
      <div className="pane-bar">
        <SearchBy s={s} os="android" nameLabel="Text" placeholder="Find a view by class, text or id" disabled={!reading || busy} />
        {s.active && !busy && <StepControls s={s} />}
        <CopyButton bare text={() => reading?.xml ?? ""} label="Copy the screen's XML source" disabled={!reading || busy} />
        <button type="button" className="icon-btn" title="Read the screen again" aria-label="Read the screen again" disabled={busy} onClick={() => void read()}>
          <RefreshCw {...ico} />
        </button>
        {(!s.active || busy) && <span className="count">{count}</span>}
      </div>
      <LocError message={s.error} />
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
            <strong>Could not read the screen</strong>
            <p className="ui-err">{error}</p>
            <p>Something on screen keeps animating, or the device is locked. Pause it, or turn animations off in Developer options, then try again.</p>
            <button type="button" className="btn" onClick={() => void read()}>
              Try again
            </button>
          </div>
        </div>
      </div>
    );

  const picked = v.picked;
  const pickedNode = picked != null ? reading.tree.nodes.get(picked) : undefined;
  const attrs = picked != null ? reading.tree.attrs.get(picked) : undefined;
  const attrsJson = () => Object.fromEntries(Object.entries(attrs ?? {}).map(([k, val]) => [k, val === "true" ? true : val === "false" ? false : val]));
  const hits = s.active ? s.hitSet : null;

  return (
    <div className="pane">
      {bar}
      <div className="split ui-split" style={cols.style}>
        <div className="pane">
          <ViewTree
            tree={reading.tree}
            v={v}
            hideRoot
            q={s.nameQ}
            match={(key, q) => {
              const n = reading.tree.nodes.get(key)!;
              return [n.cls, n.text, n.rid, n.desc].some((x) => x?.toLowerCase().includes(q));
            }}
            label={(key) => {
              const n = reading.tree.nodes.get(key)!;
              return { name: n.cls, inline: inlineOf(n) };
            }}
            hits={hits}
          />
        </div>
        {cols.handle(0)}
        <div className="ui-shot">
          <div className="ui-shot-body">
            {reading.shot && !reading.blocked ? (
              <ShotFrame
                src={`data:image/png;base64,${reading.shot}`}
                alt="Screenshot of the device's screen"
                box={box}
                picked={picked}
                hover={v.hover !== picked ? v.hover : null}
                hits={hits}
                onPick={pickAt}
                onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              />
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
                <LocatorList tree={reading.tree} pick={pickedNode.key} />
                {json ? (
                  <JsonBlock value={attrsJson()} />
                ) : (
                  <>
                    <h4>Attributes</h4>
                    {Object.entries(attrs).map(([k, val]) => (
                      <div key={k} className="ui-attr">
                        <span className="j-key">{k}</span>
                        <span className={`ui-val t-${kindOf(val)}`}>{val}</span>
                      </div>
                    ))}
                  </>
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
