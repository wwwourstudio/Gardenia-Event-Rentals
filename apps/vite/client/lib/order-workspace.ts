import { dateAfter, type InventoryBlock, type Order, type OrderStatus, type Product } from "./rental-store";
import { calculateInventoryUsage } from "./inventory-allocation";
import { needsRentalInquiry } from "./rental-pricing";

export type OrderFocus = "all" | "review" | "minimum" | "logistics" | "conflicts";
export type OrderFilters = {
  query: string;
  payment: string;
  dates: string;
  from: string;
  to: string;
  fulfillment: string;
  focus: OrderFocus;
};
export const initialOrderFilters: OrderFilters = { query: "", payment: "all", dates: "all", from: "", to: "", fulfillment: "all", focus: "all" };
export const orderFocusLabels: Record<OrderFocus, string> = { all: "All follow-ups", review: "Requests to review", minimum: "Minimum payments due", logistics: "Unscheduled events", conflicts: "Inventory conflicts" };
export const orderPaymentLabels: Record<string, string> = { all: "All payment states", minimum: "Minimum payment due", balance: "Balance remaining", paid: "Paid in full", unpaid: "No payment recorded" };
export const orderDateLabels: Record<string, string> = { all: "All event dates", today: "Today", upcoming: "Today & upcoming", month: "Next 30 days", past: "Past events", custom: "Custom date range" };
export const invalidOrderDates = (filters: OrderFilters) => filters.dates === "custom" && !!filters.from && !!filters.to && filters.from > filters.to;

// A current inventory snapshot, not a hold or a substitute for confirmation-time validation.
export function orderStockIssue(order: Order, orders: Order[], products: Product[], blocks: InventoryBlock[]): string | null {
  if (order.status === "Completed" || order.status === "Cancelled") return null;
  if (!order.date) return "An event date is needed before checking inventory.";
  const parsed = new Date(`${order.date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(order.date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== order.date) return "A valid event date is needed before checking inventory.";
  if (!order.lines.length) return "No rental items are attached to this request.";
  const quantities = new Map<string, number>();
  for (const line of order.lines) {
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0) return "A rental quantity needs to be corrected.";
    quantities.set(line.productId, (quantities.get(line.productId) || 0) + line.quantity);
  }
  for (const [id, quantity] of quantities) {
    const product = products.find(item => item.id === id);
    if (!product || !product.active) return `${product?.name || id} is no longer in the active collection.`;
    if (needsRentalInquiry(product)) return `${product.name}: confirm the rate, rental-unit count and any finish or package allocation in Products before confirming this booking.`;
    if (!Number.isSafeInteger(quantity) || !Number.isSafeInteger(product.stock) || product.stock < 0) return `${product.name}: stock or quantities need studio review.`;
    const usage = calculateInventoryUsage(product, order.date, orders.filter(item => item.id !== order.id), blocks);
    if (usage.needsReview) return `${product.name}: existing reservations or inventory holds need review; availability cannot be confirmed.`;
    if (quantity > usage.remaining) return `${product.name}: ${quantity} requested, ${usage.remaining} available after other bookings, unreturned goods and inventory holds.`;
  }
  return null;
}

export function matchesOrderFocus(order: Order, focus: OrderFocus, conflicts: Map<string, string>) {
  if (focus === "review") return order.status === "Pending";
  if (focus === "minimum") return (order.status === "Pending" || order.status === "Confirmed") && order.deposit - order.paid > 0.005;
  if (focus === "logistics") return order.status === "Confirmed" && order.date >= dateAfter(0) && (!order.logistics || order.logistics === "Unscheduled");
  if (focus === "conflicts") return conflicts.has(order.id);
  return true;
}

export function filterOrderRecords(orders: Order[], filters: OrderFilters, status: OrderStatus | "All", conflicts: Map<string, string>) {
  if (invalidOrderDates(filters)) return [];
  const today = dateAfter(0);
  const query = filters.query.trim().toLowerCase();
  return orders.filter(order => {
    if (status !== "All" && order.status !== status) return false;
    if (query && !`${order.id} ${order.customer} ${order.email} ${order.phone || ""} ${order.address}`.toLowerCase().includes(query)) return false;
    if (!matchesOrderFocus(order, filters.focus, conflicts)) return false;
    if (filters.payment !== "all" && order.status === "Cancelled") return false;
    if (filters.payment === "balance" && order.total - order.paid <= 0.005) return false;
    if (filters.payment === "minimum" && order.deposit - order.paid <= 0.005) return false;
    if (filters.payment === "paid" && order.total - order.paid > 0.005) return false;
    if (filters.payment === "unpaid" && order.paid > 0) return false;
    if (filters.fulfillment !== "all" && order.eventDetails?.fulfillment !== filters.fulfillment) return false;
    if (filters.dates === "today" && order.date !== today) return false;
    if (filters.dates === "upcoming" && order.date < today) return false;
    if (filters.dates === "month" && (order.date < today || order.date > dateAfter(29))) return false;
    if (filters.dates === "past" && order.date >= today) return false;
    if (filters.dates === "custom" && ((filters.from && order.date < filters.from) || (filters.to && order.date > filters.to))) return false;
    return true;
  });
}
