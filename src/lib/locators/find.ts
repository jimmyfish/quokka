// What a locator finds in a LocTree, by Appium's own strategies. Android: `id`, `accessibility id`,
// `-android uiautomator`, `xpath`. iOS: `accessibility id`, `-ios predicate string`, `-ios class chain`. XPath runs in
// the browser's own engine over an XML copy of the tree; UiSelector, predicates and class chains are parsed here, for
// the parts tests use.
import type { LocNode, LocOs, LocTree } from "./tree";

export type Strategy = "id" | "accessibility id" | "-android uiautomator" | "xpath" | "-ios predicate string" | "-ios class chain";

/** What the search's strategy picker offers, after the pane's own name search. */
export const SEARCH_STRATEGIES: Record<LocOs, Strategy[]> = {
  android: ["id", "accessibility id", "-android uiautomator", "xpath"],
  ios: ["accessibility id", "-ios predicate string", "-ios class chain"],
};

/** Short names for the picker. */
export const STRATEGY_LABEL: Record<Strategy, string> = {
  id: "id",
  "accessibility id": "accessibility id",
  "-android uiautomator": "UiSelector",
  xpath: "xpath",
  "-ios predicate string": "predicate",
  "-ios class chain": "class chain",
};

/** The views a locator finds, in tree order. Throws when it does not parse. */
export function find(t: LocTree, by: Strategy, selector: string): string[] {
  const sel = selector.trim();
  if (!sel) return [];
  const all = () => t.order.map((k) => t.nodes.get(k)!);
  switch (by) {
    case "id":
      // Appium's UiAutomator2 also takes the bare entry name and adds the app's package
      return all().filter((n) => n.rid === sel || (!sel.includes(":id/") && n.rid?.endsWith(`:id/${sel}`))).map((n) => n.key);
    case "accessibility id":
      return all().filter((n) => (t.os === "ios" ? n.rid === sel || n.desc === sel : n.desc === sel)).map((n) => n.key);
    case "xpath":
      return runXpath(t, sel);
    case "-android uiautomator":
      return runUiSelector(t, sel);
    case "-ios predicate string": {
      const f = predicateTest(sel);
      return t.order.filter((k) => f(t.nodes.get(k)!));
    }
    case "-ios class chain":
      return runClassChain(t, sel);
  }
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
  const base = cls.split(".").pop() ?? cls;
  return `XCUIElementType${pairs.find(([re]) => re.test(base))?.[1] ?? "Other"}`;
}

interface Doc {
  doc: Document;
  byEl: Map<Element, string>;
}
const docs = new WeakMap<LocTree, Doc>();

/** The tree as Appium's page source: `<hierarchy>` on top, a view per element. Built once per tree. */
function xmlDoc(t: LocTree): Doc {
  const had = docs.get(t);
  if (had) return had;
  const doc = document.implementation.createDocument(null, "hierarchy", null);
  const byEl = new Map<Element, string>();
  const add = (parent: Element, k: string, index: number) => {
    const n = t.nodes.get(k);
    if (!n) return;
    // an iOS view tree has the app's classes: XPath names them by the type Appium would show
    const el = doc.createElement(xmlName(t.os === "ios" ? xcuiType(n.cls) : n.cls));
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
    parent.appendChild(el);
    n.children.forEach((c, i) => add(el, c, i));
  };
  // UI Automator's root is <hierarchy> itself; an app's root is a view under it
  if (t.appiumClasses) {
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

const CALL = /\.(\w+)\(\s*("(?:[^"\\]|\\.)*"|-?\d+|true|false)?\s*\)/g;

function runUiSelector(t: LocTree, src: string): string[] {
  const s = src.trim().replace(/;$/, "").replace(/^new\s+UiSelector\(\)/, "");
  const calls = [...s.matchAll(CALL)];
  const rest = s.replace(CALL, "").trim();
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
  let hits = t.order.filter((k) => {
    if (!tests.every((f) => f(t.nodes.get(k)!))) return false;
    if (index == null) return true;
    const p = t.parent.get(k);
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
  // WebDriverAgent's chains start at its Application element; an app's view tree has none, so a first child step
  // names the root itself
  let cur = [t.root];
  steps.forEach((s, i) => {
    const next: string[] = [];
    const pool = (k: string) => (s.deep ? desc(k) : i === 0 ? [k] : t.nodes.get(k)?.children ?? []);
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
