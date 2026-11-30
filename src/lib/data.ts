// What arrives from devices and apps, kept outside React: log lines, crashes, plugin messages. Buffers are
// mutable (thousands of log lines a second would make an immutable copy per batch too slow); each has a
// version number in a small zustand store, and a component re-renders when the version it reads moves.
//
// Plugin messages that quokka understands are folded into plugin state here, as soon as they arrive, so a
// pane opened later still sees everything since the app connected (Flipper's plugin state works the same way).

import { listen } from "@tauri-apps/api/event";
import { create } from "zustand";
import type { ClientMessage, Crash, Header, LogEntry } from "../types";

export const LOG_LIMIT = 50_000;
export const RAW_LIMIT = 2_000;
export const NET_LIMIT = 5_000;

const useVersions = create<{ v: Record<string, number> }>(() => ({ v: {} }));

let dirty = new Set<string>();
let scheduled = false;
/** Marks a buffer changed; the versions move together once per frame. */
export function touch(key: string) {
  dirty.add(key);
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    const keys = dirty;
    dirty = new Set();
    useVersions.setState((s) => {
      const v = { ...s.v };
      for (const k of keys) v[k] = (v[k] ?? 0) + 1;
      return { v };
    });
  });
}

/** Re-render when this buffer changes; returns its version. */
export function useVersion(key: string): number {
  return useVersions((s) => s.v[key] ?? 0);
}

// ---------------- device logs and crashes ----------------

export const logs = new Map<string, LogEntry[]>();
export const crashes = new Map<string, Crash[]>();

export function deviceLogs(serial: string): LogEntry[] {
  let l = logs.get(serial);
  if (!l) logs.set(serial, (l = []));
  return l;
}

export function clearLogs(serial: string) {
  logs.set(serial, []);
  touch(`logs:${serial}`);
}

export function deviceCrashes(serial: string): Crash[] {
  let c = crashes.get(serial);
  if (!c) crashes.set(serial, (c = []));
  return c;
}

let crashSeq = 0;
function addCrash(c: Omit<Crash, "id">) {
  deviceCrashes(c.serial).unshift({ ...c, id: `c${++crashSeq}` });
  touch(`crash:${c.serial}`);
  onCrash?.(c);
}
let onCrash: ((c: Omit<Crash, "id">) => void) | null = null;

/** Android: a crash is a run of AndroidRuntime errors or fatal lines; gather it until 50ms pass quietly
 *  (AndroidCrashUtils.tsx). */
const pendingCrash = new Map<string, { lines: string[]; date: string; timer: number }>();
function watchAndroidCrash(e: LogEntry) {
  if (!((e.level === "error" && e.tag === "AndroidRuntime") || e.level === "fatal")) return;
  let p = pendingCrash.get(e.serial);
  if (p) window.clearTimeout(p.timer);
  else pendingCrash.set(e.serial, (p = { lines: [], date: e.date, timer: 0 }));
  p.lines.push(e.message);
  const serial = e.serial;
  p.timer = window.setTimeout(() => {
    const q = pendingCrash.get(serial);
    pendingCrash.delete(serial);
    if (!q) return;
    const text = q.lines.join("\n").trim();
    if (!text) return;
    // first line names the crash, the last line before the stack is the reason
    const lines = text.split("\n");
    const firstAt = lines.findIndex((l) => /^\s*at /.test(l));
    const name = lines[0] || "Unknown";
    const reason = (firstAt > 0 ? lines[firstAt - 1] : lines[lines.length - 1]) || "Unknown";
    addCrash({ serial, name, reason, callstack: text, at: Date.now(), date: q.date });
  }, 50);
}

// ---------------- app (client) plugin data ----------------

export interface RawMsg {
  n: number;
  at: number;
  method: string;
  params: unknown;
  bytes: number;
}

export type { Header } from "../types";

export interface NetRequest {
  id: string;
  n: number;
  requestTime: number;
  method: string;
  url: string;
  domain: string;
  requestHeaders: Header[];
  requestData?: string | null;
  responseTime?: number;
  status?: number;
  reason?: string;
  responseHeaders?: Header[];
  responseData?: string | null;
  isMock?: boolean;
  insights?: Record<string, unknown> | null;
}

interface Partial_ {
  initial?: Record<string, unknown>;
  chunks: Record<number, string>;
}

export interface ClientData {
  raw: Map<string, RawMsg[]>;
  rawCount: Map<string, number>;
  net: { list: NetRequest[]; byId: Map<string, NetRequest>; partial: Map<string, Partial_> };
  prefs: { changes: { at: number; preferences: string; name: string; value?: unknown; deleted?: boolean }[] };
  uid: UidState;
}

export interface UidState {
  rootId?: string | number;
  nodes: Map<string | number, UidNode>;
  metadata: Map<number, { id: number; name: string; namespace: string; type: string; mutable: boolean }>;
  snapshot?: { nodeId: string | number; data: string };
  frames: number;
  errors: string[];
  modes?: string[];
  mode?: string;
}

export interface UidNode {
  id: string | number;
  parent?: string | number;
  name: string;
  qualifiedName?: string;
  bounds: { x: number; y: number; width: number; height: number };
  children: (string | number)[];
  attributes: Record<string, unknown>;
  inlineAttributes?: Record<string, string>;
  tags?: string[];
  activeChild?: string | number;
}

export const clients = new Map<string, ClientData>();

export function clientData(id: string): ClientData {
  let d = clients.get(id);
  if (!d) {
    d = {
      raw: new Map(),
      rawCount: new Map(),
      net: { list: [], byId: new Map(), partial: new Map() },
      prefs: { changes: [] },
      uid: { nodes: new Map(), metadata: new Map(), frames: 0, errors: [] },
    };
    clients.set(id, d);
  }
  return d;
}

export function clearRaw(client: string, api: string) {
  clientData(client).raw.set(api, []);
  touch(`raw:${client}:${api}`);
}

export function clearNetwork(client: string) {
  const d = clientData(client);
  d.net = { list: [], byId: new Map(), partial: new Map() };
  touch(`net:${client}`);
}

const host = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
};

let netSeq = 0;
function netResponse(d: ClientData, client: string, r: Record<string, unknown>) {
  const id = String(r.id);
  const req = d.net.byId.get(id);
  if (!req) return;
  req.responseTime = Number(r.timestamp) || Date.now();
  req.status = Number(r.status);
  req.reason = (r.reason as string) ?? "";
  req.responseHeaders = (r.headers as Header[]) ?? [];
  req.responseData = (r.data as string | null) ?? null;
  req.isMock = !!r.isMock;
  req.insights = (r.insights as Record<string, unknown>) ?? null;
  touch(`net:${client}`);
  onResponse?.(client, req);
}

/** Network plugin events (plugins/public/network/index.tsx). */
function onNetwork(client: string, method: string, p: Record<string, unknown>) {
  const d = clientData(client);
  if (method === "newRequest") {
    const id = String(p.id);
    const url = (p.url as string) ?? "";
    const req: NetRequest = {
      id,
      n: ++netSeq,
      requestTime: Number(p.timestamp) || Date.now(),
      method: (p.method as string) ?? "GET",
      url,
      domain: host(url),
      requestHeaders: (p.headers as Header[]) ?? [],
      requestData: (p.data as string | null) ?? null,
    };
    const old = d.net.byId.get(id);
    if (old) Object.assign(old, req);
    else {
      d.net.list.push(req);
      d.net.byId.set(id, req);
      if (d.net.list.length > NET_LIMIT) {
        const gone = d.net.list.splice(0, d.net.list.length - NET_LIMIT);
        for (const g of gone) d.net.byId.delete(g.id);
      }
    }
    touch(`net:${client}`);
  } else if (method === "newResponse") {
    netResponse(d, client, p);
  } else if (method === "partialResponse") {
    // the first chunk carries the response (index 0, totalChunks); the rest only {id, index, data}
    const id = String(p.id);
    let e = d.net.partial.get(id);
    if (!e) d.net.partial.set(id, (e = { chunks: {} }));
    if ("status" in p || "headers" in p) e.initial = p;
    else e.chunks[Number(p.index)] = String(p.data ?? "");
    const total = Number(e.initial?.totalChunks);
    if (e.initial && total && Object.keys(e.chunks).length + 1 >= total) {
      const parts = [String(e.initial.data ?? ""), ...Object.keys(e.chunks).map(Number).sort((a, b) => a - b).map((k) => e!.chunks[k])];
      netResponse(d, client, { ...e.initial, data: combineBase64(parts) });
      d.net.partial.delete(id);
    }
  }
}

function combineBase64(chunks: string[]): string {
  const bytes = chunks.map((c) => b64ToBytes(c));
  const all = new Uint8Array(bytes.reduce((n, b) => n + b.length, 0));
  let o = 0;
  for (const b of bytes) {
    all.set(b, o);
    o += b.length;
  }
  return bytesToB64(all);
}

export function b64ToBytes(s: string): Uint8Array {
  try {
    const bin = atob(s.replace(/\s/g, ""));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return new Uint8Array();
  }
}

export function bytesToB64(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** UI Debugger events (plugins/public/ui-debugger): the tree arrives whole with each frame. */
function onUid(client: string, method: string, p: Record<string, unknown>) {
  const u = clientData(client).uid;
  if (method === "init") {
    u.rootId = p.rootId as string | number;
    u.modes = p.supportedTraversalModes as string[] | undefined;
    u.mode = p.currentTraversalMode as string | undefined;
  } else if (method === "metadataUpdate") {
    const m = (p.attributeMetadata ?? {}) as Record<string, { id: number; name: string; namespace: string; type: string; mutable: boolean }>;
    for (const [k, v] of Object.entries(m)) u.metadata.set(Number(k), v);
  } else if (method === "frameScan" || method === "subtreeUpdate") {
    const nodes = (p.nodes ?? []) as UidNode[];
    u.nodes = new Map(nodes.map((n) => [n.id, n]));
    if (method === "subtreeUpdate" && p.rootId != null && u.rootId == null) u.rootId = p.rootId as string | number;
    const snap = p.snapshot as { nodeId: string | number; data: string } | string | undefined;
    if (typeof snap === "string") u.snapshot = { nodeId: (p.rootId as string | number) ?? u.rootId ?? "", data: snap };
    else if (snap?.data) u.snapshot = snap;
    u.frames++;
  } else if (method === "traversalError") {
    u.errors.unshift(`${p.nodeName}: ${p.errorType} ${p.errorMessage}`);
    u.errors.length = Math.min(u.errors.length, 50);
  } else if (method === "setTraversalMode") {
    u.mode = p.mode as string;
  } else return;
  touch(`uid:${client}`);
}

function onPrefs(client: string, method: string, p: Record<string, unknown>) {
  if (method !== "sharedPreferencesChange") return;
  const d = clientData(client);
  d.prefs.changes.unshift({ at: Date.now(), preferences: String(p.preferences), name: String(p.name), value: p.value, deleted: !!p.deleted });
  d.prefs.changes.length = Math.min(d.prefs.changes.length, 500);
  touch(`prefs:${client}`);
}

type PluginHandler = (client: string, method: string, p: Record<string, unknown>) => void;
const pluginHandlers = new Map<string, PluginHandler>();
/** A plugin kept in its own module (lib/inspector.ts) folds its own events: called for every message of `api`. */
export function onPluginMessage(api: string, fn: PluginHandler) {
  pluginHandlers.set(api, fn);
}

let rawSeq = 0;
let logSeq = 0;
function onMessage(m: ClientMessage) {
  const d = clientData(m.client);
  let list = d.raw.get(m.api);
  if (!list) d.raw.set(m.api, (list = []));
  list.push({ n: ++rawSeq, at: m.at, method: m.method, params: m.params, bytes: m.bytes });
  if (list.length > RAW_LIMIT) list.splice(0, list.length - RAW_LIMIT);
  d.rawCount.set(m.api, (d.rawCount.get(m.api) ?? 0) + 1);
  touch(`raw:${m.client}:${m.api}`);
  const p = (m.params ?? {}) as Record<string, unknown>;
  if (m.api === "Network") onNetwork(m.client, m.method, p);
  else if (m.api === "ui-debugger") onUid(m.client, m.method, p);
  else if (m.api === "Preferences") onPrefs(m.client, m.method, p);
  else if (m.api === "CrashReporter" && m.method === "crash-report") {
    const c = p as { name?: string; reason?: string; callstack?: string | string[] };
    clientCrash(m.client, c.name ?? "Crash", c.reason ?? "", Array.isArray(c.callstack) ? c.callstack.join("\n") : c.callstack ?? "");
  }
  pluginHandlers.get(m.api)?.(m.client, m.method, p);
}

let resolveClient: (id: string) => { serial: string; app: string } | undefined = () => undefined;
let onResponse: ((client: string, r: NetRequest) => void) | null = null;
function clientCrash(client: string, name: string, reason: string, callstack: string) {
  const c = resolveClient(client);
  if (!c) return;
  addCrash({ serial: c.serial, client, app: c.app, name, reason, callstack, at: Date.now() });
}

/** Wires the Rust events into the buffers. Returns the unlisten. */
export function listenData(opts: {
  resolveClient: (id: string) => { serial: string; app: string } | undefined;
  onCrash: (c: Omit<Crash, "id">) => void;
  /** a request got its whole response */
  onResponse: (client: string, r: NetRequest) => void;
}): () => void {
  resolveClient = opts.resolveClient;
  onCrash = opts.onCrash;
  onResponse = opts.onResponse;
  const offs = [
    listen<LogEntry[]>("device:logs", (e) => {
      const seen = new Set<string>();
      for (const l of e.payload) {
        const buf = deviceLogs(l.serial);
        l.n = ++logSeq;
        buf.push(l);
        seen.add(l.serial);
        if (l.serial && (l.level === "error" || l.level === "fatal")) watchAndroidCrash(l);
      }
      for (const s of seen) {
        const buf = deviceLogs(s);
        if (buf.length > LOG_LIMIT) buf.splice(0, buf.length - LOG_LIMIT);
        touch(`logs:${s}`);
      }
    }),
    listen<ClientMessage[]>("client:messages", (e) => {
      for (const m of e.payload) onMessage(m);
    }),
    // an error the app reported outside any call: Flipper shows it in the crash reporter
    listen<{ client: string; error: { name?: string; message?: string; stacktrace?: string } }>("client:error", (e) => {
      const err = e.payload.error ?? {};
      clientCrash(e.payload.client, err.name || "Error", err.message ?? JSON.stringify(err), err.stacktrace ?? "");
    }),
  ];
  return () => offs.forEach((p) => p.then((off) => off()));
}

// Dev only: this module holds live event listeners, so a hot swap would leave the old ones running next to
// the new. Reload the page instead.
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
