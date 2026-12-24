// stage.html: one set of cards on a bare page, framed by the front page's themes section. A page
// has one theme, so showing the same cards in any theme takes a document of their own. The theme
// arrives in the address (?theme=) and then by message from the page that frames it.
import { createRoot } from "react-dom/client";
import { THEMED } from "./landing/fragments";
import { Renderer } from "./renderer";
import { applyTheme, isTheme } from "./themes";

addEventListener("message", (e) => {
  if (e.origin !== location.origin) return;
  const name = (e.data as { irisTheme?: unknown } | null)?.irisTheme;
  if (typeof name === "string" && isTheme(name)) applyTheme(name);
});

function Stage() {
  return (
    <main className="stage">
      {THEMED.map((source, k) => (
        <div key={k} className="stage-card" data-iris-stage="">
          <Renderer source={source} />
        </div>
      ))}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Stage />);
