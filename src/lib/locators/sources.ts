// Where LocTrees come from: UI Automator's `uiautomator dump` XML (the tree Appium reads) and the UI Debugger's frames
// (the app's own view tree, through Flipper).
import type { UidState } from "../data";
import { findInspectable } from "../inspectable";
import { locTree, type LocNode, type LocOs, type LocTree } from "./tree";

/** The attributes of one `<node>` from `uiautomator dump`, as Appium shows them. */
export type UaAttrs = Record<string, string>;

export interface UaTree extends LocTree {
  attrs: Map<string, UaAttrs>;
  bounds: Map<string, { x: number; y: number; width: number; height: number }>;
}

/** Parses `uiautomator dump`'s XML. Keys are the node's path of indexes (`0/1/3`), stable while the screen is; the
 *  root (`r`) is the `<hierarchy>` itself. */
export function parseUiDump(xml: string): UaTree {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("The screen's XML did not parse");
  const top = doc.documentElement;
  const nodes = new Map<string, LocNode>();
  const attrs = new Map<string, UaAttrs>();
  const bounds: UaTree["bounds"] = new Map();
  const ROOT = "r";
  const root: LocNode = { key: ROOT, children: [], cls: "hierarchy" };
  nodes.set(ROOT, root);
  attrs.set(ROOT, { rotation: top.getAttribute("rotation") ?? "0" });
  const walk = (el: Element, key: string, parent: LocNode) => {
    const a: UaAttrs = {};
    for (const at of Array.from(el.attributes)) a[at.name] = at.value;
    const { class: _c, "resource-id": _r, "content-desc": _d, text: _t, index: _i, ...extra } = a;
    const n: LocNode = { key, children: [], cls: a.class || el.tagName, rid: a["resource-id"] || undefined, desc: a["content-desc"] || undefined, text: a.text || undefined, extra };
    nodes.set(key, n);
    attrs.set(key, a);
    const b = /\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/.exec(a.bounds ?? "");
    if (b) bounds.set(key, { x: +b[1], y: +b[2], width: +b[3] - +b[1], height: +b[4] - +b[2] });
    parent.children.push(key);
    Array.from(el.children).forEach((c, i) => walk(c, `${key}/${i}`, n));
  };
  Array.from(top.children).forEach((c, i) => walk(c, `${i}`, root));
  return { ...locTree("android", ROOT, nodes, true), attrs, bounds };
}

/** A Flipper resource id (`send`, `id/send`, `android:id/content`) the way Appium shows it: `package:id/name`. */
function fullId(id: string | undefined, pkg: string | null | undefined): string | undefined {
  if (!id || id === "NO_ID" || /^-?\d+$/.test(id)) return undefined;
  if (id.includes(":id/")) return id;
  const name = id.replace(/^@?\+?id\//, "");
  return pkg ? `${pkg}:id/${name}` : name;
}

const ID_KEYS = ["id", "resource-id", "resourceId", "resource_id"];
const TEXT_KEYS = ["text"];
const DESC_KEYS = ["contentDescription", "content-description", "content-desc", "accessibilityLabel"];

/** The UI Debugger's tree. Names of attributes come through the plugin's metadata. */
export function uidLocTree(u: UidState, os: LocOs, pkg: string | null | undefined): LocTree | null {
  if (u.rootId == null) return null;
  const nameOf = (k: string) => u.metadata.get(Number(k))?.name ?? k;
  const nodes = new Map<string, LocNode>();
  for (const n of u.nodes.values()) {
    const inl = n.inlineAttributes ?? {};
    const key = String(n.id);
    const children = (n.children ?? []).map(String);
    const find = (names: string[]) => findInspectable(n.attributes, names, nameOf);
    if (os === "ios")
      nodes.set(key, { key, children, cls: n.name, rid: inl.accessibilityIdentifier ?? find(["accessibilityIdentifier"]), desc: find(["accessibilityLabel"]), text: find(["accessibilityValue", "text"]) });
    else nodes.set(key, { key, children, cls: n.qualifiedName ?? n.name, rid: fullId(inl.id ?? find(ID_KEYS), pkg), desc: find(DESC_KEYS), text: inl.text ?? find(TEXT_KEYS) });
  }
  return locTree(os, String(u.rootId), nodes, false);
}
