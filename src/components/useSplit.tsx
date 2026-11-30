import { useRef, useState } from "react";
import { useStore } from "../store";

const load = (key: string, d: number) => {
  try {
    const v = Number(localStorage.getItem(`split:${key}`));
    return v > 0.15 && v < 0.85 ? v : d;
  } catch {
    return d;
  }
};

/**
 * A master/detail split with a drag handle between: side by side, or, when the caller passes `flip` and the
 * `detailBottom` setting is on (⇧⌘L, Network only), the detail below the list. `split(open)` goes on the grid element (its class and tracks: master, 1px
 * handle, detail); `handle` sits between the two children. Each orientation remembers its own ratio, per key,
 * in this browser only, so flipping back restores the old proportions.
 */
export function useSplit(key: string, initial: number, flip = false) {
  const rows = useStore((s) => flip && !!s.settings.detailBottom);
  const [ratios, setRatios] = useState(() => ({ cols: load(key, initial), rows: load(`${key}:rows`, 0.5) }));
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const axis = rows ? "rows" : "cols";
  const ratio = ratios[axis];
  const start = (e: React.MouseEvent) => {
    e.preventDefault();
    const grid = ref.current?.parentElement;
    if (!grid) return;
    const box = grid.getBoundingClientRect();
    const cls = rows ? "row-resizing" : "col-resizing";
    let r = ratio;
    setOn(true);
    document.body.classList.add(cls);
    const move = (ev: MouseEvent) => {
      const at = rows ? (ev.clientY - box.top) / box.height : (ev.clientX - box.left) / box.width;
      r = Math.min(0.85, Math.max(0.15, at));
      setRatios((p) => ({ ...p, [axis]: r }));
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      document.body.classList.remove(cls);
      setOn(false);
      try {
        localStorage.setItem(`split:${rows ? `${key}:rows` : key}`, String(r));
      } catch {
        /* private window */
      }
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };
  const tracks = `minmax(0, ${ratio}fr) 1px minmax(0, ${1 - ratio}fr)`;
  /** Props for the grid: a lone list while nothing is open, both panes and the handle once something is. */
  const split = (open: boolean) => ({
    className: rows ? "split split--rows" : "split",
    style: !open ? { gridTemplateColumns: "minmax(0, 1fr)" } : rows ? { gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: tracks } : { gridTemplateColumns: tracks },
  });
  const handle = (
    <div ref={ref} className={`split-handle${on ? " on" : ""}`} onMouseDown={start} role="separator" aria-orientation={rows ? "horizontal" : "vertical"} />
  );
  return { split, handle };
}
