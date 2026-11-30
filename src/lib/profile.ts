// The profiler's recording: a sample a second while it runs, kept outside React so it keeps recording when
// another pane is open. Samples are turned into points (CPU %, memory, threads, frames) as they arrive.

import { api, errText } from "./api";
import { touch } from "./data";
import type { ProfileSample } from "../types";

export const MAX_POINTS = 600; // ten minutes at one a second
const INTERVAL = 1000;

export interface Point {
  at: number;
  running: boolean;
  /** share of the whole device's CPU, 0..100 */
  cpu?: number;
  threads?: number;
  /** MB */
  total?: number;
  java?: number;
  native?: number;
  graphics?: number;
  other?: number;
  rss?: number;
  /** frames drawn since the previous point, and how many of them were janky */
  frames?: number;
  janky?: number;
  p90?: number;
}

export interface Recording {
  running: boolean;
  points: Point[];
  error: string | null;
  startedAt: number;
  last?: ProfileSample;
  timer: number;
  busy: boolean;
}

const recs = new Map<string, Recording>();

export function recording(client: string): Recording | undefined {
  return recs.get(client);
}

const mb = (kb?: number | null) => (kb == null ? undefined : kb / 1024);

function toPoint(prev: ProfileSample | undefined, s: ProfileSample): Point {
  const p: Point = { at: s.at, running: s.pid != null };
  if (s.pid == null) return p;
  if (prev?.pid === s.pid && prev.cpuProcMs != null && s.cpuProcMs != null && prev.cpuTotalMs != null && s.cpuTotalMs != null) {
    const dt = s.cpuTotalMs - prev.cpuTotalMs;
    if (dt > 0) p.cpu = Math.max(0, Math.min(100, ((s.cpuProcMs - prev.cpuProcMs) / dt) * 100));
  }
  p.threads = s.threads ?? undefined;
  p.rss = mb(s.rssKb);
  if (s.mem) {
    p.total = mb(s.mem.total);
    p.java = mb(s.mem.java);
    p.native = mb(s.mem.native);
    p.graphics = mb(s.mem.graphics);
    p.other = mb(s.mem.code + s.mem.stack + s.mem.privateOther + s.mem.system);
  }
  // the first reading covers everything since the last reset, not one second
  if (s.frames && prev?.pid === s.pid) {
    p.frames = s.frames.total;
    p.janky = s.frames.janky;
    p.p90 = s.frames.p90 ?? undefined;
  }
  return p;
}

async function tick(client: string) {
  const r = recs.get(client);
  if (!r?.running || r.busy) return;
  r.busy = true;
  const t0 = Date.now();
  try {
    const s = await api.profileSample(client, true, true);
    if (!r.running) return;
    r.points.push(toPoint(r.last, s));
    if (r.points.length > MAX_POINTS) r.points.splice(0, r.points.length - MAX_POINTS);
    r.last = s;
    r.error = null;
  } catch (e) {
    r.error = errText(e);
    if (/no longer connected|device is gone/.test(r.error)) r.running = false;
  } finally {
    r.busy = false;
    touch(`prof:${client}`);
  }
  if (r.running) r.timer = window.setTimeout(() => void tick(client), Math.max(0, INTERVAL - (Date.now() - t0)));
}

export function startRecording(client: string) {
  let r = recs.get(client);
  if (r?.running) return;
  if (!r) recs.set(client, (r = { running: true, points: [], error: null, startedAt: Date.now(), timer: 0, busy: false }));
  r.running = true;
  r.error = null;
  r.last = undefined;
  if (!r.points.length) r.startedAt = Date.now();
  touch(`prof:${client}`);
  touch("prof:any");
  void tick(client);
}

export function stopRecording(client: string) {
  const r = recs.get(client);
  if (!r) return;
  r.running = false;
  window.clearTimeout(r.timer);
  touch(`prof:${client}`);
  touch("prof:any");
}

export function clearRecording(client: string) {
  const r = recs.get(client);
  if (!r) return;
  r.points = [];
  r.last = undefined;
  r.startedAt = Date.now();
  touch(`prof:${client}`);
}

// Dev only: a hot swap would leave the old timers running next to the new ones. Reload the page instead.
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
