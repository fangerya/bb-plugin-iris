// "From markup to card": the block an agent writes on the left and the card bb draws from it on
// the right, tied together. Pointing at a line (or moving the slider under the markup) draws the
// block only up to that line, the way a reply streams in; editing the markup redraws the card.
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { useEffect, useId, useReducer, useState } from "react";
import { Editor } from "../editor";
import { ESTIMATE } from "../examples";
import { Live } from "../live";
import { NO_PREVIEW, drawnThrough, previewStep } from "../preview";
import { playLink } from "../share";

function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

const STEPS = [
  { lead: "The agent writes a block.", text: "Short markup, with state, derived values and data loaded by reference from files." },
  { lead: "iris_check proves it.", text: "It reads the block's files, moves every input to its extremes and returns an outline of what you'll see." },
  { lead: "bb draws it, live.", text: "Tags render as they stream in, inputs recompute in place and live cards re-read their files every 2 seconds." },
];

export function Markup() {
  const [source, setSource] = useState(ESTIMATE);
  // The line a mouse rests on, and the line the slider stopped at; either draws the block up to there.
  // An edit clears both (site/preview.ts), so the card never hides what is being typed.
  const [preview, send] = useReducer(previewStep, NO_PREVIEW);
  const edit = (next: string) => {
    setSource(next);
    send({ type: "edit" });
  };
  const settled = useDebounced(source, 150);
  const lines = source.split("\n");
  const last = lines.length - 1;
  const { at, partial } = drawnThrough(preview, lines.length);
  const shown = partial ? lines.slice(0, at + 1).join("\n") : settled;
  const hint = useId();
  return (
    <section className="sec" aria-labelledby="markup-title">
      <div className="wrap">
        <div className="sec-head inset">
          <h2 id="markup-title">
            Agents write a few lines of markup. <span>bb draws a card you can use, as the reply streams in.</span>
          </h2>
          <p className="sec-lead">
            The agent writes JSX-style markup with live values in an <code className="mono">```iris</code> block. This is the real renderer: point at a line to see the card up to there, change a number, move the slider.
          </p>
        </div>
        <div className="frame split">
          <div className="split-code">
            <div className="pane-bar">
              <span className="mono">```iris</span>
              <span className="pane-bar-end">
                {source === ESTIMATE ? null : (
                  <button type="button" className="pane-link" onClick={() => edit(ESTIMATE)}>
                    <RotateCcw size={13} aria-hidden="true" />
                    Reset
                  </button>
                )}
                <a className="pane-link" href={playLink(source)}>
                  Open in the playground
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </span>
            </div>
            <p id={hint} className="sr">
              Tab indents. Press Escape, then Tab, to leave the editor.
            </p>
            <Editor value={source} onChange={edit} label="Iris markup" hint={hint} mark={partial ? at : null} onPreview={send} />
            <label className="scrub">
              <span>Drawn through line</span>
              <input type="range" min={1} max={lines.length} step={1} value={at + 1} onChange={(e) => send({ type: "scrub", line: +e.target.value - 1, last })} aria-valuetext={`Line ${at + 1} of ${lines.length}`} />
              <output className="mono">
                {at + 1}/{lines.length}
              </output>
            </label>
          </div>
          <div className="split-card">
            <div className="pane-bar">
              <span>What bb draws</span>
              <span className="pane-bar-end" aria-live="polite">
                {partial ? "Streaming" : "Live"}
              </span>
            </div>
            <div className="split-stage">
              <Live source={shown} streaming={partial} className="split-live">
                <div className="card-wait" style={{ height: 288 }} aria-hidden="true" />
              </Live>
            </div>
          </div>
        </div>
        <ol className="steps inset">
          {STEPS.map((s, k) => (
            <li key={s.lead}>
              <span className="steps-n mono" aria-hidden="true">
                {k + 1}
              </span>
              <p>
                <b>{s.lead}</b> {s.text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
