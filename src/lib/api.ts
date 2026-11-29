import { invoke } from "@tauri-apps/api/core";
import type { ClientInfo, ConnRecord, DeviceInfo, ServerStatus, Settings } from "../types";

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
  clearDeviceLogs: (serial: string) => invoke<void>("clear_device_logs", { serial }),
  resetCertificates: () => invoke<ServerStatus>("reset_certificates"),
  /** a raw SDK call (`getPlugins`, `execute`, `isMethodSupported`) */
  call: <T = unknown>(client: string, method: string, params?: unknown, timeoutMs?: number) =>
    invoke<T>("client_call", { client, method, params: params ?? null, timeoutMs: timeoutMs ?? null }),
  /** fire and forget (`init`, `deinit`) */
  send: (client: string, method: string, params?: unknown) => invoke<void>("client_send", { client, method, params: params ?? null }),
};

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
