// The media strip's server half: a reply's text, read once by its message seq (bb gives the strip
// slot ids, not text), turned into the image and video files it links, each with a URL the browser
// streams from. Files go through the same resolver and preview leases as Image and the players
// (files.ts), so the strip reads nothing a card couldn't.
import path from "node:path";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { mediaLinks, pathsInCards, type MediaLink } from "../core/media-links";
import type { MessageMediaResult, StripItem } from "../shared/rpc";
import { Lru } from "./cache";
import type { Files } from "./files";

/** Statuses in which the thread's latest reply may still be streaming. */
const RUNNING = new Set(["active", "starting", "pending"]);

type Links = { messageId: string; seq: number; links: MediaLink[]; settled: boolean };

export function createStrip(deps: { bb: BbPluginApi; files: Files; enabled: () => boolean }) {
  const { bb, files } = deps;
  /** Settled replies' links by thread and message: each reply's text is read once. */
  const settled = new Lru<string, Links>(1000);
  /** Reads in flight, so the same reply asked for twice at once costs one read. */
  const inflight = new Map<string, Promise<Links>>();

  async function readLinks(threadId: string, messageId: string, seq: number): Promise<Links> {
    const r = await bb.sdk.threads.message({ threadId, seq, after: 1 });
    const m = r.message;
    // The seq names another message (a stale strip after a rewind): nothing to show, ask again later.
    if (m.id !== messageId) return { messageId, seq, links: [], settled: false };
    if (m.role !== "assistant") return { messageId, seq, links: [], settled: true };
    // A reply with another message after it is final; the thread's last one is final once the thread rests.
    let done = r.after.length > 0;
    if (!done) {
      const t = (await bb.sdk.threads.get({ threadId })) as { status?: unknown; runtime?: { status?: unknown } };
      const status = String(t.runtime?.status ?? t.status ?? "");
      done = !RUNNING.has(status);
    }
    const shown = pathsInCards(m.id, m.text);
    const normalShown = new Set(await Promise.all([...shown].map((p) => files.storageRelative(threadId, p))));
    const links: MediaLink[] = [];
    for (const l of mediaLinks(m.text)) {
      if (shown.has(l.path)) continue;
      const normal = await files.storageRelative(threadId, l.path);
      if (normalShown.has(normal) || shown.has(normal)) continue;
      links.push(l);
    }
    return { messageId, seq, links, settled: done };
  }

  function linksOf(threadId: string, messageId: string, seq: number): Promise<Links> {
    const key = `${threadId}\0${messageId}`;
    const hit = settled.get(key);
    if (hit) return Promise.resolve(hit);
    const flightKey = `${key}\0${seq}`;
    let p = inflight.get(flightKey);
    if (!p) {
      p = readLinks(threadId, messageId, seq)
        .then((l) => {
          if (l.settled) settled.set(key, l);
          return l;
        })
        .finally(() => inflight.delete(flightKey));
      inflight.set(flightKey, p);
    }
    return p;
  }

  /** The reply's linked media with stream URLs. A file outside the thread's roots is left out. */
  async function messageMedia(threadId: string, messageId: string, seq: number): Promise<MessageMediaResult> {
    if (!deps.enabled()) return { ok: true, items: [], settled: true, expiresAtMs: null };
    let l: Links;
    try {
      l = await linksOf(threadId, messageId, seq);
    } catch (cause) {
      return { ok: false, error: cause instanceof Error ? cause.message : String(cause) };
    }
    const items: StripItem[] = [];
    let expiresAtMs: number | null = null;
    for (const link of l.links) {
      const where = await files.resolvePath(threadId, link.path);
      if (!where.ok || path.resolve(where.target) === path.resolve(where.root.path)) continue;
      let url: string | null = null;
      try {
        // One lease per root, cached by files.ts, so twelve tiles cost one lease.
        const lease = await files.leaseRoot(where.root);
        url = `${lease.baseUrl}/${path.relative(where.root.path, where.target).split(path.sep).map(encodeURIComponent).join("/")}`;
        expiresAtMs = expiresAtMs === null ? lease.expiresAtMs : Math.min(expiresAtMs, lease.expiresAtMs);
      } catch {
        // No lease: the tile asks for the file on its own (file_url falls back to a data URL).
        url = null;
      }
      items.push({ path: link.path, kind: link.kind, url });
    }
    return { ok: true, items, settled: l.settled, expiresAtMs };
  }

  return { messageMedia };
}

export type Strip = ReturnType<typeof createStrip>;
