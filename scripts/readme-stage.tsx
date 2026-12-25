// The page scripts/capture-readme.mjs shoots the README's pictures from. Every card on it is drawn
// by the real renderer; the window around a card is plain HTML in the website's own tokens
// (scripts/readme-stage.css). The script names a scene, waits for it to settle and takes the picture.
//
// "@checkout" is the checkout the pictures come from: this repository, or the one given with --from.
import { CATALOG } from "@checkout/core/catalog";
import { IrisBlock } from "@checkout/ui/block";
import { MARK_PATH } from "@checkout/ui/brand-mark";
import { withClips } from "@checkout/site/clips";
import { ArrowUp, ChevronsUpDown, GitBranch, SquarePen } from "lucide";
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { GRIDS, HERO, HOW, OVERVIEW, THEMED, THEME_STRIP, type Cell, type SideThread } from "./readme-scenes";
import { firstSentence } from "./readme-text";

type Scene =
  | { kind: "blank" }
  | { kind: "hero"; layout: "wide" | "phone" }
  /** shown: how many characters of the block have arrived (null is all of it). words: how many of the reply's words. */
  | { kind: "how"; shown: number | null; words: number | null }
  | { kind: "grid"; id: string; layout: "wide" | "phone" }
  /** plain: only the card on its ground, for the contact sheet. */
  | { kind: "tile"; name: string; plain?: boolean }
  | { kind: "card" }
  /** Pictures just taken, laid out: the themes strip and the atlas contact sheet. */
  | { kind: "strip"; images: { src: string; label: string; ground: string; ink: string }[]; layout: "wide" | "phone" }
  | { kind: "sheet"; images: { src: string; label: string }[]; layout: "wide" | "phone" };

declare global {
  interface Window {
    __THEMES: Record<string, [css: string, dark: boolean]>;
    __stage: {
      show: (scene: Scene) => void;
      theme: (name: string) => void;
      pointer: (at: { x: number; y: number; down?: boolean } | null) => void;
      catalog: { name: string; group: string }[];
      grids: string[];
      how: { first: number; length: number; words: number };
      themeStrip: string[];
      overview: string[];
    };
  }
}

type IconNode = [string, Record<string, string | number>][];
function Icon({ node, size = 14 }: { node: unknown; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(node as IconNode).map(([tag, attrs], k) => {
        const Tag = tag as "path";
        return <Tag key={k} {...(attrs as object)} />;
      })}
    </svg>
  );
}

function Card({ source, streaming = false, bare }: { source: string; streaming?: boolean; bare?: boolean }) {
  return <IrisBlock source={withClips(source)} streaming={streaming} threadId={null} mode="gallery" stateKey={null} bare={bare} />;
}

function Dot({ state }: { state: SideThread["state"] }) {
  return <span className="rs-dot" data-state={state} />;
}

// ---------------------------------------------------------------- the bb window

function Window({ side, tabs, title, branch, children, composer = true }: { side?: ReactNode; tabs?: ReactNode; title: string; branch?: string; children: ReactNode; composer?: boolean }) {
  return (
    <div className="rs-win" data-side={side ? "" : undefined}>
      {side}
      {tabs}
      <div className="rs-main">
        <div className="rs-head">
          <p className="rs-title">{title}</p>
          {branch ? (
            <span className="rs-branch">
              <Icon node={GitBranch} size={12} />
              {branch}
            </span>
          ) : null}
        </div>
        <div className="rs-convo">{children}</div>
        {composer ? (
          <div className="rs-composer">
            <span>Reply to the agent</span>
            <span className="rs-send">
              <Icon node={ArrowUp} />
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Hero({ layout }: { layout: "wide" | "phone" }) {
  const side =
    layout === "wide" ? (
      <div className="rs-side">
        <div className="rs-project">
          <span className="rs-project-mark">A</span>
          <span className="rs-project-name">{HERO.project}</span>
          <Icon node={ChevronsUpDown} size={13} />
          <span className="rs-new">
            <Icon node={SquarePen} />
          </span>
        </div>
        <p className="rs-label">Threads</p>
        <div className="rs-threads">
          {HERO.threads.map((t, k) => (
            <div key={t.title} className="rs-thread" data-on={k === 0 ? "" : undefined}>
              <Dot state={t.state} />
              <span className="rs-thread-title">{t.title}</span>
              <span className="rs-thread-age">{t.age}</span>
            </div>
          ))}
        </div>
        <p className="rs-label">
          Pinned <span>1</span>
        </p>
        <div className="rs-pin">
          <Card source={HERO.pin} bare />
        </div>
      </div>
    ) : undefined;
  const tabs =
    layout === "phone" ? (
      <div className="rs-tabs">
        {HERO.threads.map((t, k) => (
          <span key={t.title} className="rs-tab" data-on={k === 0 ? "" : undefined}>
            <Dot state={t.state} />
            {t.short}
          </span>
        ))}
      </div>
    ) : undefined;
  return (
    <div className="rs-hero" data-layout={layout}>
      <Window side={side} tabs={tabs} title={HERO.threads[0].title} branch={layout === "wide" ? HERO.branch : undefined}>
        <p className="rs-ask">{HERO.ask}</p>
        <p className="rs-reply">{HERO.reply}</p>
        <div className="rs-card">
          <Card source={HERO.source} />
        </div>
      </Window>
    </div>
  );
}

// ---------------------------------------------------------------- a reply becomes a card

const HOW_FIRST = Math.max(0, HOW.source.indexOf("<Card"));
const HOW_WORDS = HOW.reply.split(" ");

function How({ shown, words }: { shown: number | null; words: number | null }) {
  const all = shown === null || shown >= HOW.source.length;
  const said = words === null ? HOW_WORDS.length : words;
  return (
    <div className="rs-how">
      <Window title={HOW.title} composer={false}>
        <p className="rs-ask">{HOW.ask}</p>
        <p className="rs-reply">
          {HOW_WORDS.map((w, k) => (
            <span key={k} data-in={k < said ? "" : undefined}>
              {w}{" "}
            </span>
          ))}
        </p>
        <div className="rs-card">{shown !== null && shown <= HOW_FIRST ? null : <Card source={all ? HOW.source : HOW.source.slice(0, shown ?? 0)} streaming={!all} />}</div>
      </Window>
    </div>
  );
}

// ---------------------------------------------------------------- chapter grids

function GridCell({ cell }: { cell: Cell }) {
  return (
    <div className="rs-cell">
      <p className="rs-cap">
        <b>{cell.lead}</b> {cell.rest}
      </p>
      <div className="rs-frag">
        <Card source={cell.source} bare />
      </div>
    </div>
  );
}

function Grid({ id, layout }: { id: string; layout: "wide" | "phone" }) {
  const grid = GRIDS.find((g) => g.id === id);
  if (!grid) return <p>no grid {id}</p>;
  return (
    <div className="rs-grid" data-layout={layout}>
      {grid.cells.map((c) => (
        <GridCell key={c.lead} cell={c} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- one component, for the atlas

/** A summary's `backticked` words as code, the way the catalog means them. */
function inlineCode(text: string): ReactNode[] {
  return text.split("`").map((part, k) => (k % 2 ? <code key={k}>{part}</code> : part));
}

function Tile({ name, plain }: { name: string; plain?: boolean }) {
  const entry = CATALOG.find((c) => c.name === name);
  const stage = (
    <div className="rs-tile-stage">
      <div className="rs-tile-in">{entry ? <Card source={entry.example} bare /> : <p>no component {name}</p>}</div>
    </div>
  );
  if (plain) return <div className="rs-tile-plain">{stage}</div>;
  return (
    <div className="rs-tile">
      <div className="rs-tile-box">
        {stage}
        <div className="rs-tile-cap">
          <p className="rs-tile-name">{name}</p>
          <p className="rs-tile-sum">{entry ? inlineCode(firstSentence(entry.summary)) : ""}</p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pictures laid out

function Strip({ images, layout }: { images: { src: string; label: string; ground: string; ink: string }[]; layout: "wide" | "phone" }) {
  return (
    <div className="rs-strip" data-layout={layout}>
      {images.map((i) => (
        <div key={i.label} className="rs-strip-cell" style={{ background: i.ground, color: i.ink }}>
          <img src={i.src} alt="" />
          <p>{i.label}</p>
        </div>
      ))}
    </div>
  );
}

function Sheet({ images, layout }: { images: { src: string; label: string }[]; layout: "wide" | "phone" }) {
  return (
    <div className="rs-sheet" data-layout={layout}>
      {images.map((i) => (
        <div key={i.label} className="rs-sheet-cell">
          <div className="rs-sheet-thumb">
            <img src={i.src} alt="" />
          </div>
          <p>{i.label}</p>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- the page

function Pointer({ at }: { at: { x: number; y: number; down?: boolean } | null }) {
  if (!at) return null;
  // An arrow in the system pointer's shape: black with a white edge, so it reads on any theme.
  return (
    <svg className="rs-pointer" data-down={at.down ? "" : undefined} style={{ left: at.x, top: at.y }} width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d="M3 2.2 3 17.4 7.1 13.6 9.7 19.6 12.3 18.5 9.7 12.6 15.2 12.6Z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

let setScene: (s: Scene) => void = () => {};
let setPointer: (p: { x: number; y: number; down?: boolean } | null) => void = () => {};

function Stage() {
  const [scene, set] = useState<Scene>({ kind: "blank" });
  const [pointer, setP] = useState<{ x: number; y: number; down?: boolean } | null>(null);
  useEffect(() => {
    setScene = (s) => flushSync(() => set(s));
    setPointer = (p) => flushSync(() => setP(p));
    document.documentElement.dataset.stage = "ready";
  }, []);
  let body: ReactNode = null;
  if (scene.kind === "hero") body = <Hero layout={scene.layout} />;
  else if (scene.kind === "how") body = <How shown={scene.shown} words={scene.words} />;
  else if (scene.kind === "grid") body = <Grid id={scene.id} layout={scene.layout} />;
  else if (scene.kind === "tile") body = <Tile key={scene.name} name={scene.name} plain={scene.plain} />;
  else if (scene.kind === "card")
    body = (
      <div className="rs-solo">
        <Card source={THEMED} bare />
      </div>
    );
  else if (scene.kind === "strip") body = <Strip images={scene.images} layout={scene.layout} />;
  else if (scene.kind === "sheet") body = <Sheet images={scene.images} layout={scene.layout} />;
  return (
    <div id="shot" data-scene={scene.kind}>
      {body}
      <Pointer at={pointer} />
    </div>
  );
}

/** Puts a theme on the page the way the site does: its CSS, light or dark, and its name for the site's tokens. */
function theme(name: string) {
  const t = window.__THEMES[name];
  if (!t) throw new Error(`no theme ${name}`);
  const el = document.getElementById("bb-app-theme");
  if (el) el.textContent = t[0];
  const root = document.documentElement;
  root.classList.toggle("dark", t[1]);
  root.style.colorScheme = t[1] ? "dark" : "light";
  root.dataset.siteTheme = name.toLowerCase().replace(/\s+/g, "-");
  root.dataset.shade = t[1] ? "dark" : "light";
}

window.__stage = {
  show: (s) => setScene(s),
  theme,
  pointer: (p) => setPointer(p),
  catalog: CATALOG.map((c) => ({ name: c.name, group: c.group })),
  grids: GRIDS.map((g) => g.id),
  how: { first: HOW_FIRST, length: HOW.source.length, words: HOW_WORDS.length },
  themeStrip: THEME_STRIP,
  overview: OVERVIEW,
};
export const MARK = MARK_PATH;

createRoot(document.getElementById("root") as HTMLElement).render(<Stage />);
