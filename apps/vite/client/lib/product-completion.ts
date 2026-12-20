import type { Product } from "./rental-store";
import { importFields, matchColumns, type ColumnMapping, type CsvDocument, type ImportField } from "./rental-import";
import { inventoryAttachmentProducts, inventoryImportId, inventorySheet } from "../data/inventory-sheet";

// Source-based preparation, not a language/image generator or an inventory check.
export const preparedHeaders = ["sku", "name", "category", "price", "stock", "description", "dimensions", "image_url", "active", "featured", "left_image_url", "right_image_url", "back_image_url", "price_on_request", "stock_unconfirmed", "availability_on_request", "availability_note", "unit_label"];
export type CompletionSummary = { skus: number; details: number; categories: number; photos: number; pendingPhotos: number; sourceMatched: boolean };
const compact = (text: string) => text.trim().replace(/\s+/g, " ");
const hash = (text: string) => {
  let value = 2166136261;
  for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index), 16777619);
  return (value >>> 0).toString(16).padStart(8, "0").toUpperCase();
};
const normalized = (text: string) => compact(text).toLowerCase();
const allPhotos = (product: Product) => [...new Set([product.image, ...(product.images ?? [])].filter(Boolean))];

export function productCsvCells(product: Product): string[] {
  const photos = allPhotos(product);
  return [product.id, product.name, product.category, product.priceOnRequest ? "" : String(product.price), product.stockUnconfirmed ? "" : String(product.stock), product.description, product.dimensions, photos[0] ?? "", String(product.active), String(!!product.featured), photos[1] ?? "", photos[2] ?? "", photos[3] ?? "", String(!!product.priceOnRequest), String(!!product.stockUnconfirmed), String(!!product.availabilityOnRequest), product.availabilityNote ?? "", product.unitLabel ?? "piece"];
}

const categoryRules: [RegExp, string, string][] = [
  [/candelabra|candle|hurricane|lantern/i, "Candlelight", "Create a considered candlelight arrangement for your event."],
  [/chair|seating|sofa|bench|stool/i, "Seating", "Bring this seating piece into your ceremony or reception layout."],
  [/facade|façade|stage/i, "Stage facades", "Use this piece as part of a coordinated event focal point."],
  [/arch|canopy|pergola/i, "Arches & backdrops", "Frame a ceremony or reception focal point with your chosen styling."],
  [/pedestal|column|plinth/i, "Pedestals", "Give a floral arrangement or event display a defined place in your setting."],
  [/wall|backdrop/i, "Decorative walls", "Define a backdrop for your ceremony, reception or event display."],
  [/tree|blossom|floral|greenery/i, "Trees & florals", "Introduce a botanical accent to your event design."],
  [/sweetheart/i, "Sweetheart Tables", "Create a focal point for your reception seating arrangement."],
  [/linen|tablecloth|napkin/i, "Tables & linens", "Build a coordinated foundation for your event tablescape."],
  [/table/i, "Tables", "Bring this table into a considered reception or event layout."],
  [/goblet|glass|plate|charger|vase/i, "Tabletop & glassware", "Complete your tablescape with a coordinated decorative detail."],
];

function categorize(query: string, categories: string[], score?: (query: string, metadata: string) => number | null) {
  const rule = categoryRules.find(([pattern]) => pattern.test(query));
  if (rule) return categories.find(category => normalized(category) === normalized(rule[1])) ?? rule[1];
  if (score) {
    const ranked = categories.map(category => ({ category, score: score(query, category) ?? 0 })).sort((a, b) => b.score - a.score);
    if (ranked[0]?.score > 0.2 && ranked[0].score - (ranked[1]?.score ?? 0) > 0.04) return ranked[0].category;
  }
  return "Event décor";
}

function sourceMatches(document: CsvDocument, mapping: ColumnMapping) {
  if (mapping.id >= 0 || document.rows.length !== inventorySheet.rows.length) return false;
  return document.rows.every((row, index) => ["name", "stock", "description", "image", "price"].every((key, column) => {
    const field = key as ImportField;
    return normalized(row[mapping[field]] ?? "") === normalized(inventorySheet.rows[index][column] ?? "");
  }));
}

export function completeProductDocument(document: CsvDocument, mapping: ColumnMapping, catalog: Product[], categories: string[], file: string, score?: (query: string, metadata: string) => number | null): { document: CsvDocument; summary: CompletionSummary } {
  const summary: CompletionSummary = { skus: 0, details: 0, categories: 0, photos: 0, pendingPhotos: 0, sourceMatched: false };
  if (mapping.name < 0) throw new Error("Match the product-name column first. JEPA cannot identify an unnamed item.");
  if (document.rows.some(row => row.length > document.headers.length)) throw new Error("The CSV has more values than headers. Quote text containing commas and upload it again; no source values were discarded.");
  if (sourceMatches(document, mapping)) {
    summary.sourceMatched = true;
    const products = inventoryAttachmentProducts.map(template => catalog.find(product => product.id.toLowerCase() === template.id.toLowerCase()) ?? template);
    const provenance: CsvDocument["provenance"] = {};
    const notes: Record<number, string[]> = {};
    products.forEach((product, index) => {
      provenance[index] = product.source;
      notes[index] = ["Matched the complete attached source, not the product name. Existing owner edits and archived records were preserved."];
      if (product.image) summary.photos++; else summary.pendingPhotos++;
    });
    summary.skus = products.length; summary.details = products.length; summary.categories = products.length;
    return { document: { headers: [...preparedHeaders], rows: products.map(productCsvCells), rowNumbers: products.map(product => product.source?.line ?? 0), provenance, preparationNotes: notes }, summary };
  }
  const output: CsvDocument = { headers: [...preparedHeaders], rows: [], rowNumbers: [...document.rowNumbers], provenance: {}, preparationNotes: {} };
  const outputMapping = matchColumns(output.headers);
  const catalogById = new Map(catalog.map(product => [product.id.toLowerCase(), product]));
  document.rows.forEach((cells, index) => {
    const get = (field: ImportField) => (cells[mapping[field]] ?? "").trim();
    const values = Object.fromEntries(importFields.map(field => [field.key, get(field.key)])) as Record<ImportField, string>;
    const editedPhotos = document.photoEdits?.[index];
    if (editedPhotos) ["image", "imageLeft", "imageRight", "imageBack"].forEach((key, photoIndex) => { values[key as ImportField] = editedPhotos[photoIndex] ?? ""; });
    const notes = [...(document.preparationNotes?.[index] ?? [])];
    const signature = [get("name"), get("description"), get("dimensions")].map(normalized).join("|");
    const generated = !get("id");
    if (generated && get("name")) {
      values.id = `CSV-${hash(signature)}`;
      summary.skus++;
      notes.push("Assigned a stable CSV SKU. Download the completed CSV and keep this SKU for later edits; names alone never identify catalog updates.");
    }
    const previous = catalogById.get(values.id.toLowerCase());
    if (generated && previous && (previous.source?.importId !== `csv-${hash(signature)}` || normalized(previous.source?.originalName ?? "") !== normalized(get("name")) || normalized(previous.source?.originalDescription ?? "") !== normalized(get("description")))) throw new Error(`The generated SKU for line ${document.rowNumbers[index]} already exists without matching source provenance. Assign an explicit unique SKU; nothing was changed.`);
    if (generated && !previous && catalog.some(product => normalized(product.name) === normalized(get("name")) || product.source && normalized(product.source.originalName) === normalized(get("name")) && normalized(product.source.originalDescription) === normalized(get("description")))) throw new Error(`Line ${document.rowNumbers[index]} may describe an existing rental. Add its existing SKU to update it, or a new unique SKU for a distinct item. Names alone are not used to merge or duplicate physical inventory.`);
    if (previous) {
      const saved = productCsvCells(previous);
      importFields.forEach(field => { if (!values[field.key]) values[field.key] = saved[outputMapping[field.key]] ?? ""; });
    }
    if (!values.category && values.name) { values.category = categorize(`${values.name} ${values.description}`, categories, score); summary.categories++; notes.push("Category prepared from source wording; review before listing."); }
    if (values.name && (!values.description || !previous && values.description.length < 40)) {
      const context = categoryRules.find(([pattern]) => pattern.test(`${values.name} ${values.description}`))?.[2] ?? "Coordinate this rental piece with your event setting.";
      values.description = `${values.description || `${values.name}.`} ${context} Confirm dimensions, included components and setup requirements with the studio before reserving.`;
      summary.details++;
      notes.push("Editorial copy added from the supplied name/details. Styling suggestions are not specifications or confirmed inclusions.");
    }
    if (!values.dimensions && values.name) {
      const measurements = values.description.match(/\b\d+(?:\.\d+)?(?:\s*[×x]\s*\d+(?:\.\d+)?)*\s*(?:inches|inch|in\.|ft\.?|feet|cm|mm|"|′|″)(?:\s*(?:tall|wide|deep|high))?/gi);
      values.dimensions = measurements?.length ? `${[...new Set(measurements)].join(" · ")} · Other measurements and rental inclusions to confirm` : "Measurements not supplied · Rental inclusions and installation to confirm with the studio";
      summary.details++;
    }
    const rate = values.price.replace(/^\$\s*/, "").replace(/,/g, "").replace(/\s*(?:each|per (?:piece|unit)|\/\s*(?:piece|unit))\s*$/i, "").trim();
    if (rate && /^\d+(?:\.\d{1,2})?$/.test(rate)) values.price = rate;
    else if (values.price) { notes.push(`Original rate needs confirmation: ${values.price}`); values.price = ""; values.priceOnRequest = "true"; }
    if (!values.price || Number(values.price) === 0) values.priceOnRequest = "true";
    if (!/^\d+$/.test(values.stock)) { if (values.stock) notes.push(`Original stock needs confirmation: ${values.stock}`); values.stock = ""; values.stockUnconfirmed = "true"; }
    const sourceText = `${get("name")} ${get("description")} ${get("stock")}`;
    if (!previous && /set of|package|\bor\b|customiz|finish(?:es)?|colors?|colours?/i.test(sourceText)) {
      values.availabilityOnRequest = "true";
      values.availabilityNote ||= "The studio must confirm the chosen configuration, included components and rental-unit allocation before quoting.";
      if (/set of|package/i.test(get("stock"))) { values.stock = ""; values.stockUnconfirmed = "true"; }
    }
    values.active ||= "true";
    values.featured ||= "false";
    values.priceOnRequest ||= "false";
    values.stockUnconfirmed ||= "false";
    values.availabilityOnRequest ||= "false";
    values.unitLabel ||= "piece";
    if (values.image) summary.photos++; else summary.pendingPhotos++;
    output.rows.push(importFields.map(field => values[field.key]));
    output.provenance![index] = previous?.source ?? document.provenance?.[index] ?? { importId: generated ? `csv-${hash(signature)}` : `csv-sku-${values.id}`, file, record: index + 1, line: document.rowNumbers[index], originalName: get("name"), originalDescription: get("description"), originalPrice: get("price"), originalAvailability: get("stock"), reviewNotes: notes };
    if (previous?.source?.importId === inventoryImportId) output.provenance![index] = previous.source;
    output.preparationNotes![index] = [...new Set(notes)];
  });
  output.photoEdits = document.photoEdits;
  return { document: output, summary };
}
