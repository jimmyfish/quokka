import "./InspectorPane.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { errText } from "../lib/api";
import { useVersion } from "../lib/data";
import { expand, highlight, inspState, loadAll, loadRoot, search, setPicking, setValue, type InspNode } from "../lib/inspector";
import { inspLocTree, type LocTree } from "../lib/locators";
import type { ClientInfo } from "../types";
import { OverlayBar } from "./OverlayBar";
import { VirtualList } from "./VirtualList";
import { rowChars, treeMinWidth } from "./treeWidth";
import { useSplit } from "./useSplit";
import { AttrsHeadTools, JsonBlock, LocError, LocatorList, SearchBy, StepControls, useAttrsView, useLocatorSearch } from "./Locators";
import { ChevronDown, ChevronRight, RefreshCw, ScanSquare, SquareMousePointer, ico } from "./Icon";

const ROW = 26;

/** A value the SDK wraps to say what it is and whether the app lets it change (InspectorValue). */
interface Wrapped {
  __type__: string;
  __mutable__?: boolean;
  value: unknown;
}
const isWrapped = (v: unknown): v is Wrapped => !!v && typeof v === "object" && "__type__" in v;
const isFolder = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v) && !isWrapped(v);

/** An Android colour int (ARGB, maybe negative) as #AARRGGBB, and as CSS. */
const hex = (n: number) => `#${(n >>> 0).toString(16).padStart(8, "0").toUpperCase()}`;
const css = (n: number) => {
  const u = n >>> 0;
  return `rgba(${(u >>> 16) & 255}, ${(u >>> 8) & 255}, ${u & 255}, ${+(((u >>> 24) & 255) / 255).toFixed(2)})`;
};
/** #AARRGGBB or #RRGGBB back to the signed int the SDK reads. */
function parseColor(s: string): number | null {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s.trim());
  if (!m) return null;
  return parseInt(m[1].length === 6 ? `FF${m[1]}` : m[1], 16) | 0;
}

/** A picker comes as {values, selected}, or as that object written out as a string. */
function picker(v: unknown): { values: string[]; selected: string } | null {
  let p = v;
  if (typeof p === "string") {
    try {
      p = JSON.parse(p);
    } catch {
      return null;
    }
  }
  const o = p as { values?: unknown[]; selected?: unknown };
  return o && Array.isArray(o.values) ? { values: o.values.map(String), selected: String(o.selected ?? "") } : null;
}

/** How a value reads: its text and its colour class. */
function shown(v: unknown): { text: string; t: string } {
  if (isWrapped(v)) {
    const x = v.value;
    if (v.__type__ === "color" && typeof x === "number") return { text: hex(x), t: "text" };
    if (v.__type__ === "text") return { text: JSON.stringify(String(x ?? "")), t: "text" };
    if (v.__type__ === "picker") return { text: picker(x)?.selected ?? String(x), t: "text" };
    return shown(x);
  }
  if (v === null || v === undefined) return { text: "null", t: "boolean" };
  if (typeof v === "boolean") return { text: String(v), t: "boolean" };
  if (typeof v === "number") return { text: String(v), t: "number" };
  if (typeof v === "string") return { text: v === "" ? '""' : v, t: "text" };
  return { text: JSON.stringify(v), t: "x" };
}

/** What the edit field starts with, and what goes back to the app. */
function draftOf(v: Wrapped): string {
  if (v.__type__ === "color" && typeof v.value === "number") return hex(v.value);
  return v.value === null || v.value === undefined ? "" : String(v.value);
}
function parseDraft(v: Wrapped, s: string): { ok: true; value: unknown } | { ok: false; why: string } {
  switch (v.__type__) {
    case "number": {
      const n = Number(s);
      return s.trim() !== "" && Number.isFinite(n) ? { ok: true, value: n } : { ok: false, why: "Not a number" };
    }
    case "color": {
      const c = parseColor(s);
      return c === null ? { ok: false, why: "Write it as #AARRGGBB or #RRGGBB" } : { ok: true, value: c };
    }
    case "auto": {
      const n = Number(s);
      return { ok: true, value: s.trim() !== "" && Number.isFinite(n) ? n : s };
    }
    default:
      return { ok: true, value: s };
  }
}

type Path = string[];
const pathKey = (p: Path) => p.join("\u0000");

/** The picked view's sections, each value editable where the app allows it. */
/** The app's sections as plain JSON: wrapped values (InspectorValue) unwrapped. */
function plain(v: unknown): unknown {
  if (isWrapped(v)) return plain(v.value);
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, plain(x)]));
  return v;
}

function Props({ client, node, tree, counting }: { client: string; node: InspNode; tree: LocTree | null; counting: boolean }) {
  const [json, setJson] = useAttrsView();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ at: string; msg: string } | null>(null);
  const [shut, setShut] = useState<Set<string>>(new Set());

  const send = async (path: Path, value: unknown) => {
    const at = pathKey(path);
    setBusy(true);
    setErr(null);
    try {
      await setValue(client, node.id, path, value);
      setEditing(null);
    } catch (e) {
      setErr({ at, msg: `The app did not apply it: ${errText(e)}` });
    } finally {
      setBusy(false);
    }
  };

  const row = (path: Path, name: string, v: unknown, depth: number): React.ReactNode => {
    const at = pathKey(path);
    const pad = depth ? { paddingLeft: depth * 14 } : undefined;
    if (isFolder(v)) {
      const open = !shut.has(at);
      return (
        <div key={at}>
          <div
            className="ui-attr ui-attr-fold ins-attr"
            style={pad}
            onClick={() => {
              const s = new Set(shut);
              if (open) s.add(at);
              else s.delete(at);
              setShut(s);
            }}
          >
            {open ? <ChevronDown {...ico} /> : <ChevronRight {...ico} />}
            <span className="j-key">{name}</span>
          </div>
          {open && Object.entries(v as Record<string, unknown>).map(([k, x]) => row([...path, k], k, x, depth + 1))}
        </div>
      );
    }
    const s = shown(v);
    const fail = err?.at === at ? err.msg : null;
    const id = `ins-edit-${at.replace(/[^a-z0-9]/gi, "-")}`;
    if (editing === at && isWrapped(v)) {
      const bad = fail ?? null;
      return (
        <div key={at} className="ui-attr ins-attr ins-attr-edit" style={pad}>
          <span className="j-key">
            <label htmlFor={id}>{name}</label>
          </span>
          <input
            id={id}
            className="field"
            value={draft}
            autoFocus
            spellCheck={false}
            disabled={busy}
            aria-busy={busy}
            aria-invalid={!!bad}
            aria-describedby={`${id}-hint`}
            onChange={(e) => {
              setDraft(e.target.value);
              setErr(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setEditing(null);
                setErr(null);
              } else if (e.key === "Enter") {
                const p = parseDraft(v, draft);
                if (p.ok) void send(path, p.value);
                else setErr({ at, msg: p.why });
              }
            }}
          />
          <span id={`${id}-hint`} className={`ins-hint${bad ? " ui-err" : ""}`}>
            {bad ?? "Enter sends it to the app, Esc puts it back"}
          </span>
        </div>
      );
    }
    let value: React.ReactNode = <span className={`ui-val t-${s.t}`}>{s.text}</span>;
    if (isWrapped(v) && v.__mutable__) {
      const pk = v.__type__ === "picker" ? picker(v.value) : null;
      if (pk) {
        value = (
          <span className="ins-enum">
            <select aria-label={`Edit ${name}`} value={pk.selected} disabled={busy} onChange={(e) => void send(path, e.target.value)}>
              {!pk.values.includes(pk.selected) && <option value={pk.selected}>{pk.selected}</option>}
              {pk.values.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <ChevronDown {...ico} />
          </span>
        );
      } else if (v.__type__ === "boolean") {
        value = (
          <button type="button" className="ins-val-btn" role="switch" aria-checked={!!v.value} aria-label={name} title="Click to switch" disabled={busy} onClick={() => void send(path, !v.value)}>
            {value}
          </button>
        );
      } else {
        value = (
          <button
            type="button"
            className="ins-val-btn"
            aria-label={`Edit ${name}`}
            onClick={() => {
              setEditing(at);
              setDraft(draftOf(v));
              setErr(null);
            }}
          >
            {value}
          </button>
        );
      }
    }
    if (isWrapped(v) && v.__type__ === "color" && typeof v.value === "number")
      value = (
        <span className="ui-val">
          <span className="ui-swatch" style={{ background: css(v.value) }} />
          {value}
        </span>
      );
    return (
      <div key={at} className={`ui-attr ins-attr${fail ? " ins-attr-edit" : ""}`} style={pad}>
        <span className="j-key">{name}</span>
        {value}
        {fail && <span className="ins-hint ui-err">{fail}</span>}
      </div>
    );
  };

  const idAttr = node.attributes.find((a) => a.name === "id")?.value;
  return (
    <>
      <div className="detail-head">
        <span className="title">{node.name}</span>
        {idAttr && <span className="pill ins-head-id">id/{idAttr}</span>}
        <AttrsHeadTools json={json} setJson={setJson} value={() => plain(node.data)} />
      </div>
      <div className="detail-body">
        <LocatorList tree={tree} pick={node.id} flipper counting={counting} />
        {json ? (
          <>
            <h4>Attributes</h4>
            <JsonBlock value={plain(node.data)} />
          </>
        ) : (
          Object.entries(node.data).map(([section, body]) => (
            <div key={section}>
              <h4>{section}</h4>
              {isFolder(body) ? Object.entries(body as Record<string, unknown>).map(([k, x]) => row([section, k], k, x, 0)) : row([section], section, body, 0)}
            </div>
          ))
        )}
      </div>
    </>
  );
}

type Row = { id: string; depth: number; n: InspNode } | { wait: true; depth: number };

/** The legacy Layout Inspector plugin (Inspector): the view tree, fetched as it opens, and the picked view's properties. */
export function InspectorPane({ client }: { client: ClientInfo }) {
  const v = useVersion(`insp:${client.id}`);
  const s = inspState(client.id);
  const [picked, setPicked] = useState<string | null>(null);
  const [lit, setLit] = useState(true);
  const [picking, setPickingOn] = useState(false);
  const os = client.os === "iOS" ? "ios" : "android";
  const locTree = useMemo(() => inspLocTree(s, os, client.appId), [v, os, client.appId]); // eslint-disable-line react-hooks/exhaustive-deps
  const ls = useLocatorSearch(locTree, (key) => {
    setPicked(key);
    // open the path to it: every view is fetched by now, so the parents are known
    const parent = new Map<string, string>();
    for (const n of s.nodes.values()) for (const c of n.children) parent.set(c, n.id);
    for (let p = parent.get(key); p != null; p = parent.get(p)) s.expanded.add(p);
    void expand(client.id, parent.get(key) ?? key, true).catch(() => {});
  });
  const q = ls.by === "name" ? ls.q : "";
  const setQ = ls.setQ;
  // locators count over the whole screen: fetch every view once a view is picked or a locator is searched
  useEffect(() => {
    if (s.status === "ready" && (picked != null || ls.by !== "name") && !s.complete && !s.loadingAll) void loadAll(client.id).catch(() => {});
  }, [client.id, s.status, picked, ls.by, v]); // eslint-disable-line react-hooks/exhaustive-deps
  const [found, setFound] = useState<{ q: string; ids: string[]; error?: string } | null>(null);
  const [searching, setSearching] = useState(false);
  const { split, handle } = useSplit("insp", 0.64);
  const seenTap = useRef(s.tapped?.seq);

  // from the top on open, and again on a new connection: the old view ids mean nothing to it
  useEffect(() => {
    void loadRoot(client.id);
    return () => {
      highlight(client.id, null);
      setPicking(client.id, false);
    };
  }, [client.id, client.connectedAt]);

  // the app outlines the picked view on its own screen
  useEffect(() => {
    if (s.status === "ready") highlight(client.id, lit ? picked : null);
  }, [client.id, lit, picked, s.status]);

  const pick = (on: boolean) => {
    setPickingOn(on);
    setPicking(client.id, on);
  };

  // a tap on the device picks the view here, and ends picking
  useEffect(() => {
    if (!s.tapped || s.tapped.seq === seenTap.current) return;
    seenTap.current = s.tapped.seq;
    setPicked(s.tapped.id);
    setQ("");
    if (picking) pick(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.tapped?.seq]);

  useEffect(() => {
    if (!picking) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && pick(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picking]);

  // search runs on the device, a moment after typing stops
  useEffect(() => {
    const t = q.trim();
    if (!t) {
      setFound(null);
      setSearching(false);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      setSearching(true);
      search(client.id, t).then(
        (ids) => live && setFound({ q: t, ids }),
        (e) => live && setFound({ q: t, ids: [], error: errText(e) }),
      ).finally(() => live && setSearching(false));
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [client.id, q]);

  const rows = useMemo(() => {
    const out: Row[] = [];
    if (found && !ls.active) {
      for (const id of found.ids) {
        const n = s.nodes.get(id);
        if (n) out.push({ id, depth: 0, n });
      }
      return out;
    }
    if (s.rootId == null) return out;
    const walk = (id: string, depth: number) => {
      const n = s.nodes.get(id);
      if (!n || out.length > 20000) return;
      out.push({ id, depth, n });
      if (!s.expanded.has(id)) return;
      for (const c of n.children) walk(c, depth + 1);
      if (s.loading.has(id)) out.push({ wait: true, depth: depth + 1 });
    };
    walk(s.rootId, 0);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, found, ls.active]);

  const treeWidth = treeMinWidth(rows.map((r) => ({ depth: r.depth, chars: "wait" in r ? 24 : rowChars(r.n.name, r.n.attributes.map((a) => [a.name, a.value] as [string, string])) })));
  const loading = s.status === "idle" || s.status === "loading";
  const count = loading ? (
    ""
  ) : s.refreshing > 0 ? (
    <span className="ins-busy">
      <span className="spinner" aria-hidden="true" />
      Refreshing {s.refreshing} {s.refreshing === 1 ? "view" : "views"}
    </span>
  ) : s.loadingAll && ls.by !== "name" ? (
    <span className="ins-busy">
      <span className="spinner" aria-hidden="true" />
      Fetching every view
    </span>
  ) : searching ? (
    <span className="ins-busy">
      <span className="spinner" aria-hidden="true" />
      Searching the device
    </span>
  ) : found ? (
    `${found.ids.length} found`
  ) : (
    `${s.nodes.size} views loaded`
  );

  const bar = (
    <div className="pane-bar">
      <SearchBy s={ls} os={os} nameLabel="Name" placeholder="Find a view by name or id" disabled={loading} />
      {ls.active && <StepControls s={ls} />}
      <button
        type="button"
        className="icon-btn"
        aria-pressed={picking}
        title="Pick on device: tap a view on the device to select it here"
        aria-label="Pick on device"
        disabled={s.status !== "ready"}
        onClick={() => pick(!picking)}
      >
        <SquareMousePointer {...ico} />
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-pressed={lit}
        title="Highlight on device: the app outlines the picked view on its screen"
        aria-label="Highlight on device"
        onClick={() => setLit(!lit)}
      >
        <ScanSquare {...ico} />
      </button>
      <button type="button" className="icon-btn" title="Reload the tree" aria-label="Reload the tree" disabled={loading} onClick={() => void loadRoot(client.id)}>
        <RefreshCw {...ico} />
      </button>
      {!ls.active && <span className="count">{count}</span>}
    </div>
  );

  // the device-wide overlays work through adb, not the plugin: there in every state, for Android apps
  const overlays = client.os === "Android" ? <OverlayBar serial={client.deviceId} /> : null;

  if (loading)
    return (
      <div className="pane">
        {bar}
        {overlays}
        <div className="state">
          <div className="empty">
            <span className="spinner" />
            <strong>Asking the app for its views</strong>
            <p>The old Inspector plugin sends the tree on request, one level at a time.</p>
          </div>
        </div>
      </div>
    );

  if (s.status === "error")
    return (
      <div className="pane">
        {bar}
        {overlays}
        <div className="state">
          <div className="empty">
            <strong>Could not get the view tree</strong>
            <p className="ui-err">{s.error}</p>
            <p>Bring the app to the foreground, then try again.</p>
            <button type="button" className="btn" onClick={() => void loadRoot(client.id)}>
              Try again
            </button>
          </div>
        </div>
      </div>
    );

  const root = s.rootId != null ? s.nodes.get(s.rootId) : undefined;
  if (!root || root.children.length === 0)
    return (
      <div className="pane">
        {bar}
        {overlays}
        <div className="state">
          <div className="empty">
            <strong>The app sent no views</strong>
            <p>No screen is showing. Open the app on the device, then reload.</p>
            <button type="button" className="btn" onClick={() => void loadRoot(client.id)}>
              Reload
            </button>
          </div>
        </div>
      </div>
    );

  const pickedNode = picked != null ? s.nodes.get(picked) : undefined;

  return (
    <div className="pane">
      {bar}
      <LocError s={ls} />
      {overlays}
      {picking && (
        <div className="ins-pick" role="status">
          <SquareMousePointer {...ico} />
          <p>Tap a view on the device to pick it.</p>
          <button type="button" className="btn btn--quiet" onClick={() => pick(false)}>
            Stop
          </button>
        </div>
      )}
      <div {...split(true)}>
        <div className="ins-tree">
          {found && !ls.active && !found.ids.length ? (
            <div className="state">
              <div className="empty">
                {found.error ? <p className="ui-err">{found.error}</p> : <p>No view on the device matches “{found.q}”.</p>}
              </div>
            </div>
          ) : (
            <VirtualList
              count={rows.length}
              rowHeight={ROW}
              reveal={picked != null ? rows.findIndex((r) => !("wait" in r) && r.id === picked) : -1}
              className="ui-tree"
              minWidth={treeWidth}
              render={(i) => {
                const r = rows[i];
                if ("wait" in r)
                  return (
                    <div key={`wait-${i}`} className="vrow ui-row ins-row-wait" style={{ height: ROW, paddingLeft: 8 + r.depth * 14 }}>
                      <span className="spinner" aria-hidden="true" />
                      <span>Getting its children</span>
                    </div>
                  );
                const { id, depth, n } = r;
                const open = s.expanded.has(id);
                const kids = n.children.length > 0 && (!found || ls.active);
                return (
                  <div
                    key={id}
                    className={`vrow ui-row${picked === id ? " cur" : ""}${ls.active && ls.hitSet.has(id) ? " loc-hit" : ""}`}
                    style={{ height: ROW, paddingLeft: 8 + depth * 14 }}
                    aria-selected={picked === id}
                    onClick={() => setPicked(id)}
                  >
                    <button
                      type="button"
                      className="ui-caret"
                      aria-label={open ? "Collapse" : "Expand"}
                      style={{ visibility: kids ? "visible" : "hidden" }}
                      tabIndex={kids ? 0 : -1}
                      onClick={(e) => {
                        e.stopPropagation();
                        void expand(client.id, id, !open).catch(() => {});
                      }}
                    >
                      {open ? <ChevronDown {...ico} /> : <ChevronRight {...ico} />}
                    </button>
                    <span className="grow">
                      <span className="ui-name">{n.name}</span>
                      {n.attributes.slice(0, 2).map((a) => (
                        <span key={a.name} className="ui-inline">
                          {" "}
                          {a.name}=<span className="j-str">{a.value}</span>
                        </span>
                      ))}
                    </span>
                  </div>
                );
              }}
            />
          )}
        </div>
        {handle}
        <section className="detail ui-attrs" aria-label="Properties">
          {pickedNode ? (
            <Props key={pickedNode.id} client={client.id} node={pickedNode} tree={locTree} counting={!s.complete} />
          ) : (
            <div className="empty">
              <p>Pick a view in the tree, or tap one on the device.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
