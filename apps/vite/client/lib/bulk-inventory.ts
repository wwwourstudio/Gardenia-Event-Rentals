import type { InventoryBlock, Order, Product } from "./rental-store";
import { inventoryUsage, shiftDay } from "./inventory-calendar";
import { allocationStart, inventoryToday } from "./inventory-allocation";

export function validInventoryDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && date.getFullYear() === Number(value.slice(0, 4)) && date.getMonth() + 1 === Number(value.slice(5, 7)) && date.getDate() === Number(value.slice(8, 10));
}

// Availability can only decrease at the range start, a booking, or a hold start.
// Check those boundaries instead of expanding every day of a long date range.
export function minimumFreeInRange(product: Product, start: string, end: string, orders: Order[], blocks: InventoryBlock[], asOf = inventoryToday()) {
  const boundaries = new Set([start,
    ...orders.filter(order => order.lines?.some(line => line?.productId === product.id)).map(order => allocationStart(order, asOf)).filter((date): date is string => date !== null && date >= start && date <= end),
    ...blocks.filter(block => block.productId === product.id && block.start >= start && block.start <= end).map(block => block.start),
  ]);
  return [...boundaries].sort().reduce((minimum, date) => {
    const free = inventoryUsage(product, date, orders, blocks, asOf).remaining;
    return free < minimum.quantity ? { quantity: free, date } : minimum;
  }, { quantity: product.stock, date: start });
}

export function overlappingHolds(blocks: InventoryBlock[], ids: Set<string>, start: string, end: string) {
  return blocks.filter(block => ids.has(block.productId) && block.start <= end && block.end >= start);
}

// Release only the requested dates. Keep both portions of a spanning hold,
// along with its quantity and reason; confirmed reservations are never edited.
export function releaseHoldsInRange(blocks: InventoryBlock[], ids: Set<string>, start: string, end: string) {
  return blocks.flatMap(block => {
    if (!ids.has(block.productId) || block.start > end || block.end < start) return [block];
    const remaining: InventoryBlock[] = [];
    if (block.start < start) remaining.push({ ...block, end: shiftDay(start, -1) });
    if (block.end > end) remaining.push({ ...block, id: remaining.length ? crypto.randomUUID() : block.id, start: shiftDay(end, 1) });
    return remaining;
  });
}
