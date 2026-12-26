/**
 * Owner/deployment persistence contract (offline foundation only).
 * Not a production authentication boundary. The caller must derive current
 * scope from the selected qualified deployment and the live SDK Auth session,
 * not from localStorage or submitted form strings. Existing preview is untouched.
 * No reads, writes, moves, deletions, or auto-import of legacy global values.
 */
const legacyKeys = Object.freeze({
  clients: "gardenia-studio-clients-v1",
  messages: "gardenia-studio-messages-v1",
  quotes: "gardenia-quote-requests-v1",
  products: "gardenia-products-v1",
  holds: "gardenia-inventory-blocks-v1",
  orders: "gardenia-orders-v1",
  settings: "gardenia-settings-v1",
  connections: "gardenia-connections-v1",
  categories: "gardenia-rental-categories-v1",
  notifications: "gardenia-notifications-v1",
  outbox: "gardenia-cloud-outbox-v1",
});
const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const project = value => typeof value === "string" && /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(value);
const database = value => value === "(default)" || (typeof value === "string" && /^[a-z][a-z0-9-]{2,62}$/.test(value));
const areas = Object.freeze(Object.keys(legacyKeys));

function scopeTuple(value) {
  if (!value || value.verified !== true || !id(value.deploymentId)
    || !id(value.sessionEpoch) || !project(value.projectId) || !database(value.databaseId) || !id(value.ownerUid)) {
    throw new Error("Qualified current owner storage identity required.");
  }
  return JSON.stringify([value.deploymentId, value.projectId, value.databaseId, value.ownerUid]);
}
function requireArea(area) {
  if (typeof area !== "string" || (!Object.hasOwn(legacyKeys, area) && area !== "offlineInventoryQuoteWorkspace")) throw new Error("Unknown owner storage area.");
}

/**
 * Capture one qualified scope. Re-check it on every operation so an instance
 * holding an old owner or project scope cannot read or write after switching.
 * currentScope must reflect verified live identity; it may return null when
 * signed out. Storage exceptions propagate, never simulate a successful save.
 */
export function createOwnerPersistence({ storage, currentScope }) {
  if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function" || typeof storage.key !== "function" || typeof currentScope !== "function") throw new Error("Owner persistence storage is unavailable.");
  const initial = currentScope();
  const tuple = scopeTuple(initial);
  const sessionEpoch = initial.sessionEpoch;
  let revoked = false;
  function ensureCurrent() {
    if (revoked) throw new Error("Owner storage handle revoked. Reopen under the current verified owner.");
    const active = currentScope();
    try {
      if (scopeTuple(active) !== tuple || active.sessionEpoch !== sessionEpoch) throw new Error("Owner storage scope changed. Reopen under the current verified owner.");
    } catch (error) {
      revoked = true;
      throw error;
    }
  }
  function scopedKey(area) {
    requireArea(area);
    ensureCurrent();
    return "gardenia-owner-scope-v1:" + tuple + ":" + area;
  }
  return Object.freeze({
    read(area) {
      return storage.getItem(scopedKey(area)); // null means absent only
    },
    write(area, serialized) {
      if (typeof serialized !== "string") throw new Error("Serialize an owner record before writing.");
      storage.setItem(scopedKey(area), serialized);
    },
    legacyQuarantineStatus() {
      ensureCurrent();
      // Enumerate key names only; do not load their values. Report names of
      // logical areas requiring separate reviewed recovery, not record data.
      const presentKeys = new Set();
      for (let i = 0; i < storage.length; i++) presentKeys.add(storage.key(i));
      ensureCurrent();
      return Object.freeze(areas.filter(area => presentKeys.has(legacyKeys[area])));
    },
  });
}
