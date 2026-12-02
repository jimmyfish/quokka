import { invoke } from "@tauri-apps/api/core";
import type { SavedProfile } from "./profile";
import type { ClientInfo, ConnRecord, DeviceInfo, HistoryEntry, Mock, ProfileSample, Recording, ServerStatus, Settings } from "../types";

export const api = {
  loadSettings: () => invoke<Settings>("load_settings"),
  saveSettings: (settings: Settings) => invoke<void>("save_settings", { settings }),
  configPath: () => invoke<string>("config_path"),
  writeTextFile: (path: string, contents: string) => invoke<void>("write_text_file", { path, contents }),
  writeBinaryFile: (path: string, base64: string) => invoke<void>("write_binary_file", { path, base64 }),
  serverStatus: () => invoke<ServerStatus>("server_status"),
  listDevices: () => invoke<DeviceInfo[]>("list_devices"),
  listClients: () => invoke<ClientInfo[]>("list_clients"),
  connectionLog: () => invoke<ConnRecord[]>("connection_log"),
  screenshot: (serial: string) => invoke<string>("screenshot", { serial }),
  /** the screen's accessibility tree from `uiautomator dump` (XML); Android through adb, any app */
  uiDump: (serial: string) => invoke<string>("ui_dump", { serial }),
  startRecording: (serial: string) => invoke<void>("start_recording", { serial }),
  stopRecording: (serial: string) => invoke<Recording>("stop_recording", { serial }),
  cancelRecording: (serial: string) => invoke<void>("cancel_recording", { serial }),
  /** the video's bytes, for the review dialog's player */
  readRecording: (path: string) => invoke<ArrayBuffer>("read_recording", { path }),
  saveRecording: (path: string, dest: string) => invoke<void>("save_recording", { path, dest }),
  discardRecording: (path: string) => invoke<void>("discard_recording", { path }),
  /** Show in Finder, for a file saveRecording wrote */
  revealRecording: (path: string) => invoke<void>("reveal_recording", { path }),
  /** writes the screenshot dialog's PNG; the path can then be shown with revealRecording */
  saveScreenshot: (dest: string, base64: string) => invoke<void>("save_screenshot", { dest, base64 }),
  /** false once a file saveRecording or saveScreenshot wrote has been deleted or moved */
  savedFileExists: (path: string) => invoke<boolean>("saved_file_exists", { path }),
  clearDeviceLogs: (serial: string) => invoke<void>("clear_device_logs", { serial }),
  /** the device's Developer options overlays (`overdraw`, `gpuBars`, `layoutBounds`): which are on */
  debugOverlays: (serial: string) => invoke<Record<string, boolean>>("debug_overlays", { serial }),
  setDebugOverlay: (serial: string, name: string, on: boolean) => invoke<Record<string, boolean>>("set_debug_overlay", { serial, name, on }),
  resetCertificates: () => invoke<ServerStatus>("reset_certificates"),
  /** a raw SDK call (`getPlugins`, `execute`, `isMethodSupported`) */
  call: <T = unknown>(client: string, method: string, params?: unknown, timeoutMs?: number) =>
    invoke<T>("client_call", { client, method, params: params ?? null, timeoutMs: timeoutMs ?? null }),
  /** fire and forget (`init`, `deinit`) */
  send: (client: string, method: string, params?: unknown) => invoke<void>("client_send", { client, method, params: params ?? null }),
  historyAppend: (app: string, entry: HistoryEntry) => invoke<void>("history_append", { app, entry }),
  historyLoad: (app: string) => invoke<HistoryEntry[]>("history_load", { app }),
  historyClear: (app: string) => invoke<void>("history_clear", { app }),
  mocksLoad: (app: string) => invoke<Mock[]>("mocks_load", { app }),
  mocksSave: (app: string, mocks: Mock[]) => invoke<void>("mocks_save", { app, mocks }),
  profilesSave: (app: string, profile: SavedProfile) => invoke<void>("profiles_save", { app, profile }),
  profilesList: (app: string) => invoke<SavedProfile[]>("profiles_list", { app }),
  profilesLoad: (app: string, id: string) => invoke<SavedProfile>("profiles_load", { app, id }),
  profilesDelete: (app: string, id: string) => invoke<void>("profiles_delete", { app, id }),
  profileSample: (client: string, memory: boolean, frames: boolean) => invoke<ProfileSample>("profile_sample", { client, memory, frames }),
};

/** Where an app's history and mocks are kept: its OS and id, so they outlive connections and restarts. */
export function appKey(c: Pick<ClientInfo, "os" | "app" | "appId">): string {
  return `${c.os}-${c.appId || c.app}`;
}

/** A plugin method on the app: `execute {api, method, params}`, answered with the plugin's `success`. */
export function pluginCall<T = unknown>(client: string, plugin: string, method: string, params?: unknown, timeoutMs?: number): Promise<T> {
  return api.call<T>(client, "execute", { api: plugin, method, params: params ?? {} }, timeoutMs);
}

/** An error from Rust or from the app, as one line. */
export function errText(e: unknown): string {
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}
