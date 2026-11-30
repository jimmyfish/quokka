import "./NetworkPane.css";
import { useCallback, useMemo, useState } from "react";
import { clearNetwork, clientData, useVersion, type NetRequest } from "../lib/data";
import { mockHeaders, newMockId } from "../lib/mocks";
import { bodySize, decodeBody, formatBytes, toCurl } from "../lib/net";
import { useStore } from "../store";
import type { ClientInfo, Header, Mock } from "../types";
import { VirtualList } from "./VirtualList";
import { JsonView } from "./JsonView";
import { BodyView, HeaderTable, StatusLine, statusClass, urlPath } from "./NetBits";
import { HistoryView } from "./HistoryView";
import { MocksView } from "./MocksView";
import { Eraser, FlaskConical, Search, Terminal, X, ico } from "./Icon";
import { useSplit } from "./useSplit";

const ROW = 26;
/** every column at its width, the path at 240px: narrower than this and the list scrolls sideways */
const LIST_MIN = 900;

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

function Detail({ r, onClose, onMock }: { r: NetRequest; onClose: () => void; onMock: () => void }) {
  const [tab, setTab] = useState<"req" | "res" | "timing">("res");
  const insights = r.insights;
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
  const { cols, handle } = useSplit("net", 0.55);
  const all = clientData(client.id).net.list;
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return all.slice();
    return all.filter((r) => r.url.toLowerCase().includes(t) || r.method.toLowerCase() === t || String(r.status ?? "").startsWith(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, q, all]);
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
        <div className="split" style={{ gridTemplateColumns: picked ? cols : "minmax(0, 1fr)" }}>
          <VirtualList
            count={rows.length}
            rowHeight={ROW}
            minWidth={LIST_MIN}
            follow={follow && !picked}
            onFollowChange={(b) => b !== follow && setFollow(b)}
            header={
              <div className="vhead nt-row" style={{ height: ROW + 4 }}>
                <span className="nt-time">Time</span>
                <span className="nt-m">Method</span>
                <span className="nt-st">Status</span>
                <span className="nt-domain">Domain</span>
                <span className="grow">Path</span>
                <span className="nt-size">Size</span>
                <span className="nt-dur">Time</span>
              </div>
            }
            render={(i) => {
              const r = rows[i];
              return (
                <div key={r.n} className={`vrow nt-row${r.status && r.status >= 400 ? " nt-fail" : ""}`} style={{ height: ROW }} aria-selected={r.id === pickedId} onClick={() => setPickedId(r.id === pickedId ? null : r.id)}>
                  <span className="nt-time">{new Date(r.requestTime).toLocaleTimeString()}</span>
                  <span className={`nt-m m-${r.method.toLowerCase()}`}>{r.method}</span>
                  <span className={`nt-st ${statusClass(r.status)}`}>{r.status ?? "…"}</span>
                  <span className="nt-domain" title={r.domain}>
                    {r.domain}
                  </span>
                  <span className="grow" title={r.url}>
                    {r.isMock && <span className="pill nt-mock nt-tag">Mock</span>}
                    {urlPath(r.url)}
                  </span>
                  <span className="nt-size">{r.status != null ? formatBytes(bodySize(r.responseData)) : ""}</span>
                  <span className="nt-dur">{r.responseTime ? `${r.responseTime - r.requestTime} ms` : ""}</span>
                </div>
              );
            }}
          />
          {picked && (
            <>
              {handle}
              <Detail key={picked.id} r={picked} onClose={() => setPickedId(null)} onMock={() => mock(picked)} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
