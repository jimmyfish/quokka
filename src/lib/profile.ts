// The profiler's recording: a sample a second while it runs, kept outside React so it keeps recording when
// another pane is open. Samples are turned into points (CPU %, memory, threads, frames) as they arrive.
// Each recording is also saved per app (appdata.rs, `profiles/`): on stop, every SAVE_EVERY samples while it runs,
// and before it is cleared, so the History tab can open it after a reconnect or a restart.

import { api, appKey, errText } from "./api";
import { touch } from "./data";
import type { ClientInfo, ProfileSample } from "../types";

export const MAX_POINTS = 600; // ten minutes at one a second
const INTERVAL = 1000;
const SAVE_EVERY = 30;
/** appdata.rs PROFILES_MAX */
export const PROFILES_MAX = 50;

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

/** Who a recording is of: kept with it, so it can be saved after the app has gone. */
export type ProfileMeta = Pick<ClientInfo, "app" | "appId" | "os" | "device">;

/** A saved recording. The list (profiles_list) leaves out `points`. */
export interface SavedProfile extends ProfileMeta {
  id: string;
  appId: string | null;
  cores: number | null;
  startedAt: number;
  endedAt: number;
  samples: number;
  avgCpu: number | null;
  peakCpu: number | null;
  /** MB: PSS where there is one, resident size otherwise */
  peakMem: number | null;
  points?: Point[];
}

export interface Recording {
  running: boolean;
  meta: ProfileMeta;
  key: string;
  /** the saved recording's id: when its first sample was asked for */
  id: string;
  /** samples since the last save */
  unsaved: number;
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
    if (++r.unsaved >= SAVE_EVERY) persist(r);
  } catch (e) {
    r.error = errText(e);
    if (/no longer connected|device is gone/.test(r.error)) {
      r.running = false;
      persist(r);
    }
  } finally {
    r.busy = false;
    touch(`prof:${client}`);
  }
  if (r.running) r.timer = window.setTimeout(() => void tick(client), Math.max(0, INTERVAL - (Date.now() - t0)));
}

export function startRecording(c: ClientInfo) {
  const client = c.id;
  let r = recs.get(client);
  if (r?.running) return;
  const meta: ProfileMeta = { app: c.app, appId: c.appId ?? null, os: c.os, device: c.device };
  if (!r) recs.set(client, (r = { running: true, meta, key: appKey(c), id: "", unsaved: 0, points: [], error: null, startedAt: Date.now(), timer: 0, busy: false }));
  r.running = true;
  r.error = null;
  r.last = undefined;
  if (!r.points.length) {
    r.startedAt = Date.now();
    r.id = String(r.startedAt);
  }
  touch(`prof:${client}`);
  touch("prof:any");
  void tick(client);
}

export function stopRecording(client: string) {
  const r = recs.get(client);
  if (!r) return;
  r.running = false;
  window.clearTimeout(r.timer);
  persist(r);
  touch(`prof:${client}`);
  touch("prof:any");
}

export function clearRecording(client: string) {
  const r = recs.get(client);
  if (!r) return;
  persist(r);
  r.points = [];
  r.last = undefined;
  r.startedAt = Date.now();
  r.id = String(r.startedAt);
  touch(`prof:${client}`);
}

/** Now, average and peak of one measure over a recording; null when no point has it. */
export function pointStats(points: Point[], get: (p: Point) => number | undefined) {
  const vals = points.map(get).filter((v): v is number => v != null);
  if (!vals.length) return null;
  return { now: vals[vals.length - 1], avg: vals.reduce((a, b) => a + b, 0) / vals.length, peak: Math.max(...vals) };
}

const saved = new Map<string, SavedProfile[]>();
const listing = new Map<string, Promise<void>>();

/** An app's saved recordings, newest first, without their samples; undefined until loaded. */
export function savedProfiles(key: string): SavedProfile[] | undefined {
  return saved.get(key);
}

export function loadProfiles(key: string): Promise<void> {
  let p = listing.get(key);
  if (p) return p;
  p = api
    .profilesList(key)
    .catch(() => [] as SavedProfile[])
    .then((list) => {
      saved.set(key, list);
      touch(`profs:${key}`);
    });
  listing.set(key, p);
  return p;
}

/** Writes the recording to disk and to the loaded list. A recording of fewer than two samples isn't kept. */
function persist(r: Recording) {
  r.unsaved = 0;
  if (r.points.length < 2 || !r.id) return;
  const points = r.points.slice();
  const cpu = pointStats(points, (p) => p.cpu);
  const mem = pointStats(points, (p) => p.total ?? p.rss);
  const prof: SavedProfile = {
    id: r.id,
    ...r.meta,
    appId: r.meta.appId ?? null,
    cores: r.last?.cores ?? null,
    startedAt: points[0].at,
    endedAt: points[points.length - 1].at,
    samples: points.length,
    avgCpu: cpu?.avg ?? null,
    peakCpu: cpu?.peak ?? null,
    peakMem: mem?.peak ?? null,
  };
  const list = saved.get(r.key);
  if (list) {
    const rest = list.filter((x) => x.id !== prof.id);
    saved.set(r.key, [prof, ...rest].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, PROFILES_MAX));
    touch(`profs:${r.key}`);
  }
  void api.profilesSave(r.key, { ...prof, points }).catch(() => {});
}

export function loadProfile(key: string, id: string): Promise<SavedProfile> {
  return api.profilesLoad(key, id);
}

export async function deleteProfile(key: string, id: string) {
  await api.profilesDelete(key, id);
  const list = saved.get(key);
  if (list) saved.set(key, list.filter((x) => x.id !== id));
  // the live recording with this id starts a new one when it is saved next, so it doesn't come back
  for (const r of recs.values()) if (r.key === key && r.id === id) r.id = String(Date.now());
  touch(`profs:${key}`);
}

const COLUMNS: (keyof Point)[] = ["cpu", "total", "java", "native", "graphics", "other", "rss", "threads", "frames", "janky", "p90"];
const HEADERS: Record<string, string> = {
  cpu: "cpu_pct",
  total: "pss_mb",
  java: "java_mb",
  native: "native_mb",
  graphics: "graphics_mb",
  other: "other_mb",
  rss: "rss_mb",
  threads: "threads",
  frames: "frames",
  janky: "janky_frames",
  p90: "p90_frame_ms",
};

const round = (v: number | undefined) => (v == null ? "" : String(Math.round(v * 100) / 100));

/** The recording as CSV: one row a sample, the time as ISO and as seconds since the first sample. */
export function recordingCsv(points: Point[]): string {
  const t0 = points[0]?.at ?? 0;
  const head = ["time", "elapsed_s", "running", ...COLUMNS.map((k) => HEADERS[k])].join(",");
  const rows = points.map((p) => [new Date(p.at).toISOString(), ((p.at - t0) / 1000).toFixed(1), p.running ? 1 : 0, ...COLUMNS.map((k) => round(p[k] as number | undefined))].join(","));
  return [head, ...rows].join("\n") + "\n";
}

/** The recording as JSON, with the app and device it came from. */
export function recordingJson(points: Point[], client: ProfileMeta, cores: number | null): string {
  return JSON.stringify(
    {
      app: client.app,
      appId: client.appId ?? null,
      os: client.os,
      device: client.device,
      cores,
      exportedAt: new Date().toISOString(),
      units: { cpu: "% of all cores", memory: "MB", p90: "ms" },
      points,
    },
    null,
    2,
  );
}

// Dev only: a hot swap would leave the old timers running next to the new ones. Reload the page instead.
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
