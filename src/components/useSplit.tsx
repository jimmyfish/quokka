import { useRef, useState } from "react";

const load = (key: string, d: number) => {
  try {
    const v = Number(localStorage.getItem(`split:${key}`));
    return v > 0.15 && v < 0.85 ? v : d;
  } catch {
    return d;
  }
};

/**
 * A master/detail split with a drag handle between. `cols` goes on the grid (master, 1px handle, detail);
 * `handle` sits between the two children. The ratio is remembered per key in this browser only.
 */
export function useSplit(key: string, initial: number) {
  const [ratio, setRatio] = useState(() => load(key, initial));
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const start = (e: React.MouseEvent) => {
    e.preventDefault();
    const grid = ref.current?.parentElement;
    if (!grid) return;
    const box = grid.getBoundingClientRect();
    let r = ratio;
    setOn(true);
    document.body.classList.add("col-resizing");
    const move = (ev: MouseEvent) => {
      r = Math.min(0.85, Math.max(0.15, (ev.clientX - box.left) / box.width));
      setRatio(r);
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      document.body.classList.remove("col-resizing");
      setOn(false);
      try {
        localStorage.setItem(`split:${key}`, String(r));
      } catch {
        /* private window */
      }
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };
  const cols = `minmax(0, ${ratio}fr) 1px minmax(0, ${1 - ratio}fr)`;
  const handle = <div ref={ref} className={`split-handle${on ? " on" : ""}`} onMouseDown={start} role="separator" aria-orientation="vertical" />;
  return { cols, handle };
}
