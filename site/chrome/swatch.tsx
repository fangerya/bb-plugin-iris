// A theme as a dot: its surface with its accent.
import { THEMES, type ThemeName } from "../themes";

export function Swatch({ theme }: { theme: ThemeName }) {
  const [surface, accent] = THEMES[theme].swatch;
  return (
    <span className="ui-swatch" style={{ background: surface }} aria-hidden="true">
      <i style={{ background: accent }} />
    </span>
  );
}
