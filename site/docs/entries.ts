// Every page of the components browser: the catalog's components in family order, then the React
// kit. The catalog's docs and examples are heavy, so this module only loads with the pages that
// show them (the browser itself, the playground's examples, the front page's catalog section).
import { CATALOG, GROUPS } from "../../core/catalog";
import type { PropSpec } from "../../core/catalog/spec";
import { KIT } from "../../core/react-kit";

export interface Prop {
  name: string;
  type: string;
  doc: string;
  required?: boolean;
  def?: unknown;
}

export interface Entry {
  /** The page's id in the address: the component's name, or react-<Name> for the React kit. */
  id: string;
  name: string;
  family: string;
  summary: string;
  example: string;
  aliases: string[];
  props: Prop[];
  kind: "iris" | "react";
}

export const REACT_FAMILY = "React kit";

const type = (p: PropSpec) => (p.values ? p.values.map((v) => `"${v}"`).join(" | ") : p.type);

export const ENTRIES: Entry[] = [
  ...[...CATALOG]
    .sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group))
    .map((c): Entry => ({
      id: c.name,
      name: c.name,
      family: c.group,
      summary: c.summary,
      example: c.example,
      aliases: [...(c.aliases ?? [])],
      props: Object.entries(c.props).map(([name, p]) => ({ name, type: type(p), doc: p.doc, required: p.required, def: p.def })),
      kind: "iris",
    })),
  ...KIT.map((k): Entry => ({
    id: `react-${k.name}`,
    name: k.name,
    family: REACT_FAMILY,
    summary: k.summary,
    example: k.example,
    aliases: [],
    props: Object.entries(k.props).map(([name, p]) => ({ name, type: p.type, doc: p.doc, required: p.required, def: p.def })),
    kind: "react",
  })),
];

const BY_ID = new Map(ENTRIES.map((e) => [e.id.toLowerCase(), e]));

/** The page an address names, in any case; a component's other names find it too. */
export function findEntry(id: string): Entry | null {
  const key = id.toLowerCase();
  return BY_ID.get(key) ?? ENTRIES.find((e) => e.kind === "iris" && e.aliases.some((a) => a.toLowerCase() === key)) ?? null;
}

/** The index opens on these: cards that show the range, drawn larger than the family tiles below them. */
export const OPENING: Entry[] = ["Chart", "Decision", "Tests", "DiffReview", "PullRequests", "GitGraph", "Flamegraph", "DataGrid"].map((id) => findEntry(id)).filter((e): e is Entry => e !== null);

export const FAMILIES: { name: string; entries: Entry[] }[] = [...GROUPS, REACT_FAMILY].map((name) => ({ name, entries: ENTRIES.filter((e) => e.family === name) })).filter((f) => f.entries.length);

/** What each family is for, after its name in a heading. Every family has one (tests/site.test.ts). */
export const FAMILY_LINES: Record<string, string> = {
  Layout: "The frame, columns and tabs everything else sits in.",
  Content: "Words, numbers and small marks.",
  Data: "Rows, grids and heat, from three values to ten thousand rows.",
  Charts: "One component for lines, areas, bars, pies, scatter and radar.",
  Diagrams: "Flows, trees and graphs, laid out for you.",
  Code: "Source, diffs, logs and errors.",
  Project: "Tests, coverage, commits, pull requests and CI.",
  Agents: "What an agent did, how it scored and how full its context is.",
  Debug: "Where the time went, which commit broke it, what a change can break.",
  Evidence: "Proof that work is done, with the files behind it.",
  Planning: "Plans, timelines, boards and decisions to weigh.",
  Inputs: "Controls that recompute the card as they move.",
  Pickers: "Answers given with a click instead of a message.",
  Media: "Images, screens, maps, video and sound.",
  Design: "Colors, type, device frames and notes on a picture.",
  Math: "Typeset formulas and functions to plot.",
  Live: "Logs and progress that follow a job while it runs.",
  Learning: "Quizzes, flashcards, walkthroughs and a timer.",
  Graphics: "3D scenes and shaders.",
  Sheets: "An editable spreadsheet with formulas.",
  API: "Requests, timings, schemas and query plans.",
  Review: "Code tours, and documents to mark up.",
  Terminal: "Replayed sessions, and the dev servers running now.",
  Whiteboard: "A canvas of notes, groups and arrows to drag around.",
  Localization: "Every string, side by side in every language.",
  Files: "Folders, assets, PDFs and fonts, opened in place.",
  Compute: "Named cells the reader can edit and run.",
  Time: "Time zones, schedules and the span between two dates.",
  Release: "What is in a release, and what still blocks it.",
  Accessibility: "An audit, with each problem boxed on the page's screenshot.",
  Geo: "Countries or states, shaded by value.",
  Tracking: "Spend against a limit, and when the work will land.",
  [REACT_FAMILY]: "Parts for apps with logic of their own.",
};

/** A summary's opening clause, for a list row: up to the first full stop, colon or semicolon outside parentheses. */
export function firstSentence(text: string): string {
  let depth = 0;
  for (let k = 0; k < text.length; k++) {
    const c = text[k];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && (c === "." || c === ":" || c === ";") && (k === text.length - 1 || /\s/.test(text[k + 1]))) return text.slice(0, k);
  }
  return text;
}

export function matches(e: Entry, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return e.name.toLowerCase().includes(q) || e.family.toLowerCase().includes(q) || e.aliases.some((a) => a.toLowerCase().includes(q)) || e.summary.toLowerCase().includes(q);
}
