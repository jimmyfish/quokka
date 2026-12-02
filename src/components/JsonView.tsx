import "./JsonView.css";
import { useState, type CSSProperties } from "react";
import { ChevronDown, ChevronRight, ico } from "./Icon";

/** A JSON value as a tree: objects and arrays fold, leaves wear the JSON colours.
 *  wrap off: every line stays whole and the tree scrolls sideways (.hallmark/preview/wrap-body.html). */
export function JsonView({ value, open = 2, name, wrap = true }: { value: unknown; open?: number; name?: string; wrap?: boolean }) {
  return (
    <div className={wrap ? "jv selectable" : "jv jv-nowrap selectable"}>
      <Node value={value} depth={0} open={open} name={name} />
    </div>
  );
}

function Leaf({ v }: { v: unknown }) {
  if (v === null || v === undefined) return <span className="j-null">null</span>;
  if (typeof v === "string") return <span className="j-str">"{v}"</span>;
  if (typeof v === "number") return <span className="j-num">{v}</span>;
  if (typeof v === "boolean") return <span className="j-bool">{String(v)}</span>;
  return <span>{String(v)}</span>;
}

function Node({ value, depth, open, name }: { value: unknown; depth: number; open: number; name?: string }) {
  const isObj = value !== null && typeof value === "object";
  const [expanded, setExpanded] = useState(depth < open);
  const label = name !== undefined && <span className="j-key">{name}: </span>;
  if (!isObj)
    return (
      // a leaf flows as text: the key never breaks, a long value hangs under it (--in is the indent, JsonView.css)
      <div className="jv-row jv-leaf" style={{ "--in": `${depth * 14 + 18}px` } as CSSProperties}>
        {label}
        <Leaf v={value} />
      </div>
    );
  const arr = Array.isArray(value);
  const entries = arr ? (value as unknown[]).map((v, i) => [String(i), v] as const) : Object.entries(value as Record<string, unknown>);
  const summary = arr ? `[${entries.length}]` : `{${entries.length}}`;
  return (
    <>
      <div className="jv-row jv-fold" style={{ paddingLeft: depth * 14 }} onClick={() => setExpanded(!expanded)}>
        {expanded ? <ChevronDown {...ico} className="ico jv-caret" /> : <ChevronRight {...ico} className="ico jv-caret" />}
        {label}
        <span className="j-punct">{summary}</span>
      </div>
      {expanded && entries.slice(0, 2000).map(([k, v]) => <Node key={k} name={k} value={v} depth={depth + 1} open={open} />)}
      {expanded && entries.length > 2000 && (
        <div className="jv-row muted" style={{ paddingLeft: (depth + 1) * 14 + 18 }}>
          … {entries.length - 2000} more
        </div>
      )}
    </>
  );
}

/** Pretty JSON text of a value, or the text itself. */
export function pretty(v: unknown): string {
  if (typeof v === "string") return v;
  try {
    return JSON.stringify(v, null, 2);
  } catch {
    return String(v);
  }
}
