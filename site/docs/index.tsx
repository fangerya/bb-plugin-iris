// The components browser: a family list with search on the left; on the right either the index
// (every component as a live thumbnail, by family) or one component's page with its live example,
// its code and every prop. The plugin has its own gallery (ui/gallery.tsx); this one is the site's.
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Menu, Monitor, RotateCcw, Search, Smartphone, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppFrame } from "../../ui/app-frame";
import { CodeView } from "../editor";
import { useCard } from "../live";
import { copyText, playLink } from "../share";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";
import { ENTRIES, FAMILIES, REACT_FAMILY, findEntry, firstSentence, matches, type Entry } from "./entries";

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
  // The list opens with the current page in view.
  useEffect(() => {
    active.current?.scrollIntoView({ block: "center" });
  }, []);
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
          <kbd className="kbd" aria-hidden="true">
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

/** A tile's picture: the component's own example, small and not interactive, alive only near the screen. */
function Thumb({ entry }: { entry: Entry }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setNear(entries.some((e) => e.isIntersecting)), { rootMargin: "500px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="idx-art" aria-hidden="true" inert>
      {near ? (
        <div className="idx-scale" data-iris-stage="">
          <Example entry={entry} bare />
        </div>
      ) : null}
    </div>
  );
}

function Index({ family }: { family: string | null }) {
  useEffect(() => {
    if (!family) return;
    const el = document.getElementById(familyId(family));
    el?.scrollIntoView({ block: "start" });
    el?.focus({ preventScroll: true });
  }, [family]);
  return (
    <div className="idx">
      <header className="doc-head">
        <h1>Components</h1>
        <p className="doc-lead">
          {IRIS_COUNT} components in {FAMILIES.length - 1} families, and the {KIT_COUNT} parts of the React kit. Each page has a live example, its code and every prop. Press <kbd className="kbd">/</kbd> to search, or <kbd className="kbd">⌘K</kbd> from anywhere.
        </p>
      </header>
      {FAMILIES.map((f) => (
        <section key={f.name} className="idx-family" aria-labelledby={familyId(f.name)}>
          <h2 id={familyId(f.name)} tabIndex={-1}>
            {f.name} <span>{f.entries.length}</span>
          </h2>
          {f.name === REACT_FAMILY ? <p className="idx-note">The parts an agent imports in an <code className="mono">```iris-react</code> block, which runs in a sandboxed frame.</p> : null}
          <ul className="idx-grid">
            {f.entries.map((e) => (
              <li key={e.id}>
                <a className="idx-tile" href={`#/components/${e.id}`}>
                  <Thumb entry={e} />
                  <span className="idx-meta">
                    <span className="idx-name mono">{e.name}</span>
                    <span className="idx-sum">{firstSentence(e.summary)}</span>
                  </span>
                </a>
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

      <Tabs value={tab} onValueChange={(v) => setTab(v === "code" ? "code" : "preview")} className="doc-frame">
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
                <button type="button" className="btn btn-ghost btn-icon" onClick={() => setRun((n) => n + 1)} aria-label="Reset the example" title="Reset">
                  <RotateCcw size={14} aria-hidden="true" />
                </button>
              </>
            ) : null}
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => void copyText(entry.example, "Code copied.").then(setCopied)} aria-label="Copy the code" title="Copy the code">
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            </button>
            {entry.kind === "iris" ? (
              <a className="btn doc-open" href={playLink(entry.example)}>
                Open in the playground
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

export default function Docs({ name }: { name: string }) {
  const family = /^family-/i.test(name) ? (FAMILIES.find((f) => slug(f.name) === slug(name.slice(7)))?.name ?? null) : null;
  const entry = name && !family ? findEntry(name) : null;
  const missing = Boolean(name) && !family && !entry;
  const search = useRef<HTMLInputElement | null>(null);
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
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
  useEffect(() => {
    if (!family) window.scrollTo(0, 0);
  }, [name, family]);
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
