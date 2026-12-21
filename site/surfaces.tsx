// The playground's previews of what Iris draws outside a card: the media strip above a reply that
// links screenshots, and a file opened with Iris. Both run the plugin's own code against the
// site's stand-in files (site/sdk-shim.tsx).
import { useMemo } from "react";
import { viewerKind } from "../core/file-view";
import { mediaLinks, pathsInCards } from "../core/media-links";
import type { StripItem } from "../shared/rpc";
import { DEMO_THREAD } from "../ui/demo";
import { FileView } from "../ui/file-viewer";
import { MediaStrip } from "../ui/media-strip";
import { Markdown, toast } from "./sdk-shim";

/** A reply as bb shows it, with the strip Iris adds above it. */
export function StripPreview({ text }: { text: string }) {
  // The same reading the server does (server/strip.ts): links, minus files the reply's cards show.
  const items = useMemo<StripItem[]>(() => {
    const shown = pathsInCards("playground", text);
    return mediaLinks(text)
      .filter((l) => !shown.has(l.path))
      .map((l) => ({ ...l, url: null }));
  }, [text]);
  return (
    <div className="site-strip-preview">
      <MediaStrip key={text} items={items} threadId={DEMO_THREAD} />
      <Markdown content={text} />
    </div>
  );
}

/** A file in Iris's viewer, in a tab-sized box. */
export function OpenPreview({ path }: { path: string }) {
  const kind = viewerKind(path);
  return (
    <div className="site-open-preview">
      {kind ? <FileView path={path} file={path} threadId={DEMO_THREAD} kind={kind} onPreview={() => toast("In bb, this switches the tab to bb's own preview.")} /> : <p className="site-open-none">Iris opens .iris, .csv, .tsv, .jsonl, .har, .cpuprofile, .json and lcov.info files.</p>}
    </div>
  );
}
