type OverlayLocation = { pathname: string; search: string; hash: string; state: unknown };
type OverlayOrigin = { parameter: string; pathname: string; search: string; hash: string; index: number };
export type QueryOverlayOptions = { replace?: boolean };
export type QueryOverlayNavigation =
  | { kind: "none" }
  | { kind: "back" }
  | { kind: "navigate"; to: { pathname: string; search: string; hash: string }; replace: boolean; state: Record<string, unknown> };

const originKey = "gardeniaQueryOverlay";

/** Pure history policy, shared by Studio drawers and the public photo viewer.
 * Only consume Back when this exact entry was opened from the same page here.
 * Deep links, changed filters and unknown history always close in place. */
export function queryOverlayNavigation(location: OverlayLocation, parameter: string, value: string | null, historyIndex: unknown, options: QueryOverlayOptions = {}): QueryOverlayNavigation {
  const params = new URLSearchParams(location.search);
  const current = params.get(parameter) || null;
  const next = value || null;
  if (current === next) return { kind: "none" };

  params.delete(parameter);
  const baseSearch = params.toString();
  const state: Record<string, unknown> = location.state && typeof location.state === "object" && !Array.isArray(location.state) ? { ...location.state } : {};
  const candidate = state[originKey];
  const origin = candidate && typeof candidate === "object" ? candidate as Partial<OverlayOrigin> : null;
  const ownsEntry = !!origin && origin.parameter === parameter && origin.pathname === location.pathname
    && origin.search === baseSearch && origin.hash === location.hash
    && typeof historyIndex === "number" && Number.isSafeInteger(historyIndex) && historyIndex > 0
    && origin.index === historyIndex;
  delete state[originKey];

  if (!next && ownsEntry && options.replace !== true) return { kind: "back" };

  const replace = !next || options.replace === true || !!current;
  if (next) {
    params.set(parameter, next);
    if (ownsEntry) state[originKey] = origin;
    else if (!replace && typeof historyIndex === "number" && Number.isSafeInteger(historyIndex) && historyIndex >= 0) {
      state[originKey] = { parameter, pathname: location.pathname, search: baseSearch, hash: location.hash, index: historyIndex + 1 } satisfies OverlayOrigin;
    }
  }
  const search = params.toString();
  return { kind: "navigate", to: { pathname: location.pathname, search: search ? `?${search}` : "", hash: location.hash }, replace, state };
}
