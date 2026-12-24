// The page's close: the install command, and the footer.
import { InstallCommand } from "../chrome/install";
import { Mark } from "../chrome/mark";
import { REPO } from "../share";

export function Install() {
  return (
    <section className="sec install" aria-labelledby="install-title">
      <div className="wrap">
        <h2 id="install-title">
          Install Iris. <span>One line, on a Mac running bb.</span>
        </h2>
        <div className="install-cmd">
          <InstallCommand size="lg" />
        </div>
        <p className="install-note">New agent sessions learn Iris on their own.</p>
        <div className="install-actions">
          <a className="btn btn-primary btn-lg" href="#/play">
            Try it first
          </a>
          <a className="btn btn-lg" href={REPO}>
            Read the docs on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}

const COLUMNS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: "Site",
    links: [
      { label: "Components", to: "#/components" },
      { label: "Playground", to: "#/play" },
      { label: "Screenshots a reply links", to: "#/play?strip=" },
      { label: "Data files as cards", to: "#/play?open=test-runs.csv" },
    ],
  },
  {
    title: "Families",
    links: ["Charts", "Planning", "Pickers", "Project", "Evidence"].map((f) => ({ label: f, to: `#/components/family-${f}` })),
  },
  {
    title: "Project",
    links: [
      { label: "GitHub", to: REPO },
      { label: "Documentation", to: `${REPO}#readme` },
      { label: "Releases", to: `${REPO}/releases` },
      { label: "Report an issue", to: `${REPO}/issues` },
    ],
  },
];

export function Footer({ strip }: { strip: string }) {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid inset">
          <div className="foot-brand">
            <a href="#/" className="nav-brand" aria-label="Iris, home">
              <Mark size={22} />
              <span>Iris</span>
            </a>
            <p>
              Live, interactive UI in every agent reply. A plugin for <a href="https://getbb.app">bb</a>.
            </p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h3>{c.title}</h3>
              <ul>
                {c.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.to === "#/play?strip=" ? strip : l.to}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="foot-base inset">
          <span>Iris is open source under Apache-2.0.</span>
          <a href={`${REPO}/releases/tag/v${__IRIS_VERSION__}`}>Version {__IRIS_VERSION__}</a>
        </div>
      </div>
    </footer>
  );
}
