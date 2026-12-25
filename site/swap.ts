// Changes what is on screen without a flicker. Some of what a theme or a page needs settles a few
// frames after the change: charts take the new theme's colors, a sandboxed app repaints, a chart
// measures its width. So the change happens behind a still of the page as it was, held for
// under a tenth of a second (site/styles/cards.css), and the settled page takes its place in one
// cut. A browser without view transitions changes at once.
import { flushSync } from "react-dom";

/** Runs a state change behind a still of the page. */
export function swap(change: () => void) {
  const now = () => flushSync(change);
  if (typeof document.startViewTransition !== "function" || document.visibilityState !== "visible") return now();
  const run = document.startViewTransition(now);
  // A newer change, a resized window or a hidden tab drops the still early. The change itself still happens.
  run.ready.catch(() => {});
  run.finished.catch(() => {});
}
