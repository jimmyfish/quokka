// Response history: every finished response, the newest `historyLimit` per app (Settings, 200 by default), on
// disk (appdata.rs), so a response can be compared with earlier ones from the same endpoint, across reconnects
// and restarts.

import { api } from "./api";
import { touch } from "./data";
import type { NetRequest } from "./data";
import type { HistoryEntry } from "../types";

export const HISTORY_DEFAULT = 200;
/** The sizes Settings offers; appdata.rs clamps whatever settings.json holds to 10..=10000. */
export const HISTORY_SIZES = [50, 100, 200, 500, 1000, 2000, 5000];

let limit = HISTORY_DEFAULT;

/** Set from the store when settings load or change. A smaller limit drops the oldest loaded responses now; the
 *  file on disk is trimmed by the next append. A larger one reads the loaded apps' files again, which may hold more. */
export function setHistoryLimit(n: number) {
  const before = limit;
  limit = Math.min(10000, Math.max(10, Math.round(n) || HISTORY_DEFAULT));
  for (const [key, list] of lists) {
    if (limit > before) {
      loading.delete(key);
      void loadHistory(key);
    } else if (list.length > limit) {
      list.splice(0, list.length - limit);
      touch(`hist:${key}`);
    }
  }
}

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
      lists.set(key, list.slice(-limit));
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
    if (list.length > limit) list.splice(0, list.length - limit);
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
