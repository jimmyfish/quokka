// Mocked responses: the app's Network plugin answers matching requests itself, with the status, headers and
// body set here, so you can see how the app behaves with a response the server never sent.
//
// The SDK side is FlipperOkhttpInterceptor(plugin, true) on Android (plugins/network/FlipperOkhttpInterceptor):
// `mockResponses {routes}` replaces its whole list, a route matches when the request URL contains `requestUrl`
// and the method is equal, and the list is dropped when the app disconnects. So every change sends the full
// list, and so does every new connection. iOS's network plugin has no mocks.

import { api, appKey, pluginCall } from "./api";
import { touch } from "./data";
import type { ClientInfo, Header, Mock } from "../types";

const lists = new Map<string, Mock[]>();
const loading = new Map<string, Promise<Mock[]>>();
/** per connection (`id@connectedAt`): does the app take mocks? */
const support = new Map<string, boolean>();

export function mocks(key: string): Mock[] | undefined {
  return lists.get(key);
}

export function loadMocks(key: string): Promise<Mock[]> {
  let p = loading.get(key);
  if (p) return p;
  p = api
    .mocksLoad(key)
    .catch(() => [] as Mock[])
    .then((l) => {
      const list = Array.isArray(l) ? l : [];
      lists.set(key, list);
      touch(`mocks:${key}`);
      return list;
    });
  loading.set(key, p);
  return p;
}

export function mockSupport(c: ClientInfo): boolean | undefined {
  return support.get(`${c.id}@${c.connectedAt}`);
}

/** Routes in the SDK's shape. Only the first mock for a URL and method counts, as in Flipper. */
function routes(list: Mock[]) {
  const seen = new Set<string>();
  const out: { requestUrl: string; method: string; data: string; headers: Header[]; status: number; enabled: boolean }[] = [];
  for (const m of list) {
    if (!m.enabled || !m.url.trim()) continue;
    const k = `${m.method} ${m.url}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ requestUrl: m.url.trim(), method: m.method, data: m.body, headers: m.headers.filter((h) => h.key.trim()), status: m.status, enabled: true });
  }
  return out;
}

/** Sends the app its mocks. Call after the Network plugin got `init` on this connection. */
export async function syncMocks(c: ClientInfo): Promise<void> {
  if (!c.plugins.includes("Network")) return;
  const conn = `${c.id}@${c.connectedAt}`;
  let ok = support.get(conn);
  if (ok === undefined) {
    const r = await api.call<{ isSupported?: boolean }>(c.id, "isMethodSupported", { api: "Network", method: "mockResponses" }, 5000).catch(() => null);
    ok = !!r?.isSupported;
    support.set(conn, ok);
    touch(`mocks:${appKey(c)}`);
  }
  if (!ok) return;
  const list = lists.get(appKey(c)) ?? (await loadMocks(appKey(c)));
  // an app that never had mocks needs no empty list
  if (!list.length && !sentBefore.has(conn)) return;
  sentBefore.add(conn);
  await pluginCall(c.id, "Network", "mockResponses", { routes: routes(list) }, 10_000);
}
const sentBefore = new Set<string>();

/** Saves the list and sends it to every connected copy of the app. */
export async function saveMocks(key: string, list: Mock[], connected: ClientInfo[]): Promise<void> {
  lists.set(key, list);
  touch(`mocks:${key}`);
  await api.mocksSave(key, list);
  await Promise.all(connected.filter((c) => appKey(c) === key && c.ready).map((c) => syncMocks(c).catch(() => {})));
}

/** Headers a mock must not repeat: its body is sent as is, never compressed or chunked. */
const DROP = new Set(["content-encoding", "content-length", "transfer-encoding"]);
export function mockHeaders(list: Header[] | undefined): Header[] {
  return (list ?? []).filter((h) => !DROP.has(h.key.toLowerCase()));
}

export function newMockId(): string {
  return `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
