<sub>[Iris](../README.md) / [Docs](README.md) / Live data</sub>

# Live data

A card can read files, bb's own data and data other plugins publish, and keep reading while you look at it. This page lists every source and says how often each one refreshes.

<picture>
  <source media="(min-width: 601px) and (prefers-color-scheme: dark)" srcset="readme/live-dark.webp">
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="readme/live-phone-dark.webp">
  <source media="(max-width: 600px)" srcset="readme/live-phone-light.webp">
  <img src="readme/live-light.webp" width="100%" alt="Four live cards: the thread's status card with its steps, the threads it started with their states, the context window split by category with model and cost, and the checkout's changed files with line counts">
</picture>

**On this page**

- [How a card stays current](#how-a-card-stays-current)
- [bb's own data](#bbs-own-data)
- [Every `bb:` source](#every-bb-source)
- [When a refresh fails](#when-a-refresh-fails)
- [A card that lives in a file](#a-card-that-lives-in-a-file)
- [Data from other plugins](#data-from-other-plugins)

## How a card stays current

| What the card reads | How | Refreshes |
|---|---|---|
| Files in the thread's workspace or storage | `load("path")` inside `<Card state="live">` | every 2 seconds |
| bb's own data | `load("bb:<source>")` inside `<Card state="live">` | every 2 seconds |
| The live project components | [`<Changes>`](https://vburojevic.github.io/bb-plugin-iris/#/Changes), [`<Commits>`](https://vburojevic.github.io/bb-plugin-iris/#/Commits), [`<PullRequest>`](https://vburojevic.github.io/bb-plugin-iris/#/PullRequest), [`<Threads>`](https://vburojevic.github.io/bb-plugin-iris/#/Threads), [`<Environments>`](https://vburojevic.github.io/bb-plugin-iris/#/Environments) | as soon as bb reports a change |
| Another plugin's feed | `load("plugin:<id>/<name>")` inside `<Card state="live">` | every 10 seconds |
| A card kept in a file | `::iris{file="..."}` or a file pin | every 3 seconds while it is on screen |

A running job's log, progress or test results fill in as they land. Cards on the page share one read of the same source.

## bb's own data

Cards read bb's own live data with `load("bb:<source>")`, scoped to the card's thread (its project and the threads it started), and draw it with any component. `iris_check` reads the real values, so the agent sees what the card will.

```iris
<let t={load("bb:thread")} />
<let kids={load("bb:threads?usage=1")} />
<Card title="This session" state="live">
  <Gauge label="Context" value={t.context ? t.context.percent : 0} format="percent" />
  <Table rows={kids} columns={["title", "status", {key: "waitingOnYou", label: "Needs you"}]} />
</Card>
```

The live project components read bb themselves and need no `load`:

<a href="https://vburojevic.github.io/bb-plugin-iris/#/Changes"><picture><source media="(prefers-color-scheme: dark)" srcset="atlas/dark/Changes.webp"><img src="atlas/light/Changes.webp" width="412" alt="Changes: this thread's changed files with line counts, each opening its diff"></picture></a><a href="https://vburojevic.github.io/bb-plugin-iris/#/Threads"><picture><source media="(prefers-color-scheme: dark)" srcset="atlas/dark/Threads.webp"><img src="atlas/light/Threads.webp" width="412" alt="Threads: the threads this thread started, running, waiting on you, done or failed"></picture></a>

- [Changes](https://vburojevic.github.io/bb-plugin-iris/#/Changes): this thread's changed files, each opening its diff.
- [Threads](https://vburojevic.github.io/bb-plugin-iris/#/Threads): the threads it started, running, waiting on you, done or failed.

[`<ContextMeter thread={load("bb:thread")} />`](https://vburojevic.github.io/bb-plugin-iris/#/ContextMeter) draws the context window split by category, with model and cost. In a live card it keeps the readings it sees as a history line, where compactions show as drops. Given `load("bb:threads?usage=1")` it totals context and cost by model.

## Every `bb:` source

| Source | What it returns |
|---|---|
| `bb:thread` | This thread: title, status, waiting on you, queued messages, context window use (tokens, percent, model, categories), cost |
| `bb:threads` | Threads this thread started; `?scope=project` for the project's top-level threads; `?usage=1` adds context and cost |
| `bb:waiting` | What waits on you in this thread and the threads it started: questions, approvals and pickers, with their titles |
| `bb:usage` | Plan usage windows per provider: used percent, resets at, spend and limit |
| `bb:pr` | This branch's pull request: state, checks, review, mergeability |
| `bb:commits` | This branch's commits since its base, ahead and behind |
| `bb:changes` | Files changed on this branch, uncommitted included, with line counts |
| `bb:environments` | The project's worktrees with their threads, changed files and pull requests |
| `bb:machines` | bb machines and whether they're connected |
| `bb:plugins` | Installed plugins and their health |
| `bb:terminals` | This thread's terminals: title, status, exit code; `?output=1` adds the tail of what each prints, for a live `<Logs>` |

## When a refresh fails

A live card keeps showing its last good values when a refresh fails, with a quiet "Last updated 14:02 · retrying" under it. It shows an error only for a source that never read fine.

`load(path, {fallback: value})` gives the card a value of its own to show instead of an error.

## A card that lives in a file

An agent can keep a card in a file and show it inline:

1. It writes the markup to `$BB_THREAD_STORAGE/status.iris`.
2. It puts `::iris{file="$BB_THREAD_STORAGE/status.iris"}` on its own line in a reply.

The card follows the file, read again every 3 seconds while it is on screen, so rewriting the file updates the card in place. A failed read keeps the last good card with a note. The same file can be pinned with `iris_pin` to keep it in view ([Pins](pins.md)).

## Data from other plugins

Any bb plugin can publish read-only JSON or CSV that cards read with `load("plugin:<id>/<name>")`. Iris serves a sample at `plugin:iris/example`. The contract, its limits and what to keep out of a feed are on [Plugin authors](plugin-authors.md).

<br>

<sub>Next: [Pins, alerts and the status card](pins.md)</sub>
