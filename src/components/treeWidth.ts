// How wide a view tree must be to show every row whole: the tree columns scroll sideways instead of cutting rows
// with an ellipsis (.ui-tree in styles.css). Rows are set in the monospace table face, so a row's width is its
// indent plus its characters. Approved preview: .hallmark/preview/tree-scroll.html

let ch = 0;

/** The width of one character in a tree row, measured once. */
function charWidth(): number {
  if (ch) return ch;
  const list = document.createElement("div");
  list.className = "vlist ui-tree";
  list.style.cssText = "position:absolute;visibility:hidden;left:-9999px;top:0;width:auto";
  const row = document.createElement("div");
  row.className = "vrow ui-row";
  const text = document.createElement("span");
  text.textContent = "x".repeat(100);
  row.appendChild(text);
  list.appendChild(row);
  document.body.appendChild(list);
  ch = text.getBoundingClientRect().width / 100 || 7.5;
  list.remove();
  return ch;
}

/** The list's minimum width for rows at `depth` (14px a level, as the panes indent) holding `chars` characters. */
export function treeMinWidth(rows: Iterable<{ depth: number; chars: number }>): number {
  const c = charWidth();
  let w = 0;
  for (const r of rows) w = Math.max(w, 8 + r.depth * 14 + r.chars * c);
  // the caret, the gap after it and the row's right padding
  return Math.ceil(w + 18 + 4 + 16);
}

/** Characters in a row's name and its first two inline attributes (` key=value`). */
export function rowChars(name: string, inline: Iterable<[string, string]>): number {
  let n = name.length;
  let i = 0;
  for (const [k, v] of inline) {
    if (i++ >= 2) break;
    n += 1 + k.length + 1 + v.length;
  }
  return n;
}
