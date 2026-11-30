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

export function BodyView({ headers, data }: { headers?: Header[]; data?: string | null }) {
  const [body, setBody] = useState<Body | null>(null);
  const [raw, setRaw] = useState(false);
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
          <div className="seg">
            <button type="button" aria-pressed={!raw} onClick={() => setRaw(false)}>
              Tree
            </button>
            <button type="button" aria-pressed={raw} onClick={() => setRaw(true)}>
              Text
            </button>
          </div>
        )}
        {(body.kind === "json" || body.kind === "text") && (
          <button
            type="button"
            className="icon-btn"
            title="Copy body"
            aria-label="Copy body"
            onClick={() => void navigator.clipboard.writeText(body.kind === "json" && !raw ? JSON.stringify(body.value, null, 2) : body.text).then(() => useStore.getState().flash("Copied"))}
          >
            <Copy {...ico} />
          </button>
        )}
      </div>
      {body.kind === "json" && !raw && <JsonView value={body.value} />}
      {body.kind === "json" && raw && <pre className="code">{JSON.stringify(body.value, null, 2)}</pre>}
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
