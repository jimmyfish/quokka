import { useState } from "react";

const MIN = 0.12;
const loadCols = (key: string) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    if (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && n >= MIN) && v[0] + v[1] <= 1 - MIN) return v as [number, number];
  } catch {
    /* private window or bad value */
  }
  return [0.36, 0.36] as [number, number];
};

/**
 * Tree | snapshot | attributes, with a drag handle on each side of the snapshot. The tree and attribute columns keep
 * their share of the width under `key` (in this browser only); the snapshot gets what is left.
 */
export function useThreeCols(key: string) {
  const [[l, r], setCols] = useState(() => loadCols(key));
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
        localStorage.setItem(key, JSON.stringify(next));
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
