// Network bodies arrive base64 (plugins/public/network/utils.tsx decodeBody): gzip is inflated here, text is
// read as UTF-8, JSON is parsed, images are shown, anything else stays bytes.

import { b64ToBytes, type Header, type NetRequest } from "./data";

export function header(headers: Header[] | undefined, name: string): string | undefined {
  const n = name.toLowerCase();
  return headers?.find((h) => h.key.toLowerCase() === n)?.value;
}

export type Body =
  | { kind: "none" }
  | { kind: "json"; value: unknown; text: string; size: number }
  | { kind: "text"; text: string; size: number }
  | { kind: "image"; url: string; size: number; mime: string }
  | { kind: "binary"; bytes: Uint8Array; size: number; note?: string };

async function inflate(bytes: Uint8Array, format: "gzip" | "deflate"): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream(format));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    // iOS sends the body already inflated, with the header still saying gzip
    return null;
  }
}

function looksTextual(mime: string, bytes: Uint8Array): boolean {
  if (/^text\/|json|xml|javascript|x-www-form-urlencoded|graphql|html|csv|yaml/.test(mime)) return true;
  if (/^(image|audio|video|font)\/|octet-stream|protobuf|zip|pdf/.test(mime)) return false;
  // no type: text if the first bytes decode as UTF-8 without control characters
  const head = bytes.subarray(0, 512);
  try {
    const s = new TextDecoder("utf-8", { fatal: true }).decode(head.length < bytes.length ? head.subarray(0, head.length - 4) : head);
    return !/[\u0000-\u0008\u000e-\u001f]/.test(s);
  } catch {
    return false;
  }
}

export async function decodeBody(headers: Header[] | undefined, data: string | null | undefined): Promise<Body> {
  if (!data) return { kind: "none" };
  let bytes = b64ToBytes(data);
  const encoding = (header(headers, "content-encoding") ?? "").toLowerCase();
  let note: string | undefined;
  if (encoding === "gzip" || encoding === "deflate") {
    const out = await inflate(bytes, encoding);
    if (out) bytes = out;
  } else if (encoding === "br") {
    note = "Brotli-encoded body (shown as received)";
  }
  const mime = (header(headers, "content-type") ?? "").toLowerCase().split(";")[0].trim();
  const size = bytes.length;
  if (mime.startsWith("image/") && !mime.includes("svg")) {
    return { kind: "image", url: URL.createObjectURL(new Blob([bytes as BlobPart], { type: mime })), size, mime };
  }
  if (looksTextual(mime, bytes)) {
    const text = new TextDecoder().decode(bytes);
    if (/json/.test(mime) || /^\s*[[{]/.test(text)) {
      try {
        return { kind: "json", value: JSON.parse(text), text, size };
      } catch {
        /* not JSON after all */
      }
    }
    return { kind: "text", text, size };
  }
  return { kind: "binary", bytes, size, note };
}

export function bodySize(data: string | null | undefined): number {
  if (!data) return 0;
  const len = data.replace(/\s/g, "").length;
  const pad = data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0;
  return Math.floor((len * 3) / 4) - pad;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

const sq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

/** The request as a cURL command (convertRequestToCurlCommand). */
export async function toCurl(r: NetRequest): Promise<string> {
  const parts = [`curl -v -X ${r.method}`, sq(r.url)];
  for (const h of r.requestHeaders) parts.push(`-H ${sq(`${h.key}: ${h.value}`)}`);
  const body = await decodeBody(r.requestHeaders, r.requestData);
  if (body.kind === "json" || body.kind === "text") parts.push(`--data-raw ${sq(body.text)}`);
  return parts.join(" \\\n  ");
}

export function hexDump(bytes: Uint8Array, max = 4096): string {
  const lines: string[] = [];
  const n = Math.min(bytes.length, max);
  for (let i = 0; i < n; i += 16) {
    const row = bytes.subarray(i, Math.min(i + 16, n));
    const hex = Array.from(row, (b) => b.toString(16).padStart(2, "0")).join(" ");
    const asc = Array.from(row, (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${i.toString(16).padStart(8, "0")}  ${hex.padEnd(47)}  ${asc}`);
  }
  if (bytes.length > max) lines.push(`… ${bytes.length - max} more bytes`);
  return lines.join("\n");
}
