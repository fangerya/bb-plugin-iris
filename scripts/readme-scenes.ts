// What the README's pictures show: the sample thread in the hero window, the block that becomes a
// card in the animation, and the cards in each chapter's grid. All of it is sample data, and every
// block is drawn by the real renderer (scripts/readme-stage.tsx, shot by scripts/capture-readme.mjs).

export interface SideThread {
  title: string;
  /** Shorter, for the phone's row of tabs. */
  short: string;
  state: "working" | "waiting" | "done";
  age: string;
}

/** The hero: a bb workspace with one thread open. The same sample as the website's front page. */
export const HERO = {
  project: "acme / checkout",
  threads: [
    { title: "Why is checkout p95 up?", short: "A trend", state: "working", age: "now" },
    { title: "Pick a job queue", short: "A decision", state: "waiting", age: "12m" },
    { title: "Fix the flaky sync tests", short: "A test run", state: "done", age: "1h" },
    { title: "Plan the audit log", short: "A plan", state: "waiting", age: "2h" },
    { title: "Is 2.4 ready to ship?", short: "Proof", state: "done", age: "3h" },
  ] satisfies SideThread[],
  branch: "perf/cache-ttl",
  ask: "Checkout p95 looks worse since the cache change. Show me the trend, and what a better hit rate would buy.",
  reply: "p95 jumped to 720 ms in release 4, when the cache shipped cold, and has fallen in every release since. Drag the slider to see what more cache hits would buy.",
  source: `<state hit={62} />
<let runs={[
  { release: "R1", p95: 640 }, { release: "R2", p95: 655 },
  { release: "R3", p95: 610 }, { release: "R4", p95: 720 },
  { release: "R5", p95: 590 }, { release: "R6", p95: 560 },
  { release: "R7", p95: 540 }, { release: "R8", p95: 515 },
]} />
<let projected={round(515 - (hit - 62) * 1.9)} />
<Card title="Checkout API p95 latency" subtitle="Last 8 releases" icon="activity">
  <Row>
    <Metric label="p95 now" value={515} format="ms" delta={-28} deltaFormat="percent" better="down" note="since release 4" />
    <Metric label="Projected" value={projected} format="ms" note={\`at \${hit}% cache hits\`} />
    <Metric label="500 ms goal" value={projected <= 500 ? "Met" : "Not yet"} tone={projected <= 500 ? "good" : "warn"} note={projected <= 500 ? \`\${500 - projected} ms to spare\` : \`\${projected - 500} ms over\`} />
  </Row>
  <Chart type="area" data={runs} x="release" y="p95" format="ms" height={150} yMin={450} yMax={850} annotations={[{ x: "R4", label: "Cache shipped cold", tone: "bad" }]} />
  <Slider bind="hit" min={40} max={95} label="Cache hit rate" format="percent" />
</Card>`,
  /** Pinned in the sidebar: the thread's own status card, reading bb's data (the site's sample of it). */
  pin: `<ThreadStatus steps={[{ label: "Read the traces", state: "done" }, { label: "Chart the trend", state: "current" }, "Tune the cache TTL"]} eta="about 10 min" />`,
};

/**
 * The block in the README's "How it works", character for character. The animation streams it in,
 * then a pointer drags the slider and picks the other plan.
 */
export const ESTIMATE = `<state seats={10} plan="Pro" />
<let price={(plan == "Pro" ? 29 : 12) * seats} />
<Card title="Estimate" icon="calculator">
  <Row>
    <Segmented bind="plan" options={["Basic", "Pro"]} />
    <Slider bind="seats" min={1} max={50} label="Seats" />
  </Row>
  <Row>
    <Metric label="Per month" value={price} format="usd" />
    <Metric label="Per year" value={price * 12 * 0.85}
            format="usd" note="15% off yearly" />
  </Row>
</Card>`;

export const HOW = {
  title: "Price the team plan",
  ask: "What would Pro cost us for the whole team?",
  reply: "Pro is $290 a month at 10 seats. Move the slider to try other team sizes.",
  source: ESTIMATE,
};

export interface Cell {
  /** The caption's first words, in the page's brightest ink. */
  lead: string;
  /** The rest of the caption, quieter. */
  rest: string;
  source: string;
}

export interface Grid {
  id: string;
  cells: Cell[];
}

export const GRIDS: Grid[] = [
  {
    id: "glance",
    cells: [
      {
        lead: "A test run.",
        rest: "Failures first, each with its message and line.",
        source: `<Card title="Sync suite" subtitle="vitest, 144 tests in 18.4 s" icon="flask-conical">
  <Tests passed={142} results={[
    { name: "keeps the last edit after a relaunch", status: "failed", message: "expected 3 pending edits, got 2", file: "sync/relaunch.test.ts", line: 88, duration: 412 },
    { name: "replays the queue in order", status: "failed", message: "timeout after 5000 ms", file: "sync/relaunch.test.ts", line: 131, duration: 5003 },
  ]} />
</Card>`,
      },
      {
        lead: "Proof it is done.",
        rest: "Every criterion with its status and evidence.",
        source: `<Card title="Release 2.4" icon="badge-check">
  <Acceptance columns={["iPhone", "iPad", "Mac"]} criteria={[
    { name: "Sync survives a relaunch", cells: { iPhone: "passed", iPad: "passed", Mac: { status: "failed", note: "The last edit is lost after Quit", evidence: "tests/SyncTests.swift:88" } } },
    { name: "Widget shows today's total", cells: { iPhone: { status: "passed", evidence: "shots/widget.png" }, iPad: "claimed", Mac: "untested" } },
    { name: "Export to CSV", status: "blocked", note: "Waits on the file picker fix" },
    { name: "Cold launch under 500 ms", status: "passed" },
  ]} />
</Card>`,
      },
      {
        lead: "Before and after.",
        rest: "What moved, by how much, and whether that is good.",
        source: `<Card title="Build 212 against 211" icon="git-compare-arrows">
  <Delta from="211" to="212" rows={[
    { label: "Cold start", before: 1840, after: 1210, better: "down", format: "ms" },
    { label: "App size", before: 48200000, after: 51900000, better: "down", format: "bytes" },
    { label: "Crash-free users", before: 0.991, after: 0.996, better: "up", format: "percent" },
    { label: "Tests", before: 517, after: 529, better: "up" },
  ]} />
</Card>`,
      },
      {
        lead: "When it will land.",
        rest: "An ETA with a range, from the pace so far.",
        source: `<Card title="Migration" icon="calendar-clock">
  <Forecast unit="tables" deadline="2026-11-14" points={[
    { t: "2026-10-27", done: 0, total: 40 }, { t: "2026-10-28", done: 3, total: 40 }, { t: "2026-10-29", done: 5, total: 40 },
    { t: "2026-10-30", done: 9, total: 46 }, { t: "2026-10-31", done: 11, total: 46 }, { t: "2026-11-02", done: 16, total: 46 },
    { t: "2026-11-03", done: 21, total: 46 }, { t: "2026-11-04", done: 24, total: 46 },
  ]} />
</Card>`,
      },
    ],
  },
  {
    id: "decide",
    cells: [
      {
        lead: "Weigh the options.",
        rest: "Each scored against weighted criteria, the top pick first.",
        source: `<Card title="Job queue for exports" icon="scale">
  <Decision criteria={["Throughput", "Ops cost", "Fits our stack"]} weights={[2, 4, 4]} options={[
    { name: "pg-boss", scores: [3, 5, 5], pros: ["Runs on the Postgres we have"], cons: ["Tops out near 1k jobs/s"] },
    { name: "BullMQ", scores: [5, 2, 3], pros: ["Fastest of the three"], cons: ["Adds Redis to run and back up"] },
    { name: "SQS", scores: [4, 3, 2], pros: ["Nothing to operate"], cons: ["New cloud dependency"] },
  ]} />
</Card>`,
      },
      {
        lead: "Approve a plan.",
        rest: "Steps with their files, risk and estimate.",
        source: `<Card title="Audit log for admin actions" icon="list-checks" status="Waiting on you" state="waiting">
  <Plan approve steps={[
    { title: "Add an append-only audit table", files: ["db/migrations/0012_audit.sql"], risk: "medium", estimate: "2h" },
    { title: "Write an entry from each admin route", files: ["api/admin/users.ts", "api/admin/billing.ts"], risk: "low", estimate: "3h" },
    { title: "Show the log in the admin panel", files: ["web/admin/AuditLog.tsx"], risk: "low", estimate: "2h" },
  ]} />
</Card>`,
      },
      {
        lead: "Choose what gets built.",
        rest: "The agent recommends, you pick, and it waits.",
        source: `<state pick={{ picks: ["retry", "offline"], notes: {}, note: "" }} />
<Card title="What to build next" icon="list-plus" status="Waiting on you" state="waiting">
  <Proposals bind="pick" label="I recommend the first two" items={[
    { id: "retry", title: "Retry failed uploads", detail: "Uploads that fail on a flaky network retry three times", group: "Reliability", impact: "high", effort: "S", risk: "low", recommended: true },
    { id: "offline", title: "Queue edits offline", detail: "Edits made offline sync on reconnect", group: "Reliability", impact: "high", effort: "M", risk: "Touches the sync engine", recommended: true },
    { id: "search", title: "Faster search", detail: "Index titles on write", group: "Speed", impact: "medium", effort: "M" },
  ]} />
</Card>`,
      },
      {
        lead: "Review a change.",
        rest: "Comment on a line, accept or reject each part.",
        source: `<Card title="Round discounts to the cent" icon="git-compare" status="Waiting on you" state="waiting">
  <DiffReview patch={\`diff --git a/src/cart.ts b/src/cart.ts
--- a/src/cart.ts
+++ b/src/cart.ts
@@ -12,5 +12,6 @@ total
   const subtotal = sum(cart.items);
-  const discount = subtotal * cart.coupon.rate;
+  const rate = cart.coupon?.rate ?? 0;
+  const discount = Math.round(subtotal * rate);
   const shipping = shippingFor(cart);
   return subtotal - discount + shipping;
 }
\`} />
</Card>`,
      },
    ],
  },
  {
    id: "bb",
    cells: [
      {
        lead: "Every pull request.",
        rest: "What blocks each one, what needs you first.",
        source: `<Card title="Pull requests" icon="git-pull-request" state="live" status="Live">
  <PullRequests state="all" />
</Card>`,
      },
      {
        lead: "While you were away.",
        rest: "What waits, failed, landed and still runs.",
        source: `<Card title="While you were away" icon="history">
  <CatchUp />
</Card>`,
      },
      {
        lead: "Plan limits.",
        rest: "How much is used, and whether your pace lasts.",
        source: `<Card title="Plan usage" icon="gauge" state="live" status="Live">
  <UsageLimits />
</Card>`,
      },
      {
        lead: "How the work ran.",
        rest: "A lane per thread, with what waited on you.",
        source: `<Card title="How the work ran" icon="chart-gantt">
  <ThreadTimeline />
</Card>`,
      },
    ],
  },
  {
    id: "live",
    cells: [
      {
        lead: "A status card.",
        rest: "bb fills in what it knows; the agent adds steps and an ETA.",
        // The same status the hero's sidebar pins, so the two pictures agree.
        source: HERO.pin,
      },
      {
        lead: "The threads it started.",
        rest: "Working, waiting on you, done or failed.",
        source: `<Threads />`,
      },
      {
        lead: "Context and cost.",
        rest: "How full the window is, by category.",
        source: `<Card title="This session" icon="gauge" state="live" status="Live">
  <ContextMeter thread={load("bb:thread")} />
</Card>`,
      },
      {
        lead: "What changed.",
        rest: "The checkout's files with line counts, each opening its diff.",
        source: `<Card title="Changes" icon="file-diff" state="live" status="Live">
  <Changes />
</Card>`,
      },
    ],
  },
];

/** One card, drawn once per bb theme for the themes picture. */
export const THEMED = `<Card title="Checkout p95" subtitle="Last 8 releases" icon="activity" status="Live" state="live">
  <Metric label="p95 now" value={515} format="ms" delta={-28} deltaFormat="percent" better="down" trend={[640, 655, 610, 720, 590, 560, 540, 515]} />
  <Progress label="Rollout" value={62} />
  <Row justify="start" gap="sm"><Badge tone="good">Passed</Badge><Badge tone="warn">Waiting</Badge><Badge tone="bad">Failed</Badge></Row>
</Card>`;

/** The themes in that picture, left to right: three of the ones bb ships. */
export const THEME_STRIP = ["bb Light", "Ayu Mirage", "bb Dark"];

/** The contact sheet above the atlas: cards that read as shapes even when small. The phone's sheet shows the first eight. */
export const OVERVIEW = ["Chart", "Flamegraph", "GeoHeatmap", "Treemap", "GitGraph", "TestHistory", "Compare", "Waterfall", "Graph", "Heatmap", "FunctionPlot", "ErDiagram"];
