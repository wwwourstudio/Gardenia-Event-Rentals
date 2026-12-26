// Pure offline contract for a future private Inventory Sheet adapter.
// This module never authenticates, fetches, writes, or trusts a workbook as a database.
// Caller must provide independently authenticated tenant/source identity and canonical snapshots.
export const HEADERS = Object.freeze(["SKU", "Revision", "Name", "Category", "Daily rate USD", "Owned quantity", "Description", "Dimensions", "Photo IDs"]);
export const MAX_ROWS = 200;
const keys = ["name", "category", "priceCents", "ownedQuantity", "description", "dimensions", "photoIds"];
const skuOK = x => typeof x === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(x);
const idOK = x => typeof x === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(x);
const revOK = x => typeof x === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(x) && x !== "NEW";
const textOK = (x, max, required = false) => typeof x === "string" && x.length <= max && (!required || !!x.trim()) && !/^\s*[=@+\-]/.test(x) && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(x);
const centsOK = x => x === null || Number.isSafeInteger(x) && x > 0 && x <= 100000000;
const quantityOK = x => x === null || Number.isSafeInteger(x) && x >= 0 && x <= 1000000;
const plain = value => value !== null && typeof value === "object" && !Array.isArray(value);
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const fail = (code, row = undefined) => ({ code, ...(row === undefined ? {} : {row}) });
const copyFields = f => Object.fromEntries(keys.map(key => [key, key === "photoIds" ? [...f[key]] : f[key]]));
function validateFields(f) {
  return plain(f) && textOK(f.name, 180, true) && textOK(f.category, 80, true)
    && !["all", "all rentals", "__proto__", "prototype", "constructor"].includes(f.category.toLowerCase())
    && centsOK(f.priceCents) && quantityOK(f.ownedQuantity)
    && textOK(f.description, 4000) && textOK(f.dimensions, 1000)
    && Array.isArray(f.photoIds) && f.photoIds.length <= 4
    && f.photoIds.every(idOK) && new Set(f.photoIds).size === f.photoIds.length;
}
function sourceOK(a) {
  return plain(a) && idOK(a.ownerUid) && idOK(a.projectId) && idOK(a.spreadsheetId)
    && Number.isSafeInteger(a.tabId) && a.tabId >= 0;
}
function validateRecords(records) {
  if (!Array.isArray(records) || records.length > MAX_ROWS) return null;
  const map = new Map();
  for (const row of records) {
    if (!plain(row) || !skuOK(row.sku) || !revOK(row.revision) || !validateFields(row.fields) || map.has(row.sku.toLowerCase())) return null;
    map.set(row.sku.toLowerCase(), { sku: row.sku, revision: row.revision, fields: copyFields(row.fields) });
  }
  return map;
}
// Google grid must be projected from userEnteredValue (not computed display values).
// Only literal strings/numbers or genuinely empty cells are accepted; formulas fail closed.
function literal(cell) {
  if (cell === null || cell === undefined) return "";
  if (!plain(cell) || Object.keys(cell).length !== 1) throw Error("invalid-cell");
  if (typeof cell.stringValue === "string") return cell.stringValue;
  if (typeof cell.numberValue === "number" && Number.isFinite(cell.numberValue)) return cell.numberValue;
  throw Error("invalid-cell");
}
export function makeInventorySheetExport({ source, current } = {}) {
  if (!sourceOK(source)) return {ready:false, errors:[fail("source-invalid")]};
  const catalog = validateRecords(current);
  if (!catalog) return {ready:false,errors:[fail("catalog-invalid")]};
  const baseline = [...catalog.values()];
  const rows = baseline.map(({sku, revision, fields:f}) => [
    sku, revision, f.name, f.category, f.priceCents === null ? "" : (f.priceCents/100).toFixed(2), f.ownedQuantity ?? "",
    f.description, f.dimensions, f.photoIds.join(",")
  ]);
  return {ready:true, source:{ownerUid:source.ownerUid,projectId:source.projectId,spreadsheetId:source.spreadsheetId,tabId:source.tabId}, baseline, values:[HEADERS.slice(), ...rows], valueInputOption:"RAW"};
}
export function prepareInventorySheetImport({source, binding, baseline, current, grid, approvedPhotos, approvedCategories, minimumOwnedQuantity} = {}) {
  const errors = [], conflicts = [], proposed = [];
  if (!sourceOK(source) || !sourceOK(binding) || !same(
    [source.ownerUid,source.projectId,source.spreadsheetId,source.tabId],
    [binding.ownerUid,binding.projectId,binding.spreadsheetId,binding.tabId]
  )) return {ready:false,errors:[fail("source-mismatch")],conflicts,proposed};
  const base = validateRecords(baseline), now = validateRecords(current);
  if (!base || !now || !Array.isArray(grid) || !Array.isArray(approvedPhotos) || !Array.isArray(approvedCategories)
    || !plain(minimumOwnedQuantity) || grid.length < 1 || grid.length > MAX_ROWS+1) return {ready:false,errors:[fail("snapshot-invalid")],conflicts,proposed};
  try {
    if (!Array.isArray(grid[0]) || !same(grid[0].map(literal), HEADERS)) throw Error("schema");
  } catch {return {ready:false,errors:[fail("schema-invalid")],conflicts,proposed};}
  const seen = new Set();
  const photoMap = new Map();
  for (const photo of approvedPhotos) {
    if (!plain(photo) || photo.ownerUid!==source.ownerUid || photo.projectId!==source.projectId || photo.approved!==true || !idOK(photo.id) || !skuOK(photo.sku)) continue;
    if (photoMap.has(photo.id)) return {ready:false,errors:[fail("photo-manifest-duplicate")],conflicts,proposed};
    photoMap.set(photo.id,photo.sku);
  }
  const categories = new Set(approvedCategories);
  for (let index=1; index<grid.length; index++) {
    const row=index+1; let v;
    try {
      if (!Array.isArray(grid[index]) || grid[index].length>HEADERS.length) throw Error();
      v=Array.from({length:HEADERS.length},(_,i)=>literal(grid[index][i]));
    } catch {errors.push(fail("literal-cells-required",row)); continue;}
    if (v.every(x=>x==="")) continue;
    const [sku, revision,name,category,price,quantity,description,dimensions,photoText]=v;
    if (!skuOK(sku) || !(revision==="NEW" || revOK(revision))) {errors.push(fail("sku-revision-invalid",row));continue;}
    const key=sku.toLowerCase();
    if (seen.has(key)) {errors.push(fail("duplicate-sku",row));continue;}
    seen.add(key);
    const parsePrice = p => p==="" ? null : (typeof p==="number" || typeof p==="string") && /^\d+(?:\.\d{1,2})?$/.test(String(p)) ? Math.round(Number(p)*100) : NaN;
    const parseQuantity = q => q==="" ? null : (typeof q==="number" || typeof q==="string") && /^\d+$/.test(String(q)) ? Number(q) : NaN;
    const fields={name,category,priceCents:parsePrice(price),ownedQuantity:parseQuantity(quantity),description,dimensions,photoIds:typeof photoText==="string" ? (photoText ? photoText.split(",").map(x=>x.trim()) : []) : null};
    if (!validateFields(fields) || !categories.has(category)) {errors.push(fail("field-invalid",row));continue;}
    const before=base.get(key), latest=now.get(key);
    if (before && (before.sku!==sku || before.revision!==revision) || !before && revision!=="NEW") {conflicts.push(fail("sheet-baseline-mismatch",row));continue;}
    if (before && same(fields,before.fields)) continue; // An unchanged sheet never reverses later dashboard edits.
    if ((!before && latest) || (before && (!latest || !same(before,latest)))) {conflicts.push(fail("dashboard-changed",row));continue;}
    if (fields.photoIds.some(id=>photoMap.get(id)!==sku)) {errors.push(fail("photo-not-approved-for-sku",row));continue;}
    if (before && (before.fields.priceCents!==null && fields.priceCents===null || before.fields.ownedQuantity!==null && fields.ownedQuantity===null || before.fields.photoIds.some(id=>!fields.photoIds.includes(id)))) {errors.push(fail("explicit-removal-in-dashboard-required",row));continue;}
    // A null owned quantity is inquiry-only. Never infer free units from owned count.
    if (before && fields.ownedQuantity!==before.fields.ownedQuantity) {
      const floor = Object.hasOwn(minimumOwnedQuantity,sku) ? minimumOwnedQuantity[sku] : null;
      if (!Number.isSafeInteger(floor) || floor<0 || fields.ownedQuantity===null || fields.ownedQuantity<floor) {errors.push(fail("commitment-floor-unqualified",row));continue;}
    }
    proposed.push({sku,expectedRevision:before?.revision??null,kind:before?"patch":"create-draft",fields:copyFields(fields)});
  }
  if (errors.length || conflicts.length) return {ready:false,errors,conflicts,proposed:[]};
  // This exact snapshot is only a consistency gate; the server must authenticate approval.
  const snapshot=JSON.stringify({binding:{ownerUid:binding.ownerUid,projectId:binding.projectId,spreadsheetId:binding.spreadsheetId,tabId:binding.tabId},proposed});
  return {ready:true,errors,conflicts,proposed,snapshot};
}
// Runtime must recompute against fresh workbook/catalog/commitments and apply
// in a Firestore transaction with expected revisions and an idempotency ledger.
export function confirmInventorySheetImport(plan, approval) {
  if (!plan?.ready || !plan.proposed?.length || !approval || approval.confirmed!==true || approval.snapshot!==plan.snapshot) return {ready:false,reason:"matching-owner-approval-required"};
  try {
    const parsed=JSON.parse(plan.snapshot);
    if (!sourceOK(parsed.binding) || !same(parsed.proposed,plan.proposed)) throw Error();
    return {ready:true,changes:parsed.proposed};
  } catch {return {ready:false,reason:"snapshot-invalid"};}
}
