// The front page's bb window: a thread list on the left and a conversation in the middle, built
// in HTML with sample threads. The card in each reply is drawn by the real renderer. On load the
// first thread plays once: the reply's words arrive, then the block streams in and becomes a live
// card tag by tag. After that the window is the visitor's: the cards work, and the list switches
// threads.
import { ArrowUp, ChevronsUpDown, GitBranch, RotateCcw, SquarePen } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Live, prefersLessMotion, useCard } from "../live";
import { rovingKeys } from "../roving";
import { arrivedByHistory } from "../scroll-memory";
import { PINS, THREADS, type Thread } from "./threads";

/** Before the first paint in the browser; the server render of the front page has no layout. */
const useAfterDraw = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Characters of markup that arrive per tick while the card streams in. */
const STREAM_STEP = 16;
const STREAM_TICK_MS = 28;
/** The reply's words start after the page's own entrance, one every WORD_MS. */
const WORDS_START_MS = 900;
const WORD_MS = 34;

function StateDot({ state }: { state: Thread["state"] }) {
  return <span className="win-dot" data-state={state} aria-hidden="true" />;
}

const STATE_LABEL: Record<Thread["state"], string> = { working: "Working", waiting: "Waiting on you", done: "Done" };

/** The card of one reply. With play it streams in once `go` is set; otherwise it is whole from the start. */
function ReplyCard({ source, play, go, onDone }: { source: string; play: boolean; go: boolean; onDone: () => void }) {
  const Card = useCard();
  // The declarations above the card draw nothing, so the stream opens at the card's first tag.
  const first = Math.max(0, source.indexOf("<Card"));
  const [shown, setShown] = useState(play ? first : source.length);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!play || !go || !Card) return;
    if (prefersLessMotion()) {
      setShown(source.length);
      done.current();
      return;
    }
    const t = setInterval(() => {
      setShown((n) => {
        const next = Math.min(source.length, n + STREAM_STEP);
        if (next >= source.length) {
          clearInterval(t);
          done.current();
        }
        return next;
      });
    }, STREAM_TICK_MS);
    return () => clearInterval(t);
  }, [play, go, Card, source]);
  // Nothing shows before the reply's words are in; after that, a placeholder until the renderer is here.
  if (play && !go) return null;
  if (!Card) return <div className="win-card-wait" aria-hidden="true" />;
  return <Card source={shown >= source.length ? source : source.slice(0, shown)} streaming={shown < source.length} />;
}

function Conversation({ thread, play }: { thread: Thread; play: boolean }) {
  const words = thread.reply.split(" ");
  const last = useRef<HTMLSpanElement | null>(null);
  const [go, setGo] = useState(!play);
  const [settled, setSettled] = useState(!play);
  // The card follows the words. Their animation starts with the page's first paint, which can
  // be before this code runs, so a finished or absent animation starts the card at once.
  useEffect(() => {
    if (!play) return;
    const el = last.current;
    const running = el?.getAnimations?.().some((a) => a.playState !== "finished");
    if (!el || !running) return setGo(true);
    const on = () => setGo(true);
    el.addEventListener("animationend", on);
    return () => el.removeEventListener("animationend", on);
  }, [play]);
  return (
    <div className="win-convo" data-play={play ? "" : undefined} data-settled={settled ? "" : undefined}>
      <p className="win-ask">{thread.ask}</p>
      <p className="win-tools" aria-hidden="true">
        Ran 2 tools
      </p>
      <p className="win-reply" aria-label={thread.reply}>
        {words.map((w, k) => (
          <span key={k} ref={k === words.length - 1 ? last : undefined} aria-hidden="true" style={play ? { animationDelay: `${WORDS_START_MS + k * WORD_MS}ms` } : undefined}>
            {w}{" "}
          </span>
        ))}
      </p>
      <div className="win-card live" data-iris-stage="">
        <ReplyCard source={thread.source} play={play} go={go} onDone={() => setSettled(true)} />
      </div>
    </div>
  );
}

export function Workspace() {
  const [at, setAt] = useState(0);
  // 0 is the page's first visit to the first thread, which plays; a replay counts up from there.
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);
  // A return to the page (Back, Forward, a reload) shows the reply whole. The page goes back to where it was
  // scrolled, and on a phone a hero still growing with its reply would move everything below it.
  useAfterDraw(() => {
    if (arrivedByHistory()) setPlaying(false);
  }, []);
  const thread = THREADS[at];
  const select = (k: number) => {
    if (k === at) return;
    setAt(k);
    setPlaying(false);
  };
  const replay = () => {
    setPlaying(true);
    setRun((n) => n + 1);
  };
  return (
    <div className="win">
      <div className="win-side">
        <div className="win-project" aria-hidden="true">
          <span className="win-project-mark">A</span>
          <span className="win-project-name">acme / checkout</span>
          <ChevronsUpDown size={13} />
          <span className="win-new">
            <SquarePen size={14} />
          </span>
        </div>
        <p className="win-label" id="win-threads-label">
          Threads
        </p>
        <div className="win-threads" role="tablist" aria-labelledby="win-threads-label" aria-orientation="vertical" onKeyDown={rovingKeys(at, THREADS.length, select)}>
          {THREADS.map((t, k) => (
            <button key={t.id} type="button" role="tab" id={`win-tab-${t.id}`} aria-selected={k === at} aria-controls="win-panel" tabIndex={k === at ? 0 : -1} className="win-thread" onClick={() => select(k)}>
              <StateDot state={t.state} />
              <span className="win-thread-title">{t.title}</span>
              <span className="win-thread-short">{t.short}</span>
              <span className="win-thread-age">
                <span className="sr">{STATE_LABEL[t.state]}, </span>
                {t.age}
              </span>
            </button>
          ))}
        </div>
        <div className="win-pins">
          <p className="win-label">
            Pinned <span>{PINS.length}</span>
          </p>
          {PINS.map((p) => (
            <Live key={p.id} source={p.source} bare eager className="win-pin">
              <div className="win-pin-wait" aria-hidden="true" />
            </Live>
          ))}
        </div>
      </div>
      <div className="win-main" role="tabpanel" id="win-panel" aria-labelledby={`win-tab-${thread.id}`}>
        <div className="win-head">
          <p className="win-title">{thread.title}</p>
          <span className="win-branch mono" aria-hidden="true">
            <GitBranch size={12} />
            {thread.branch}
          </span>
          <button type="button" className="win-replay" onClick={replay} title="Play the reply again">
            <RotateCcw size={13} aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>
        <div className="win-scroll">
          <Conversation key={`${thread.id}:${run}:${playing ? "play" : "whole"}`} thread={thread} play={playing} />
        </div>
        <div className="win-composer" aria-hidden="true">
          <span>Reply to the agent</span>
          <span className="win-send">
            <ArrowUp size={14} />
          </span>
        </div>
      </div>
    </div>
  );
}
