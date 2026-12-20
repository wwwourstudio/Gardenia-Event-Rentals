import type { Product } from "./rental-store";
import { rentalRate } from "./quote";
import { hasRentalPrice, needsRentalInquiry } from "./rental-pricing";

export type PlanningIntent = "explore" | "rentals" | "design";
export type RecommendationPreferences = {
  intent: PlanningIntent;
  preferredCategories: string[];
  excludedCategories: string[];
  hiddenProducts: string[];
  maximumUnitPrice: string;
  availableOnly: boolean;
};

export function emptyRecommendationPreferences(): RecommendationPreferences {
  return { intent: "explore", preferredCategories: [], excludedCategories: [], hiddenProducts: [], maximumUnitPrice: "", availableOnly: false };
}

export function validRecommendationPreferences(value: unknown): value is RecommendationPreferences {
  if (!value || typeof value !== "object") return false;
  const item = value as RecommendationPreferences;
  const strings = (array: unknown, limit: number) => Array.isArray(array) && array.length <= limit && array.every(entry => typeof entry === "string" && entry.length <= 300);
  return ["explore", "rentals", "design"].includes(item.intent) && strings(item.preferredCategories, 80) && strings(item.excludedCategories, 80) && strings(item.hiddenProducts, 100) && typeof item.maximumUnitPrice === "string" && (item.maximumUnitPrice === "" || (/^\d+(\.\d{1,2})?$/.test(item.maximumUnitPrice) && Number(item.maximumUnitPrice) >= 0 && Number(item.maximumUnitPrice) <= 1000000)) && typeof item.availableOnly === "boolean";
}

// Explicit visitor preferences affect suggestions only, never the catalog or quote.
export function allowsRecommendation(product: Product, preferences?: RecommendationPreferences, date = "", hasDate = false, remaining?: number) {
  const rate = rentalRate(product, hasDate ? date : "");
  if (!Number.isFinite(rate) || rate < 0) return false;
  if (!preferences) return true;
  if (preferences.hiddenProducts.includes(product.id) || preferences.excludedCategories.includes(product.category)) return false;
  if (preferences.maximumUnitPrice !== "" && (!hasRentalPrice(product) || rate > Number(preferences.maximumUnitPrice))) return false;
  if (preferences.availableOnly && hasDate && (needsRentalInquiry(product) || remaining === undefined || remaining <= 0)) return false;
  return true;
}

export function guidancePage(path: string) {
  if (path.startsWith("/dashboard/journal/")) return "/dashboard/journal/:postId";
  if (path.startsWith("/rentals/")) return "/rentals/:productId";
  if (path.startsWith("/gallery/")) return "/gallery/:galleryId";
  if (path.startsWith("/journal/")) return "/journal/:slug";
  return path.split("?")[0];
}
