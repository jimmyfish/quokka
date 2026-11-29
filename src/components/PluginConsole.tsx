import "./PluginConsole.css";
import { useState } from "react";
import { api, errText, pluginCall } from "../lib/api";
import { clearRaw, clientData, useVersion, type RawMsg } from "../lib/data";
import { pluginMeta } from "../lib/plugins";
import { formatBytes } from "../lib/net";
import type { ClientInfo } from "../types";
import { VirtualList } from "./VirtualList";
import { JsonView } from "./JsonView";
import { Eraser, Search, Send, ico } from "./Icon";
import { useSplit } from "./useSplit";

const ROW = 26;

/**
 * Any plugin quokka has no pane for: everything it sends, and a line to call its methods. Enough to use
 * Navigation, LeakCanary or a team's own plugin without writing a desktop side for it.
 */
export function PluginConsole({ client, plugin }: { client: ClientInfo; plugin: string }) {
  const v = useVersion(`raw:${client.id}:${plugin}`);
  void v;
  const d = clientData(client.id);
  const list = d.raw.get(plugin) ?? [];
  const total = d.rawCount.get(plugin) ?? 0;
  const [q, setQ] = useState("");
  const [follow, setFollow] = useState(true);
  const [picked, setPicked] = useState<RawMsg | null>(null);
  const [method, setMethod] = useState("");
  const [params, setParams] = useState("{}");
  const [result, setResult] = useState<{ ok: boolean; value: unknown; ms: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const { cols, handle } = useSplit("console", 0.5);

  const t = q.trim().toLowerCase();
  const rows = t ? list.filter((m) => m.method.toLowerCase().includes(t) || JSON.stringify(m.params).toLowerCase().includes(t)) : list;

  const call = async () => {
    let p: unknown;
    try {
      p = params.trim() ? JSON.parse(params) : {};
    } catch (e) {
      setResult({ ok: false, value: `Params are not JSON: ${errText(e)}`, ms: 0 });
      return;
    }
    setBusy(true);
    const t0 = Date.now();
    try {
      const supported = await api.call<{ isSupported?: boolean }>(client.id, "isMethodSupported", { api: plugin, method }, 5000).catch(() => null);
      if (supported && supported.isSupported === false) {
        setResult({ ok: false, value: `${plugin} has no method "${method}"`, ms: Date.now() - t0 });
        return;
      }
      const value = await pluginCall(client.id, plugin, method, p);
      setResult({ ok: true, value, ms: Date.now() - t0 });
    } catch (e) {
      setResult({ ok: false, value: errText(e), ms: Date.now() - t0 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pane">
      <form
        className="pane-bar pc-call"
        onSubmit={(e) => {
          e.preventDefault();
          if (method.trim()) void call();
        }}
      >
        <span className="pc-api">{plugin}.</span>
        <input className="field pc-method" placeholder="method" value={method} onChange={(e) => setMethod(e.target.value)} spellCheck={false} aria-label="Method" />
        <input className="field pc-params" placeholder="{ params as JSON }" value={params} onChange={(e) => setParams(e.target.value)} spellCheck={false} aria-label="Params" />
        <button type="submit" className="btn btn--primary" disabled={!method.trim() || busy} aria-busy={busy}>
          <Send {...ico} />
          Call
        </button>
      </form>
      {result && (
        <div className={`pc-result${result.ok ? "" : " pc-result--err"}`}>
          <div className="pc-result-head">
            <strong>{result.ok ? "Answer" : "Error"}</strong>
            <span className="muted">{result.ms} ms</span>
            <button type="button" className="link" onClick={() => setResult(null)}>
              Hide
            </button>
          </div>
          {result.ok ? <JsonView value={result.value} /> : <pre className="code">{String(result.value)}</pre>}
        </div>
      )}
      <div className="pane-bar">
        <label className="search">
          <Search {...ico} />
          <input className="field" placeholder="Filter messages" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} />
        </label>
        <button
          type="button"
          className="icon-btn"
          title="Clear"
          aria-label="Clear"
          onClick={() => {
            clearRaw(client.id, plugin);
            setPicked(null);
          }}
        >
          <Eraser {...ico} />
        </button>
        <span className="count">
          {total} message{total === 1 ? "" : "s"}
          {list.length < total ? ` (last ${list.length} kept)` : ""}
        </span>
      </div>
      {list.length === 0 ? (
        <div className="state">
          <div className="empty">
            <strong>No messages from {pluginMeta(plugin).title} yet</strong>
            <p>Everything the plugin sends shows up here. Call one of its methods above to ask it for something.</p>
          </div>
        </div>
      ) : (
        <div className="split" style={{ gridTemplateColumns: picked ? cols : "minmax(0, 1fr)" }}>
          <VirtualList
            count={rows.length}
            rowHeight={ROW}
            follow={follow && !picked}
            onFollowChange={(b) => b !== follow && setFollow(b)}
            render={(i) => {
              const m = rows[i];
              return (
                <div key={m.n} className="vrow pc-row" style={{ height: ROW }} aria-selected={picked === m} onClick={() => setPicked(picked === m ? null : m)}>
                  <span className="pc-time">{new Date(m.at).toLocaleTimeString()}</span>
                  <span className="pc-m">{m.method}</span>
                  <span className="grow muted">{JSON.stringify(m.params)?.slice(0, 300)}</span>
                  <span className="pc-size">{formatBytes(m.bytes)}</span>
                </div>
              );
            }}
          />
          {picked && (
            <>
              {handle}
              <div className="detail">
                <div className="detail-head">
                  <span className="title">{picked.method}</span>
                  <span className="muted">{new Date(picked.at).toLocaleTimeString()}</span>
                </div>
                <div className="detail-body">
                  <JsonView value={picked.params} open={3} />
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
