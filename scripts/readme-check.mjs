#!/usr/bin/env node
// Checks README.md and docs/*.md without a network: every relative link and image points at a file
// that exists, every #anchor at a heading GitHub makes for it, every link to a component's page
// names a component that has a tile, no picture in docs/readme is left unused, and the copy keeps
// the house rules (no em dashes, no exclamation marks).
//   node scripts/readme-check.mjs            exits 1 and lists what is wrong
//   node scripts/readme-check.mjs --online   also asks each external link for its status
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://vburojevic.github.io/bb-plugin-iris/";
const pages = ["README.md", ...readdirSync(join(root, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`)];
const problems = [];
const external = new Set();
const used = new Set();
// The drift check keeps docs/atlas in step with the catalog, so the tiles name every component.
const components = new Set(readdirSync(join(root, "docs", "atlas", "light")).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)));

/** A heading's id on github.com: lower case, punctuation dropped, spaces to hyphens, repeats numbered. */
function anchors(markdown) {
  const seen = new Map();
  const ids = new Set();
  const add = (title) => {
    const text = title.replace(/<[^>]+>/g, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*_]/g, (c) => (c === "_" ? "_" : "")).replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
    const slug = text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    ids.add(n ? `${slug}-${n}` : slug);
  };
  for (const m of prose(markdown).matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) add(m[1]);
  for (const m of markdown.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/g)) add(m[1]);
  return ids;
}
/** The page without its fenced code, where a # or a link is not markdown. */
const prose = (markdown) => markdown.replace(/^(```+|~~~+)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, "");
/** And without its inline code, where a link is an example of one. */
const plain = (text) => text.replace(/(`+)[^\n]*?\1/g, "");

const cache = new Map();
const read = (rel) => cache.get(rel) ?? cache.set(rel, readFileSync(join(root, rel), "utf8")).get(rel);

for (const page of pages) {
  const text = plain(prose(read(page)));
  const targets = [
    ...[...text.matchAll(/!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1]),
    ...[...text.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)].map((m) => m[1]),
  ];
  for (const target of targets) {
    if (/^(https?:)?\/\//.test(target)) {
      external.add(target);
      if (target.startsWith(SITE)) {
        const route = target.slice(SITE.length).replace(/^#\/?/, "");
        const name = route.split(/[/?]/)[0];
        if (route && !/^(components|play)$/.test(name) && !components.has(name)) problems.push(`${page}: ${target} names no component`);
      }
      continue;
    }
    if (target.startsWith("mailto:")) continue;
    const [file, hash] = target.split("#");
    const rel = file ? relative(root, resolve(root, dirname(page), decodeURIComponent(file))) : page;
    if (rel.startsWith("..") || !existsSync(join(root, rel))) {
      problems.push(`${page}: ${target} points at no file`);
      continue;
    }
    used.add(rel);
    if (hash !== undefined && rel.endsWith(".md") && !anchors(read(rel)).has(hash)) problems.push(`${page}: ${target} names no heading in ${rel}`);
  }

  // House rules for copy, outside code.
  const words = text.replace(/<!--[\s\S]*?-->/g, "").replace(/\]\([^)]*\)/g, "]").replace(/\b(?:href|src|srcset|alt)="[^"]*"/g, (m) => (m.startsWith("alt") ? m : ""));
  for (const line of words.split("\n")) {
    if (line.includes("\u2014")) problems.push(`${page}: an em dash in "${line.trim().slice(0, 80)}"`);
    if (/!(?!\[)/.test(line.replace(/\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/g, ""))) problems.push(`${page}: an exclamation mark in "${line.trim().slice(0, 80)}"`);
  }
}

// Pictures nobody shows.
for (const f of readdirSync(join(root, "docs", "readme"))) if (!used.has(`docs/readme/${f}`)) problems.push(`docs/readme/${f} is not used by README.md or docs/`);

if (process.argv.includes("--online")) {
  // One request per page: the site's component links differ only in their hash.
  const asked = new Set();
  for (const url of [...external].sort()) {
    const page = url.split("#")[0];
    if (asked.has(page)) continue;
    asked.add(page);
    try {
      const res = await fetch(page, { method: "GET", redirect: "follow", headers: { "user-agent": "readme-check" }, signal: AbortSignal.timeout(15000) });
      if (res.status >= 400) problems.push(`${url} answered ${res.status}`);
    } catch (e) {
      problems.push(`${url} did not answer: ${String(e.cause?.code ?? e.message).slice(0, 60)}`);
    }
  }
}

console.log(`${pages.length} pages, ${used.size} local files linked, ${external.size} external links${process.argv.includes("--online") ? " asked" : " (not asked; pass --online)"}`);
if (problems.length) {
  console.error(`${problems.length} problems:\n${[...new Set(problems)].map((p) => `- ${p}`).join("\n")}`);
  process.exit(1);
}
console.log("every link, anchor and picture resolves");
