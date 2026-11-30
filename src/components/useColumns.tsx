import "./useColumns.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, RotateCcw, ico } from "./Icon";
import { useDismiss } from "./useDismiss";

/** One column of a VirtualList table. */
export type Column<T> = {
  id: string;
  /** the header text */
  label: string;
  /** the name in the show / hide menu, when the header text alone is ambiguous (two "Time" columns) */
  name?: string;
  /** default width in px; for the `grow` column it is the narrowest it goes */
  width: number;
  /** takes the space the other columns leave */
  grow?: boolean;
  /** can't be hidden */
  required?: boolean;
  /** class on the header and every cell */
  className: string;
  /** extra class for one row's cell */
  cellClass?: (r: T) => string;
  title?: (r: T) => string | undefined;
  cell: (r: T) => React.ReactNode;
};

type Saved = { order: string[]; hidden: string[]; widths: Record<string, number> };

/** .vrow / .vhead: 16px padding each side, 12px between cells (styles.css) */
const PAD = 32;
const GAP = 12;
const MIN_W = 36;
const HINT = "Drag to move, drag the edge to resize, right-click to show or hide columns";

const load = (key: string): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(`cols:${key}`) ?? "null");
    return v && Array.isArray(v.order) && Array.isArray(v.hidden) && v.widths && typeof v.widths === "object" ? v : null;
  } catch {
    return null;
  }
};

const save = (key: string, s: Saved) => {
  try {
    localStorage.setItem(`cols:${key}`, JSON.stringify(s));
  } catch {
    /* private window */
  }
};

/** Saved state merged with the current definitions: columns that no longer exist drop out, new ones go last. */
function merge<T>(defs: Column<T>[], s: Saved | null): Saved {
  const ids = defs.map((d) => d.id);
  const order = (s?.order ?? []).filter((id) => ids.includes(id));
  for (const id of ids) if (!order.includes(id)) order.push(id);
  const hidden = (s?.hidden ?? []).filter((id) => ids.includes(id) && !defs.find((d) => d.id === id)?.required);
  return { order, hidden, widths: s?.widths ?? {} };
}

/**
 * Columns for a VirtualList table the user arranges: drag a header to move it, drag its right edge to resize it
 * (double-click the edge for the default width; the `grow` column takes what is left), right-click the header row to show or hide columns. The layout
 * is kept per `key` in this browser only (localStorage `cols:<key>`).
 *
 * Returns the `header` row, `cells(r)` for the inside of each row, and the `minWidth` the list needs before it
 * scrolls sideways.
 */
export function useColumns<T>(key: string, defs: Column<T>[], { height, headClass, minGrow = 240 }: { height: number; /** extra class on the header row, e.g. the one the rows carry */ headClass?: string; minGrow?: number }) {
  const [state, setState] = useState<Saved>(() => merge(defs, load(key)));
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ id: string; to: number } | null>(null);
  const [resizing, setResizing] = useState<string | null>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const live = useRef(false);

  // keep the saved layout in step, except mid-drag: that is saved once, on release
  useEffect(() => {
    if (!live.current) save(key, state);
  }, [key, state]);

  const closeMenu = useCallback(() => setMenu(null), []);
  const menuRef = useDismiss(!!menu, closeMenu);

  const byId = new Map(defs.map((d) => [d.id, d]));
  const visible = state.order.filter((id) => !state.hidden.includes(id)).map((id) => byId.get(id)!);
  const widthOf = (c: Column<T>) => state.widths[c.id] ?? c.width;
  const styleOf = (c: Column<T>): React.CSSProperties => (c.grow ? { flex: "1 1 0", minWidth: widthOf(c) } : { width: widthOf(c) });
  const minWidth = PAD + visible.reduce((n, c) => n + (c.grow ? Math.max(widthOf(c), minGrow) : widthOf(c)), 0) + GAP * Math.max(0, visible.length - 1);

  const startResize = (e: React.MouseEvent, c: Column<T>) => {
    e.preventDefault();
    e.stopPropagation();
    const x0 = e.clientX;
    const w0 = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect().width;
    live.current = true;
    setResizing(c.id);
    document.body.classList.add("col-resizing");
    const move = (ev: MouseEvent) => {
      const w = Math.max(MIN_W, Math.round(w0 + ev.clientX - x0));
      setState((s) => ({ ...s, widths: { ...s.widths, [c.id]: w } }));
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      document.body.classList.remove("col-resizing");
      live.current = false;
      setResizing(null);
      setState((s) => ({ ...s })); // runs the save effect with the final width
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  const resetWidth = (e: React.MouseEvent, c: Column<T>) => {
    e.stopPropagation();
    setState((s) => {
      const widths = { ...s.widths };
      delete widths[c.id];
      return { ...s, widths };
    });
  };

  /** where a header dropped at `x` lands: the index among the visible columns it goes before */
  const dropIndex = (x: number) => {
    const cells = headRef.current?.querySelectorAll<HTMLElement>("[data-col]") ?? [];
    let i = 0;
    cells.forEach((el) => {
      const b = el.getBoundingClientRect();
      if (x > b.left + b.width / 2) i++;
    });
    return i;
  };

  const startMove = (e: React.MouseEvent, c: Column<T>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const x0 = e.clientX;
    let to: number | null = null;
    const move = (ev: MouseEvent) => {
      if (to == null && Math.abs(ev.clientX - x0) < 5) return;
      if (to == null) document.body.classList.add("col-moving");
      to = dropIndex(ev.clientX);
      setDrag({ id: c.id, to });
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      document.body.classList.remove("col-moving");
      setDrag(null);
      if (to == null) return;
      const at = to;
      setState((s) => {
        const vis = s.order.filter((id) => !s.hidden.includes(id));
        const before = vis[at]; // undefined: after the last visible column
        if (before === c.id || vis[at - 1] === c.id) return s;
        const order = s.order.filter((id) => id !== c.id);
        const i = before ? order.indexOf(before) : order.indexOf(vis[vis.length - 1]) + 1;
        order.splice(i, 0, c.id);
        return { ...s, order };
      });
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  const toggle = (id: string) =>
    setState((s) => {
      const hidden = s.hidden.includes(id) ? s.hidden.filter((h) => h !== id) : [...s.hidden, id];
      // keep at least one column besides the required ones on screen
      if (hidden.length >= defs.length) return s;
      return { ...s, hidden };
    });

  const header = (
    <div
      ref={headRef}
      className={`vhead col-head${headClass ? ` ${headClass}` : ""}`}
      style={{ height }}
      onContextMenu={(e) => {
        e.preventDefault();
        setMenu({ x: Math.min(e.clientX, window.innerWidth - 240), y: Math.min(e.clientY, window.innerHeight - 40 * (defs.length + 2)) });
      }}
    >
      {visible.map((c, i) => {
        const cls = [
          c.className,
          c.grow ? "grow" : "",
          "col-cell",
          drag?.id === c.id ? "col-dragging" : "",
          drag && drag.to === i ? "col-drop" : "",
          drag && drag.to === visible.length && i === visible.length - 1 ? "col-drop-end" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <span key={c.id} data-col={c.id} className={cls} style={styleOf(c)} title={HINT} onMouseDown={(e) => startMove(e, c)}>
            {c.label}
            {!c.grow && <i className={`col-grip${resizing === c.id ? " on" : ""}`} onMouseDown={(e) => startResize(e, c)} onDoubleClick={(e) => resetWidth(e, c)} />}
          </span>
        );
      })}
      {menu && (
        <div ref={menuRef} className="menu col-menu" style={{ left: menu.x, top: menu.y }} role="menu">
          {state.order.map((id) => {
            const c = byId.get(id)!;
            const on = !state.hidden.includes(id);
            return (
              <button key={id} type="button" role="menuitemcheckbox" aria-checked={on} disabled={c.required} onClick={() => toggle(id)}>
                <span className="col-check">{on && <Check {...ico} />}</span>
                {c.name ?? c.label}
              </button>
            );
          })}
          <hr />
          <button
            type="button"
            onClick={() => {
              setState(merge(defs, null));
              setMenu(null);
            }}
          >
            <RotateCcw {...ico} />
            Reset columns
          </button>
        </div>
      )}
    </div>
  );

  const cells = (r: T) =>
    visible.map((c) => (
      <span key={c.id} className={`${c.className}${c.grow ? " grow" : ""}${c.cellClass ? ` ${c.cellClass(r)}` : ""}`} style={styleOf(c)} title={c.title?.(r)}>
        {c.cell(r)}
      </span>
    ));

  return { header, cells, minWidth };
}
