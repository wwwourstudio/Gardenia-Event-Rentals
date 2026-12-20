import type { EventPlan } from "./quote";
import type { CartLine, Product } from "./rental-store";

export type Recommendation = { product: Product; quantity: number; desired: number; remaining: number; reason: string; score: number; className: string };

export function recommendRentals(products: Product[], plan: EventPlan, cart: CartLine[], available: (id: string) => number, rentalBudget: number): Recommendation[] {
  const guests = Math.max(1, Number(plan.guests) || 50);
  const tables = Math.max(1, Number(plan.tables) || Math.ceil(guests / 8));
  const has = (focus: string) => plan.focus.includes(focus);
  const candidates = products.filter(product => product.active).flatMap(product => {
    const text = `${product.category} ${product.name}`.toLowerCase();
    const inQuote = cart.find(line => line.productId === product.id)?.quantity ?? 0;
    const remaining = Math.max(0, available(product.id) - inQuote);
    if (remaining === 0 || product.price < 0) return [];
    let desired = 1, score = product.featured ? 1 : 0, reason = "";
    if (/glassware|goblet|charger|stemware|plate/.test(text) && has("Reception tables")) {
      desired = guests; score += 10;
      reason = `One per guest for ${guests} place settings; confirm your final count.`;
    } else if (/linen|tablecloth/.test(text) && has("Reception tables")) {
      desired = tables; score += 9;
      reason = `One per table across ${tables} tables; confirm table shapes and linen sizes.`;
    } else if (/candle|hurricane|lantern/.test(text) && (has("Candlelit atmosphere") || has("Reception tables"))) {
      desired = tables; score += has("Candlelit atmosphere") ? 12 : 6;
      if (plan.style === "Romantic & timeless" || plan.style === "Garden-inspired") score += 2;
      reason = `A starting point of one rental unit per table for ${tables} tables. ${plan.setting !== "Indoor" ? "Check venue flame rules and wind protection." : "Candles and styling must be confirmed separately."}`;
    } else if (/arch|canop|cabana|backdrop/.test(text) && (has("Ceremony moment") || has("Photo backdrop"))) {
      desired = 1; score += 13;
      reason = `${plan.eventType === "Wedding" && has("Ceremony moment") ? "A focal point for your vows" : "A statement focal point for your celebration"}; floral dressing is a separate conversation.`;
    } else if (/pedestal|plinth/.test(text) && (has("Entrance & displays") || has("Ceremony moment"))) {
      desired = 2; score += 9;
      if (plan.style === "Modern & sculptural") score += 3;
      reason = "A pair to frame an entrance or floral display. Confirm placement and indoor/outdoor suitability.";
    } else if (/wall/.test(text) && has("Photo backdrop")) {
      desired = 1; score += 12; reason = "A backdrop for portraits or a statement display; styling is quoted separately.";
    } else if (/sweetheart/.test(text) && has("Sweetheart setting")) {
      desired = 1; score += 14; reason = "A dedicated setting for two, separate from your guest-table count.";
    }
    if (!reason) return [];
    if (/gold|champagne|crystal/.test(text) && plan.style === "Romantic & timeless") score += 2;
    const quantity = Math.max(0, Math.min(desired - inQuote, remaining));
    if (!quantity) return [];
    return [{ product, desired, quantity, remaining, reason, score, className: "assistant-recommendation" }];
  }).sort((a, b) => b.score - a.score || a.product.price - b.product.price);
  let left = rentalBudget;
  return candidates.flatMap(candidate => {
    if (left < candidate.product.price) return [];
    const quantity = candidate.product.price > 0 ? Math.min(candidate.quantity, Math.floor(left / candidate.product.price)) : candidate.quantity;
    left -= quantity * candidate.product.price;
    return [{ ...candidate, quantity }];
  }).slice(0, 4);
}
