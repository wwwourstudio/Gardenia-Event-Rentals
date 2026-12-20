import type { PaymentRule, Product } from "./rental-store";

export function rentalPriceLabel(product: Product, value = product.price): string {
  if (!hasRentalPrice(product)) return "Price on request";
  return currencyCents(value) !== null && value > 0 ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value) : "Pricing needs review";
}

export const hasRentalPrice = (product: Product) => (product.priceOnRequest === undefined || product.priceOnRequest === false) && currencyCents(product.price) !== null && product.price > 0 && !productPricingError(product);
export const hasConfirmedStock = (product: Product) => (product.stockUnconfirmed === undefined || product.stockUnconfirmed === false) && Number.isSafeInteger(product.stock) && product.stock >= 0;
const requiresAllocation = (product: Product) => product.availabilityOnRequest !== undefined && product.availabilityOnRequest !== false;
export function rentalInquiryReasons(product: Product): string[] {
  return [
    ...(!hasRentalPrice(product) ? ["Rental rate and inclusions need studio confirmation. No price has been assumed."] : []),
    ...(!hasConfirmedStock(product) ? ["Available rental-unit quantity needs studio confirmation; package components are not counted as complete sets."] : []),
    ...(requiresAllocation(product) ? [typeof product.availabilityNote === "string" && product.availabilityNote.trim() || "The studio must confirm the exact configuration and allocate stock before this piece can be quoted."] : []),
  ];
}
export const needsRentalInquiry = (product: Product) => !hasRentalPrice(product) || !hasConfirmedStock(product) || requiresAllocation(product);
export const rentalInquiryPath = (product: Product) => `/contact?service=rentals&product=${encodeURIComponent(product.id)}#inquiry`;

// Shared by the write boundary and quote arithmetic. Invalid restored/imported
// policies must produce a review state, never a quietly clamped/free price.
export function currencyCents(value: number): number | null {
  const cents = Math.round(value * 100);
  return Number.isFinite(value) && value >= 0 && Number.isSafeInteger(cents) && Math.abs(value * 100 - cents) < 0.000001 ? cents : null;
}

export function validPaymentRule(rule: PaymentRule, allowZero = false): boolean {
  return !!rule && ["percent", "fixed"].includes(rule.type) && currencyCents(rule.value) !== null && (allowZero ? rule.value >= 0 : rule.value > 0) && (rule.type !== "percent" || rule.value <= 100);
}

function validRateDate(value: string) {
  const parsed = new Date(`${value}T12:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function productPricingError(product: Product): string {
  if (currencyCents(product.price) === null) return "Use a non-negative rental rate in dollars and cents.";
  if (product.price === 0 && !product.priceOnRequest) return "Enter a confirmed rate greater than $0 or enable Price on request. A missing rate must not become a free rental.";
  if (product.paymentRule && !validPaymentRule(product.paymentRule)) return "Payment overrides need a positive amount in dollars and cents or a percentage no greater than 100%.";
  const rules = product.priceRules ?? [];
  if (!Array.isArray(rules)) return "Date-based rates need review.";
  const ids = new Set<string>();
  for (const rule of rules) {
    if (!rule || typeof rule.id !== "string" || !rule.id.trim() || ids.has(rule.id) || typeof rule.label !== "string" || !rule.label.trim() || !validRateDate(rule.start) || !validRateDate(rule.end) || rule.end < rule.start || currencyCents(rule.price) === null || rule.price <= 0) return "Date rates need unique references, names, valid dates and positive rates in dollars and cents.";
    ids.add(rule.id);
  }
  const sorted = [...rules].sort((a, b) => a.start.localeCompare(b.start));
  if (sorted.some((rule, index) => index > 0 && rule.start <= sorted[index - 1].end)) return "Date-based rates cannot overlap, including their boundary dates.";
  return "";
}
