import "./LayoutPane.css";
import { useEffect, useMemo, useState } from "react";
import { api, errText } from "../lib/api";
import { clientData, useVersion, type UidNode, type UidState } from "../lib/data";
import type { ClientInfo } from "../types";
import { VirtualList } from "./VirtualList";
import { ChevronDown, ChevronRight, Search, SquareMousePointer, ico } from "./Icon";

type Id = string | number;
const ROW = 24;

/** Where a node sits on screen: its bounds are relative to its parent, so add the parents' up to the root. */
function absBounds(u: UidState, id: Id): { x: number; y: number; width: number; height: number } | null {
  const n = u.nodes.get(id);
  if (!n) return null;
  let x = n.bounds?.x ?? 0;
  let y = n.bounds?.y ?? 0;
  let p = n.parent != null ? u.nodes.get(n.parent) : undefined;
  let guard = 0;
  while (p && guard++ < 500) {
    x += p.bounds?.x ?? 0;
    y += p.bounds?.y ?? 0;
    p = p.parent != null ? u.nodes.get(p.parent) : undefined;
  }
  return { x, y, width: n.bounds?.width ?? 0, height: n.bounds?.height ?? 0 };
}

const MIN = 0.12;
const loadCols = () => {
  try {
    const v = JSON.parse(localStorage.getItem("split:ui") ?? "null");
    if (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && n >= MIN) && v[0] + v[1] <= 1 - MIN) return v as [number, number];
  } catch {
    /* private window or bad value */
  }
  return [0.36, 0.36] as [number, number];
};

/**
 * Tree | snapshot | attributes, with a drag handle on each side of the snapshot. The tree and attribute columns keep
 * their share of the width (in this browser only); the snapshot gets what is left.
 */
function useThreeCols() {
  const [[l, r], setCols] = useState(loadCols);
  const [on, setOn] = useState<0 | 1 | null>(null);
  const start = (side: 0 | 1) => (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const grid = e.currentTarget.parentElement;
    if (!grid) return;
    const box = grid.getBoundingClientRect();
    let next: [number, number] = [l, r];
    setOn(side);
    document.body.classList.add("col-resizing");
    const move = (ev: MouseEvent) => {
      const at = (ev.clientX - box.left) / box.width;
      next = side === 0 ? [Math.min(1 - MIN - r, Math.max(MIN, at)), r] : [l, Math.min(1 - MIN - l, Math.max(MIN, 1 - at))];
      setCols(next);
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      document.body.classList.remove("col-resizing");
      setOn(null);
      try {
        localStorage.setItem("split:ui", JSON.stringify(next));
      } catch {
        /* private window */
      }
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };
  const handle = (side: 0 | 1) => <div className={`split-handle${on === side ? " on" : ""}`} onMouseDown={start(side)} role="separator" aria-orientation="vertical" />;
  const style = { gridTemplateColumns: `minmax(0, ${l}fr) 1px minmax(0, ${1 - l - r}fr) 1px minmax(0, ${r}fr)` };
  return { style, handle };
}

/** The children that are on screen: a pager's or a tab host's active child only. */
function visibleChildren(n: UidNode): Id[] {
  return n.activeChild != null ? [n.activeChild] : n.children ?? [];
}

/** An Inspectable value (ClientTypes.tsx) as one line of text. */
function show(v: unknown): string {
  const i = v as { type?: string; value?: unknown };
  if (!i || typeof i !== "object" || !("type" in i)) return JSON.stringify(v);
  const val = i.value as Record<string, number> | string | number | boolean | null;
  switch (i.type) {
    case "color": {
      const c = val as Record<string, number>;
      return `rgba(${c.r}, ${c.g}, ${c.b}, ${+(c.a / 255).toFixed(2)})`;
    }
    case "bounds": {
      const b = val as Record<string, number>;
      return `x ${b.x}  y ${b.y}  ${b.width} × ${b.height}`;
    }
    case "size": {
      const b = val as Record<string, number>;
      return `${b.width} × ${b.height}`;
    }
    case "coordinate":
    case "coordinate3d": {
      const b = val as Record<string, number>;
      return Object.entries(b)
        .map(([k, x]) => `${k} ${x}`)
        .join("  ");
    }
    case "space": {
      const b = val as Record<string, number>;
      return `t ${b.top}  r ${b.right}  b ${b.bottom}  l ${b.left}`;
    }
    case "pluginDeeplink":
      return String((i as { label?: string }).label ?? "link");
    default:
      return val === null || val === undefined ? "null" : typeof val === "object" ? JSON.stringify(val) : String(val);
  }
}

/** Objects and arrays may come without their `type` (the Android SDK leaves it out): tell them by shape. */
function inspectableKind(v: unknown): string | undefined {
  if (!v || typeof v !== "object") return undefined;
  const i = v as { type?: string; fields?: unknown; items?: unknown };
  if (i.type) return i.type;
  if (i.fields && typeof i.fields === "object") return "object";
  if (Array.isArray(i.items)) return "array";
  return undefined;
}

function Attr({ u, id, v, depth }: { u: UidState; id: string; v: unknown; depth: number }) {
  const [open, setOpen] = useState(depth < 1);
  const meta = u.metadata.get(Number(id));
  const name = meta?.name ?? id;
  const i = v as { type?: string; fields?: Record<string, unknown>; items?: unknown[]; value?: unknown };
  const kind = inspectableKind(v);
  if (kind === "object" || kind === "array") {
    const entries: [string, unknown][] = kind === "object" ? Object.entries(i.fields ?? {}) : (i.items ?? []).map((x, k) => [String(k), x]);
    return (
      <>
        <div className="ui-attr ui-attr-fold" style={{ paddingLeft: depth * 14 }} onClick={() => setOpen(!open)}>
          {open ? <ChevronDown {...ico} /> : <ChevronRight {...ico} />}
          <span className="j-key">{name}</span>
        </div>
        {open && entries.map(([k, x]) => <Attr key={k} u={u} id={k} v={x} depth={depth + 1} />)}
      </>
    );
  }
  const color = i?.type === "color" ? show(v) : null;
  return (
    <div className="ui-attr" style={{ paddingLeft: depth * 14 + 18 }}>
      <span className="j-key">{name}</span>
      <span className={`ui-val t-${i?.type ?? "x"}`}>
        {color && <span className="ui-swatch" style={{ background: color }} />}
        {show(v)}
      </span>
    </div>
  );
}

/** Android's Developer options overlays, drawn by the device's renderer over every app. */
const OVERLAYS = [
  { name: "overdraw", label: "Overdraw", hint: "Debug GPU overdraw: tints each pixel by how many times it was drawn in a frame" },
  { name: "gpuBars", label: "GPU bars", hint: "Profile GPU rendering: a bar per frame, against the 16 ms line" },
  { name: "layoutBounds", label: "Bounds", hint: "Show layout bounds: clip bounds and margins of every view" },
];

/** Toggles for the device-wide overlays. They stay on after quokka closes, as Developer options do. */
function OverlayBar({ serial }: { serial: string }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    api.debugOverlays(serial).then(
      (o) => live && (setOn(o), setErr(null)),
      (e) => live && setErr(errText(e)),
    );
    return () => {
      live = false;
    };
  }, [serial]);
  const toggle = async (name: string) => {
    setBusy(true);
    try {
      setOn(await api.setDebugOverlay(serial, name, !on[name]));
      setErr(null);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pane-bar ui-ovl">
      <span className="ui-ovl-label">Device overlays</span>
      <div className="seg" role="group" aria-label="Device overlays">
        {OVERLAYS.map((o) => (
          <button key={o.name} type="button" aria-pressed={!!on[o.name]} disabled={busy} title={o.hint} onClick={() => toggle(o.name)}>
            {o.label}
          </button>
        ))}
      </div>
      {err && (
        <span className="ui-err ui-ovl-err" title={err}>
          {err}
        </span>
      )}
    </div>
  );
}

/** The UI Debugger plugin (ui-debugger): the view tree, a snapshot of the screen, and the picked view's attributes. */
export function LayoutPane({ client }: { client: ClientInfo }) {
  useVersion(`uid:${client.id}`);
  const u = clientData(client.id).uid;
  const [collapsed, setCollapsed] = useState<Set<Id>>(new Set());
  const [picked, setPicked] = useState<Id | null>(null);
  const [hover, setHover] = useState<Id | null>(null);
  const [q, setQ] = useState("");

  // the tree, flattened to the rows on screen
  const rows = useMemo(() => {
    const out: { id: Id; depth: number; n: UidNode }[] = [];
    if (u.rootId == null) return out;
    const t = q.trim().toLowerCase();
    const walk = (id: Id, depth: number) => {
      const n = u.nodes.get(id);
      if (!n || out.length > 20000) return;
      if (!t || n.name.toLowerCase().includes(t) || (n.qualifiedName ?? "").toLowerCase().includes(t)) out.push({ id, depth: t ? 0 : depth, n });
      if (t || !collapsed.has(id)) for (const c of n.children ?? []) walk(c, depth + 1);
    };
    walk(u.rootId, 0);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [u.frames, u.rootId, collapsed, q]);

  const cols = useThreeCols();
  const pickedNode = picked != null ? u.nodes.get(picked) : undefined;
  const snapRoot = u.snapshot ? u.nodes.get(u.snapshot.nodeId) ?? (u.rootId != null ? u.nodes.get(u.rootId) : undefined) : undefined;
  const snapBounds = snapRoot ? absBounds(u, snapRoot.id) : null;
  const box = (id: Id | null) => {
    if (id == null || !snapBounds || !snapBounds.width) return null;
    const b = absBounds(u, id);
    if (!b) return null;
    return {
      left: `${((b.x - snapBounds.x) / snapBounds.width) * 100}%`,
      top: `${((b.y - snapBounds.y) / snapBounds.height) * 100}%`,
      width: `${(b.width / snapBounds.width) * 100}%`,
      height: `${(b.height / snapBounds.height) * 100}%`,
    };
  };

  /** Click on the snapshot: the deepest visible view under the pointer. */
  const pickAt = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!snapBounds || !snapRoot) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = snapBounds.x + ((e.clientX - r.left) / r.width) * snapBounds.width;
    const py = snapBounds.y + ((e.clientY - r.top) / r.height) * snapBounds.height;
    let best: Id | null = null;
    const visit = (id: Id, ox: number, oy: number) => {
      const n = u.nodes.get(id);
      if (!n) return;
      const x = ox + (n.bounds?.x ?? 0);
      const y = oy + (n.bounds?.y ?? 0);
      if (px < x || py < y || px > x + (n.bounds?.width ?? 0) || py > y + (n.bounds?.height ?? 0)) return;
      best = id;
      for (const c of visibleChildren(n)) visit(c, x, y);
    };
    const root = absBounds(u, snapRoot.id)!;
    visit(snapRoot.id, root.x - (snapRoot.bounds?.x ?? 0), root.y - (snapRoot.bounds?.y ?? 0));
    if (best != null) {
      setPicked(best);
      // open the path to it
      const open = new Set(collapsed);
      let p = u.nodes.get(best)?.parent;
      while (p != null) {
        open.delete(p);
        p = u.nodes.get(p)?.parent;
      }
      setCollapsed(open);
    }
  };

  if (u.rootId == null || u.nodes.size === 0)
    return (
      <div className="state">
        <div className="empty">
          <span className="spinner" />
          <strong>Waiting for the view tree</strong>
          <p>The app sends it after the UI Debugger starts. Bring the app to the foreground if nothing comes.</p>
          {u.errors[0] && <p className="ui-err">{u.errors[0]}</p>}
        </div>
      </div>
    );

  const pickedIdx = picked != null ? rows.findIndex((r) => r.id === picked) : -1;

  return (
    <div className="split ui-split" style={cols.style}>
      <div className="pane">
        <div className="pane-bar">
          <label className="search">
            <Search {...ico} />
            <input className="field" placeholder="Find a view by name" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} />
          </label>
          <span className="count">{u.nodes.size} views</span>
        </div>
        <VirtualList
          count={rows.length}
          rowHeight={ROW}
          render={(i) => {
            const { id, depth, n } = rows[i];
            const kids = n.children?.length ?? 0;
            return (
              <div
                key={String(id)}
                className={`vrow ui-row${i === pickedIdx ? " cur" : ""}`}
                style={{ height: ROW, paddingLeft: 8 + depth * 14 }}
                aria-selected={picked === id}
                onClick={() => setPicked(id)}
                onMouseEnter={() => setHover(id)}
                onMouseLeave={() => setHover(null)}
              >
                <button
                  type="button"
                  className="ui-caret"
                  aria-label={collapsed.has(id) ? "Expand" : "Collapse"}
                  style={{ visibility: kids && !q ? "visible" : "hidden" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    const s = new Set(collapsed);
                    if (s.has(id)) s.delete(id);
                    else s.add(id);
                    setCollapsed(s);
                  }}
                >
                  {collapsed.has(id) ? <ChevronRight {...ico} /> : <ChevronDown {...ico} />}
                </button>
                <span className="grow">
                  <span className="ui-name">{n.name}</span>
                  {n.inlineAttributes &&
                    Object.entries(n.inlineAttributes)
                      .slice(0, 2)
                      .map(([k, v]) => (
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
        {client.os === "Android" && <OverlayBar serial={client.deviceId} />}
        <div className="ui-shot-body">
          {u.snapshot ? (
            <div className="ui-frame" onClick={pickAt}>
              <img src={`data:image/png;base64,${u.snapshot.data}`} alt="Screen snapshot" draggable={false} />
              {hover != null && box(hover) && <div className="ui-box ui-box--hover" style={box(hover)!} />}
              {picked != null && box(picked) && <div className="ui-box" style={box(picked)!} />}
            </div>
          ) : (
            <div className="empty">
              <SquareMousePointer {...ico} />
              <p>No snapshot yet</p>
            </div>
          )}
        </div>
      </div>
      {cols.handle(1)}
      <div className="detail ui-attrs">
        {pickedNode ? (
          <>
            <div className="detail-head">
              <span className="title">{pickedNode.name}</span>
            </div>
            <div className="detail-body">
              {pickedNode.qualifiedName && <p className="ui-qn selectable">{pickedNode.qualifiedName}</p>}
              {pickedNode.tags?.length ? (
                <p className="ui-tags">
                  {pickedNode.tags.map((t) => (
                    <span key={t} className="pill">
                      {t}
                    </span>
                  ))}
                </p>
              ) : null}
              <h4>Bounds</h4>
              <div className="ui-attr">
                <span className="ui-val">{show({ type: "bounds", value: pickedNode.bounds })}</span>
              </div>
              {Object.entries(pickedNode.attributes ?? {}).map(([k, v]) => {
                const meta = u.metadata.get(Number(k));
                return (
                  <div key={k}>
                    <h4>{meta?.name ?? k}</h4>
                    {inspectableKind(v) === "object" ? (
                      Object.entries((v as { fields: Record<string, unknown> }).fields ?? {}).map(([fk, fv]) => <Attr key={fk} u={u} id={fk} v={fv} depth={0} />)
                    ) : (
                      <Attr u={u} id={k} v={v} depth={0} />
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="empty">
            <p>Pick a view in the tree or on the snapshot.</p>
          </div>
        )}
      </div>
    </div>
  );
}
