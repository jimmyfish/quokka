import "./LayoutPane.css";
import { useEffect, useMemo, useState } from "react";
import { clientData, useVersion, type UidNode, type UidState } from "../lib/data";
import { inspectableJson, inspectableKind, showInspectable } from "../lib/inspectable";
import { uidLocTree } from "../lib/locators/sources";
import type { ClientInfo } from "../types";
import { OverlayBar } from "./OverlayBar";
import { AttrsHeadTools, JsonBlock, LocError, LocatorList, SearchBy, StepControls, useAttrsView, useLocatorSearch } from "./Locators";
import { useThreeCols } from "./useThreeCols";
import { ShotFrame, ViewTree, useViewTree } from "./ViewTree";
import { SkelPhone, SkelSide, SkelTree } from "./ViewSkeleton";
import { ChevronDown, ChevronRight, SquareMousePointer, ico } from "./Icon";

type Id = string | number;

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

/** The children that are on screen: a pager's or a tab host's active child only. */
function visibleChildren(n: UidNode): Id[] {
  return n.activeChild != null ? [n.activeChild] : n.children ?? [];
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
  const color = i?.type === "color" ? showInspectable(v) : null;
  return (
    <div className="ui-attr" style={{ paddingLeft: depth * 14 + 18 }}>
      <span className="j-key">{name}</span>
      <span className={`ui-val t-${i?.type ?? "x"}`}>
        {color && <span className="ui-swatch" style={{ background: color }} />}
        {showInspectable(v)}
      </span>
    </div>
  );
}

/** The UI Debugger plugin (ui-debugger): the view tree, a snapshot of the screen, and the picked view's attributes. */
export function LayoutPane({ client }: { client: ClientInfo }) {
  useVersion(`uid:${client.id}`);
  const u = clientData(client.id).uid;
  const [json, setJson] = useAttrsView();
  const os = client.os === "iOS" ? "ios" : "android";
  // the tree as the page and its locators see it, rebuilt when the app sends a new frame
  const tree = useMemo(
    () => uidLocTree(u, os, client.appId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [u.frames, u.rootId, os, client.appId],
  );
  // the tree's keys are strings; the app's ids may be numbers
  const idOf = useMemo(
    () => new Map<string, Id>([...u.nodes.keys()].map((k) => [String(k), k])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [u.frames, u.rootId],
  );
  const node = (key: string) => u.nodes.get(idOf.get(key) ?? key);
  const v = useViewTree(tree);
  const s = useLocatorSearch(tree, v.reveal);
  const cols = useThreeCols("split:ui");

  // waiting for the first frame: after 8 s, say what usually fixes it
  const waiting = !tree || u.nodes.size === 0;
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!waiting) return setLong(false);
    const t = window.setTimeout(() => setLong(true), 8000);
    return () => window.clearTimeout(t);
  }, [waiting]);

  if (waiting)
    return (
      <div className="split ui-split" style={cols.style} aria-busy="true" aria-label="Waiting for the view tree">
        <div className="pane">
          <div className="pane-bar">
            <SearchBy s={s} os={os} nameLabel="Name" placeholder="Find a view by name" disabled />
            <span className="count" role="status">
              {long ? "Still waiting. Bring the app to the foreground." : "Waiting for the view tree"}
            </span>
          </div>
          <LocError message={u.errors[0]} />
          <SkelTree />
        </div>
        {cols.handle(0)}
        <div className="ui-shot">
          {client.os === "Android" && <OverlayBar serial={client.deviceId} />}
          <SkelPhone />
        </div>
        {cols.handle(1)}
        <SkelSide />
      </div>
    );

  const pickedNode = v.picked != null ? node(v.picked) : undefined;
  const snapRoot = u.snapshot ? u.nodes.get(u.snapshot.nodeId) ?? (u.rootId != null ? u.nodes.get(u.rootId) : undefined) : undefined;
  const snapBounds = snapRoot ? absBounds(u, snapRoot.id) : null;
  const box = (key: string) => {
    if (!snapBounds || !snapBounds.width) return null;
    const b = absBounds(u, idOf.get(key) ?? key);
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
    visit(snapRoot.id, snapBounds.x - (snapRoot.bounds?.x ?? 0), snapBounds.y - (snapRoot.bounds?.y ?? 0));
    if (best != null) v.reveal(String(best));
  };

  const nameOf = (k: string) => u.metadata.get(Number(k))?.name ?? k;
  const attrsJson = (n: UidNode) => ({
    bounds: n.bounds,
    ...Object.fromEntries(Object.entries(n.attributes ?? {}).map(([k, val]) => [nameOf(k), inspectableJson(val, nameOf)])),
  });

  return (
    <div className="split ui-split" style={cols.style}>
      <div className="pane">
        <div className="pane-bar">
          <SearchBy s={s} os={os} nameLabel="Name" placeholder="Find a view by name" />
          {s.active ? <StepControls s={s} /> : <span className="count">{u.nodes.size} views</span>}
        </div>
        <LocError message={s.error} />
        <ViewTree
          tree={tree}
          v={v}
          q={s.nameQ}
          match={(key, q) => {
            const n = node(key)!;
            return n.name.toLowerCase().includes(q) || (n.qualifiedName ?? "").toLowerCase().includes(q);
          }}
          label={(key) => {
            const n = node(key)!;
            return { name: n.name, inline: Object.entries(n.inlineAttributes ?? {}) };
          }}
          hits={s.active ? s.hitSet : null}
        />
      </div>
      {cols.handle(0)}
      <div className="ui-shot">
        {client.os === "Android" && <OverlayBar serial={client.deviceId} />}
        <div className="ui-shot-body">
          {u.snapshot ? (
            <ShotFrame
              src={`data:image/png;base64,${u.snapshot.data}`}
              alt="Screen snapshot"
              box={box}
              picked={v.picked}
              hover={v.hover}
              hits={s.active ? s.hitSet : null}
              onPick={pickAt}
            />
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
              <AttrsHeadTools json={json} setJson={setJson} value={() => attrsJson(pickedNode)} />
            </div>
            <div className="detail-body">
              <LocatorList tree={tree} pick={String(pickedNode.id)} />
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
              {json ? (
                <JsonBlock value={attrsJson(pickedNode)} />
              ) : (
                <>
                  <h4>Bounds</h4>
                  <div className="ui-attr">
                    <span className="ui-val">{showInspectable({ type: "bounds", value: pickedNode.bounds })}</span>
                  </div>
                  {Object.entries(pickedNode.attributes ?? {}).map(([k, val]) => (
                    <div key={k}>
                      <h4>{nameOf(k)}</h4>
                      {inspectableKind(val) === "object" ? (
                        Object.entries((val as { fields: Record<string, unknown> }).fields ?? {}).map(([fk, fv]) => <Attr key={fk} u={u} id={fk} v={fv} depth={0} />)
                      ) : (
                        <Attr u={u} id={k} v={val} depth={0} />
                      )}
                    </div>
                  ))}
                </>
              )}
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
