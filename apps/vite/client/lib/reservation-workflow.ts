import type { Order, Settings } from "./rental-store";
import { currencyCents } from "./rental-pricing";
import { validCheckoutUrl } from "./delivery";
import { isEventDate } from "./public-validation";

// Local readiness only: no provider authentication, transaction, payment or stock hold.
export function reservationInvoiceReadiness(order: Order, settings: Settings, inventoryValid: boolean) {
  const total = currencyCents(order.total);
  const minimum = currencyCents(order.deposit);
  const paid = currencyCents(order.paid);
  const approved = order.approvedAmount === undefined ? null : currencyCents(order.approvedAmount);
  const validAmounts = total !== null && minimum !== null && paid !== null && minimum <= total && paid <= total;
  const dueCents = validAmounts ? Math.max(0, minimum - paid) : 0;
  const reasons: string[] = [];
  const pickup = order.eventDetails?.fulfillment === "pickup";
  const delivery = order.eventDetails?.fulfillment === "delivery";
  if (order.sample) reasons.push("This is a sample reservation. It cannot accept a real payment.");
  if (!validAmounts) reasons.push("The saved payment amounts need studio review; do not pay from this record.");
  if (!order.paymentLink || !validCheckoutUrl(order.paymentLink)) reasons.push("An order-specific hosted invoice is needed from the studio.");
  if (!pickup && !delivery) reasons.push("Confirm with Gardenia whether this event uses client pickup or local delivery.");
  if ((pickup || delivery) && !order.logisticsApproved) reasons.push(pickup ? "Pickup suitability and collection / return times await studio approval." : "Gardenia must approve delivery within 25 miles of its confirmed dispatch origin.");
  if (delivery && (!settings.originConfirmed || !settings.deliveryOrigin?.trim())) reasons.push("The owner-confirmed delivery origin is not configured.");
  if (!validAmounts || minimum <= 0 || approved === null || approved !== dueCents) reasons.push("The studio-approved invoice must match the exact remaining reservation minimum.");
  if (inventoryValid !== true) reasons.push("Availability changed. The studio must resolve an inventory or date conflict.");
  if (!isEventDate(order.date)) reasons.push("Choose a current or future event date with the studio.");
  if (order.status !== "Pending" && order.status !== "Confirmed") reasons.push("This request is closed and cannot accept a reservation payment here.");
  return { due: dueCents / 100, validAmounts, reasons, ready: reasons.length === 0 && dueCents > 0 };
}

// Collision/retry is fail-closed at both local write boundaries; never replace
// an existing request or progressed order. This is not a cross-device lock.
export function assertUnusedRentalReference(records: readonly { id: string }[], reference: string) {
  if (typeof reference !== "string" || !reference.trim() || records.some(record => typeof record?.id !== "string" || record.id.toLowerCase() === reference.toLowerCase())) {
    throw new Error("This request reference already exists or its history needs review. The existing request and booking have been kept. Contact Gardenia with your reference before preparing a new request.");
  }
}
export function appendNewPendingRentalOrder(records: Order[], order: Order): Order[] {
  assertUnusedRentalReference(records, order.id);
  if (order.status !== "Pending" || order.paid !== 0 || order.sample !== false) throw new Error("A new rental request starts pending with no recorded payment.");
  return [order, ...records];
}
