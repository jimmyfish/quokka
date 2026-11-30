import "./ConnectionsPane.css";
import { useMemo, useState } from "react";
import { useStore } from "../store";
import { CircleAlert, CircleCheck, Info, Search, TriangleAlert, ico } from "./Icon";

function Check({ ok, warn, title, children }: { ok: boolean; warn?: boolean; title: string; children: React.ReactNode }) {
  return (
    <li className={`cx-check ${ok ? "ok" : warn ? "warn" : "err"}`}>
      {ok ? <CircleCheck {...ico} /> : warn ? <TriangleAlert {...ico} /> : <CircleAlert {...ico} />}
      <div>
        <strong>{title}</strong>
        <div className="muted">{children}</div>
      </div>
    </li>
  );
}

/** How apps reach quokka, whether each piece is in place, and the log of every connection attempt. */
export function ConnectionsPane() {
  const status = useStore((s) => s.status);
  const records = useStore((s) => s.records);
  const devices = useStore((s) => s.devices);
  const clients = useStore((s) => s.clients);
  const settings = useStore((s) => s.settings);
  const [q, setQ] = useState("");
  const [level, setLevel] = useState<"all" | "problems">("all");

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return records
      .filter((r) => level === "all" || r.level !== "info")
      .filter((r) => !t || `${r.app} ${r.device} ${r.message}`.toLowerCase().includes(t))
      .slice()
      .reverse();
  }, [records, q, level]);

  const android = devices.filter((d) => d.os === "Android" && d.kind !== "dummy");
  const sims = devices.filter((d) => d.kind === "simulator");

  return (
    <div className="pane cx">
      <header className="work-head">
        <h1>Connections</h1>
      </header>
      <div className="cx-body">
        <section className="cx-side">
          <h2>Setup</h2>
          <ul className="cx-checks">
            <Check ok={!!status?.listening} title={status?.listening ? `Listening on ${status.insecurePort} and ${status.securePort}` : "Not listening"}>
              {status?.errors.length ? status.errors.join(" · ") : "Certificate exchange, then the secure connection. Same ports as the Flipper SDK's defaults."}
            </Check>
            {settings.enableAndroid && (
              <Check ok={!!status?.adb && !status.adbError} warn={!status?.adb} title={status?.adb ? "adb found" : "adb not found"}>
                {status?.adb ? (
                  <>
                    <code>{status.adb}</code>
                    {status.adbError && <div className="cx-errline">{status.adbError}</div>}
                    <div>
                      {android.length} Android device{android.length === 1 ? "" : "s"}; ports forwarded with <code>adb reverse</code>.
                    </div>
                  </>
                ) : (
                  <>
                    Install it with <code>brew install --cask android-platform-tools</code>, or set its path in Settings.
                  </>
                )}
              </Check>
            )}
            {settings.enableIos && (
              <Check ok={!!status?.xcrun} warn title={status?.xcrun ? "Xcode tools found" : "Xcode tools not found"}>
                {status?.xcrun ? `${sims.length} booted simulator${sims.length === 1 ? "" : "s"}. Physical iPhones are not supported yet.` : "Install Xcode for iOS simulators."}
              </Check>
            )}
            <Check ok={clients.length > 0} warn title={`${clients.length} app${clients.length === 1 ? "" : "s"} connected`}>
              {clients.length ? clients.map((c) => `${c.app} (${c.device})`).join(", ") : "Waiting for an app with the Flipper SDK."}
            </Check>
          </ul>

          <h2>Connecting an app</h2>
          <ol className="cx-steps">
            <li>
              Add the Flipper SDK to a debug build: <code>com.facebook.flipper:flipper</code> on Android, <code>FlipperKit</code> on iOS. Start the client as usual (
              <code>AndroidFlipperClient.getInstance(ctx).start()</code>).
            </li>
            <li>Run the app on an emulator, a USB phone with debugging on, or an iOS simulator.</li>
            <li>
              The app connects to port {status?.insecurePort ?? 9089}, sends a certificate request, and quokka puts a certificate into the app's sandbox (through <code>adb run-as</code> on Android). The app
              then reconnects securely on port {status?.securePort ?? 9088}.
            </li>
            <li>An app that used Flipper before keeps Flipper's certificate at first: it fails twice, then redoes the exchange with quokka automatically.</li>
          </ol>
          <p className="cx-note">
            <Info {...ico} />
            Quit Flipper first: both use the same ports. On Android the app must be debuggable (run-as needs it).
          </p>
          {status?.certsDir && (
            <p className="cx-note muted">
              Certificates: <code>{status.certsDir}</code>
              {status.caExpires ? `, CA valid until ${new Date(status.caExpires * 1000).toLocaleDateString()}` : ""}
            </p>
          )}
        </section>
        <section className="cx-log">
          <div className="pane-bar">
            <label className="search">
              <Search {...ico} />
              <input className="field" placeholder="Filter the connection log" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <div className="seg">
              <button type="button" aria-pressed={level === "all"} onClick={() => setLevel("all")}>
                All
              </button>
              <button type="button" aria-pressed={level === "problems"} onClick={() => setLevel("problems")}>
                Problems
              </button>
            </div>
          </div>
          <div className="tbl-wrap">
            <table className="tbl cx-tbl">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>App</th>
                  <th>Device</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={`cx-${r.level}`}>
                    <td className="muted">{new Date(r.time).toLocaleTimeString()}</td>
                    <td>{r.app}</td>
                    <td>{r.device}</td>
                    <td className="cx-msg">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <div className="empty">Nothing logged yet</div>}
          </div>
        </section>
      </div>
    </div>
  );
}
