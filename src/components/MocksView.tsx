import "./MocksView.css";
import { useEffect, useState } from "react";
import { appKey, errText } from "../lib/api";
import { useVersion } from "../lib/data";
import { loadMocks, mockSupport, mocks, newMockId, saveMocks } from "../lib/mocks";
import { useStore } from "../store";
import type { ClientInfo, Header, Mock } from "../types";
import { statusClass } from "./NetBits";
import { Braces, FlaskConical, Plus, Save, Trash2, ico } from "./Icon";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

const headersText = (l: Header[]) => l.map((h) => `${h.key}: ${h.value}`).join("\n");
function parseHeaders(t: string): Header[] {
  return t
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf(":");
      return i < 0 ? { key: l, value: "" } : { key: l.slice(0, i).trim(), value: l.slice(i + 1).trim() };
    });
}

function Editor({ m, isNew, onSave, onDelete }: { m: Mock; isNew: boolean; onSave: (m: Mock) => Promise<void>; onDelete: () => void }) {
  const [method, setMethod] = useState(m.method);
  const [url, setUrl] = useState(m.url);
  const [status, setStatus] = useState(String(m.status));
  const [headers, setHeaders] = useState(headersText(m.headers));
  const [body, setBody] = useState(m.body);
  const [busy, setBusy] = useState(false);
  const code = Number(status);
  const bad = !url.trim() ? "Set the URL to match" : !Number.isInteger(code) || code < 100 || code > 599 ? "The status is a number from 100 to 599" : null;
  let jsonErr: string | null = null;
  if (/^\s*[[{]/.test(body)) {
    try {
      JSON.parse(body);
    } catch (e) {
      jsonErr = errText(e);
    }
  }
  const dirty = isNew || method !== m.method || url !== m.url || status !== String(m.status) || headers !== headersText(m.headers) || body !== m.body;

  const save = async () => {
    setBusy(true);
    try {
      await onSave({ ...m, method, url: url.trim(), status: code, headers: parseHeaders(headers), body, enabled: isNew ? true : m.enabled, updatedAt: Date.now() });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="mk-edit"
      onSubmit={(e) => {
        e.preventDefault();
        if (!bad) void save();
      }}
    >
      <div className="mk-line">
        <select className="field mk-method" value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Method">
          {METHODS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <input className="field mk-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.example.com/users" spellCheck={false} aria-label="URL to match" />
        <input className={`field mk-status ${statusClass(code)}`} value={status} onChange={(e) => setStatus(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" aria-label="Status" />
      </div>
      <p className="mk-hint muted">Matches every {method} request whose URL contains this text. Query strings count, so leave them out to match any.</p>
      <label className="mk-field">
        <span>Headers</span>
        <textarea className="field mk-headers" value={headers} onChange={(e) => setHeaders(e.target.value)} spellCheck={false} rows={4} placeholder="Content-Type: application/json" />
      </label>
      <label className="mk-field mk-grow">
        <span className="mk-body-head">
          Body
          {jsonErr && <span className="mk-err">Not valid JSON: {jsonErr}</span>}
          <button
            type="button"
            className="btn mk-fmt"
            disabled={!!jsonErr || !/^\s*[[{]/.test(body)}
            onClick={() => {
              try {
                setBody(JSON.stringify(JSON.parse(body), null, 2));
              } catch {
                /* the button is off then */
              }
            }}
          >
            <Braces {...ico} />
            Format JSON
          </button>
        </span>
        <textarea
          className="field mk-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          spellCheck={false}
          onKeyDown={(e) => {
            if (e.key === "s" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              if (!bad) void save();
            }
          }}
        />
      </label>
      <footer className="mk-foot">
        {bad && <span className="mk-err">{bad}</span>}
        {!isNew && (
          <button type="button" className="btn" onClick={onDelete}>
            <Trash2 {...ico} />
            Delete
          </button>
        )}
        <button type="submit" className="btn btn--primary" disabled={!!bad || busy || !dirty} aria-busy={busy} title="Save  ⌘S">
          <Save {...ico} />
          {isNew ? "Save and turn on" : "Save"}
        </button>
      </footer>
    </form>
  );
}

/** Mocked responses for this app: edit a response, and the app gets it in place of the server’s. */
export function MocksView({ client, draft, onDraftUsed }: { client: ClientInfo; draft: Mock | null; onDraftUsed: () => void }) {
  const key = appKey(client);
  useVersion(`mocks:${key}`);
  const clients = useStore((s) => s.clients);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Mock | null>(null);
  useEffect(() => {
    void loadMocks(key);
  }, [key]);
  useEffect(() => {
    if (!draft) return;
    setFresh(draft);
    setPickedId(draft.id);
    onDraftUsed();
  }, [draft, onDraftUsed]);
  const list = mocks(key);
  const supported = mockSupport(client);

  const commit = async (next: Mock[], msg?: string) => {
    try {
      await saveMocks(key, next, clients);
      if (msg) useStore.getState().flash(msg);
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };

  if (!list)
    return (
      <div className="state">
        <div className="empty">
          <span className="spinner" />
        </div>
      </div>
    );

  const picked = fresh && fresh.id === pickedId ? fresh : list.find((m) => m.id === pickedId);
  const isNew = !!fresh && fresh.id === pickedId && !list.some((m) => m.id === fresh.id);
  const blank = (): Mock => ({ id: newMockId(), enabled: true, method: "GET", url: "", status: 200, headers: [{ key: "Content-Type", value: "application/json" }], body: "{\n  \n}", updatedAt: Date.now() });

  return (
    <div className="pane">
      {supported === false && (
        <div className="mk-warn" role="note">
          <strong>{client.app} doesn’t take mocks.</strong> Its network plugin was built without them. On Android, create the interceptor with{" "}
          <code>new FlipperOkhttpInterceptor(plugin, true)</code> and add it with <code>addInterceptor</code>, not <code>addNetworkInterceptor</code>. iOS’s network plugin has no
          mocks. Mocks saved here are kept and sent once the app supports them.
        </div>
      )}
      <div className="split mk-split">
        <nav className="mk-list" aria-label="Mocked responses">
          <div className="mk-list-head">
            <span className="muted">
              {list.filter((m) => m.enabled).length} of {list.length} on
            </span>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const m = blank();
                setFresh(m);
                setPickedId(m.id);
              }}
            >
              <Plus {...ico} />
              New
            </button>
          </div>
          {list.length === 0 && !fresh && (
            <p className="mk-empty muted">
              No mocks yet. Pick a request and press <FlaskConical {...ico} className="ico mk-inline-ico" /> Mock this response to start from its real response, or make a new one.
            </p>
          )}
          {isNew && fresh && (
            <div className="mk-item" aria-current="true">
              <span className="mk-item-main">
                <span className={`mk-m m-${fresh.method.toLowerCase()}`}>{fresh.method}</span>
                <span className="mk-u">{fresh.url || "New mock"}</span>
              </span>
              <span className="pill">unsaved</span>
            </div>
          )}
          {list.map((m) => (
            <div key={m.id} className="mk-item" aria-current={m.id === pickedId ? "true" : undefined}>
              <input
                type="checkbox"
                checked={m.enabled}
                aria-label={m.enabled ? "Turn off" : "Turn on"}
                title={m.enabled ? "On: the app gets this response" : "Off"}
                onChange={() => void commit(list.map((x) => (x.id === m.id ? { ...x, enabled: !x.enabled } : x)))}
              />
              <button type="button" className="mk-item-main" onClick={() => setPickedId(m.id)}>
                <span className={`mk-m m-${m.method.toLowerCase()}`}>{m.method}</span>
                <span className="mk-u" title={m.url}>
                  {m.url}
                </span>
                <span className={`mk-st ${statusClass(m.status)}`}>{m.status}</span>
              </button>
            </div>
          ))}
        </nav>
        <div className="pane">
          {picked ? (
            <Editor
              key={picked.id}
              m={picked}
              isNew={isNew}
              onSave={async (m) => {
                const next = list.some((x) => x.id === m.id) ? list.map((x) => (x.id === m.id ? m : x)) : [...list, m];
                await commit(next, supported === false ? "Saved. The app doesn’t take mocks yet" : m.enabled ? "Saved. The app gets this response now" : "Saved");
                setFresh(null);
              }}
              onDelete={() => {
                setPickedId(null);
                void commit(
                  list.filter((x) => x.id !== picked.id),
                  "Deleted",
                );
              }}
            />
          ) : (
            <div className="state">
              <div className="empty">
                <strong>Mocked responses</strong>
                <p>The app gets a mocked response in place of the server’s, so you see how it handles an error, an empty list or a field it never saw. A request the mock answered shows a Mock tag.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
