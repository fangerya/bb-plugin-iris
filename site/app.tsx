// The site's shell: the nav, the page for the current hash route, the theme, and the overlays
// (command palette, phone menu). The front page is part of this bundle and is also rendered to
// HTML at build time (site/prerender.tsx); the components browser and the playground load on
// their own, and so does the card renderer.
import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { Nav } from "./chrome/nav";
import { Landing } from "./landing";
import { CardRenderer, type CardProps } from "./live";
import { parseRoute, routeTitle } from "./route";
import { settleScroll } from "./scroll-memory";
import { store } from "./share";
import { LANDING_THEME, applyTheme, defaultTheme, isTheme, type ThemeName } from "./themes";
import { Toasts } from "./toast";

const Playground = lazy(() => import("./play"));
const Docs = lazy(() => import("./docs"));
const loadOverlays = () => import("./chrome/overlays");
const Overlays = lazy(() => loadOverlays().then((m) => ({ default: m.Overlays })));

/** A page whose code didn't arrive (a dropped connection, or a tab left open across a release) offers a reload instead of a blank page. */
class PageLoad extends Component<{ page: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prev: { page: string }) {
    if (prev.page !== this.props.page && this.state.failed) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page-failed" role="alert">
        <h1>This page didn't load</h1>
        <p>The site may have just been updated. Reloading gets the current version.</p>
        <button type="button" className="btn btn-primary" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}

const onHash = (fn: () => void) => {
  addEventListener("hashchange", fn);
  return () => removeEventListener("hashchange", fn);
};

/** The saved theme for the tools; the front page is always the site's own dark one. */
function useTheme(home: boolean): [ThemeName, (t: ThemeName) => void] {
  const [saved, setSaved] = useState<ThemeName>(() => {
    if (typeof window === "undefined") return LANDING_THEME;
    const name = store.get("local", "iris-site-theme");
    return isTheme(name) ? name : defaultTheme();
  });
  const active = home ? LANDING_THEME : saved;
  useEffect(() => applyTheme(active), [active]);
  const set = useCallback((t: ThemeName) => {
    setSaved(t);
    store.set("local", "iris-site-theme", t);
  }, []);
  return [saved, set];
}

/** The renderer's chunk, asked for once the page is on screen. */
function useRenderer(): ComponentType<CardProps> | null {
  const [renderer, setRenderer] = useState<ComponentType<CardProps> | null>(null);
  useEffect(() => {
    let alive = true;
    void import("./renderer").then((m) => alive && setRenderer(() => m.Renderer));
    return () => {
      alive = false;
    };
  }, []);
  return renderer;
}

export type Overlay = "palette" | "menu" | null;

/** A layout effect in the browser; on the server, where the front page is rendered to HTML, there is no layout. */
const useAfterDraw = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function App({ initialHash = "" }: { initialHash?: string }) {
  const hash = useSyncExternalStore(
    onHash,
    () => location.hash,
    () => initialHash,
  );
  const route = parseRoute(hash);
  const home = route.page === "home";
  const [theme, setTheme] = useTheme(home);
  const renderer = useRenderer();
  const [overlay, setOverlay] = useState<Overlay>(null);
  // The overlays' code (palette, menus) is fetched at once when one is asked for. Before that: on the landing with
  // a mouse or a keyboard, at the first sign of reaching for it (the pointer or focus enters the nav, or a shortcut's
  // modifier goes down), so the first load doesn't carry it; elsewhere, where the nav shows the theme menu, and on
  // touch screens, where a tap is the only sign, when the page goes quiet.
  const [overlaysWanted, setOverlaysWanted] = useState(false);
  useEffect(() => {
    if (overlaysWanted) return;
    if (home && window.matchMedia("(hover: hover)").matches) {
      const warm = () => void loadOverlays();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Meta" || e.key === "Control") warm();
      };
      const onReach = (e: Event) => {
        if (e.target instanceof Element && e.target.closest(".nav")) warm();
      };
      addEventListener("keydown", onKey);
      addEventListener("pointerover", onReach);
      addEventListener("focusin", onReach);
      return () => {
        removeEventListener("keydown", onKey);
        removeEventListener("pointerover", onReach);
        removeEventListener("focusin", onReach);
      };
    }
    const idle = window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 1500));
    const id = idle(() => void loadOverlays().then(() => setOverlaysWanted(true)), { timeout: 4000 });
    return () => (window.cancelIdleCallback ?? clearTimeout)(id as number);
  }, [home, overlaysWanted]);
  const open = useCallback((o: Overlay) => {
    if (o) setOverlaysWanted(true);
    setOverlay(o);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        setOverlaysWanted(true);
        setOverlay((o) => (o === "palette" ? null : "palette"));
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.route = route.page === "home" ? "home" : "other";
    setOverlay(null);
  }, [route.page]);
  // Every address change, once its page has drawn: a new visit starts at the top, Back and Forward return
  // to where the page was left (site/scroll-memory.ts).
  useAfterDraw(() => settleScroll(), [hash]);
  // A new page starts keyboard and screen reader users at its content, not back at the top of the nav.
  // A family link is left alone: the index moves focus to that family's heading itself.
  const place = route.page === "components" ? `components/${route.name ?? ""}` : route.page;
  const landed = useRef(false);
  useEffect(() => {
    if (!landed.current) {
      landed.current = true;
      return;
    }
    if (!/^components\/family-/i.test(place)) document.getElementById("site-main")?.focus({ preventScroll: true });
  }, [place]);
  const title = routeTitle(route);
  useEffect(() => {
    document.title = title;
  }, [title]);
  return (
    <CardRenderer value={renderer}>
      <div className="site" data-page={route.page}>
        <button type="button" className="site-skip" onClick={() => document.getElementById("site-main")?.focus()}>
          Skip to content
        </button>
        <Nav page={route.page} theme={theme} setTheme={setTheme} open={open} overlays={overlaysWanted} />
        <main id="site-main" tabIndex={-1} className="site-main">
          {home ? (
            <Landing />
          ) : (
            <PageLoad page={route.page}>
              <Suspense fallback={<div className="page-loading" aria-busy="true" />}>{route.page === "play" ? <Playground shared={route.shared} badLink={route.badLink} surface={route.surface ?? null} /> : <Docs name={route.name} />}</Suspense>
            </PageLoad>
          )}
        </main>
        <Toasts />
        {overlaysWanted ? (
          <Suspense fallback={null}>
            <Overlays overlay={overlay} setOverlay={setOverlay} page={route.page} theme={theme} setTheme={setTheme} />
          </Suspense>
        ) : null}
      </div>
    </CardRenderer>
  );
}
