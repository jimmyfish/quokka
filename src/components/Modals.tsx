import "./Modals.css";
import { useEffect, useState } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { getVersion } from "@tauri-apps/api/app";
import { useStore } from "../store";
import { api, errText } from "../lib/api";
import type { Settings } from "../types";
import { Download, FolderOpen, ShieldCheck, ico } from "./Icon";

function useEsc(close: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [close]);
}

function SettingsDialog({ close }: { close: () => void }) {
  const settings = useStore((s) => s.settings);
  const status = useStore((s) => s.status);
  const [draft, setDraft] = useState<Settings>(settings);
  const [confirmReset, setConfirmReset] = useState(false);
  useEsc(close);
  const portsChanged = draft.insecurePort !== settings.insecurePort || draft.securePort !== settings.securePort;
  const set = (p: Partial<Settings>) => setDraft((d) => ({ ...d, ...p }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ins = Number(draft.insecurePort);
    const sec = Number(draft.securePort);
    if (!(ins > 0 && ins < 65536 && sec > 0 && sec < 65536) || ins === sec) {
      useStore.getState().flash("Ports must be two different numbers from 1 to 65535");
      return;
    }
    await useStore.getState().setSettings({ ...draft, insecurePort: ins, securePort: sec });
    if (portsChanged) useStore.getState().flash("Port changes take effect when quokka restarts");
    close();
  };

  const reset = async () => {
    try {
      const st = await api.resetCertificates();
      useStore.setState({ status: st });
      useStore.getState().flash("New certificate authority made. Apps redo the exchange on their next connection.");
      setConfirmReset(false);
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };

  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <form className="dialog wide st-dialog" onSubmit={(e) => void submit(e)} role="dialog" aria-label="Settings">
        <h3>Settings</h3>
        <div className="st-grid">
          <section>
            <h4>Appearance</h4>
            <label>
              Theme
              <select className="field" value={draft.theme ?? "auto"} onChange={(e) => set({ theme: e.target.value as Settings["theme"] })}>
                <option value="auto">Match the system</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
            <h4>Platforms</h4>
            <label className="check">
              <input type="checkbox" checked={draft.enableAndroid} onChange={(e) => set({ enableAndroid: e.target.checked })} />
              Android (adb)
            </label>
            <label className="check">
              <input type="checkbox" checked={draft.enableIos} onChange={(e) => set({ enableIos: e.target.checked })} />
              iOS simulators (Xcode)
            </label>
            <label>
              adb path
              <input className="field" placeholder={status?.adb ?? "Found automatically"} value={draft.adbPath} onChange={(e) => set({ adbPath: e.target.value })} spellCheck={false} />
            </label>
          </section>
          <section>
            <h4>Ports</h4>
            <div className="st-ports">
              <label>
                Certificate exchange
                <input className="field" inputMode="numeric" value={draft.insecurePort} onChange={(e) => set({ insecurePort: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
              </label>
              <label>
                Secure
                <input className="field" inputMode="numeric" value={draft.securePort} onChange={(e) => set({ securePort: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
              </label>
            </div>
            <p className="st-hint">FlipperKit connects to 9089 and 9088 unless the app sets FLIPPER_ALT_INSECURE_PORT / FLIPPER_ALT_SECURE_PORT. Changes apply after a restart.</p>
            <h4>Certificates</h4>
            <p className="st-hint">quokka signs each app's certificate with its own authority, kept on this Mac only.</p>
            <div className="st-row">
              <button type="button" className="btn" onClick={() => status?.certsDir && void revealItemInDir(status.certsDir).catch((e) => useStore.getState().flash(errText(e)))}>
                <FolderOpen {...ico} />
                Show in Finder
              </button>
              {confirmReset ? (
                <>
                  <button type="button" className="btn btn--danger" onClick={() => void reset()}>
                    Make a new one
                  </button>
                  <button type="button" className="btn btn--quiet" onClick={() => setConfirmReset(false)}>
                    Keep it
                  </button>
                </>
              ) : (
                <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
                  <ShieldCheck {...ico} />
                  New authority…
                </button>
              )}
            </div>
            {confirmReset && <p className="st-hint st-warn">Every app's certificate stops working. Each app redoes the exchange by itself after two failed connections.</p>}
          </section>
        </div>
        <footer>
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Save
          </button>
        </footer>
      </form>
    </div>
  );
}

function AboutDialog({ close }: { close: () => void }) {
  const [version, setVersion] = useState("");
  useEsc(close);
  useEffect(() => {
    void getVersion().then(setVersion).catch(() => {});
  }, []);
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="dialog ab-dialog" role="dialog" aria-label="About quokka">
        <img src="/app-icon.png" alt="" className="ab-icon" />
        <h3>quokka</h3>
        <p className="muted">Version {version}</p>
        <p>A mobile app debugger for apps built with the Flipper SDK: logs, network, preferences, databases and the view tree of Android and iOS apps.</p>
        <p className="muted ab-small">Meta archived Flipper; quokka speaks its protocol, so FlipperKit apps connect unchanged. Built with Tauri, React and Rust, like voidHTTP and ypacapy.</p>
        <footer>
          <button type="button" className="btn btn--primary" onClick={close}>
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}

function ScreenshotDialog({ serial, data, close }: { serial: string; data: string; close: () => void }) {
  useEsc(close);
  const device = useStore((s) => s.devices.find((d) => d.serial === serial));
  const saveIt = async () => {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const path = await save({ defaultPath: `${(device?.title ?? "screen").replace(/[^\w.-]+/g, "-")}-${stamp}.png`, filters: [{ name: "PNG", extensions: ["png"] }] });
    if (!path) return;
    try {
      await api.writeBinaryFile(path, data);
      useStore.getState().flash("Screenshot saved");
      close();
    } catch (e) {
      useStore.getState().flash(errText(e));
    }
  };
  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="dialog sh-dialog" role="dialog" aria-label="Screenshot">
        <h3>{device?.title ?? "Screenshot"}</h3>
        <img className="sh-img" src={`data:image/png;base64,${data}`} alt={`Screenshot of ${device?.title ?? serial}`} />
        <footer>
          <button type="button" className="btn" onClick={close}>
            Close
          </button>
          <button type="button" className="btn btn--primary" onClick={() => void saveIt()}>
            <Download {...ico} />
            Save…
          </button>
        </footer>
      </div>
    </div>
  );
}

export function Modals() {
  const modal = useStore((s) => s.modal);
  const close = () => useStore.getState().openModal(null);
  if (!modal) return null;
  if (modal.kind === "settings") return <SettingsDialog close={close} />;
  if (modal.kind === "about") return <AboutDialog close={close} />;
  if (modal.kind === "screenshot") return <ScreenshotDialog serial={modal.serial} data={modal.data} close={close} />;
  return null;
}
