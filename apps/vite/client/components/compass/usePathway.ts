import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useRentals } from "../../lib/rental-store";
import { pathwayFor } from "../../lib/compass-pathway";
import { useCompassSourcePath } from "./useCompassSourcePath";

export function usePathway() {
  const pathname = useCompassSourcePath();
  const { recommendationPreferences, validDate, ideas, explored } = useGardeniaEdit();
  const { products, cart, address, available } = useRentals();
  const conflicts = cart.filter(line => {
    const product = products.find(item => item.id === line.productId);
    return !product?.active || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || (validDate && available(line.productId) < line.quantity);
  }).length;
  const state = { intent: recommendationPreferences.intent, hasDate: validDate, hasVenue: !!address.trim(), selected: cart.length, conflicts, ideas: ideas.length, hasMood: explored };
  return { action: pathwayFor(pathname, state), state };
}
