// The site's toasts: one quiet line at the bottom of the page. Its own small module, so the
// front page shows them without loading the SDK stand-in.
import { useEffect, useState } from "react";

type Toast = { id: number; text: string };
const listeners = new Set<(t: Toast) => void>();
let nextId = 0;

export function toast(text: string) {
  const t = { id: ++nextId, text };
  for (const fn of listeners) fn(t);
}

export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    const fn = (t: Toast) => {
      setList((l) => [...l.slice(-2), t]);
      setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), 3600);
    };
    listeners.add(fn);
    return () => void listeners.delete(fn);
  }, []);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="toast">
          {t.text}
        </div>
      ))}
    </div>
  );
}
