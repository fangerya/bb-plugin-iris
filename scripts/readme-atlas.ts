// Writes the README's component atlas from the catalog, between the atlas:start and atlas:end
// markers: the contact sheet, the count, and one collapsed family after another. Every component
// is a picture of the real card (docs/atlas/{dark,light}/<Name>.webp, made by
// scripts/capture-readme.mjs) that links to its live page on the website.
//   npx tsx scripts/readme-atlas.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CATALOG, GROUPS } from "../core/catalog";
import { OVERVIEW } from "./readme-scenes";
import { firstSentence } from "./readme-text";

export { firstSentence };

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://vburojevic.github.io/bb-plugin-iris/";
/** A tile's width on the page. Two fit GitHub's 830 px column side by side; one fills a phone. */
const TILE = 412;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(""));

function tile(name: string): string {
  const c = CATALOG.find((x) => x.name === name);
  if (!c) throw new Error(`no component ${name}`);
  const alt = escape(`${name}: ${firstSentence(c.summary)}`);
  return `<a href="${SITE}#/${name}"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/atlas/dark/${name}.webp"><img src="docs/atlas/light/${name}.webp" width="${TILE}" alt="${alt}"></picture></a>`;
}

/** The contact sheet: wide on a desktop, its phone cut on a narrow screen, light or dark with the page. */
function sheet(): string {
  const alt = escape(`Twelve of the components, each drawn small over its name: ${list(OVERVIEW)}.`);
  return [
    "<p>",
    `<a href="${SITE}#/components">`,
    "<picture>",
    '<source media="(min-width: 601px) and (prefers-color-scheme: dark)" srcset="docs/readme/atlas-dark.webp">',
    '<source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/atlas-phone-dark.webp">',
    '<source media="(max-width: 600px)" srcset="docs/readme/atlas-phone-light.webp">',
    `<img src="docs/readme/atlas-light.webp" width="100%" alt="${alt}">`,
    "</picture>",
    "</a>",
    "</p>",
  ].join("\n");
}

// A family's tiles sit on one line with nothing between them. A space would cost the row a few
// pixels it doesn't have, and GitHub turns a line break inside a paragraph into a hard break in
// some views, which would stack the tiles one per row. Each picture carries its own margin.
function writeAtlas() {
  const missing = CATALOG.flatMap((c) => ["dark", "light"].filter((t) => !existsSync(join(root, "docs", "atlas", t, `${c.name}.webp`))).map((t) => `docs/atlas/${t}/${c.name}.webp`));
  if (missing.length) throw new Error(`no tile for ${missing.join(", ")}: run node scripts/capture-readme.mjs --only tiles`);
  const families = GROUPS.map((g) => ({ name: g as string, names: CATALOG.filter((c) => c.group === g).map((c) => c.name) })).filter((f) => f.names.length);
  const parts: string[] = [];
  parts.push(sheet());
  parts.push(
    `**${CATALOG.length} components.** They come in ${families.length} families. Open a family to see each card as it renders in bb. A picture opens the component's [live page](${SITE}#/components), with its code and every prop.`,
  );
  for (const f of families) {
    parts.push(`<details>\n<summary><b>${f.name}</b> · ${f.names.length} ${f.names.length === 1 ? "component" : "components"}: ${f.names.join(", ")}</summary>\n<br>\n\n${f.names.map(tile).join("")}\n\n</details>`);
  }

  const readmePath = join(root, "README.md");
  const readme = readFileSync(readmePath, "utf8");
  const start = "<!-- atlas:start -->";
  const end = "<!-- atlas:end -->";
  if (!readme.includes(start) || !readme.includes(end)) throw new Error("README.md has no atlas markers");
  writeFileSync(readmePath, `${readme.slice(0, readme.indexOf(start) + start.length)}\n\n${parts.join("\n\n")}\n\n${readme.slice(readme.indexOf(end))}`);
  console.log(`atlas: ${CATALOG.length} components in ${families.length} families`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) writeAtlas();
