// The bar across the top of every page: the mark, the three places to go, search and install.
import { Menu, Search } from "lucide-react";
import { Suspense, lazy, useEffect, useState } from "react";
import type { Overlay } from "../app";
import type { Route } from "../route";
import { REPO, copyInstall } from "../share";
import type { ThemeName } from "../themes";
import { Extra } from "./extra";
import { GitHubMark, Mark } from "./mark";
import { Swatch } from "./swatch";

const ThemeMenu = lazy(() => import("./overlays").then((m) => ({ default: m.ThemeMenu })));

export const PAGES = [
  { label: "Components", to: "#/components", page: "components" },
  { label: "Playground", to: "#/play", page: "play" },
] as const;

export function Nav({ page, theme, setTheme, open }: { page: Route["page"]; theme: ThemeName; setTheme: (t: ThemeName) => void; open: (o: Overlay) => void }) {
  const home = page === "home";
  // The playground uses the whole window, and so does its bar; every other page sits in the front page's column.
  const wide = page === "play";
  // The theme button is in place from the first paint and stays the same element, so it keeps the focus. The menu
  // takes its place when it is asked for.
  const [asked, setAsked] = useState(false);
  // The front page has no theme button, so the next page with one starts with its menu closed.
  useEffect(() => {
    if (home) setAsked(false);
  }, [home]);
  const themeButton = (
    <button type="button" className="btn btn-ghost btn-icon" aria-label={`Theme: ${theme}`} aria-haspopup="menu" aria-expanded={false} onClick={() => setAsked(true)} onKeyDown={(e) => (e.key === "ArrowDown" || e.key === "ArrowUp") && (e.preventDefault(), setAsked(true))}>
      <Swatch theme={theme} />
    </button>
  );
  return (
    <header className="nav" data-wide={wide ? "" : undefined}>
      <div className={wide ? "nav-row nav-row-wide" : "wrap nav-row"}>
        <a href="#/" className={wide ? "nav-brand" : "nav-brand inset-l"} aria-label="Iris, home">
          <Mark size={22} />
          <span>Iris</span>
        </a>
        <nav className="nav-links" aria-label="Site">
          {PAGES.map((p) => (
            <a key={p.page} href={p.to} aria-current={page === p.page ? "page" : undefined}>
              {p.label}
            </a>
          ))}
          <a href={REPO}>GitHub</a>
          <a href="https://getbb.app">bb</a>
        </nav>
        <div className={wide ? "nav-end" : "nav-end inset-r"}>
          <button type="button" className="nav-search" onClick={() => open("palette")} aria-label="Search components, pages and actions" aria-keyshortcuts="Meta+K Control+K">
            <Search size={14} aria-hidden="true" />
            <span>Search</span>
            <kbd className="kbd">⌘K</kbd>
          </button>
          {home ? null : asked ? (
            <Extra fallback={themeButton} onFail={() => setAsked(false)}>
              <Suspense fallback={themeButton}>
                <ThemeMenu theme={theme} setTheme={setTheme} />
              </Suspense>
            </Extra>
          ) : (
            themeButton
          )}
          {wide ? (
            <a href={REPO} className="btn btn-ghost btn-icon nav-github" aria-label="Iris on GitHub">
              <GitHubMark />
            </a>
          ) : null}
          <button type="button" className="btn btn-primary nav-install" onClick={() => void copyInstall()}>
            Install
          </button>
          <button type="button" className="btn btn-ghost btn-icon nav-menu" onClick={() => open("menu")} aria-label="Open the menu" aria-haspopup="dialog">
            <Menu size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
