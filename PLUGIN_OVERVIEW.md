## What you get

Agents answer with cards instead of long text. A status report comes back as metrics and a progress bar, proof that work is done as a checklist of criteria with their evidence, a comparison as a decision whose weights you can drag, and a test run as its failures with links to the lines. The answer stays in a sentence or two above the card.

Iris has well over a hundred components: layout, charts, data grids, diagrams, code and diffs, test, coverage and lint reports, eval runs, agent traces, flame graphs, migrations, plans, boards, roadmaps, maps, media players, 3D scenes, math, spreadsheets, API inspectors, whiteboards and more. Every card takes its colors from your bb theme and follows it when you switch.

## How it works

The agent writes a short `iris` code block in its reply, and bb draws it as a card while the reply streams in. Before sending, the agent checks the block with the `iris_check` tool, which reads the files it loads, moves every input to its extremes and returns an outline of what you will see.

- Sliders, toggles and pickers recompute the card in place.
- Ask what is going on and see your whole bb: pull requests with what blocks each, what happened while you were away, everything that waits on you, plan limits, machines, branches and a timeline of the threads.
- Review a change in the chat: comment on a line, accept or reject each part, and the whole review lands in your message.
- A step that needs you comes as a command you can run with a click, after you have read it and confirmed the folder and machine. It never runs by itself. The app your agent just built opens in a card, at phone, tablet and desktop size.
- Pin up to five live cards beside the conversation, each showing how old it is. The agent's status card keeps itself current: the thread's state, what waits on you, the threads it started, context and cost, plus the agent's steps and ETA, marked when they go stale. A "2 pinned" chip above the composer opens them, and bb's home page shows every thread's pins. A pin can alert you when its condition turns true (a toast and the thread marked unread; bb offers plugins no phone push).
- Copy any card as an image: a PNG in your theme, ready to paste.
- Click any image in a card or a picker to open it full screen, zoom in, and browse the rest of the card's images or the whole thread's. In a picker you can choose the design you are looking at.
- Screenshots and clips that any agent links in a reply show as thumbnails above it, even in threads that never learned Iris. A click opens them full size, and before and after pairs open side by side. The `mediaStrip` setting turns it off.
- Open a CSV, TSV, JSON Lines, HAR, CPU profile, lcov.info, JSON or `.iris` file with Iris from a file tab's Open with menu, and it draws as a data grid, network waterfall, flame graph, coverage report, JSON tree or card. bb's own preview stays the default.
- The agent can read back what you set in its cards, so a slider or a pick doesn't need asking twice.
- Buttons put text in your message, and `iris_ask` opens a picker that waits for your answer, like ask mode: the agent's recommendations to choose from, each with its evidence and risk, a ranked checklist, design variants in a live preview, a color with its contrast, marks on a screenshot, comments on a spec, options compared in plain words, or a list to put in order.
- A live card re-reads its files every 2 seconds, so a running job's log, progress or test results fill in as they land.
- `load("bb:...")` reads bb's own data for the card's thread: its context use, the threads it started, its pull request, commits and changes, plan usage, machines and plugins.
- The live project cards (changes, commits, pull request, threads and environments) update the moment bb reports a change, and make no requests while nothing changes.
- Other plugins can publish JSON that cards read with `load("plugin:<id>/<name>")`.
- `iris-react` and `iris-app` blocks run small React or HTML apps in a sandbox with no network.

The gallery in bb's sidebar shows every component live, with its code and every prop. The same gallery and a live editor run in the browser at https://vburojevic.github.io/bb-plugin-iris/.

## Safety

Expressions run in a sandboxed interpreter with no `eval` and a step budget. Cards make no network requests of their own: a web image or media file loads only when its full URL is written in the block, and map places and photo searches go through Iris's server only while web lookups are on. Files load only from the thread's workspace and bb's thread storage folders.

## Costs and settings

Iris adds under 4,000 tokens of instructions to each thread you read: its rules, the components cards use most and an index of the others. The rest are found by keyword, and prop details and examples load only when an agent asks for them. Every visible top-level thread learns all of it. A thread an agent spawns under one, which you open to read its proof, learns a short set for showing checks, screenshots and test results as cards, and hidden threads learn nothing; the `workers` setting changes what spawned threads learn. Maps, place search and photos call OpenStreetMap, Photon and Wikimedia Commons through Iris's server; turn `webLookups` off to keep cards offline. Some components use experimental bb plugin APIs, so a bb update can change how they look until Iris catches up.

Source, docs and the eval suite: https://github.com/vburojevic/bb-plugin-iris
