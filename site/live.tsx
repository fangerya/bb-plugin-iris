// A place where a real card draws. The front page is rendered to HTML at build time, where the
// renderer can't run, so a stage is empty there and in the first browser render, and fills in
// once the page is live and the stage is near the screen. The renderer itself arrives through
// context, which keeps it out of the build-time render.
import { createContext, useContext, useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";

export interface CardProps {
  source: string;
  streaming?: boolean;
  /** Without the card's own toolbar. */
  bare?: boolean;
}

const Renderer = createContext<ComponentType<CardProps> | null>(null);
export const CardRenderer = Renderer.Provider;
/** The card renderer, or null until its chunk has arrived (and always at build time). */
export const useCard = () => useContext(Renderer);

/** Whether the visitor asked for less motion. False at build time and in the first render. */
export function prefersLessMotion(): boolean {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** True once el has come within a screen of the viewport; stays true. */
export function useNear<T extends Element>(margin = "600px"): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    if (typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [near, margin]);
  return [ref, near];
}

/** True while el is on screen, for work that should stop when it isn't. */
export function useOnScreen<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setOn(entries.some((e) => e.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, on];
}

/** False until the page is live: the built HTML has no cards in it, and the first browser render has to match it. */
let awake = false;

export function Live({ source, streaming = false, bare, eager, className, style, children }: CardProps & { eager?: boolean; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const Card = useContext(Renderer);
  const [ref, near] = useNear<HTMLDivElement>();
  // A stage added later (another example picked) draws at once instead of blinking empty first.
  const [live, setLive] = useState(awake);
  useEffect(() => {
    awake = true;
    setLive(true);
  }, []);
  const show = Card !== null && live && (eager || near);
  return (
    <div ref={ref} className={className ? `live ${className}` : "live"} style={style} data-iris-stage="" data-live={show ? "" : undefined}>
      {show ? <Card source={source} streaming={streaming} bare={bare} /> : children}
    </div>
  );
}
