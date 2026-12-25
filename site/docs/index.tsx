// The components browser: a family list with search on the left; on the right either the index
// (every component as a live thumbnail, by family) or one component's page with its live example,
// its code and every prop. The plugin has its own gallery (ui/gallery.tsx); this one is the site's.
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Menu, Monitor, RotateCcw, Search, Smartphone, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AppFrame } from "../../ui/app-frame";
import { type ChunkName, loadChunk } from "../../ui/chunks";
import { CodeView } from "../editor";
import { useCard } from "../live";
import { copyText, playLink } from "../share";
import { swap } from "../swap";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, useCloseAbove } from "../ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";
import { ENTRIES, FAMILIES, OPENING, REACT_FAMILY, findEntry, firstSentence, matches, type Entry } from "./entries";
import { arrivedByHistory } from "../scroll-memory";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const familyId = (name: string) => `family-${slug(name)}`;
const IRIS_COUNT = ENTRIES.filter((e) => e.kind === "iris").length;
const KIT_COUNT = ENTRIES.length - IRIS_COUNT;

/** True when a key press belongs to something else: text entry, a live example, or a dialog. */
function keepKey(ev: KeyboardEvent): boolean {
  const t = ev.target instanceof Element ? ev.target : null;
  if (ev.defaultPrevented || ev.isComposing || ev.metaKey || ev.ctrlKey || ev.altKey || !t) return true;
  if (t instanceof HTMLElement && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return true;
  return Boolean(t.closest("[data-iris-stage], [role='dialog']"));
}

/** One component's example, drawn by the real renderer (or the sandboxed frame, for the React kit). */
function Example({ entry, bare }: { entry: Entry; bare?: boolean }) {
  const Card = useCard();
  if (entry.kind === "react") return <AppFrame source={entry.example} streaming={false} threadId={null} stateKey={null} kind="react" />;
  return Card ? <Card source={entry.example} bare={bare} /> : <div className="docs-wait" aria-hidden="true" />;
}

// ------------------------------------------------------------------ the family list

function Sidebar({ current, index, onGo, searchRef }: { current: Entry | null; /** The index is the page on screen. */ index: boolean; onGo?: () => void; searchRef?: React.RefObject<HTMLInputElement | null> }) {
  const [query, setQuery] = useState("");
  const q = query.trim();
  const found = useMemo(() => (q ? ENTRIES.filter((e) => matches(e, q)) : []), [q]);
  const active = useRef<HTMLAnchorElement | null>(null);
  // The current page is in view in the list, however it was reached. Only the list scrolls, and only when
  // the page's own link isn't in it already, so a click in the list doesn't move it.
  useLayoutEffect(() => {
    const link = active.current;
    const list = link?.closest(".docs-nav");
    if (!link || !list || !current) return;
    const at = link.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    if (at.top < box.top || at.bottom > box.bottom) list.scrollTop += at.top - box.top - (box.height - at.height) / 2;
  }, [current]);
  return (
    <>
      <div className="docs-search">
        <Search size={14} aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && found[0]) {
              location.hash = `#/components/${found[0].id}`;
              setQuery("");
              onGo?.();
            } else if (e.key === "Escape" && query) {
              e.preventDefault();
              setQuery("");
            }
          }}
          placeholder="Search components"
          aria-label="Search components"
          aria-keyshortcuts="/"
          autoComplete="off"
          spellCheck={false}
        />
        {query ? null : (
          <kbd className="kbd keys-only" aria-hidden="true">
            /
          </kbd>
        )}
      </div>
      <nav className="docs-nav" aria-label="Components">
        {q ? (
          found.length ? (
            <ul>
              {found.map((e) => (
                <li key={e.id}>
                  <a href={`#/components/${e.id}`} data-entry={e.id} aria-current={current?.id === e.id ? "page" : undefined} onClick={onGo}>
                    <span className="mono">{e.name}</span>
                    <span className="docs-nav-hint">{e.family}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="docs-nav-none">No component matches "{q.slice(0, 40)}".</p>
          )
        ) : (
          <>
            <ul>
              <li>
                <a href="#/components" aria-current={index ? "page" : undefined} onClick={onGo}>
                  All components
                  <span className="docs-nav-hint">{IRIS_COUNT}</span>
                </a>
              </li>
            </ul>
            {FAMILIES.map((f) => (
              <section key={f.name} aria-labelledby={`nav-${familyId(f.name)}`}>
                <h2 id={`nav-${familyId(f.name)}`}>
                  <a href={`#/components/family-${encodeURIComponent(f.name)}`} onClick={onGo}>
                    {f.name}
                  </a>
                </h2>
                <ul>
                  {f.entries.map((e) => (
                    <li key={e.id}>
                      <a ref={current?.id === e.id ? active : undefined} href={`#/components/${e.id}`} data-entry={e.id} aria-current={current?.id === e.id ? "page" : undefined} className="mono" onClick={onGo}>
                        {e.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </nav>
    </>
  );
}

// ------------------------------------------------------------------ the index

/**
 * The widths a tile's example may be laid out at, in px. It is drawn at the narrowest one at which, scaled to the
 * tile's own width, it fits the tile's height: a two-line example stays near full size and fills its tile, a tall
 * card is laid out wider and so drawn smaller.
 */
const LAYOUTS = [240, 280, 330, 390, 460, 560, 680, 820];

/** A tile's picture: the component's own example, fitted to the tile, not interactive, alive only near the screen. */
function Thumb({ entry }: { entry: Entry }) {
  const art = useRef<HTMLDivElement | null>(null);
  const inner = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  // The room the tile has, the layout width in use, the example's height at that width, and how often it started over.
  const [fit, setFit] = useState({ w: 0, room: 0, step: 0, h: 0, at: -1, again: 0 });
  useEffect(() => {
    const el = art.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setNear(entries.some((e) => e.isIntersecting)), { rootMargin: "500px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const box = art.current;
    const el = inner.current;
    if (!near || !box || !el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const style = getComputedStyle(box);
      const w = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const room = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const h = el.offsetHeight;
      setFit((f) => {
        const first = Math.max(0, LAYOUTS.findIndex((l) => l >= w));
        // A tile that changed size starts over from the narrowest layout that isn't drawn larger than life. So does
        // an example that got much shorter at the same width (its loading state was taller), twice at most.
        const resized = Math.abs(f.w - w) > 8 || Math.abs(f.room - room) > 8;
        const shrank = !resized && f.at === f.step && f.step > first && h < f.h * 0.7 && f.again < 2;
        let step = resized || shrank ? first : f.step;
        // Too tall at this width: one wider. Only ever wider between fresh starts, so it settles. And never below
        // 45% of its size: past that it is cropped, which reads better than a speck.
        // (h was measured at the layout in use, f.step: it says nothing about another one.)
        if (step === f.step && h * (w / LAYOUTS[step]) > room + 1 && step < LAYOUTS.length - 1 && LAYOUTS[step + 1] <= w / 0.45) step++;
        const again = resized ? 0 : f.again + (shrank ? 1 : 0);
        return f.w === w && f.room === room && f.step === step && f.h === h && f.at === f.step ? f : { w, room, step, h, at: f.step, again };
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    ro.observe(el);
    return () => ro.disconnect();
  }, [near]);
  // Shown once the fit has held still for a moment, so the example arrives at its size instead of snapping to it.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (shown || !fit.w) return;
    const timer = setTimeout(() => setShown(true), 160);
    return () => clearTimeout(timer);
  }, [fit, shown]);
  const layout = LAYOUTS[fit.step];
  const scale = fit.w ? fit.w / layout : 1;
  return (
    <div ref={art} className="idx-art" aria-hidden="true" inert>
      {near ? (
        <div className="idx-fit" data-shown={shown ? "" : undefined} style={{ height: fit.w ? Math.ceil(fit.h * scale) : undefined, visibility: shown ? undefined : "hidden" }}>
          <div ref={inner} className="idx-scale" data-iris-stage="" style={{ width: layout, transform: `scale(${scale})` }}>
            <Example entry={entry} bare />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Tile({ entry }: { entry: Entry }) {
  return (
    <a className="idx-tile" href={`#/components/${entry.id}`}>
      <Thumb entry={entry} />
      <span className="idx-meta">
        <span className="idx-name mono">{entry.name}</span>
        <span className="idx-sum">{firstSentence(entry.summary)}</span>
      </span>
    </a>
  );
}

function Index({ family }: { family: string | null }) {
  useEffect(() => {
    if (!family) return;
    const el = document.getElementById(familyId(family));
    // Back, Forward and a reload return to where the page was; only a new visit opens at the family.
    if (!arrivedByHistory()) el?.scrollIntoView({ block: "start" });
    el?.focus({ preventScroll: true });
  }, [family]);
  return (
    <div className="idx">
      <header className="doc-head">
        <h1>Components</h1>
        <p className="doc-lead">
          {IRIS_COUNT} components in {FAMILIES.length - 1} families, and the {KIT_COUNT} parts of the React kit. Each page has a live example, its code and every prop.{" "}
          <span className="keys-only">
            Press <kbd className="kbd">/</kbd> to search, or <kbd className="kbd">⌘K</kbd> from anywhere.
          </span>
        </p>
      </header>
      <section className="idx-family idx-first" aria-labelledby="idx-first-title">
        <h2 id="idx-first-title">Start with these</h2>
        <p className="idx-note">Eight cards that show the range. Every component follows, family by family.</p>
        <ul className="idx-top">
          {OPENING.map((e) => (
            <li key={e.id}>
              <Tile entry={e} />
            </li>
          ))}
        </ul>
      </section>
      {FAMILIES.map((f) => (
        <section key={f.name} className="idx-family" aria-labelledby={familyId(f.name)}>
          <h2 id={familyId(f.name)} tabIndex={-1}>
            {f.name} <span>{f.entries.length}</span>
          </h2>
          {f.name === REACT_FAMILY ? <p className="idx-note">The parts an agent imports in an <code className="mono">```iris-react</code> block, which runs in a sandboxed frame.</p> : null}
          <ul className="idx-grid">
            {f.entries.map((e) => (
              <li key={e.id}>
                <Tile entry={e} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ one component

function PropsTable({ entry }: { entry: Entry }) {
  return (
    <div className="props">
      <table>
        <thead>
          <tr>
            <th scope="col">Prop</th>
            <th scope="col">Type</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {entry.props.map((p) => (
            <tr key={p.name}>
              <th scope="row">
                <code className="mono">{p.name}</code>
                {p.required ? <span className="props-req">required</span> : null}
              </th>
              <td>
                <code className="mono props-type">{p.type}</code>
                {p.def !== undefined ? (
                  <span className="props-def">
                    Default <code className="mono">{JSON.stringify(p.def)}</code>
                  </span>
                ) : null}
              </td>
              <td>{p.doc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Detail({ entry }: { entry: Entry }) {
  const at = ENTRIES.indexOf(entry);
  const prev = ENTRIES[at - 1] ?? null;
  const next = ENTRIES[at + 1] ?? null;
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [width, setWidth] = useState<"full" | "phone">("full");
  const [run, setRun] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <article className="doc">
      <header className="doc-head">
        <p className="doc-crumb">
          <a href="#/components">Components</a>
          <span aria-hidden="true">/</span>
          <a href={`#/components/family-${encodeURIComponent(entry.family)}`}>{entry.family}</a>
        </p>
        <h1>{entry.name}</h1>
        <p className="doc-lead">{entry.summary}</p>
        {entry.aliases.length ? (
          <p className="doc-aka">
            Also answers to
            {entry.aliases.map((a) => (
              <code key={a} className="mono">
                {a}
              </code>
            ))}
          </p>
        ) : null}
      </header>

      <Tabs value={tab} onValueChange={(v) => swap(() => setTab(v === "code" ? "code" : "preview"))} className="doc-frame">
        <div className="doc-bar">
          <TabsList aria-label={`${entry.name} views`}>
            <TabsTrigger value="preview">Preview</TabsTrigger>
            <TabsTrigger value="code">Code</TabsTrigger>
          </TabsList>
          <div className="doc-tools">
            {tab === "preview" ? (
              <>
                <ToggleGroup className="doc-width" value={[width]} onValueChange={(v) => v[0] && setWidth(v[0] === "phone" ? "phone" : "full")} aria-label="Preview width">
                  <ToggleGroupItem value="full" aria-label="Full width" title="Full width">
                    <Monitor size={14} aria-hidden="true" />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="phone" aria-label="Phone width" title="Phone width">
                    <Smartphone size={14} aria-hidden="true" />
                  </ToggleGroupItem>
                </ToggleGroup>
                <button type="button" className="btn btn-ghost btn-icon" onClick={() => swap(() => setRun((n) => n + 1))} aria-label="Reset the example" title="Reset">
                  <RotateCcw size={14} aria-hidden="true" />
                </button>
              </>
            ) : null}
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => void copyText(entry.example, "Code copied.").then(setCopied)} aria-label="Copy the code" title="Copy the code">
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            </button>
            {entry.kind === "iris" ? (
              <a className="btn doc-open" href={playLink(entry.example)}>
                <span>
                  <span className="doc-open-lead">Open in the </span>playground
                </span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
        <TabsContent value="preview" className="doc-stage docs-stage" data-iris-stage={entry.id}>
          <div key={run} className="doc-stage-inner" data-width={width}>
            <Example entry={entry} />
          </div>
        </TabsContent>
        <TabsContent value="code" className="doc-code" tabIndex={0}>
          <CodeView source={entry.example} />
        </TabsContent>
      </Tabs>

      {entry.props.length ? (
        <section aria-labelledby="doc-props">
          <h2 id="doc-props">
            Props <span>{entry.props.length}</span>
          </h2>
          <PropsTable entry={entry} />
        </section>
      ) : null}

      <nav className="doc-pager" aria-label="Previous and next component">
        {prev ? (
          <a href={`#/components/${prev.id}`} rel="prev">
            <span>
              <ArrowLeft size={13} aria-hidden="true" />
              Previous
            </span>
            <b className="mono">{prev.name}</b>
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a href={`#/components/${next.id}`} rel="next" data-next="">
            <span>
              Next
              <ArrowRight size={13} aria-hidden="true" />
            </span>
            <b className="mono">{next.name}</b>
          </a>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}

/** How many single-letter edits turn one word into the other. */
function edits(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** Names close to one that isn't in the catalog: one inside the other, or a few letters apart. */
function closest(name: string): Entry[] {
  const q = name.toLowerCase().replace(/^react-/, "");
  if (!q) return [];
  const far = Math.max(2, Math.floor(q.length / 3));
  return ENTRIES.filter((e) => e.kind === "iris")
    .map((e) => {
      const n = e.name.toLowerCase();
      return { e, d: n.includes(q) || q.includes(n) ? 0 : edits(q, n) };
    })
    .filter((x) => x.d <= far)
    .sort((x, y) => x.d - y.d)
    .slice(0, 5)
    .map((x) => x.e);
}

function Missing({ name }: { name: string }) {
  const near = closest(name);
  return (
    <div className="doc doc-missing" role="alert">
      <p className="doc-crumb">
        <a href="#/components">Components</a>
      </p>
      <h1>Nothing here is named "{name.slice(0, 60)}"</h1>
      <p className="doc-lead">This link doesn't match a page or a component. It may have been renamed, or the link may be cut short.</p>
      {near.length ? (
        <>
          <h2>Close matches</h2>
          <ul className="doc-near">
            {near.map((e) => (
              <li key={e.id}>
                <a href={`#/components/${e.id}`}>
                  <b className="mono">{e.name}</b>
                  <span>{firstSentence(e.summary)}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="doc-missing-actions">
        <a className="btn btn-primary btn-lg" href="#/components">
          Browse every component
        </a>
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ the page

declare const __IRIS_CHUNKS__: Record<string, ChunkName>;

/** Fetches the code a component's example draws with, so its page opens with the card and not a placeholder. A chunk that fails is left to the card, which says so. */
export async function warm(name: string): Promise<void> {
  const entry = findEntry(name);
  if (!entry) return;
  const tags = [...entry.example.matchAll(/<([A-Z]\w*)/g)].map((m) => __IRIS_CHUNKS__[m[1]]);
  const chunks: ChunkName[] = entry.kind === "iris" ? tags.filter(Boolean) : ["react-app", "react-runtime"];
  await Promise.allSettled([...new Set(chunks)].map((c) => loadChunk(c)));
}

export default function Docs({ name }: { name: string }) {
  const family = /^family-/i.test(name) ? (FAMILIES.find((f) => slug(f.name) === slug(name.slice(7)))?.name ?? null) : null;
  const entry = name && !family ? findEntry(name) : null;
  const missing = Boolean(name) && !family && !entry;
  const search = useRef<HTMLInputElement | null>(null);
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  // The list is a sheet only while the sidebar is hidden: up to the max-width of that rule in site/styles/docs.css.
  useCloseAbove(menu, 860, closeMenu);
  // "/" puts the cursor in the search field, from anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || keepKey(e)) return;
      e.preventDefault();
      if (search.current?.offsetParent) search.current.focus();
      else setMenu(true);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="docs">
      <aside className="docs-side">
        <Sidebar current={entry} index={!entry && !missing} searchRef={search} />
      </aside>
      <div className="docs-sub">
        <button type="button" className="btn" onClick={() => setMenu(true)} aria-haspopup="dialog">
          <Menu size={14} aria-hidden="true" />
          Browse
        </button>
        <span className="mono">{entry ? entry.name : missing ? "Not found" : "All components"}</span>
      </div>
      <Dialog open={menu} onOpenChange={setMenu}>
        <DialogContent className="ui-sheet docs-sheet" overlayClassName="s:hidden">
          <DialogTitle>Components</DialogTitle>
          <DialogDescription>Every component, by family.</DialogDescription>
          <div className="sheet-top">
            <span className="docs-sheet-title">Components</span>
            <DialogClose className="btn btn-ghost btn-icon" aria-label="Close the list">
              <X size={18} aria-hidden="true" />
            </DialogClose>
          </div>
          <Sidebar current={entry} index={!entry && !missing} onGo={closeMenu} />
        </DialogContent>
      </Dialog>
      <div className="docs-main">
        <div className="docs-col">{missing ? <Missing name={name} /> : entry ? <Detail key={entry.id} entry={entry} /> : <Index family={family} />}</div>
      </div>
    </div>
  );
}
