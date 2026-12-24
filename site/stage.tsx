// stage.html: one set of cards on a bare page, framed by the front page's themes section. A page
// has one theme, so showing the same cards in any theme takes a document of their own. The theme
// arrives in the address (?theme=) and then by message from the page that frames it.
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { THEMED_CHART, themed } from "./landing/fragments";
import { Renderer } from "./renderer";
import { applyTheme, isTheme } from "./themes";

addEventListener("message", (e) => {
  if (e.origin !== location.origin) return;
  const name = (e.data as { irisTheme?: unknown } | null)?.irisTheme;
  if (typeof name === "string" && isTheme(name)) applyTheme(name);
});

function Stage() {
  const stage = useRef<HTMLElement | null>(null);
  const [chart, setChart] = useState(THEMED_CHART);
  const sources = useMemo(() => themed(chart), [chart]);
  // Side by side, the tall card's chart takes up the slack, so the two columns end on one line at any width.
  // A card's height follows its chart's one for one, so this lands in a step; the count is a guard, not a loop.
  useEffect(() => {
    const el = stage.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let moves = 0;
    const level = () => {
      // Each card's drawn box, where its grid cell starts, and the margins the card keeps inside the cell.
      const cards = [...el.querySelectorAll(".stage-card")].map((c) => {
        const root = c.firstElementChild ?? c;
        const style = getComputedStyle(root);
        return { box: root.getBoundingClientRect(), top: c.getBoundingClientRect().top, above: root === c ? 0 : parseFloat(style.marginTop) || 0, below: root === c ? 0 : parseFloat(style.marginBottom) || 0 };
      });
      const [tall, mid, last] = cards;
      if (!tall || !mid || !last || !tall.box.height || !last.box.height) return;
      if (last.box.left < tall.box.right) return setChart(THEMED_CHART); // one column: nothing to line up
      // Where the right column ends by its own content. Its drawn end says nothing once the tall card is the
      // taller side: the grid then stretches the right column's rows.
      const gap = parseFloat(getComputedStyle(el).rowGap) || 0;
      const end = mid.top + mid.above + mid.box.height + mid.below + gap + last.above + last.box.height;
      const off = Math.round(end - tall.box.bottom);
      // Level: later changes (the chart shown as its table and back) get their own moves.
      if (Math.abs(off) <= 1) moves = 0;
      else if (moves < 6) {
        moves++;
        setChart((h) => Math.min(420, Math.max(140, h + off)));
      }
    };
    const ro = new ResizeObserver(level);
    for (const c of el.querySelectorAll(".stage-card")) {
      ro.observe(c);
      if (c.firstElementChild) ro.observe(c.firstElementChild);
    }
    const again = () => {
      moves = 0;
      level();
    };
    addEventListener("resize", again);
    return () => {
      ro.disconnect();
      removeEventListener("resize", again);
    };
  }, []);
  return (
    <main ref={stage} className="stage">
      {sources.map((source, k) => (
        <div key={k} className="stage-card" data-iris-stage="">
          <Renderer source={source} />
        </div>
      ))}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Stage />);
