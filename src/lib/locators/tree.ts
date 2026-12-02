// The view tree locators work on. Each source (UI Automator's dump, the UI Debugger's frames; sources.ts) is turned
// into a LocTree first, so the panes find, generate and count locators the same way, and walk the tree the same way.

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
  /** every other attribute, for XPath and UiSelector (`clickable`, `enabled`, `bounds`…) */
  extra?: Record<string, string>;
}

export interface LocTree {
  os: LocOs;
  root: string;
  nodes: Map<string, LocNode>;
  /** the tree is the one Appium reads (UI Automator): its classes are Appium's, so an XPath may name them, and its
   *  root is Appium's `<hierarchy>`, not a view. False for an app's own view tree (Flipper). */
  appiumClasses: boolean;
  /** every key, depth-first from the root: the order Appium returns matches in */
  order: string[];
  /** each key's parent; the root has none */
  parent: Map<string, string>;
}

/** A LocTree over `nodes`, with its order and parents worked out once. */
export function locTree(os: LocOs, root: string, nodes: Map<string, LocNode>, appiumClasses: boolean): LocTree {
  const order: string[] = [];
  const parent = new Map<string, string>();
  const stack = [root];
  while (stack.length) {
    const k = stack.pop()!;
    const n = nodes.get(k);
    if (!n) continue;
    order.push(k);
    for (let i = n.children.length - 1; i >= 0; i--) {
      parent.set(n.children[i], k);
      stack.push(n.children[i]);
    }
  }
  return { os, root, nodes, appiumClasses, order, parent };
}

/** The keys above `key`, nearest first, up to the root. */
export function ancestors(t: LocTree, key: string): string[] {
  const out: string[] = [];
  for (let p = t.parent.get(key); p != null; p = t.parent.get(p)) out.push(p);
  return out;
}
