#!/usr/bin/env node
// Builds the public site into site-dist/: the front page, the components browser and the
// playground, running Iris's real renderer with bb's SDK swapped for site/sdk-shim.tsx, the
// plugin's own chunks copied beside it, and bb's captured CSS (scripts/capture-site-css.mjs).
// The site's own stylesheet is compiled by Tailwind, and the front page is rendered to HTML here
// so its headline paints before any script runs.
//   node scripts/build-site.mjs
import { build, transform } from "esbuild";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "site-dist");
const SITE_URL = "https://vburojevic.github.io/bb-plugin-iris/";
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

/** Short content hash, so a new release never pairs a cached stylesheet with a new script. */
const hash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 10);
const version = JSON.parse(await readFile(join(root, "package.json"), "utf8")).version;

// The component count comes from the catalog itself, so the description never goes stale.
const catalog = await build({
  absWorkingDir: root,
  stdin: { contents: `export { CATALOG, GROUPS } from "./core/catalog/index.ts"; export { KIT } from "./core/react-kit.ts"; export { BB_SOURCES } from "./core/bb-data.ts";`, resolveDir: root, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "neutral",
  logLevel: "warning",
});
const { CATALOG, GROUPS, KIT, BB_SOURCES } = await import(`data:text/javascript;base64,${Buffer.from(catalog.outputFiles[0].text).toString("base64")}`);
// Families in the catalog's own order, for the front page and the command palette.
const families = GROUPS.map((g) => [g, CATALOG.filter((c) => c.group === g).map((c) => c.name)]).filter(([, names]) => names.length);
// Every page the components browser has: [id, name, family, other names it answers to].
const index = [...families.flatMap(([g, names]) => names.map((n) => [n, n, g, CATALOG.find((c) => c.name === n).aliases ?? []])), ...KIT.map((k) => [`react-${k.name}`, k.name, "React kit", []])];

// zod: the views' RPC schemas, which the site's SDK stand-in never validates (site/zod-shim.ts).
const alias = { "@get-bb/plugin-sdk/app": "./site/sdk-shim.tsx", sonner: "./site/sonner-shim.ts", zod: "./site/zod-shim.ts" };
// Which of the plugin's chunks draws each component that has one, so a page can ask for it before it shows.
const chunks = Object.fromEntries([...(await readFile(join(root, "ui", "views", "lazy.tsx"), "utf8")).matchAll(/lazyView\("([\w-]+)", "(\w+)"/g)].map(([, chunk, name]) => [name, chunk]));
if (Object.keys(chunks).length < 40) throw new Error("ui/views/lazy.tsx no longer reads as a list of lazyView(chunk, name)");
const define = { __IRIS_CHUNKS__: JSON.stringify(chunks), __BB_PLUGIN_ID__: '"iris"', __IRIS_VERSION__: JSON.stringify(version), __IRIS_FAMILIES__: JSON.stringify(families), __IRIS_INDEX__: JSON.stringify(index), __IRIS_BB_SOURCES__: JSON.stringify(BB_SOURCES.map((x) => `bb:${x.name}`)), "process.env.NODE_ENV": '"production"' };
const shared = { absWorkingDir: root, bundle: true, format: "esm", jsx: "automatic", loader: { ".css": "text", ".json": "json" }, alias, define, legalComments: "none", logLevel: "warning" };

// app: the site. stage: the small page the front page frames to show one card set in any theme.
const app = await build({
  ...shared,
  entryPoints: { app: "site/main.tsx", stage: "site/stage.tsx" },
  outdir: out,
  splitting: true,
  platform: "browser",
  target: ["es2022", "chrome110", "safari16"],
  minify: true,
  entryNames: "[name]-[hash]",
  chunkNames: "js/[name]-[hash]",
  metafile: true,
});
const entry = (source) => {
  const file = Object.entries(app.metafile.outputs).find(([, o]) => o.entryPoint === source)?.[0].split("/").pop();
  if (!file) throw new Error(`esbuild wrote no entry for ${source}`);
  return file;
};
const appJs = entry("site/main.tsx");
const stageJs = entry("site/stage.tsx");

// The plugin's own chunks load at runtime; the .gz and .br copies are for bb's server, not GitHub Pages.
await cp(join(root, "dist", "lazy"), join(out, "c"), { recursive: true, filter: (src) => !/\.(gz|br)$/.test(src) });
// Without a thread, a player falls back to the plugin's small test clip; the site plays its own instead.
const { samples } = JSON.parse(await readFile(join(root, "dist", "lazy", "manifest.json"), "utf8"));
await cp(join(root, "site", "samples", "clips", "onboarding.mp4"), join(out, "c", samples.clip));
const css = (name) => readFile(join(root, "site", "css", name), "utf8");
/** Minified and content-hashed; returns the file name index.html links. */
async function stylesheet(name, text) {
  const { code } = await transform(text, { loader: "css", minify: true, logLevel: "warning" });
  const file = `${name}-${hash(code)}.css`;
  await writeFile(join(out, file), code);
  return file;
}
const bbCss = await stylesheet("bb", await css("bb.css"));
await cp(join(root, "site", "css", "fonts"), join(out, "fonts"), { recursive: true });
const irisCss = await stylesheet("iris", await css("iris.css"));

// The site's own styles: Tailwind 4 with the "s:" prefix, scanning site/ for the classes it uses.
// Scratch files sit inside node_modules, where the build-time render can resolve react.
const work = join(root, "node_modules", ".cache", "iris-site");
await rm(work, { recursive: true, force: true });
await mkdir(work, { recursive: true });
const tailwindOut = join(work, "site.css");
execFileSync(process.execPath, [join(root, "node_modules/@tailwindcss/cli/dist/index.mjs"), "-i", join(root, "site/styles/site.css"), "-o", tailwindOut], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
const siteCss = await stylesheet("site", await readFile(tailwindOut, "utf8"));

await cp(join(root, "assets", "icon.svg"), join(out, "icon.svg"));
await cp(join(root, "site", "favicon.svg"), join(out, "favicon.svg"));
await cp(join(root, "site", "samples"), join(out, "samples"), { recursive: true });
await cp(join(root, "core", "parse.ts"), join(out, "samples", "parse.ts"));
await cp(join(root, "docs", "social-preview.png"), join(out, "social-preview.png"));

// Before first paint: the theme's CSS and light or dark, so a visit never flashes bb's neutral
// palette before the site's own. The front page is always Iris Dark; the tools take the saved
// theme, or the site's own dark one on a first visit. Same names and default as site/themes.ts.
const themeCss = {
  "Iris Dark": [await css("theme-iris-dark.css"), true],
  "Iris Light": [await css("theme-iris-light.css"), false],
  "bb Dark": ["", true],
  "bb Light": ["", false],
  "Ayu Dark": [await css("theme-ayu-dark.css"), true],
  "Ayu Mirage": [await css("theme-ayu-mirage.css"), true],
  "Ayu Light": [await css("theme-ayu-light.css"), false],
};
const prePaint = (pick) => `(function () {
  var themes = ${JSON.stringify(themeCss).replace(/</g, "\\u003c")};
  var root = document.documentElement, name = null;
  ${pick}
  if (!name || !Object.prototype.hasOwnProperty.call(themes, name)) name = "Iris Dark";
  document.getElementById("bb-app-theme").textContent = themes[name][0];
  root.classList.toggle("dark", themes[name][1]);
  root.style.colorScheme = themes[name][1] ? "dark" : "light";
  root.dataset.siteTheme = name.toLowerCase().replace(/\\s+/g, "-");
})();`;
// The front page's markup is already in the document; any other route clears it before it paints.
const appPrePaint = prePaint(`var home = /^#?\\/?$/.test(location.hash);
  root.dataset.route = home ? "home" : "other";
  if (home) name = "Iris Dark";
  else try { name = localStorage.getItem("iris-site-theme"); } catch (e) {}`);
const stagePrePaint = prePaint(`name = new URLSearchParams(location.search).get("theme");`);

// The front page as HTML, from the same components the browser hydrates. Cards are left as empty
// stages of their final size: the renderer needs a browser.
const prerenderFile = join(work, "prerender.mjs");
await build({ ...shared, entryPoints: ["site/prerender.tsx"], outfile: prerenderFile, platform: "node", target: "node20", minify: false, packages: "external" });
const { renderHome } = await import(pathToFileURL(prerenderFile).href);
const homeHtml = renderHome();
await rm(work, { recursive: true, force: true });

// bb scopes a plugin's utilities to an attribute whose name has changed between bb versions, so the
// page carries whichever one the captured stylesheet uses. On body, so menus and dialogs match too.
const scopes = [...new Set([...(await css("iris.css")).matchAll(/:where\(\[(data-bb-plugin[\w-]*(?:="iris")?)\]\)/g)].map((m) => ` ${m[1]}`))].join("");
if (!scopes) throw new Error("site/css/iris.css has no plugin scope: every card would draw unstyled. Did bb change how it scopes plugin CSS?");
const title = "Iris: live, interactive UI for bb chat";
const description = `${CATALOG.length} components agents draw as live cards in bb: charts, tables, plans, diffs, test runs, pickers and small apps, in your theme. Try every one here.`;
const image = `${SITE_URL}social-preview.png`;
const head = ({ canonical, script }) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${title}</title>
<meta name="description" content="${description}">
${canonical ? `<link rel="canonical" href="${SITE_URL}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE_URL}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">` : `<meta name="robots" content="noindex">`}
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/inter-site-latin-opsz-wght.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${bbCss}">
<style id="bb-app-theme"></style>
<script>${script}</script>
<link rel="stylesheet" href="${irisCss}">
<link rel="stylesheet" href="${siteCss}">
<script>window.__IRIS_CHUNK_BASE__ = new URL("./c/", location.href).href; window.__IRIS_DEMO_THREAD__ = "thr_playground";</script>`;
await writeFile(
  join(out, "index.html"),
  `<!doctype html>
<html lang="en" class="dark">
<head>
${head({ canonical: true, script: appPrePaint })}
<link rel="modulepreload" href="${appJs}">
</head>
<body${scopes}>
<div id="root" data-bb-plugin="iris" data-bb-plugin-root>${homeHtml}</div>
<script>if (document.documentElement.dataset.route !== "home") document.getElementById("root").textContent = "";</script>
<script type="module" src="${appJs}"></script>
</body>
</html>
`,
);
await writeFile(
  join(out, "stage.html"),
  `<!doctype html>
<html lang="en" class="dark">
<head>
${head({ canonical: false, script: stagePrePaint })}
</head>
<body${scopes}>
<div id="root" data-bb-plugin="iris" data-bb-plugin-root></div>
<script type="module" src="${stageJs}"></script>
</body>
</html>
`,
);
await writeFile(join(out, ".nojekyll"), "");
console.log(`built site-dist/: ${appJs}, ${stageJs}, ${bbCss}, ${irisCss}, ${siteCss}, ${CATALOG.length} components`);
