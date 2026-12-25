#!/usr/bin/env node
// Makes every picture the README shows, from the real renderer, in the website's look:
//   docs/readme/hero-*.webp      the bb window at the top (wide and phone, dark and light)
//   docs/readme/how-*.webp       a reply becoming a card and being used (animated, plus a still)
//   docs/readme/<chapter>-*.webp the chapter grids (scripts/readme-scenes.ts)
//   docs/readme/themes*.webp     one card in the themes bb ships
//   docs/readme/atlas-*.webp     the contact sheet above the component atlas
//   docs/readme/mark-*.svg       the Iris mark in the page's ink
//   docs/atlas/<theme>/<Name>.webp   one tile per component, for the atlas
//
//   node scripts/capture-readme.mjs                    everything (about ten minutes)
//   node scripts/capture-readme.mjs --only hero,how    some of: mark, hero, how, grids, themes, tiles, sheet
//   node scripts/capture-readme.mjs --only tiles --names Chart,Plan     or --part 2/6, or --theme dark
//   node scripts/capture-readme.mjs --from ../other-checkout            draw with another checkout's site and renderer
//
// It builds a small page (scripts/readme-stage.tsx) around the renderer, with the site's theme CSS,
// tokens and fonts read from site/, serves it on a free port and shoots it with Playwright
// (PW=<path to playwright> when it isn't installed where node finds it). Needs cwebp and img2webp.
// Run `npx tsx scripts/readme-atlas.ts` afterwards when components were added or removed.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { copyFileSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const arg = (name) => {
  const k = argv.indexOf(`--${name}`);
  return k >= 0 ? argv[k + 1] : undefined;
};
const from = resolve(arg("from") ?? root);
const ALL = ["mark", "hero", "how", "grids", "themes", "tiles", "sheet"];
const only = new Set((arg("only") ?? ALL.join(",")).split(","));
for (const o of only) if (!ALL.includes(o)) throw new Error(`--only takes ${ALL.join(", ")}; got ${o}`);
const names = arg("names")?.split(",");
const [partAt, partOf] = (arg("part") ?? "1/1").split("/").map(Number);
const shades = arg("theme") ? [arg("theme")] : ["dark", "light"];
const out = join(root, "docs", "readme");
const atlas = join(root, "docs", "atlas");
mkdirSync(out, { recursive: true });

// ---------------------------------------------------------------- what the site gives the stage
const site = (rel) => join(from, "site", rel);
const need = ["css/bb.css", "css/iris.css", "css/theme-iris-dark.css", "css/theme-iris-light.css", "styles/site.css", "styles/cards.css", "sdk-shim.tsx"];
const missing = need.filter((f) => !existsSync(site(f)));
if (missing.length) throw new Error(`${from} has no site/${missing.join(", site/")}: the pictures need the redesigned site. Pass --from <a checkout that has it>.`);
const text = (file) => readFileSync(file, "utf8");
const siteCss = text(site("styles/site.css"));
/** The site's fonts and tokens, lifted from its stylesheet: the @font-face rules and every top-level :root block (defaults, the light-theme contrast pass, its two themes). */
const lifted = [...siteCss.matchAll(/@font-face\s*\{[^}]*\}/g), ...siteCss.matchAll(/^:root[^\s{,]*\s*\{[^}]*\}/gm)].map((m) => m[0]).join("\n");
if (!/data-site-theme="iris-dark"/.test(lifted) || !/--site-font/.test(lifted)) throw new Error("site/styles/site.css no longer carries the --site-* tokens this stage reads");
// Sampled from the site's theme files, so the names match site/themes.ts.
const themeFile = (name) => (existsSync(site(`css/theme-${name}.css`)) ? text(site(`css/theme-${name}.css`)) : "");
const THEMES = {
  "Iris Dark": [themeFile("iris-dark"), true],
  "Iris Light": [themeFile("iris-light"), false],
  "bb Dark": ["", true],
  "bb Light": ["", false],
  "Ayu Dark": [themeFile("ayu-dark"), true],
  "Ayu Mirage": [themeFile("ayu-mirage"), true],
  "Ayu Light": [themeFile("ayu-light"), false],
};
const SHADE = { dark: "Iris Dark", light: "Iris Light" };
const irisCss = text(site("css/iris.css"));
// bb scopes a plugin's utilities to an attribute; the page carries whichever one the captured stylesheet uses.
const scopes = [...new Set([...irisCss.matchAll(/:where\(\[(data-bb-plugin[\w-]*(?:="iris")?)\]\)/g)].map((m) => ` ${m[1]}`))].join("");
if (!scopes) throw new Error("site/css/iris.css has no plugin scope: every card would draw unstyled");
const version = JSON.parse(text(join(from, "package.json"))).version;
const markPath = /MARK_PATH = "([^"]+)"/.exec(text(join(from, "ui", "brand-mark.ts")))?.[1];

// ---------------------------------------------------------------- the stage, built and served
const modules = existsSync(join(from, "node_modules")) ? join(from, "node_modules") : join(root, "node_modules");
const bundle = await build({
  absWorkingDir: root,
  entryPoints: [join(root, "scripts", "readme-stage.tsx")],
  bundle: true,
  write: false,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  jsx: "automatic",
  minify: true,
  loader: { ".css": "text", ".json": "json" },
  nodePaths: [modules],
  alias: {
    "@checkout": from,
    "@get-bb/plugin-sdk/app": site("sdk-shim.tsx"),
    sonner: site("sonner-shim.ts"),
    zod: site("zod-shim.ts"),
    // One React, whichever checkout a file sits in.
    react: join(modules, "react"),
    "react-dom": join(modules, "react-dom"),
  },
  define: { __BB_PLUGIN_ID__: '"iris"', __IRIS_VERSION__: JSON.stringify(version), "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
  logLevel: "warning",
});
const stageJs = bundle.outputFiles[0].text;
const html = `<!doctype html>
<html lang="en" class="dark" data-shade="dark" data-site-theme="iris-dark">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="bb.css">
<style id="bb-app-theme"></style>
<link rel="stylesheet" href="iris.css">
<link rel="stylesheet" href="cards.css">
<style>${lifted}</style>
<link rel="stylesheet" href="stage.css">
<script>window.__IRIS_CHUNK_BASE__ = new URL("./c/", location.href).href; window.__IRIS_DEMO_THREAD__ = "thr_playground"; window.__THEMES = ${JSON.stringify(THEMES).replace(/</g, "\\u003c")};</script>
</head>
<body${scopes}>
<div id="root" data-bb-plugin="iris" data-bb-plugin-root></div>
<script type="module" src="stage.js"></script>
</body>
</html>`;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".mp4": "video/mp4", ".woff2": "font/woff2", ".ts": "text/plain" };
/** URL prefix to folder: the plugin's chunks, and the site's fonts and samples. */
const MOUNTS = [
  ["/c/", join(from, "dist", "lazy")],
  ["/fonts/", site("css/fonts")],
  ["/samples/", site("samples")],
];
const FILES = { "/bb.css": site("css/bb.css"), "/iris.css": site("css/iris.css"), "/cards.css": site("styles/cards.css"), "/stage.css": join(root, "scripts", "readme-stage.css"), "/samples/parse.ts": join(from, "core", "parse.ts") };
const server = http.createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (path === "/" || path === "/index.html") return res.writeHead(200, { "content-type": "text/html" }).end(html);
  if (path === "/stage.js") return res.writeHead(200, { "content-type": "text/javascript" }).end(stageJs);
  const mount = FILES[path] ? null : MOUNTS.find(([prefix]) => path.startsWith(prefix));
  const file = FILES[path] ?? (mount ? join(mount[1], path.slice(mount[0].length)) : null);
  try {
    if (!file || (mount && !file.startsWith(mount[1]))) throw new Error("not served");
    const size = statSync(file).size;
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "content-length": size });
    if (req.method === "HEAD") return res.end();
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${server.address().port}/`;

const require = createRequire(import.meta.url);
const pw = require(process.env.PW ?? "playwright");
const browser = await pw.chromium.launch();
const work = mkdtempSync(join(tmpdir(), "iris-readme-"));
const problems = [];
const made = [];

/** A page on the stage at one pixel density, with a count of the requests still in flight. */
async function stage(scale, width = 1100, height = 900) {
  // One locale and time zone, so a date field or a clock reads the same whoever takes the pictures.
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: "dark", reducedMotion: "no-preference", locale: "en-US", timezoneId: "America/New_York" });
  const page = await ctx.newPage();
  const flying = new Set();
  // A paused video keeps its request open; the video itself says when it has a picture (settle).
  page.on("request", (r) => !r.url().endsWith(".mp4") && flying.add(r));
  page.on("requestfinished", (r) => flying.delete(r));
  page.on("requestfailed", (r) => flying.delete(r));
  page.on("pageerror", (e) => problems.push(`page error: ${String(e).slice(0, 200)}`));
  page.on("response", (r) => {
    const line = `${r.status()} ${r.url().replace(base, "/")}`;
    if (r.status() >= 400 && !problems.includes(line)) problems.push(line);
  });
  // The player examples name the published videos (site/clips.ts); this checkout's are shot.
  await page.route("https://vburojevic.github.io/bb-plugin-iris/samples/**", (r) => r.fulfill({ path: site(new URL(r.request().url()).pathname.replace("/bb-plugin-iris/", "")), headers: { "access-control-allow-origin": "*" } }));
  await page.goto(base, { waitUntil: "load" });
  await page.waitForSelector("html[data-stage=ready]");
  /** Waits until the scene has stopped changing: nothing loading, no placeholder left, fonts in. */
  const settle = async (extra = 250) => {
    await page.evaluate(() => document.fonts.ready);
    let quiet = 0;
    let why = "";
    for (let t = 0; t < 80 && quiet < 3; t++) {
      const waiting = flying.size > 0 ? `loading ${[...flying].map((r) => r.url().slice(0, 90)).join(", ")}` : await page.evaluate(() => (document.querySelector("#shot .iris-shimmer, #shot [aria-busy=true]") ? "a placeholder is still up" : [...document.querySelectorAll("#shot img")].some((i) => !i.complete) ? "an image is still loading" : [...document.querySelectorAll("#shot video")].some((v) => v.readyState < 2) ? "a video has no picture yet" : ""));
      quiet = waiting ? 0 : quiet + 1;
      why = waiting || why;
      await page.waitForTimeout(100);
    }
    if (quiet < 3) problems.push(`never settled: ${why}`);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.waitForTimeout(extra);
  };
  const show = async (scene, extra) => {
    await page.evaluate((s) => window.__stage.show(s), scene);
    await settle(extra);
  };
  const theme = (name) => page.evaluate((n) => window.__stage.theme(n), name);
  const png = async (file, selector = "#shot > :first-child") => {
    await page.locator(selector).first().screenshot({ path: file, omitBackground: true });
    return file;
  };
  return { page, show, theme, settle, png, close: () => ctx.close() };
}

function webp(png, file, { q = 86 } = {}) {
  execFileSync("cwebp", ["-quiet", "-q", String(q), "-m", "4", "-sharp_yuv", png, "-o", file]);
  made.push(file);
}

const dataUrl = (png) => `data:image/png;base64,${readFileSync(png).toString("base64")}`;

// ---------------------------------------------------------------- the mark
if (only.has("mark")) {
  if (!markPath) throw new Error("ui/brand-mark.ts has no MARK_PATH");
  for (const [shade, ink] of [["dark", "#f7f8f8"], ["light", "#1b1c1f"]]) {
    const file = join(out, `mark-${shade}.svg`);
    writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${ink}" d="${markPath}"/></svg>\n`);
    made.push(file);
  }
}

// ---------------------------------------------------------------- hero and chapter grids
/** Wide pictures are 1660 px across: one device pixel per image pixel in GitHub's 830 px column on a 2x screen. Phone ones are 1075. */
const WIDE = { hero: 1.66, grid: 2 };
const PHONE = 2.5;
if (only.has("hero")) {
  for (const [layout, scale, name] of [["wide", WIDE.hero, "hero"], ["phone", PHONE, "hero-phone"]]) {
    const s = await stage(scale, 1100, 1400);
    for (const shade of shades) {
      await s.theme(SHADE[shade]);
      await s.show({ kind: "hero", layout }, 700);
      webp(await s.png(join(work, `${name}-${shade}.png`)), join(out, `${name}-${shade}.webp`), { q: 88 });
    }
    await s.close();
  }
}
if (only.has("grids")) {
  for (const [layout, scale, suffix] of [["wide", WIDE.grid, ""], ["phone", PHONE, "-phone"]]) {
    const s = await stage(scale, 1000, 1700);
    // --names picks grids by id here and tiles by component below; a name that is neither stops the run.
    const grids = await s.page.evaluate(() => window.__stage.grids);
    const ids = names ? names.filter((n) => grids.includes(n)) : grids;
    for (const shade of shades) {
      await s.theme(SHADE[shade]);
      for (const id of ids) {
        await s.show({ kind: "grid", id, layout }, 600);
        webp(await s.png(join(work, `${id}${suffix}-${shade}.png`)), join(out, `${id}${suffix}-${shade}.webp`), { q: 86 });
      }
    }
    await s.close();
  }
}

// ---------------------------------------------------------------- a reply becomes a card (animated)
if (only.has("how")) {
  for (const shade of shades) {
    const s = await stage(2, 800, 700);
    await s.theme(SHADE[shade]);
    const how = await s.page.evaluate(() => window.__stage.how);
    /** [png, how long it stays on screen in ms] */
    const frames = [];
    let ticks = 0;
    let n = 0;
    // 60 frames a second on a clock of its own: each picture steps every running transition by one frame, so the
    // motion is even however long a picture takes. A frame that looks like the last one only lengthens it.
    await s.page.evaluate(() => {
      document.documentElement.dataset.motion = "";
      const born = new WeakMap();
      window.__step = async (now) => {
        // What was just changed is drawn first, so the transitions it starts are found here.
        await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
        for (const a of document.getAnimations()) {
          if (!(a.timeline instanceof DocumentTimeline)) continue; // driven by scrolling, not by time
          if (!born.has(a)) {
            a.pause();
            born.set(a, now);
          }
          const end = Number(a.effect?.getComputedTiming().endTime ?? 0);
          if (now - born.get(a) >= end) a.finish();
          else a.currentTime = now - born.get(a);
        }
      };
    });
    const ms = (tick) => Math.round((tick * 1000) / 60);
    const frame = async (lasts = 1) => {
      await s.page.evaluate((now) => window.__step(now), (ticks * 1000) / 60);
      const file = await s.png(join(work, `how-${shade}-${String(n++).padStart(4, "0")}.png`), "#shot");
      const length = ms(ticks + lasts) - ms(ticks);
      ticks += lasts;
      if (frames.length && readFileSync(file).equals(readFileSync(frames.at(-1)[0]))) frames.at(-1)[1] += length;
      else frames.push([file, length]);
    };
    /** Lets what just changed finish moving, then holds the picture. */
    const rest = async (seconds) => {
      for (let k = 0; k < 24; k++) await frame();
      await frame(Math.round(seconds * 60) - 24);
    };
    const at = (shown, words) => s.page.evaluate((x) => window.__stage.show({ kind: "how", ...x }), { shown, words });
    // The question is there; the reply's words arrive, then the block, a few characters at a time.
    await s.show({ kind: "how", shown: how.first, words: 0 }, 300);
    await rest(0.7);
    for (let w = 1; w <= how.words; w++) {
      await at(how.first, w);
      await frame();
      await frame();
    }
    await rest(0.5);
    for (let c = how.first + 4; c < how.length; c += 4) {
      await at(c, how.words);
      await s.page.waitForTimeout(30);
      await frame();
    }
    await s.show({ kind: "how", shown: null, words: null }, 0);
    await rest(1);
    // The still, for a reader who asked for less motion: the card as it is first drawn, as the block above it reads.
    const still = frames.at(-1)[0];
    // A pointer drags the slider up, then picks the other plan. Real pointer events; the arrow is drawn on the stage.
    const shot = await s.page.locator("#shot").boundingBox();
    const point = (x, y, down) => s.page.evaluate((p) => window.__stage.pointer(p), { x: x - shot.x, y: y - shot.y, down });
    const glide = async (a, b, seconds, down = false) => {
      const steps = Math.round(seconds * 60);
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        const x = a.x + (b.x - a.x) * e;
        const y = a.y + (b.y - a.y) * e;
        await s.page.mouse.move(x, y);
        await point(x, y, down);
        await frame();
      }
    };
    const slider = s.page.locator("#shot [role=slider], #shot input[type=range]").first();
    const track = await slider.evaluate((el) => {
      const input = el.closest("[data-slot], div")?.parentElement?.querySelector("input[type=range]") ?? el;
      const r = (el.getAttribute("role") === "slider" ? el : input).getBoundingClientRect();
      const lane = (el.parentElement ?? el).getBoundingClientRect();
      return { thumb: { x: r.x + r.width / 2, y: r.y + r.height / 2 }, lane: { x: lane.x, w: lane.width }, native: el.tagName === "INPUT" };
    });
    const startAt = track.native ? { x: track.lane.x + (track.lane.w * 9) / 49, y: track.thumb.y } : track.thumb;
    const endAt = { x: startAt.x + (track.lane.w * 14) / 49, y: startAt.y };
    const enter = { x: startAt.x + 150, y: startAt.y + 120 };
    await s.page.mouse.move(enter.x, enter.y);
    await point(enter.x, enter.y);
    await frame();
    await glide(enter, startAt, 0.6);
    await s.page.mouse.down();
    await point(startAt.x, startAt.y, true);
    for (let k = 0; k < 9; k++) await frame();
    await glide(startAt, endAt, 1.2, true);
    await s.page.mouse.up();
    await point(endAt.x, endAt.y);
    await rest(1);
    const basic = await s.page.locator("#shot").getByText("Basic", { exact: true }).first().boundingBox();
    const basicAt = { x: basic.x + basic.width / 2, y: basic.y + basic.height / 2 };
    await glide(endAt, basicAt, 0.6);
    await s.page.mouse.down();
    await point(basicAt.x, basicAt.y, true);
    for (let k = 0; k < 7; k++) await frame();
    await s.page.mouse.up();
    await point(basicAt.x, basicAt.y);
    await rest(0.8);
    const leave = { x: basicAt.x + 70, y: basicAt.y + 150 };
    await glide(basicAt, leave, 0.4);
    await s.page.evaluate(() => window.__stage.pointer(null));
    await rest(2.7);
    await s.close();
    // The loop opens on its last picture, the finished card, so a viewer that shows only the first frame shows a card.
    const reel = [[frames.at(-1)[0], 500], ...frames];
    const file = join(out, `how-${shade}.webp`);
    // Every frame is exact: no soft halo around the text, and a frame stores only the pixels that changed.
    // -q is effort here, not quality; more of it took minutes and saved nothing.
    execFileSync("img2webp", ["-loop", "0", "-lossless", "-q", "50", "-m", "4", ...reel.flatMap(([png, lasts]) => ["-d", String(lasts), png]), "-o", file]);
    made.push(file);
    webp(still, join(out, `how-still-${shade}.webp`), { q: 88 });
    // --frames <folder> keeps the frames as PNG, to look at one by one.
    if (arg("frames")) {
      mkdirSync(arg("frames"), { recursive: true });
      frames.forEach(([png], k) => copyFileSync(png, join(arg("frames"), `how-${shade}-${String(k).padStart(4, "0")}.png`)));
    }
    console.log(`how-${shade}: ${reel.length} frames, ${(reel.reduce((t, f) => t + f[1], 0) / 1000).toFixed(1)} s, ${(statSync(file).size / 1e6).toFixed(2)} MB`);
  }
}

// ---------------------------------------------------------------- one card in the themes bb ships
if (only.has("themes")) {
  const s = await stage(2, 1000, 1400);
  const strip = await s.page.evaluate(() => window.__stage.themeStrip);
  const images = [];
  for (const label of strip) {
    await s.theme(label);
    await s.show({ kind: "card" }, 500);
    const file = await s.png(join(work, `theme-${label.replace(/\s+/g, "-")}.png`));
    const [ground, ink] = await s.page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "background: var(--background); color: var(--foreground)";
      document.body.append(probe);
      const c = getComputedStyle(probe);
      const pair = [c.backgroundColor, c.color];
      probe.remove();
      return pair;
    });
    images.push({ src: dataUrl(file), label, ground, ink });
  }
  await s.theme(SHADE.dark);
  for (const [layout, suffix] of [["wide", ""], ["phone", "-phone"]]) {
    await s.show({ kind: "strip", images, layout }, 400);
    webp(await s.png(join(work, `themes${suffix}.png`)), join(out, `themes${suffix}.webp`), { q: 88 });
  }
  await s.close();
}

// ---------------------------------------------------------------- one tile per component
/**
 * A card taller than the tile's stage starts at its top and fades out at the bottom; one that
 * scrolls sideways (a wide diagram, a long line of code) fades out at the right. Returns the card's text.
 */
const fitTile = (page) =>
  page.evaluate(() => {
    const stage = document.querySelector(".rs-tile-stage");
    const inner = document.querySelector(".rs-tile-in");
    stage.toggleAttribute("data-tall", inner.scrollHeight > stage.clientHeight);
    const scrolls = (el) => el.clientWidth > 120 && el.scrollWidth > el.clientWidth + 12 && /auto|scroll/.test(getComputedStyle(el).overflowX);
    stage.toggleAttribute("data-wide", [...inner.querySelectorAll("*")].some(scrolls));
    return inner.innerText;
  });
if (only.has("tiles")) {
  for (const shade of shades) {
    const s = await stage(2, 700, 600);
    await s.theme(SHADE[shade]);
    const all = (await s.page.evaluate(() => window.__stage.catalog)).map((c) => c.name);
    const size = Math.ceil(all.length / partOf);
    const list = names ? names.filter((n) => all.includes(n)) : all.slice((partAt - 1) * size, partAt * size);
    const gridIds = await s.page.evaluate(() => window.__stage.grids);
    const unknown = (names ?? []).filter((n) => !all.includes(n) && !gridIds.includes(n));
    if (unknown.length) throw new Error(`--names: no component or grid named ${unknown.join(", ")}`);
    const dir = join(atlas, shade);
    mkdirSync(dir, { recursive: true });
    for (const name of list) {
      await s.show({ kind: "tile", name }, 350);
      const seen = await fitTile(s.page);
      // What the renderer says when it could not draw a card or read its data.
      if (/Couldn't (?:read|draw|show)|couldn't draw|can't be read|only inside (?:a thread|bb)|inside a bb thread|no component/.test(seen)) problems.push(`${shade} ${name}: ${seen.replace(/\s+/g, " ").slice(0, 140)}`);
      webp(await s.png(join(work, `tile-${shade}-${name}.png`)), join(dir, `${name}.webp`), { q: 84 });
    }
    await s.close();
    console.log(`tiles ${shade}: ${list.length}`);
  }
  if (!names && partOf === 1) writeFileSync(join(atlas, "problems.txt"), problems.join("\n") + "\n");
}

// ---------------------------------------------------------------- the contact sheet above the atlas
if (only.has("sheet")) {
  const shots = {};
  const one = await stage(2, 700, 600);
  const overview = await one.page.evaluate(() => window.__stage.overview);
  for (const shade of shades) {
    await one.theme(SHADE[shade]);
    shots[shade] = [];
    for (const name of overview) {
      await one.show({ kind: "tile", name, plain: true }, 350);
      await fitTile(one.page);
      shots[shade].push({ src: dataUrl(await one.png(join(work, `sheet-${shade}-${name}.png`))), label: name });
    }
  }
  await one.close();
  for (const [layout, scale, suffix] of [["wide", 2, ""], ["phone", PHONE, "-phone"]]) {
    const s = await stage(scale, 1000, 1400);
    for (const shade of shades) {
      await s.theme(SHADE[shade]);
      await s.show({ kind: "sheet", layout, images: layout === "phone" ? shots[shade].slice(0, 8) : shots[shade] }, 400);
      webp(await s.png(join(work, `atlas${suffix}-${shade}.png`)), join(out, `atlas${suffix}-${shade}.webp`), { q: 84 });
    }
    await s.close();
  }
}

await browser.close();
server.close();
rmSync(work, { recursive: true, force: true });
const kb = (file) => `${(statSync(file).size / 1024).toFixed(1)} KB`;
if (made.length <= 40) for (const file of made) console.log(`${file.slice(root.length + 1)}  ${kb(file)}`);
else console.log(`${made.length} files, ${(made.reduce((t, f) => t + statSync(f).size, 0) / 1024 / 1024).toFixed(2)} MB`);
if (problems.length) console.log(`${problems.length} problems:\n${problems.map((p) => `- ${p}`).join("\n")}`);
