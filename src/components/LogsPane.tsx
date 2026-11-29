import "./LogsPane.css";
import { useMemo, useRef, useState } from "react";
import { deviceLogs, clearLogs, useVersion } from "../lib/data";
import { api, errText } from "../lib/api";
import { useStore } from "../store";
import type { LogEntry, LogLevel } from "../types";
import { VirtualList } from "./VirtualList";
import { Copy, Eraser, Pause, Play, Search, ico } from "./Icon";

const LEVELS: LogLevel[] = ["verbose", "debug", "info", "warn", "error", "fatal"];
const RANK: Record<string, number> = { unknown: 0, verbose: 0, debug: 1, info: 2, warn: 3, error: 4, fatal: 5 };
const LETTER: Record<string, string> = { verbose: "V", debug: "D", info: "I", warn: "W", error: "E", fatal: "F", unknown: "?" };
const ROW = 24;

/** `11-28 21:09:12.345` (logcat) or `2026-11-28 21:09:12.345678+0700` (os_log): the clock part, to the ms. */
function clock(date: string): string {
  const m = date.match(/(\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?)/);
  return m ? m[1] : date;
}

interface Filter {
  text: string;
  min: number;
  pid: string;
}

/**
 * Matches a line against the search: words must all appear (in tag or message, any case); `tag:Foo` names a
 * tag; `-word` excludes.
 */
function matcher(f: Filter): (e: LogEntry) => boolean {
  const words = f.text.toLowerCase().split(/\s+/).filter(Boolean);
  const tags = words.filter((w) => w.startsWith("tag:")).map((w) => w.slice(4));
  const neg = words.filter((w) => w.startsWith("-") && w.length > 1).map((w) => w.slice(1));
  const pos = words.filter((w) => !w.startsWith("tag:") && !(w.startsWith("-") && w.length > 1));
  const pid = f.pid ? Number(f.pid) : null;
  return (e) => {
    if ((RANK[e.level] ?? 0) < f.min) return false;
    if (pid != null && e.pid !== pid) return false;
    if (!words.length) return true;
    const tag = e.tag.toLowerCase();
    if (tags.length && !tags.some((t) => tag.includes(t))) return false;
    const hay = `${tag} ${e.message.toLowerCase()}`;
    return pos.every((w) => hay.includes(w)) && !neg.some((w) => hay.includes(w));
  };
}

export function LogsPane({ serial }: { serial: string }) {
  const version = useVersion(`logs:${serial}`);
  const [text, setText] = useState("");
  const [min, setMin] = useState(0);
  const [pid, setPid] = useState("");
  const [follow, setFollow] = useState(true);
  const [picked, setPicked] = useState<LogEntry | null>(null);
  const filterKey = `${text}\u0000${min}\u0000${pid}`;

  // filtered lines, extended with only what arrived since the last frame
  const cache = useRef<{ key: string; lastN: number; rows: LogEntry[] }>({ key: "", lastN: 0, rows: [] });
  const rows = useMemo(() => {
    const buf = deviceLogs(serial);
    const c = cache.current;
    const match = matcher({ text, min, pid });
    if (c.key !== filterKey) {
      c.key = filterKey;
      c.rows = buf.filter(match);
    } else {
      // new lines are at the end, after the last one we looked at
      let i = buf.length;
      while (i > 0 && (buf[i - 1].n ?? 0) > c.lastN) i--;
      for (let j = i; j < buf.length; j++) if (match(buf[j])) c.rows.push(buf[j]);
      // the buffer dropped its oldest lines: drop them here too
      const oldest = buf[0]?.n ?? Infinity;
      let k = 0;
      while (k < c.rows.length && (c.rows[k].n ?? 0) < oldest) k++;
      if (k) c.rows.splice(0, k);
      c.rows = c.rows.slice();
    }
    c.lastN = buf[buf.length - 1]?.n ?? 0;
    return c.rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, filterKey, serial]);

  const total = deviceLogs(serial).length;

  const clear = async () => {
    clearLogs(serial);
    cache.current = { key: "", lastN: 0, rows: [] };
    setPicked(null);
    try {
      await api.clearDeviceLogs(serial);
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };

  return (
    <div className="pane">
      <div className="pane-bar">
        <label className="search">
          <Search {...ico} />
          <input className="field" placeholder="Search tag and message · tag:Name · -exclude" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        </label>
        <select className="field lg-level" value={min} onChange={(e) => setMin(Number(e.target.value))} aria-label="Lowest level">
          {LEVELS.map((l, i) => (
            <option key={l} value={i}>
              {i === 0 ? "All levels" : `${l[0].toUpperCase()}${l.slice(1)} and up`}
            </option>
          ))}
        </select>
        <input className="field lg-pid" placeholder="PID" value={pid} onChange={(e) => setPid(e.target.value.replace(/\D/g, ""))} aria-label="Process id" inputMode="numeric" />
        <button type="button" className="icon-btn" aria-pressed={follow} title={follow ? "Following new lines" : "Follow new lines"} aria-label="Follow" onClick={() => setFollow(!follow)}>
          {follow ? <Pause {...ico} /> : <Play {...ico} />}
        </button>
        <button type="button" className="icon-btn" title="Clear" aria-label="Clear" onClick={() => void clear()}>
          <Eraser {...ico} />
        </button>
        <span className="count">
          {rows.length === total ? total.toLocaleString() : `${rows.length.toLocaleString()} of ${total.toLocaleString()}`} lines
        </span>
      </div>
      {total === 0 ? (
        <div className="state">
          <div className="empty">
            <strong>Waiting for log lines</strong>
            <p>New lines from the device show up here as they are written.</p>
          </div>
        </div>
      ) : (
        <div className="lg-body">
          <VirtualList
            className="lg-list"
            count={rows.length}
            rowHeight={ROW}
            follow={follow}
            onFollowChange={(b) => b !== follow && setFollow(b)}
            header={
              <div className="vhead lg-row" style={{ height: ROW + 4 }}>
                <span className="lg-time">Time</span>
                <span className="lg-lv">Lv</span>
                <span className="lg-pid-c">PID</span>
                <span className="lg-tag">Tag</span>
                <span className="grow">Message</span>
              </div>
            }
            render={(i) => {
              const e = rows[i];
              return (
                <div key={e.n} className={`vrow lg-row lv-${e.level}`} style={{ height: ROW }} aria-selected={picked === e} onClick={() => setPicked(picked === e ? null : e)}>
                  <span className="lg-time">{clock(e.date)}</span>
                  <span className="lg-lv">{LETTER[e.level]}</span>
                  <span className="lg-pid-c">{e.pid}</span>
                  <span className="lg-tag" title={e.tag}>
                    {e.tag}
                  </span>
                  <span className="grow lg-msg">{e.message}</span>
                </div>
              );
            }}
          />
          {picked && (
            <div className="lg-detail">
              <div className="lg-detail-head">
                <span className={`pill lv-${picked.level}`}>{picked.level}</span>
                <span className="muted">
                  {picked.date} · pid {picked.pid} · tid {picked.tid} · {picked.tag}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  title="Copy message"
                  aria-label="Copy message"
                  onClick={() => void navigator.clipboard.writeText(picked.message).then(() => useStore.getState().flash("Copied"))}
                >
                  <Copy {...ico} />
                </button>
              </div>
              <pre className="code lg-full">{picked.message}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
