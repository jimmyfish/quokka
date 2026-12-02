import "./DevChip.css";
import { DEV_BUILD } from "../build";
import { useStore } from "../store";
import { Bug, ico } from "./Icon";

/**
 * "dev 3de83da+" in the title strip, left of the sidebar toggle. Only in a dev build (`bun tauri dev` or
 * `bun tauri build --debug`); a click opens About, which carries the full build details. Ported from voidHTTP's
 * BuildTag; approved preview: .hallmark/preview/dev-chip.html.
 */
export function DevChip() {
  const aboutOpen = useStore((s) => s.modal?.kind === "about");
  if (!DEV_BUILD) return null;
  const b = DEV_BUILD;
  const where = [b.describe, b.branch && `on branch ${b.branch}`].filter(Boolean).join(" ");
  return (
    <button
      type="button"
      className="dev-chip"
      title={`Dev build${where ? `, ${where}` : ""}. Click for details`}
      aria-label="Dev build, details"
      aria-expanded={aboutOpen}
      onClick={() => useStore.getState().openModal({ kind: "about" })}
    >
      <Bug {...ico} />
      dev
      {b.sha && (
        <span className="sha">
          {b.sha}
          {b.dirty ? "+" : ""}
        </span>
      )}
    </button>
  );
}
