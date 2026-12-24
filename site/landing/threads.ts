// The sample threads in the front page's bb window: what the person asked, the agent's one
// sentence, and the Iris block it answered with. All of it is sample data, and every block is
// drawn by the real renderer.

export interface Thread {
  id: string;
  /** The thread's title in the sidebar. */
  title: string;
  /** Shorter, for the phone's row of tabs. */
  short: string;
  /** What the sidebar says about it. */
  state: "working" | "waiting" | "done";
  age: string;
  branch: string;
  ask: string;
  reply: string;
  source: string;
}

export const THREADS: Thread[] = [
  {
    id: "latency",
    title: "Why is checkout p95 up?",
    short: "A trend",
    state: "working",
    age: "now",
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
  <Chart type="area" data={runs} x="release" y="p95" format="ms" height={200} yMin={450} yMax={850} annotations={[{ x: "R4", label: "Cache shipped cold", tone: "bad" }]} />
  <Slider bind="hit" min={40} max={95} label="Cache hit rate" format="percent" />
</Card>`,
  },
  {
    id: "queue",
    title: "Pick a job queue",
    short: "A decision",
    state: "waiting",
    age: "12m",
    branch: "exports/queue",
    ask: "We need a job queue for the export service. Compare the real options and tell me which one you would pick.",
    reply: "pg-boss, because it runs on the Postgres you already operate. Drag a weight if throughput matters more to you than ops cost.",
    source: `<Card title="Job queue for exports" icon="scale" status="Waiting on you" state="waiting">
  <Decision criteria={["Throughput", "Ops cost", "Fits our stack"]} weights={[2, 4, 4]} options={[
    { name: "pg-boss", scores: [3, 5, 5], pros: ["Runs on the Postgres we have"], cons: ["Tops out near 1k jobs/s"] },
    { name: "BullMQ", scores: [5, 2, 3], pros: ["Fastest of the three"], cons: ["Adds Redis to run and back up"] },
    { name: "SQS", scores: [4, 3, 2], pros: ["Nothing to operate"], cons: ["New cloud dependency"] },
  ]} />
</Card>`,
  },
  {
    id: "tests",
    title: "Fix the flaky sync tests",
    short: "A test run",
    state: "done",
    age: "1h",
    branch: "fix/sync-relaunch",
    ask: "Run the sync suite and tell me what still fails.",
    reply: "Two tests still fail, both on the relaunch path. The other 142 pass.",
    source: `<Card title="Sync suite" subtitle="vitest, 144 tests in 18.4 s" icon="flask-conical">
  <Tests passed={142} results={[
    { name: "keeps the last edit after a relaunch", status: "failed", message: "expected 3 pending edits, got 2", file: "sync/relaunch.test.ts", line: 88, duration: 412 },
    { name: "replays the queue in order", status: "failed", message: "timeout after 5000 ms", file: "sync/relaunch.test.ts", line: 131, duration: 5003 },
  ]} />
</Card>`,
  },
  {
    id: "plan",
    title: "Plan the audit log",
    short: "A plan",
    state: "waiting",
    age: "2h",
    branch: "admin/audit-log",
    ask: "Plan the audit log for admin actions before you write anything.",
    reply: "Four steps, about a day of work. Only the migration is risky. Approve it, or change a step.",
    source: `<Card title="Audit log for admin actions" icon="list-checks" status="Waiting on you" state="waiting">
  <Plan approve steps={[
    { title: "Add an append-only audit table", files: ["db/migrations/0012_audit.sql"], risk: "medium", estimate: "2h" },
    { title: "Write an entry from each admin route", files: ["api/admin/users.ts", "api/admin/billing.ts"], risk: "low", estimate: "3h" },
    { title: "Show the log in the admin panel", files: ["web/admin/AuditLog.tsx"], risk: "low", estimate: "2h" },
    { title: "Backfill the last 90 days from request logs", risk: "low", estimate: "1h" },
  ]} />
</Card>`,
  },
  {
    id: "ship",
    title: "Is 2.4 ready to ship?",
    short: "Proof",
    state: "done",
    age: "3h",
    branch: "release/2.4",
    ask: "Is 2.4 ready to ship?",
    reply: "Not yet. Sync loses the last edit on Mac after a relaunch, and CSV export is blocked.",
    source: `<Card title="Release 2.4" icon="badge-check">
  <Acceptance columns={["iPhone", "iPad", "Mac"]} criteria={[
    { name: "Sync survives a relaunch", cells: { iPhone: "passed", iPad: "passed", Mac: { status: "failed", note: "The last edit is lost after Quit", evidence: "tests/SyncTests.swift:88" } } },
    { name: "Widget shows today's total", cells: { iPhone: { status: "passed", evidence: "README.md" }, iPad: "claimed", Mac: "untested" } },
    { name: "Export to CSV", status: "blocked", note: "Waits on the file picker fix" },
    { name: "Cold launch under 500 ms", status: "passed" },
  ]} />
</Card>`,
  },
];

/** The cards pinned in the window's sidebar: small, and live. The second reads bb's own data (the site's sample of it). */
export const PINS: { id: string; source: string }[] = [
  {
    id: "p95",
    source: `<Card title="Checkout p95" icon="activity">
  <Metric label="Last 8 releases" value={515} format="ms" delta={-28} deltaFormat="percent" better="down" trend={[640, 655, 610, 720, 590, 560, 540, 515]} />
</Card>`,
  },
  {
    id: "usage",
    source: `<let u={load("bb:usage")} />
<Card title="Plan usage" icon="gauge" state="live" status="Live">
  {u.map((w) => <Progress label={w.label} value={w.usedPercent} />)}
</Card>`,
  },
];
