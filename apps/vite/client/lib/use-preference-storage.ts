import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

// Settings must persist before reporting success. Unlike browsing fixtures, failed
// writes are surfaced to the editor and do not silently update in-memory state.
export function usePreferenceStorage<T>(key: string, initial: T) {
  const defaults = useRef(initial);
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) ?? initial : initial; }
    catch { return initial; }
  });
  const current = useRef(value);
  const adopt = (next: T) => { current.current = next; setValue(next); };
  const setStored: Dispatch<SetStateAction<T>> = next => {
    // A storage event can still be queued when Save is clicked. Resolve against
    // disk here so callers can check their editing baseline before committing.
    const raw = localStorage.getItem(key);
    const latest = raw ? JSON.parse(raw) ?? defaults.current : defaults.current;
    const resolved = typeof next === "function" ? (next as (previous: T) => T)(latest) : next;
    localStorage.setItem(key, JSON.stringify(resolved));
    current.current = resolved; setValue(resolved);
  };
  useEffect(() => {
    const refresh = () => {
      try {
        const raw = localStorage.getItem(key);
        const next = raw ? JSON.parse(raw) ?? defaults.current : defaults.current;
        current.current = next; setValue(next);
      } catch { /* Never replace usable preferences with malformed or unavailable storage. */ }
    };
    const receive = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      refresh();
    };
    window.addEventListener("storage", receive);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", receive); window.removeEventListener("focus", refresh); };
  }, [key]);
  return [value, setStored, adopt] as const;
}
