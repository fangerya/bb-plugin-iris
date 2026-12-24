// How much of the markup the "From markup to card" section draws: all of it, or only through one
// line, the way a reply streams in. Plain functions with no React or DOM, so tests cover them.
//
// Only a mouse resting on a line previews. A finger has no hover: a tap would leave the card cut
// short with nothing to bring it back. And the moment someone edits, the card shows what they
// write, in full: typing or focus clears both the hovered line and the slider's.

export interface Preview {
  /** The line a mouse rests on, from 0. */
  hover: number | null;
  /** The line the slider stopped at, from 0. */
  stop: number | null;
  /** False from a click or a keystroke in the editor until the pointer leaves it, so a mouse that sits still (or twitches) under an edit previews nothing. */
  armed: boolean;
}

export const NO_PREVIEW: Preview = { hover: null, stop: null, armed: true };

export type PreviewEvent =
  /** The pointer came over the editor. */
  | { type: "enter" }
  /** The pointer is over a line (null: over none), with the kind of pointer it is. */
  | { type: "point"; line: number | null; pointer: string }
  /** The pointer left the editor. */
  | { type: "leave" }
  /** The editor took focus, or its text changed. */
  | { type: "edit" }
  /** The slider moved to a line, from 0, of a text whose last line is `last`. */
  | { type: "scrub"; line: number; last: number };

export function previewStep(p: Preview, e: PreviewEvent): Preview {
  switch (e.type) {
    case "enter":
      return p.armed ? p : { ...p, armed: true };
    case "point":
      if (e.pointer !== "mouse" || !p.armed || p.hover === e.line) return p;
      return { ...p, hover: e.line };
    case "leave":
      return p.hover === null && p.armed ? p : { ...p, hover: null, armed: true };
    case "edit":
      return p.hover === null && p.stop === null && !p.armed ? p : { hover: null, stop: null, armed: false };
    case "scrub":
      return { ...p, stop: e.line >= e.last ? null : Math.max(0, e.line) };
  }
}

/** What a text of `count` lines draws: the line it is drawn through (from 0), and whether that is short of the end. */
export function drawnThrough(p: Preview, count: number): { at: number; partial: boolean } {
  const last = Math.max(0, count - 1);
  const asked = p.hover ?? p.stop;
  // A line past the end (the text got shorter under the slider) is the end.
  const at = asked === null ? last : Math.min(Math.max(0, asked), last);
  return { at, partial: at < last };
}

/** The line under a pointer `y` px into the editor's text (its padding already taken off), or null outside the text. */
export function lineAt(y: number, lineHeight: number, count: number): number | null {
  const line = Math.floor(y / lineHeight);
  return line >= 0 && line < count ? line : null;
}
