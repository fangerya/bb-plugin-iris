// What opens over the page: the command palette (Cmd+K), the phone menu and the theme menu.
// Loaded on its own, when the page goes quiet or one of them is asked for.
import { ArrowUpRight, Blocks, Check, Copy, CornerDownLeft, Home, Link2, SquareTerminal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Overlay } from "../app";
import type { Route } from "../route";
import { INSTALL, REPO, copyInstall, copyText } from "../share";
import { THEMES, THEME_NAMES, isTheme, type ThemeName } from "../themes";
import { toast } from "../toast";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "../ui/command";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, useCloseAbove } from "../ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { InstallCommand } from "./install";
import { GitHubMark, Mark } from "./mark";

function Swatch({ theme }: { theme: ThemeName }) {
  const [surface, accent] = THEMES[theme].swatch;
  return (
    <span className="ui-swatch" style={{ background: surface }} aria-hidden="true">
      <i style={{ background: accent }} />
    </span>
  );
}

/** The theme of the components and playground pages, as a menu in the nav. */
export function ThemeMenu({ theme, setTheme }: { theme: ThemeName; setTheme: (t: ThemeName) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="btn btn-ghost btn-icon" aria-label={`Theme: ${theme}`}>
        <Swatch theme={theme} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup>
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={(v) => isTheme(v) && setTheme(v)}>
            {THEME_NAMES.map((t) => (
              <DropdownMenuRadioItem key={t} value={t}>
                <Swatch theme={t} />
                {t}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const go = (hash: string) => {
  location.hash = hash;
};

function Palette({ open, close, page, theme, setTheme }: { open: boolean; close: () => void; page: Route["page"]; theme: ThemeName; setTheme: (t: ThemeName) => void }) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (open) setQuery("");
  }, [open]);
  const run = (fn: () => void) => () => {
    close();
    fn();
  };
  const pickTheme = (t: ThemeName) => {
    setTheme(t);
    if (page === "home") toast(`${t} is now the theme of the components and the playground.`);
  };
  // The list filters on the name, the family and the other names a component answers to.
  const components = useMemo(() => __IRIS_INDEX__.map(([id, name, family, aliases]) => ({ id, name, family, keywords: [family, ...aliases] })), []);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogTitle>Search Iris</DialogTitle>
        <DialogDescription>Find a component, go to a page, or run an action.</DialogDescription>
        <Command label="Search Iris" loop>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search components, pages and actions" end={<kbd className="kbd keys-only">esc</kbd>} />
          <CommandList>
            <CommandEmpty>Nothing matches "{query.slice(0, 40)}". Try a component's name, like Chart or Plan.</CommandEmpty>
            <CommandGroup heading="Pages">
              <CommandItem value="Home" keywords={["front page", "landing"]} onSelect={run(() => go("#/"))}>
                <Home />
                <span>Home</span>
              </CommandItem>
              <CommandItem value="Components" keywords={["catalog", "docs", "gallery", "browse"]} onSelect={run(() => go("#/components"))}>
                <Blocks />
                <span>Components</span>
                <CommandShortcut>{__IRIS_FAMILIES__.reduce((n, [, names]) => n + names.length, 0)} in {__IRIS_FAMILIES__.length} families</CommandShortcut>
              </CommandItem>
              <CommandItem value="Playground" keywords={["editor", "try", "play", "sandbox"]} onSelect={run(() => go("#/play"))}>
                <SquareTerminal />
                <span>Playground</span>
                <CommandShortcut>Write markup, see the card</CommandShortcut>
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Actions">
              <CommandItem value="Copy the install command" keywords={["install", INSTALL]} onSelect={run(() => void copyInstall())}>
                <Copy />
                <span>Copy the install command</span>
                <CommandShortcut className="mono">{INSTALL}</CommandShortcut>
              </CommandItem>
              <CommandItem value="Copy a link to this page" keywords={["share", "url"]} onSelect={run(() => void copyText(location.href, "Link copied."))}>
                <Link2 />
                <span>Copy a link to this page</span>
              </CommandItem>
              <CommandItem value="Open Iris on GitHub" keywords={["source", "repo", "readme", "docs"]} onSelect={run(() => window.open(REPO, "_blank", "noopener"))}>
                <GitHubMark />
                <span>Open Iris on GitHub</span>
                <CommandShortcut>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </CommandShortcut>
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Theme">
              {THEME_NAMES.map((t) => (
                <CommandItem key={t} value={`Theme: ${t}`} keywords={["theme", "color", THEMES[t].dark ? "dark" : "light"]} onSelect={run(() => pickTheme(t))}>
                  <Swatch theme={t} />
                  <span>{t}</span>
                  {t === theme ? (
                    <CommandShortcut>
                      <Check size={14} aria-label="Current theme" />
                    </CommandShortcut>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Components">
              {components.map((c) => (
                <CommandItem key={c.id} value={c.id} keywords={c.keywords} onSelect={run(() => go(`#/components/${c.id}`))}>
                  <span className="mono">{c.name}</span>
                  <CommandShortcut>{c.family}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          <div className="ui-command-foot keys-only" aria-hidden="true">
            <span>
              <kbd className="kbd">↑</kbd>
              <kbd className="kbd">↓</kbd>
              Move
            </span>
            <span>
              <kbd className="kbd">
                <CornerDownLeft size={11} />
              </kbd>
              Open
            </span>
            <span>
              <kbd className="kbd">⌘K</kbd>
              Close
            </span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

/** The last width at which the nav shows the menu button: the max-width of that rule in site/styles/chrome.css. */
const MENU_UP_TO = 900;

function PhoneMenu({ open, close, page }: { open: boolean; close: () => void; page: Route["page"] }) {
  useCloseAbove(open, MENU_UP_TO, close);
  const links = [
    { label: "Home", to: "#/", page: "home" },
    { label: "Components", to: "#/components", page: "components" },
    { label: "Playground", to: "#/play", page: "play" },
  ];
  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="ui-sheet" overlayClassName="s:hidden">
        <DialogTitle>Menu</DialogTitle>
        <DialogDescription>Every page of the site.</DialogDescription>
        <div className="sheet-top">
          <a href="#/" className="nav-brand" aria-label="Iris, home" onClick={close}>
            <Mark size={22} />
            <span>Iris</span>
          </a>
          <DialogClose className="btn btn-ghost btn-icon" aria-label="Close the menu">
            <X size={18} aria-hidden="true" />
          </DialogClose>
        </div>
        <nav className="sheet-links" aria-label="Site">
          {links.map((l) => (
            <a key={l.page} href={l.to} aria-current={page === l.page ? "page" : undefined} onClick={close}>
              {l.label}
            </a>
          ))}
          <a href={REPO}>
            GitHub
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <a href="https://getbb.app">
            bb
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </nav>
        <div className="sheet-foot">
          <InstallCommand />
          <p>Run it on a Mac with bb. New agent sessions learn Iris on their own.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Overlays({ overlay, setOverlay, page, theme, setTheme }: { overlay: Overlay; setOverlay: (o: Overlay) => void; page: Route["page"]; theme: ThemeName; setTheme: (t: ThemeName) => void }) {
  const close = () => setOverlay(null);
  return (
    <>
      <Palette open={overlay === "palette"} close={close} page={page} theme={theme} setTheme={setTheme} />
      <PhoneMenu open={overlay === "menu"} close={close} page={page} />
    </>
  );
}
