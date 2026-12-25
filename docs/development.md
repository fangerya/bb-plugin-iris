<sub>[Iris](../README.md) / [Docs](README.md) / Development</sub>

# Development

How to build and test Iris from a checkout, how the eval gate scores it, and how the website and this repository's pictures are made.

**On this page**

- [Build and test](#build-and-test)
- [Evals](#evals)
- [The website and playground](#the-website-and-playground)
- [The README's pictures](#the-readmes-pictures)

## Build and test

```sh
npm install
npm test                          # engine, catalog, reports, prompt size
npx tsc --noEmit
node scripts/build-chunks.mjs     # when a chunk changes; commit dist/lazy/
node scripts/brand.mjs            # regenerates the icon and logos
bb plugin install . && bb plugin dev
```

Develop against the one installed Iris: install the checkout once (`bb plugin install .`) and run `bb plugin dev`, which rebuilds and reloads on every save. Don't install extra copies under other ids.

`npm run release:check` runs the tests, the type check, the site build, the release drift check, the README link check, the plugin build and the eval gate.

## Evals

`npm run eval` runs 54 generic chat moments through Claude Code headless, with exactly the instructions and ten tools Iris gives agents in bb (served by `evals/mcp-server.ts` over each case's fixtures).

The moments cover: status reports, mid-task progress updates, proof that something is done, PR and CI state, data to decide on, rich questions for the person, cards kept in view, small questions that need no card, and worker reports. A worker report case (`"set": "reports"`) gets what a visible worker thread gets instead: the short report set and only `iris_check` and `iris_docs`.

Each answer is scored on:

- Iris being used (a block, a `::iris{file}` card, or a picker or pin),
- every card checking clean,
- a fitting component and tool,
- no markdown tables,
- plus a 1 to 5 judgment of fit.

Every case runs twice and scores the mean, so one unlucky answer moves the suite less.

The eval gate fails when the score drops more than 3 points below `evals/baseline.json`, and names the cases that fell most. The recorded baseline is 94.7 of 100. It was taken over 48 cases, each run twice, before the suite grew to 54.

## The website and playground

The playground is the real gallery with bb's SDK swapped for a stand-in (`site/`).

| Script | What it does |
|---|---|
| `node scripts/build-site.mjs` | Builds the site into `site-dist/` |
| `scripts/capture-site-css.mjs` | Refreshes bb's CSS from a running bb |
| `node scripts/record-samples.mjs` | Redraws the videos the player components show in the gallery and on the website (`assets/samples/clips/`): 60 fps, frame by frame, from `scripts/sample-clips.html` |
| `scripts/record-demo.mjs`, then `scripts/encode-demo.sh <framesDir>` | Re-records the demo video (`docs/demo.mp4` and its poster) frame by frame from a separate dev bb |

## The README's pictures

Every picture in the README and these pages is drawn by the real renderer, in the website's own tokens, fonts and themes.

```sh
node scripts/capture-readme.mjs   # every picture: hero, animation, chapter grids, themes, a tile per component
npx tsx scripts/readme-atlas.ts   # rewrites the component atlas in README.md
node scripts/readme-check.mjs     # every link, anchor and image in README.md and docs/ resolves
```

- `scripts/capture-readme.mjs` builds a small page around the renderer (`scripts/readme-stage.tsx`), reads the site's theme CSS, tokens and fonts from `site/`, and shoots it with Playwright. `--only hero,how` makes some of them, and `--from <checkout>` draws with another checkout's site and renderer. It needs `cwebp` and `img2webp`.
- What the pictures show (the sample thread, the block in the animation, the cards in each grid) is in `scripts/readme-scenes.ts`.
- `scripts/readme-atlas.ts` writes the atlas between the `atlas:start` and `atlas:end` markers from the catalog. The release drift check fails when the README's families or the tiles in `docs/atlas/` fall out of step with the catalog.

<br>

<sub>Previous: [Security](security.md) · [All docs](README.md)</sub>
