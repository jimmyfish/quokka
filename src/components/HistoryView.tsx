import "./HistoryView.css";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { appKey } from "../lib/api";
import { useVersion } from "../lib/data";
import { diffLines, hunks, stableJson, type DiffOp } from "../lib/diff";
import { clearHistory, endpoint, history, loadHistory } from "../lib/history";
import { bodySize, decodeBody, formatBytes } from "../lib/net";
import { useStore } from "../store";
import type { ClientInfo, Header, HistoryEntry } from "../types";
import { BodyView, HeaderTable, StatusLine, statusClass, urlPath } from "./NetBits";
import { VirtualList } from "./VirtualList";
import { Check, ChevronDown, FlaskConical, Trash2, X, ico } from "./Icon";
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
      {ops ? (
        <DiffBlock ops={ops} />
      ) : (
        <p className="hi-wait" role="status">
          <span className="spinner" aria-hidden="true" />
          Comparing the bodies…
        </p>
      )}
    </>
  );
}

/** The other saved responses from the endpoint of `e` (method, origin and path; the query may differ), newest first.
 *  Only those with the same status code unless `anyStatus`: a 400 diffed against a 200 is all noise. */
export function sameEndpoint(e: HistoryEntry, all: HistoryEntry[], anyStatus = false): HistoryEntry[] {
  const ep = endpoint(e.method, e.url);
  return all.filter((x) => x.id !== e.id && (anyStatus || x.status === e.status) && endpoint(x.method, x.url) === ep).sort((a, b) => b.at - a.at);
}

function StatusChip({ status }: { status: number }) {
  return <span className={`hi-st ${statusClass(status)}`}>{status}</span>;
}

/** One saved response as the picker shows it: status, time, size. */
function PickSummary({ x }: { x: HistoryEntry }) {
  return (
    <>
      <StatusChip status={x.status} />
      <span className="hi-when-c">{when(x.at)}</span>
      <span className="hi-size">{formatBytes(bodySize(x.responseData))}</span>
    </>
  );
}

/** A listbox of saved responses, each row led by its status tinted by class (a native <select> can't colour an option). */
function ResponsePicker({ list, value, url, empty, labelId, onPick }: { list: HistoryEntry[]; value?: HistoryEntry; url: string; empty: string; labelId: string; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const base = useId();
  const optId = (i: number) => `${base}-o${i}`;

  useEffect(() => {
    if (!open) return;
    const down = (ev: MouseEvent) => {
      if (!ref.current?.contains(ev.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", down);
    listRef.current?.focus();
    return () => window.removeEventListener("mousedown", down);
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const show = () => {
    setActive(Math.max(0, list.findIndex((x) => x.id === value?.id)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const pick = (i: number) => {
    const x = list[i];
    if (x) onPick(x.id);
    close();
  };
  const onTriggerKey = (ev: KeyboardEvent) => {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      show();
    }
  };
  const onListKey = (ev: KeyboardEvent) => {
    const last = list.length - 1;
    const move: Record<string, number> = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last };
    if (ev.key in move) {
      ev.preventDefault();
      setActive(move[ev.key]);
    } else if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      pick(active);
    } else if (ev.key === "Escape" || ev.key === "Tab") {
      ev.preventDefault();
      ev.stopPropagation();
      close();
    }
  };

  return (
    <div className="menu-anchor" ref={ref}>
      <button
        ref={trigger}
        type="button"
        className="field hi-pick"
        id={`${base}-t`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${base}-t`}
        disabled={!value}
        onClick={() => (open ? close() : show())}
        onKeyDown={onTriggerKey}
      >
        <span className="hi-sum">
          {value ? (
            <>
              <PickSummary x={value} />
              {value.isMock && <span className="pill nt-mock nt-tag">Mock</span>}
              {value.url !== url && <span className="hi-path">{urlPath(value.url)}</span>}
            </>
          ) : (
            empty
          )}
        </span>
        <ChevronDown {...ico} />
      </button>
      {open && (
        <div ref={listRef} className="menu hi-list" role="listbox" tabIndex={-1} aria-labelledby={labelId} aria-activedescendant={optId(active)} onKeyDown={onListKey}>
          {list.map((x, i) => (
            <button
              key={x.id}
              id={optId(i)}
              type="button"
              tabIndex={-1}
              className="hi-opt"
              role="option"
              aria-selected={x.id === value?.id}
              data-active={i === active || undefined}
              onMouseMove={() => i !== active && setActive(i)}
              onClick={() => pick(i)}
            >
              <PickSummary x={x} />
              <span className="hi-path">
                {x.isMock && <span className="pill nt-mock nt-tag">Mock</span>}
                {x.url !== url ? urlPath(x.url) : ""}
              </span>
              {x.id === value?.id ? <Check {...ico} /> : <span />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The Compare tab: `e` against another saved response from its endpoint, by default the one just before it.
 *  Only responses with the same status code are offered until "All statuses" is checked. Callers key it by `e.id`. */
export function CompareWith({ e, all }: { e: HistoryEntry; all: HistoryEntry[] }) {
  const [anyStatus, setAnyStatus] = useState(false);
  const [withId, setWithId] = useState<string | null>(null);
  const labelId = useId();
  // not memoized: `all` grows in place as responses arrive
  const every = sameEndpoint(e, all, true);
  const others = anyStatus ? every : every.filter((x) => x.status === e.status);
  // until one is picked, follow the one just before `e`: the history can still be loading, or grow
  const other = others.find((x) => x.id === withId) ?? others.find((x) => x.at <= e.at) ?? others[0];
  const [older, newer] = other && other.at > e.at ? [e, other] : [other, e];
  // the toggle only shows when it would add something
  const otherStatuses = every.filter((x) => x.status !== e.status).length;

  if (every.length === 0)
    return <p className="muted">No other response from {endpoint(e.method, e.url)} yet. Make the request again in the app, and the two show here side by side.</p>;
  return (
    <>
      <div className="hi-with">
        <span className="muted" id={labelId}>
          Compare with
        </span>
        <ResponsePicker list={others} value={other} url={e.url} empty={`No other ${e.status} response`} labelId={labelId} onPick={setWithId} />
        {otherStatuses > 0 && (
          <label className="hi-all" title="Also list responses with another status code">
            <input type="checkbox" checked={anyStatus} onChange={(ev) => setAnyStatus(ev.target.checked)} />
            All statuses
          </label>
        )}
      </div>
      {others.length === 0 ? (
        <p className="muted">
          No other {e.status} response from {endpoint(e.method, e.url)} yet. {otherStatuses} saved response{otherStatuses === 1 ? " has" : "s have"} another status: check All statuses to compare with
          {otherStatuses === 1 ? " it" : " them"}.
        </p>
      ) : (
        older &&
        newer && (
          <>
            <p className="muted hi-note">
              Older {when(older.at)}, newer {when(newer.at)}. Lines marked − are only in the older response, + only in the newer.
            </p>
            <Compare older={older} newer={newer} />
          </>
        )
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
        {tab === "compare" && <CompareWith key={e.id} e={e} all={all} />}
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
