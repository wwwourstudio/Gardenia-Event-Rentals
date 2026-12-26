import type { InventoryBlock, Order, OrderStatus, Product, Settings } from "./rental-store";
import { orderStockIssue } from "./order-workspace";
import { isEventDate } from "./public-validation";
import { hasUnreturnedGoods } from "./inventory-allocation";
export { calculateInventoryUsage as inventoryUsage } from "./inventory-allocation";

export type CalendarView = "day" | "week" | "month";
export const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const parseDay = (date: string) => new Date(`${date}T12:00:00`);
export function shiftDay(date: string, days: number) { const value = parseDay(date); value.setDate(value.getDate() + days); return dateKey(value); }
export function calendarRange(date: string, view: CalendarView) {
  const value = parseDay(date);
  if (view === "day") return [date];
  if (view === "week") return Array.from({ length: 7 }, (_, index) => shiftDay(date, index - value.getDay()));
  const start = new Date(value.getFullYear(), value.getMonth(), 1);
  return Array.from({ length: new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate() }, (_, index) => dateKey(new Date(start.getFullYear(), start.getMonth(), index + 1)));
}
export const fulfillmentStages = ["Unscheduled", "Scheduled", "Preparing / on the way", "With client", "Returned"] as const;
export function fulfillmentStage(order: Order) {
  if (order.logistics === "Out for delivery" || order.logistics === "Ready for pickup") return "Preparing / on the way";
  if (order.logistics === "Delivered" || order.logistics === "Collected") return "With client";
  return order.logistics ?? "Unscheduled";
}
export function stageStatus(stage: typeof fulfillmentStages[number], pickup: boolean): NonNullable<Order["logistics"]> {
  if (stage === "Preparing / on the way") return pickup ? "Ready for pickup" : "Out for delivery";
  if (stage === "With client") return pickup ? "Collected" : "Delivered";
  return stage;
}

export function hasDispatchRecord(order: Order) {
  return ["Out for delivery", "Delivered", "Collected", "Returned"].includes(order.logistics ?? "");
}

export function reservationTransitionError(order: Order, status: OrderStatus, products: Product[], orders: Order[], blocks: InventoryBlock[], settings: Settings) {
  if (order.status === "Completed" && status !== "Completed") return "Completed booking history cannot be reopened by changing its status. Keep the return and settlement record; arrange any correction separately with the studio.";
  if ((status === "Pending" || status === "Cancelled") && status !== order.status && hasDispatchRecord(order) && order.logistics !== "Returned") return "Record the physical return before releasing this dispatched booking. Cancelling or reverting to a quote must not make goods still out with a client available again.";
  if (status === "Completed") {
    if (order.status !== "Confirmed" && order.status !== "Completed") return "Only a confirmed reservation can be completed. Review this request before changing its lifecycle.";
    if (order.logistics !== "Returned") return "Record the physical return before completing this booking. Completion releases its dated stock; it is not a return inspection or QC release.";
    if (!Number.isFinite(order.total) || order.total < 0 || !Number.isFinite(order.paid) || order.paid + 0.005 < order.total) return "Verify and record the full event balance in Reservations before marking this booking completed.";
  }
  if (status !== "Confirmed") return "";
  if (order.logistics === "Returned" && order.status !== "Confirmed") return "A returned booking cannot be confirmed again as a new allocation. Keep its return history and prepare a separate reviewed booking for any new rental.";
  if (order.sample) return "Sample records cannot become real confirmed reservations.";
  if (order.eventDetails?.fulfillment !== "pickup" && order.eventDetails?.fulfillment !== "delivery") return "Confirm whether the client requested pickup or local delivery before confirming the reservation. Review the original quote or prepare a revised request; do not assume a method.";
  if (!isEventDate(order.date)) return "A valid current or future event date is needed before confirming a reservation.";
  if (!Number.isFinite(order.total) || !Number.isFinite(order.deposit) || order.deposit <= 0 || order.deposit > order.total || !Number.isFinite(order.paid) || order.paid > order.total || order.paid + 0.005 < order.deposit || !order.logisticsApproved) return "Independently verify and record the required payment, then approve logistics in the reservation before confirming. Dragging never collects a payment.";
  if (order.eventDetails?.fulfillment !== "pickup" && (!settings.originConfirmed || !settings.deliveryOrigin)) return "Configure the owner-confirmed dispatch origin and verify delivery within 25 miles before confirming.";
  const stockIssue = orderStockIssue({ ...order, status: "Pending" }, orders, products, blocks);
  if (stockIssue) return `Resolve inventory before confirming: ${stockIssue}`;
  return "";
}

// Fulfillment labels are manual planning records, not warehouse verification.
export function fulfillmentTransitionError(order: Order, next: Order["logistics"]) {
  if (next === order.logistics) return "";
  const stages: NonNullable<Order["logistics"]>[] = ["Unscheduled", "Scheduled", "Out for delivery", "Delivered", "Ready for pickup", "Collected", "Returned"];
  if (!next || !stages.includes(next)) return "Choose a supported fulfillment stage.";
  if (order.status === "Cancelled" || order.status === "Completed") {
    // Legacy records may already be closed while goods are still out. Permit
    // only forward physical reconciliation, never reopening or erasing custody.
    if (hasUnreturnedGoods(order) && (order.logistics === "Out for delivery" && next === "Delivered" || ["Delivered", "Collected"].includes(order.logistics ?? "") && next === "Returned")) return "";
    return "Closed reservations cannot be moved except to reconcile an already-recorded dispatch and physical return. Keep the original booking history.";
  }
  if (order.status !== "Confirmed" && !["Unscheduled", "Scheduled"].includes(next)) return "This request is not confirmed. Verify payment, stock and logistics before dispatch or collection.";
  if (!hasUnreturnedGoods(order) && ["Out for delivery", "Delivered", "Ready for pickup", "Collected"].includes(next) && order.eventDetails?.fulfillment !== "pickup" && order.eventDetails?.fulfillment !== "delivery") return "Confirm the client’s pickup or delivery method before preparing or dispatching goods. Review the original quote or prepare a revised request.";
  if (order.eventDetails?.fulfillment === "pickup" && ["Out for delivery", "Delivered"].includes(next)) return "Use pickup stages for a pickup reservation.";
  if (order.eventDetails?.fulfillment === "delivery" && ["Ready for pickup", "Collected"].includes(next)) return "Use delivery stages for a delivery reservation.";
  if (order.logistics === "Returned") return "A recorded physical return cannot be erased by moving the fulfillment label backwards. Review corrections with the studio; this is not a QC release.";
  if (["Delivered", "Collected"].includes(order.logistics ?? "") && next !== "Returned") return "Goods are recorded with the client. Record their return instead of moving the booking backwards.";
  if (order.logistics === "Out for delivery" && next !== "Delivered") return "A dispatched delivery must retain its dispatch record. Record delivery before the physical return.";
  if (next === "Delivered" && order.logistics !== "Out for delivery") return "Record dispatch before recording delivery to the client.";
  if (next === "Collected" && order.logistics !== "Ready for pickup") return "Mark this reservation ready for pickup before recording client collection.";
  if (next === "Returned" && !["Delivered", "Collected"].includes(order.logistics ?? "")) return "Record delivery or client collection before recording the physical return.";
  if (["Out for delivery", "Delivered", "Ready for pickup", "Collected"].includes(next) && !order.logisticsApproved) return "Approve the event’s logistics before dispatch or client collection. Warehouse verification is still a separate manual responsibility.";
  return "";
}
