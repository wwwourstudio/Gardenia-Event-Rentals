import { useCallback, useEffect, useRef, useState } from "react";

type Snapshot<T> = { state: T; raw: string | null | undefined; unreadable: boolean; warning: string };

// JEPA records are device-local, but several tabs can share their storage.
// Rebase clean mutations on the latest validated record; never replace another
// tab's data with an older snapshot, or discard unsaved session-only changes.
export function useJepaRecord<T>(key: string, parse: (raw: string | null) => T, empty: () => T, label: string, prepareInitial?: (value: T) => T) {
  const [initial] = useState<Snapshot<T>>(() => {
    let raw: string | null | undefined;
    try {
      raw = localStorage.getItem(key);
      const value = parse(raw);
      return { state: prepareInitial ? prepareInitial(value) : value, raw, unreadable: false, warning: "" };
    } catch {
      return { state: empty(), raw, unreadable: typeof raw === "string", warning: `${label} could not be read. The saved record is untouched. New changes remain in this tab only; keep it open or export your work.` };
    }
  });
  const [state, setState] = useState(initial.state);
  const current = useRef(initial.state);
  const baseline = useRef(initial.raw);
  const unsaved = useRef(initial.unreadable || !!initial.warning);
  const blocked = useRef(initial.unreadable);
  const [warning, setWarning] = useState(initial.warning);
  const [needsRecovery, setNeedsRecovery] = useState(initial.unreadable);
  const [conflicted, setConflicted] = useState(false);
  const conflict = useCallback(() => {
    setConflicted(true);
    setWarning(`${label} changed in another tab while this tab has unsaved changes. Nothing was overwritten. Keep or export this tab’s work, then reload to use the latest saved record.`);
  }, [label]);
  const adopt = useCallback((value: T, raw: string | null) => {
    current.current = value; baseline.current = raw; blocked.current = false; unsaved.current = false;
    setState(value); setNeedsRecovery(false); setConflicted(false); setWarning("");
  }, []);
  const getLatest = useCallback((): T | null => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== baseline.current) {
        if (unsaved.current) { conflict(); return null; }
        try { adopt(parse(raw), raw); }
        catch {
          baseline.current = raw; blocked.current = true; unsaved.current = true;
          setNeedsRecovery(true); setConflicted(true); setWarning(`${label} contains an unreadable saved record. It has not been replaced. New changes stay in this tab until you explicitly replace it.`);
        }
      }
    } catch { setWarning(`${label} storage is unavailable. New changes remain in this tab only; keep it open or export your work.`); }
    return current.current;
  }, [key, parse, adopt, conflict, label]);
  const commit = useCallback((next: T): boolean => {
    // getLatest must be called immediately before constructing next.
    current.current = next; setState(next); unsaved.current = true;
    if (blocked.current) return false;
    try {
      const raw = localStorage.getItem(key);
      if (raw !== baseline.current) { conflict(); return false; }
      const encoded = JSON.stringify(next);
      localStorage.setItem(key, encoded); baseline.current = encoded; unsaved.current = false;
      setWarning(""); setConflicted(false); return true;
    } catch { setWarning(`${label} changes are in this tab only. Allow site storage or free space, then try again. No shared service received them.`); return false; }
  }, [key, conflict, label]);
  const replaceUnreadable = useCallback(() => {
    if (!blocked.current) return false;
    try {
      if (localStorage.getItem(key) !== baseline.current) { conflict(); return false; }
      const encoded = JSON.stringify(current.current);
      localStorage.setItem(key, encoded); baseline.current = encoded; blocked.current = false; unsaved.current = false;
      setNeedsRecovery(false); setConflicted(false); setWarning(""); return true;
    } catch { setWarning(`${label} could not be saved. Keep this tab open, allow site storage or free space, then try again.`); return false; }
  }, [key, conflict, label]);
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      try { if (event.storageArea !== localStorage) return; } catch { return; }
      // Read the current value rather than a potentially queued, older event.
      getLatest();
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [key, getLatest]);
  return { state, current, getLatest, commit, warning, setWarning, needsRecovery, replaceUnreadable, conflicted };
}
