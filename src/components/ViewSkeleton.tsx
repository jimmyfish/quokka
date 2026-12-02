// A view tree page while it waits for its data (UI Automator reading the screen, the UI Debugger waiting for its
// first frame): bones shaped like the tree, the phone and the attributes, with a slow shine. Rules (.skel-*) are in
// styles.css. Approved preview: .hallmark/preview/skeleton.html

/** One bone: a block with a shine passing over it. */
const Bone = ({ w, h }: { w: string; h?: number }) => <span className="skel-b" style={{ width: w, height: h }} />;

/** Depth and name length of each tree row: a tree's usual shape, deep in the middle. */
const ROWS: [number, number][] = [[0, 52], [1, 48], [2, 58], [3, 44], [4, 62], [5, 40], [5, 70], [6, 36], [6, 54], [5, 46], [4, 60], [5, 38], [5, 66], [4, 50], [3, 42], [4, 56], [4, 34], [2, 48], [3, 64], [3, 40]];
const ATTRS = ["60%", "80%", "40%", "70%", "30%", "55%", "35%", "45%"];

/** Tree rows at the tree's own height and indents. */
export function SkelTree({ className }: { className?: string }) {
  return (
    <div className={`skel-tree${className ? ` ${className}` : ""}`} aria-hidden="true">
      {ROWS.map(([d, w], i) => (
        <div key={i} className="skel-row" style={{ paddingLeft: 8 + d * 14 }}>
          {i % 4 === 3 ? <span className="skel-caret" /> : <span className="skel-b skel-caret" />}
          <Bone w={`${w}%`} />
        </div>
      ))}
    </div>
  );
}

/** The screenshot's slot: a portrait phone with the blocks a screen usually has. */
export function SkelPhone() {
  return (
    <div className="ui-shot-body" aria-hidden="true">
      <div className="skel-phone">
        <Bone w="40%" h={12} />
        <Bone w="100%" h={44} />
        <Bone w="70%" h={10} />
        <Bone w="100%" h={56} />
        <Bone w="100%" h={56} />
        <Bone w="100%" h={56} />
        <span className="skel-push" />
        <Bone w="100%" h={40} />
      </div>
    </div>
  );
}

/** The side column: a head, the locator lines, the attribute lines. */
export function SkelSide() {
  const line = (w: string, k: number) => (
    <div key={k} className="skel-line">
      <Bone w="100%" />
      <Bone w={w} />
    </div>
  );
  return (
    <div className="detail ui-attrs" aria-hidden="true">
      <div className="skel-side">
        <Bone w="45%" h={14} />
        <span className="skel-gap" />
        <Bone w="30%" />
        {["90%", "75%", "85%"].map(line)}
        <span className="skel-gap" />
        <Bone w="34%" />
        {ATTRS.map(line)}
      </div>
    </div>
  );
}
