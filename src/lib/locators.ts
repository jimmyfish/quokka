// Appium-style locators for a view tree: the ones that find a picked view, how many views each one matches, and a
// search by locator. The tree comes from the UI Debugger, the Layout Inspector or UI Automator (`uiautomator dump`),
// each turned into a LocTree first, so the three panes generate and count locators the same way.
//
// Strategies are Appium's own names. Android: `id`, `accessibility id`, `-android uiautomator`, `xpath`. iOS:
// `accessibility id`, `-ios predicate string`, `-ios class chain`. XPath runs in the browser's own engine over an XML
// copy of the tree; UiSelector, predicates and class chains are parsed here, for the parts tests use.

export type LocOs = "android" | "ios";

export interface LocNode {
  key: string;
  children: string[];
  /** the class: `android.widget.Button` from UI Automator, the app's own class (`MaterialButton`, `UIButton`) from Flipper */
  cls: string;
  /** Android: `com.example:id/send`. iOS: the accessibilityIdentifier, which Appium calls `name` */
  rid?: string;
  /** Android: content-desc. iOS: accessibilityLabel */
  desc?: string;
  text?: string;
  /** every other attribute, for XPath (`clickable`, `enabled`, `bounds`…) */
  extra?: Record<string, string>;
}

export interface LocTree {
  os: LocOs;
  root: string;
  nodes: Map<string, LocNode>;
  /** true when the classes are the ones Appium sees (UI Automator), so an XPath may name them */
  appiumClasses: boolean;
}

export interface Locator {
  by: string;
  selector: string;
  /** views it matches on this screen */
  matches: number;
}

/** What the search's strategy picker offers, after the pane's own name search. */
export const SEARCH_STRATEGIES: Record<LocOs, string[]> = {
  android: ["id", "accessibility id", "-android uiautomator", "xpath"],
  ios: ["accessibility id", "-ios predicate string", "-ios class chain"],
};

/** Short names for the picker. */
export const STRATEGY_LABEL: Record<string, string> = {
  id: "id",
  "accessibility id": "accessibility id",
  "-android uiautomator": "UiSelector",
  xpath: "xpath",
  "-ios predicate string": "predicate",
  "-ios class chain": "class chain",
};

// ---------- tree walking ----------

function order(t: LocTree): string[] {
  const out: string[] = [];
  const stack = [t.root];
  while (stack.length) {
    const k = stack.pop()!;
    const n = t.nodes.get(k);
    if (!n) continue;
    out.push(k);
    for (let i = n.children.length - 1; i >= 0; i--) stack.push(n.children[i]);
  }
  return out;
}

// ---------- the XML copy, for XPath ----------

const xmlName = (s: string) => {
  const n = s.replace(/[^A-Za-z0-9_.-]/g, "_");
  return /^[A-Za-z_]/.test(n) ? n : `_${n}`;
};

/** The XCUIElementType a UIKit class most likely shows up as, from its name. */
export function xcuiType(cls: string): string {
  const pairs: [RegExp, string][] = [
    [/Cell$/, "Cell"],
    [/Button$/, "Button"],
    [/Label$/, "StaticText"],
    [/TextField$/, "TextField"],
    [/SecureTextField$/, "SecureTextField"],
    [/TextView$/, "TextView"],
    [/ImageView$/, "Image"],
    [/Switch$/, "Switch"],
    [/Slider$/, "Slider"],
    [/CollectionView$/, "CollectionView"],
    [/TableView$/, "Table"],
    [/ScrollView$/, "ScrollView"],
    [/NavigationBar$/, "NavigationBar"],
    [/TabBar$/, "TabBar"],
    [/Window$/, "Window"],
    [/SearchBar$/, "SearchField"],
    [/PageControl$/, "PageIndicator"],
    [/ActivityIndicatorView$/, "ActivityIndicator"],
  ];
  if (cls.startsWith("XCUIElementType")) return cls;
  const base = cls.split(".").pop() ?? cls;
  return `XCUIElementType${pairs.find(([re]) => re.test(base))?.[1] ?? "Other"}`;
}

interface Doc {
  doc: Document;
  byEl: Map<Element, string>;
}
const docs = new WeakMap<LocTree, Doc>();

/** WebDriverAgent's tree: the synthetic root's one child, XCUIElementTypeApplication, is where XPath and class
 *  chains start, as in Appium's page source. */
const wdaApp = (t: LocTree) => (t.os === "ios" && t.appiumClasses ? t.nodes.get(t.root)?.children[0] : undefined);

function xmlDoc(t: LocTree): Doc {
  const had = docs.get(t);
  if (had) return had;
  const app = wdaApp(t);
  const doc = document.implementation.createDocument(null, app ? xmlName(t.nodes.get(app)!.cls) : "hierarchy", null);
  const byEl = new Map<Element, string>();
  const add = (parent: Element | null, k: string, index: number) => {
    const n = t.nodes.get(k);
    if (!n) return;
    const el = parent === null ? doc.documentElement : doc.createElement(xmlName(t.os === "ios" && !t.appiumClasses ? xcuiType(n.cls) : n.cls));
    const set = (name: string, v: string | undefined) => v != null && el.setAttribute(name, v);
    set("index", String(index));
    if (t.os === "android") {
      set("class", n.cls);
      set("resource-id", n.rid ?? "");
      set("content-desc", n.desc ?? "");
      set("text", n.text ?? "");
    } else {
      set("type", xcuiType(n.cls));
      set("name", n.rid ?? n.desc ?? "");
      set("label", n.desc ?? "");
      set("value", n.text ?? "");
    }
    for (const [a, v] of Object.entries(n.extra ?? {})) if (!el.hasAttribute(a) && /^[A-Za-z_][\w.-]*$/.test(a)) el.setAttribute(a, v);
    byEl.set(el, k);
    parent?.appendChild(el);
    n.children.forEach((c, i) => add(el, c, i));
  };
  // UI Automator's own root is <hierarchy>: its children go straight under it, as in Appium's page source
  if (app) add(null, app, 0);
  else if (t.appiumClasses) {
    byEl.set(doc.documentElement, t.root);
    t.nodes.get(t.root)?.children.forEach((c, i) => add(doc.documentElement, c, i));
  } else add(doc.documentElement, t.root, 0);
  const d = { doc, byEl };
  docs.set(t, d);
  return d;
}

function runXpath(t: LocTree, expr: string): string[] {
  const { doc, byEl } = xmlDoc(t);
  let r: XPathResult;
  try {
    r = doc.evaluate(expr, doc, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  } catch (e) {
    throw new Error(`xpath: ${e instanceof Error ? e.message.replace(/^.*?:\s*/, "") : "the expression does not parse"}`);
  }
  const out: string[] = [];
  for (let i = 0; i < r.snapshotLength; i++) {
    const k = byEl.get(r.snapshotItem(i) as Element);
    if (k) out.push(k);
  }
  return out;
}

// ---------- UiSelector ----------

type Test = (n: LocNode) => boolean;

function parseUiSelector(t: LocTree, src: string): string[] {
  let s = src.trim().replace(/;$/, "");
  s = s.replace(/^new\s+UiSelector\(\)/, "");
  const calls = [...s.matchAll(/\.(\w+)\(\s*("(?:[^"\\]|\\.)*"|-?\d+|true|false)?\s*\)/g)];
  const rest = s.replace(/\.(\w+)\(\s*("(?:[^"\\]|\\.)*"|-?\d+|true|false)?\s*\)/g, "").trim();
  if (rest) throw new Error(`UiSelector: can't read “${rest.slice(0, 30)}”`);
  if (!calls.length) throw new Error("UiSelector: add a method, such as .resourceId(\"…\")");
  const tests: Test[] = [];
  let instance: number | null = null;
  let index: number | null = null;
  for (const [, m, rawArg] of calls) {
    const arg = rawArg?.startsWith('"') ? (JSON.parse(rawArg) as string) : rawArg;
    const str = String(arg ?? "");
    const re = () => new RegExp(`^(?:${str})$`);
    const attr = (k: string) => (n: LocNode) => n.extra?.[k] ?? "";
    switch (m) {
      case "resourceId": tests.push((n) => n.rid === str); break;
      case "resourceIdMatches": tests.push((n) => re().test(n.rid ?? "")); break;
      case "text": tests.push((n) => n.text === str); break;
      case "textContains": tests.push((n) => (n.text ?? "").includes(str)); break;
      case "textStartsWith": tests.push((n) => (n.text ?? "").startsWith(str)); break;
      case "textMatches": tests.push((n) => re().test(n.text ?? "")); break;
      case "description": tests.push((n) => n.desc === str); break;
      case "descriptionContains": tests.push((n) => (n.desc ?? "").includes(str)); break;
      case "descriptionStartsWith": tests.push((n) => (n.desc ?? "").startsWith(str)); break;
      case "descriptionMatches": tests.push((n) => re().test(n.desc ?? "")); break;
      case "className": tests.push((n) => n.cls === str); break;
      case "classNameMatches": tests.push((n) => re().test(n.cls)); break;
      case "packageName": tests.push((n) => attr("package")(n) === str); break;
      case "checkable": case "checked": case "clickable": case "enabled": case "focusable": case "focused":
      case "scrollable": case "selected": case "longClickable": {
        const k = m === "longClickable" ? "long-clickable" : m;
        tests.push((n) => attr(k)(n) === str);
        break;
      }
      case "instance": instance = Number(str); break;
      case "index": index = Number(str); break;
      default: throw new Error(`UiSelector: .${m}() is not supported here`);
    }
  }
  const all = order(t);
  const parentOf = new Map<string, string>();
  for (const k of all) for (const c of t.nodes.get(k)!.children) parentOf.set(c, k);
  let hits = all.filter((k) => {
    const n = t.nodes.get(k)!;
    if (!tests.every((f) => f(n))) return false;
    if (index == null) return true;
    const p = parentOf.get(k);
    return p != null && t.nodes.get(p)!.children.indexOf(k) === index;
  });
  if (instance != null) hits = hits[instance] != null ? [hits[instance]] : [];
  return hits;
}

// ---------- iOS predicate and class chain ----------

function predicateTest(src: string): Test {
  const ors = src.split(/\s+OR\s+/i);
  const clause = (c: string): Test => {
    const m = /^\s*(\w+)\s*(==|!=|CONTAINS(?:\[c\])?|BEGINSWITH|ENDSWITH|LIKE|MATCHES)\s*(["'])(.*)\3\s*$/i.exec(c);
    if (!m) throw new Error(`predicate: can't read “${c.trim().slice(0, 40)}”`);
    const [, field, op, , val] = m;
    const get = (n: LocNode) =>
      ({ name: n.rid ?? n.desc ?? "", label: n.desc ?? "", value: n.text ?? "", type: xcuiType(n.cls), identifier: n.rid ?? "" })[field.toLowerCase()] ??
      n.extra?.[field] ??
      "";
    const o = op.toUpperCase();
    if (o === "==") return (n) => get(n) === val;
    if (o === "!=") return (n) => get(n) !== val;
    if (o.startsWith("CONTAINS")) return o.endsWith("[C]") ? (n) => get(n).toLowerCase().includes(val.toLowerCase()) : (n) => get(n).includes(val);
    if (o === "BEGINSWITH") return (n) => get(n).startsWith(val);
    if (o === "ENDSWITH") return (n) => get(n).endsWith(val);
    if (o === "LIKE") {
      const re = new RegExp(`^${val.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`);
      return (n) => re.test(get(n));
    }
    const re = new RegExp(`^(?:${val})$`);
    return (n) => re.test(get(n));
  };
  const groups = ors.map((g) => g.split(/\s+AND\s+/i).map(clause));
  return (n) => groups.some((g) => g.every((f) => f(n)));
}

function runPredicate(t: LocTree, src: string): string[] {
  const f = predicateTest(src);
  return order(t).filter((k) => f(t.nodes.get(k)!));
}

/** `**​/XCUIElementTypeCell[2]/XCUIElementTypeButton[\`name == "x"\`]`: descendant (`**​/`) or child steps, each with a type
 *  (or `*`), optional predicates in backticks, and an optional 1-based (or negative) position. */
function runClassChain(t: LocTree, src: string): string[] {
  const steps: { deep: boolean; type: string; preds: Test[]; pos: number | null }[] = [];
  const re = /(\*\*\/)?([\w*]+)((?:\[[^\]]*\])*)\/?/gy;
  let m: RegExpExecArray | null;
  let at = 0;
  while (at < src.length && (m = re.exec(src))) {
    at = re.lastIndex;
    const preds: Test[] = [];
    let pos: number | null = null;
    for (const [, b] of m[3].matchAll(/\[([^\]]*)\]/g)) {
      const p = /^`(.*)`$/.exec(b);
      if (p) preds.push(predicateTest(p[1]));
      else if (/^-?\d+$/.test(b)) pos = Number(b);
      else throw new Error(`class chain: can't read “[${b}]”`);
    }
    steps.push({ deep: !!m[1], type: m[2], preds, pos });
  }
  if (!steps.length || at !== src.length) throw new Error(`class chain: can't read from “${src.slice(at, at + 30)}”`);
  const desc = (k: string): string[] => {
    const out: string[] = [];
    for (const c of t.nodes.get(k)?.children ?? []) out.push(c, ...desc(c));
    return out;
  };
  // WebDriverAgent's chains start under its Application element; a Flipper tree has none, so its root stands in
  const app = wdaApp(t);
  let cur = [app ?? t.root];
  steps.forEach((s, i) => {
    const next: string[] = [];
    const pool = (k: string) => (s.deep ? desc(k) : i === 0 && !app ? [k] : t.nodes.get(k)?.children ?? []);
    for (const k of cur) {
      let c = pool(k).filter((x) => {
        const n = t.nodes.get(x)!;
        return (s.type === "*" || xcuiType(n.cls) === s.type || n.cls === s.type) && s.preds.every((f) => f(n));
      });
      if (s.pos != null) c = s.pos > 0 ? (c[s.pos - 1] != null ? [c[s.pos - 1]] : []) : c[c.length + s.pos] != null ? [c[c.length + s.pos]] : [];
      next.push(...c);
    }
    cur = [...new Set(next)];
  });
  return cur;
}

// ---------- find and generate ----------

/** The views a locator finds, in tree order. Throws when it does not parse. */
export function find(t: LocTree, by: string, selector: string): string[] {
  const sel = selector.trim();
  if (!sel) return [];
  const all = () => order(t).map((k) => t.nodes.get(k)!);
  switch (by) {
    case "id":
      // Appium's UiAutomator2 also takes the bare entry name and adds the app's package
      return all().filter((n) => n.rid === sel || (!sel.includes(":id/") && n.rid?.endsWith(`:id/${sel}`))).map((n) => n.key);
    case "accessibility id":
      return all().filter((n) => (t.os === "ios" ? n.rid === sel || n.desc === sel : n.desc === sel)).map((n) => n.key);
    case "xpath":
      return runXpath(t, sel);
    case "-android uiautomator":
      return parseUiSelector(t, sel);
    case "-ios predicate string":
      return runPredicate(t, sel);
    case "-ios class chain":
      return runClassChain(t, sel);
    default:
      return [];
  }
}

const q = (s: string) => JSON.stringify(s);
const xq = (s: string) => (s.includes('"') ? (s.includes("'") ? `concat("${s.replace(/"/g, `", '"', "`)}")` : `'${s}'`) : `"${s}"`);
const count = (t: LocTree, by: string, sel: string) => {
  try {
    return find(t, by, sel).length;
  } catch {
    return 0;
  }
};

/** The locators that find `key`, most robust first. Empty when the view has nothing to find it by. */
export function locatorsFor(t: LocTree, key: string): Locator[] {
  const n = t.nodes.get(key);
  if (!n) return [];
  const out: Locator[] = [];
  const push = (by: string, selector: string) => out.push({ by, selector, matches: count(t, by, selector) });
  const nth = (by: string, sel: string) => Math.max(0, find(t, by, sel).indexOf(key));

  if (t.os === "android") {
    const cls = t.appiumClasses ? n.cls : "*";
    const pick = (attr: string, v: string, ui: string) => {
      const base = `//${cls}[@${attr}=${xq(v)}]`;
      const k = nth("xpath", base);
      const many = count(t, "xpath", base) > 1;
      push("-android uiautomator", `new UiSelector()${ui}${many ? `.instance(${nth("-android uiautomator", `new UiSelector()${ui}`)})` : ""}`);
      push("xpath", many ? `(${base})[${k + 1}]` : base);
    };
    if (n.rid) {
      push("id", n.rid);
      if (n.desc) push("accessibility id", n.desc);
      pick("resource-id", n.rid, `.resourceId(${q(n.rid)})`);
    } else if (n.desc) {
      push("accessibility id", n.desc);
      pick("content-desc", n.desc, `.description(${q(n.desc)})`);
    } else if (n.text) {
      pick("text", n.text, `.text(${q(n.text)})`);
    } else if (t.appiumClasses) {
      // nothing to find it by but its place: the class and which one it is
      const ui = `.className(${q(n.cls)})`;
      push("-android uiautomator", `new UiSelector()${ui}.instance(${nth("-android uiautomator", `new UiSelector()${ui}`)})`);
      const path: string[] = [];
      const parentOf = new Map<string, string>();
      for (const k of order(t)) for (const c of t.nodes.get(k)!.children) parentOf.set(c, k);
      for (let k: string | undefined = key; k != null && k !== t.root; k = parentOf.get(k)) {
        const me = t.nodes.get(k)!;
        const p = parentOf.get(k);
        const sibs = p ? t.nodes.get(p)!.children.filter((c) => t.nodes.get(c)!.cls === me.cls) : [k];
        path.unshift(sibs.length > 1 ? `${me.cls}[${sibs.indexOf(k) + 1}]` : me.cls);
      }
      push("xpath", `/hierarchy/${path.join("/")}`);
    }
  } else {
    const id = n.rid || n.desc;
    if (id) {
      push("accessibility id", id);
      const pred = n.rid ? `name == ${q(n.rid)}` : `label == ${q(n.desc!)}`;
      push("-ios predicate string", pred);
      const base = `**/${xcuiType(n.cls)}[\`${pred}\`]`;
      const all = find(t, "-ios class chain", base);
      push("-ios class chain", all.length > 1 ? `${base}[${all.indexOf(key) + 1}]` : base);
      // WebDriverAgent's tree has Appium's own types, so an XPath means the same in a test
      if (t.appiumClasses) {
        const x = `//${n.cls}[@${n.rid ? "name" : "label"}=${xq(id)}]`;
        const k = nth("xpath", x);
        push("xpath", count(t, "xpath", x) > 1 ? `(${x})[${k + 1}]` : x);
      }
    }
  }
  return out;
}

// ---------- adapters ----------

/** The attributes of one `<node>` from `uiautomator dump`, as Appium shows them. */
export type UaAttrs = Record<string, string>;

export interface UaTree extends LocTree {
  attrs: Map<string, UaAttrs>;
  bounds: Map<string, { x: number; y: number; width: number; height: number }>;
}

/** Parses `uiautomator dump`'s XML. Keys are the node's path of indexes (`0/1/3`), stable while the screen is. */
export function parseUiDump(xml: string): UaTree {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("The screen's XML did not parse");
  const top = doc.documentElement;
  const nodes = new Map<string, LocNode>();
  const attrs = new Map<string, UaAttrs>();
  const bounds = new Map<string, { x: number; y: number; width: number; height: number }>();
  const ROOT = "r";
  nodes.set(ROOT, { key: ROOT, children: [], cls: "hierarchy" });
  attrs.set(ROOT, { rotation: top.getAttribute("rotation") ?? "0" });
  const walk = (el: Element, key: string, parent: LocNode) => {
    const a: UaAttrs = {};
    for (const at of Array.from(el.attributes)) a[at.name] = at.value;
    const n: LocNode = { key, children: [], cls: a.class || el.tagName, rid: a["resource-id"] || undefined, desc: a["content-desc"] || undefined, text: a.text || undefined };
    const { class: _c, "resource-id": _r, "content-desc": _d, text: _t, index: _i, ...extra } = a;
    n.extra = extra;
    nodes.set(key, n);
    attrs.set(key, a);
    const b = /\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/.exec(a.bounds ?? "");
    if (b) bounds.set(key, { x: +b[1], y: +b[2], width: +b[3] - +b[1], height: +b[4] - +b[2] });
    parent.children.push(key);
    Array.from(el.children).forEach((c, i) => walk(c, `${key}/${i}`, n));
  };
  const root = nodes.get(ROOT)!;
  Array.from(top.children).forEach((c, i) => walk(c, `${i}`, root));
  return { os: "android", root: ROOT, nodes, appiumClasses: true, attrs, bounds };
}

/** Parses WebDriverAgent's page source (XCUIElementType XML). Same shape as a dump: keys are index paths under a
 *  synthetic root, the Application at `0`. Bounds are in points; `frame` is the Application's size, to scale them
 *  onto a screenshot taken in pixels. */
export function parseWdaSource(xml: string): UaTree & { frame?: { w: number; h: number } } {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("The screen's XML did not parse");
  const nodes = new Map<string, LocNode>();
  const attrs = new Map<string, UaAttrs>();
  const bounds = new Map<string, { x: number; y: number; width: number; height: number }>();
  const ROOT = "r";
  const root: LocNode = { key: ROOT, children: [], cls: "hierarchy" };
  nodes.set(ROOT, root);
  attrs.set(ROOT, {});
  const walk = (el: Element, key: string, parent: LocNode) => {
    const a: UaAttrs = {};
    for (const at of Array.from(el.attributes)) a[at.name] = at.value;
    const { type: _t, name: _n, label: _l, value: _v, index: _i, ...extra } = a;
    const n: LocNode = { key, children: [], cls: a.type || el.tagName, rid: a.name || undefined, desc: a.label || undefined, text: a.value || undefined, extra };
    nodes.set(key, n);
    attrs.set(key, { type: a.type || el.tagName, ...a });
    if (a.x != null && a.width != null) bounds.set(key, { x: +a.x, y: +a.y, width: +a.width, height: +a.height });
    parent.children.push(key);
    Array.from(el.children).forEach((c, i) => walk(c, `${key}/${i}`, n));
  };
  walk(doc.documentElement, "0", root);
  const app = bounds.get("0");
  return { os: "ios", root: ROOT, nodes, appiumClasses: true, attrs, bounds, frame: app && app.width ? { w: app.width, h: app.height } : undefined };
}

/** Either reader's XML: `uiautomator dump` (`<hierarchy>`) or WebDriverAgent (`<XCUIElementType…>`). */
export function parseScreen(xml: string): UaTree & { frame?: { w: number; h: number } } {
  return /<XCUIElementType/.test(xml.slice(0, 400)) ? parseWdaSource(xml) : parseUiDump(xml);
}

/** A value from a Flipper SDK (Inspectable `{type, value}` or InspectorValue `{__type__, value}`) as text, or undefined. */
function flat(v: unknown): string | undefined {
  if (v == null) return undefined;
  if (typeof v === "object") {
    const o = v as { value?: unknown; __type__?: unknown; type?: unknown };
    if ("value" in o && (o.__type__ || o.type)) return flat(o.value);
    return undefined;
  }
  const s = String(v);
  return s === "" || s === "null" ? undefined : s;
}

/** The first value under any of `names`, searched depth-first through nested sections. */
export function deepFind(v: unknown, names: string[], nameOf: (k: string) => string = (k) => k, depth = 0): string | undefined {
  if (!v || typeof v !== "object" || depth > 6) return undefined;
  const o = (v as { fields?: unknown }).fields && typeof (v as { fields?: unknown }).fields === "object" ? (v as { fields: Record<string, unknown> }).fields : (v as Record<string, unknown>);
  for (const [k, x] of Object.entries(o)) if (names.includes(nameOf(k))) {
    const s = flat(x);
    if (s != null) return s;
  }
  for (const [, x] of Object.entries(o)) {
    const s = deepFind(x, names, nameOf, depth + 1);
    if (s != null) return s;
  }
  return undefined;
}

/** A Flipper resource id (`send`, `id/send`, `android:id/content`) the way Appium shows it: `package:id/name`. */
export function fullId(id: string | undefined, pkg: string | null | undefined): string | undefined {
  if (!id || id === "NO_ID" || /^-?\d+$/.test(id)) return undefined;
  if (id.includes(":id/")) return id;
  const name = id.replace(/^@?\+?id\//, "");
  return pkg ? `${pkg}:id/${name}` : name;
}

export const ID_KEYS = ["id", "resource-id", "resourceId", "resource_id"];
export const TEXT_KEYS = ["text"];
export const DESC_KEYS = ["contentDescription", "content-description", "content-desc", "accessibilityLabel"];
export const IOS_ID_KEYS = ["accessibilityIdentifier"];

/** The UI Debugger's tree. Names of attributes come through the plugin's metadata. */
export function uidLocTree(
  u: { rootId?: string | number; nodes: Map<string | number, { id: string | number; name: string; qualifiedName?: string; children: (string | number)[]; attributes: Record<string, unknown>; inlineAttributes?: Record<string, string> }>; metadata: Map<number, { name: string }> },
  os: LocOs,
  pkg: string | null | undefined,
): LocTree | null {
  if (u.rootId == null) return null;
  const nameOf = (k: string) => u.metadata.get(Number(k))?.name ?? k;
  const nodes = new Map<string, LocNode>();
  for (const n of u.nodes.values()) {
    const inl = n.inlineAttributes ?? {};
    const key = String(n.id);
    const children = (n.children ?? []).map(String);
    if (os === "ios")
      nodes.set(key, { key, children, cls: n.name, rid: inl.accessibilityIdentifier ?? deepFind(n.attributes, IOS_ID_KEYS, nameOf), desc: deepFind(n.attributes, ["accessibilityLabel"], nameOf), text: deepFind(n.attributes, ["accessibilityValue", "text"], nameOf) });
    else
      nodes.set(key, {
        key,
        children,
        cls: n.qualifiedName ?? n.name,
        rid: fullId(inl.id ?? deepFind(n.attributes, ID_KEYS, nameOf), pkg),
        desc: deepFind(n.attributes, DESC_KEYS, nameOf),
        text: inl.text ?? deepFind(n.attributes, TEXT_KEYS, nameOf),
      });
  }
  return { os, root: String(u.rootId), nodes, appiumClasses: false };
}

/** The Layout Inspector's tree, as far as it has been fetched. */
export function inspLocTree(
  s: { rootId?: string; nodes: Map<string, { id: string; name: string; data: Record<string, unknown>; children: string[]; attributes: { name: string; value: string }[] }> },
  os: LocOs,
  pkg: string | null | undefined,
): LocTree | null {
  if (s.rootId == null) return null;
  const nodes = new Map<string, LocNode>();
  for (const n of s.nodes.values()) {
    const attr = (names: string[]) => n.attributes.find((a) => names.includes(a.name))?.value;
    if (os === "ios")
      nodes.set(n.id, { key: n.id, children: n.children, cls: n.name, rid: attr(IOS_ID_KEYS) ?? deepFind(n.data, IOS_ID_KEYS), desc: deepFind(n.data, ["accessibilityLabel"]), text: deepFind(n.data, ["accessibilityValue", "text"]) });
    else
      nodes.set(n.id, {
        key: n.id,
        children: n.children,
        cls: n.name,
        rid: fullId(attr(ID_KEYS) ?? deepFind(n.data, ID_KEYS), pkg),
        desc: deepFind(n.data, DESC_KEYS),
        text: deepFind(n.data, TEXT_KEYS),
      });
  }
  return { os, root: s.rootId, nodes, appiumClasses: false };
}
