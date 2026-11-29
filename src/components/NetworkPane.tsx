import "./NetworkPane.css";
import { useEffect, useMemo, useState } from "react";
import { clearNetwork, clientData, useVersion, type NetRequest } from "../lib/data";
import { bodySize, decodeBody, formatBytes, hexDump, toCurl, type Body } from "../lib/net";
import { useStore } from "../store";
import type { ClientInfo } from "../types";
import { VirtualList } from "./VirtualList";
import { JsonView } from "./JsonView";
import { Copy, Eraser, Search, Terminal, X, ico } from "./Icon";
import { useSplit } from "./useSplit";

const ROW = 26;

function statusClass(s?: number) {
  if (!s) return "st-pending";
  return `st-${Math.floor(s / 100)}`;
}

function path(url: string) {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}

function BodyView({ headers, data }: { headers?: NetRequest["requestHeaders"]; data?: string | null }) {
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

function Headers({ list }: { list?: { key: string; value: string }[] }) {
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

function Detail({ r, onClose }: { r: NetRequest; onClose: () => void }) {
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
            <Headers list={r.requestHeaders} />
            <h4>Body</h4>
            <BodyView headers={r.requestHeaders} data={r.requestData} />
          </>
        )}
        {tab === "res" &&
          (r.status == null ? (
            <p className="muted">Waiting for the response</p>
          ) : (
            <>
              <p className="nt-statusline">
                <strong className={statusClass(r.status)}>
                  {r.status} {r.reason}
                </strong>
                {r.isMock && <span className="pill">Mock</span>}
                {r.responseTime && <span className="muted">{r.responseTime - r.requestTime} ms</span>}
              </p>
              <h4>Headers</h4>
              <Headers list={r.responseHeaders} />
              <h4>Body</h4>
              <BodyView headers={r.responseHeaders} data={r.responseData} />
            </>
          ))}
        {tab === "timing" && insights && <JsonView value={insights} />}
      </div>
    </div>
  );
}

/** The Network plugin (plugins/public/network): requests and responses the app's HTTP client reported. */
export function NetworkPane({ client }: { client: ClientInfo }) {
  const v = useVersion(`net:${client.id}`);
  const [q, setQ] = useState("");
  const [follow, setFollow] = useState(true);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const { cols, handle } = useSplit("net", 0.55);
  const all = clientData(client.id).net.list;
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return all.slice();
    return all.filter((r) => r.url.toLowerCase().includes(t) || r.method.toLowerCase() === t || String(r.status ?? "").startsWith(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, q, all]);
  const picked = pickedId ? clientData(client.id).net.byId.get(pickedId) : undefined;

  return (
    <div className="pane">
      <div className="pane-bar">
        <label className="search">
          <Search {...ico} />
          <input className="field" placeholder="Filter by URL, method or status" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} />
        </label>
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
      </div>
      {all.length === 0 ? (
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
                    {path(r.url)}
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
              <Detail key={picked.id} r={picked} onClose={() => setPickedId(null)} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
