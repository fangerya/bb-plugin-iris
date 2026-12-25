// The playground: an editor for Iris markup on the left, the real renderer on the right, and the
// same check agents run (iris_check) listing problems under the editor. It also previews what
// Iris draws outside a card: the screenshot strip above a reply (#/play?strip=) and a file opened
// with Iris (#/play?open=).
import { Check, ChevronDown, CircleAlert, Copy, LayoutGrid, Link2, Monitor, RefreshCw, RotateCcw, Smartphone, TriangleAlert, X } from "lucide-react";
import { Component, memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { check, type Issue } from "../../core/check";
import { FAMILIES } from "../docs/entries";
import { Editor, type EditorApi } from "../editor";
import { ESTIMATE, OPEN_SAMPLES, STRIP_SAMPLE } from "../examples";
import { useCard } from "../live";
import { followSurface, shareLink, surfaceId, type Surface } from "../route";
import { copyText, store } from "../share";
import { OpenPreview, StripPreview } from "../surfaces";
import { toast } from "../toast";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "../ui/command";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "../ui/popover";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";
import { MAX_LINK_SOURCE } from "../../shared/playground";

const DRAFT = "iris-play-source";
/** How long typing pauses before the preview draws again. The editor itself never waits. */
const PREVIEW_DELAY = 150;
const CARD_EXAMPLES = FAMILIES.filter((f) => f.entries.some((e) => e.kind === "iris"));
const CARD_COUNT = CARD_EXAMPLES.reduce((n, f) => n + f.entries.length, 0);

/** What the editor holds: a card's markup, a reply's text (the media strip), or a file's path (Open with Iris). */
type Kind = "card" | Surface["kind"];
type View = "edit" | "preview";
type Width = "chat" | "phone";

const KIND_LABEL: Record<Kind, string> = { card: "Iris markup", strip: "A reply's text", open: "A file's path" };

/** Drops the link's code from the address, and tells the router, which replaceState doesn't. */
function leaveLink() {
  // The entry keeps its state: the site's scroll memory lives there (site/scroll-memory.ts).
  history.replaceState(history.state, "", "#/play");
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

/** The checker's findings for a card's markup. A crash in the check itself is not the person's problem, so it reads as none. */
function problemsOf(source: string, kind: Kind): Issue[] {
  if (kind !== "card" || !source.trim()) return [];
  try {
    return check(source).issues;
  } catch {
    return [];
  }
}

/** If drawing throws, the pane says so and offers another try instead of going blank. */
class DrawGuard extends Component<{ source: string; onRetry: () => void; children: ReactNode }, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { failed: e instanceof Error ? e.message : String(e) };
  }
  componentDidUpdate(prev: { source: string }) {
    if (prev.source !== this.props.source && this.state.failed !== null) this.setState({ failed: null });
  }
  render() {
    if (this.state.failed === null) return this.props.children;
    return (
      <div className="play-note" role="alert">
        <TriangleAlert size={18} aria-hidden="true" />
        <h2>This markup couldn't be drawn</h2>
        <p>{this.state.failed.slice(0, 240) || "The renderer stopped on it."} Change the markup, or run it again.</p>
        <button type="button" className="btn" onClick={this.props.onRetry}>
          Run again
        </button>
      </div>
    );
  }
}

/** Draws only when its source or run changes, never on the editor's own renders. */
const Preview = memo(function Preview({ source, run, kind }: { source: string; run: number; kind: Kind }) {
  const Card = useCard();
  if (kind === "strip") return <StripPreview key={run} text={source} />;
  if (kind === "open") return <OpenPreview key={`${run}\0${source.trim()}`} path={source.trim()} />;
  return Card ? <Card key={run} source={source} /> : <div className="docs-wait" aria-hidden="true" />;
});

function Examples({ onPick }: { onPick: (text: string, kind: Kind) => void }) {
  const [open, setOpen] = useState(false);
  const pick = (text: string, kind: Kind = "card") => () => {
    setOpen(false);
    onPick(text, kind);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="btn play-examples" aria-label="Load an example">
        <LayoutGrid size={14} aria-hidden="true" />
        <span>Examples</span>
        <ChevronDown size={14} aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent className="play-picker">
        <PopoverTitle>Load an example</PopoverTitle>
        <Command label="Examples" loop>
          <CommandInput placeholder={`Search ${CARD_COUNT} examples`} />
          <CommandList>
            <CommandEmpty>No example matches. Try a component's name, like Chart or Plan.</CommandEmpty>
            <CommandGroup heading="Start">
              <CommandItem value="Estimate, the starter card" keywords={["starter", "reset"]} onSelect={pick(ESTIMATE)}>
                <span>The starter card</span>
                <CommandShortcut>State, a slider, two metrics</CommandShortcut>
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Outside a card">
              <CommandItem value="Screenshots a reply links" keywords={["strip", "media", "images"]} onSelect={pick(STRIP_SAMPLE, "strip")}>
                <span>Screenshots a reply links</span>
                <CommandShortcut>The strip above a reply</CommandShortcut>
              </CommandItem>
              {OPEN_SAMPLES.map((f) => (
                <CommandItem key={f} value={`Open with Iris ${f}`} keywords={["file", "open"]} onSelect={pick(f, "open")}>
                  <span className="mono">{f}</span>
                  <CommandShortcut>Open with Iris</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
            {CARD_EXAMPLES.map((f) => (
              <CommandGroup key={f.name} heading={f.name}>
                {f.entries
                  .filter((e) => e.kind === "iris")
                  .map((e) => (
                    <CommandItem key={e.id} value={e.name} keywords={[f.name, e.name.replace(/([a-z])([A-Z])/g, "$1 $2"), ...e.aliases]} onSelect={pick(e.example)}>
                      <span className="mono">{e.name}</span>
                    </CommandItem>
                  ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default function Playground({ shared, badLink, surface = null }: { shared: string | null; badLink: boolean; surface?: Surface | null }) {
  const [kind, setKind] = useState<Kind>(() => surface?.kind ?? "card");
  // A shared link wins; otherwise the last edit in this tab comes back, so leaving the page loses nothing.
  const [source, setSource] = useState(() => (surface ? (surface.kind === "strip" ? surface.text : surface.path) : (shared ?? store.get("session", DRAFT) ?? ESTIMATE)));
  // On a phone one pane shows at a time: a shared link opens on the card it shares, not its markup.
  const [view, setView] = useState<View>(() => (shared !== null || surface ? "preview" : "edit"));
  const [width, setWidth] = useState<Width>("chat");
  const [run, setRun] = useState(0);
  const [unread, setUnread] = useState(badLink);
  const [listed, setListed] = useState(false);
  const [copied, setCopied] = useState<"markup" | "link" | null>(null);
  const preview = useDebounced(source, PREVIEW_DELAY);
  const checked = useDebounced(source, 400);
  const problems = useMemo(() => problemsOf(checked, kind), [checked, kind]);
  const errors = problems.filter((p) => p.severity === "error").length;
  const editor = useRef<EditorApi | null>(null);
  const opened = useRef(false);
  useEffect(() => {
    // The first render already starts from the link; a link opened later replaces the draft, undoably.
    const later = opened.current;
    opened.current = true;
    if (shared === null) return;
    setKind("card");
    if (later && editor.current) editor.current.replaceAll(shared);
    else if (later) setSource(shared);
    setView("preview");
    // Once opened, the link's markup is the draft; Back won't bring the link's version over later edits,
    // and opening the same link again reads it again.
    leaveLink();
  }, [shared]);
  useEffect(() => {
    if (!badLink) return;
    setUnread(true);
    leaveLink();
  }, [badLink]);
  useEffect(() => {
    if (kind !== "card") return;
    const t = setTimeout(() => store.set("session", DRAFT, source), 300);
    return () => clearTimeout(t);
  }, [source, kind]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  const replace = (text: string, next: Kind = "card") => {
    setKind(next);
    if (editor.current) editor.current.replaceAll(text);
    else setSource(text);
  };
  // The strip or file link the editor last took. The route is read on every render, so links compare by
  // what they open (surfaceId), not by their object.
  const linkId = surfaceId(surface);
  const held = useRef(linkId);
  // The person replaced what the editor holds (an example, starting over). A strip or file link in the
  // address no longer says what is on screen, so it leaves, and opening the same link again reads it again.
  const take = (text: string, next: Kind = "card") => {
    replace(text, next);
    held.current = null;
    if (linkId) leaveLink();
  };
  // The address changed under the open page: a strip or file link fills the editor, and a link that left
  // the address while still on screen (Playground in the nav, Back) gives the card draft back.
  useEffect(() => {
    const step = followSurface(held.current, surface, shared !== null);
    held.current = step.held;
    if (step.action === "show" && surface) {
      replace(surface.kind === "strip" ? surface.text : surface.path, surface.kind);
      setView("preview");
    } else if (step.action === "draft") {
      replace(store.get("session", DRAFT) ?? ESTIMATE);
      setView("edit");
    }
  }, [linkId, shared]);
  const tooLong = source.length > MAX_LINK_SOURCE;
  const share = () => {
    const link = shareLink(`${location.origin}${location.pathname}`, source, kind === "card" ? "c" : kind);
    if (!link.ok) {
      toast(`This markup is too long for a link: ${link.length.toLocaleString("en-US")} characters, and a link carries ${link.max.toLocaleString("en-US")}. Copy the markup instead.`);
      return;
    }
    void copyText(link.url, "Link copied. It opens this markup in the playground.").then((ok) => ok && setCopied("link"));
  };
  const lines = source.split("\n").length;
  const empty = !source.trim();
  return (
    <div className="play" data-view={view}>
      <h1 className="sr">Playground</h1>
      <Tabs className="play-switch" value={view} onValueChange={(v) => setView(v === "preview" ? "preview" : "edit")}>
        <TabsList aria-label="Pane">
          <TabsTrigger value="edit">Markup</TabsTrigger>
          <TabsTrigger value="preview">
            Preview
            {errors ? <span className="play-dot" data-tone="bad" aria-label={`${errors} problems`} /> : null}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <section className="play-pane play-edit" aria-label="Markup">
        <div className="play-bar">
          <Examples onPick={take} />
          <span className="play-kind">{KIND_LABEL[kind]}</span>
          <span className="play-spacer" />
          <button type="button" className="btn btn-ghost btn-icon" onClick={() => take(ESTIMATE)} aria-label="Start over with the starter card" title="Start over (Cmd+Z undoes it)">
            <RotateCcw size={14} aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-ghost btn-icon" onClick={() => void copyText(source, "Markup copied.").then((ok) => ok && setCopied("markup"))} aria-label="Copy the markup" title="Copy the markup">
            {copied === "markup" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          </button>
          <button type="button" className="btn btn-primary play-share" onClick={share} aria-label="Copy a link to this markup">
            {copied === "link" ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
            <span>Share</span>
          </button>
        </div>
        {unread ? (
          <div className="play-banner" role="alert">
            <CircleAlert size={14} aria-hidden="true" />
            <p>That link's markup couldn't be read, so this is your last draft. Ask for the link again, or paste the markup here.</p>
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => setUnread(false)} aria-label="Dismiss">
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ) : null}
        <Editor value={source} onChange={setSource} label={KIND_LABEL[kind]} api={editor} hint="play-hint" />
        {listed && problems.length ? (
          <ul className="play-problems" aria-label="Problems">
            {problems.map((p, k) => (
              <li key={k}>
                <button type="button" onClick={() => editor.current?.goTo(p.line, p.col)}>
                  <span className="play-dot" data-tone={p.severity === "error" ? "bad" : "warn"} aria-hidden="true" />
                  <span className="mono play-problem-at">
                    {p.line}:{p.col}
                  </span>
                  <span className="play-problem-text">
                    <span className="sr">{p.severity === "error" ? "Error: " : "Warning: "}</span>
                    {p.message}
                    {p.when ? <i> (when {p.when})</i> : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="play-foot">
          {kind !== "card" ? (
            <span>{kind === "strip" ? "Links to images and clips become the strip above the reply." : "Iris picks the viewer from the file's name."}</span>
          ) : problems.length ? (
            <button type="button" className="play-check" onClick={() => setListed((v) => !v)} aria-expanded={listed}>
              <span className="play-dot" data-tone={errors ? "bad" : "warn"} aria-hidden="true" />
              {problems.length} {problems.length === 1 ? "problem" : "problems"}
              <ChevronDown size={12} aria-hidden="true" data-open={listed ? "" : undefined} />
            </button>
          ) : (
            <span className="play-check" role="status">
              <span className="play-dot" data-tone="good" aria-hidden="true" />
              {empty ? "Nothing to check" : "No problems"}
            </span>
          )}
          <span className="play-spacer" />
          {tooLong ? <span className="play-long">Too long for a link</span> : null}
          <span className="play-count">
            {lines} {lines === 1 ? "line" : "lines"}
          </span>
          <span id="play-hint" className="play-hint">
            Tab indents. Esc, then Tab, moves on.
          </span>
        </div>
      </section>

      <section className="play-pane play-view" aria-label="Preview">
        <div className="play-bar">
          <span className="play-title">Preview</span>
          <span className="play-spacer" />
          <ToggleGroup value={[width]} onValueChange={(v) => v[0] && setWidth(v[0] === "phone" ? "phone" : "chat")} aria-label="Preview width">
            <ToggleGroupItem value="chat" title="The width of a bb chat">
              <Monitor size={14} aria-hidden="true" />
              Chat
            </ToggleGroupItem>
            <ToggleGroupItem value="phone" title="The width of a phone">
              <Smartphone size={14} aria-hidden="true" />
              Phone
            </ToggleGroupItem>
          </ToggleGroup>
          <button type="button" className="btn btn-ghost btn-icon" onClick={() => setRun((n) => n + 1)} aria-label="Run again" title="Run again: resets the card's state">
            <RefreshCw size={14} aria-hidden="true" />
          </button>
        </div>
        <div className="play-canvas">
          {empty ? (
            <div className="play-note">
              <h2>Nothing to draw yet</h2>
              <p>Type markup on the left, or load one of the {CARD_COUNT} examples.</p>
              <button type="button" className="btn" onClick={() => take(ESTIMATE)}>
                Load the starter card
              </button>
            </div>
          ) : (
            <div className="play-frame" data-width={width} data-kind={kind} data-iris-stage="">
              <DrawGuard source={preview} onRetry={() => setRun((n) => n + 1)} key={run}>
                <Preview source={preview} run={run} kind={kind} />
              </DrawGuard>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
