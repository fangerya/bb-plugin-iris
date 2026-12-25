// The themes the site offers. Iris Dark and Iris Light are the site's own (the front page is
// always Iris Dark); the rest are what bb ships: its default light and dark (from bb's own
// stylesheet, switched with the dark class) and the Ayu themes.
// swatch is only for the theme pickers: the page itself reads the theme's CSS.
import ayuDark from "./css/theme-ayu-dark.css";
import ayuLight from "./css/theme-ayu-light.css";
import ayuMirage from "./css/theme-ayu-mirage.css";
import irisDark from "./css/theme-iris-dark.css";
import irisLight from "./css/theme-iris-light.css";

export const THEMES = {
  "Iris Dark": { css: irisDark, dark: true, swatch: ["#0f1011", "#a4a7f8"] },
  "Iris Light": { css: irisLight, dark: false, swatch: ["#ffffff", "#5b5fd6"] },
  "bb Dark": { css: "", dark: true, swatch: ["oklch(19.5% 0 0)", "oklch(82% 0 0)"] },
  "bb Light": { css: "", dark: false, swatch: ["oklch(100% 0 0)", "oklch(27% 0 0)"] },
  "Ayu Dark": { css: ayuDark, dark: true, swatch: ["#10141c", "#e6b450"] },
  "Ayu Mirage": { css: ayuMirage, dark: true, swatch: ["#242936", "#ffcc66"] },
  "Ayu Light": { css: ayuLight, dark: false, swatch: ["#fcfcfc", "#f29718"] },
} as const;

export type ThemeName = keyof typeof THEMES;
export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

/** The front page is dark by design, whatever theme the tools use. */
export const LANDING_THEME: ThemeName = "Iris Dark";

export const isTheme = (name: string | null | undefined): name is ThemeName => Boolean(name) && Object.hasOwn(THEMES, name as string);

/**
 * The theme a first visit gets on the components and playground pages: the site's own dark one, the same
 * as the front page, whatever the system prefers. A visitor coming from the dark front page should not land
 * on a white page; the theme they pick is theirs from then on (site/app.tsx saves it).
 */
export function defaultTheme(): ThemeName {
  return LANDING_THEME;
}

/** How long color transitions stay off after a theme change: cards read the new colors a few frames after it. */
const SETTLE_MS = 200;
let settling = 0;

/**
 * Puts a theme on the page: its CSS, light or dark, and its name for the site's own tokens. Buttons and links
 * fade their colors on hover; left on here, their labels would pass through the new background's own color.
 */
export function applyTheme(name: ThemeName) {
  const t = THEMES[name];
  const el = document.getElementById("bb-app-theme");
  const id = name.toLowerCase().replace(/\s+/g, "-");
  if (document.documentElement.dataset.siteTheme !== id) {
    document.documentElement.dataset.switching = "";
    clearTimeout(settling);
    settling = window.setTimeout(() => delete document.documentElement.dataset.switching, SETTLE_MS);
  }
  if (el && el.textContent !== t.css) el.textContent = t.css;
  const root = document.documentElement;
  root.classList.toggle("dark", t.dark);
  root.style.colorScheme = t.dark ? "dark" : "light";
  root.dataset.siteTheme = id;
}
