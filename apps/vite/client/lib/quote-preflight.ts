import type { QuoteRequest } from "./quote-requests";
import type { Product, Order, InventoryBlock } from "./rental-store";
import { inventoryUsage } from "./inventory-calendar";
import { rentalRate } from "./quote";
import { currencyCents, needsRentalInquiry } from "./rental-pricing";

export type QuotePreflight = {
  request: QuoteRequest;
  checks: { id: string; label: string; state: "pass" | "review" | "blocked"; detail: string; className: string }[];
  blocked: boolean;
  needsReview: boolean;
};

// Local preflight only. Never reserves stock, reprices a saved quote, or confirms delivery.
export function deriveQuotePreflight(requests: QuoteRequest[], products: Product[], orders: Order[], blocks: InventoryBlock[], today: string): QuotePreflight[] {
  return requests.filter(request => !request.archived && request.stage !== "Closed").map(request => {
    const parsedDate = new Date(`${request.date}T12:00:00`);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(request.date) && !Number.isNaN(parsedDate.getTime()) && parsedDate.getFullYear() === Number(request.date.slice(0, 4)) && parsedDate.getMonth() + 1 === Number(request.date.slice(5, 7)) && parsedDate.getDate() === Number(request.date.slice(8, 10)) && request.date >= today;
    const quantities = new Map<string, number>();
    request.items.forEach(item => quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity));
    const missing = request.items.filter(item => !products.some(product => product.id === item.productId && product.active));
    const invalid = request.items.some(item => !Number.isSafeInteger(item.quantity) || item.quantity <= 0) || [...quantities.values()].some(quantity => !Number.isSafeInteger(quantity));
    const insufficient = validDate ? [...quantities].filter(([id, quantity]) => {
      const product = products.find(item => item.id === id && item.active);
      if (!product) return false;
      const usage = inventoryUsage(product, request.date, orders.filter(order => order.id !== request.orderId && !order.sample), blocks);
      return needsRentalInquiry(product) || usage.needsReview || quantity > usage.remaining;
    }) : [];
    const rates = request.items.filter(item => {
      const product = products.find(product => product.id === item.productId);
      const current = product ? rentalRate(product, validDate ? request.date : "") : Number.NaN;
      return item.unitPrice === null || currencyCents(item.unitPrice) === null || !Number.isFinite(current) || Math.abs(item.unitPrice - current) > 0.005;
    });
    const hasItems = request.items.length > 0;
    const inquiryLines = request.items.filter(item => products.some(product => product.id === item.productId && needsRentalInquiry(product)));
    const checks: QuotePreflight["checks"] = [
      { id: "date", label: "Date", state: validDate ? "pass" : "review", detail: validDate ? "Future/current date supplied" : request.flexibleDate ? "Flexible date; choose a day before checking stock" : "Confirm a current event date", className: "check-date" },
      { id: "venue", label: "Venue", state: request.venue?.trim() ? "pass" : "review", detail: request.venue?.trim() ? "Venue supplied; delivery eligibility still needs owner review" : "Venue details needed; no distance inferred", className: "check-venue" },
      { id: "stock", label: "Pieces & stock", state: missing.length || invalid || insufficient.length ? "blocked" : !validDate || !hasItems ? "review" : "pass", detail: missing.length ? `${missing.length} lines reference inactive or missing products` : invalid ? "Invalid item quantities need correction" : insufficient.length ? `${insufficient.length} products exceed current date availability` : !hasItems ? "No rental pieces selected; design consultation may be needed" : !validDate ? "Select a date to evaluate inventory" : "Current stock fits this request; not reserved", className: "check-stock" },
      { id: "rates", label: "Saved rates", state: rates.length || !hasItems ? "review" : "pass", detail: rates.length ? `${rates.length} lines need a rate review; original quote is unchanged` : hasItems ? "Saved unit rates match current catalog" : "Scope and price to be reviewed", className: "check-rates" },
      { id: "inquiry", label: "Studio confirmation", state: inquiryLines.length ? "blocked" : "pass", detail: inquiryLines.length ? `${inquiryLines.length} lines need confirmed pricing, rental units or finish allocation; no automatic booking` : "No inquiry-only products in this request", className: "check-inquiry" },
    ];
    return { request, checks, blocked: checks.some(check => check.state === "blocked"), needsReview: checks.some(check => check.state !== "pass") };
  }).sort((a, b) => Number(b.blocked) - Number(a.blocked) || Number(b.needsReview) - Number(a.needsReview) || a.request.created.localeCompare(b.request.created));
}
