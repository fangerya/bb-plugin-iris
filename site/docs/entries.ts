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

export const FAMILIES: { name: string; entries: Entry[] }[] = [...GROUPS, REACT_FAMILY].map((name) => ({ name, entries: ENTRIES.filter((e) => e.family === name) })).filter((f) => f.entries.length);

/** A summary's first sentence, for a list row. */
export function firstSentence(text: string): string {
  const end = text.search(/[.:;](\s|$)/);
  return end < 0 ? text : text.slice(0, end);
}

export function matches(e: Entry, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return e.name.toLowerCase().includes(q) || e.family.toLowerCase().includes(q) || e.aliases.some((a) => a.toLowerCase().includes(q)) || e.summary.toLowerCase().includes(q);
}
