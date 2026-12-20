/** Records are flat; sort keys so Firestore field order cannot create a conflict. */
export function studioRecordVersion(value: object | null | undefined): string {
  return value == null ? "null" : JSON.stringify(Object.entries(value).filter(([, entry]) => entry !== undefined).sort(([a], [b]) => a.localeCompare(b)));
}

export function assertStudioRecordVersion(latest: object | null | undefined, expected: object | null | undefined) {
  if (expected === undefined) return;
  if (studioRecordVersion(latest) !== studioRecordVersion(expected)) {
    throw new Error("This record changed or was removed in another workspace. Nothing was overwritten. Keep a copy of your draft, then reopen the latest record before saving again.");
  }
}

export function readStudioRecords<T extends { sample?: boolean }>(key: string): T[] {
  const raw = localStorage.getItem(key);
  const saved: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(saved) || saved.some(record => !record || typeof record !== "object")) {
    throw new Error("The browser-saved records need recovery. Nothing was overwritten; keep your draft open and review Data & access.");
  }
  return (saved as T[]).filter(record => !record.sample);
}
