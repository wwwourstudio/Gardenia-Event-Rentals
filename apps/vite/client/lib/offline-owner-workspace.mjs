/**
 * Offline synthetic owner inventory/quote transaction reference.
 * Not wired into the application. No Firebase, browser globals or network.
 * Construct only with the #29 owner persistence adapter using mock storage.
 * One serialized state write commits records and pending queue together.
 * No stock reservation, booking, email, payment, upload or cloud delivery.
 * Single-writer/synchronous reference: cross-tab transactions require
 * transactional IndexedDB or another independently qualified mechanism.
 */
const area = "offlineInventoryQuoteWorkspace";
const validId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0 && value <= 1000000;
const positive = value => count(value) && value > 0;
const revision = value => Number.isSafeInteger(value) && value >= 0;
const positiveRevision = value => revision(value) && value > 0;
const exact = (object, keys) => object && typeof object === "object" && !Array.isArray(object) && Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object,key));
const recordValid = (kind, value) => kind === "inventory"
  ? exact(value,["id","label","quantity"]) && validId(value.id) && typeof value.label === "string" && value.label.trim() === value.label && value.label.length >= 1 && value.label.length <= 100 && count(value.quantity)
  : kind === "quote" && exact(value,["id","productId","quantity"]) && validId(value.id) && validId(value.productId) && positive(value.quantity);

function blank() { return {version:0, inventory:[], quotes:[], pending:[]}; }
function validState(state) {
  if (!exact(state,["version","inventory","quotes","pending"]) || !revision(state.version)
    || !Array.isArray(state.inventory) || !Array.isArray(state.quotes) || !Array.isArray(state.pending)) return false;
  const records = new Map();
  for (const [kind, list] of [["inventory",state.inventory],["quote",state.quotes]]) {
    for (const entry of list) {
      if (!exact(entry,["value","revision"]) || !recordValid(kind,entry.value) || !positiveRevision(entry.revision) || entry.revision > state.version) return false;
      const key = kind+":"+entry.value.id;
      if (records.has(key)) return false;
      records.set(key,entry);
    }
  }
  if (state.quotes.some(entry=>!records.has("inventory:"+entry.value.productId))) return false;
  const keys = new Set(), ids = new Set();
  for (const entry of state.pending) {
    if (!exact(entry,["kind","id","revision","operationId"]) || !validId(entry.operationId) || !validId(entry.id)
      || !["inventory","quote"].includes(entry.kind) || !positiveRevision(entry.revision)) return false;
    const key = entry.kind+":"+entry.id, record = records.get(key);
    if (!record || record.revision !== entry.revision || keys.has(key) || ids.has(entry.operationId)) return false;
    keys.add(key); ids.add(entry.operationId);
  }
  return true;
}
function present(state) { return structuredClone(state); }

/** 
 * openOfflineOwnerWorkspace takes only a scoped persistence adapter.
 * The harness never passes real localStorage or Firebase. Synthetic
 * acknowledgements are explicit test receipts, not provider success.
 */
export function openOfflineOwnerWorkspace(persistence) {
  if (!persistence || typeof persistence.read !== "function" || typeof persistence.write !== "function") throw new Error("Scoped owner persistence required.");
  function read() {
    const raw = persistence.read(area);
    if (raw === null) return blank();
    let state;
    try { state = JSON.parse(raw); } catch { throw new Error("Stored workspace cannot be read; retain it for recovery."); }
    if (!validState(state)) throw new Error("Stored workspace is invalid; retain it for recovery.");
    return state;
  }
  function commit(state) {
    if (!validState(state)) throw new Error("Invalid workspace transaction; nothing was saved.");
    persistence.write(area, JSON.stringify(state));
    return present(state);
  }
  return Object.freeze({
    snapshot() { return present(read()); },
    save({expectedVersion, inventory=[], quotes=[]}={}) {
      const state = read();
      if (!revision(expectedVersion) || state.version !== expectedVersion) throw new Error("Workspace changed; reload before saving.");
      if (!Array.isArray(inventory) || !Array.isArray(quotes) || inventory.length+quotes.length < 1 || inventory.length+quotes.length > 100) throw new Error("Provide one bounded batch of changes.");
      const nextVersion = state.version+1;
      if (!positiveRevision(nextVersion)) throw new Error("Workspace revision exhausted.");
      const touched = new Set();
      for (const [kind, changes, list] of [["inventory",inventory,state.inventory],["quote",quotes,state.quotes]]) {
        for (const value of changes) {
          if (!recordValid(kind,value)) throw new Error("Invalid synthetic record.");
          const key = kind+":"+value.id;
          if (touched.has(key)) throw new Error("Duplicate record in one batch.");
          touched.add(key);
          const record = {value:structuredClone(value),revision:nextVersion}, index = list.findIndex(entry=>entry.value.id===value.id);
          if(index<0) list.push(record); else list[index]=record;
          state.pending = state.pending.filter(entry=>entry.kind!==kind || entry.id!==value.id);
          state.pending.push({kind,id:value.id,revision:nextVersion,operationId:crypto.randomUUID()});
        }
      }
      state.version=nextVersion;
      // Validate relations after the whole batch; quote references cannot be orphaned.
      return commit(state);
    },
    acknowledgeSynthetic(receipt) {
      const state = read();
      if (!exact(receipt,["synthetic","kind","id","revision","operationId"]) || receipt.synthetic !== true
        || !["inventory","quote"].includes(receipt.kind) || !validId(receipt.id) || !positiveRevision(receipt.revision) || !validId(receipt.operationId)) throw new Error("Exact synthetic receipt required.");
      const pending = state.pending.find(entry=>entry.kind===receipt.kind && entry.id===receipt.id && entry.revision===receipt.revision && entry.operationId===receipt.operationId);
      if(!pending) return {acknowledged:false,state:present(state)};
      // Acknowledge only the matching queue revision. The business record is preserved.
      state.pending = state.pending.filter(entry=>entry!==pending);
      state.version++;
      if (!revision(state.version)) throw new Error("Workspace revision exhausted.");
      return {acknowledged:true,state:commit(state)};
    },
  });
}
