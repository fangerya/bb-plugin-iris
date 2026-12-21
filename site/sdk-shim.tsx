// A stand-in for "@get-bb/plugin-sdk/app" so Iris's real views run on a static
// page (the public playground). Nothing here reaches a server: RPCs answer with
// sample data or a short "only inside bb" note, navigation moves the page hash,
// and composer actions show a toast instead of typing into bb.
import DOMPurify from "dompurify";
import { Marked, type Tokens } from "marked";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { parseDataFile } from "../core/data";
import { sampleUrl } from "../ui/chunks";
import { Glyph } from "../ui/views/kit";

// ---------- toast ----------

type Toast = { id: number; text: string };
const toastListeners = new Set<(t: Toast) => void>();
let toastId = 0;
export function toast(text: string) {
  const t = { id: ++toastId, text };
  for (const fn of toastListeners) fn(t);
}
export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    const fn = (t: Toast) => {
      setList((l) => [...l, t]);
      setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), 3200);
    };
    toastListeners.add(fn);
    return () => void toastListeners.delete(fn);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {list.map((t) => (
        <div key={t.id} className="pointer-events-auto max-w-[min(92vw,560px)] rounded-xl bg-card px-4 py-2.5 text-[13px] text-foreground shadow-[0_0_0_1px_var(--border),0_12px_32px_-12px_rgb(0_0_0/0.5)]">
          {t.text}
        </div>
      ))}
    </div>
  );
}

// ---------- RPC ----------

const now = Date.now();
const SAMPLE_BB: Record<string, unknown> = {
  thread: { id: "thr_demo", title: "Ship the onboarding redesign", status: "active", waitingOnYou: false, queued: 0, branch: "onboarding-redesign", context: { used: 412_000, window: 1_000_000, percent: 41.2, model: "claude-opus", estimated: false, categories: [{ label: "Messages", tokens: 301_000 }, { label: "Tools", tokens: 64_000 }, { label: "System", tokens: 47_000 }] }, cost: { amount: 4.82, currency: "USD" } },
  threads: [
    { id: "thr_a", title: "Onboarding: welcome screens", status: "idle", waitingOnYou: false, queuedWork: "none", updatedAt: now - 120_000, branch: "onboarding-welcome" },
    { id: "thr_b", title: "Onboarding: permissions step", status: "active", waitingOnYou: false, queuedWork: "none", updatedAt: now - 15_000, branch: "onboarding-permissions" },
    { id: "thr_c", title: "Review: onboarding copy", status: "idle", waitingOnYou: true, queuedWork: "waiting", updatedAt: now - 600_000, branch: null },
  ],
  waiting: [{ threadId: "thr_c", threadTitle: "Review: onboarding copy", own: false, kind: "question", title: "Keep the short welcome line or the long one?", since: now - 600_000 }],
  usage: [
    { provider: "claude-code", plan: "Max", label: "Current session", usedPercent: 38, resetsAt: new Date(now + 3 * 3_600_000).toISOString(), spentUsd: null, limitUsd: null },
    { provider: "claude-code", plan: "Max", label: "Weekly limit", usedPercent: 61, resetsAt: new Date(now + 4 * 86_400_000).toISOString(), spentUsd: null, limitUsd: null },
  ],
  machines: [
    { name: "Studio Mac", status: "connected", lastSeenAt: now - 4000 },
    { name: "Build server", status: "connected", lastSeenAt: now - 9000 },
  ],
  terminals: [
    { id: "term_web", title: "npm run dev", status: "running", exitCode: null, cwd: "~/checkout-service", createdAt: now - 1_800_000, output: "\u001b[32m✓\u001b[0m Ready in 1.2s\n\u001b[2m○ Local:   http://localhost:3000\u001b[0m\n GET /checkout 200 in 41ms\n GET /api/cart 200 in 12ms\n" },
    { id: "term_test", title: "vitest --watch", status: "exited", exitCode: 1, cwd: "~/checkout-service", createdAt: now - 600_000, output: " \u001b[31m✗\u001b[0m CartTotals applies discount once\n Tests  1 failed | 142 passed (143)\n" },
  ],
  plugins: [
    { id: "iris", version: __IRIS_VERSION__, status: "running", detail: null },
    { id: "github-status", version: "1.2.0", status: "running", detail: null },
    { id: "notes", version: "0.3.1", status: "degraded", detail: "sync paused" },
  ],
};

async function sampleDataUrl(path: string): Promise<string> {
  const blob = await (await fetch(new URL(path, location.href))).blob();
  return await new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.readAsDataURL(blob);
  });
}

// The playground's stand-ins for a thread's files: screenshots a reply links (samples/strip/) and
// files opened with Iris (samples/open/), by the path a reply or a file tab names.
const OPEN_FIXTURES = new Set(["test-runs.csv", "events.jsonl", "page-load.har", "server.cpuprofile", "lcov.info", "settings.json", "release.iris"]);
/** A file this big is only pretended: its size shows the viewer's too-large message. */
const LARGE_FIXTURE = "large-export.csv";
const LARGE_BYTES = 9_400_000;

function fixtureUrl(path: string): string | null {
  const p = path.replace(/^\$BB_THREAD_STORAGE\/+/, "").replace(/^\/+/, "");
  const name = p.split("/").pop() ?? "";
  if (OPEN_FIXTURES.has(name)) return new URL(`samples/open/${name}`, location.href).href;
  if (/\.(mp4|mov)$/i.test(name)) return sampleUrl("clip");
  if (/\.(png|jpe?g|webp|gif)$/i.test(name)) return new URL(`samples/strip/${p.split("/").map(encodeURIComponent).join("/")}`, location.href).href;
  return null;
}

async function fixtureText(path: string): Promise<string | null> {
  const url = fixtureUrl(path);
  if (!url || !url.includes("samples/open/")) return null;
  const r = await fetch(url);
  return r.ok ? await r.text() : null;
}

const ONLY_IN_BB = "This reads a thread's live data inside bb; the playground shows sample data where it can.";

async function call(name: string, input: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case "bb_data": {
      const spec = String(input.spec ?? "");
      const key = spec.slice(3).split("?")[0];
      return key in SAMPLE_BB ? { ok: true, value: SAMPLE_BB[key] } : { ok: false, error: ONLY_IN_BB };
    }
    case "web_status":
      // On: PhotoSearch answers with a bundled Wikimedia photo; maps show their list of places.
      return { enabled: true };
    case "state_get":
      return { state: null };
    case "state_set":
      return { ok: true };
    case "thread_info":
      return { environmentId: null, workspacePath: null, storagePath: null, hostId: null };
    case "load_image": {
      // A linked screenshot the playground has; any other image reads the bundled sample screen.
      const fx = fixtureUrl(String(input.path ?? ""));
      if (fx?.includes("samples/strip/") && (await fetch(fx, { method: "HEAD" })).ok) return { ok: true, dataUrl: await sampleDataUrl(fx) };
      return { ok: true, dataUrl: await sampleDataUrl("samples/screen.webp") };
    }
    case "load_file": {
      // Code examples read a real Iris source file; the opened-file samples read as a thread's files would.
      const p = String(input.path ?? "");
      if (/\.(ts|tsx|js|mjs)$/.test(p)) return { ok: true, value: await (await fetch(new URL("samples/parse.ts", location.href))).text() };
      const text = await fixtureText(p);
      if (text !== null) return input.raw === true ? { ok: true, value: text } : parseDataFile(p, text);
      return { ok: false, error: "files load inside a bb thread" };
    }
    case "photo_search":
      return { ok: true, photo: await (await fetch(new URL("samples/photo.json", location.href))).json() };
    case "pins.list":
      return { pins: [] };
    case "file_url": {
      const p = String(input.path ?? "");
      const name = p.split("/").pop() ?? "";
      if (name === LARGE_FIXTURE) return { ok: true, url: `data:text/csv;base64,${"A".repeat(Math.ceil((LARGE_BYTES * 4) / 3))}`, via: "data", expiresAtMs: null, name };
      const url = fixtureUrl(p);
      if (url && (await fetch(url, { method: "HEAD" })).ok) return { ok: true, url, via: "stream", expiresAtMs: null, name };
      return { ok: false, error: url ? "file not found" : "files load inside a bb thread" };
    }
    case "load_model":
    case "folder_files":
      return { ok: false, error: "files load inside a bb thread" };
    default:
      return { ok: false, error: ONLY_IN_BB };
  }
}

export function useRpc<_T = unknown>() {
  return useMemo(() => ({ call: (name: string, input: Record<string, unknown>) => call(name, input) }), []) as never;
}

// ---------- navigation and composers ----------

/** The site has no bb: live cards draw samples and follow no events. */
export function useSdk() {
  return { subscribe: () => () => {} };
}

/** The site gets no realtime signals from bb: handlers never run. */
export function useRealtime(_channel: string, _handler: (payload: unknown) => void) {}

/** The site has no plugin settings: every setting reads as unset, so defaults apply. */
export function useSettings() {
  return { values: undefined as Record<string, string | number | boolean> | undefined, isLoading: false };
}

export function experimental_useRpcKeyedQuery(_options: unknown) {
  return { data: undefined as Record<string, unknown> | undefined };
}

export function useBbNavigate() {
  return useMemo(
    () => ({
      toPluginPanel: (_path: string, opts?: { subPath?: string; replace?: boolean }) => {
        // The gallery's own home is the site's Components page; the site's front page is #/.
        const hash = `#/${opts?.subPath || "components"}`;
        if (opts?.replace) history.replaceState(null, "", hash);
        else location.hash = hash;
        dispatchEvent(new HashChangeEvent("hashchange"));
      },
      openUrl: (url: string) => window.open(url, "_blank", "noopener,noreferrer"),
      toThread: () => toast("In bb, this opens the thread."),
      toProject: () => toast("In bb, this opens the project."),
      experimental_openFilePreview: () => toast("In bb, this opens the file."),
    }),
    [],
  ) as never;
}

export function useComposers() {
  return useMemo(
    () => [
      {
        scope: { kind: "thread", threadId: "thr_demo" },
        insert: async (text: string) => toast(`In bb, this goes into your message: “${text.slice(0, 120)}${text.length > 120 ? "…" : ""}”`),
        replace: async (text: string) => toast(`In bb, this goes into your message: “${text.slice(0, 120)}${text.length > 120 ? "…" : ""}”`),
        submit: async () => toast("In bb, this sends it to the agent."),
        focus: () => undefined,
      },
    ],
    [],
  ) as never;
}

/** The site has no waiting picker: bb binds no question shortcuts, so pickers use their own keys. */
export function experimental_useQuestionFormHost() {
  return {
    density: "default" as const,
    promptShownAbove: null,
    shortcuts: new Map<string, { label: string; ariaKeyshortcuts: string }>(),
    actionShortcuts: new Map<string, { label: string; ariaKeyshortcuts: string }>(),
    registerChoiceHandler: () => () => {},
    registerActionHandler: () => () => {},
  };
}

/** Iris's own settings as bb would give them: every default. */
export function useSettings() {
  return { values: { mediaStrip: true }, isLoading: false };
}

/** The site draws no bb timeline: every message counts as on screen. */
export function experimental_useTimelineViewport() {
  return null;
}

/** A stand-in for bb's lightbox: the file full size over the page, arrows between files. */
export function experimental_ImageLightbox(props: { isOpen?: boolean; imageSrc: string | null; mediaType?: "image" | "video"; title: string; imageAlt: string; navigationStatus?: string; hasMultipleImages?: boolean; onClose(): void; onNext?(): void; onPrevious?(): void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!props.isOpen) return;
    close.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") props.onClose();
      else if (e.key === "ArrowRight") props.onNext?.();
      else if (e.key === "ArrowLeft") props.onPrevious?.();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [props]);
  if (!props.isOpen) return null;
  const arrow = (side: "left" | "right", fn?: () => void) =>
    fn ? (
      <button type="button" aria-label={side === "left" ? "Previous image" : "Next image"} onClick={(e) => (e.stopPropagation(), fn())} className={`site-lightbox-arrow site-lightbox-${side}`}>
        <Glyph name={side === "left" ? "chevron-left" : "chevron-right"} size={18} />
      </button>
    ) : null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={props.title} className="site-lightbox" onClick={props.onClose}>
      <div className="site-lightbox-bar" onClick={(e) => e.stopPropagation()}>
        <span className="site-lightbox-title">{props.title}</span>
        {props.navigationStatus ? <span className="site-lightbox-status">{props.navigationStatus}</span> : null}
        <button ref={close} type="button" aria-label="Close" onClick={props.onClose} className="site-lightbox-close">
          <Glyph name="x" size={17} />
        </button>
      </div>
      <div className="site-lightbox-stage">
        {!props.imageSrc ? null : props.mediaType === "video" ? <video src={props.imageSrc} controls autoPlay muted playsInline onClick={(e) => e.stopPropagation()} /> : <img src={props.imageSrc} alt={props.imageAlt} onClick={(e) => e.stopPropagation()} />}
        {props.hasMultipleImages ? (
          <>
            {arrow("left", props.onPrevious)}
            {arrow("right", props.onNext)}
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

export function experimental_useAppPanel() {
  return { openTab: () => toast("In bb, this opens the card in a side panel.") } as never;
}

export async function experimental_copyToClipboard(text: string) {
  await navigator.clipboard?.writeText(text);
  toast("Copied");
}

// ---------- host components ----------

let mermaidModule: Promise<typeof import("mermaid").default> | null = null;
/** Mermaid in the page's theme: its colors come from the theme's own variables on every render. */
async function mermaid() {
  mermaidModule ??= import("mermaid").then((m) => m.default);
  const m = await mermaidModule;
  const css = getComputedStyle(document.documentElement);
  // Themes write colors as color-mix() or oklch(), which Mermaid's color parser rejects; a 1x1
  // canvas resolves any CSS color to plain rgb.
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = (color: string, fallback: string) => {
    if (!probe) return fallback;
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = fallback;
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return a ? `rgb(${r}, ${g}, ${b})` : fallback;
  };
  const v = (name: string, fallback: string) => rgb(css.getPropertyValue(name).trim() || fallback, fallback);
  const dark = document.documentElement.classList.contains("dark");
  m.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    // A diagram's own %%{init}%% directive can't restyle the page or change its theme.
    secure: ["secure", "securityLevel", "startOnLoad", "maxTextSize", "suppressErrorRendering", "maxEdges", "theme", "themeCSS", "themeVariables", "fontFamily", "altFontFamily", "darkMode", "htmlLabels"],
    theme: "base",
    fontFamily: "inherit",
    // SVG text labels: the sanitizer keeps them whole, and edge labels get a background box
    // in the card's color, so a line never runs through the words.
    htmlLabels: false,
    flowchart: { htmlLabels: false },
    themeVariables: {
      darkMode: dark,
      background: v("--card", dark ? "#141821" : "#ffffff"),
      primaryColor: v("--card", dark ? "#141821" : "#ffffff"),
      primaryTextColor: v("--foreground", dark ? "#e8e8ea" : "#222"),
      primaryBorderColor: v("--primary", "#888"),
      secondaryColor: v("--muted", dark ? "#1d2230" : "#f1f1f1"),
      tertiaryColor: v("--muted", dark ? "#1d2230" : "#f1f1f1"),
      lineColor: v("--muted-foreground", "#888"),
      textColor: v("--foreground", dark ? "#e8e8ea" : "#222"),
      edgeLabelBackground: v("--card", dark ? "#141821" : "#ffffff"),
    },
  });
  return m;
}

function MermaidBlock({ source }: { source: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [themeTick, setThemeTick] = useState(0);
  useEffect(() => {
    const mo = new MutationObserver(() => setThemeTick((n) => n + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const style = document.getElementById("bb-app-theme");
    if (style) mo.observe(style, { childList: true, characterData: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  useEffect(() => {
    let live = true;
    mermaid()
      .then((m) => m.render(`m${Math.random().toString(36).slice(2)}`, source))
      .then(({ svg }) => {
        if (live && ref.current) ref.current.innerHTML = DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true }, ADD_TAGS: ["foreignObject"] });
      })
      .catch((e: unknown) => {
        console.warn("Mermaid couldn't draw this diagram", e);
        if (live && ref.current) ref.current.textContent = source;
      });
    return () => {
      live = false;
    };
  }, [source, themeTick]);
  return <div ref={ref} className="flex justify-center overflow-x-auto [&_svg]:max-w-full" />;
}

// Markdown in cards may come from a share link, so only plain prose survives: no styles, forms or
// images (an image would be a network request), and links open in a new tab. Two layers: marked
// escapes raw HTML, writes images as their alt text and links with any other scheme as plain text;
// DOMPurify then keeps only the tags and attributes below.
const MARKDOWN_TAGS = ["p", "br", "strong", "b", "em", "i", "del", "s", "code", "pre", "ul", "ol", "li", "a", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "table", "thead", "tbody", "tr", "th", "td", "span"];
const MARKDOWN_ATTRS = ["href", "title", "align", "start"];
const SAFE_URL = /^(?:https?:|mailto:|#)/i;
const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const markdown = new Marked({ gfm: true, breaks: false, async: false }).use({
  renderer: {
    html: ({ text }: Tokens.HTML | Tokens.Tag) => escHtml(text),
    image: ({ text }: Tokens.Image) => escHtml(text),
    link(token: Tokens.Link) {
      return SAFE_URL.test(token.href.trim()) ? false : this.parser.parseInline(token.tokens);
    },
  },
});
let linkHook = false;
function sanitizeMarkdown(html: string): string {
  // Only a page without a DOM (a unit test) lacks DOMPurify; marked's layer has already run.
  if (!DOMPurify.isSupported) return html;
  if (!linkHook) {
    linkHook = true;
    DOMPurify.addHook("afterSanitizeAttributes", (node) => {
      if (node.tagName === "A") {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
    });
  }
  // align and start aren't URLs: without ADD_URI_SAFE_ATTR the URL pattern would strip them.
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: MARKDOWN_TAGS, ALLOWED_ATTR: MARKDOWN_ATTRS, ALLOWED_URI_REGEXP: SAFE_URL, ADD_URI_SAFE_ATTR: ["align", "start"] });
}

// The playground redraws a card as the person types, so most Markdown repeats: each text is
// parsed and sanitized once.
const markdownCache = new Map<string, string>();
const MARKDOWN_CACHE_SIZE = 200;

/** Card Markdown as safe HTML. Exported for tests. */
export function renderMarkdown(content: string): string {
  const hit = markdownCache.get(content);
  if (hit !== undefined) return hit;
  const html = sanitizeMarkdown(markdown.parse(content) as string);
  if (markdownCache.size >= MARKDOWN_CACHE_SIZE) markdownCache.delete(markdownCache.keys().next().value as string);
  markdownCache.set(content, html);
  return html;
}

const MERMAID_ONLY = /^```mermaid\n([\s\S]*?)\n```\s*$/;

export function Markdown({ content, className }: { content: string; className?: string }) {
  const mermaidOnly = useMemo(() => MERMAID_ONLY.exec(content)?.[1] ?? null, [content]);
  const html = useMemo(() => (mermaidOnly === null ? renderMarkdown(content) : ""), [content, mermaidOnly]);
  if (mermaidOnly !== null) return <MermaidBlock source={mermaidOnly} />;
  return <div className={`iris-site-markdown ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

// A small code colorer for the stand-in: comments, strings, numbers and common keywords, in the
// site's token colors. Every piece of text is escaped; the pattern is linear (no nested quantifiers).
const CODE_TOKEN = /(\/\/[^\n]{0,400}|#(?![\da-f]{3,8}\b)[^\n]{0,400}$)|("(?:[^"\\\n]|\\.){0,400}"|'(?:[^'\\\n]|\\.){0,400}'|`(?:[^`\\\n]|\\.){0,400}`)|\b(\d[\d_.]*(?:e[+-]?\d+)?)\b|\b(const|let|var|function|return|import|export|from|type|interface|if|else|for|while|new|await|async|class|extends|def|fn|pub|struct|impl|use|func|true|false|null|undefined|nil|None|self|this)\b/gm;
const escCode = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function colorCode(line: string): string {
  if (line.length > 2000) return escCode(line);
  let out = "";
  let last = 0;
  for (const m of line.matchAll(CODE_TOKEN)) {
    const at = m.index ?? 0;
    out += escCode(line.slice(last, at));
    last = at + m[0].length;
    const cls = m[1] ? "comment" : m[2] ? "string" : m[3] ? "number" : "tag";
    out += `<span class="tok-${cls}">${escCode(m[0])}</span>`;
  }
  return out + escCode(line.slice(last));
}

export function experimental_SourceCode({ content, highlightedLines }: { content: string; path?: string; highlightedLines?: { start: number; end: number } | null; overflow?: string }) {
  const lines = content.split("\n");
  return (
    <pre className="overflow-auto py-2 font-mono text-[12.5px] leading-[1.6]">
      {lines.map((l, k) => {
        const n = k + 1;
        const on = highlightedLines && n >= highlightedLines.start && n <= highlightedLines.end;
        return (
          <div key={k} className={on ? "bg-[color:color-mix(in_oklab,var(--primary)_14%,transparent)]" : undefined}>
            <span className="inline-block w-10 select-none pr-3 text-right text-muted-foreground">{n}</span>
            {l ? <span dangerouslySetInnerHTML={{ __html: colorCode(l) }} /> : " "}
          </div>
        );
      })}
    </pre>
  );
}

export function experimental_Diff({ patch }: { patch: string; path?: string; view?: string; overflow?: string }): ReactNode {
  return (
    <pre className="overflow-auto py-2 font-mono text-[12.5px] leading-[1.6]">
      {patch.split("\n").map((l, k) => (
        <div
          key={k}
          className="px-3"
          style={l.startsWith("+") && !l.startsWith("+++") ? { background: "color-mix(in oklab, var(--success, #3fb950) 16%, transparent)" } : l.startsWith("-") && !l.startsWith("---") ? { background: "color-mix(in oklab, var(--destructive, #f85149) 16%, transparent)" } : l.startsWith("@@") ? { color: "var(--muted-foreground)" } : undefined}
        >
          {l || " "}
        </div>
      ))}
    </pre>
  );
}

/** bb's wide block lets a chat block grow past the text column; the site has no column to grow past, so it draws the child as is. */
export function experimental_WideBlock({ children, className }: { fit: "content" | "fill"; className?: string; children: ReactNode }) {
  return <div className={className}>{children}</div>;
}

export function definePluginApp<T>(fn: T): T {
  return fn;
}

/** The site downloads saved files through a plain link. */
export async function experimental_saveFile(request: { fileName: string; blob?: Blob; url?: string }): Promise<"started" | "failed"> {
  const href = request.blob ? URL.createObjectURL(request.blob) : request.url;
  if (!href) return "failed";
  const a = Object.assign(document.createElement("a"), { href, download: request.fileName });
  a.click();
  if (request.blob) setTimeout(() => URL.revokeObjectURL(href), 10_000);
  return "started";
}
