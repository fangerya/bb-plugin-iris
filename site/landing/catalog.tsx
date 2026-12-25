// The catalog section: every family as a chip, the family's components as a list, and the picked
// component drawn live beside it. Names and counts are in the page from the start; summaries and
// examples load with the catalog when the section comes near the screen.
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Entry } from "../docs/entries";
import { Live, useNear } from "../live";
import { rovingKeys } from "../roving";
import { playLink } from "../share";
import { swap } from "../swap";

type Docs = { find: (id: string) => Entry | null; first: (text: string) => string };

/** True while a box's content is taller than the box: the fade at its foot is for content that is cut off, not for content that fits. */
function useClipped<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [clipped, setClipped] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    const sizes = new ResizeObserver(measure);
    const watch = () => {
      sizes.disconnect();
      sizes.observe(el);
      for (const child of el.children) sizes.observe(child);
      measure();
    };
    // The example inside is replaced with every pick, so its box is watched anew each time.
    const kids = new MutationObserver(watch);
    kids.observe(el, { childList: true });
    watch();
    return () => {
      sizes.disconnect();
      kids.disconnect();
    };
  }, []);
  return [ref, clipped];
}

export function Catalog({ count }: { count: number }) {
  const families = __IRIS_FAMILIES__;
  const [ref, near] = useNear<HTMLDivElement>("700px");
  const [docs, setDocs] = useState<Docs | null>(null);
  useEffect(() => {
    if (!near) return;
    let alive = true;
    void import("../docs/entries").then((m) => alive && setDocs({ find: m.findEntry, first: m.firstSentence }));
    return () => {
      alive = false;
    };
  }, [near]);
  // Planning opens first: ten cards that differ a lot from one another.
  const [family, setFamily] = useState(() => Math.max(0, families.findIndex(([name]) => name === "Planning")));
  const [at, setAt] = useState(0);
  const names = families[family][1];
  const name = names[Math.min(at, names.length - 1)];
  const entry = docs?.find(name) ?? null;
  const pick = (k: number) => {
    if (k === family) return;
    swap(() => {
      setFamily(k);
      setAt(0);
    });
  };
  const show = (k: number) => {
    if (k !== at) swap(() => setAt(k));
  };
  const [stage, clipped] = useClipped<HTMLDivElement>();
  // On a phone the families are one scrolling row: the picked one is brought into it, without moving the page.
  const row = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = row.current;
    const chip = el?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!el || !chip || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft = chip.offsetLeft - el.offsetLeft - 16;
  }, [family]);
  return (
    <section className="sec" aria-labelledby="catalog-title">
      <div className="wrap">
        <div className="sec-head inset sec-head-row">
          <h2 id="catalog-title">
            {count} components in {families.length} families. <span>Each with a live example, its code and every prop.</span>
          </h2>
          <a className="btn btn-lg" href="#/components">
            Browse them all
          </a>
        </div>
        <div ref={ref} className="frame cat">
          <div ref={row} className="cat-families" role="radiogroup" aria-label="Family" onKeyDown={rovingKeys(family, families.length, pick)}>
            {families.map(([f, list], k) => (
              <button key={f} type="button" role="radio" aria-checked={k === family} tabIndex={k === family ? 0 : -1} className="cat-family" onClick={() => pick(k)}>
                {f}
                <span>{list.length}</span>
              </button>
            ))}
          </div>
          <div className="cat-body">
            <div className="cat-list" role="tablist" aria-label={`${families[family][0]} components`} aria-orientation="vertical" onKeyDown={rovingKeys(at, names.length, show)}>
              {names.map((n, k) => (
                <button key={n} type="button" role="tab" id={`cat-tab-${n}`} aria-selected={k === at} aria-controls="cat-panel" tabIndex={k === at ? 0 : -1} className="cat-item" onClick={() => show(k)}>
                  <span className="mono">{n}</span>
                  <span className="cat-item-sum">{docs ? docs.first(docs.find(n)?.summary ?? "") : ""}</span>
                </button>
              ))}
            </div>
            <div className="cat-panel" role="tabpanel" id="cat-panel" aria-labelledby={`cat-tab-${name}`}>
              <div className="cat-head">
                <p className="cat-sum">{entry ? entry.summary : "\u00a0"}</p>
                <p className="cat-links">
                  <a className="pane-link" href={`#/components/${name}`}>
                    Props and code
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                  {entry ? (
                    <a className="pane-link" href={playLink(entry.example)}>
                      Edit in the playground
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  ) : null}
                </p>
              </div>
              <div ref={stage} className="cat-stage" data-clipped={clipped ? "" : undefined}>
                {entry ? (
                  <Live key={entry.id} source={entry.example} eager className="cat-live" />
                ) : (
                  <div className="card-wait" style={{ height: 240 }} aria-hidden="true" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
