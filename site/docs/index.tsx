// The components browser, laid out like the front page: one centered column, two-tone headings, and
// live examples in frames split by hairlines. The index opens on eight cards that show the range and
// goes on family by family; a component's page has its live example, its code and every prop. Both
// share the family list on the left. The plugin has its own gallery (ui/gallery.tsx); this one is the site's.
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, Copy, Menu, Monitor, RotateCcw, Search, Smartphone, X } from "lucide-react";
import { type ReactNode, type RefObject, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AppFrame } from "../../ui/app-frame";
import { type ChunkName, loadChunk } from "../../ui/chunks";
import { CodeView } from "../editor";
import { STRIP_SAMPLE } from "../examples";
import { Footer } from "../landing/install";
import { useCard } from "../live";
import { copyText, encode, playLink } from "../share";
import { swap } from "../swap";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, useCloseAbove } from "../ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";
import { ENTRIES, FAMILIES, FAMILY_LINES, OPENING, REACT_FAMILY, findEntry, firstSentence, matches, type Entry } from "./entries";
import { arrivedByHistory } from "../scroll-memory";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const familyId = (name: string) => `family-${slug(name)}`;
const familyLink = (name: string) => `#/components/family-${encodeURIComponent(name)}`;
const inList = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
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

/** The entries a query finds, those it names first. */
function search(query: string): Entry[] {
  const q = query.trim().toLowerCase();
  const named = (e: Entry) => (e.name.toLowerCase().startsWith(q) ? 0 : e.name.toLowerCase().includes(q) ? 1 : 2);
  return ENTRIES.filter((e) => matches(e, q)).sort((a, b) => named(a) - named(b));
}

/**
 * The search of the page on screen, kept in its history entry: Back returns to the results, not to the
 * full index at the place the results were scrolled to.
 */
const QUERY_KEY = "irisSearch";
function savedQuery(): string {
  if (typeof window === "undefined") return "";
  const state: unknown = history.state;
  const q = state !== null && typeof state === "object" ? (state as Record<string, unknown>)[QUERY_KEY] : null;
  return typeof q === "string" ? q : "";
}
function saveQuery(query: string) {
  if (savedQuery() !== query) history.replaceState({ ...(history.state as object | null), [QUERY_KEY]: query }, "");
}

function SearchField({ query, setQuery, onGo, fieldRef, large }: { query: string; setQuery: (q: string) => void; /** After Enter opened the best match. */ onGo?: (query: string) => void; fieldRef?: RefObject<HTMLInputElement | null>; large?: boolean }) {
  return (
    <div className="docs-search" data-large={large ? "" : undefined}>
      <Search size={large ? 16 : 14} aria-hidden="true" />
      <input
        ref={fieldRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && query.trim()) {
            // Searched here and now: the list on screen may still be catching up with fast typing.
            const first = search(query)[0];
            if (!first) return;
            onGo?.(query);
            location.hash = `#/components/${first.id}`;
          } else if (e.key === "Escape" && query) {
            e.preventDefault();
            setQuery("");
          }
        }}
        placeholder={large ? "Search by name, or by what it shows" : "Search components"}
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
  );
}

// ------------------------------------------------------------------ the family list

/** The family the index is scrolled to: the last one whose heading has passed under the nav. */
function useFamilyInView(on: boolean): string | null {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    if (!on || typeof IntersectionObserver === "undefined") return setName(null);
    const sections = [...document.querySelectorAll<HTMLElement>("[data-family]")];
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
        const at = sections.find((el) => seen.has(el));
        if (at) setName(at.dataset.family ?? null);
        else if (sections[0] && sections[0].getBoundingClientRect().top > 0) setName(null);
      },
      { rootMargin: "-120px 0px -72% 0px" },
    );
    for (const el of sections) io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return name;
}

function FamilyList({ current, index, family = null, spy, onGo, fieldRef, find }: { current: Entry | null; /** The index is the page on screen. */ index: boolean; /** The family its address names. */ family?: string | null; /** Follows the index as it scrolls. */ spy?: boolean; onGo?: () => void; fieldRef?: RefObject<HTMLInputElement | null>; /** Carries its own search field. */ find?: boolean }) {
  const [query, setQuery] = useState("");
  const q = query.trim();
  const found = useMemo(() => (q ? search(q) : []), [q]);
  const inView = useFamilyInView(Boolean(spy));
  const here = current?.family ?? (spy ? inView : family);
  // The current component's family stands open; any other opens beside its count. Going to another family
  // opens that one too and closes none, so no row moves under the pointer.
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(current ? [current.family] : []));
  const [was, setWas] = useState(current?.family);
  if (current?.family !== was) {
    setWas(current?.family);
    if (current && !open.has(current.family)) setOpen(new Set([...open, current.family]));
  }
  const toggle = (name: string) =>
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  const active = useRef<HTMLAnchorElement | null>(null);
  // The current page is in view in the list, however it was reached. Only the list scrolls, and only when
  // the page's own link isn't in it already, so a click in the list doesn't move it.
  useLayoutEffect(() => {
    const link = active.current;
    const list = link?.closest(".docs-nav");
    if (!link || !list) return;
    const at = link.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    // The list fades out over its padding: a link in there is as good as out of view.
    const { paddingTop, paddingBottom } = getComputedStyle(list);
    if (at.top < box.top + parseFloat(paddingTop) || at.bottom > box.bottom - parseFloat(paddingBottom)) list.scrollTop += at.top - box.top - (box.height - at.height) / 2;
  }, [current, here]);
  return (
    <>
      {find ? <SearchField query={query} setQuery={setQuery} onGo={() => { setQuery(""); onGo?.(); }} fieldRef={fieldRef} /> : null}
      <nav className="docs-nav" aria-label="Component families">
        {q ? (
          found.length ? (
            <ul>
              {found.map((e) => (
                <li key={e.id}>
                  <a href={`#/components/${e.id}`} data-entry={e.id} aria-current={current?.id === e.id ? "page" : undefined} onClick={onGo}>
                    {e.name}
                    <span className="docs-nav-hint">{e.family}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="docs-nav-none">No component matches "{q.slice(0, 40)}".</p>
          )
        ) : (
          <ul>
            <li>
              <a href="#/components" aria-current={index && !here ? "page" : undefined} onClick={onGo}>
                All components
                <span className="docs-nav-hint">{IRIS_COUNT}</span>
              </a>
            </li>
            {FAMILIES.map((f) => (
              <li key={f.name} data-open={open.has(f.name) ? "" : undefined}>
                <div className="docs-nav-family">
                  <a ref={!current && here === f.name ? active : undefined} href={familyLink(f.name)} aria-current={!current && here === f.name ? "location" : undefined} data-here={here === f.name ? "" : undefined} onClick={onGo}>
                    {f.name}
                  </a>
                  <button type="button" aria-expanded={open.has(f.name)} aria-label={`${f.name}: ${f.entries.length} ${f.entries.length === 1 ? "component" : "components"}`} onClick={() => toggle(f.name)}>
                    {f.entries.length}
                    <ChevronRight size={12} aria-hidden="true" />
                  </button>
                </div>
                {open.has(f.name) ? (
                  <ul>
                    {f.entries.map((e) => (
                      <li key={e.id}>
                        <a ref={current?.id === e.id ? active : undefined} href={`#/components/${e.id}`} data-entry={e.id} aria-current={current?.id === e.id ? "page" : undefined} onClick={onGo}>
                          {e.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </nav>
    </>
  );
}

// ------------------------------------------------------------------ the index

/**
 * The widths a cell's example may be laid out at, in px. It is drawn at the narrowest one at which, scaled to the
 * cell's own width, it fits the cell's height: a two-line example stays near full size and fills its cell, a tall
 * card is laid out wider and so drawn smaller.
 */
const LAYOUTS = [240, 280, 330, 390, 460, 560, 680, 820];

/** The widest an example is drawn in a cell, in px; a cell wider than that centers it. */
const WIDEST = 640;

/** A cell's picture: the component's own example, fitted to the tile, not interactive, alive only near the screen. */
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
      const w = Math.min(WIDEST, box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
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
        // 60% of its size: past that it runs off the foot of the cell, which reads better than small print.
        // (h was measured at the layout in use, f.step: it says nothing about another one.)
        if (step === f.step && h * (w / LAYOUTS[step]) > room + 1 && step < LAYOUTS.length - 1 && LAYOUTS[step + 1] <= w / 0.6) step++;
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
        <div className="idx-fit" data-shown={shown ? "" : undefined} style={{ width: fit.w || undefined, height: fit.w ? Math.ceil(fit.h * scale) : undefined, visibility: shown ? undefined : "hidden" }}>
          <div ref={inner} className="idx-scale" data-iris-stage="" style={{ width: layout, transform: `scale(${scale})` }}>
            <Example entry={entry} bare />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** One component in a frame: its name and what it is, then the example itself. */
function Cell({ entry }: { entry: Entry }) {
  return (
    <li className="ix-cell">
      <a href={`#/components/${entry.id}`}>
        <span className="cap">
          <b>{entry.name}.</b> {firstSentence(entry.summary).replace(/[.\s]+$/, "")}.
        </span>
        <Thumb entry={entry} />
      </a>
    </li>
  );
}

function Cells({ entries, opening }: { entries: Entry[]; opening?: boolean }) {
  return (
    <ul className="frame ix-frame" data-opening={opening ? "" : undefined}>
      {entries.map((e) => (
        <Cell key={e.id} entry={e} />
      ))}
    </ul>
  );
}

function IndexHero({ query, setQuery, fieldRef }: { query: string; setQuery: (q: string) => void; fieldRef: RefObject<HTMLInputElement | null> }) {
  return (
    <header className="ix-hero">
      <div className="wrap">
        <div className="inset">
          <h1>
            {IRIS_COUNT} components. <span>Each with a live example, its code and every prop.</span>
          </h1>
          <p className="hero-lead">
            They come in {FAMILIES.length - 1} families, drawn here by the renderer bb uses. The React kit adds {KIT_COUNT} parts for apps with logic of their own.
          </p>
          <SearchField query={query} setQuery={setQuery} onGo={saveQuery} fieldRef={fieldRef} large />
        </div>
      </div>
    </header>
  );
}

function Index({ family, again, list, fieldRef }: { family: string | null; /** Goes up when a link to the page on screen is followed. */ again: number; list: ReactNode; fieldRef: RefObject<HTMLInputElement | null> }) {
  const [query, setQuery] = useState(savedQuery);
  // Another address, or the same one asked for again: its own search, which for a new visit is none.
  const [at, setAt] = useState({ family, again });
  if (at.family !== family || at.again !== again) {
    setAt({ family, again });
    setQuery(at.again !== again ? "" : savedQuery());
  }
  useEffect(() => {
    // Not on every key: Safari allows 100 changes to the history in 30 seconds.
    const timer = setTimeout(() => saveQuery(query), query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query]);
  const q = useDeferredValue(query.trim());
  const found = useMemo(() => (q ? search(q) : []), [q]);
  // Opens at the family the address names, once the families are what is drawn (a search may be giving way to them).
  const opened = useRef({ family: null as string | null, again });
  const searching = Boolean(q || query.trim());
  useEffect(() => {
    const asked = opened.current.again !== again;
    if (searching || (opened.current.family === family && !asked)) return;
    opened.current = { family, again };
    if (!family) {
      if (asked) window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const el = document.getElementById(familyId(family));
    // Back, Forward and a reload return to where the page was; only a new visit opens at the family.
    if (asked || !arrivedByHistory()) el?.scrollIntoView({ block: "start" });
    el?.focus({ preventScroll: true });
  }, [family, again, searching]);
  return (
    <>
      <IndexHero query={query} setQuery={setQuery} fieldRef={fieldRef} />
      <p className="sr" role="status">
        {q ? (found.length ? `${found.length} ${found.length === 1 ? "match" : "matches"} for "${q.slice(0, 40)}"` : `No match for "${q.slice(0, 40)}"`) : ""}
      </p>
      {q ? (
        <section className="wrap ix-found" aria-labelledby="ix-found-title">
          <h2 id="ix-found-title" className="inset">
            {found.length ? `${found.length} ${found.length === 1 ? "match" : "matches"}` : "No match"} <span>for "{q.slice(0, 40)}"</span>
          </h2>
          {found.length ? (
            <Cells entries={found} />
          ) : (
            <p className="inset ix-none">
              Try what it shows, such as "tests" or "timeline".{" "}
              <button type="button" className="pane-link" onClick={() => setQuery("")}>
                Clear the search
              </button>
            </p>
          )}
        </section>
      ) : (
        <>
          <section className="wrap ix-first" aria-labelledby="ix-first-title">
            <h2 id="ix-first-title" className="inset">
              Start with these eight. <span>They show the range.</span>
            </h2>
            <Cells entries={OPENING} opening />
          </section>
          <div className="ix-all">
            <div className="wrap docs-cols">
              {list}
              <div className="docs-main">
                {FAMILIES.map((f) => (
                  <section key={f.name} className="ix-family" data-family={f.name} aria-labelledby={familyId(f.name)}>
                    <h2 id={familyId(f.name)} tabIndex={-1}>
                      {f.name}. <span>{FAMILY_LINES[f.name]}</span>
                    </h2>
                    {f.name === REACT_FAMILY ? <p className="ix-note">An agent imports them in an <code className="mono">```iris-react</code> block, which runs in a sandboxed frame.</p> : null}
                    <Cells entries={f.entries} />
                  </section>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ one component

function PropsTable({ entry }: { entry: Entry }) {
  return (
    <div className="frame props">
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
  // Its neighbors in the family, the ones after it first.
  const family = FAMILIES.find((f) => f.name === entry.family)?.entries ?? [];
  const mine = family.indexOf(entry);
  const more = [...family.slice(mine + 1), ...family.slice(0, mine)].slice(0, 3);
  const required = entry.props.filter((p) => p.required).map((p) => p.name);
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
          <a href={familyLink(entry.family)}>{entry.family}</a>
        </p>
        <h1>{entry.name}</h1>
        <p className="hero-lead">{entry.summary}</p>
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

      <div className="frame doc-frame">
        <div className="pane-bar">
          <span>What bb draws</span>
          <span className="pane-bar-end doc-tools">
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
          </span>
        </div>
        <div className="doc-stage docs-stage" data-iris-stage={entry.id}>
          <div key={run} className="doc-stage-inner" data-width={width}>
            <Example entry={entry} />
          </div>
        </div>
        <div className="doc-source">
          <div className="pane-bar">
            <span className="mono">{entry.kind === "react" ? "```iris-react" : "```iris"}</span>
            <span className="pane-bar-end">
              <button type="button" className="pane-link" onClick={() => void copyText(entry.example, "Code copied.").then(setCopied)}>
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                Copy
              </button>
              {entry.kind === "iris" ? (
                <a className="pane-link" href={playLink(entry.example)}>
                  <span>
                    <span className="doc-open-lead">Open in the </span>
                    <span className="doc-open-word">playground</span>
                  </span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              ) : null}
            </span>
          </div>
          <div className="doc-code" tabIndex={0} role="region" aria-label={`${entry.name}, the code`}>
            <CodeView source={entry.example} />
          </div>
        </div>
      </div>

      {entry.props.length ? (
        <section aria-labelledby="doc-props">
          <h2 id="doc-props">
            {entry.props.length} {entry.props.length === 1 ? "prop" : "props"}. <span>{required.length ? `${inList(required)} ${required.length === 1 ? "is" : "are"} required.` : entry.props.length === 1 ? "It is optional." : "All of them are optional."}</span>
          </h2>
          <PropsTable entry={entry} />
        </section>
      ) : null}

      {more.length ? (
        <section aria-labelledby="doc-more">
          <h2 id="doc-more">
            More in {entry.family}. <span>{FAMILY_LINES[entry.family]}</span>
          </h2>
          <Cells entries={more} />
        </section>
      ) : null}

      <nav className="frame doc-pager" aria-label="Previous and next component">
        {prev ? (
          <a href={`#/components/${prev.id}`} rel="prev">
            <span>
              <ArrowLeft size={13} aria-hidden="true" />
              Previous
            </span>
            <b>{prev.name}</b>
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
            <b>{next.name}</b>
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
      <p className="hero-lead">This link doesn't match a page or a component. It may have been renamed, or the link may be cut short.</p>
      {near.length ? (
        <>
          <h2>Close matches</h2>
          <ul className="doc-near">
            {near.map((e) => (
              <li key={e.id}>
                <a href={`#/components/${e.id}`}>
                  <b>{e.name}</b>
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
  const field = useRef<HTMLInputElement | null>(null);
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  // The list is a sheet only while the column is hidden: up to the max-width of that rule in site/styles/docs.css.
  useCloseAbove(menu, 860, closeMenu);
  // "/" puts the cursor in the search field, from anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || keepKey(e)) return;
      e.preventDefault();
      if (field.current?.offsetParent) field.current.focus();
      else setMenu(true);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  // A link to the address already on screen changes nothing in the browser, but the person asked to go there:
  // the index drops its search and opens at the place again.
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a[href^='#/components']") : null;
      if (link && link.getAttribute("href") === location.hash) setAgain((n) => n + 1);
    };
    addEventListener("click", onClick);
    return () => removeEventListener("click", onClick);
  }, []);
  const index = !entry && !missing;
  const list = (
    <aside className="docs-side">
      <FamilyList current={entry} index={index} spy={index} fieldRef={index ? undefined : field} find={!index} />
    </aside>
  );
  return (
    <div className="docs">
      <div className="docs-sub">
        <button type="button" className="btn" onClick={() => setMenu(true)} aria-haspopup="dialog">
          <Menu size={14} aria-hidden="true" />
          Browse
        </button>
        <span>{entry ? entry.name : missing ? "Not found" : "All components"}</span>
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
          <FamilyList current={entry} index={index} family={family} onGo={closeMenu} find />
        </DialogContent>
      </Dialog>
      {index ? (
        <Index family={family} again={again} list={list} fieldRef={field} />
      ) : (
        <div className="wrap docs-cols docs-page">
          {list}
          <div className="docs-main">{entry ? <Detail key={entry.id} entry={entry} /> : <Missing name={name} />}</div>
        </div>
      )}
      <Footer strip={`#/play?strip=${encode(STRIP_SAMPLE)}`} />
    </div>
  );
}
