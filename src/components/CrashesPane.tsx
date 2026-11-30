import "./CrashesPane.css";
import { useState } from "react";
import { deviceCrashes, useVersion, touch } from "../lib/data";
import { useStore } from "../store";
import { Copy, Eraser, ico } from "./Icon";

/** Crashes on a device: Android's from logcat (AndroidRuntime / fatal lines), and any app's own crash reports. */
export function CrashesPane({ serial }: { serial: string }) {
  useVersion(`crash:${serial}`);
  const list = deviceCrashes(serial);
  const [pickedId, setPickedId] = useState<string | null>(list[0]?.id ?? null);
  const picked = list.find((c) => c.id === pickedId) ?? list[0];

  if (!list.length)
    return (
      <div className="state">
        <div className="empty">
          <strong>No crashes</strong>
          <p>A crash on this device shows up here while quokka is open. Android crashes come from logcat. Others come from the app's Crash Reporter plugin.</p>
        </div>
      </div>
    );

  return (
    <div className="pane">
      <div className="pane-bar">
        <span className="count cr-count">
          {list.length} crash{list.length > 1 ? "es" : ""}
        </span>
        <button
          type="button"
          className="icon-btn"
          title="Clear"
          aria-label="Clear"
          onClick={() => {
            list.length = 0;
            touch(`crash:${serial}`);
          }}
        >
          <Eraser {...ico} />
        </button>
      </div>
      <div className="split cr-split">
        <ul className="cr-list">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" aria-current={c.id === picked?.id ? "true" : undefined} onClick={() => setPickedId(c.id)}>
                <strong>{c.name}</strong>
                <span className="muted">{c.reason}</span>
                <span className="cr-when">
                  {c.app ? `${c.app} · ` : ""}
                  {new Date(c.at).toLocaleTimeString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {picked && (
          <div className="detail">
            <div className="detail-head">
              <span className="title">{picked.name}</span>
              <button
                type="button"
                className="icon-btn"
                title="Copy stack trace"
                aria-label="Copy stack trace"
                onClick={() => void navigator.clipboard.writeText(picked.callstack).then(() => useStore.getState().flash("Copied"))}
              >
                <Copy {...ico} />
              </button>
            </div>
            <div className="detail-body">
              <h4>Reason</h4>
              <p className="selectable">{picked.reason || "Unknown"}</p>
              <h4>Stack trace</h4>
              <pre className="code">{picked.callstack || "No stack trace"}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
