// Response history: every finished response, the last 200 per app, on disk (appdata.rs), so a response can be
// compared with earlier ones from the same endpoint, across reconnects and restarts.

import { api } from "./api";
import { touch } from "./data";
import type { NetRequest } from "./data";
import type { HistoryEntry } from "../types";

export const HISTORY_LIMIT = 200;

const lists = new Map<string, HistoryEntry[]>();
const loading = new Map<string, Promise<void>>();
/** responses that arrived while the file was being read */
const early = new Map<string, HistoryEntry[]>();

export function history(key: string): HistoryEntry[] | undefined {
  return lists.get(key);
}

export function loadHistory(key: string): Promise<void> {
  let p = loading.get(key);
  if (p) return p;
  p = api
    .historyLoad(key)
    .catch(() => [] as HistoryEntry[])
    .then((list) => {
      const seen = new Set(list.map((e) => e.id));
      for (const e of early.get(key) ?? []) if (!seen.has(e.id)) list.push(e);
      early.delete(key);
      lists.set(key, list.slice(-HISTORY_LIMIT));
      touch(`hist:${key}`);
    });
  loading.set(key, p);
  return p;
}

export function recordResponse(key: string, r: NetRequest) {
  if (r.status == null) return;
  const e: HistoryEntry = {
    id: r.id,
    at: r.requestTime,
    method: r.method,
    url: r.url,
    status: r.status,
    reason: r.reason,
    ms: r.responseTime ? r.responseTime - r.requestTime : undefined,
    requestHeaders: r.requestHeaders,
    requestData: r.requestData ?? null,
    responseHeaders: r.responseHeaders ?? [],
    responseData: r.responseData ?? null,
    isMock: r.isMock || undefined,
  };
  const list = lists.get(key);
  if (list) {
    list.push(e);
    if (list.length > HISTORY_LIMIT) list.splice(0, list.length - HISTORY_LIMIT);
    touch(`hist:${key}`);
  } else {
    const q = early.get(key) ?? [];
    q.push(e);
    early.set(key, q);
    void loadHistory(key);
  }
  void api.historyAppend(key, e).catch(() => {});
}

export async function clearHistory(key: string) {
  await api.historyClear(key);
  lists.set(key, []);
  touch(`hist:${key}`);
}

/** Same method, scheme, host and path: the query may differ (page=2), the endpoint is the same. */
export function endpoint(method: string, url: string): string {
  try {
    const u = new URL(url);
    return `${method} ${u.origin}${u.pathname}`;
  } catch {
    return `${method} ${url.split("?")[0]}`;
  }
}
