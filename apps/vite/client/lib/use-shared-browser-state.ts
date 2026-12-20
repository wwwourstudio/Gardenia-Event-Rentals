import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";

// One persisted value, shared by Studio and storefront tabs. Never write from a
// state effect: a newly opened public tab must not overwrite a newer owner save.
export function useSharedBrowserState<T>(key: string, initial: T, migrate?: (saved: T) => T) {
  const defaults = useRef({ initial, migrate });
  // Migrations may depend on the current catalog (inventory holds do). Keeping
  // the first render's closure would silently discard holds for new products.
  defaults.current.migrate = migrate;
  const read = useCallback((): T => {
    const raw = localStorage.getItem(key);
    const value = raw ? JSON.parse(raw) as T : defaults.current.initial;
    if (Array.isArray(defaults.current.initial) && !Array.isArray(value)) throw new Error("Invalid stored collection");
    return defaults.current.migrate ? defaults.current.migrate(value) : value;
  }, [key]);
  const [value, setValue] = useState<T>(() => { try { return read(); } catch { return initial; } });
  const current = useRef(value);
  // Adopt only after a coordinated local batch has already persisted. A second
  // round of writes could fail after the first batch succeeded.
  const adoptStored = useCallback((next: T) => { current.current = next; setValue(next); }, []);
  const setStored = useCallback((next: SetStateAction<T>) => {
    let latest: T;
    try { latest = read(); }
    catch { throw new Error("The latest saved records could not be read. Your edits are kept open; export a backup or restore access before saving. Unreadable data has not been overwritten."); }
    const resolved = typeof next === "function" ? (next as (previous: T) => T)(latest) : next;
    if (resolved === latest && JSON.stringify(resolved) === JSON.stringify(current.current)) return;
    try { localStorage.setItem(key, JSON.stringify(resolved)); }
    catch { throw new Error("Changes could not be saved. Browser storage is full or unavailable; keep your edits open and retry."); }
    current.current = resolved; setValue(resolved);
  }, [key, read]);
  useEffect(() => {
    const refresh = () => {
      try { const next = read(); if (JSON.stringify(next) !== JSON.stringify(current.current)) { current.current = next; setValue(next); } }
      catch { /* A malformed or unavailable store never replaces usable data. */ }
    };
    const receive = (event: StorageEvent) => { if (event.key === key || event.key === null) refresh(); };
    window.addEventListener("storage", receive); window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", receive); window.removeEventListener("focus", refresh); };
  }, [key, read]);
  return [value, setStored, adoptStored] as const;
}
