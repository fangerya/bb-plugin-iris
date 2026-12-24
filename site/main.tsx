// The public Iris site's browser entry. The front page's HTML is already in the document
// (scripts/build-site.mjs renders it), so a visit to it hydrates; any other route starts clean.
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./app";
import { parseRoute } from "./route";
import { startScrollMemory } from "./scroll-memory";

// Before the first render, so the browser doesn't scroll a page that hasn't drawn yet.
startScrollMemory();

const root = document.getElementById("root") as HTMLElement;
if (parseRoute(location.hash).page === "home" && root.firstElementChild) hydrateRoot(root, <App />);
else {
  root.textContent = "";
  createRoot(root).render(<App />);
}
