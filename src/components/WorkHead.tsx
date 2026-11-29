import "./WorkHead.css";
import { useState } from "react";
import { useStore } from "../store";
import { api, errText } from "../lib/api";
import { pluginMeta } from "../lib/plugins";
import type { ClientInfo, DeviceInfo } from "../types";
import { Camera, ico } from "./Icon";

/** The head of the work area: what is open, on which device, and the device's screenshot button. */
export function WorkHead({ device, client, plugin }: { device?: DeviceInfo; client?: ClientInfo; plugin?: string }) {
  const sel = useStore((s) => s.selection);
  const dev = useStore((s) => device ?? s.devices.find((d) => d.serial === client?.deviceId));
  const [busy, setBusy] = useState(false);
  const title = client && plugin ? pluginMeta(plugin).title : sel?.kind === "device" && sel.plugin === "crashes" ? "Crashes" : "Logs";
  const canShoot = dev && dev.kind !== "dummy" && (dev.state === "device" || dev.state === "connected");

  const shoot = async () => {
    if (!dev) return;
    setBusy(true);
    try {
      const data = await api.screenshot(dev.serial);
      useStore.getState().openModal({ kind: "screenshot", serial: dev.serial, data });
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
          <button type="button" className="icon-btn" title="Screenshot" aria-label="Screenshot" aria-busy={busy} disabled={busy} onClick={() => void shoot()}>
            {busy ? <span className="spinner wh-spin" /> : <Camera {...ico} />}
          </button>
        )}
      </div>
    </header>
  );
}
