import type { InventoryBlock, Order, Product } from "./rental-store";
import { photographKey } from "./photograph-key";
import { peakCommitment } from "./product-workflow";

export const IMPORT_LIMIT = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 2000;
export const importFields = [
  { key: "id", label: "SKU / product ID", aliases: ["sku", "id", "productid", "itemid", "productsku", "itemsku"] },
  { key: "name", label: "Product name", aliases: ["name", "product", "productname", "item", "itemname", "title"] },
  { key: "category", label: "Category", aliases: ["category", "collection", "productcategory", "type"] },
  { key: "price", label: "Daily rate (USD)", aliases: ["price", "rate", "dailyrate", "rentalprice", "rentalrate", "basedailyrateusd", "priceusd"] },
  { key: "stock", label: "Total stock", aliases: ["stock", "totalstock", "quantity", "qty", "inventory", "totalquantity", "availability"] },
  { key: "description", label: "Description", aliases: ["description", "details", "productdescription"] },
  { key: "dimensions", label: "Dimensions / terms", aliases: ["dimensions", "size", "dimensionsterms", "rentaldetails"] },
  { key: "image", label: "Front / cover image", aliases: ["image", "images", "imageurl", "mainimageurl", "photo", "photourl", "frontimageurl"] },
  { key: "active", label: "Storefront status", aliases: ["active", "visibility", "status", "published", "storefrontstatus"] },
  { key: "featured", label: "Featured", aliases: ["featured", "isfeatured"] },
  { key: "imageLeft", label: "Left image", aliases: ["leftimageurl", "imageleft"] },
  { key: "imageRight", label: "Right image", aliases: ["rightimageurl", "imageright"] },
  { key: "imageBack", label: "Back image", aliases: ["backimageurl", "imageback"] },
  { key: "priceOnRequest", label: "Price on request", aliases: ["priceonrequest"] },
  { key: "stockUnconfirmed", label: "Stock unconfirmed", aliases: ["stockunconfirmed"] },
  { key: "availabilityOnRequest", label: "Studio allocation required", aliases: ["availabilityonrequest"] },
  { key: "availabilityNote", label: "Availability note", aliases: ["availabilitynote"] },
  { key: "unitLabel", label: "Rental unit", aliases: ["unitlabel", "rentalunit"] },
] as const;
export type ImportField = typeof importFields[number]["key"];
export type ColumnMapping = Record<ImportField, number>;
export type CsvDocument = { headers: string[]; rows: string[][]; rowNumbers: number[]; provenance?: Record<number, Product["source"]>; preparationNotes?: Record<number, string[]>; photoEdits?: Record<number, string[]> };
export type ImportRow = { row: number; id: string; product?: Product; previous?: Product; action: "Create" | "Update" | "Unchanged" | "Fix row"; changes: string[]; errors: string[]; warnings: string[] };
export const normalizeHeader = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
export function matchColumns(headers: string[]): ColumnMapping {
  return Object.fromEntries(importFields.map(field => [field.key, headers.findIndex(header => (field.aliases as readonly string[]).includes(normalizeHeader(header)))])) as ColumnMapping;
}

// RFC 4180-style quoted fields, including escaped quotes and multiline prose.
export function parseProductCsv(text: string): CsvDocument {
  if (new Blob([text]).size > IMPORT_LIMIT) throw new Error("Choose a CSV smaller than 5 MB.");
  const source = text.replace(/^\uFEFF/, "");
  const records: { values: string[]; row: number }[] = [];
  let values: string[] = [], value = "", quoted = false, closed = false, line = 1, rowStart = 1;
  const field = () => { values.push(value.trim()); value = ""; closed = false; if (values.length > 100) throw new Error("The CSV has more than 100 columns. Export only the product worksheet."); };
  const record = () => { field(); if (values.some(Boolean)) records.push({ values, row: rowStart }); values = []; if (records.length > MAX_IMPORT_ROWS + 10) throw new Error("Import up to 2,000 products at a time."); };
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (quoted) {
      if (char === '"') { if (source[index + 1] === '"') { value += '"'; index++; } else { quoted = false; closed = true; } }
      else { value += char; if (char === "\n") line++; }
      continue;
    }
    if (char === '"') { if (value.trim() || closed) throw new Error(`Unexpected quote near line ${line}. Export the worksheet as CSV again.`); quoted = true; value = ""; }
    else if (char === ",") field();
    else if (char === "\n" || char === "\r") { record(); if (char === "\r" && source[index + 1] === "\n") index++; line++; rowStart = line; }
    else if (closed && char.trim()) throw new Error(`Unexpected text after a quoted field near line ${line}.`);
    else if (!closed) value += char;
  }
  if (quoted) throw new Error("An opening quote has no closing quote. Re-export the sheet as a comma-separated CSV.");
  if (value || values.length || closed) record();
  if (records.length < 2) throw new Error("Include a header row and at least one product row. Use the blank template to get started.");
  // Also accept older Gardenia exports with a short inventory-summary preamble.
  const detected = records.slice(0, 8).findIndex(record => {
    const mapping = matchColumns(record.values);
    return (mapping.id >= 0 || mapping.name >= 0) && Object.values(mapping).filter(column => column >= 0).length >= 3;
  });
  const headerIndex = Math.max(0, detected);
  const headers = records[headerIndex].values;
  if (headers.length < 2) throw new Error("Use comma-separated CSV, not a PDF, workbook, or semicolon-separated file.");
  const body = records.slice(headerIndex + 1);
  if (body.length > MAX_IMPORT_ROWS) throw new Error("Import up to 2,000 products at a time.");
  return { headers, rows: body.map(record => record.values), rowNumbers: body.map(record => record.row) };
}

const boolValue = (value: string): boolean | null => {
  if (["true", "yes", "1", "active", "published"].includes(value.toLowerCase())) return true;
  if (["false", "no", "0", "archived", "draft", "inactive"].includes(value.toLowerCase())) return false;
  return null;
};
export function reviewProductImport(document: CsvDocument, mapping: ColumnMapping, products: Product[], categoryOverrides: Record<number, string> = {}, locationFor?: (source: string) => string | undefined, commitments?: { orders: Order[]; blocks: InventoryBlock[]; today: string }): ImportRow[] {
  const skuCounts = new Map<string, number>();
  const catalog = new Map(products.map(product => [product.id.toLowerCase(), product]));
  const catalogCounts = new Map<string, number>();
  products.forEach(product => catalogCounts.set(product.id.toLowerCase(), (catalogCounts.get(product.id.toLowerCase()) ?? 0) + 1));
  document.rows.forEach(row => { const id = (row[mapping.id] ?? "").trim().toLowerCase(); if (id) skuCounts.set(id, (skuCounts.get(id) ?? 0) + 1); });
  const reviewed = document.rows.map((cells, index): ImportRow => {
    const get = (key: ImportField) => (cells[mapping[key]] ?? "").trim();
    const suppliedId = get("id");
    const previous = catalog.get(suppliedId.toLowerCase());
    const id = previous?.id ?? suppliedId;
    const next: Product = previous ? { ...previous } : { id, name: "", category: "", price: 0, stock: 0, image: "", description: "", dimensions: "", active: false, featured: false };
    const errors: string[] = [], warnings: string[] = [...(document.preparationNotes?.[index] ?? [])];
    if (document.provenance?.[index]) next.source = document.provenance[index];
    if (!id || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(id)) errors.push("Use a unique SKU: 1–80 letters, numbers, dots, dashes or underscores.");
    if ((skuCounts.get(id.toLowerCase()) ?? 0) > 1) errors.push("Duplicate SKU in this file. Keep one row per product.");
    if ((catalogCounts.get(id.toLowerCase()) ?? 0) > 1) errors.push("This SKU matches multiple catalog records. Resolve the duplicate IDs in the product library first.");
    if (cells.length > document.headers.length) errors.push("More values than headers. Quote any text containing commas.");
    for (const key of ["name", "category", "description", "dimensions", "availabilityNote", "unitLabel"] as const) if (get(key)) next[key] = get(key);
    if ((next.availabilityNote?.length ?? 0) > 600) errors.push("Keep the public availability note within 600 characters.");
    if (Object.prototype.hasOwnProperty.call(categoryOverrides, index)) next.category = categoryOverrides[index];
    if (!next.name) errors.push("A product name is required for a new SKU.");
    if (next.name.length > 180) errors.push("Product name must be 180 characters or fewer.");
    if (!next.category || next.category.length > 80 || ["all", "all rentals", "__proto__", "prototype", "constructor"].includes(next.category.toLowerCase())) errors.push("Provide a valid category, up to 80 characters.");
    for (const key of ["price", "stock"] as const) {
      const raw = get(key);
      if (!raw && !previous) {
        if (key === "price") next.priceOnRequest = true;
        else next.stockUnconfirmed = true;
        warnings.push(key === "price" ? "Rate missing: Price on request; excluded from automated quotes." : "Stock missing: inquiry only until rental-unit quantity is confirmed.");
        continue;
      }
      if (!raw) continue;
      const cleaned = key === "price" ? raw.replace(/^\$/, "").replace(/,/g, "") : raw;
      const numeric = Number(cleaned);
      if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned) || !Number.isSafeInteger(Math.round(numeric * 100)) || numeric < 0 || (key === "stock" && (!Number.isSafeInteger(numeric) || numeric > 1000000))) errors.push(key === "price" ? "Rate must be a non-negative USD amount within the supported currency range, with at most two decimals." : "Stock must be a whole number from 0 to 1,000,000.");
      else next[key] = numeric;
    }
    if (next.price === 0) { next.priceOnRequest = true; warnings.push("A $0 placeholder is Price on request, never a free rental."); }
    for (const key of ["priceOnRequest", "stockUnconfirmed", "availabilityOnRequest"] as const) if (get(key)) {
      const value = boolValue(get(key));
      if (value === null) errors.push(`${key}: use true or false.`);
      // A spreadsheet cannot silently clear a previously reviewed safeguard.
      else next[key] = next[key] === true || previous?.[key] === true || value;
    }
    if (previous?.priceOnRequest || previous?.stockUnconfirmed || previous?.availabilityOnRequest) warnings.push("Existing inquiry safeguards stay enabled. Review confirmed pricing, stock and allocation in the product editor before clearing them.");
    if (previous && commitments && next.stock < previous.stock) {
      const peak = peakCommitment(previous, commitments.orders, commitments.blocks, commitments.today);
      if (peak.needsReview) errors.push("Saved reservations or holds need recovery before stock can be reduced. Keep this review open and resolve the affected records first.");
      if (next.stock < peak.quantity) errors.push(`Stock cannot fall below ${peak.quantity} units committed on ${peak.date}. Release bookings or holds in the Inventory Calendar first.`);
    }
    for (const key of ["active", "featured"] as const) if (get(key)) {
      const value = boolValue(get(key));
      if (value === null) errors.push(`${key === "active" ? "Status" : "Featured"}: use true / false, yes / no, or active / archived.`);
      else next[key] = value;
    }
    const photoKeys = ["image", "imageLeft", "imageRight", "imageBack"] as const;
    const oldPhotos = [...new Set([previous?.image, ...(previous?.images ?? [])].filter((image): image is string => !!image))];
    const photos = [...oldPhotos];
    photoKeys.forEach((key, photoIndex) => {
      if (mapping[key] < 0) return;
      const value = get(key);
      if (!value) return; // Blank cells never remove existing photography.
      if (!oldPhotos.includes(value) && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)) {
        try { const url = new URL(value); if (url.protocol !== "https:" || url.username || url.password) throw new Error(); }
        catch { errors.push("Images must be public HTTPS URLs without credentials, or uploaded JPG, PNG or WebP photos."); return; }
      }
      photos[photoIndex] = value;
    });
    const editedPhotos = document.photoEdits?.[index];
    const finalPhotos = editedPhotos ?? photos;
    if (editedPhotos || finalPhotos.filter(Boolean).length) { next.images = [...new Set(finalPhotos.filter(Boolean))]; next.image = next.images[0] ?? ""; }
    for (const photo of [next.image, ...(next.images ?? [])].filter(Boolean)) {
      const existingPhoto = oldPhotos.some(image => photographKey(image) === photographKey(photo));
      if (!existingPhoto && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)) {
        try { const url = new URL(photo); if (url.protocol !== "https:" || url.username || url.password) throw new Error(); }
        catch { errors.push("Use public HTTPS images without credentials, or uploaded photos."); }
      }
      if (!existingPhoto && locationFor?.(photo)) errors.push("This photograph already has a home on the website. Use a unique product photo.");
    }
    if (!next.image) warnings.push("No photo. Add authorized product photography before publishing.");
    if (!next.description) warnings.push("Description is empty.");
    if (!next.dimensions) warnings.push("Dimensions / rental terms are empty.");
    if (!previous && !get("active")) warnings.push("New product will be archived until you publish it.");
    const productFields = ["name", "category", "price", "stock", "description", "dimensions", "image", "images", "active", "featured", "availabilityOnRequest", "availabilityNote", "unitLabel"] as const;
    const comparable = (product: Product, key: typeof productFields[number]) => key === "featured" || key === "availabilityOnRequest" ? !!product[key] : key === "images" ? [...new Set([product.image, ...(product.images ?? [])].filter(Boolean))] : product[key];
    const changes: string[] = productFields.filter(key => previous ? JSON.stringify(comparable(previous, key)) !== JSON.stringify(comparable(next, key)) : !!next[key]).map(key => importFields.find(field => field.key === key)?.label ?? "Additional photography");
    if (previous && !!previous.priceOnRequest !== !!next.priceOnRequest) changes.push("Price-on-request safeguard");
    if (previous && !!previous.stockUnconfirmed !== !!next.stockUnconfirmed) changes.push("Unconfirmed-stock safeguard");
    return { row: document.rowNumbers[index], id, previous, product: next, changes, errors, warnings, action: errors.length ? "Fix row" : !previous ? "Create" : changes.length ? "Update" : "Unchanged" };
  });
  const imageOwners = new Map<string, Set<string>>();
  const addPhoto = (image: string, id: string) => { if (!image) return; const key = photographKey(image); const owners = imageOwners.get(key) ?? new Set<string>(); owners.add(id.toLowerCase()); imageOwners.set(key, owners); };
  products.forEach(product => [product.image, ...(product.images ?? [])].forEach(image => addPhoto(image, product.id)));
  reviewed.forEach(row => { if (row.product) [row.product.image, ...(row.product.images ?? [])].forEach(image => addPhoto(image, row.product!.id)); });
  reviewed.forEach(row => {
    if (row.product && [row.product.image, ...(row.product.images ?? [])].some(image => image && (imageOwners.get(photographKey(image))?.size ?? 0) > 1)) {
      row.errors.push("This image is assigned to another rental product. Use unique authorized photography."); row.action = "Fix row";
    }
  });
  return reviewed;
}

export function googleSheetCsvUrl(input: string): string {
  let url: URL;
  try { url = new URL(input); } catch { throw new Error("Paste a Google Sheets sharing link or published CSV link."); }
  if (url.protocol !== "https:" || url.hostname !== "docs.google.com" || url.username || url.password) throw new Error("Use an HTTPS docs.google.com spreadsheet link. No account credentials are needed.");
  const published = url.pathname.match(/^\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)\/pub\/?$/);
  const sheet = url.pathname.match(/^\/spreadsheets\/d\/([a-zA-Z0-9_-]+)(?:\/(?:edit|export|view|pub))?\/?$/);
  if (!published && !sheet) throw new Error("Use the spreadsheet link, not a Google Drive folder link.");
  const gid = url.searchParams.get("gid") ?? new URLSearchParams(url.hash.slice(1)).get("gid");
  if (gid && !/^\d+$/.test(gid)) throw new Error("The worksheet ID (gid) must contain only numbers.");
  const output = new URL(published ? `https://docs.google.com/spreadsheets/d/e/${published[1]}/pub` : `https://docs.google.com/spreadsheets/d/${sheet![1]}/export`);
  output.searchParams.set(published ? "output" : "format", "csv");
  if (gid) output.searchParams.set("gid", gid);
  return output.href;
}

export async function fetchSheetCsv(url: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(googleSheetCsvUrl(url), { signal, credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" });
  if (!response.ok || response.headers.get("content-type")?.includes("text/html")) throw new Error("This worksheet is not readable as CSV. Keep confidential sheets private; download the product worksheet as CSV and upload it here instead.");
  if (Number(response.headers.get("content-length")) > IMPORT_LIMIT) throw new Error("The sheet is larger than 5 MB. Export a smaller product worksheet.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("The sheet could not be read. Download its CSV and upload it instead.");
  const chunks: Uint8Array[] = []; let bytes = 0;
  try { while (true) { const { done, value } = await reader.read(); if (done) break; bytes += value.byteLength; if (bytes > IMPORT_LIMIT) { await reader.cancel(); throw new Error("The sheet is larger than 5 MB."); } chunks.push(value); } }
  finally { reader.releaseLock(); }
  const merged = new Uint8Array(bytes); let offset = 0;
  chunks.forEach(chunk => { merged.set(chunk, offset); offset += chunk.byteLength; });
  const text = new TextDecoder("utf-8", { fatal: true }).decode(merged);
  if (/^\s*</.test(text)) throw new Error("Google returned a sign-in page, not CSV. Keep private sheets private and upload a downloaded CSV instead.");
  return text;
}
