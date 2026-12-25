import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { encode, MAX_LINK_SOURCE } from "../shared/playground";
import { INSTALL } from "../site/share";
import { firstSentence } from "../scripts/readme-atlas";
import { CATALOG } from "../core/catalog";
import { KIT } from "../core/react-kit";
import { check } from "../core/check";
import { ENTRIES, FAMILIES, FAMILY_LINES, OPENING, findEntry, firstSentence as opening, matches } from "../site/docs/entries";
import { GALLERY, PHONE_TABLE, PORTABLE, STRIP_REPLY, THEMED_CHART, themed } from "../site/landing/fragments";
import { followSurface, parseRoute, placeOf, routeTitle, shareLink, SITE_TITLE, stepIndex, surfaceId } from "../site/route";
import { drawnThrough, lineAt, NO_PREVIEW, previewStep, type Preview, type PreviewEvent } from "../site/preview";
import { CLIPS, withClips } from "../site/clips";
import { arrive, parseSaved, recall, remember, withKey } from "../site/scroll-memory";
import { defaultTheme, isTheme, LANDING_THEME } from "../site/themes";

// scripts/build-site.mjs defines the version at build time; the site's SDK stand-in reads it.
vi.hoisted(() => Object.assign(globalThis, { __IRIS_VERSION__: "0.0.0-test" }));

describe("site routes", () => {
  it("reads the front page, the gallery and a component", () => {
    expect(parseRoute("")).toEqual({ page: "home" });
    expect(parseRoute("#/")).toEqual({ page: "home" });
    expect(parseRoute("#/components")).toEqual({ page: "components", name: "" });
    expect(parseRoute("#/components/")).toEqual({ page: "components", name: "" });
    expect(parseRoute("#/components/Chart")).toEqual({ page: "components", name: "Chart" });
    expect(parseRoute("#/Chart")).toEqual({ page: "components", name: "Chart" });
    expect(parseRoute("#/react-Button/props")).toEqual({ page: "components", name: "react-Button" });
    expect(parseRoute("#/%E0%A4%A")).toEqual({ page: "components", name: "%E0%A4%A" });
  });

  it("opens a shared card, and flags a link it can't read", () => {
    expect(parseRoute("#/play")).toEqual({ page: "play", shared: null, badLink: false });
    expect(parseRoute(`#/play?c=${encode("<Badge>ok</Badge>")}`)).toEqual({ page: "play", shared: "<Badge>ok</Badge>", badLink: false });
    expect(parseRoute("#/PLAY?c=%%%")).toEqual({ page: "play", shared: null, badLink: true });
  });

  it("draws a new page only for another page or component", () => {
    expect(placeOf("")).toBe(placeOf("#/"));
    expect(placeOf("#/components")).toBe("components");
    // A family is an anchor on the index, and a shared link opens in the playground already there.
    expect(placeOf("#/components/family-charts")).toBe("components");
    expect(placeOf(`#/play?c=${encode("<Badge>ok</Badge>")}`)).toBe(placeOf("#/play"));
    expect(placeOf("#/components/Chart")).toBe("components/Chart");
    expect(placeOf("#/components/Chart")).not.toBe(placeOf("#/components/Rank"));
  });

  it("names every page in the tab title", () => {
    expect(routeTitle({ page: "home" })).toBe(SITE_TITLE);
    expect(routeTitle({ page: "play", shared: null, badLink: false })).toBe("Playground | Iris");
    expect(routeTitle({ page: "components", name: "" })).toBe("Components | Iris");
    expect(routeTitle({ page: "components", name: "Chart" })).toBe("Chart | Iris components");
    expect(routeTitle({ page: "components", name: "react-Button" })).toBe("Button | Iris components");
    expect(routeTitle({ page: "components", name: "x".repeat(500) }).length).toBeLessThan(80);
    // The index, opened at one family.
    expect(parseRoute("#/components/family-Charts")).toEqual({ page: "components", name: "family-Charts" });
    expect(routeTitle({ page: "components", name: "family-Charts" })).toBe("Charts | Iris components");
  });
});

describe("site components browser", () => {
  it("has one page per component and per React kit part, each in a family", () => {
    expect(ENTRIES).toHaveLength(CATALOG.length + KIT.length);
    expect(new Set(ENTRIES.map((e) => e.id.toLowerCase())).size).toBe(ENTRIES.length);
    expect(FAMILIES.reduce((n, f) => n + f.entries.length, 0)).toBe(ENTRIES.length);
    // No component is named like a family link, so #/components/family-<Name> never hides a page.
    expect(ENTRIES.some((e) => /^family-/i.test(e.id))).toBe(false);
  });

  it("finds a page by its name in any case, by another name it answers to, and the React kit by its prefix", () => {
    expect(findEntry("chart")?.id).toBe("Chart");
    expect(findEntry("KPI")?.id).toBe("Metric");
    expect(findEntry("react-card")?.kind).toBe("react");
    expect(findEntry("Card")?.kind).toBe("iris");
    expect(findEntry("Chrt")).toBeNull();
  });

  it("searches names, families, other names and summaries", () => {
    const metric = findEntry("Metric");
    if (!metric) throw new Error("the catalog has no Metric");
    expect(matches(metric, "  metr ")).toBe(true);
    expect(matches(metric, "kpi")).toBe(true);
    expect(matches(metric, "content")).toBe(true);
    expect(matches(metric, "sparkline")).toBe(true);
    expect(matches(metric, "flamegraph")).toBe(false);
    expect(matches(metric, "")).toBe(true);
  });

  it("opens a list row with a summary's first clause, never cut inside parentheses", () => {
    expect(opening("One key number with a label, an optional change and a sparkline.")).toBe("One key number with a label, an optional change and a sparkline");
    expect(opening("Options scored against criteria; the ranking updates live.")).toBe("Options scored against criteria");
    expect(opening("A video (, and . keys step frames): speed 0.25-2x. Space plays.")).toBe("A video (, and . keys step frames)");
    expect(opening("No stop at all")).toBe("No stop at all");
  });
});

describe("site index opening", () => {
  it("opens on eight components that exist, each once and each with an example to draw", () => {
    expect(Object.keys(FAMILY_LINES).sort()).toEqual(FAMILIES.map((f) => f.name).sort());
    expect(OPENING).toHaveLength(8);
    expect(new Set(OPENING.map((e) => e.id)).size).toBe(8);
    for (const e of OPENING) {
      expect(e.kind, e.id).toBe("iris");
      expect(e.example.trim(), e.id).not.toBe("");
    }
  });
});

describe("site landing cards", () => {
  it("pass the checker without a finding", () => {
    for (const source of [GALLERY, PHONE_TABLE, PORTABLE, ...themed(THEMED_CHART), ...themed(140), ...themed(420)]) {
      const report = check(source);
      expect(report.issues, source.slice(0, 60)).toEqual([]);
    }
  });

  it("show only pictures the site has", () => {
    const shots = [...`${GALLERY}\n${STRIP_REPLY}`.matchAll(/shots\/[\w-]+\.webp/g)].map((m) => m[0]);
    expect(shots.length).toBeGreaterThanOrEqual(8);
    for (const shot of shots) expect(() => readFileSync(new URL(`../site/samples/strip/${shot}`, import.meta.url)), shot).not.toThrow();
  });

  it("stack the phone table: more columns than a phone-wide card can hold", () => {
    const row = /\{ route:[^}]*\}/.exec(PHONE_TABLE)?.[0] ?? "";
    expect(row.match(/\b\w+: "/g)?.length ?? 0).toBeGreaterThanOrEqual(5);
  });
});

describe("site markup preview", () => {
  const run = (events: PreviewEvent[], from: Preview = NO_PREVIEW) => events.reduce(previewStep, from);
  const mouse = (line: number | null): PreviewEvent => ({ type: "point", line, pointer: "mouse" });

  it("draws the whole card until a mouse rests on a line", () => {
    expect(drawnThrough(NO_PREVIEW, 13)).toEqual({ at: 12, partial: false });
    expect(drawnThrough(run([{ type: "enter" }, mouse(1)]), 13)).toEqual({ at: 1, partial: true });
    // Off the text, and out of the editor, the card is whole again.
    expect(drawnThrough(run([{ type: "enter" }, mouse(1), mouse(null)]), 13).partial).toBe(false);
    expect(drawnThrough(run([{ type: "enter" }, mouse(1), { type: "leave" }]), 13).partial).toBe(false);
  });

  it("never previews for a finger or a pen", () => {
    for (const pointer of ["touch", "pen", ""]) {
      const p = run([{ type: "enter" }, { type: "point", line: 1, pointer }]);
      expect(p.hover).toBeNull();
      expect(drawnThrough(p, 13)).toEqual({ at: 12, partial: false });
    }
  });

  it("shows the whole card from the first click or keystroke, with the pointer still on a line", () => {
    // The review's case: the pointer rests on line 2, the person clicks in and types.
    const typing = run([{ type: "enter" }, mouse(1), { type: "edit" }]);
    expect(typing).toEqual({ hover: null, stop: null, armed: false });
    expect(drawnThrough(typing, 13)).toEqual({ at: 12, partial: false });
    // The mouse twitching while they type previews nothing.
    expect(drawnThrough(run([mouse(1), mouse(2), { type: "edit" }, mouse(3)], typing), 14).partial).toBe(false);
    // Leaving and coming back is a new hover.
    expect(drawnThrough(run([{ type: "leave" }, { type: "enter" }, mouse(3)], typing), 13)).toEqual({ at: 3, partial: true });
  });

  it("lets the slider stop on a line, and an edit clear it", () => {
    const stopped = run([{ type: "scrub", line: 6, last: 12 }]);
    expect(drawnThrough(stopped, 13)).toEqual({ at: 6, partial: true });
    expect(run([{ type: "scrub", line: 12, last: 12 }], stopped).stop).toBeNull();
    expect(run([{ type: "edit" }], stopped).stop).toBeNull();
    // A hovered line wins over the slider's while the mouse is there.
    expect(drawnThrough(run([{ type: "enter" }, mouse(2)], stopped), 13).at).toBe(2);
  });

  it("never counts past the last line", () => {
    // The review's "7/1": the slider sat on line 7 and the text shrank to one line.
    const stopped = run([{ type: "scrub", line: 6, last: 12 }]);
    expect(drawnThrough(stopped, 1)).toEqual({ at: 0, partial: false });
    expect(drawnThrough(stopped, 0)).toEqual({ at: 0, partial: false });
    expect(drawnThrough({ hover: 40, stop: null, armed: true }, 3)).toEqual({ at: 2, partial: false });
    expect(drawnThrough({ hover: -2, stop: null, armed: true }, 3)).toEqual({ at: 0, partial: true });
  });

  it("finds the line under the pointer, and none outside the text", () => {
    expect(lineAt(0, 20, 3)).toBe(0);
    expect(lineAt(59, 20, 3)).toBe(2);
    expect(lineAt(60, 20, 3)).toBeNull();
    expect(lineAt(-1, 20, 3)).toBeNull();
  });
});

describe("site scroll memory", () => {
  it("gives a new history entry a key and starts it at the top", () => {
    const at = arrive(null, () => "k1");
    expect(at).toEqual({ key: "k1", fresh: true });
    expect(recall({}, at.key)).toBe(0);
    // Whatever else the entry's state held is kept.
    expect(withKey({ other: 1 }, "k1")).toEqual({ other: 1, irisEntry: "k1" });
    expect(withKey(null, "k1")).toEqual({ irisEntry: "k1" });
    expect(arrive({ irisEntry: "" }, () => "k2")).toEqual({ key: "k2", fresh: true });
    expect(arrive("text", () => "k3")).toEqual({ key: "k3", fresh: true });
  });

  it("returns a known entry to where it was", () => {
    // Front page scrolled to 7890, then the playground, then Back.
    let saved = remember({}, "home", 7890.4);
    saved = remember(saved, "play", 0);
    const back = arrive(withKey(null, "home"), () => "never");
    expect(back).toEqual({ key: "home", fresh: false });
    expect(recall(saved, back.key)).toBe(7890);
    expect(recall(saved, "play")).toBe(0);
    // Each entry has its own place, the same address twice included.
    saved = remember(saved, "home-again", 120);
    expect([recall(saved, "home"), recall(saved, "home-again")]).toEqual([7890, 120]);
  });

  it("keeps the newest entries and drops the oldest past the cap", () => {
    let saved = {};
    for (let i = 0; i < 6; i++) saved = remember(saved, `e${i}`, i * 10 + 5, 4);
    expect(Object.keys(saved)).toEqual(["e2", "e3", "e4", "e5"]);
    // Writing an old entry again makes it the newest.
    saved = remember(saved, "e2", 300, 4);
    expect(Object.keys(remember(saved, "e9", 1, 4))).toEqual(["e4", "e5", "e2", "e9"]);
    expect(remember({}, "a", -40).a).toBe(0);
  });

  it("survives a reload, and storage it can't read", () => {
    const saved = remember(remember({}, "a", 400), "b", 90);
    expect(parseSaved(JSON.stringify(saved))).toEqual({ a: 400, b: 90 });
    for (const bad of [null, "", "{", "[1,2]", "null", "7"]) expect(parseSaved(bad)).toEqual({});
    expect(parseSaved('{"a":"12","b":5,"c":null}')).toEqual({ b: 5 });
  });
});

describe("site playground links", () => {
  const strip = { kind: "strip", text: "See [shot](a.png)" } as const;
  const file = { kind: "open", path: "docs/notes.md" } as const;

  it("shows a strip or file link once", () => {
    expect(followSurface(null, strip)).toEqual({ held: surfaceId(strip), action: "show" });
    expect(followSurface(surfaceId(strip), strip)).toEqual({ held: surfaceId(strip), action: "keep" });
    expect(followSurface(surfaceId(strip), file)).toEqual({ held: surfaceId(file), action: "show" });
    expect(surfaceId(strip)).not.toBe(surfaceId({ kind: "open", path: strip.text }));
    expect(surfaceId(null)).toBeNull();
  });

  it("opens the same link again after the person moved on", () => {
    // Picking an example lets go of the link (held is null) and takes it out of the address.
    expect(followSurface(null, null)).toEqual({ held: null, action: "keep" });
    expect(followSurface(null, file)).toEqual({ held: surfaceId(file), action: "show" });
  });

  it("returns to the card draft when the address drops a link still on screen", () => {
    // Playground in the nav, or Back, from #/play?strip=... to #/play.
    expect(followSurface(surfaceId(strip), null)).toEqual({ held: null, action: "draft" });
    // A card link fills the editor itself.
    expect(followSurface(surfaceId(strip), null, true)).toEqual({ held: null, action: "keep" });
  });

  it("reads both kinds of link from the address, and none from the bare playground", () => {
    const open = parseRoute("#/play?open=docs/notes.md");
    expect(open.page === "play" && surfaceId(open.surface)).toBe("open:docs/notes.md");
    const bare = parseRoute("#/play");
    expect(bare.page === "play" && surfaceId(bare.surface)).toBeNull();
  });
});

describe("site themes", () => {
  it("starts every page in the front page's dark theme, whatever the system prefers", () => {
    expect(LANDING_THEME).toBe("Iris Dark");
    const light = vi.fn(() => ({ matches: true }));
    vi.stubGlobal("matchMedia", light);
    try {
      expect(defaultTheme()).toBe("Iris Dark");
      expect(light).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(isTheme("Ayu Light")).toBe(true);
    expect(isTheme("System")).toBe(false);
  });

  it("paints a first visit in the theme the app then picks", () => {
    // The script in <head> runs before the app: any other theme there flashes on the first visit.
    const build = readFileSync("scripts/build-site.mjs", "utf8");
    expect(/hasOwnProperty\.call\(themes, name\)\) name = "([^"]+)"/.exec(build)?.[1]).toBe(defaultTheme());
    expect(build).not.toContain("prefers-color-scheme");
  });
});

describe("site share links", () => {
  it("links markup up to the limit and refuses longer markup with its length", () => {
    const fits = "a".repeat(MAX_LINK_SOURCE);
    const link = shareLink("https://example.com/iris/", fits);
    expect(link.ok && link.url.startsWith("https://example.com/iris/#/play?c=")).toBe(true);
    expect(shareLink("https://example.com/", `${fits}b`)).toEqual({ ok: false, length: MAX_LINK_SOURCE + 1, max: MAX_LINK_SOURCE });
  });

  it("round-trips through the route a link opens", () => {
    const source = '<Card title="Résumé ✓"><Metric label="p95" value={812} /></Card>';
    const link = shareLink("https://example.com/", source);
    if (!link.ok) throw new Error("expected a link");
    expect(parseRoute(new URL(link.url).hash)).toEqual({ page: "play", shared: source, badLink: false });
  });

  it("installs by the marketplace name", () => {
    expect(INSTALL).toBe("bb plugin install iris");
    expect(readFileSync("README.md", "utf8")).toContain(INSTALL);
  });
});

describe("site keyboard steps", () => {
  it("moves through tabs and radios with wrapping arrows, Home and End", () => {
    expect(stepIndex("ArrowRight", 0, 3)).toBe(1);
    expect(stepIndex("ArrowDown", 2, 3)).toBe(0);
    expect(stepIndex("ArrowLeft", 0, 3)).toBe(2);
    expect(stepIndex("ArrowUp", 1, 3)).toBe(0);
    expect(stepIndex("Home", 2, 3)).toBe(0);
    expect(stepIndex("End", 0, 3)).toBe(2);
    expect(stepIndex("Enter", 0, 3)).toBeNull();
    expect(stepIndex("ArrowRight", 0, 0)).toBeNull();
  });
});

describe("site stylesheets", () => {
  it("ship without bb's desktop utilities, and keep Tailwind's defaults for every browser", () => {
    const bb = readFileSync("site/css/bb.css", "utf8");
    expect(bb).not.toMatch(/(^|\n)@layer (utilities|properties) \{/);
    expect(bb).toMatch(/(^|\n)@layer base \{/);
    // Layers rank by first appearance: properties must stay the lowest, utilities above components.
    const order = [...bb.matchAll(/(?:^|\n)@layer (\w+)/g)].map((m) => m[1]);
    expect(order).toEqual(["properties", "theme", "base", "components", "utilities"]);
    // What cards need beyond bb's captured stylesheets, compiled into the site's own stylesheet.
    const cards = readFileSync("site/styles/cards.css", "utf8");
    expect(cards).toMatch(/^@layer properties \{/m);
    expect(cards).toContain(".\\[\\&_svg\\]\\:max-w-full svg");
  });
});

describe("README atlas captions", () => {
  it("end at the first full stop outside parentheses", () => {
    expect(firstSentence("A video: frame stepping (, and . keys), speed 0.25-2x. Space plays.")).toBe("A video: frame stepping (, and . keys), speed 0.25-2x.");
    expect(firstSentence("Plain. Second.")).toBe("Plain.");
    expect(firstSentence("No stop at all")).toBe("No stop at all");
  });

  it("cut a long sentence at its first semicolon outside parentheses only", () => {
    const grid = `An explorer for large results (CSV, JSON, SQL; 10,000+ rows scroll smoothly): ${"sort, filter, ".repeat(8)}copy as CSV. More.`;
    expect(firstSentence(grid)).toBe(grid.slice(0, grid.indexOf(" More.")));
    const long = `${"word ".repeat(32)}first part; second part.`;
    expect(firstSentence(long)).toBe(`${"word ".repeat(32)}first part.`);
  });
});

describe("site component code", () => {
  it("reads which chunk draws a component the way the build does", () => {
    const pattern = /matchAll\((\/lazyView.+?\/g)\)/.exec(readFileSync("scripts/build-site.mjs", "utf8"))?.[1];
    expect(pattern).toBe(String.raw`/lazyView\("([\w-]+)", "(\w+)"/g`);
    const lazy = readFileSync("ui/views/lazy.tsx", "utf8");
    const read = [...lazy.matchAll(/lazyView\("([\w-]+)", "(\w+)"/g)].length;
    expect(read).toBe([...lazy.matchAll(/= lazyView\(/g)].length);
  });
});

describe("site map sample", () => {
  it("has a file for every tile it answers with, and no spare ones", () => {
    const listed = /MAP_TILES = new Set<string>\(\[([^\]]+)\]/.exec(readFileSync("site/sdk-shim.tsx", "utf8"))?.[1] ?? "";
    const tiles = [...listed.matchAll(/"([\d-]+)"/g)].map((m) => `${m[1]}.png`);
    expect(tiles.length).toBeGreaterThan(0);
    expect(readdirSync("site/samples/map").filter((f) => !f.startsWith(".")).sort()).toEqual(tiles.sort());
  });
});

describe("site sample videos", () => {
  const examples = CATALOG.map((c) => c.example).filter((e) => e.includes(".mp4"));

  it("plays a file of the site for every video the examples name", () => {
    expect(readdirSync("assets/samples/clips").filter((f) => !f.startsWith(".")).sort()).toEqual([...CLIPS].sort());
    expect(examples.length).toBeGreaterThan(0);
    for (const e of examples) {
      const played = withClips(e, "https://site.test/clips/");
      expect(played).not.toContain("$BB_THREAD_STORAGE");
      expect(check(played).ok).toBe(check(e).ok);
    }
  });

  it("leaves other files alone", () => {
    const other = `<VideoPlayer src="$BB_THREAD_STORAGE/mine.mp4" />`;
    expect(withClips(other, "https://site.test/clips/")).toBe(other);
  });
});
