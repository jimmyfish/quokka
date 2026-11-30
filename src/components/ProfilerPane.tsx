import "./ProfilerPane.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useVersion } from "../lib/data";
import { clearRecording, MAX_POINTS, recording, startRecording, stopRecording, type Point } from "../lib/profile";
import type { ClientInfo } from "../types";
import { Circle, Eraser, Square, ico } from "./Icon";

type Series = { key: string; label: string; color: string; get: (p: Point) => number | undefined };

const PAD_L = 60;
const PAD_R = 12;
const PAD_T = 8;
const PAD_B = 20;

function clock(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A round top for the y scale: 1, 2, 2.5 or 5 times a power of ten. */
function niceMax(v: number, floor: number) {
  const x = Math.max(v, floor);
  const p = 10 ** Math.floor(Math.log10(x));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= x) return m * p;
  return 10 * p;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, w };
}

/** One chart: lines, stacked areas or stacked bars over time, with a crosshair shared by every chart. */
function Chart({
  title,
  note,
  points,
  series,
  kind,
  floor,
  fmt,
  hover,
  setHover,
  extra,
}: {
  title: string;
  note?: string;
  points: Point[];
  series: Series[];
  kind: "line" | "area" | "bars";
  floor: number;
  fmt: (v: number) => string;
  hover: number | null;
  setHover: (i: number | null) => void;
  extra?: (p: Point) => string | null;
}) {
  const { ref, w } = useWidth();
  const h = 132;
  const pw = w - PAD_L - PAD_R;
  const ph = h - PAD_T - PAD_B;
  const t0 = points[0]?.at ?? 0;
  const t1 = points[points.length - 1]?.at ?? 1;
  const span = Math.max(1000, t1 - t0);
  const x = (at: number) => PAD_L + ((at - t0) / span) * pw;
  const stacked = kind !== "line";
  const tops = points.map((p) => {
    if (!stacked) return Math.max(0, ...series.map((s) => s.get(p) ?? 0));
    return series.reduce((n, s) => n + (s.get(p) ?? 0), 0);
  });
  const max = niceMax(Math.max(0, ...tops), floor);
  const y = (v: number) => PAD_T + ph - (v / max) * ph;
  const at = hover != null && hover < points.length ? hover : points.length - 1;
  const cur = points[at];

  // a path per series; a missing value breaks the line
  const paths = useMemo(() => {
    if (kind === "bars") return [];
    return series.map((s, si) => {
      let d = "";
      let fill = "";
      let run: { x: number; lo: number; hi: number }[] = [];
      const flush = () => {
        if (!run.length) return;
        d += run.map((r, i) => `${i ? "L" : "M"}${r.x.toFixed(1)},${y(r.hi).toFixed(1)}`).join("");
        if (kind === "area") {
          fill += run.map((r, i) => `${i ? "L" : "M"}${r.x.toFixed(1)},${y(r.hi).toFixed(1)}`).join("");
          fill += run
            .slice()
            .reverse()
            .map((r) => `L${r.x.toFixed(1)},${y(r.lo).toFixed(1)}`)
            .join("");
          fill += "Z";
        }
        run = [];
      };
      for (const p of points) {
        const v = s.get(p);
        if (v == null) {
          flush();
          continue;
        }
        const lo = kind === "area" ? series.slice(0, si).reduce((n, o) => n + (o.get(p) ?? 0), 0) : 0;
        run.push({ x: x(p.at), lo, hi: lo + v });
      }
      flush();
      return { s, d, fill };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, points.length, series, kind, max, w]);

  const barW = Math.max(1, Math.min(10, pw / Math.max(points.length, 1) - 1));
  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const at = t0 + ((e.clientX - r.left - PAD_L) / pw) * span;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(points[i].at - at) < Math.abs(points[best].at - at)) best = i;
    setHover(points.length ? best : null);
  };

  return (
    <section className="pf-card" aria-label={title}>
      <header className="pf-head">
        <h3>{title}</h3>
        {note && <span className="muted pf-note">{note}</span>}
        <span className="pf-read">
          {cur && hover != null && <span className="muted">{clock(cur.at - t0)}</span>}
          {series.map((s) => {
            const v = cur ? s.get(cur) : undefined;
            return (
              <span key={s.key} className="pf-key">
                {series.length > 1 && <span className="pf-sw" style={{ background: s.color }} aria-hidden="true" />}
                {series.length > 1 && <span className="muted">{s.label}</span>}
                <strong>{v == null ? "–" : fmt(v)}</strong>
              </span>
            );
          })}
          {cur && extra?.(cur) && <span className="muted">{extra(cur)}</span>}
        </span>
      </header>
      <div ref={ref} className="pf-plot">
        <svg
          width={w}
          height={h}
          tabIndex={0}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            // arrows walk the crosshair, Home and End jump to the ends, Escape lets go
            const n = points.length;
            if (!n) return;
            const i = hover ?? n - 1;
            const to = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
            if (e.key === "Escape") setHover(null);
            if (to == null) return;
            e.preventDefault();
            setHover(Math.max(0, Math.min(n - 1, to)));
          }}
          role="img"
          aria-label={`${title} over ${clock(span)}. Arrow keys move the readout.`}
        >
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line className="pf-grid" x1={PAD_L} x2={w - PAD_R} y1={y(max * f)} y2={y(max * f)} />
              <text className="pf-tick" x={PAD_L - 6} y={y(max * f) + 4} textAnchor="end">
                {fmt(max * f)}
              </text>
            </g>
          ))}
          {points.length > 1 && (
            <>
              <text className="pf-tick" x={PAD_L} y={h - 4}>
                0:00
              </text>
              <text className="pf-tick" x={w - PAD_R} y={h - 4} textAnchor="end">
                {clock(span)}
              </text>
            </>
          )}
          {kind === "bars" &&
            points.map((p, i) => {
              let base = 0;
              return series.map((s) => {
                const v = s.get(p);
                if (!v) return null;
                const top = base + v;
                const r = <rect key={`${i}:${s.key}`} x={x(p.at) - barW / 2} y={y(top)} width={barW} height={Math.max(1, y(base) - y(top) - (base ? 1 : 0))} rx={Math.min(2, barW / 2)} fill={s.color} />;
                base = top;
                return r;
              });
            })}
          {paths.map(({ s, d, fill }) => (
            <g key={s.key}>
              {fill && <path d={fill} fill={s.color} className="pf-fill" />}
              <path d={d} stroke={s.color} className="pf-line" />
            </g>
          ))}
          {hover != null && cur && (
            <g>
              <line className="pf-cross" x1={x(cur.at)} x2={x(cur.at)} y1={PAD_T} y2={PAD_T + ph} />
              {kind !== "bars" &&
                series.map((s, si) => {
                  const v = s.get(cur);
                  if (v == null) return null;
                  const lo = kind === "area" ? series.slice(0, si).reduce((n, o) => n + (o.get(cur) ?? 0), 0) : 0;
                  return <circle key={s.key} cx={x(cur.at)} cy={y(lo + v)} r={4} fill={s.color} className="pf-dot" />;
                })}
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}

const pct = (v: number) => `${v < 10 ? v.toFixed(1) : Math.round(v)}%`;
const mbf = (v: number) => (v >= 1024 ? `${(v / 1024).toFixed(2)} GB` : `${v < 10 ? v.toFixed(1) : Math.round(v)} MB`);
const int = (v: number) => String(Math.round(v));

function stats(points: Point[], get: (p: Point) => number | undefined) {
  const vals = points.map(get).filter((v): v is number => v != null);
  if (!vals.length) return null;
  return { now: vals[vals.length - 1], avg: vals.reduce((a, b) => a + b, 0) / vals.length, peak: Math.max(...vals) };
}

/** The app's CPU, memory, frames and threads over time, read from the device (not from the SDK). */
export function ProfilerPane({ client }: { client: ClientInfo }) {
  useVersion(`prof:${client.id}`);
  const [hover, setHover] = useState<number | null>(null);
  const r = recording(client.id);
  const points = r?.points ?? [];
  const running = !!r?.running;
  const last = points[points.length - 1];
  const android = client.os === "Android";
  const hasMem = points.some((p) => p.total != null);
  const hasFrames = points.some((p) => p.frames != null);
  const cores = r?.last?.cores;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  const cpu: Series[] = useMemo(() => [{ key: "cpu", label: "CPU", color: "var(--viz-1)", get: (p) => p.cpu }], []);
  const mem: Series[] = useMemo(
    () =>
      hasMem
        ? [
            { key: "java", label: "Java", color: "var(--viz-1)", get: (p) => p.java },
            { key: "native", label: "Native", color: "var(--viz-2)", get: (p) => p.native },
            { key: "graphics", label: "Graphics", color: "var(--viz-3)", get: (p) => p.graphics },
            { key: "other", label: "Code, stack, other", color: "var(--viz-4)", get: (p) => p.other },
          ]
        : [{ key: "rss", label: "Resident", color: "var(--viz-1)", get: (p) => p.rss }],
    [hasMem],
  );
  const frames: Series[] = useMemo(
    () => [
      { key: "smooth", label: "Smooth", color: "var(--viz-1)", get: (p) => (p.frames == null ? undefined : p.frames - (p.janky ?? 0)) },
      { key: "janky", label: "Janky", color: "var(--color-warn)", get: (p) => p.janky },
    ],
    [],
  );
  const threads: Series[] = useMemo(() => [{ key: "threads", label: "Threads", color: "var(--viz-1)", get: (p) => p.threads }], []);

  const rows = [
    { label: "CPU", s: stats(points, (p) => p.cpu), fmt: pct },
    { label: hasMem ? "Memory (PSS)" : "Memory (resident)", s: stats(points, (p) => (hasMem ? p.total : p.rss)), fmt: mbf },
    ...(hasMem ? [{ label: "Java heap", s: stats(points, (p) => p.java), fmt: mbf }, { label: "Native heap", s: stats(points, (p) => p.native), fmt: mbf }] : []),
    { label: "Threads", s: stats(points, (p) => p.threads), fmt: int },
    ...(hasFrames
      ? [
          { label: "Frames a second", s: stats(points, (p) => p.frames), fmt: int },
          { label: "Janky frames", s: stats(points, (p) => (p.frames ? ((p.janky ?? 0) / p.frames) * 100 : undefined)), fmt: pct },
        ]
      : []),
  ];

  return (
    <div className="pane">
      <div className="pane-bar">
        {running ? (
          <button type="button" className="btn" onClick={() => stopRecording(client.id)}>
            <Square {...ico} className="ico pf-stop" />
            Stop
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={() => startRecording(client.id)}>
            <Circle {...ico} />
            {points.length ? "Resume" : "Record"}
          </button>
        )}
        <button type="button" className="icon-btn" title="Clear" aria-label="Clear" disabled={!points.length} onClick={() => clearRecording(client.id)}>
          <Eraser {...ico} />
        </button>
        <span className="pf-state">
          {r?.error ? (
            <span className="pf-err">{r.error}</span>
          ) : running && last && !last.running ? (
            <span className="pf-err">{client.app} is not running</span>
          ) : running ? (
            <span className="muted">Recording for {clock(now - (r?.startedAt ?? now))}</span>
          ) : points.length ? (
            <span className="muted">Stopped</span>
          ) : null}
        </span>
        <span className="count">
          {points.length} sample{points.length === 1 ? "" : "s"}, the last {MAX_POINTS / 60} minutes kept
        </span>
      </div>
      {points.length === 0 ? (
        <div className="state">
          <div className="empty">
            <strong>Profile {client.app}</strong>
            <p>
              Records CPU, memory{android ? ", frames" : ""} and threads once a second, read from the {android ? "device with adb (/proc, dumpsys meminfo and gfxinfo)" : "simulator’s process"}. It keeps recording
              while you look at other panes. {android ? "Frame stats reset each second (dumpsys gfxinfo reset)." : ""}
            </p>
          </div>
        </div>
      ) : (
        <div className="pf-body">
          <table className="tbl pf-sum">
            <thead>
              <tr>
                <th />
                <th className="num">Now</th>
                <th className="num">Average</th>
                <th className="num">Peak</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.label}>
                  <td>{x.label}</td>
                  <td className="num">{x.s ? x.fmt(x.s.now) : "–"}</td>
                  <td className="num">{x.s ? x.fmt(x.s.avg) : "–"}</td>
                  <td className="num">{x.s ? x.fmt(x.s.peak) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Chart title="CPU" note={cores ? `share of all ${cores} core${cores === 1 ? "" : "s"}` : undefined} points={points} series={cpu} kind="area" floor={10} fmt={pct} hover={hover} setHover={setHover} />
          <Chart title="Memory" note={hasMem ? "proportional set size" : "resident size"} points={points} series={mem} kind="area" floor={16} fmt={mbf} hover={hover} setHover={setHover} />
          {hasFrames && (
            <Chart
              title="Frames"
              note="drawn each second"
              points={points}
              series={frames}
              kind="bars"
              floor={10}
              fmt={int}
              hover={hover}
              setHover={setHover}
              extra={(p) => (p.p90 != null && p.frames ? `90% under ${p.p90} ms` : null)}
            />
          )}
          <Chart title="Threads" points={points} series={threads} kind="line" floor={10} fmt={int} hover={hover} setHover={setHover} />
          <p className="muted pf-foot">For method traces and heap dumps, use Android Studio’s profiler or Instruments: they need a debugger attached, which quokka doesn’t do.</p>
        </div>
      )}
    </div>
  );
}
