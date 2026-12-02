// What Rust sends (src-tauri/src/core.rs), camelCased.

export interface DeviceInfo {
  serial: string;
  title: string;
  os: string;
  /** "emulator" | "physical" | "simulator" | "dummy" (known only through an app that connected) */
  kind: string;
  /** adb's state for Android ("device", "unauthorized", "offline"); "connected" otherwise */
  state: string;
  detail: string;
}

export interface ClientInfo {
  id: string;
  app: string;
  appId?: string | null;
  os: string;
  device: string;
  deviceId: string;
  sdkVersion?: number | null;
  medium: string;
  plugins: string[];
  backgroundPlugins: string[];
  ready: boolean;
  connectedAt: number;
}

export interface ConnRecord {
  time: number;
  level: "info" | "warning" | "error";
  app: string;
  device: string;
  os: string;
  message: string;
}

export type LogLevel = "verbose" | "debug" | "info" | "warn" | "error" | "fatal" | "unknown";

export interface LogEntry {
  serial: string;
  /** the device's own timestamp text */
  date: string;
  /** when quokka received it, ms */
  at: number;
  pid: number;
  tid: number;
  level: LogLevel;
  tag: string;
  message: string;
  /** arrival order, set by the frontend */
  n?: number;
}

export interface ClientMessage {
  client: string;
  api: string;
  method: string;
  params: unknown;
  at: number;
  bytes: number;
}

export interface ServerStatus {
  insecurePort: number;
  securePort: number;
  listening: boolean;
  errors: string[];
  certsDir: string;
  caExpires: number;
  adb?: string | null;
  adbError?: string | null;
  xcrun: boolean;
}

export interface Settings {
  insecurePort: number;
  securePort: number;
  enableAndroid: boolean;
  enableIos: boolean;
  adbPath: string;
  /** responses kept per app in its history; Rust trims the file to it */
  historyLimit: number;
  // the frontend's own (passed through by Rust)
  theme?: "auto" | "light" | "dark";
  /** colour scheme ids (lib/themes.ts) for the light and the dark look */
  lightScheme?: string;
  darkScheme?: string;
  /** font families picked in Settings; empty keeps the CSS defaults */
  fontUi?: string;
  fontTable?: string;
  fontMono?: string;
  fontSizeUi?: number;
  fontSizeTable?: number;
  fontSizeCode?: number;
  /** false: no update check when quokka opens (Settings > Updates); unset means on */
  autoUpdateCheck?: boolean;
  sidebarWidth?: number;
  /** ⌘\ hides the devices sidebar; the rail stays */
  sidebarHidden?: boolean;
  /** ⇧⌘L: every list and detail split puts its detail below the list instead of beside it */
  detailBottom?: boolean;
  /** the network detail's Wrap headers toggle: false keeps each header on one line and scrolls sideways; unset means on */
  wrapHeaders?: boolean;
  /** the network detail's Wrap body toggle: false keeps every line whole and scrolls sideways; unset means on */
  wrapBody?: boolean;
  /** the UI Automator / UI Debugger Attributes JSON's Wrap toggle: false keeps every line whole and scrolls sideways; unset means on */
  wrapAttrs?: boolean;
  compact?: boolean;
  /** where the recording dialog's Save video writes: the OS folder for videos, the desktop or downloads */
  recordFolder?: RecordFolder;
  /** where the screenshot dialog's Save PNG writes: the OS pictures folder, the desktop or downloads */
  shotFolder?: ShotFolder;
  [k: string]: unknown;
}

export interface Crash {
  id: string;
  serial: string;
  client?: string;
  app?: string;
  name: string;
  reason: string;
  callstack: string;
  at: number;
  date?: string;
}

export interface Header {
  key: string;
  value: string;
}

/** A finished response, kept on disk (the last 200 per app) to compare with later ones. */
export interface HistoryEntry {
  id: string;
  at: number;
  method: string;
  url: string;
  status: number;
  reason?: string;
  ms?: number;
  requestHeaders: Header[];
  requestData?: string | null;
  responseHeaders: Header[];
  responseData?: string | null;
  isMock?: boolean;
}

/** A response the app gets instead of the server's (the Network plugin's `mockResponses`). */
export interface Mock {
  id: string;
  enabled: boolean;
  method: string;
  /** matches every request whose URL contains this */
  url: string;
  status: number;
  headers: Header[];
  body: string;
  updatedAt: number;
}

/** profile.rs Sample */
export interface ProfileSample {
  at: number;
  pid?: number | null;
  cpuProcMs?: number | null;
  cpuTotalMs?: number | null;
  cores?: number | null;
  threads?: number | null;
  rssKb?: number | null;
  mem?: { total: number; java: number; native: number; graphics: number; code: number; stack: number; privateOther: number; system: number } | null;
  frames?: { total: number; janky: number; p50?: number | null; p90?: number | null; p99?: number | null } | null;
}

/** What the sidebar can select. */
export type Selection =
  | { kind: "device"; serial: string; plugin: "logs" | "crashes" | "automator" }
  | { kind: "client"; client: string; plugin: string }
  | { kind: "connections" }
  | null;

export type RecordFolder = "video" | "desktop" | "download";
export type ShotFolder = "picture" | "desktop" | "download";

/** A finished screen recording, waiting in quokka's temp folder for the review dialog. */
export interface Recording {
  path: string;
  bytes: number;
  ms: number;
  /** "mp4" (Android) or "mov" (iOS simulator) */
  ext: string;
  /** Android's screenrecord stopped at its 3-minute limit */
  capped: boolean;
}
