// The front page as an HTML string, for scripts/build-site.mjs: the same App the browser
// hydrates, on the home route. Cards are empty stages here; the renderer needs a browser.
import { renderToString } from "react-dom/server";
import { App } from "./app";

export function renderHome(): string {
  return renderToString(<App initialHash="" />);
}
