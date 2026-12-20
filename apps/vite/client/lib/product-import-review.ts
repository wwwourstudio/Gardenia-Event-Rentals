import type { ImportRow } from "./rental-import";
import { productReadiness } from "./product-readiness";

export type ImportReviewFilter = "all" | "attention" | "ready" | "errors" | "inquiry" | "photos" | "views" | "category" | "details" | "create" | "update" | "unchanged" | "selected";
const normalize = (value: string) => value.trim().toLowerCase();

// Review cues only. Import validation and operational stock checks remain authoritative.
export function importReadiness(row: ImportRow, categories: string[]) {
  const facts = productReadiness(row.product);
  const category = normalize(row.product?.category ?? "");
  const categoryReview = !category || ["event décor", "event decor"].includes(category) || !categories.some(value => normalize(value) === category);
  const eligible = !row.errors.length && row.action !== "Unchanged";
  const complete = eligible && facts.details && !categoryReview && facts.photos.length > 0 && !facts.inquiry;
  const attention = row.errors.length > 0 || !facts.details || categoryReview || !facts.photos.length || facts.inquiry;
  const label = row.errors.length ? "Blocked" : row.action === "Unchanged" ? "Unchanged" : !facts.details ? "Review details" : categoryReview ? "Review category" : !facts.photos.length ? "Photo pending" : facts.inquiry ? "Inquiry only" : "Ready to approve";
  return { ...facts, categoryReview, eligible, complete, attention, label };
}

export function matchesImportFilter(row: ImportRow, filter: ImportReviewFilter, categories: string[], selected: boolean) {
  const state = importReadiness(row, categories);
  switch (filter) {
    case "attention": return state.attention && row.action !== "Unchanged";
    case "ready": return state.complete;
    case "errors": return row.errors.length > 0;
    case "inquiry": return !!row.product && state.inquiry;
    case "photos": return !state.photos.length;
    case "views": return state.photos.length < 4;
    case "category": return state.categoryReview;
    case "details": return !state.details;
    case "selected": return selected;
    case "create": return row.action === "Create";
    case "update": return row.action === "Update";
    case "unchanged": return row.action === "Unchanged";
    default: return true;
  }
}

export function photoBriefCells(row: ImportRow): string[] {
  const product = row.product;
  const photos = productReadiness(product).photos;
  return [row.id, product?.name ?? "", product?.category ?? "", product?.description ?? "", product?.dimensions ?? "", String(photos.length), ...[0, 1, 2, 3].map(index => photos[index]?.startsWith("data:") ? "Uploaded in this browser; supply original file separately" : photos[index] ?? ""), "Manual handoff — image generation is not connected", "Use authorized references of this exact item. Light gray background, neutral studio lighting, consistent scale. Prepare front, left, right and back views only where the source supports them. Preserve shape, finish, color and details. Request additional reference photographs for unseen sides; do not invent them. Owner must verify item, view and usage rights before upload."];
}

export const photoBriefHeaders = ["SKU", "Product", "Category", "Description", "Source measurements / notes", "Supplied image count (views unverified)", "Reference 1", "Reference 2", "Reference 3", "Reference 4", "Workflow", "Editing brief"];
