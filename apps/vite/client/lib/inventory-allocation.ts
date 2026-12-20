import type { InventoryBlock, Order, Product } from "./rental-store";

export function inventoryToday() {
  const day = new Date();
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
}

export function validAllocationDate(value: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

// Physical custody wins over a stale/legacy status label. Ready for pickup is
// not client possession. No dispatch timestamp or return/QC interval is inferred.
export function hasUnreturnedGoods(order: Order) {
  return !order.sample && ["Out for delivery", "Delivered", "Collected"].includes(order.logistics ?? "");
}

export function allocationStart(order: Order, asOf = inventoryToday()): string | null {
  if (order.sample) return null;
  if (hasUnreturnedGoods(order)) return validAllocationDate(order.date) && order.date < asOf ? order.date : asOf;
  return order.status === "Confirmed" && validAllocationDate(order.date) ? order.date : null;
}

export function orderReservesOnDate(order: Order, date: string, asOf = inventoryToday()) {
  const start = allocationStart(order, asOf);
  return start !== null && (hasUnreturnedGoods(order) ? date >= start : date === start);
}

// One local snapshot calculation for catalog, cart, calendar, imports and booking
// review. Unreturned goods remain unavailable until a saved physical return.
// This is deliberately conservative, not full interval reservations or live stock.
export function calculateInventoryUsage(product: Product, date: string, orders: Order[], blocks: InventoryBlock[], asOf = inventoryToday()) {
  let booked = 0, blocked = 0, unreturned = 0;
  let needsReview = product.stockUnconfirmed === true || !validAllocationDate(date) || !Number.isSafeInteger(product.stock) || product.stock < 0;
  for (const order of orders) {
    if (order.sample || order.status !== "Confirmed" && !hasUnreturnedGoods(order)) continue;
    if (!Array.isArray(order.lines) || order.lines.some(line => !line || typeof line.productId !== "string" || !line.productId.trim())) { needsReview = true; continue; }
    const lines = order.lines.filter(line => line.productId === product.id);
    if (!lines.length) continue;
    if (!validAllocationDate(order.date) || lines.some(line => !Number.isSafeInteger(line.quantity) || line.quantity <= 0)) { needsReview = true; continue; }
    if (!orderReservesOnDate(order, date, asOf)) continue;
    const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
    booked += quantity;
    if (hasUnreturnedGoods(order)) unreturned += quantity;
  }
  for (const block of blocks) {
    if (block.productId !== product.id) continue;
    if (!validAllocationDate(block.start) || !validAllocationDate(block.end) || block.end < block.start || !Number.isSafeInteger(block.quantity) || block.quantity <= 0) { needsReview = true; continue; }
    if (date >= block.start && date <= block.end) blocked += block.quantity;
  }
  if (![booked, blocked, unreturned, booked + blocked].every(Number.isSafeInteger)) needsReview = true;
  return { booked, blocked, unreturned, needsReview, remaining: needsReview ? 0 : Math.max(0, product.stock - booked - blocked), excess: needsReview ? 0 : Math.max(0, booked + blocked - product.stock) };
}
