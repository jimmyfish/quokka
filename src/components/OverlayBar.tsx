import "./OverlayBar.css";
import { useEffect, useState } from "react";
import { api, errText } from "../lib/api";

// The device-wide Developer options overlays, switched through adb: shown above the UI Debugger's snapshot and
// under the Layout Inspector's pane bar, for Android apps. They need no plugin in the app.

const OVERLAYS = [
  { name: "overdraw", label: "Overdraw", hint: "Debug GPU overdraw: tints each pixel by how many times it was drawn in a frame" },
  { name: "gpuBars", label: "GPU bars", hint: "Profile GPU rendering: a bar per frame, against the 16 ms line" },
  { name: "layoutBounds", label: "Bounds", hint: "Show layout bounds: clip bounds and margins of every view" },
];

/** Toggles for the device-wide overlays. They stay on after quokka closes, as Developer options do. */
export function OverlayBar({ serial }: { serial: string }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    api.debugOverlays(serial).then(
      (o) => live && (setOn(o), setErr(null)),
      (e) => live && setErr(errText(e)),
    );
    return () => {
      live = false;
    };
  }, [serial]);
  const toggle = async (name: string) => {
    setBusy(true);
    try {
      setOn(await api.setDebugOverlay(serial, name, !on[name]));
      setErr(null);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pane-bar ui-ovl">
      <span className="ui-ovl-label">Device overlays</span>
      <div className="seg" role="group" aria-label="Device overlays">
        {OVERLAYS.map((o) => (
          <button key={o.name} type="button" aria-pressed={!!on[o.name]} disabled={busy} title={o.hint} onClick={() => toggle(o.name)}>
            {o.label}
          </button>
        ))}
      </div>
      {err && (
        <span className="ui-err ui-ovl-err" title={err}>
          {err}
        </span>
      )}
    </div>
  );
}
