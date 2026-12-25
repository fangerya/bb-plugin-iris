// The real card renderer, in its own chunk: the page's markup paints first, and cards draw as
// soon as this arrives. Everything a card needs on the site comes with it.
import { useMemo } from "react";
import { IrisBlock } from "../ui/block";
import { withClips } from "./clips";
import type { CardProps } from "./live";

export function Renderer({ source, streaming = false, bare }: CardProps) {
  const played = useMemo(() => withClips(source), [source]);
  return <IrisBlock source={played} streaming={streaming} threadId={null} mode="gallery" stateKey={null} bare={bare} />;
}

// Iris's own sample feed (plugin:iris/example), answered here as the plugin's server would.
const realFetch = window.fetch.bind(window);
window.fetch = (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.includes("/api/v1/plugins/iris/http/iris/example")) {
    const t = Date.now();
    const minute = Math.floor(t / 60_000);
    const points = Array.from({ length: 12 }, (_, k) => ({ t: new Date((minute - 11 + k) * 60_000).toISOString(), value: Math.round(50 + 30 * Math.sin((minute - 11 + k) / 3)) }));
    return Promise.resolve(new Response(JSON.stringify({ source: "iris", updated: new Date(t).toISOString(), seconds: new Date(t).getSeconds(), points }), { headers: { "content-type": "application/json" } }));
  }
  return realFetch(input, init);
};
