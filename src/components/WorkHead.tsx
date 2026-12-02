import "./WorkHead.css";
import { useEffect, useState } from "react";
import { useStore } from "../store";
import { api, errText } from "../lib/api";
import { pluginMeta } from "../lib/plugins";
import type { ClientInfo, DeviceInfo } from "../types";
import { ANDROID_LIMIT_S, canRecord, clock, startRec, stopRec, useRec, type LiveRec } from "../lib/screenrec";
import { Camera, Square, Video, ico } from "./Icon";

/** While recording: the stop control is the clock. Android shows its 3:00 limit, and warns in the last 15 seconds. */
function RecPill({ live }: { live: LiveRec }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, []);
  if (live.phase === "finishing") {
    return (
      <button type="button" className="wh-rec" disabled aria-busy="true">
        <span className="spinner wh-spin" />
        <span className="wh-rec-act">Finishing video…</span>
      </button>
    );
  }
  const secs = Math.max(0, Math.floor((now - live.startedAt) / 1000));
  const near = live.android && secs >= ANDROID_LIMIT_S - 15;
  return (
    <button
      type="button"
      className="wh-rec"
      data-near={near || undefined}
      title={near ? "Android stops recording at 3:00" : "Stop recording"}
      aria-label={`Stop recording, ${clock(secs)} recorded`}
      onClick={() => void stopRec()}
    >
      <Square {...ico} className="ico wh-stop" />
      <span className="wh-rec-time">{clock(secs)}</span>
      {live.android && <span className="wh-rec-cap">/ {clock(ANDROID_LIMIT_S)}</span>}
      <span className="wh-rec-act">Stop</span>
    </button>
  );
}

/** The head of the work area: what is open, on which device, and the device's screenshot and record buttons. */
export function WorkHead({ device, client, plugin }: { device?: DeviceInfo; client?: ClientInfo; plugin?: string }) {
  const sel = useStore((s) => s.selection);
  const dev = useStore((s) => device ?? s.devices.find((d) => d.serial === client?.deviceId));
  const [busy, setBusy] = useState(false);
  const live = useRec((s) => s.live);
  const mine = !!dev && live?.serial === dev.serial;
  const devTitle = { logs: "Logs", crashes: "Crashes", automator: "UI Automator" } as const;
  const title = client && plugin ? pluginMeta(plugin).title : sel?.kind === "device" ? devTitle[sel.plugin] : "Logs";
  const canShoot = dev && dev.kind !== "dummy" && (dev.state === "device" || dev.state === "connected");

  const shoot = async () => {
    if (!dev) return;
    setBusy(true);
    try {
      const data = await api.screenshot(dev.serial);
      useStore.getState().openModal({ kind: "screenshot", serial: dev.serial, title: dev.title, app: client?.app, at: Date.now(), data });
    } catch (e) {
      useStore.getState().flash(errText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <header className="work-head">
      <h1>{title}</h1>
      <span className="wh-where">
        {client ? (
          <>
            <strong>{client.app}</strong>
            {client.appId && client.appId !== client.app && <span className="muted"> {client.appId}</span>}
            <span className="muted"> on {client.device}</span>
          </>
        ) : (
          <span className="muted">
            {dev?.title} · {dev?.serial}
          </span>
        )}
      </span>
      <div className="wh-tools">
        {canShoot && (
          <button type="button" className="icon-btn" title="Screenshot" aria-label="Screenshot" aria-busy={busy} disabled={busy || (mine && live?.phase === "finishing")} onClick={() => void shoot()}>
            {busy ? <span className="spinner wh-spin" /> : <Camera {...ico} />}
          </button>
        )}
        {dev && canRecord(dev) &&
          (mine && live && live.phase !== "starting" ? (
            <RecPill live={live} />
          ) : (
            <button
              type="button"
              className="icon-btn"
              title={live && !mine ? `Recording ${live.title}` : "Record screen"}
              aria-label="Record screen"
              aria-busy={mine || undefined}
              disabled={!!live}
              onClick={() => void startRec(dev, client?.app)}
            >
              {mine ? <span className="spinner wh-spin" /> : <Video {...ico} />}
            </button>
          ))}
      </div>
    </header>
  );
}
