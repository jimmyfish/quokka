import "./HistoryView.css";
import { useEffect, useMemo, useState } from "react";
import { appKey } from "../lib/api";
import { useVersion } from "../lib/data";
import { diffLines, hunks, stableJson, type DiffOp } from "../lib/diff";
import { clearHistory, endpoint, history, loadHistory } from "../lib/history";
import { bodySize, decodeBody, formatBytes } from "../lib/net";
import { useStore } from "../store";
import type { ClientInfo, Header, HistoryEntry } from "../types";
import { BodyView, HeaderTable, StatusLine, statusClass, urlPath } from "./NetBits";
import { VirtualList } from "./VirtualList";
import { FlaskConical, Trash2, X, ico } from "./Icon";
import { useSplit } from "./useSplit";
import { useColumns, type Column } from "./useColumns";

const ROW = 26;

/** The saved-history table's columns: moved, resized and hidden by the user, kept under `cols:hist` (useColumns). */
const COLUMNS: Column<HistoryEntry>[] = [
  { id: "when", label: "Time", name: "Saved at", width: 132, className: "hi-when", sort: (r) => r.at, cell: (r) => when(r.at) },
  { id: "method", label: "Method", width: 64, className: "nt-m", cellClass: (r) => `m-${r.method.toLowerCase()}`, sort: (r) => r.method, cell: (r) => r.method },
  { id: "status", label: "Status", width: 52, className: "nt-st", cellClass: (r) => statusClass(r.status), sort: (r) => r.status, cell: (r) => r.status },
  {
    id: "url",
    label: "URL",
    width: 300,
    grow: true,
    required: true,
    className: "hi-url",
    title: (r) => r.url,
    sort: (r) => r.url,
    cell: (r) => (
      <>
        {r.isMock && <span className="pill nt-mock nt-tag">Mock</span>}
        {r.url}
      </>
    ),
  },
  { id: "size", label: "Size", width: 72, className: "nt-size", sort: (r) => bodySize(r.responseData), cell: (r) => formatBytes(bodySize(r.responseData)) },
  { id: "dur", label: "Time", name: "Duration", width: 72, className: "nt-dur", sort: (r) => r.ms, cell: (r) => (r.ms != null ? `${r.ms} ms` : "") },
];

function when(at: number) {
  const d = new Date(at);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString() : `${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })} ${d.toLocaleTimeString()}`;
}

/** A body as lines to diff: JSON with sorted keys, text as is, anything else as one line naming it. */
async function bodyLines(headers: Header[], data?: string | null): Promise<string[]> {
  const b = await decodeBody(headers, data);
  if (b.kind === "image") URL.revokeObjectURL(b.url);
  switch (b.kind) {
    case "none":
      return [];
    case "json":
      return stableJson(b.value).split("\n");
    case "text":
      return b.text.split("\n");
    default:
      // same size is not same bytes: name the bytes by their base64 too, shortened
      return [`<${b.kind === "image" ? b.mime : "binary"} body, ${formatBytes(b.size)}, ${(data ?? "").length} base64 chars, ends …${(data ?? "").slice(-16)}>`];
  }
}

function DiffBlock({ ops }: { ops: DiffOp[] }) {
  const added = ops.filter((o) => o.t === "+").length;
  const removed = ops.filter((o) => o.t === "-").length;
  if (!added && !removed) return <p className="muted">Same</p>;
  return (
    <>
      <p className="hi-count">
        <span className="hi-add">+{added}</span> <span className="hi-del">−{removed}</span> lines
      </p>
      <div className="hi-diff selectable" role="table" aria-label="Line differences">
        {hunks(ops).map((h, i) =>
          h.kind === "skip" ? (
            <div key={i} className="hi-skip" role="row">
              ⋯ {h.count} unchanged line{h.count === 1 ? "" : "s"}
            </div>
          ) : (
            h.ops.map((o, j) => (
              <div key={`${i}:${j}`} className={`hi-line hi-${o.t === "+" ? "plus" : o.t === "-" ? "minus" : "same"}`} role="row">
                <span className="hi-n">{o.a != null && o.t !== "+" ? o.a + 1 : ""}</span>
                <span className="hi-n">{o.b != null && o.t !== "-" ? o.b + 1 : ""}</span>
                <span className="hi-sign" aria-hidden="true">
                  {o.t === "=" ? " " : o.t === "+" ? "+" : "−"}
                </span>
                <span className="hi-text">{o.text || " "}</span>
              </div>
            ))
          ),
        )}
      </div>
    </>
  );
}

function HeaderDiff({ a, b }: { a: Header[]; b: Header[] }) {
  const map = (l: Header[]) => {
    const m = new Map<string, string>();
    for (const h of l) {
      const k = h.key.toLowerCase();
      m.set(k, m.has(k) ? `${m.get(k)}, ${h.value}` : h.value);
    }
    return m;
  };
  const A = map(a);
  const B = map(b);
  const keys = [...new Set([...A.keys(), ...B.keys()])].sort();
  const rows = keys.filter((k) => A.get(k) !== B.get(k));
  const same = keys.length - rows.length;
  if (!rows.length) return <p className="muted">Same ({same})</p>;
  return (
    <>
      <table className="kv hi-hdr selectable">
        <tbody>
          {rows.map((k) => {
            const was = A.get(k);
            const now = B.get(k);
            return (
              <tr key={k}>
                <td title={k}>{k}</td>
                <td>
                  {was != null && <div className="hi-del">− {was}</div>}
                  {now != null && <div className="hi-add">+ {now}</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {same > 0 && <p className="muted hi-note">{same} more unchanged</p>}
    </>
  );
}

function Compare({ older, newer }: { older: HistoryEntry; newer: HistoryEntry }) {
  const [ops, setOps] = useState<DiffOp[] | null>(null);
  useEffect(() => {
    let live = true;
    setOps(null);
    void Promise.all([bodyLines(older.responseHeaders, older.responseData), bodyLines(newer.responseHeaders, newer.responseData)]).then(([a, b]) => live && setOps(diffLines(a, b)));
    return () => {
      live = false;
    };
  }, [older, newer]);
  return (
    <>
      <h4>Status</h4>
      <p className="nt-statusline">
        <span className={statusClass(older.status)}>{older.status}</span>
        {older.status === newer.status ? (
          <span className="muted">Same</span>
        ) : (
          <>
            <span className="muted">→</span>
            <strong className={statusClass(newer.status)}>{newer.status}</strong>
          </>
        )}
        {older.ms != null && newer.ms != null && (
          <span className="muted">
            {older.ms} ms → {newer.ms} ms
          </span>
        )}
      </p>
      <h4>Headers</h4>
      <HeaderDiff a={older.responseHeaders} b={newer.responseHeaders} />
      <h4>Body</h4>
      {ops ? <DiffBlock ops={ops} /> : <span className="spinner" />}
    </>
  );
}

/** The other saved responses from the endpoint of `e` (method, origin and path; the query may differ), newest first. */
export function sameEndpoint(e: HistoryEntry, all: HistoryEntry[]): HistoryEntry[] {
  const ep = endpoint(e.method, e.url);
  return all.filter((x) => x.id !== e.id && endpoint(x.method, x.url) === ep).sort((a, b) => b.at - a.at);
}

/** The Compare tab: `e` against another saved response from its endpoint, by default the one just before it. */
export function CompareWith({ e, all }: { e: HistoryEntry; all: HistoryEntry[] }) {
  // not memoized: `all` grows in place as responses arrive
  const others = sameEndpoint(e, all);
  const [withId, setWithId] = useState<string | null>(null);
  // until one is picked, follow the one just before `e`: the history can still be loading, or grow
  const other = others.find((x) => x.id === withId) ?? others.find((x) => x.at <= e.at) ?? others[0];
  const [older, newer] = other && other.at > e.at ? [e, other] : [other, e];

  if (others.length === 0)
    return <p className="muted">No other response from {endpoint(e.method, e.url)} yet. Make the request again in the app, and the two show here side by side.</p>;
  return (
    <>
      <label className="hi-with">
        <span className="muted">Compare with</span>
        <select className="field" value={other?.id ?? ""} onChange={(ev) => setWithId(ev.target.value)}>
          {others.map((x) => (
            <option key={x.id} value={x.id}>
              {when(x.at)}, {x.status}
              {x.isMock ? " (mock)" : ""}, {formatBytes(bodySize(x.responseData))}
              {x.url !== e.url ? `, ${urlPath(x.url)}` : ""}
            </option>
          ))}
        </select>
      </label>
      {older && newer && (
        <>
          <p className="muted hi-note">
            Older {when(older.at)}, newer {when(newer.at)}. Lines marked − are only in the older response, + only in the newer.
          </p>
          <Compare older={older} newer={newer} />
        </>
      )}
    </>
  );
}

function Detail({ e, all, onClose, onMock }: { e: HistoryEntry; all: HistoryEntry[]; onClose: () => void; onMock: (e: HistoryEntry) => void }) {
  const others = sameEndpoint(e, all);
  const [tab, setTab] = useState<"compare" | "res" | "req">(others.length ? "compare" : "res");

  return (
    <div className="detail">
      <div className="detail-head">
        <span className={`pill m-${e.method.toLowerCase()}`}>{e.method}</span>
        <span className="title selectable" title={e.url}>
          {e.url}
        </span>
        <button type="button" className="icon-btn" title="Mock this response" aria-label="Mock this response" onClick={() => onMock(e)}>
          <FlaskConical {...ico} />
        </button>
        <button type="button" className="icon-btn" title="Close" aria-label="Close" onClick={onClose}>
          <X {...ico} />
        </button>
      </div>
      <div className="subtabs">
        <button type="button" className="subtab" aria-pressed={tab === "compare"} onClick={() => setTab("compare")}>
          Compare
          <span className="n">{others.length}</span>
        </button>
        <button type="button" className="subtab" aria-pressed={tab === "res"} onClick={() => setTab("res")}>
          Response
          <span className={`n ${statusClass(e.status)}`}>{e.status}</span>
        </button>
        <button type="button" className="subtab" aria-pressed={tab === "req"} onClick={() => setTab("req")}>
          Request
        </button>
      </div>
      <div className="detail-body">
        {tab === "compare" && <CompareWith e={e} all={all} />}
        {tab === "res" && (
          <>
            <StatusLine status={e.status} reason={e.reason} isMock={e.isMock} ms={e.ms} />
            <h4>Headers</h4>
            <HeaderTable list={e.responseHeaders} />
            <h4>Body</h4>
            <BodyView headers={e.responseHeaders} data={e.responseData} />
          </>
        )}
        {tab === "req" && (
          <>
            <h4>Headers</h4>
            <HeaderTable list={e.requestHeaders} />
            <h4>Body</h4>
            <BodyView headers={e.requestHeaders} data={e.requestData} />
          </>
        )}
      </div>
    </div>
  );
}

/** The last `historyLimit` responses of this app, kept across restarts, newest first; pick one to compare it. */
export function HistoryView({ client, q, onMock }: { client: ClientInfo; q: string; onMock: (e: HistoryEntry) => void }) {
  const limit = useStore((s) => s.settings.historyLimit);
  const key = appKey(client);
  const v = useVersion(`hist:${key}`);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const { split, handle } = useSplit("hist", 0.5, true);
  const { header, cells, minWidth, sorted } = useColumns("hist", COLUMNS, { height: ROW + 4, headClass: "nt-row", minGrow: 300 });
  useEffect(() => {
    void loadHistory(key);
  }, [key]);
  const all = history(key);
  const rows = useMemo(() => {
    const list = (all ?? []).slice().reverse();
    const t = q.trim().toLowerCase();
    return sorted(!t ? list : list.filter((r) => r.url.toLowerCase().includes(t) || r.method.toLowerCase() === t || String(r.status).startsWith(t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, q, all, sorted]);
  const picked = pickedId ? all?.find((e) => e.id === pickedId) : undefined;

  if (!all)
    return (
      <div className="state">
        <div className="empty">
          <span className="spinner" />
        </div>
      </div>
    );
  if (all.length === 0)
    return (
      <div className="state">
        <div className="empty">
          <strong>No history yet</strong>
          <p>Every response the app gets is kept here, the last {limit}, even after quokka restarts. Pick one to compare it with an earlier response from the same endpoint.</p>
        </div>
      </div>
    );

  return (
    <div className="pane">
      <div className="hi-bar">
        <span className="muted">
          {rows.length === all.length ? all.length : `${rows.length} of ${all.length}`} of the last {limit} responses, kept on disk
        </span>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (!window.confirm(`Delete the saved response history of ${client.app}?`)) return;
            setPickedId(null);
            void clearHistory(key);
          }}
        >
          <Trash2 {...ico} />
          Delete history
        </button>
      </div>
      <div {...split(!!picked)}>
        <VirtualList
          count={rows.length}
          rowHeight={ROW}
          minWidth={minWidth}
          header={header}
          render={(i) => {
            const r = rows[i];
            return (
              <div key={r.id} className={`vrow nt-row${r.status >= 400 ? " nt-fail" : ""}`} style={{ height: ROW }} aria-selected={r.id === pickedId} onClick={() => setPickedId(r.id === pickedId ? null : r.id)}>
                {cells(r)}
              </div>
            );
          }}
        />
        {picked && (
          <>
            {handle}
            <Detail key={picked.id} e={picked} all={all} onClose={() => setPickedId(null)} onMock={onMock} />
          </>
        )}
      </div>
    </div>
  );
}
