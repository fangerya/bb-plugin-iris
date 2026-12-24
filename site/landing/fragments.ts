// The markup behind every card on the front page below the hero. All of it is sample data, and
// every block is drawn by the real renderer.

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const hour = (offset: number) => new Date(Date.now() + offset * 3_600_000).toISOString().slice(0, 16);

export const CHART = `<Card title="Bundle size" subtitle="app.js after gzip, last 8 builds" icon="chart-line">
  <Chart type="line" height={210} data={[
    { build: 212, size: 412000 }, { build: 213, size: 418000 }, { build: 214, size: 431000 }, { build: 215, size: 436000 },
    { build: 216, size: 298000 }, { build: 217, size: 301000 }, { build: 218, size: 296000 }, { build: 219, size: 288000 },
  ]} x="build" y="size" format="bytes" yMin={240000} yMax={480000} annotations={[{ x: 216, label: "Charts split out" }]} />
</Card>`;

export const ACCEPTANCE = `<Card title="Offline mode" icon="badge-check">
  <Acceptance criteria={[
    { name: "Edits made offline sync on reconnect", status: "passed", evidence: "tests/sync.test.ts:42" },
    { name: "A conflict keeps both versions", status: "passed", evidence: "tests/conflict.test.ts:17" },
    { name: "The queue survives a force quit", status: "failed", note: "Two edits are lost", evidence: "tests/queue.test.ts:88" },
    { name: "Works on a slow network", status: "untested" },
  ]} />
</Card>`;

export const TESTS = `<Card title="API suite" subtitle="vitest, 212 tests in 9.8 s" icon="flask-conical">
  <Tests passed={210} results={[
    { name: "refunds a partial capture", status: "failed", message: "expected 1200, got 1000", file: "billing/refund.test.ts", line: 64, duration: 38 },
    { name: "rejects an expired token", status: "failed", message: "expected 401, got 200", file: "auth/session.test.ts", line: 112, duration: 21 },
  ]} />
</Card>`;

// Dates near today, so the forecast and the burn rate read as current whenever the page is opened.
export const FORECAST = `<Card title="Table migration" icon="calendar-clock">
  <Forecast unit="tables" deadline="${day(9)}" points={[
    { t: "${day(-8)}", done: 0, total: 40 }, { t: "${day(-7)}", done: 3, total: 40 }, { t: "${day(-6)}", done: 5, total: 40 },
    { t: "${day(-5)}", done: 9, total: 46 }, { t: "${day(-4)}", done: 11, total: 46 }, { t: "${day(-2)}", done: 16, total: 46 },
    { t: "${day(-1)}", done: 21, total: 46 }, { t: "${day(0)}", done: 24, total: 46 },
  ]} />
</Card>`;

export const BUDGET = `<Card title="Session spend" icon="gauge">
  <Budget lines={[
    { label: "Model tokens", spent: 1240000, limit: 2000000, unit: "tokens",
      points: [{ t: "${hour(-3)}", spent: 180000 }, { t: "${hour(-1.5)}", spent: 690000 }, { t: "${hour(0)}", spent: 1240000 }] },
    { label: "API cost", spent: 41.2, limit: 50 },
    { label: "CI runs", spent: 23, limit: 20, unit: "runs" },
  ]} />
</Card>`;

export const PROPOSALS = `<state pick={{ picks: ["retry", "offline"], notes: {}, note: "" }} />
<Proposals bind="pick" label="I recommend the first two" items={[
  { id: "retry", title: "Retry failed uploads", detail: "Uploads that fail on a flaky network retry three times", group: "Reliability", impact: "high", effort: "S", risk: "low", recommended: true, evidence: ["12 failed uploads in last week's logs", "[upload.ts](src/upload.ts)"] },
  { id: "offline", title: "Queue edits offline", detail: "Edits made offline sync on reconnect", group: "Reliability", impact: "high", effort: "M", risk: "Touches the sync engine", recommended: true },
  { id: "search", title: "Faster search", detail: "Index titles on write", group: "Speed", impact: "medium", effort: "M" },
]} />`;

export const DECISION = `<Card title="Sign-in for the mobile app" icon="scale">
  <Decision criteria={["Time to ship", "Security", "Support load"]} weights={[3, 4, 2]} options={[
    { name: "Passkeys", scores: [3, 5, 4], pros: ["Nothing to phish"], cons: ["Needs a recovery flow"] },
    { name: "Magic links", scores: [5, 3, 3], pros: ["Ships this week"], cons: ["Email delays lock people out"] },
    { name: "Passwords", scores: [4, 2, 1], pros: ["Everyone knows them"], cons: ["Resets fill the support queue"] },
  ]} />
</Card>`;

export const VARIANTS = `<state pick="ember" />
<Variants bind="pick" label="Which palette?">
  <Variant value="obsidian" label="Obsidian" colors={["#0B0B0D", "#E8E8EA", "#F5A524"]} detail="Near-black with one amber accent">
    <Swatches backgrounds={[{ name: "Surface", value: "#0B0B0D" }]} colors={[{ name: "Text", value: "#E8E8EA" }, { name: "Accent", value: "#F5A524" }]} />
  </Variant>
  <Variant value="ember" label="Ember" colors={["#17110E", "#F2E6DC", "#FF7A3D"]} detail="Warm charcoal with orange highlights">
    <Swatches backgrounds={[{ name: "Surface", value: "#17110E" }]} colors={[{ name: "Text", value: "#F2E6DC" }, { name: "Accent", value: "#FF7A3D" }]} />
  </Variant>
  <Variant value="slate" label="Slate" colors={["#0F1513", "#E3ECE8", "#2BB3A3"]} detail="Green-tinted grays, teal accent">
    <Swatches backgrounds={[{ name: "Surface", value: "#0F1513" }]} colors={[{ name: "Text", value: "#E3ECE8" }, { name: "Accent", value: "#2BB3A3" }]} />
  </Variant>
</Variants>`;

export const RANK = `<state order={[]} />
<Rank bind="order" label="What should we build first?" options={[
  { value: "export", label: "CSV export", detail: "Asked for in 14 support threads" },
  { value: "sso", label: "Single sign-on", detail: "Blocks two enterprise trials" },
  { value: "dark", label: "Dark mode", detail: "The most upvoted request" },
  { value: "api", label: "Public API", detail: "Needed by the partner program" },
]} />`;

export const COLOR = `<state accent="#7C83F0" />
<ColorInput bind="accent" label="Accent" on={[{ name: "Page", value: "#08090A" }, { name: "Card", value: "#141516" }, { name: "White", value: "#FFFFFF" }]} presets={["#7C83F0", "#5E6AD2", "#4CB782", "#E9A23B", "#EB5757"]} />`;

export const LIVE = `<let u={load("bb:usage")} />
<let m={load("bb:machines")} />
<let p={load("bb:plugins")} />
<Card title="Your bb, live" icon="activity" state="live" status="Live">
  <Row>
    <Metric label="Machines online" value={m.filter((x) => x.status == "connected").length} unit={"of " + m.length} />
    <Metric label="Plugins healthy" value={p.filter((x) => x.status == "running").length} unit={"of " + p.length} />
  </Row>
  {u.map((w) => <Progress label={w.label} value={w.usedPercent} />)}
</Card>`;

export const STATUS = `<ThreadStatus steps={[{ label: "Read the code", state: "done" }, { label: "Build the card", state: "current" }, "Tests", "Review"]} eta={{ text: "about 20 min", basis: "the first step took 12 min" }} />`;

export const CHANGES = `<Changes />`;

/** The live cell's two cards: bb's own numbers, and the thread's changed files. */
export const LIVE_PAIR = `${LIVE}
${CHANGES}`;

/** Screenshots in a card: a click on one opens the full-screen viewer over the page. The paths are the site's stand-in files. */
export const GALLERY = `<Card title="Quiet hours, as built" icon="images" subtitle="4 screenshots from the run">
  <Gallery columns={2} images={[
    { src: "shots/dashboard.webp", caption: "Overview" },
    { src: "shots/settings-after.webp", caption: "Settings" },
    { src: "shots/empty-state.webp", caption: "Reports, empty" },
    { src: "shots/inbox-phone.webp", caption: "Inbox on a phone" },
  ]} />
</Card>`;

/** A table too wide for a phone: drawn in a phone-wide frame, its rows stack. */
export const PHONE_TABLE = `<Card title="Slowest routes" icon="gauge" subtitle="p95, last 24 hours">
  <Table rows={[
    { route: "POST /checkout", status: "Slow", p95: "515 ms", calls: "48K", team: "Payments" },
    { route: "GET /search", status: "Slow", p95: "430 ms", calls: "212K", team: "Catalog" },
    { route: "GET /cart", status: "OK", p95: "120 ms", calls: "96K", team: "Payments" },
    { route: "GET /orders", status: "OK", p95: "95 ms", calls: "31K", team: "Accounts" },
  ]} />
</Card>`;

/** Any card: its menu copies it as an image and opens it in the playground. */
export const PORTABLE = `<Card title="Nightly build" icon="moon" subtitle="main, 02:00">
  <Row>
    <Metric label="Size" value={318} unit="KB" delta={-4} better="down" />
    <Metric label="Build time" value={41} unit="s" delta={-6} better="down" />
  </Row>
  <Chart type="bar" height={132} x="night" y="kb" unit="KB" data={[
    {night: "Mon", kb: 331}, {night: "Tue", kb: 329}, {night: "Wed", kb: 326},
    {night: "Thu", kb: 322}, {night: "Fri", kb: 318}]} />
  <Row justify="start" gap="sm">
    <Badge tone="good">Signed</Badge>
    <Badge tone="info">arm64</Badge>
  </Row>
</Card>`;

/** A reply that links its screenshots, as any agent might write it: the strip above it is what Iris adds. */
export const STRIP_REPLY = `Quiet hours are in. Settings has the new row, and the save button picks up the accent:

- Before and after: shots/settings-before.webp and shots/settings-after.webp
- The overview still renders: [dashboard](shots/dashboard.webp)
- Phone width: \`shots/inbox-phone.webp\`
- The empty state for Reports: shots/empty-state.webp`;

/** The chart height the themed set starts from; the stage then sets the one at which both columns end level. */
export const THEMED_CHART = 216;

/** The one card set the themes section shows in every theme (site/stage.tsx draws it), with the first card's chart this tall. */
export const themed = (chart: number): string[] => [
  `<Card title="Release 2.4" icon="rocket" status="On track" tone="good">
  <Row>
    <Metric label="Crash-free" value={99.6} unit="%" delta={0.4} />
    <Metric label="p95 launch" value={812} unit="ms" delta={-64} better="down" />
    <Metric label="Open bugs" value={7} delta={3} better="down" />
  </Row>
  <Chart type="bar" height={${chart}} x="day" y={["passed", "failed"]} stacked data={[
    {day: "Mon", passed: 41, failed: 2}, {day: "Tue", passed: 44, failed: 1},
    {day: "Wed", passed: 39, failed: 4}, {day: "Thu", passed: 47, failed: 0},
    {day: "Fri", passed: 45, failed: 1}]} />
  <Row justify="start" gap="sm">
    <Badge tone="good">Tests pass</Badge>
    <Badge tone="warn">2 flaky</Badge>
    <Badge tone="bad">1 blocker</Badge>
    <Badge tone="info">Beta</Badge>
  </Row>
</Card>`,
  `<state seats={10} plan="Pro" />
<let price={(plan == "Pro" ? 29 : 12) * seats} />
<Card title="Estimate" icon="calculator">
  <Segmented bind="plan" options={["Basic", "Pro"]} />
  <Slider bind="seats" min={1} max={50} label="Seats" />
  <Row>
    <Metric label="Per month" value={price} format="usd" />
    <Metric label="Per year" value={price * 12 * 0.85} format="usd" note="15% off yearly" />
  </Row>
</Card>`,
  `<Card title="Rollout" icon="list-checks">
  <Steps items={[{ title: "Build and sign", status: "done" }, { title: "Internal testers", status: "done" }, { title: "10% of users", status: "current" }, { title: "Everyone" }]} />
</Card>`,
];
