import type { Product } from "./rental-store";
import { isEventDate } from "./public-validation";

// Shared language for the bag, estimate and final review. No stock is reserved here.
export function rentalSelectionIssue(product: Product | undefined, quantity: number, remaining: number, date: string) {
  const dated = isEventDate(date);
  if (!product?.active) return {
    kind: "unlisted", label: "No longer in the collection",
    detail: "This piece is not currently listed. Remove it from your quote, or ask the studio to suggest a complementary alternative.",
  };
  if (!Number.isSafeInteger(quantity) || quantity < 1) return {
    kind: "quantity", label: "Let’s refine the quantity",
    detail: "Choose a whole quantity of at least 1, within the available limit, or remove this piece.",
  };
  if (remaining < 1) return {
    kind: "unavailable", label: dated ? "Unavailable for your date" : "Currently unavailable",
    detail: dated ? "This piece has no availability in your date’s inventory preview. Try another date, explore an alternative, or remove it from your quote." : "This piece is unavailable in the current inventory preview. Explore an alternative or let the studio guide your selection.",
  };
  if (quantity > remaining) return {
    kind: "limited", label: "A smaller quantity is available",
    detail: `You’ve selected ${quantity}; ${remaining} ${remaining === 1 ? "piece is" : "pieces are"} available${dated ? " for your date" : " in current inventory"}. Reduce the quantity${dated ? ", try another date," : ""} or explore an alternative.`,
  };
  return null;
}
