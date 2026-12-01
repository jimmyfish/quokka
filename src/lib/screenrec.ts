import { create } from "zustand";
import { api, errText } from "./api";
import { useStore } from "../store";
import type { DeviceInfo } from "../types";

/** Android's screenrecord stops by itself after this many seconds; iOS simulators have no limit. */
export const ANDROID_LIMIT_S = 180;

export interface LiveRec {
  serial: string;
  title: string;
  app?: string;
  android: boolean;
  phase: "starting" | "recording" | "finishing";
  /** Date.now() when the recorder was running */
  startedAt: number;
}

/** One recording at a time, across all devices. */
export const useRec = create<{ live: LiveRec | null }>(() => ({ live: null }));

let watch = 0;
const set = (live: LiveRec | null) => useRec.setState({ live });
const usable = (d?: DeviceInfo) => !!d && (d.state === "device" || d.state === "connected");

export function canRecord(d?: DeviceInfo): boolean {
  if (!d || !usable(d)) return false;
  return (d.os === "Android" && (d.kind === "emulator" || d.kind === "physical")) || (d.os === "iOS" && d.kind === "simulator");
}

export async function startRec(d: DeviceInfo, app?: string) {
  if (useRec.getState().live) return;
  set({ serial: d.serial, title: d.title, app, android: d.os === "Android", phase: "starting", startedAt: Date.now() });
  try {
    await api.startRecording(d.serial);
  } catch (e) {
    set(null);
    useStore.getState().flash(errText(e));
    return;
  }
  const live = useRec.getState().live;
  if (!live) return;
  set({ ...live, phase: "recording", startedAt: Date.now() });
  window.clearInterval(watch);
  watch = window.setInterval(tick, 500);
}

/** Runs while recording: the device went away, or Android reached its limit. */
function tick() {
  const live = useRec.getState().live;
  if (!live || live.phase !== "recording") return;
  const dev = useStore.getState().devices.find((d) => d.serial === live.serial);
  if (!usable(dev)) {
    window.clearInterval(watch);
    set(null);
    void api.cancelRecording(live.serial).catch(() => {});
    useStore.getState().flash(`Recording lost: ${live.title} disconnected`);
    return;
  }
  if (live.android && Date.now() - live.startedAt >= ANDROID_LIMIT_S * 1000) void stopRec();
}

export async function stopRec() {
  const live = useRec.getState().live;
  if (!live || live.phase !== "recording") return;
  window.clearInterval(watch);
  set({ ...live, phase: "finishing" });
  try {
    const rec = await api.stopRecording(live.serial);
    useStore.getState().openModal({ kind: "recording", title: live.title, app: live.app, at: live.startedAt, rec });
  } catch (e) {
    useStore.getState().flash(errText(e));
  } finally {
    set(null);
  }
}

/** 42 → "0:42" */
export const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`;
