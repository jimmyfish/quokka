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
  // the frontend's own (passed through by Rust)
  theme?: "auto" | "light" | "dark";
  sidebarWidth?: number;
  compact?: boolean;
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

/** What the sidebar can select. */
export type Selection =
  | { kind: "device"; serial: string; plugin: "logs" | "crashes" }
  | { kind: "client"; client: string; plugin: string }
  | { kind: "connections" }
  | null;
