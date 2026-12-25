// The videos the player components' examples name (scripts/record-samples.mjs draws them). A card on the site has
// no thread to read files from, so those names stand for files the site carries.
export const CLIPS = ["onboarding.mp4", "before.mp4", "after.mp4"];

/** A card plays only https addresses, so a copy of the site on localhost plays the published files. */
const base = () => (location.protocol === "https:" ? new URL("samples/clips/", location.href).href : "https://vburojevic.github.io/bb-plugin-iris/samples/clips/");

/** The source with each of those names written out as an address. */
export function withClips(source: string, at: string = base()): string {
  return source.replace(/"\$BB_THREAD_STORAGE\/([\w-]+\.mp4)"/g, (all, name: string) => (CLIPS.includes(name) ? `"${at}${name}"` : all));
}
