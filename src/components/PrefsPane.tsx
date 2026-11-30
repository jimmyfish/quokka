import "./PrefsPane.css";
import { useEffect, useState } from "react";
import { pluginCall, errText } from "../lib/api";
import { clientData, useVersion } from "../lib/data";
import { useStore } from "../store";
import type { ClientInfo } from "../types";
import { RefreshCw, Search, Trash2, ico } from "./Icon";

type Prefs = Record<string, unknown>;
const P = "Preferences";

function typeOf(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (Array.isArray(v)) return "set";
  if (typeof v === "number") return Number.isInteger(v) ? "int" : "float";
  return typeof v;
}

/** Turns typed text back into the preference's own type (Android keeps int, float, boolean, string, set). */
function parseAs(text: string, like: unknown): unknown {
  if (typeof like === "boolean") return text.trim() === "true";
  if (typeof like === "number") {
    const n = Number(text);
    if (Number.isNaN(n)) throw new Error("Not a number");
    return n;
  }
  if (Array.isArray(like)) {
    const v = JSON.parse(text);
    if (!Array.isArray(v)) throw new Error("A set is a JSON array of strings");
    return v;
  }
  return text;
}

function Cell({ value, onSave }: { value: unknown; onSave: (v: unknown) => Promise<void> }) {
  const shown = Array.isArray(value) ? JSON.stringify(value) : String(value);
  const [edit, setEdit] = useState<string | null>(null);
  if (typeof value === "boolean")
    return (
      <label className="prf-bool">
        <input type="checkbox" checked={value} onChange={(e) => void onSave(e.target.checked)} />
        {String(value)}
      </label>
    );
  if (edit === null)
    return (
      <button type="button" className="prf-val" title="Click to edit" onClick={() => setEdit(shown)}>
        {shown || <span className="muted">empty</span>}
      </button>
    );
  const commit = async () => {
    try {
      await onSave(parseAs(edit, value));
      setEdit(null);
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };
  return (
    <input
      className="field prf-edit"
      autoFocus
      value={edit}
      onChange={(e) => setEdit(e.target.value)}
      onBlur={() => setEdit(null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") void commit();
        if (e.key === "Escape") setEdit(null);
      }}
    />
  );
}

/** Shared Preferences (Android) / NSUserDefaults (iOS): read, edit, delete, and the changes as the app makes them. */
export function PrefsPane({ client }: { client: ClientInfo }) {
  useVersion(`prefs:${client.id}`);
  const [all, setAll] = useState<Record<string, Prefs> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<string>("");
  const [q, setQ] = useState("");
  const changes = clientData(client.id).prefs.changes;

  const load = async () => {
    setError(null);
    try {
      const r = await pluginCall<Record<string, Prefs>>(client.id, P, "getAllSharedPreferences", {});
      setAll(r);
      setFile((f) => (f && r[f] ? f : Object.keys(r).sort()[0] ?? ""));
    } catch (e) {
      setError(errText(e));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client.id, client.connectedAt]);

  // the app changed a value: keep the table current without a reload
  useEffect(() => {
    const c = changes[0];
    if (!c || !all) return;
    setAll((a) => {
      if (!a) return a;
      const next = { ...a, [c.preferences]: { ...(a[c.preferences] ?? {}) } };
      if (c.deleted) delete next[c.preferences][c.name];
      else next[c.preferences][c.name] = c.value;
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changes.length, changes[0]]);

  const save = async (name: string, value: unknown) => {
    const r = await pluginCall<Prefs>(client.id, P, "setSharedPreference", { sharedPreferencesName: file, preferenceName: name, preferenceValue: value });
    setAll((a) => (a ? { ...a, [file]: r } : a));
  };
  const remove = async (name: string) => {
    try {
      const r = await pluginCall<Prefs>(client.id, P, "deleteSharedPreference", { sharedPreferencesName: file, preferenceName: name });
      setAll((a) => (a ? { ...a, [file]: r } : a));
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };

  if (error)
    return (
      <div className="state">
        <div className="error-box">
          <strong>Could not read the preferences</strong>
          <span className="msg">{error}</span>
          <button type="button" className="btn" onClick={() => void load()}>
            Try again
          </button>
        </div>
      </div>
    );
  if (!all)
    return (
      <div className="state">
        <div className="empty">
          <span className="spinner" />
        </div>
      </div>
    );

  const prefs = all[file] ?? {};
  const t = q.trim().toLowerCase();
  const keys = Object.keys(prefs)
    .filter((k) => !t || k.toLowerCase().includes(t) || String(prefs[k]).toLowerCase().includes(t))
    .sort();
  const fileChanges = changes.filter((c) => c.preferences === file).slice(0, 100);

  return (
    <div className="pane">
      <div className="pane-bar">
        <select className="field prf-file" value={file} onChange={(e) => setFile(e.target.value)} aria-label="Preferences file">
          {Object.keys(all)
            .sort()
            .map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
        </select>
        <label className="search">
          <Search {...ico} />
          <input className="field" placeholder="Filter keys and values" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} />
        </label>
        <button type="button" className="icon-btn" title="Reload" aria-label="Reload" onClick={() => void load()}>
          <RefreshCw {...ico} />
        </button>
        <span className="count">{Object.keys(prefs).length} keys</span>
      </div>
      <div className="prf-body">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Key</th>
                <th>Value</th>
                <th>Type</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k}>
                  <td className="prf-key" title={k}>
                    {k}
                  </td>
                  <td className="prf-cell">
                    <Cell value={prefs[k]} onSave={(v) => save(k, v)} />
                  </td>
                  <td className="muted">{typeOf(prefs[k])}</td>
                  <td className="prf-act">
                    <button type="button" className="icon-btn" title={`Delete ${k}`} aria-label={`Delete ${k}`} onClick={() => void remove(k)}>
                      <Trash2 {...ico} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {keys.length === 0 && <div className="empty">No keys</div>}
        </div>
        {fileChanges.length > 0 && (
          <div className="prf-changes">
            <h4>Changes made by the app</h4>
            <table className="tbl">
              <tbody>
                {fileChanges.map((c, i) => (
                  <tr key={i}>
                    <td className="muted">{new Date(c.at).toLocaleTimeString()}</td>
                    <td>{c.name}</td>
                    <td className={c.deleted ? "prf-del" : ""}>{c.deleted ? "deleted" : JSON.stringify(c.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
