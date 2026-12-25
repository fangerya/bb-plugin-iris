// Where each page was scrolled to, so Back and Forward return to the spot they left.
//
// The site is one document with hash routes, and the pages differ too much in height for the
// browser's own restoring to work: it would scroll before the page for the address has drawn. So
// the site does it: every history entry gets a key in its state, the scroll position is kept per
// key (for the tab's session, so a reload returns too), and after the page for an address has
// drawn, a new entry starts at the top and a known one goes back to where it was.
//
// The decisions are plain functions (arrive, remember, recall), covered by tests; the rest binds
// them to the window.

const STATE_KEY = "irisEntry";
const STORE_KEY = "iris-site-scroll";
/** Entries remembered per tab: more than anyone walks back through. */
const CAP = 80;

/** Scroll positions by entry key, oldest first. */
export type Saved = Record<string, number>;

/** The entry an address change landed on: a known one (Back, Forward, a reload), or a new one that needs a key. */
export function arrive(state: unknown, mint: () => string): { key: string; fresh: boolean } {
  const key = state !== null && typeof state === "object" ? (state as Record<string, unknown>)[STATE_KEY] : null;
  return typeof key === "string" && key ? { key, fresh: false } : { key: mint(), fresh: true };
}

/** A history state that carries the entry's key and keeps whatever else was in it. */
export function withKey(state: unknown, key: string): Record<string, unknown> {
  return { ...(state !== null && typeof state === "object" ? (state as Record<string, unknown>) : {}), [STATE_KEY]: key };
}

/** The positions with this entry's put last (newest), and the oldest dropped past the cap. */
export function remember(saved: Saved, key: string, y: number, cap = CAP): Saved {
  const next: Saved = {};
  for (const k of Object.keys(saved)) if (k !== key) next[k] = saved[k];
  next[key] = Math.max(0, Math.round(y));
  const keys = Object.keys(next);
  for (const k of keys.slice(0, Math.max(0, keys.length - cap))) delete next[k];
  return next;
}

/** Where an entry was, or the top for one never seen. */
export function recall(saved: Saved, key: string): number {
  const y = saved[key];
  return typeof y === "number" && Number.isFinite(y) && y > 0 ? y : 0;
}

/** Positions read from storage: only finite numbers, from an object. */
export function parseSaved(text: string | null): Saved {
  if (!text) return {};
  try {
    const raw: unknown = JSON.parse(text);
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Saved = {};
    for (const [k, v] of Object.entries(raw)) if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    return out;
  } catch {
    return {};
  }
}

// ---------- in the browser ----------

let saved: Saved = {};
/** The entry on screen, and the one whose scroll has been dealt with. */
let current: string | null = null;
let settled: string | null = null;
let byHistory = false;
let stopRestoring: (() => void) | null = null;
let started = false;

const mint = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const jump = (y: number) => window.scrollTo({ top: y, left: 0, behavior: "instant" });

/** Notes where the page on screen is. Not while it is being put back: a page still loading is short, and its clamped position is not where the person was. */
function note() {
  if (current && !stopRestoring) saved = remember(saved, current, window.scrollY);
}

function persist() {
  note();
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(saved));
  } catch {
    // Storage can be off (private windows, embedded views): Back still works until a reload.
  }
}

/** The signs that the person took over: restoring stops at once rather than pull the page from under them. */
const TAKEOVER = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/** How long a restored page is held at its place while late parts draw. */
const HOLD_MS = 6000;

/**
 * Scrolls to y as soon as the page is tall enough, then holds it there while late parts draw (a page's
 * code, cards near the screen, a sequence that grows): each time the page changes height it is put back,
 * because a browser that anchors the view to its content would otherwise keep the wrong content in view.
 * Ends after a few seconds, or the moment the person scrolls, taps or types.
 */
function restore(y: number) {
  if (y <= 0) {
    jump(0);
    return;
  }
  const began = performance.now();
  let frame = 0;
  let timer = 0;
  let sizes: ResizeObserver | null = null;
  let held = 0;
  let height = 0;
  // A scroll while the page kept its height is not the browser re-anchoring the view: someone or something
  // moved it (find in page, an assistive tool, a script), and it is theirs from then on.
  const onScroll = () => {
    if (sizes && document.documentElement.scrollHeight === height && Math.abs(window.scrollY - y) > 1) stop();
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    sizes?.disconnect();
    removeEventListener("scroll", onScroll);
    for (const type of TAKEOVER) removeEventListener(type, stop, true);
    stopRestoring = null;
  };
  const place = () => {
    const reach = document.documentElement.scrollHeight - window.innerHeight;
    if (reach >= y) {
      if (Math.abs(window.scrollY - y) <= 1) return true;
      jump(y);
    } else if (reach > window.scrollY + 1) jump(reach); // not tall enough yet: as far down as it goes, which also brings the rest in
    return false;
  };
  const tick = () => {
    held = place() ? held + 1 : 0;
    const left = HOLD_MS - (performance.now() - began);
    if (left <= 0) stop();
    else if (held < 12) frame = requestAnimationFrame(tick);
    else if (typeof ResizeObserver === "undefined") stop();
    else {
      // In place and steady: from here only a change in the page's height moves it.
      height = document.documentElement.scrollHeight;
      sizes = new ResizeObserver(() => {
        height = document.documentElement.scrollHeight;
        place();
      });
      sizes.observe(document.body);
      addEventListener("scroll", onScroll, { passive: true });
      timer = window.setTimeout(stop, left);
    }
  };
  for (const type of TAKEOVER) addEventListener(type, stop, { capture: true, passive: true });
  stopRestoring = stop;
  tick();
}

/** Reads which entry the address is on now; a new one gets its key. Safe to call any number of times. */
function identify() {
  const { key, fresh } = arrive(history.state, mint);
  if (key === current) return;
  stopRestoring?.();
  current = key;
  byHistory = !fresh;
  if (fresh) history.replaceState(withKey(history.state, key), "");
}

/**
 * True when the page on screen was reached by Back, Forward or a reload: it returns to its place, so
 * nothing else should scroll it, and it has no reason to play an entrance again. For effects (not render).
 */
export function arrivedByHistory(): boolean {
  if (typeof window === "undefined") return false;
  identify();
  return byHistory;
}

/** Keeps the browser from restoring too. Asked again for every entry: Safari starts each new one on "auto", and its own restoring would then race this. */
function takeOver() {
  if ("scrollRestoration" in history && history.scrollRestoration !== "manual") history.scrollRestoration = "manual";
}

/** An address change, heard here before the router draws the next page: the position is still the old page's. */
function onAddress() {
  note();
  takeOver();
}

/** Starts keeping positions. Once, before the first render. */
export function startScrollMemory() {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    saved = parseSaved(sessionStorage.getItem(STORE_KEY));
  } catch {
    saved = {};
  }
  takeOver();
  addEventListener("scroll", note, { passive: true });
  addEventListener("popstate", onAddress);
  addEventListener("hashchange", onAddress);
  addEventListener("pagehide", persist);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persist();
  });
}

/**
 * Call after the page for the current address has drawn (a layout effect on the address): a new entry
 * starts at the top, a known one returns to where it was. An address tidied in place (replaceState on
 * the same entry) changes nothing.
 */
export function settleScroll() {
  if (typeof window === "undefined") return;
  startScrollMemory();
  identify();
  if (settled === current || current === null) return;
  settled = current;
  if (byHistory) restore(recall(saved, current));
  else {
    jump(0);
    saved = remember(saved, current, 0);
  }
}
