// Class names for the site's own controls. Their Tailwind utilities carry the "s:" prefix, so the
// merge has to know it; the plugin's cn (lib/utils.ts) merges unprefixed card utilities.
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({ prefix: "s" });

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
