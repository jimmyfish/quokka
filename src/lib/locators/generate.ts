// The locators that find a picked view, most robust first, each with how many views it matches on this screen.
import { find, xcuiType, type Strategy } from "./find";
import type { LocTree } from "./tree";

export interface Locator {
  by: Strategy;
  selector: string;
  /** views it matches on this screen */
  matches: number;
}

const q = (s: string) => JSON.stringify(s);
const xq = (s: string) => (s.includes('"') ? (s.includes("'") ? `concat("${s.replace(/"/g, `", '"', "`)}")` : `'${s}'`) : `"${s}"`);

/** What a generated locator finds. One that does not parse (an XPath over a class name XPath can't take) finds nothing. */
function hits(t: LocTree, by: Strategy, sel: string): string[] {
  try {
    return find(t, by, sel);
  } catch {
    return [];
  }
}

/** The locators that find `key`, most robust first. Empty when the view has nothing to find it by. */
export function locatorsFor(t: LocTree, key: string): Locator[] {
  const n = t.nodes.get(key);
  if (!n) return [];
  const out: Locator[] = [];
  const add = (by: Strategy, selector: string, found = hits(t, by, selector)) => out.push({ by, selector, matches: found.length });
  /** Which of `sel`'s matches this view is, 0-based: how a selector that finds more than this view picks it */
  const nth = (by: Strategy, sel: string) => hits(t, by, sel).indexOf(key);

  if (t.os === "android") {
    const cls = t.appiumClasses ? n.cls : "*";
    // by one attribute; when the XPath finds more than this view, both locators pick it by position
    const byAttr = (attr: string, v: string, ui: string) => {
      const xpath = `//${cls}[@${attr}=${xq(v)}]`;
      const xs = hits(t, "xpath", xpath);
      const sel = `new UiSelector()${ui}`;
      if (xs.length > 1) {
        add("-android uiautomator", `${sel}.instance(${nth("-android uiautomator", sel)})`);
        add("xpath", `(${xpath})[${xs.indexOf(key) + 1}]`);
      } else {
        add("-android uiautomator", sel);
        add("xpath", xpath, xs);
      }
    };
    if (n.rid) {
      add("id", n.rid);
      if (n.desc) add("accessibility id", n.desc);
      byAttr("resource-id", n.rid, `.resourceId(${q(n.rid)})`);
    } else if (n.desc) {
      add("accessibility id", n.desc);
      byAttr("content-desc", n.desc, `.description(${q(n.desc)})`);
    } else if (n.text) {
      byAttr("text", n.text, `.text(${q(n.text)})`);
    } else if (t.appiumClasses) {
      // nothing to find it by but its place: the class and which one it is
      const sel = `new UiSelector().className(${q(n.cls)})`;
      add("-android uiautomator", `${sel}.instance(${nth("-android uiautomator", sel)})`);
      const path: string[] = [];
      for (let k: string | undefined = key; k != null && k !== t.root; k = t.parent.get(k)) {
        const me = t.nodes.get(k)!;
        const p = t.parent.get(k);
        const sibs = p ? t.nodes.get(p)!.children.filter((c) => t.nodes.get(c)!.cls === me.cls) : [k];
        path.unshift(sibs.length > 1 ? `${me.cls}[${sibs.indexOf(k) + 1}]` : me.cls);
      }
      add("xpath", `/hierarchy/${path.join("/")}`);
    }
  } else {
    const id = n.rid || n.desc;
    if (id) {
      add("accessibility id", id);
      const pred = n.rid ? `name == ${q(n.rid)}` : `label == ${q(n.desc!)}`;
      add("-ios predicate string", pred);
      const chain = `**/${xcuiType(n.cls)}[\`${pred}\`]`;
      const cs = hits(t, "-ios class chain", chain);
      if (cs.length > 1) add("-ios class chain", `${chain}[${cs.indexOf(key) + 1}]`);
      else add("-ios class chain", chain, cs);
    }
  }
  return out;
}
