// The themes section: one set of cards and a row of themes. The cards sit in a frame of their own
// (stage.html, site/stage.tsx), because a page has one theme; picking a theme tells the frame,
// which repaints without loading anything.
import { useEffect, useRef, useState } from "react";
import { useNear } from "../live";
import { rovingKeys } from "../roving";
import { LANDING_THEME, THEMES, THEME_NAMES, type ThemeName } from "../themes";

export function Themes() {
  const [theme, setTheme] = useState<ThemeName>(LANDING_THEME);
  const [ref, near] = useNear<HTMLDivElement>("800px");
  const frame = useRef<HTMLIFrameElement | null>(null);
  // The frame opens in the theme picked when it loads; after that a message repaints it.
  const first = useRef(theme);
  if (!near) first.current = theme;
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ irisTheme: theme }, location.origin);
  }, [theme]);
  return (
    <section className="sec" aria-labelledby="themes-title">
      <div className="wrap">
        <div className="sec-head inset">
          <h2 id="themes-title">
            Every card wears your theme. <span>Colors come only from the bb theme you already use.</span>
          </h2>
          <p className="sec-lead">The accent is the theme's primary, tones use its success, warning and danger colors, and nothing carries a palette of its own. Pick one: the same cards, repainted.</p>
        </div>
        <div className="themes inset" role="radiogroup" aria-label="Theme" onKeyDown={rovingKeys(THEME_NAMES.indexOf(theme), THEME_NAMES.length, (k) => setTheme(THEME_NAMES[k]))}>
          {THEME_NAMES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={t === theme} tabIndex={t === theme ? 0 : -1} className="theme" onClick={() => setTheme(t)}>
              <span className="ui-swatch" style={{ background: THEMES[t].swatch[0] }} aria-hidden="true">
                <i style={{ background: THEMES[t].swatch[1] }} />
              </span>
              {t}
            </button>
          ))}
        </div>
        <div ref={ref} className="frame themes-frame" data-dark={THEMES[theme].dark ? "" : undefined} style={{ background: THEMES[theme].swatch[0] }}>
          {near ? <iframe ref={frame} src={`stage.html?theme=${encodeURIComponent(first.current)}`} title={`Three cards in the ${theme} theme`} loading="lazy" onLoad={() => frame.current?.contentWindow?.postMessage({ irisTheme: theme }, location.origin)} /> : null}
        </div>
      </div>
    </section>
  );
}
