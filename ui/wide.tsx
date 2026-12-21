// A ```iris block in chat may grow past the text column, the way bb's own wide tables do, when a
// Table in it needs the room: on a desktop a seven-column table then reads as a table instead of
// stacking. The block asks through bb's experimental_WideBlock, which caps the width (1100 px and the
// room the timeline leaves) and keeps it at column width where blocks stay in the column. A phone's
// column is too narrow to ask from, so a phone always gets the stacked rows.
//
// The block's content stays mounted while it moves into the wide frame: it renders once, into a
// node of its own, and that node is moved between the two frames, so no state or load starts again.
import { experimental_WideBlock as WideBlock } from "@get-bb/plugin-sdk/app";
import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Asks the block for this many more pixels than the column; asks only ever grow it. */
const WideContext = createContext<((extra: number) => void) | null>(null);

/** How a Table asks its block for room, or null outside a block that can grow. */
export function useWideRequest(): ((extra: number) => void) | null {
  return useContext(WideContext);
}

/** Below this column width (a phone, a narrow panel), a block never grows. */
export const MIN_WIDE_COLUMN = 560;

/**
 * Where the wider block sits: as wide as asked for, within the room bb gives, centered on the text
 * column where it can be and kept inside the room where it can't. Offsets are from the room's left edge.
 */
export function widePlacement(column: { left: number; width: number }, room: { left: number; width: number }, extra: number): { width: number; offset: number } {
  const width = Math.max(column.width, Math.min(room.width, column.width + Math.max(0, extra)));
  const centered = column.left + column.width / 2 - width / 2;
  const left = Math.min(Math.max(centered, room.left), room.left + room.width - width);
  return { width, offset: Math.round(left - room.left) };
}

/** The fence's frame: a plain block until a Table asks for room, then bb's wide block. */
export function WideFence({ children }: { children: ReactNode }) {
  const [node] = useState(() => (typeof document === "undefined" ? null : document.createElement("div")));
  const [extra, setExtra] = useState(0);
  const column = useRef<HTMLDivElement>(null);
  const [columnWidth, setColumnWidth] = useState(0);
  useLayoutEffect(() => {
    const el = column.current;
    if (!el) return;
    setColumnWidth(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([e]) => setColumnWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const ask = useCallback((px: number) => setExtra((was) => (px > was + 1 ? Math.ceil(px) : was)), []);
  const grows = extra > 0 && columnWidth >= MIN_WIDE_COLUMN;
  if (!node) return <WideContext.Provider value={null}>{children}</WideContext.Provider>;
  return (
    <>
      {/* Measures the text column: the width the block has when it does not grow. */}
      <div ref={column} aria-hidden style={{ height: 0 }} />
      {/* The frame comes first, so the content's node is in the page before the content measures itself. */}
      {grows ? (
        <WideBlock fit="fill">
          <WideFrame node={node} column={column} extra={extra} />
        </WideBlock>
      ) : (
        <Holder node={node} />
      )}
      {createPortal(<WideContext.Provider value={columnWidth >= MIN_WIDE_COLUMN ? ask : null}>{children}</WideContext.Provider>, node)}
    </>
  );
}

/** Puts the content's node inside itself. */
function Holder({ node, style }: { node: HTMLDivElement; style?: React.CSSProperties }) {
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      if (el && node.parentElement !== el) el.appendChild(node);
    },
    [node],
  );
  return <div ref={ref} className="min-w-0" style={style} />;
}

/** The content inside bb's wide block, as wide as the Table asked for and lined up with the column. */
function WideFrame({ node, column, extra }: { node: HTMLDivElement; column: React.RefObject<HTMLDivElement | null>; extra: number }) {
  const room = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ width: number; offset: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const c = column.current?.getBoundingClientRect();
      const r = room.current?.getBoundingClientRect();
      if (!c || !r || !r.width) return;
      const next = widePlacement({ left: c.left, width: c.width }, { left: r.left, width: r.width }, extra);
      setPlace((was) => (was && was.width === next.width && was.offset === next.offset ? was : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (room.current) ro.observe(room.current);
    if (column.current) ro.observe(column.current);
    return () => ro.disconnect();
  }, [column, extra]);
  return (
    <div ref={room} className="min-w-0">
      <Holder node={node} style={place ? { width: place.width, marginLeft: place.offset, maxWidth: "100%" } : undefined} />
    </div>
  );
}
