import "./ServerCard.css";
import { useRef } from "react";
import { useStore } from "../store";
import { CircleAlert, CircleCheck, Radio, TriangleAlert, ico, icoLg } from "./Icon";

type Level = "ok" | "warn" | "err";

function Line({ level, text, v, why }: { level: Level; text: string; v?: string; why?: string | null }) {
  return (
    <li className={level}>
      {level === "ok" ? <CircleCheck {...ico} /> : level === "warn" ? <TriangleAlert {...ico} /> : <CircleAlert {...ico} />}
      <span>
        {text}
        {why && <span className="why">{why}</span>}
      </span>
      {v && <span className="v">{v}</span>}
    </li>
  );
}

const since = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/**
 * The server's state at the rail's foot: radio waves while both ports listen, an alert when one could not open.
 * Clicking it opens a card with what is there (ports, adb, simulators, connected apps). The card is a native
 * popover: Escape and a click outside close it without any script.
 */
export function ServerCard() {
  const status = useStore((s) => s.status);
  const clients = useStore((s) => s.clients);
  const devices = useStore((s) => s.devices);
  const settings = useStore((s) => s.settings);
  const pop = useRef<HTMLDivElement>(null);

  const err = !!status && (status.errors.length > 0 || !status.listening);
  // bind errors read "Port 9088: …" (server.rs), so each port's line can carry its own reason
  const portErr = (p: number) => status?.errors.find((e) => e.startsWith(`Port ${p}:`));
  const otherErrs = status?.errors.filter((e) => !e.startsWith("Port ")) ?? [];
  const android = devices.filter((d) => d.os === "Android" && d.kind !== "dummy").length;
  const sims = devices.filter((d) => d.kind === "simulator").length;
  const n = clients.length;

  const say = !status
    ? "starting"
    : err
      ? "not listening"
      : `listening on ${status.insecurePort} and ${status.securePort}, ${n} app${n === 1 ? "" : "s"}`;

  return (
    <div className="srv-wrap">
      <button
        type="button"
        className={`rail-item rail-srv${!status ? " rail-srv--idle" : err ? " rail-srv--err" : ""}`}
        title="Click for server status"
        aria-label={`Server: ${say}. Show status`}
        {...({ popovertarget: "srv-pop" } as object)}
      >
        {err ? <CircleAlert {...icoLg} /> : <Radio {...icoLg} />}
        {!err && n > 0 && (
          <span className="rail-srv-n" aria-hidden="true">
            {n}
          </span>
        )}
      </button>
      <div ref={pop} id="srv-pop" className="srv-pop" {...({ popover: "auto" } as object)}>
        <div className="srv-card" role="group" aria-label="Server status">
          <div className="srv-card-head">
            <strong>Server</strong>
            <span className={`srv-state${err ? " srv-state--err" : ""}`}>{!status ? "Starting" : err ? "Not listening" : "Listening"}</span>
          </div>
          {status && (
            <ul className="srv-list">
              <Line level={portErr(status.insecurePort) ? "err" : "ok"} text="Certificate exchange" v={String(status.insecurePort)} why={portErr(status.insecurePort)} />
              <Line level={portErr(status.securePort) ? "err" : "ok"} text="Secure connection" v={String(status.securePort)} why={portErr(status.securePort)} />
              {otherErrs.map((e) => (
                <Line key={e} level="err" text="Server" why={e} />
              ))}
              {settings.enableAndroid && (
                <Line
                  level={status.adb && !status.adbError ? "ok" : status.adb ? "err" : "warn"}
                  text={status.adb ? `adb, ${android} device${android === 1 ? "" : "s"}, ports reversed` : "adb not found"}
                  v="adb"
                  why={status.adb ? status.adbError : "install Android platform-tools, or set its path in Settings"}
                />
              )}
              {settings.enableIos && (
                <Line level={status.xcrun ? "ok" : "warn"} text={status.xcrun ? `Simulators, ${sims} booted` : "Xcode tools not found"} v="xcrun" />
              )}
            </ul>
          )}
          <div className="srv-sub">
            <p className="srv-label">Apps connected</p>
            <ul className="srv-apps">
              {n === 0 ? (
                <li className="muted">{err ? "None. Apps connect once both ports listen." : "None yet. Open a debug build with the Flipper SDK."}</li>
              ) : (
                clients.map((c) => (
                  <li key={c.id}>
                    <strong>{c.app}</strong>
                    <span className="muted">on {c.device}</span>
                    <span className="since">since {since(c.connectedAt)}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
          <div className="srv-foot">
            <button
              type="button"
              className="link"
              onClick={() => {
                pop.current?.hidePopover();
                useStore.getState().select({ kind: "connections" });
              }}
            >
              Open Connections
            </button>
            <span className="muted">for the connection log</span>
          </div>
        </div>
      </div>
    </div>
  );
}
