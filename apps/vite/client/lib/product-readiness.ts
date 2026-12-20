import type { Product } from "./rental-store";
import { hasConfirmedStock, hasRentalPrice, needsRentalInquiry } from "./rental-pricing";

// Presentation checks, not a substitute for save validation or a stock check.
export function productReadiness(product?: Product) {
  const photos = product ? [...new Set([product.image, ...(product.images ?? [])].filter(Boolean))] : [];
  const details = !!product?.name.trim() && !!product.description.trim();
  const category = !!product?.category.trim();
  const rate = !!product && hasRentalPrice(product);
  const stock = !!product && hasConfirmedStock(product);
  const inquiry = !product || needsRentalInquiry(product);
  return { photos, details, category, rate, stock, inquiry, essentials: details && category };
}
