// The playground's starting card, also the front page's first live example.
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

/** A reply that links its screenshots, for the playground's media strip. */
export const STRIP_SAMPLE = `Quiet hours are in. Settings has the new row, and the save button picks up the accent:

- Before and after: shots/settings-before.webp and shots/settings-after.webp
- The overview still renders: [dashboard](shots/dashboard.webp)
- Phone width: \`shots/inbox-phone.webp\`
- The empty state for Reports: shots/empty-state.webp
- A walkthrough clip: $BB_THREAD_STORAGE/clips/walkthrough.mp4

A missing file leaves no tile: shots/not-written-yet.png`;

/** Files the playground opens with Iris, as bb's "Open with" would. */
export const OPEN_SAMPLES = ["test-runs.csv", "events.jsonl", "page-load.har", "server.cpuprofile", "coverage/lcov.info", "settings.json", "release.iris", "large-export.csv"];
