// The legacy Layout Inspector plugin ("Inspector", InspectorFlipperPlugin in the Android SDK): unlike the UI
// Debugger it pushes nothing on its own. quokka asks for the root (getRoot), then for children as views are
// opened (getNodes {ids}); the app only says which views changed (invalidate) and which one was tapped while
// picking on the device (select {path}).
//
// Methods and shapes as in com.facebook.flipper.plugins.inspector.InspectorFlipperPlugin (SDK 0.273.0):
//   getRoot -> node · getNodes {ids} -> {elements: node[]} · setData {id, path, value, ax} -> node
//   setHighlighted {id, isAlignmentMode} · setSearchActive {active} · getSearchResults {query, axEnabled} -> {results}
//   node = {id, name, data: {section: {key: value}}, children: id[], attributes: {name, value}[], decoration, extraInfo}
//   value = a plain JSON value, or {__type__, __mutable__, value} (InspectorValue)

import { errText, pluginCall } from "./api";
import { onPluginMessage, touch } from "./data";

export const INSPECTOR = "Inspector";

export interface InspNode {
  id: string;
  name: string;
  data: Record<string, unknown>;
  children: string[];
  attributes: { name: string; value: string }[];
}

export interface InspState {
  rootId?: string;
  nodes: Map<string, InspNode>;
  status: "idle" | "loading" | "ready" | "error";
  error?: string;
  /** views opened in the tree */
  expanded: Set<string>;
  /** views whose children are on their way */
  loading: Set<string>;
  /** views the app said changed, being fetched again */
  refreshing: number;
  /** the view last tapped on the device; `seq` moves with each tap */
  tapped?: { id: string; seq: number };
  /** every view has been fetched (loadAll), so locators count over the whole screen */
  complete: boolean;
  /** loadAll is on its way */
  loadingAll: boolean;
}

const states = new Map<string, InspState>();

export function inspState(client: string): InspState {
  let s = states.get(client);
  if (!s) states.set(client, (s = { nodes: new Map(), status: "idle", expanded: new Set(), loading: new Set(), refreshing: 0, complete: false, loadingAll: false }));
  return s;
}

const key = (client: string) => `insp:${client}`;
const call = <T>(client: string, method: string, params?: unknown) => pluginCall<T>(client, INSPECTOR, method, params, 10_000);

function toNode(raw: unknown): InspNode | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || r.id == null) return null;
  return {
    id: String(r.id),
    name: String(r.name ?? ""),
    data: (r.data as Record<string, unknown>) ?? {},
    children: Array.isArray(r.children) ? r.children.map(String) : [],
    attributes: Array.isArray(r.attributes) ? (r.attributes as { name: string; value: unknown }[]).map((a) => ({ name: String(a.name), value: String(a.value) })) : [],
  };
}

function put(s: InspState, raw: unknown[]) {
  for (const r of raw) {
    const n = toNode(r);
    if (n) s.nodes.set(n.id, n);
  }
}

async function fetchNodes(client: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const r = await call<{ elements?: unknown[] }>(client, "getNodes", { ids });
  put(inspState(client), r.elements ?? []);
}

/** Fetches the children of `id` that quokka has not seen yet. */
export async function loadChildren(client: string, id: string): Promise<void> {
  const s = inspState(client);
  const n = s.nodes.get(id);
  if (!n || s.loading.has(id)) return;
  const missing = n.children.filter((c) => !s.nodes.has(c));
  if (!missing.length) return;
  s.loading.add(id);
  touch(key(client));
  try {
    await fetchNodes(client, missing);
  } finally {
    s.loading.delete(id);
    touch(key(client));
  }
}

export async function expand(client: string, id: string, open: boolean): Promise<void> {
  const s = inspState(client);
  if (open) s.expanded.add(id);
  else s.expanded.delete(id);
  touch(key(client));
  if (open) await loadChildren(client, id);
}

/** Asks for the tree from the top, then opens it down to where the screen's layout forks. */
export async function loadRoot(client: string): Promise<void> {
  const s = inspState(client);
  s.status = "loading";
  s.error = undefined;
  touch(key(client));
  try {
    const root = toNode(await call(client, "getRoot"));
    if (!root) throw new Error("getRoot answered without a view");
    s.nodes = new Map([[root.id, root]]);
    s.rootId = root.id;
    s.loading.clear();
    s.refreshing = 0;
    s.complete = false;
    // follow the one branch (a child with children of its own) until the tree forks
    let at: InspNode | undefined = root;
    for (let depth = 0; at && depth < 16; depth++) {
      s.expanded.add(at.id);
      await fetchNodes(client, at.children);
      const branches: InspNode[] = at.children.map((c) => s.nodes.get(c)).filter((n): n is InspNode => !!n && n.children.length > 0);
      at = branches.length === 1 ? branches[0] : undefined;
    }
    s.status = "ready";
  } catch (e) {
    s.status = "error";
    s.error = errText(e);
  }
  touch(key(client));
}

/** Fetches every view not fetched yet, a level at a time, so locators can be counted over the whole screen. */
export async function loadAll(client: string): Promise<void> {
  const s = inspState(client);
  if (s.loadingAll || s.complete || s.rootId == null) return;
  s.loadingAll = true;
  touch(key(client));
  try {
    for (let round = 0; round < 64; round++) {
      const missing = new Set<string>();
      for (const n of s.nodes.values()) for (const c of n.children) if (!s.nodes.has(c)) missing.add(c);
      if (!missing.size || s.nodes.size > 20000) break;
      const ids = [...missing];
      for (let i = 0; i < ids.length; i += 200) await fetchNodes(client, ids.slice(i, i + 200));
    }
  } catch {
    // counts stay on what was fetched; trying again on every change would flood a struggling app
  } finally {
    s.complete = true;
    s.loadingAll = false;
    touch(key(client));
  }
}

/** Changes one value on the device. `path` is the section, then the keys down to the value. */
export async function setValue(client: string, id: string, path: string[], value: unknown): Promise<void> {
  const r = await call(client, "setData", { id, path, value, ax: false });
  put(inspState(client), [r]);
  touch(key(client));
}

export function highlight(client: string, id: string | null) {
  void call(client, "setHighlighted", { id, isAlignmentMode: false }).catch(() => {});
}

export function setPicking(client: string, active: boolean) {
  void call(client, "setSearchActive", { active }).catch(() => {});
}

interface SearchNode {
  id?: string;
  isMatch?: boolean;
  element?: unknown;
  children?: SearchNode[] | null;
}

/** Searches on the device, so views not fetched yet are found too. Returns the matching ids, in tree order. */
export async function search(client: string, query: string): Promise<string[]> {
  const r = await call<{ results?: SearchNode | null }>(client, "getSearchResults", { query, axEnabled: false });
  const s = inspState(client);
  const out: string[] = [];
  const walk = (n: SearchNode | null | undefined) => {
    if (!n) return;
    const node = toNode(n.element);
    if (node) {
      s.nodes.set(node.id, node);
      if (n.isMatch) out.push(node.id);
    }
    for (const c of n.children ?? []) walk(c);
  };
  walk(r.results);
  touch(key(client));
  return out;
}

onPluginMessage(INSPECTOR, (client, method, p) => {
  const s = inspState(client);
  if (method === "invalidate") {
    // fetch again only what is on hand; views never opened are fetched when they are
    const ids = ((p.nodes as { id: unknown }[]) ?? []).map((n) => String(n.id)).filter((id) => s.nodes.has(id));
    if (!ids.length) return;
    s.refreshing += ids.length;
    s.complete = false;
    touch(key(client));
    void fetchNodes(client, ids)
      .then(() => Promise.all(ids.filter((id) => s.expanded.has(id)).map((id) => loadChildren(client, id))))
      .catch(() => {})
      .finally(() => {
        s.refreshing = Math.max(0, s.refreshing - ids.length);
        touch(key(client));
      });
  } else if (method === "select") {
    // a tap while picking on the device: the path runs from the root down to the tapped view
    const path = ((p.path as unknown[]) ?? []).map(String);
    if (!path.length) return;
    const target = path[path.length - 1];
    void fetchNodes(client, path.filter((id) => !s.nodes.has(id)))
      .then(async () => {
        for (const id of path.slice(0, -1)) {
          s.expanded.add(id);
          await loadChildren(client, id);
        }
        s.tapped = { id: target, seq: (s.tapped?.seq ?? 0) + 1 };
        touch(key(client));
      })
      .catch(() => {});
  }
});
