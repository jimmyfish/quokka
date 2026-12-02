// Appium-style locators, shared by the UI Debugger, the Layout Inspector and UI Automator: the picked view's
// locators with their match counts, the attributes as a table or as JSON, and a search by locator.
// Their rules (.loc-*) live in styles.css, as three panes use them. Approved preview: .hallmark/preview/locators.html
import { useEffect, useMemo, useRef, useState } from "react";
import { errText } from "../lib/api";
import { find, locatorsFor, SEARCH_STRATEGIES, STRATEGY_LABEL, type LocOs, type LocTree } from "../lib/locators";
import { Check, ChevronDown, ChevronUp, CircleAlert, Copy, Search, ico } from "./Icon";

/** A copy button that shows a check for a moment once the text is on the clipboard. */
export function CopyButton({ text, label, bare }: { text: () => string; label: string; bare?: boolean }) {
  const [done, setDone] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`icon-btn${bare ? "" : " loc-copy"}${done ? " is-done" : ""}`}
      title={done ? "Copied" : label}
      aria-label={done ? "Copied" : label}
      onClick={() =>
        void navigator.clipboard.writeText(text()).then(() => {
          setDone(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setDone(false), 1500);
        })
      }
    >
      {done ? <Check {...ico} /> : <Copy {...ico} />}
    </button>
  );
}

/** The picked view's locators, most robust first, each with how many views it matches on this screen. */
export function LocatorList({ tree, pick, flipper, counting }: { tree: LocTree | null; pick: string; flipper: boolean; counting?: boolean }) {
  const list = useMemo(() => (tree ? locatorsFor(tree, pick) : []), [tree, pick]);
  return (
    <>
      <h4>Locators</h4>
      {list.length ? (
        <div className="loc-list">
          {list.map((l) => (
            <div key={l.by} className="loc-row">
              <span className="j-key">{l.by}</span>
              <code className="loc-sel">{l.selector}</code>
              <span className={`loc-n${l.matches > 1 && !counting ? " is-many" : ""}`}>{counting ? "counting" : l.matches === 1 ? "unique" : l.matches === 0 ? "no match" : `${l.matches} matches`}</span>
              <CopyButton text={() => l.selector} label={`Copy ${l.by} locator`} />
            </div>
          ))}
        </div>
      ) : (
        <p className="loc-none">No id, accessibility id or text to find this view by. Ask for an id on it.</p>
      )}
      {list[0] && list[0].matches > 1 && !counting && (
        <p className="loc-note">This id repeats in the list, so the other locators pick this one by position. They break if the list order changes.</p>
      )}
      {flipper && list.length > 0 && (
        <p className="loc-note">
          Built from the app's own view tree. Appium reads the accessibility tree, so a Compose or React Native view may not match.
          {tree?.os === "android" ? " Check it in UI Automator." : ""}
        </p>
      )}
    </>
  );
}

const VIEW_KEY = "attrs:view";
/** Table or JSON for the attributes, the same in every pane and remembered. */
export function useAttrsView(): [boolean, (json: boolean) => void] {
  const [json, setJson] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "json";
    } catch {
      return false;
    }
  });
  const set = (v: boolean) => {
    setJson(v);
    try {
      localStorage.setItem(VIEW_KEY, v ? "json" : "table");
    } catch {
      /* private window */
    }
  };
  return [json, set];
}

/** The Table/JSON switch and the copy-as-JSON button, for the side column's head. */
export function AttrsHeadTools({ json, setJson, value }: { json: boolean; setJson: (v: boolean) => void; value: () => unknown }) {
  return (
    <>
      <div className="seg loc-view" role="group" aria-label="Show attributes as">
        <button type="button" aria-pressed={!json} onClick={() => setJson(false)}>
          Table
        </button>
        <button type="button" aria-pressed={json} onClick={() => setJson(true)}>
          JSON
        </button>
      </div>
      <CopyButton text={() => JSON.stringify(value(), null, 2)} label="Copy attributes as JSON" />
    </>
  );
}

/** A JSON value as text, in the JSON colours. */
export function JsonBlock({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2) ?? "null";
  const parts: React.ReactNode[] = [];
  const re = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  let at = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > at) parts.push(text.slice(at, m.index));
    if (m[1]) parts.push(<span key={i++} className={m[2] ? "j-key" : "j-str"}>{m[1]}</span>, m[2] ?? "");
    else if (m[3]) parts.push(<span key={i++} className={m[3] === "null" ? "j-null" : "j-bool"}>{m[3]}</span>);
    else parts.push(<span key={i++} className="j-num">{m[4]}</span>);
    at = re.lastIndex;
  }
  parts.push(text.slice(at));
  return <pre className="loc-json selectable">{parts}</pre>;
}

export interface LocSearch {
  /** "name" is the pane's own search; the rest are Appium strategies */
  by: string;
  setBy: (by: string) => void;
  q: string;
  setQ: (q: string) => void;
  /** a locator search is on (a strategy and some text) */
  active: boolean;
  hits: string[];
  hitSet: Set<string>;
  at: number;
  error?: string;
  step: (d: 1 | -1) => void;
}

/** Search by locator: runs a moment after typing stops, and again when the tree changes. */
export function useLocatorSearch(tree: LocTree | null, onHit: (key: string) => void): LocSearch {
  const [by, setBy] = useState("name");
  const [q, setQ] = useState("");
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => {
    const t = window.setTimeout(() => setTyped(q), 200);
    return () => window.clearTimeout(t);
  }, [q]);
  const active = by !== "name" && typed.trim() !== "";
  const res = useMemo(() => {
    if (!active || !tree) return { hits: [] as string[] };
    try {
      return { hits: find(tree, by, typed) };
    } catch (e) {
      return { hits: [] as string[], error: errText(e) };
    }
  }, [active, tree, by, typed]);
  const hitKey = res.hits.join("\n");
  // a new set of matches starts at the first one
  useEffect(() => {
    setAt(0);
    if (res.hits[0] != null) onHit(res.hits[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hitKey]);
  const hitSet = useMemo(() => new Set(res.hits), [hitKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = (d: 1 | -1) => {
    if (!res.hits.length) return;
    const next = (at + d + res.hits.length) % res.hits.length;
    setAt(next);
    onHit(res.hits[next]);
  };
  return { by, setBy, q, setQ, active, hits: res.hits, hitSet, at, error: res.error, step };
}

/** The strategy picker and the field, for the pane bar. `nameLabel` is the pane's own search ("Name", "Text"). */
export function SearchBy({ s, os, nameLabel, placeholder, disabled }: { s: LocSearch; os: LocOs; nameLabel: string; placeholder: string; disabled?: boolean }) {
  return (
    <>
      <select className="field loc-by" aria-label="Find by" value={s.by} onChange={(e) => s.setBy(e.target.value)} disabled={disabled}>
        <option value="name">{nameLabel}</option>
        {SEARCH_STRATEGIES[os].map((st) => (
          <option key={st} value={st}>
            {STRATEGY_LABEL[st]}
          </option>
        ))}
      </select>
      <label className="search loc-search">
        <Search {...ico} />
        <input
          className="field"
          aria-label={s.by === "name" ? "Search" : "Locator"}
          placeholder={s.by === "name" ? placeholder : `Find by ${STRATEGY_LABEL[s.by]}`}
          value={s.q}
          onChange={(e) => s.setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && s.active) {
              e.preventDefault();
              s.step(e.shiftKey ? -1 : 1);
            }
          }}
          spellCheck={false}
          disabled={disabled}
          aria-invalid={s.error ? true : undefined}
          aria-describedby={s.error ? "loc-err" : undefined}
        />
      </label>
    </>
  );
}

/** "2 of 5" and the arrows, while a locator search is on. */
export function StepControls({ s }: { s: LocSearch }) {
  const n = s.hits.length;
  return (
    <span className="loc-step" role="group" aria-label="Matches">
      <span className="loc-step-n" aria-live="polite">
        {n ? `${s.at + 1} of ${n}` : s.error ? "" : "No match"}
      </span>
      <button type="button" className="icon-btn" aria-label="Previous match" disabled={!n} onClick={() => s.step(-1)}>
        <ChevronUp {...ico} />
      </button>
      <button type="button" className="icon-btn" aria-label="Next match" disabled={!n} onClick={() => s.step(1)}>
        <ChevronDown {...ico} />
      </button>
    </span>
  );
}

/** Why the locator does not parse, under the bar. */
export function LocError({ s }: { s: LocSearch }) {
  if (!s.error || !s.active) return null;
  return (
    <div className="loc-err" id="loc-err" role="alert">
      <CircleAlert {...ico} />
      <span className="ui-err">{s.error}</span>
    </div>
  );
}
