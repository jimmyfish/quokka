// Line diff (Myers, "An O(ND) Difference Algorithm"), for comparing two responses.

export type DiffOp = { t: "=" | "-" | "+"; text: string; a?: number; b?: number };

/** Past this many differing lines the two texts are shown as wholly replaced: the search would cost too much. */
const MAX_D = 4000;

export function diffLines(a: string[], b: string[]): DiffOp[] {
  // the common head and tail cost nothing to match and keep the search small
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const A = a.slice(pre, a.length - suf);
  const B = b.slice(pre, b.length - suf);
  const head: DiffOp[] = a.slice(0, pre).map((text, i) => ({ t: "=", text, a: i, b: i }));
  const tail: DiffOp[] = a.slice(a.length - suf).map((text, i) => ({ t: "=", text, a: a.length - suf + i, b: b.length - suf + i }));
  const mid = middle(A, B, pre);
  return [...head, ...mid, ...tail];
}

function middle(A: string[], B: string[], off: number): DiffOp[] {
  const n = A.length;
  const m = B.length;
  if (n === 0) return B.map((text, j) => ({ t: "+", text, b: off + j }));
  if (m === 0) return A.map((text, i) => ({ t: "-", text, a: off + i }));
  const max = n + m;
  const v = new Int32Array(2 * max + 2);
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= Math.min(max, MAX_D); d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[max + k - 1] < v[max + k + 1]) ? v[max + k + 1] : v[max + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && A[x] === B[y]) {
        x++;
        y++;
      }
      v[max + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
    if (found >= 0) break;
  }
  if (found < 0) {
    return [...A.map((text, i) => ({ t: "-" as const, text, a: off + i })), ...B.map((text, j) => ({ t: "+" as const, text, b: off + j }))];
  }
  // walk back through the saved frontiers
  const ops: DiffOp[] = [];
  let x = n;
  let y = m;
  for (let d = found; d > 0; d--) {
    const vv = trace[d];
    const k = x - y;
    const prevK = k === -d || (k !== d && vv[max + k - 1] < vv[max + k + 1]) ? k + 1 : k - 1;
    const prevX = vv[max + prevK];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      x--;
      y--;
      ops.push({ t: "=", text: A[x], a: off + x, b: off + y });
    }
    if (x === prevX) {
      y--;
      ops.push({ t: "+", text: B[y], b: off + y });
    } else {
      x--;
      ops.push({ t: "-", text: A[x], a: off + x });
    }
  }
  while (x > 0 && y > 0) {
    x--;
    y--;
    ops.push({ t: "=", text: A[x], a: off + x, b: off + y });
  }
  return ops.reverse();
}

/** JSON with keys sorted at every level, so two bodies that differ only in key order compare equal. */
export function stableJson(v: unknown): string {
  const sort = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(sort);
    if (x && typeof x === "object") {
      const o: Record<string, unknown> = {};
      for (const k of Object.keys(x as object).sort()) o[k] = sort((x as Record<string, unknown>)[k]);
      return o;
    }
    return x;
  };
  return JSON.stringify(sort(v), null, 2);
}

/** Runs of unchanged lines longer than `2 * context` fold to one marker. */
export type Hunk = { kind: "ops"; ops: DiffOp[] } | { kind: "skip"; count: number };

export function hunks(ops: DiffOp[], context = 3): Hunk[] {
  const out: Hunk[] = [];
  let i = 0;
  while (i < ops.length) {
    if (ops[i].t !== "=") {
      let j = i;
      while (j < ops.length && ops[j].t !== "=") j++;
      out.push({ kind: "ops", ops: ops.slice(i, j) });
      i = j;
      continue;
    }
    let j = i;
    while (j < ops.length && ops[j].t === "=") j++;
    const run = ops.slice(i, j);
    const first = i === 0;
    const last = j === ops.length;
    const keepHead = first ? 0 : context;
    const keepTail = last ? 0 : context;
    if (run.length > keepHead + keepTail + 1) {
      if (keepHead) out.push({ kind: "ops", ops: run.slice(0, keepHead) });
      out.push({ kind: "skip", count: run.length - keepHead - keepTail });
      if (keepTail) out.push({ kind: "ops", ops: run.slice(run.length - keepTail) });
    } else out.push({ kind: "ops", ops: run });
    i = j;
  }
  return out;
}
