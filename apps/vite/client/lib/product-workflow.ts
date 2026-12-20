import type { InventoryBlock, Order, Product } from "./rental-store";
import { inventoryUsage } from "./inventory-calendar";
import { allocationStart } from "./inventory-allocation";

export type StockFilter = "all" | "available" | "partial" | "unavailable" | "conflict" | "missing-photo" | "zero-stock";
export type ProductVisibility = "all" | "active" | "archived" | "attention";

export const stockLabels: Record<StockFilter, string> = {
  all: "All inventory", available: "Has available units", partial: "Limited availability",
  unavailable: "Fully committed", conflict: "Inventory conflict", "missing-photo": "Missing photo", "zero-stock": "No inventory set",
};

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function matchesProduct(product: Product, query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const text = normalize(`${product.name} ${product.id} ${product.category} ${product.description} ${product.dimensions}`);
  return terms.every(term => text.includes(term));
}

export type ProductUsage = ReturnType<typeof inventoryUsage>;
export function stockCondition(product: Product, usage: ProductUsage): "available" | "partial" | "unavailable" | "conflict" | "zero-stock" {
  if (usage.needsReview || usage.excess > 0) return "conflict";
  if (!product.stock) return "zero-stock";
  if (!usage.remaining) return "unavailable";
  return usage.remaining < product.stock ? "partial" : "available";
}
export function matchesStock(product: Product, usage: ProductUsage, filter: StockFilter) {
  if (filter === "all") return true;
  if (filter === "missing-photo") return !product.image.trim();
  if (filter === "available") return !usage.needsReview && usage.remaining > 0;
  if (filter === "zero-stock") return product.stock === 0;
  return stockCondition(product, usage) === filter;
}

// Commitments increase at an allocation boundary or a hold's start date.
// Inspect those boundaries instead of expanding potentially multi-year holds.
export function peakCommitment(product: Product, orders: Order[], blocks: InventoryBlock[], today: string) {
  const dates = new Set([today,
    ...orders.filter(order => order.lines?.some(line => line?.productId === product.id)).map(order => allocationStart(order, today)).filter((date): date is string => date !== null && date >= today),
    ...blocks.filter(block => block.productId === product.id && block.end >= today).map(block => block.start < today ? today : block.start),
  ]);
  return [...dates].sort().reduce((peak, date) => {
    const usage = inventoryUsage(product, date, orders, blocks, today);
    const quantity = usage.booked + usage.blocked;
    const needsReview = peak.needsReview || usage.needsReview;
    return quantity > peak.quantity ? { quantity, date, needsReview } : { ...peak, needsReview };
  }, { quantity: 0, date: today, needsReview: false });
}
