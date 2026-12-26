export type OutboxArea = "products" | "inventoryBlocks" | "orders" | "quoteRequests";

export type OutboxEntry = {
  key: string;
  area: OutboxArea;
  id: string;
  ownerId: string;
  op: "set" | "delete";
  payload?: Record<string, unknown>;
  updatedAt: string;
};

const outboxKey = "gardenia-cloud-outbox-v1";
const validAreas: OutboxArea[] = ["products", "inventoryBlocks", "orders", "quoteRequests"];

export function outboxEntryKey(area: OutboxArea, id: string): string {
  return `${area}:${id}`;
}

export function isRetryableFirestoreError(failure: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  const code =
    failure && typeof failure === "object" && "code" in failure && typeof (failure as { code: unknown }).code === "string"
      ? (failure as { code: string }).code.toLowerCase()
      : "";
  const message = failure instanceof Error ? failure.message.toLowerCase() : String(failure).toLowerCase();
  if (
    code.includes("permission-denied") ||
    code.includes("invalid-argument") ||
    code.includes("failed-precondition") ||
    code.includes("already-exists") ||
    code.includes("out-of-range") ||
    code.includes("not-found")
  ) {
    return false;
  }
  if (
    code.includes("unavailable") ||
    code.includes("deadline-exceeded") ||
    code.includes("resource-exhausted") ||
    code.includes("internal") ||
    code.includes("aborted") ||
    code.includes("cancelled") ||
    code.includes("unknown") ||
    code.includes("unauthenticated") ||
    code.includes("user-token-expired") ||
    message.includes("offline") ||
    message.includes("network") ||
    message.includes("timeout") ||
    message.includes("failed to fetch")
  ) {
    return true;
  }
  // Treat unknown transport errors conservatively as retryable unless clearly rejected by rules.
  return !message.includes("missing or insufficient permissions");
}

export function isAuthTokenError(failure: unknown): boolean {
  const code =
    failure && typeof failure === "object" && "code" in failure && typeof (failure as { code: unknown }).code === "string"
      ? (failure as { code: string }).code.toLowerCase()
      : "";
  return code.includes("unauthenticated") || code.includes("user-token-expired");
}

function readDurableOutbox(): OutboxEntry[] {
  const raw = localStorage.getItem(outboxKey);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("The saved cloud queue could not be read. Keep the original data and review storage before retrying.");
  const valid = parsed.every(item => {
    if (!item || typeof item !== "object") return false;
    const entry = item as OutboxEntry;
    return (
      typeof entry.key === "string" &&
      validAreas.includes(entry.area) &&
      typeof entry.id === "string" &&
      typeof entry.ownerId === "string" &&
      (entry.op === "delete" || entry.op === "set" && !!entry.payload && typeof entry.payload === "object" && !Array.isArray(entry.payload)) &&
      typeof entry.updatedAt === "string"
    );
  });
  if (!valid) throw new Error("The saved cloud queue contains records that need recovery. No pending data was overwritten.");
  return parsed as OutboxEntry[];
}

// Read-only UI initialization may degrade safely. Mutating callers use the
// strict reader below so a damaged or inaccessible queue cannot be replaced.
export function readOutbox(): OutboxEntry[] {
  try { return readDurableOutbox(); } catch { return []; }
}

export function writeOutbox(entries: OutboxEntry[]): OutboxEntry[] {
  // Never truncate older unacknowledged changes to make space for new ones.
  const ordered = [...entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  try {
    if (ordered.length === 0) localStorage.removeItem(outboxKey);
    else localStorage.setItem(outboxKey, JSON.stringify(ordered));
  } catch {
    throw new Error("Pending changes could not be saved to browser storage. The previous durable queue was not replaced; retain your local records and restore storage access before retrying.");
  }
  return ordered;
}

// The legacy persisted key does not include the owner. Use a composite identity
// when coalescing and acknowledging entries, without rewriting persisted records.
function recordIdentity(entry: OutboxEntry): string {
  return JSON.stringify([entry.ownerId, entry.area, entry.id]);
}

function recordVersion(entry: OutboxEntry): string {
  return JSON.stringify([recordIdentity(entry), entry.key, entry.updatedAt, entry.op, entry.payload ?? null]);
}

export function enqueueOutboxEntries(incoming: OutboxEntry[]): OutboxEntry[] {
  if (!incoming.length) return readOutbox();
  const byKey = new Map(readDurableOutbox().map(item => [recordIdentity(item), item]));
  for (const entry of incoming) {
    const key = recordIdentity(entry);
    const pending = byKey.get(key);
    // An older write may fail after a more recent edit has already entered
    // the queue. A retry must not replace that more recent edit.
    if (pending && pending.updatedAt > entry.updatedAt) continue;
    byKey.set(key, entry);
  }
  return writeOutbox([...byKey.values()]);
}

// Snapshot older queued versions before a direct write starts. A successful
// direct write may supersede them, but never an edit queued after the snapshot.
// Equal timestamps with different payloads are ambiguous; preserve them.
export function captureSupersededOutboxEntries(writes: readonly OutboxEntry[], pending = readDurableOutbox()): OutboxEntry[] {
  const byKey = new Map(writes.map(item => [recordIdentity(item), item]));
  return pending.filter(item => {
    const write = byKey.get(recordIdentity(item));
    return !!write && (item.updatedAt < write.updatedAt || recordVersion(item) === recordVersion(write));
  });
}

export function acknowledgeOutboxEntries(entries: Iterable<OutboxEntry>): OutboxEntry[] {
  const versions = new Set([...entries].map(recordVersion));
  if (versions.size === 0) return readOutbox();
  return writeOutbox(readDurableOutbox().filter(item => !versions.has(recordVersion(item))));
}

export function pendingIdsForOwner(entries: OutboxEntry[], ownerId: string | null) {
  const products = new Map<string, "set" | "delete">();
  const blocks = new Map<string, "set" | "delete">();
  const orders = new Map<string, "set" | "delete">();
  if (!ownerId) return { products, blocks, orders };
  for (const entry of entries) {
    if (entry.ownerId !== ownerId) continue;
    if (entry.area === "products") products.set(entry.id, entry.op);
    else if (entry.area === "inventoryBlocks") blocks.set(entry.id, entry.op);
    else if (entry.area === "orders") orders.set(entry.id, entry.op);
  }
  return { products, blocks, orders };
}
