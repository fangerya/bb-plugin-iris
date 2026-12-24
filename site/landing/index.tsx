// The front page. Dark by design, and every card on it is live.
import { InstallCommand } from "../chrome/install";
import { STRIP_SAMPLE } from "../examples";
import { encode } from "../share";
import { Catalog } from "./catalog";
import { Anywhere, Chapters, Safe } from "./chapters";
import { Footer, Install } from "./install";
import { Markup } from "./markup";
import { Themes } from "./themes";
import { Workspace } from "./workspace";

export const COUNT = __IRIS_FAMILIES__.reduce((n, [, names]) => n + names.length, 0);

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap">
        <div className="hero-copy inset">
          <h1 id="hero-title">
            Live, interactive UI <br />
            in every agent reply
          </h1>
          <p className="hero-lead">
            Iris is a plugin for <a href="https://getbb.app">bb</a>. Agents answer with charts, plans, test runs, decisions and small apps instead of walls of text, in your theme, live as you read.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary btn-lg" href="#/play">
              Open the playground
            </a>
            <a className="btn btn-lg" href="#/components">
              Browse {COUNT} components
            </a>
            <span className="hero-install">
              <InstallCommand />
            </span>
          </div>
        </div>
        <div className="hero-win">
          <Workspace />
        </div>
      </div>
    </section>
  );
}

export function Landing() {
  return (
    <div className="landing">
      <Hero />
      <Markup />
      <Chapters />
      <Themes />
      <Anywhere />
      <Catalog count={COUNT} />
      <Safe />
      <Install />
      <Footer strip={`#/play?strip=${encode(STRIP_SAMPLE)}`} />
    </div>
  );
}
