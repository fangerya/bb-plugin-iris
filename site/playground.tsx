// The playground page: an editor for Iris markup and the real renderer beside it.
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { CATALOG, GROUPS } from "../core/catalog";
import { IrisBlock } from "../ui/block";
import { Glyph } from "../ui/views/kit";
import { Editor, type EditorApi } from "./editor";
import { ESTIMATE, OPEN_SAMPLES, STRIP_SAMPLE } from "./examples";
import { shareLink, type Surface } from "./route";
import { OpenPreview, StripPreview } from "./surfaces";
import { rovingKeys } from "./roving";
import { toast } from "./sdk-shim";
import { copyText, store } from "./share";

const DRAFT = "iris-play-source";
/** How long typing pauses before the preview draws again. The editor itself never waits. */
const PREVIEW_DELAY = 150;
const VIEWS = ["edit", "preview"] as const;
const WIDTHS = ["chat", "phone"] as const;

/** Drops the link's code from the address, and tells the router, which replaceState doesn't. */
function leaveLink() {
  history.replaceState(null, "", "#/play");
  dispatchEvent(new HashChangeEvent("hashchange"));
}

function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

/** Draws only when its source or run changes, never on the editor's own renders. */
const Preview = memo(function Preview({ source, run, kind }: { source: string; run: number; kind: Kind }) {
  if (kind === "strip") return <StripPreview key={run} text={source} />;
  if (kind === "open") return <OpenPreview key={`${run}\0${source.trim()}`} path={source.trim()} />;
  return <IrisBlock key={run} source={source} streaming={false} threadId={null} mode="gallery" stateKey={null} />;
});

/** What the editor holds: a card's markup, a reply's text (the media strip), or a file's path (Open with Iris). */
type Kind = "card" | Surface["kind"];

export default function Playground({ shared, badLink, surface = null }: { shared: string | null; badLink: boolean; surface?: Surface | null }) {
  const [kind, setKind] = useState<Kind>(() => surface?.kind ?? "card");
  // A shared link wins; otherwise the last edit in this tab comes back, so leaving the page loses nothing.
  const [source, setSource] = useState(() => (surface ? (surface.kind === "strip" ? surface.text : surface.path) : (shared ?? store.get("session", DRAFT) ?? ESTIMATE)));
  // On a phone one pane shows at a time: a shared link opens on the card it shares, not its markup.
  const [view, setView] = useState<(typeof VIEWS)[number]>(() => (shared !== null || surface ? "preview" : "edit"));
  const [width, setWidth] = useState<(typeof WIDTHS)[number]>("chat");
  const [run, setRun] = useState(0);
  const preview = useDebounced(source, PREVIEW_DELAY);
  const editor = useRef<EditorApi | null>(null);
  const examples = useMemo(() => GROUPS.map((g) => ({ group: g, names: CATALOG.filter((c) => c.group === g).map((c) => c.name) })).filter((g) => g.names.length), []);
  const opened = useRef(false);
  useEffect(() => {
    // The first render already starts from the link; a link opened later replaces the draft, undoably.
    const later = opened.current;
    opened.current = true;
    if (shared === null) return;
    setKind("card");
    if (later) editor.current ? editor.current.replaceAll(shared) : setSource(shared);
    setView("preview");
    // Once opened, the link's markup is the draft; Back won't bring the link's version over later edits,
    // and opening the same link again reads it again.
    leaveLink();
  }, [shared]);
  useEffect(() => {
    if (badLink) {
      toast("That link's markup couldn't be read, so the playground opened your last draft.");
      leaveLink();
    }
  }, [badLink]);
  useEffect(() => {
    if (kind !== "card") return;
    const t = setTimeout(() => store.set("session", DRAFT, source), 300);
    return () => clearTimeout(t);
  }, [source, kind]);
  const replace = (text: string, next: Kind = "card") => {
    setKind(next);
    if (editor.current) editor.current.replaceAll(text);
    else setSource(text);
  };
  // A strip or file link opened while the page is open: the editor takes its text.
  // The route is read on every render, so the link is compared by its text, not its object.
  const surfaceText = surface ? (surface.kind === "strip" ? surface.text : surface.path) : null;
  const surfaceKind = surface?.kind ?? null;
  const lastSurface = useRef(surfaceText);
  useEffect(() => {
    if (surfaceText === null || surfaceKind === null || surfaceText === lastSurface.current) return;
    lastSurface.current = surfaceText;
    replace(surfaceText, surfaceKind);
    setView("preview");
  }, [surfaceText, surfaceKind]);
  const share = () => {
    const link = shareLink(`${location.origin}${location.pathname}`, source, kind === "card" ? "c" : kind);
    if (!link.ok) {
      toast(`This markup is too long for a link: ${link.length.toLocaleString("en-US")} characters, and a link carries ${link.max.toLocaleString("en-US")}. Copy the markup instead.`);
      return;
    }
    void copyText(link.url, "Link copied. It opens this markup in the playground.");
  };
  return (
    <div className="site-play" data-view={view}>
      <div className="site-play-switch" role="tablist" aria-label="View" onKeyDown={rovingKeys(VIEWS.indexOf(view), VIEWS.length, (k) => setView(VIEWS[k]))}>
        {VIEWS.map((v) => (
          <button key={v} id={`site-play-tab-${v}`} type="button" role="tab" aria-selected={view === v} aria-controls={`site-play-${v}`} tabIndex={view === v ? 0 : -1} onClick={() => setView(v)}>
            {v === "edit" ? "Markup" : "Preview"}
          </button>
        ))}
      </div>
      <section className="site-play-pane site-play-edit" id="site-play-edit" aria-label="Markup">
        <div className="site-toolbar">
          <label className="site-select">
            <Glyph name="layout-grid" size={14} />
            <select
              value=""
              onChange={(e) => {
                const v = e.target.value;
                if (v === "@strip") return replace(STRIP_SAMPLE, "strip");
                if (v.startsWith("@open:")) return replace(v.slice(6), "open");
                const c = CATALOG.find((x) => x.name === v);
                if (c) replace(c.example);
              }}
              aria-label="Load a component's example"
            >
              <option value="">Load an example</option>
              {examples.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.names.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </optgroup>
              ))}
              <optgroup label="Outside a card">
                <option value="@strip">Screenshots a reply links</option>
                {OPEN_SAMPLES.map((f) => (
                  <option key={f} value={`@open:${f}`}>
                    Open with Iris: {f}
                  </option>
                ))}
              </optgroup>
            </select>
            <Glyph name="chevron-down" size={14} />
          </label>
          <span className="site-toolbar-spacer" />
          <button type="button" className="site-icon-button" onClick={() => replace(ESTIMATE)} aria-label="Start over" title="Start over (Cmd+Z undoes it)">
            <Glyph name="rotate-ccw" size={15} />
          </button>
          <button type="button" className="site-icon-button" onClick={() => void copyText(source, "Markup copied")} aria-label="Copy the markup" title="Copy the markup">
            <Glyph name="copy" size={15} />
          </button>
          <button type="button" className="site-button site-button-sm site-share" onClick={share} aria-label="Copy a share link">
            <Glyph name="link" size={14} />
            <span>Share</span>
          </button>
        </div>
        <Editor value={source} onChange={setSource} label={kind === "strip" ? "A reply's text" : kind === "open" ? "A file's path" : "Iris markup"} api={editor} />
        <p className="site-play-hint" id="site-editor-hint">
          The preview renders as you type. Tab indents; press Esc, then Tab, to move on. Loading an example or starting over can be undone with Cmd+Z. <a href="#/components">Every prop is in the gallery.</a>
        </p>
      </section>
      <section className="site-play-pane site-play-preview" id="site-play-preview" aria-label="Preview">
        <div className="site-toolbar">
          <span className="site-toolbar-title">Preview</span>
          <span className="site-toolbar-spacer" />
          <div className="site-seg" role="radiogroup" aria-label="Preview width" onKeyDown={rovingKeys(WIDTHS.indexOf(width), WIDTHS.length, (k) => setWidth(WIDTHS[k]))}>
            {WIDTHS.map((w) => (
              <button key={w} type="button" role="radio" aria-checked={width === w} tabIndex={width === w ? 0 : -1} onClick={() => setWidth(w)} title={w === "chat" ? "Chat width" : "Phone width"}>
                <Glyph name={w === "chat" ? "monitor" : "smartphone"} size={14} />
                <span>{w === "chat" ? "Chat" : "Phone"}</span>
              </button>
            ))}
          </div>
          <button type="button" className="site-icon-button" onClick={() => setRun((n) => n + 1)} aria-label="Run again" title="Run again">
            <Glyph name="refresh-cw" size={15} />
          </button>
        </div>
        <div className="site-play-canvas">
          <div className="site-play-frame" data-width={width} data-iris-stage="">
            <Preview source={preview} run={run} kind={kind} />
          </div>
        </div>
      </section>
    </div>
  );
}
