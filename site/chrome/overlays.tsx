import type { Overlay } from "../app";
import type { Route } from "../route";
import type { ThemeName } from "../themes";

export function ThemeMenu(_p: { theme: ThemeName; setTheme: (t: ThemeName) => void }) {
  return null;
}
export function Overlays(_p: { overlay: Overlay; setOverlay: (o: Overlay) => void; page: Route["page"]; theme: ThemeName; setTheme: (t: ThemeName) => void }) {
  return null;
}
