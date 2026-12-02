// The parts a view tree page (UI Debugger, UI Automator) is made of, over a LocTree: which views are collapsed, picked
// and hovered (useViewTree), the tree column (ViewTree) and the screenshot with views outlined on it (ShotFrame).
// The pages bring their data, how a view is named and found by name, and where a view sits on the screenshot.
import "./ViewTree.css";
import { useMemo, useState } from "react";
import { ancestors, type LocTree } from "../lib/locators/tree";
import { VirtualList } from "./VirtualList";
import { ChevronDown, ChevronRight, ico } from "./Icon";

const ROW = 24;
/** rows past this are left out: a screen never has that many views, a runaway tree does */
const MAX_ROWS = 20000;

/** Which views are collapsed, picked and hovered, by LocTree key. */
export function useViewTree(tree: LocTree | null) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const toggle = (key: string) =>
    setCollapsed((c) => {
      const s = new Set(c);
      if (s.has(key)) s.delete(key);
      else s.add(key);
      return s;
    });
  /** Picks a view and opens the path down to it: a click on the screenshot, a locator search's match. */
  const reveal = (key: string) => {
    setPicked(key);
    if (!tree) return;
    setCollapsed((c) => {
      const s = new Set(c);
      for (const a of ancestors(tree, key)) s.delete(a);
      return s;
    });
  };
  return { collapsed, toggle, picked, setPicked, hover, setHover, reveal };
}

export type ViewTreeState = ReturnType<typeof useViewTree>;

/** What a row shows: the view's name, then up to two `key=value` attributes. */
export interface RowLabel {
  name: string;
  inline: [string, string][];
}

/**
 * The tree column: one row a view, an open view's children under it. With a name search (`q`, lower case), every
 * view that `match`es instead, flat. `hideRoot` leaves out a root that is not a view (UI Automator's `<hierarchy>`).
 * `hits` are the views a locator search found.
 */
export function ViewTree({
  tree,
  v,
  hideRoot,
  q,
  match,
  label,
  hits,
}: {
  tree: LocTree;
  v: ViewTreeState;
  hideRoot?: boolean;
  q: string;
  match: (key: string, q: string) => boolean;
  label: (key: string) => RowLabel;
  hits: Set<string> | null;
}) {
  const rows = useMemo(() => {
    const out: { key: string; depth: number; kids: boolean }[] = [];
    const walk = (key: string, depth: number) => {
      const n = tree.nodes.get(key);
      if (!n || out.length > MAX_ROWS) return;
      if (!q || match(key, q)) out.push({ key, depth: q ? 0 : depth, kids: n.children.length > 0 && !q });
      if (q || !v.collapsed.has(key)) for (const c of n.children) walk(c, depth + 1);
    };
    for (const k of hideRoot ? tree.nodes.get(tree.root)?.children ?? [] : [tree.root]) walk(k, 0);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree, hideRoot, v.collapsed, q]);
  const width = useMemo(() => treeMinWidth(rows.map((r) => ({ depth: r.depth, chars: rowChars(label(r.key)) }))), [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickedIdx = v.picked != null ? rows.findIndex((r) => r.key === v.picked) : -1;

  return (
    <VirtualList
      count={rows.length}
      rowHeight={ROW}
      reveal={pickedIdx}
      className="ui-tree"
      minWidth={width}
      render={(i) => {
        const { key, depth, kids } = rows[i];
        const { name, inline } = label(key);
        const shut = v.collapsed.has(key);
        return (
          <div
            key={key}
            className={`vrow ui-row${i === pickedIdx ? " cur" : ""}${hits?.has(key) ? " loc-hit" : ""}`}
            style={{ height: ROW, paddingLeft: 8 + depth * 14 }}
            aria-selected={v.picked === key}
            onClick={() => v.setPicked(key)}
            onMouseEnter={() => v.setHover(key)}
            onMouseLeave={() => v.setHover(null)}
          >
            <button
              type="button"
              className="ui-caret"
              aria-label={shut ? "Expand" : "Collapse"}
              style={{ visibility: kids ? "visible" : "hidden" }}
              onClick={(e) => {
                e.stopPropagation();
                v.toggle(key);
              }}
            >
              {shut ? <ChevronRight {...ico} /> : <ChevronDown {...ico} />}
            </button>
            <span className="grow">
              <span className="ui-name">{name}</span>
              {inline.slice(0, 2).map(([k, val]) => (
                <span key={k} className="ui-inline">
                  {" "}
                  {k}=<span className="j-str">{val}</span>
                </span>
              ))}
            </span>
          </div>
        );
      }}
    />
  );
}

/** Where a view sits on the screenshot, as percentages of it. */
export type BoxStyle = { left: string; top: string; width: string; height: string };

/**
 * A screenshot with views outlined on it: a locator search's matches (`hits`), the hovered view while no search is
 * on, and the picked view. A click goes to `onPick`, which finds the view under the pointer.
 */
export function ShotFrame({
  src,
  alt,
  box,
  picked,
  hover,
  hits,
  onPick,
  onLoad,
}: {
  src: string;
  alt: string;
  /** null when the view has no bounds */
  box: (key: string) => BoxStyle | null;
  picked: string | null;
  hover: string | null;
  hits: Set<string> | null;
  onPick: (e: React.MouseEvent<HTMLDivElement>) => void;
  onLoad?: (e: React.SyntheticEvent<HTMLImageElement>) => void;
}) {
  const outline = (key: string | null, hovered: boolean) => {
    const b = key != null ? box(key) : null;
    // the hover and the picked outline are siblings and are often the same view: prefix the key, or React sees two
    // children with one key and leaves stale outlines behind
    return b && <div key={`${hovered ? "h" : "p"}:${key}`} className={`ui-box${hovered ? " ui-box--hover" : ""}`} style={b} />;
  };
  return (
    <div className="ui-frame" onClick={onPick}>
      <img src={src} alt={alt} draggable={false} onLoad={onLoad} />
      {hits ? [...hits].map((k) => k !== picked && outline(k, true)) : outline(hover, true)}
      {outline(picked, false)}
    </div>
  );
}

// ---------- how wide the tree is ----------

// The tree column scrolls sideways instead of cutting rows with an ellipsis (.ui-tree in ViewTree.css). Rows are set
// in the monospace table face, so a row's width is its indent plus its characters.
// Approved preview: .hallmark/preview/tree-scroll.html

let ch = 0;

/** The width of one character in a tree row, measured once. */
function charWidth(): number {
  if (ch) return ch;
  const list = document.createElement("div");
  list.className = "vlist ui-tree";
  list.style.cssText = "position:absolute;visibility:hidden;left:-9999px;top:0;width:auto";
  const row = document.createElement("div");
  row.className = "vrow ui-row";
  const text = document.createElement("span");
  text.textContent = "x".repeat(100);
  row.appendChild(text);
  list.appendChild(row);
  document.body.appendChild(list);
  ch = text.getBoundingClientRect().width / 100 || 7.5;
  list.remove();
  return ch;
}

/** The list's minimum width for rows at `depth` (14px a level) holding `chars` characters. */
function treeMinWidth(rows: { depth: number; chars: number }[]): number {
  const c = charWidth();
  let w = 0;
  for (const r of rows) w = Math.max(w, 8 + r.depth * 14 + r.chars * c);
  // the caret, the gap after it and the row's right padding
  return Math.ceil(w + 18 + 4 + 16);
}

/** Characters in a row's name and its first two inline attributes (` key=value`). */
function rowChars({ name, inline }: RowLabel): number {
  let n = name.length;
  for (const [k, v] of inline.slice(0, 2)) n += 1 + k.length + 1 + v.length;
  return n;
}
