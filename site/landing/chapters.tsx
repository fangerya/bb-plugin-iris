// The front page's chapters: what the cards are for, each shown by live fragments in one bordered
// grid, and two plain grids of facts. Every fragment is the real renderer on sample data.
import { useEffect, useState, type ReactNode } from "react";
import { STRIP_SAMPLE } from "../examples";
import { Live, useNear } from "../live";
import { encode } from "../share";
import { ACCEPTANCE, APP, AWAY, BRANCHES, BUDGET, CHART, CLAIMS, COLOR, COMMAND, DECISION, DIFF_REVIEW, FORECAST, GALLERY, INBOX, LIMITS, LIVE_PAIR, MACHINES, PHONE_TABLE, PORTABLE, PROPOSALS, PULLS, RANK, RUNS, STATUS, STRIP_REPLY, TESTS, TIMELINE, TRADEOFFS, VARIANTS, WORK } from "./fragments";

type Fragment = {
  /** The white words that open the caption. */
  lead: string;
  text: ReactNode;
  /** The components it shows, linked to their pages. */
  names?: string[];
  source?: string;
  /** How much of the card shows before it fades out, in px. */
  height?: number;
  extra?: ReactNode;
  /** What draws in place of a card from source: the plugin's own code outside a card. */
  art?: ReactNode;
  /** The card sits in a phone-wide frame. */
  phone?: boolean;
};

type Surfaces = typeof import("../surfaces");

/** The plugin's media strip and file viewer, fetched when their cell nears the screen, as the cards are. */
function Outside({ height, children }: { height: number; children: (s: Surfaces) => ReactNode }) {
  const [ref, near] = useNear<HTMLDivElement>();
  const [surfaces, setSurfaces] = useState<Surfaces | null>(null);
  useEffect(() => {
    if (!near || surfaces) return;
    let live = true;
    void import("../surfaces").then(
      (m) => live && setSurfaces(() => m),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [near, surfaces]);
  return (
    <div ref={ref} className="live cell-live" data-iris-stage="">
      {surfaces ? children(surfaces) : <div className="card-wait" style={{ height }} aria-hidden="true" />}
    </div>
  );
}

function Cell({ lead, text, names, source, height = 340, extra, art, phone }: Fragment) {
  return (
    <article className={source || art ? "cell" : "cell cell-text"}>
      <p className="cap">
        <b>{lead}</b> {text}
      </p>
      {names ? (
        <p className="cap-links">
          {names.map((n) => (
            <a key={n} className="mono" href={`#/components/${n}`}>
              {n}
            </a>
          ))}
        </p>
      ) : null}
      {extra}
      {art ? (
        <div className="cell-art" style={{ height }}>
          {art}
        </div>
      ) : source ? (
        <div className="cell-art" style={{ height }} data-phone={phone ? "" : undefined}>
          <Live source={source} className="cell-live">
            <div className="card-wait" style={{ height: Math.min(height - 40, 280) }} aria-hidden="true" />
          </Live>
        </div>
      ) : null}
    </article>
  );
}

function Chapter({ id, title, sub, rows }: { id: string; title: string; sub: string; rows: Fragment[][] }) {
  return (
    <section className="sec" aria-labelledby={id}>
      <div className="wrap">
        <div className="sec-head inset">
          <h2 id={id}>
            {title} <span>{sub}</span>
          </h2>
        </div>
        <div className="frame grid">
          {rows.map((row, k) => (
            <div key={k} className="grid-row" data-cols={row.length}>
              {row.map((f) => (
                <Cell key={f.lead} {...f} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const GLANCE: Fragment[][] = [
  [
    { lead: "Data to read.", text: "Hover for readouts, flip to a table, with annotations where things changed.", names: ["Chart"], source: CHART, height: 360 },
    { lead: "Proof it's done.", text: "Each criterion with its status and the evidence behind it. Only all passed reads as done.", names: ["Acceptance"], source: ACCEPTANCE, height: 360 },
  ],
  [
    { lead: "A test run.", text: "Failures first, with their messages and a link to the line.", names: ["Tests"], source: TESTS, height: 300 },
    { lead: "When it lands.", text: "An ETA with a band from recent pace, scope changes and a deadline judged.", names: ["Forecast"], source: FORECAST, height: 300 },
    { lead: "Spend and limits.", text: "Every line against its cap, with the burn rate and when it runs out.", names: ["Budget"], source: BUDGET, height: 300 },
  ],
  [
    { lead: "Claims, checked.", text: "Each with a verdict, its evidence and what is true instead. The wrong ones come first.", names: ["Claims"], source: CLAIMS, height: 340 },
    { lead: "A job that runs every night.", text: "When it broke, on which change, and whether it's slowing down.", names: ["RunHistory"], source: RUNS, height: 340 },
  ],
];

const WHOLE: Fragment[][] = [
  [
    { lead: "Every pull request.", text: "What blocks each one in a phrase, with the failing checks a tap away. What needs you comes first.", names: ["PullRequests"], source: PULLS, height: 380 },
    { lead: "While you were away.", text: "What waits, failed, landed, finished and still runs since you last looked.", names: ["CatchUp"], source: AWAY, height: 380 },
  ],
  [
    { lead: "What waits on you.", text: "Every question and approval, in every thread and project.", names: ["Inbox"], source: INBOX, height: 320 },
    { lead: "Plan limits.", text: "How much is used, when it resets, and whether your pace lasts.", names: ["UsageLimits"], source: LIMITS, height: 320 },
    { lead: "Your machines.", text: "Which are up, what runs on each, and which disk is nearly full.", names: ["Machines"], source: MACHINES, height: 320 },
  ],
  [
    { lead: "How the work ran.", text: "A lane per thread: when it worked, when it failed and how long it waited on you.", names: ["ThreadTimeline"], source: TIMELINE, height: 330 },
    { lead: "Where the branches stand.", text: "Ahead, behind and not merged yet, across every checkout.", names: ["GitGraph"], source: BRANCHES, height: 330 },
  ],
];

const DECIDE: Fragment[][] = [
  [
    { lead: "Review a change.", text: "Comment on any line, accept or reject each part, and send it all back as one message.", names: ["DiffReview"], source: DIFF_REVIEW, height: 380 },
    { lead: "Options, in plain words.", text: "Why each works, what it risks, how hard it is to undo, and the one your agent would pick.", names: ["Tradeoffs"], source: TRADEOFFS, height: 380 },
  ],
  [
    { lead: "Recommendations to choose from.", text: "Each opens to its evidence and risk. Tick the ones you want; in bb, the card sends them back as your answer.", names: ["Proposals"], source: PROPOSALS, height: 380 },
    { lead: "A decision.", text: "Options scored against criteria. Drag a weight and the ranking moves.", names: ["Decision"], source: DECISION, height: 380 },
  ],
  [
    { lead: "Design variants.", text: "Flip through directions in a live preview. In bb, the one on screen is the one you send.", names: ["Variants"], source: VARIANTS, height: 300 },
    { lead: "A list to put in order.", text: "Drag a row, or use the keys. The order is the answer.", names: ["Rank"], source: RANK, height: 300 },
    { lead: "A color with its contrast.", text: "Checked on every surface it will sit on.", names: ["ColorInput"], source: COLOR, height: 300 },
  ],
  [
    { lead: "A command, one click away.", text: "You read all of it, confirm the folder and machine, then watch its output. It never runs by itself.", names: ["Command"], source: COMMAND, height: 340 },
    { lead: "The app itself.", text: "Try the running page in the card, at phone, tablet and desktop size.", names: ["AppPreview"], source: APP, height: 340 },
    { lead: "What can start now.", text: "Tasks, what each waits on, and the longest chain left.", names: ["WorkGraph"], source: WORK, height: 340 },
  ],
  [
    { lead: "A plan.", text: "Steps with files, risk and estimates, approved or changed in one click.", names: ["Plan"] },
    { lead: "More ways to answer.", text: "A ranked checklist, marks on a screenshot, or comments on a spec.", names: ["Checklist", "MarkUp", "DocReview"] },
    { lead: "Ask for a card.", text: "One click on any message asks the agent to show that answer as a card." },
  ],
];

const CURRENT: Fragment[][] = [
  [
    {
      lead: "Live data.",
      text: (
        <>
          <code className="mono">load("bb:...")</code> reads bb's own live data, scoped to the card's thread. Inside a live card it re-reads every 2 seconds.
        </>
      ),
      source: LIVE_PAIR,
      height: 352,
      extra: (
        <ul className="chips" aria-label="bb data sources">
          {__IRIS_BB_SOURCES__.map((s) => (
            <li key={s} className="mono">
              {s}
            </li>
          ))}
        </ul>
      ),
    },
    { lead: "The agent's status card.", text: "The thread's state, what waits on you, the threads it started, and the agent's steps and ETA, marked when they go stale.", names: ["ThreadStatus"], source: STATUS, height: 388 },
  ],
  [
    { lead: "Pin it beside the chat.", text: 'Up to five cards per thread stay live next to the conversation, behind a "2 pinned" chip above the composer and on bb\'s home page with every other thread\'s pins. Each says how old it is.' },
    { lead: "Alerts.", text: "A pin can alert you when its condition turns true, such as a build that fails." },
    { lead: "Live project cards.", text: "They update the moment bb reports a change. Any plugin can feed cards too, through a public data contract.", names: ["Changes", "Commits", "PullRequest", "Threads", "Environments"] },
  ],
];

export function Chapters() {
  return (
    <>
      <Chapter id="glance-title" title="Answers you can read at a glance." sub="Status, proof and data come back as cards, with the answer in a sentence above them." rows={GLANCE} />
      <Chapter id="whole-title" title="Your whole bb, in the chat." sub="Pull requests, branches, machines, limits and everything that waits on you, read live." rows={WHOLE} />
      <Chapter id="decide-title" title="Decisions you make in place." sub="When an agent needs your call, it opens a picker that waits for you." rows={DECIDE} />
      <Chapter id="current-title" title="Cards that stay current." sub="Live cards read bb itself and the files your agent writes, and keep reading." rows={CURRENT} />
    </>
  );
}

type Fact = { lead: string; text: ReactNode };

function Facts({ id, title, sub, facts }: { id: string; title: string; sub: string; facts: Fact[] }) {
  return (
    <section className="sec" aria-labelledby={id}>
      <div className="wrap">
        <div className="sec-head inset">
          <h2 id={id}>
            {title} <span>{sub}</span>
          </h2>
        </div>
        <ul className="facts inset">
          {facts.map((f) => (
            <li key={f.lead}>
              <h3>{f.lead}</h3>
              <p>{f.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const STRIP_LINK = `#/play?strip=${encode(STRIP_SAMPLE)}`;

const ANYWHERE: Fragment[][] = [
  [
    {
      lead: "Any image, full screen.",
      text: "A click on a picture in a card or a picker fills the window, with arrows, swipes and thumbnails through the card, then the whole thread. Zoom in, and pick a design while you look at it.",
      names: ["Gallery"],
      source: GALLERY,
      height: 340,
    },
    {
      lead: "Data files as cards.",
      text: (
        <>
          Under Open with, Iris draws a CSV, TSV or JSON Lines file as a data grid, a HAR as a network waterfall, a .cpuprofile as a flame graph, lcov.info as coverage, JSON as a tree and a .iris file as its card. bb's own preview stays the default. <a href="#/play?open=test-runs.csv">Open a sample</a>.
        </>
      ),
      height: 340,
      art: <Outside height={260}>{(s) => <s.OpenPreview path="test-runs.csv" />}</Outside>,
    },
  ],
  [
    {
      lead: "The screenshots a reply links.",
      text: (
        <>
          When any agent links images or clips, even one that never heard of Iris, a row of thumbnails sits above its reply. A click opens them full size, before and after pairs side by side. <a href={STRIP_LINK}>Try it in the playground</a>.
        </>
      ),
      height: 320,
      art: <Outside height={240}>{(s) => <s.StripPreview text={STRIP_REPLY} />}</Outside>,
    },
    {
      lead: "At home on your phone.",
      text: "A table that doesn't fit stacks into one block per row, led by its name and status; on a wide screen it grows past the text column. Cards stack to fit, and a drag on a divider, map or board stays in the card, not swiping the thread away.",
      names: ["Table"],
      source: PHONE_TABLE,
      height: 320,
      phone: true,
    },
    {
      lead: "Copy it as an image, or open it in the browser.",
      text: (
        <>
          Both are in a card's menu. One click puts it on the clipboard as a PNG in your theme. Any card also opens in the <a href="#/play">playground</a>: its source travels in the link and never reaches a server.
        </>
      ),
      source: PORTABLE,
      height: 320,
    },
  ],
];

const SAFE: Fact[] = [
  { lead: "No eval", text: "A sandboxed interpreter runs every expression under a step budget." },
  { lead: "No network of their own", text: "Cards can't make requests, and apps run in a sandbox with a no-network policy. Maps and photos go through Iris's server, and you can turn that off." },
  { lead: "You confirm every send", text: "When an app wants to send a message for you, Iris shows the exact text in a bar the app can't reach, and waits for your click. A picker page answers only right after your own click inside it." },
  { lead: "You run every command", text: "A Command card never starts by itself. You see the full command, the folder and the machine, and click twice. Only text the agent wrote out can run, never one put together from a file or a feed." },
  { lead: "Your app stays in its frame", text: "AppPreview loads a page only after your click, can't move the bb window, and never opens bb itself." },
  { lead: "Secrets stay hidden", text: "EnvCheck says which settings are missing or set wrong, by name. It never shows a value, and neither does the check your agent reads." },
  { lead: "Checked before you see it", text: "Agents verify each block with iris_check, which reads its files and moves every input to its extremes." },
  { lead: "Measured every release", text: "Every release passes an eval suite of real chat moments." },
  { lead: "Light on context", text: "About 3,100 tokens in each thread you read, a short report set in the threads your agents spawn, and nothing in hidden ones. Details load only when an agent needs them." },
];

export function Anywhere() {
  return <Chapter id="anywhere-title" title="Take a card anywhere." sub="Out of the reply, onto your phone, into a file." rows={ANYWHERE} />;
}

export function Safe() {
  return <Facts id="safe-title" title="Safe by design, light on context." sub="Cards run in a sandbox, and a thread you read spends about 3,100 tokens on Iris." facts={SAFE} />;
}
