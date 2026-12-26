/** Selection is ordered because index zero is the cover / lead reference. */
export function sameImageSelection(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((image, index) => image === b[index]);
}

/** An asynchronous batch may only amend the exact selection that admitted it. */
export function finishImageBatch(start: readonly string[], current: readonly string[], prepared: readonly string[], limit: number, disabled: boolean) {
  if (disabled || !sameImageSelection(start, current)) return { status: "stale" } as const;
  const next = [...current];
  const seen = new Set(current);
  let duplicates = 0;
  for (const image of prepared) {
    if (seen.has(image)) { duplicates++; continue; }
    seen.add(image); next.push(image);
  }
  if (next.length > limit) return { status: "limit" } as const;
  return { status: "ready", images: next, duplicates } as const;
}

/** Validate before displaying the URL in an image element, not just at save. */
export function publicImageUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? value.trim() : null;
  } catch { return null; }
}
