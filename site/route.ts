// The site's hash routes, page titles, share links and keyboard steps: plain functions with no
// React or DOM, so tests cover them directly.
import { MAX_LINK_SOURCE, decode, encode } from "../shared/playground";

export type Route =
  | { page: "home" }
  /** name: a component's gallery id, or "" for the overview. The gallery checks that it exists. */
  | { page: "components"; name: string }
  | { page: "play"; shared: string | null; badLink: boolean; surface?: Surface };

/**
 * What the playground draws besides a card: a reply's text with its media strip above it
 * (#/play?strip=<code>), or a file opened with Iris (#/play?open=<path>).
 */
export type Surface = { kind: "strip"; text: string } | { kind: "open"; path: string };

/** A strip or file link as one string, so two links compare by what they open. Null for no link. */
export function surfaceId(link: Surface | null | undefined): string | null {
  return link ? `${link.kind}:${link.kind === "strip" ? link.text : link.path}` : null;
}

/**
 * What the playground does when its address changes. `held` is the strip or file link it last followed
 * (null once the person replaced what the editor holds); `link` is the one in the address now.
 * - "show": a link it has not followed, or not since the person moved on: the editor takes it.
 * - "draft": the address dropped a link that is still on screen (Playground in the nav, Back): the card
 *   draft returns. Not when the address now carries a card link, which fills the editor itself.
 * - "keep": nothing to do.
 */
export function followSurface(held: string | null, link: Surface | null | undefined, cardLink = false): { held: string | null; action: "show" | "draft" | "keep" } {
  const id = surfaceId(link);
  if (id === held) return { held, action: "keep" };
  if (id) return { held: id, action: "show" };
  return { held: null, action: cardLink ? "keep" : "draft" };
}

export const SITE_TITLE = "Iris: live, interactive UI for bb chat";

/** #/, #/components, #/components/Chart, #/Chart and #/play?c=<code>. */
export function parseRoute(hash: string): Route {
  const route = hash.replace(/^#\/?/, "").replace(/\/+$/, "");
  if (!route) return { page: "home" };
  if (/^play(\?|$)/i.test(route)) {
    const params = new URLSearchParams(route.split("?")[1] ?? "");
    const code = params.get("c");
    const shared = code ? decode(code) : null;
    const strip = params.get("strip");
    const open = params.get("open");
    const text = strip ? decode(strip) : null;
    const surface: Surface | null = text ? { kind: "strip", text } : open ? { kind: "open", path: open.slice(0, 2000) } : null;
    return { page: "play", shared: shared || null, badLink: (Boolean(code) && !shared) || (Boolean(strip) && !text), ...(surface ? { surface } : {}) };
  }
  const sub = route.replace(/^components\/?/i, "");
  const first = sub.split("/")[0] ?? "";
  try {
    return { page: "components", name: decodeURIComponent(first) };
  } catch {
    return { page: "components", name: first };
  }
}

/** What an address draws: a page, or one component's page. A shared link or a family's anchor only moves within one. */
export function placeOf(hash: string): string {
  const r = parseRoute(hash);
  return r.page === "components" && r.name && !/^family-/i.test(r.name) ? `components/${r.name}` : r.page;
}

/** The tab title for a route, so history and bookmarks name the page. */
export function routeTitle(route: Route): string {
  if (route.page === "home") return SITE_TITLE;
  if (route.page === "play") return "Playground | Iris";
  if (!route.name) return "Components | Iris";
  // #/components/family-Charts is the index, opened at one family.
  if (/^family-/i.test(route.name)) return `${route.name.slice(7, 67)} | Iris components`;
  return `${route.name.replace(/^react-/i, "").slice(0, 60)} | Iris components`;
}

export type ShareLink = { ok: true; url: string } | { ok: false; length: number; max: number };

/** A link that opens this markup in the playground, or how far it is over the limit a link carries. */
export function shareLink(base: string, source: string, param: "c" | Surface["kind"] = "c"): ShareLink {
  if (source.length > MAX_LINK_SOURCE) return { ok: false, length: source.length, max: MAX_LINK_SOURCE };
  // A card and a reply's text travel encoded; a file's path as it reads.
  return { ok: true, url: `${base}#/play?${param}=${param === "open" ? encodeURIComponent(source.trim()) : encode(source)}` };
}

/**
 * Where an arrow key moves in a row of tabs or radios: next and previous wrap, Home and End jump.
 * Null for any other key.
 */
export function stepIndex(key: string, at: number, count: number): number | null {
  if (count <= 0) return null;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : key === "ArrowLeft" || key === "ArrowUp" ? -1 : 0;
  if (!step) return null;
  return (((at + step) % count) + count) % count;
}
