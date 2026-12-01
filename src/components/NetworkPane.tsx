import "./NetworkPane.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { appKey } from "../lib/api";
import { clearNetwork, clientData, useVersion, type NetRequest } from "../lib/data";
import { history, loadHistory } from "../lib/history";
import { mockHeaders, newMockId } from "../lib/mocks";
import { bodySize, decodeBody, formatBytes, toCurl } from "../lib/net";
import { useStore } from "../store";
import type { ClientInfo, Header, Mock } from "../types";
import { VirtualList } from "./VirtualList";
import { JsonView } from "./JsonView";
import { BodyView, HeaderTable, StatusLine, statusClass, urlPath } from "./NetBits";
import { CompareWith, HistoryView, sameEndpoint } from "./HistoryView";
import { MocksView } from "./MocksView";
import { Eraser, FlaskConical, PanelBottom, PanelRight, Search, Terminal, X, ico } from "./Icon";
import { useSplit } from "./useSplit";
import { useColumns, type Column } from "./useColumns";

const ROW = 26;

/** The request table's columns: moved, resized and hidden by the user, kept under `cols:net` (useColumns). */
const COLUMNS: Column<NetRequest>[] = [
  { id: "time", label: "Time", name: "Started", width: 84, className: "nt-time", sort: (r) => r.requestTime, cell: (r) => new Date(r.requestTime).toLocaleTimeString() },
  { id: "method", label: "Method", width: 64, className: "nt-m", cellClass: (r) => `m-${r.method.toLowerCase()}`, sort: (r) => r.method, cell: (r) => r.method },
  { id: "status", label: "Status", width: 52, className: "nt-st", cellClass: (r) => statusClass(r.status), sort: (r) => r.status, cell: (r) => r.status ?? "…" },
  { id: "domain", label: "Domain", width: 200, className: "nt-domain", title: (r) => r.domain, sort: (r) => r.domain, cell: (r) => r.domain },
  {
    id: "path",
    label: "Path",
    width: 240,
    grow: true,
    required: true,
    className: "nt-path",
    title: (r) => r.url,
    sort: (r) => urlPath(r.url),
    cell: (r) => (
      <>
        {r.isMock && <span className="pill nt-mock nt-tag">Mock</span>}
        {urlPath(r.url)}
      </>
    ),
  },
  { id: "size", label: "Size", width: 72, className: "nt-size", sort: (r) => (r.status != null ? bodySize(r.responseData) : undefined), cell: (r) => (r.status != null ? formatBytes(bodySize(r.responseData)) : "") },
  { id: "dur", label: "Time", name: "Duration", width: 72, className: "nt-dur", sort: (r) => (r.responseTime ? r.responseTime - r.requestTime : undefined), cell: (r) => (r.responseTime ? `${r.responseTime - r.requestTime} ms` : "") },
];

type View = "live" | "history" | "mocks";

/** A mock that starts as this response: same status, headers and body, for every query of its URL. */
async function draftFrom(r: { method: string; url: string; status?: number; responseHeaders?: Header[]; responseData?: string | null }): Promise<Mock> {
  const b = await decodeBody(r.responseHeaders, r.responseData);
  if (b.kind === "image") URL.revokeObjectURL(b.url);
  const body = b.kind === "json" ? JSON.stringify(b.value, null, 2) : b.kind === "text" ? b.text : "";
  if (b.kind === "image" || b.kind === "binary") useStore.getState().flash("The body is binary: the mock starts with an empty body");
  let url = r.url;
  try {
    const u = new URL(r.url);
    url = u.origin + u.pathname;
  } catch {
    url = r.url.split("?")[0];
  }
  return { id: newMockId(), enabled: true, method: r.method, url, status: r.status ?? 200, headers: mockHeaders(r.responseHeaders), body, updatedAt: Date.now() };
}

function Detail({ r, client, onClose, onMock }: { r: NetRequest; client: ClientInfo; onClose: () => void; onMock: () => void }) {
  const [tab, setTab] = useState<"req" | "res" | "compare" | "timing">("res");
  const insights = r.insights;
  const historyLimit = useStore((s) => s.settings.historyLimit);
  // every response is saved to the history under the request's id (store.ts onResponse): compare from there
  const key = appKey(client);
  useVersion(`hist:${key}`);
  useEffect(() => {
    void loadHistory(key);
  }, [key]);
  const saved = history(key);
  const e = saved?.find((x) => x.id === r.id);
  return (
    <div className="detail">
      <div className="detail-head">
        <span className={`pill nt-method m-${r.method.toLowerCase()}`}>{r.method}</span>
        <span className="title selectable" title={r.url}>
          {r.url}
        </span>
        <button
          type="button"
          className="icon-btn"
          title="Copy as cURL"
          aria-label="Copy as cURL"
          onClick={() => void toCurl(r).then((c) => navigator.clipboard.writeText(c)).then(() => useStore.getState().flash("Copied as cURL"))}
        >
          <Terminal {...ico} />
        </button>
        {r.status != null && (
          <button type="button" className="icon-btn" title="Mock this response" aria-label="Mock this response" onClick={onMock}>
            <FlaskConical {...ico} />
          </button>
        )}
        <button type="button" className="icon-btn" title="Close" aria-label="Close" onClick={onClose}>
          <X {...ico} />
        </button>
      </div>
      <div className="subtabs">
        <button type="button" className="subtab" aria-pressed={tab === "req"} onClick={() => setTab("req")}>
          Request
        </button>
        <button type="button" className="subtab" aria-pressed={tab === "res"} onClick={() => setTab("res")}>
          Response
          {r.status != null && <span className={`n ${statusClass(r.status)}`}>{r.status}</span>}
        </button>
        {r.status != null && (
          <button type="button" className="subtab" aria-pressed={tab === "compare"} onClick={() => setTab("compare")}>
            Compare
            {e && saved && <span className="n">{sameEndpoint(e, saved).length}</span>}
          </button>
        )}
        {insights && (
          <button type="button" className="subtab" aria-pressed={tab === "timing"} onClick={() => setTab("timing")}>
            Insights
          </button>
        )}
      </div>
      <div className="detail-body">
        {tab === "req" && (
          <>
            <h4>Headers</h4>
            <HeaderTable list={r.requestHeaders} />
            <h4>Body</h4>
            <BodyView headers={r.requestHeaders} data={r.requestData} />
          </>
        )}
        {tab === "res" &&
          (r.status == null ? (
            <p className="muted">Waiting for the response</p>
          ) : (
            <>
              <StatusLine status={r.status} reason={r.reason} isMock={r.isMock} ms={r.responseTime ? r.responseTime - r.requestTime : undefined} />
              <h4>Headers</h4>
              <HeaderTable list={r.responseHeaders} />
              <h4>Body</h4>
              <BodyView headers={r.responseHeaders} data={r.responseData} />
            </>
          ))}
        {tab === "compare" &&
          (e && saved ? (
            <CompareWith key={e.id} e={e} all={saved} />
          ) : saved ? (
            <p className="muted">This response is no longer in the saved history: only the last {historyLimit} are kept.</p>
          ) : (
            <span className="spinner" />
          ))}
        {tab === "timing" && insights && <JsonView value={insights} />}
      </div>
    </div>
  );
}

/** The Network plugin (plugins/public/network): requests and responses the app's HTTP client reported, the
 *  saved history of responses, and mocked responses. */
export function NetworkPane({ client }: { client: ClientInfo }) {
  const v = useVersion(`net:${client.id}`);
  const [view, setView] = useState<View>("live");
  const [q, setQ] = useState("");
  const [follow, setFollow] = useState(true);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Mock | null>(null);
  const { split, handle } = useSplit("net", 0.55, true);
  const bottom = useStore((s) => !!s.settings.detailBottom);
  const { header, cells, minWidth, sort, sorted } = useColumns("net", COLUMNS, { height: ROW + 4, headClass: "nt-row" });
  const all = clientData(client.id).net.list;
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return sorted(!t ? all.slice() : all.filter((r) => r.url.toLowerCase().includes(t) || r.method.toLowerCase() === t || String(r.status ?? "").startsWith(t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, q, all, sorted]);
  const picked = pickedId ? clientData(client.id).net.byId.get(pickedId) : undefined;
  const mock = (r: Parameters<typeof draftFrom>[0]) =>
    void draftFrom(r).then((m) => {
      setDraft(m);
      setView("mocks");
    });
  const onDraftUsed = useCallback(() => setDraft(null), []);

  return (
    <div className="pane">
      <div className="pane-bar">
        <div className="seg" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "live"} onClick={() => setView("live")}>
            Requests
          </button>
          <button type="button" aria-pressed={view === "history"} onClick={() => setView("history")}>
            History
          </button>
          <button type="button" aria-pressed={view === "mocks"} onClick={() => setView("mocks")}>
            Mocks
          </button>
        </div>
        {view !== "mocks" && (
          <label className="search">
            <Search {...ico} />
            <input className="field" placeholder="Filter by URL, method or status" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} />
          </label>
        )}
        {view === "live" && (
          <>
            <button
              type="button"
              className="icon-btn"
              title="Clear"
              aria-label="Clear"
              onClick={() => {
                clearNetwork(client.id);
                setPickedId(null);
              }}
            >
              <Eraser {...ico} />
            </button>
            <span className="count">
              {rows.length === all.length ? all.length : `${rows.length} of ${all.length}`} request{all.length === 1 ? "" : "s"}
            </span>
          </>
        )}
        {view !== "mocks" && (
          <div className="seg net-flip" role="group" aria-label="Detail position  ⇧⌘L">
            <button type="button" title="Detail at bottom  ⇧⌘L" aria-label="Detail at bottom" aria-pressed={bottom} onClick={() => void useStore.getState().setSettings({ detailBottom: true })}>
              <PanelBottom {...ico} />
            </button>
            <button type="button" title="Detail at right  ⇧⌘L" aria-label="Detail at right" aria-pressed={!bottom} onClick={() => void useStore.getState().setSettings({ detailBottom: false })}>
              <PanelRight {...ico} />
            </button>
          </div>
        )}
      </div>
      {view === "history" ? (
        <HistoryView client={client} q={q} onMock={mock} />
      ) : view === "mocks" ? (
        <MocksView client={client} draft={draft} onDraftUsed={onDraftUsed} />
      ) : all.length === 0 ? (
        <div className="state">
          <div className="empty">
            <strong>No requests yet</strong>
            <p>Requests show up when the app's HTTP client reports them: on Android, add FlipperOkhttpInterceptor to the OkHttp client; on iOS, add FlipperKitNetworkPlugin with SKIOSNetworkAdapter.</p>
          </div>
        </div>
      ) : (
        <div {...split(!!picked)}>
          <VirtualList
            count={rows.length}
            rowHeight={ROW}
            minWidth={minWidth}
            follow={follow && !picked && !sort}
            onFollowChange={(b) => b !== follow && setFollow(b)}
            header={header}
            render={(i) => {
              const r = rows[i];
              return (
                <div key={r.n} className={`vrow nt-row${r.status && r.status >= 400 ? " nt-fail" : ""}`} style={{ height: ROW }} aria-selected={r.id === pickedId} onClick={() => setPickedId(r.id === pickedId ? null : r.id)}>
                  {cells(r)}
                </div>
              );
            }}
          />
          {picked && (
            <>
              {handle}
              <Detail key={picked.id} r={picked} client={client} onClose={() => setPickedId(null)} onMock={() => mock(picked)} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
