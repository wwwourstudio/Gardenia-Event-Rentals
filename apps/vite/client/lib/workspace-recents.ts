import { useCallback, useEffect, useState } from "react";
import { adminNavigation } from "./admin-navigation";

export type WorkspaceRecent = { id: string; at: number };
const storageKey = "gardenia-workspace-recents-v1";
const knownAction = (id: string) => ["search", "compass", "welcome"].includes(id) || adminNavigation.some(item => item.to === id);

function readRecents(): WorkspaceRecent[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((item): item is WorkspaceRecent => !!item && typeof item.id === "string" && knownAction(item.id) && typeof item.at === "number" && Number.isFinite(item.at) && item.at > 0 && item.at <= Date.now()).slice(0, 6);
  } catch { return []; }
}

/** Navigation only: never persist customer names, search terms, or record IDs. */
export function useWorkspaceRecents(pathname: string) {
  const [recents, setRecents] = useState<WorkspaceRecent[]>(readRecents);
  const remember = useCallback((id: string) => {
    if (!knownAction(id)) return;
    setRecents(previous => [{ id, at: Date.now() }, ...previous.filter(item => item.id !== id)].slice(0, 6));
  }, []);
  useEffect(() => {
    const route = adminNavigation.find(item => item.to === pathname || (item.to !== "/dashboard" && pathname.startsWith(`${item.to}/`)));
    if (route) remember(route.to);
  }, [pathname, remember]);
  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify(recents)); } catch { /* In-memory shortcuts remain available. */ }
  }, [recents]);
  const clearRecents = useCallback(() => setRecents([]), []);
  return { recents, remember, clearRecents };
}
