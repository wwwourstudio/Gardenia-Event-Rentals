type LocalStorageAdapter = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type LocalBatchWrite = { key: string; expectedRaw: string | null; value: unknown };

// Synchronous failure recovery for one browser only, NOT an atomic shared-service
// transaction. Read/validate all dependencies before calling this function.
export function commitLocalBatch(writes: LocalBatchWrite[], storage: LocalStorageAdapter = localStorage) {
  if (new Set(writes.map(write => write.key)).size !== writes.length) throw new Error("A local save cannot write the same record group twice.");
  const prepared = writes.map(write => {
    const raw = JSON.stringify(write.value);
    if (typeof raw !== "string") throw new Error("Related records could not be serialized. Nothing was saved.");
    return { ...write, raw };
  });
  const conflict = new Error("Related records changed in another tab. No changes from this save were kept. Keep your draft and review the latest records before retrying.");
  for (const write of prepared) {
    if (storage.getItem(write.key) !== write.expectedRaw) throw conflict;
  }
  const applied: typeof prepared = [];
  try {
    for (const write of prepared) {
      // Another tab may write after the initial group check. This narrows the
      // local race window; it is still not an atomic cross-tab transaction.
      if (storage.getItem(write.key) !== write.expectedRaw) throw conflict;
      storage.setItem(write.key, write.raw); applied.push(write);
    }
  } catch (failure) {
    try {
      for (const write of [...applied].reverse()) {
        // Never roll back over an intervening edit from another browser tab.
        if (storage.getItem(write.key) !== write.raw) throw new Error("Recovery conflict");
        if (write.expectedRaw === null) storage.removeItem(write.key);
        else storage.setItem(write.key, write.expectedRaw);
      }
    } catch { throw new Error("Storage recovery could not finish safely. Keep this page open, export a backup and verify related records before retrying. No network request was made."); }
    if (failure === conflict) throw conflict;
    throw new Error("Nothing was saved. Browser storage is full or unavailable; your draft is retained. Free space and retry.");
  }
}
