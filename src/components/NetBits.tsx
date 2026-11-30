import "./NetBits.css";
import { useEffect, useState } from "react";
import { decodeBody, formatBytes, hexDump, type Body } from "../lib/net";
import { useStore } from "../store";
import type { Header } from "../types";
import { JsonView } from "./JsonView";
import { Copy, ico } from "./Icon";

/** The pieces the network table, the history and the mocks share. */

export function statusClass(s?: number) {
  if (!s) return "st-pending";
  return `st-${Math.floor(s / 100)}`;
}

export function urlPath(url: string) {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}

type JsonMode = "tree" | "json" | "raw";
const MODES: [JsonMode, string][] = [
  ["tree", "Tree"],
  ["json", "JSON"],
  ["raw", "Raw"],
];
/** the last view picked, so the next request opens the same way */
let lastMode: JsonMode = "tree";

/** Past this, formatted JSON is shown without colours: a span per token would slow the pane down. */
const COLOUR_LIMIT = 300_000;
const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\],:])/g;

/** Formatted JSON with the JSON colours: keys, strings, numbers, true / false / null, punctuation. */
function JsonText({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2);
  if (text.length > COLOUR_LIMIT) return <pre className="code">{text}</pre>;
  const out: React.ReactNode[] = [];
  let at = 0;
  let k = 0;
  for (const m of text.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    if (i > at) out.push(text.slice(at, i));
    if (m[1] && m[2]) {
      out.push(<span key={k++} className="j-key">{m[1]}</span>, <span key={k++} className="j-punct">{m[2]}</span>);
    } else if (m[1]) out.push(<span key={k++} className="j-str">{m[1]}</span>);
    else if (m[3]) out.push(<span key={k++} className={m[3] === "null" ? "j-null" : "j-bool"}>{m[3]}</span>);
    else if (m[4]) out.push(<span key={k++} className="j-num">{m[4]}</span>);
    else out.push(<span key={k++} className="j-punct">{m[5]}</span>);
    at = i + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return <pre className="code">{out}</pre>;
}

export function BodyView({ headers, data }: { headers?: Header[]; data?: string | null }) {
  const [body, setBody] = useState<Body | null>(null);
  const [mode, setModeState] = useState<JsonMode>(lastMode);
  const setMode = (m: JsonMode) => {
    lastMode = m;
    setModeState(m);
  };
  useEffect(() => {
    let live = true;
    let url: string | null = null;
    void decodeBody(headers, data).then((b) => {
      if (b.kind === "image") url = b.url;
      if (live) setBody(b);
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [headers, data]);
  if (!body) return <span className="spinner" />;
  if (body.kind === "none") return <p className="muted">No body</p>;
  return (
    <div className="nb">
      <div className="nb-meta">
        <span className="muted">{formatBytes(body.size)}</span>
        {body.kind === "json" && (
          <div className="seg" role="group" aria-label="Show the body as">
            {MODES.map(([m, label]) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
                {label}
              </button>
            ))}
          </div>
        )}
        {(body.kind === "json" || body.kind === "text") && (
          <button
            type="button"
            className="icon-btn"
            title="Copy body"
            aria-label="Copy body"
            onClick={() => void navigator.clipboard.writeText(body.kind === "json" && mode !== "raw" ? JSON.stringify(body.value, null, 2) : body.text).then(() => useStore.getState().flash("Copied"))}
          >
            <Copy {...ico} />
          </button>
        )}
      </div>
      {body.kind === "json" && mode === "tree" && <JsonView value={body.value} />}
      {body.kind === "json" && mode === "json" && <JsonText value={body.value} />}
      {body.kind === "json" && mode === "raw" && <pre className="code">{body.text.length > 500_000 ? body.text.slice(0, 500_000) + "\n…" : body.text}</pre>}
      {body.kind === "text" && <pre className="code">{body.text.length > 500_000 ? body.text.slice(0, 500_000) + "\n…" : body.text}</pre>}
      {body.kind === "image" && <img className="nb-img" src={body.url} alt="Response image" />}
      {body.kind === "binary" && (
        <>
          {body.note && <p className="muted">{body.note}</p>}
          <pre className="code">{hexDump(body.bytes)}</pre>
        </>
      )}
    </div>
  );
}

export function HeaderTable({ list }: { list?: Header[] }) {
  if (!list?.length) return <p className="muted">No headers</p>;
  return (
    <table className="kv selectable">
      <tbody>
        {list.map((h, i) => (
          <tr key={i}>
            <td title={h.key}>{h.key}</td>
            <td>{h.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Status, mock tag and duration on one line. */
export function StatusLine({ status, reason, isMock, ms }: { status: number; reason?: string; isMock?: boolean; ms?: number }) {
  return (
    <p className="nt-statusline">
      <strong className={statusClass(status)}>
        {status} {reason}
      </strong>
      {isMock && <span className="pill nt-mock">Mock</span>}
      {ms != null && <span className="muted">{ms} ms</span>}
    </p>
  );
}
