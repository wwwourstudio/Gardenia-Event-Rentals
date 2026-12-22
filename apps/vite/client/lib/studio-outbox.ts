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
const maxOutboxEntries = 250;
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

export function readOutbox(): OutboxEntry[] {
  try {
    const raw = localStorage.getItem(outboxKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is OutboxEntry => {
      if (!item || typeof item !== "object") return false;
      const entry = item as OutboxEntry;
      return (
        typeof entry.key === "string" &&
        validAreas.includes(entry.area) &&
        typeof entry.id === "string" &&
        typeof entry.ownerId === "string" &&
        (entry.op === "set" || entry.op === "delete") &&
        typeof entry.updatedAt === "string"
      );
    });
  } catch {
    return [];
  }
}

export function writeOutbox(entries: OutboxEntry[]): OutboxEntry[] {
  const trimmed = entries
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, maxOutboxEntries);
  try {
    if (trimmed.length === 0) localStorage.removeItem(outboxKey);
    else localStorage.setItem(outboxKey, JSON.stringify(trimmed));
  } catch {
    /* Storage full/restricted; caller keeps state in memory. */
  }
  return trimmed;
}

export function enqueueOutboxEntries(incoming: OutboxEntry[]): OutboxEntry[] {
  if (!incoming.length) return readOutbox();
  const byKey = new Map(readOutbox().map(item => [item.key, item]));
  for (const entry of incoming) {
    byKey.set(entry.key, entry);
  }
  return writeOutbox([...byKey.values()]);
}

export function removeOutboxKeys(keys: Iterable<string>): OutboxEntry[] {
  const removeSet = new Set(keys);
  if (removeSet.size === 0) return readOutbox();
  return writeOutbox(readOutbox().filter(item => !removeSet.has(item.key)));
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
