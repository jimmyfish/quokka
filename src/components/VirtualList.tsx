import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Fixed-height rows, only the visible ones in the DOM: tens of thousands of log lines or messages stay fast.
 * `follow` keeps the view pinned to the newest row while the user is at the bottom; scrolling up unpins it.
 */
export function VirtualList({
  count,
  rowHeight,
  render,
  follow,
  onFollowChange,
  className,
  header,
  minWidth,
  reveal,
}: {
  count: number;
  rowHeight: number;
  render: (i: number) => React.ReactNode;
  follow?: boolean;
  onFollowChange?: (atBottom: boolean) => void;
  className?: string;
  header?: React.ReactNode;
  /** the narrowest the columns go: below it the list scrolls sideways, header and rows together */
  minWidth?: number;
  /** a row to scroll into view when it changes (a search's current match) */
  reveal?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  const [height, setHeight] = useState(600);
  const auto = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.clientHeight));
    ro.observe(el);
    setHeight(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !follow) return;
    auto.current = true;
    el.scrollTop = el.scrollHeight;
    setTop(el.scrollTop);
  }, [count, follow, height]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reveal == null || reveal < 0) return;
    const headH = header ? rowHeight + 4 : 0;
    const y = headH + reveal * rowHeight;
    if (y < el.scrollTop + headH || y + rowHeight > el.scrollTop + el.clientHeight) {
      el.scrollTop = Math.max(0, y - el.clientHeight / 2);
      setTop(el.scrollTop);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setTop(el.scrollTop);
    if (auto.current) {
      auto.current = false;
      return;
    }
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < rowHeight * 1.5;
    onFollowChange?.(atBottom);
  };

  const headH = header ? rowHeight + 4 : 0;
  const first = Math.max(0, Math.floor((top - headH) / rowHeight) - 10);
  const last = Math.min(count, Math.ceil((top + height) / rowHeight) + 10);
  const rows: React.ReactNode[] = [];
  for (let i = first; i < last; i++) rows.push(render(i));

  return (
    <div ref={ref} className={`vlist ${className ?? ""}`} onScroll={onScroll}>
      <div className="vlist-wide" style={minWidth ? { minWidth } : undefined}>
        {header}
        <div className="vlist-inner" style={{ height: count * rowHeight }}>
          <div className="vlist-rows" style={{ transform: `translateY(${first * rowHeight}px)` }}>
            {rows}
          </div>
        </div>
      </div>
    </div>
  );
}
