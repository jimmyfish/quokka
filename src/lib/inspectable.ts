// Flipper's Inspectable values (the UI Debugger's attributes, ClientTypes.tsx): `{type, value}` for a scalar,
// `{type: "object", fields}` and `{type: "array", items}` for sections. One place decodes them, for the attributes
// table, their JSON copy and the locators' ids and texts.

/** Objects and arrays may come without their `type` (the Android SDK leaves it out): tell them by shape. */
export function inspectableKind(v: unknown): string | undefined {
  if (!v || typeof v !== "object") return undefined;
  const i = v as { type?: string; fields?: unknown; items?: unknown };
  if (i.type) return i.type;
  if (i.fields && typeof i.fields === "object") return "object";
  if (Array.isArray(i.items)) return "array";
  return undefined;
}

/** An Inspectable value as one line of text. */
export function showInspectable(v: unknown): string {
  const i = v as { type?: string; value?: unknown };
  if (!i || typeof i !== "object" || !("type" in i)) return JSON.stringify(v);
  const val = i.value as Record<string, number> | string | number | boolean | null;
  switch (i.type) {
    case "color": {
      const c = val as Record<string, number>;
      return `rgba(${c.r}, ${c.g}, ${c.b}, ${+(c.a / 255).toFixed(2)})`;
    }
    case "bounds": {
      const b = val as Record<string, number>;
      return `x ${b.x}  y ${b.y}  ${b.width} × ${b.height}`;
    }
    case "size": {
      const b = val as Record<string, number>;
      return `${b.width} × ${b.height}`;
    }
    case "coordinate":
    case "coordinate3d": {
      const b = val as Record<string, number>;
      return Object.entries(b)
        .map(([k, x]) => `${k} ${x}`)
        .join("  ");
    }
    case "space": {
      const b = val as Record<string, number>;
      return `t ${b.top}  r ${b.right}  b ${b.bottom}  l ${b.left}`;
    }
    case "pluginDeeplink":
      return String((i as { label?: string }).label ?? "link");
    default:
      return val === null || val === undefined ? "null" : typeof val === "object" ? JSON.stringify(val) : String(val);
  }
}

/** An Inspectable as plain JSON, sections keyed by `nameOf` (the metadata's names): what "Copy attributes as JSON" copies. */
export function inspectableJson(v: unknown, nameOf: (k: string) => string): unknown {
  const i = v as { type?: string; fields?: Record<string, unknown>; items?: unknown[]; value?: unknown };
  const kind = inspectableKind(v);
  if (kind === "object") return Object.fromEntries(Object.entries(i.fields ?? {}).map(([k, x]) => [nameOf(k), inspectableJson(x, nameOf)]));
  if (kind === "array") return (i.items ?? []).map((x) => inspectableJson(x, nameOf));
  if (i && typeof i === "object" && "value" in i && (typeof i.value !== "object" || i.value === null) && i.type !== "color") return i.value;
  return showInspectable(v);
}

/** A scalar Inspectable (or a bare scalar) as text; undefined for sections, objects and empty values. */
function inspectableText(v: unknown): string | undefined {
  if (v == null) return undefined;
  if (typeof v === "object") {
    const o = v as { value?: unknown; type?: unknown };
    return "value" in o && o.type ? inspectableText(o.value) : undefined;
  }
  const s = String(v);
  return s === "" || s === "null" ? undefined : s;
}

/** The text of the first value under any of `names` (as `nameOf` names a key), searched depth-first through sections. */
export function findInspectable(v: unknown, names: string[], nameOf: (k: string) => string, depth = 0): string | undefined {
  if (!v || typeof v !== "object" || depth > 6) return undefined;
  const fields = (v as { fields?: unknown }).fields;
  const o = (fields && typeof fields === "object" ? fields : v) as Record<string, unknown>;
  for (const [k, x] of Object.entries(o))
    if (names.includes(nameOf(k))) {
      const s = inspectableText(x);
      if (s != null) return s;
    }
  for (const x of Object.values(o)) {
    const s = findInspectable(x, names, nameOf, depth + 1);
    if (s != null) return s;
  }
  return undefined;
}
