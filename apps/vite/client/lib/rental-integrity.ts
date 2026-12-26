import type { InventoryBlock, Order, Product, Settings } from "./rental-store";
import { peakCommitment } from "./product-workflow";
import { minimumFreeInRange, validInventoryDate } from "./bulk-inventory";
import { fulfillmentTransitionError, hasDispatchRecord, reservationTransitionError } from "./inventory-calendar";
import { orderStockIssue } from "./order-workspace";
import { productPricingError } from "./rental-pricing";
import { calculateRentalQuote } from "./quote";

// These are synchronous local safeguards, NOT a multi-client transaction.
export function readRentalRecords<T>(key: string, fallback: T[]): T[] {
  let saved: unknown;
  try { const raw = localStorage.getItem(key); saved = raw === null ? fallback : JSON.parse(raw); }
  catch { throw new Error("The latest inventory records could not be read. Nothing was changed; keep your draft open and restore storage access."); }
  if (!Array.isArray(saved)) throw new Error("Saved inventory needs recovery before another edit. Nothing was overwritten.");
  return saved as T[];
}

const currency = (value: number) => Number.isFinite(value) && value >= 0 && Number.isSafeInteger(Math.round(value * 100)) && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const unique = (items: { id: string }[]) => items.every(item => !!item?.id) && new Set(items.map(item => item.id.toLowerCase())).size === items.length;

export function assertProductChanges(before: Product[], next: Product[], orders: Order[], blocks: InventoryBlock[], today: string) {
  if (!unique(next)) throw new Error("Every rental needs a unique, non-empty SKU. Your draft is retained.");
  for (const product of before.filter(item => !next.some(value => value.id === item.id))) {
    if (orders.some(order => !order.sample && order.lines.some(line => line.productId === product.id)) || blocks.some(block => block.productId === product.id)) throw new Error(`${product.name} has order history or inventory holds. Archive it instead of deleting its source record.`);
  }
  for (const product of next) {
    const previous = before.find(item => item.id === product.id);
    if (same(previous, product)) continue;
    if ([product.priceOnRequest, product.stockUnconfirmed, product.availabilityOnRequest].some(value => value !== undefined && typeof value !== "boolean") || product.availabilityNote !== undefined && (typeof product.availabilityNote !== "string" || product.availabilityNote.length > 600)) throw new Error(`${product.name || product.id}: review the inquiry safeguards and keep public availability notes within 600 characters.`);
    if (!Number.isSafeInteger(product.stock) || product.stock < 0 || !currency(product.price)) throw new Error(`${product.name || product.id}: use a non-negative whole stock quantity and a valid rate in dollars and cents.`);
    const pricingIssue = productPricingError(product);
    if (pricingIssue) throw new Error(`${product.name || product.id}: ${pricingIssue} Your draft is retained.`);
    // Unknown source stock is an inquiry state, not a corrupt commitment.
    // Calculate existing commitments independently, then enforce their floor.
    const peak = peakCommitment({ ...product, stockUnconfirmed: false }, orders, blocks, today);
    if (peak.needsReview) throw new Error(`${product.name}: saved stock commitments need recovery before this product can be changed. No inventory was overwritten.`);
    if (product.stock < peak.quantity) throw new Error(`${product.name}: ${peak.quantity} units are committed on ${peak.date}. Stock was not reduced; resolve the commitments first.`);
  }
}

export function assertBlockChanges(before: InventoryBlock[], next: InventoryBlock[], products: Product[], orders: Order[]) {
  if (!unique(next)) throw new Error("Inventory hold IDs must be unique.");
  for (const block of next) {
    if (same(before.find(item => item.id === block.id), block)) continue;
    const product = products.find(item => item.id === block.productId);
    if (!product || !validInventoryDate(block.start) || !validInventoryDate(block.end) || block.end < block.start || !Number.isSafeInteger(block.quantity) || block.quantity <= 0 || !block.reason.trim()) throw new Error("Each inventory hold needs an existing product, valid dates, a positive whole quantity and a reason.");
    const free = minimumFreeInRange(product, block.start, block.end, orders, next.filter(item => item.id !== block.id));
    if (free.quantity < block.quantity) throw new Error(`${product.name}: only ${free.quantity} units are free on ${free.date}. The hold was not saved; bookings and other holds are unchanged.`);
  }
}

export function assertOrderChanges(before: Order[], next: Order[], products: Product[], blocks: InventoryBlock[], settings: Settings) {
  if (!unique(next)) throw new Error("Booking references must be unique.");
  if (before.some(order => !order.sample && !next.some(item => item.id === order.id))) throw new Error("Keep booking history. Cancel a booking explicitly instead of deleting its record.");
  for (const order of next) {
    const previous = before.find(item => item.id === order.id);
    if (same(previous, order)) continue;
    if (!currency(order.total) || !currency(order.deposit) || !currency(order.paid) || order.deposit > order.total || order.paid > order.total) throw new Error("Booking totals, minimums and recorded payments must be valid amounts in dollars and cents within the event total.");
    if (!["Pending", "Confirmed", "Completed", "Cancelled"].includes(order.status)) throw new Error("Choose a supported booking status.");
    if (!Array.isArray(order.lines) || order.lines.some(line => typeof line.productId !== "string" || !line.productId.trim() || !Number.isSafeInteger(line.quantity) || line.quantity <= 0)) throw new Error("Rental lines need a product reference and positive whole quantities. Your draft is retained.");
    if (!previous && !order.sample) {
      if (!validInventoryDate(order.date) || !order.eventDetails || !order.pricingSnapshot) throw new Error("New rental requests need an event date and an itemized pricing snapshot. Review the quote before preparing it.");
      const current = calculateRentalQuote(order.lines, products, settings, order.eventDetails.fulfillment, order.date, order.eventDetails.damageWaiver);
      if (!current.ready || !same(current, order.pricingSnapshot) || current.total !== order.total || current.deposit !== order.deposit) throw new Error("Pricing, fee policies or rental minimums changed before this request was saved. Nothing was charged. Return to the quote, review the current breakdown and prepare it again.");
    }
    if (previous?.pricingSnapshot && (!same(order.pricingSnapshot, previous.pricingSnapshot) || order.total !== previous.total || order.deposit !== previous.deposit || order.date !== previous.date || !same(order.lines, previous.lines) || order.eventDetails?.fulfillment !== previous.eventDetails?.fulfillment || (order.eventDetails?.damageWaiver === true) !== (previous.eventDetails?.damageWaiver === true))) throw new Error("Keep the saved quote’s itemized pricing, date and scope intact. Prepare a separate revised quote for financial or rental changes; recording payments and fulfillment does not reprice a quote.");
    if (order.logisticsApproved && !previous?.logisticsApproved && order.eventDetails?.fulfillment !== "pickup" && order.eventDetails?.fulfillment !== "delivery") throw new Error("Confirm whether the client requested pickup or delivery before approving logistics. Review the original quote or prepare a revised request.");
    if (previous && order.sample !== previous.sample) throw new Error("A booking cannot be relabeled as a sample to release its stock. Keep the original record and resolve its lifecycle explicitly.");
    if (previous?.status === "Completed" && (order.total !== previous.total || order.deposit !== previous.deposit || order.paid !== previous.paid)) throw new Error("Keep the completed booking’s financial history intact. Record refunds or settlement corrections separately with your payment provider; this workspace has no adjustment ledger.");
    if (previous?.status === "Completed" && (order.date !== previous.date || !same(order.lines, previous.lines) || !same(order.eventDetails, previous.eventDetails) || order.customer !== previous.customer || order.email !== previous.email || order.phone !== previous.phone || order.address !== previous.address)) throw new Error("Keep the completed booking’s original customer, event scope, date and rental lines intact, including legacy records without fulfillment labels. Prepare a separate reviewed record for a new event.");
    if (previous && hasDispatchRecord(previous) && (order.date !== previous.date || !same(order.lines, previous.lines) || order.eventDetails?.fulfillment !== previous.eventDetails?.fulfillment)) throw new Error("Keep the original date, rental lines and fulfillment method once goods have been dispatched or collected. Record the return and resolve any correction separately; committed stock must not disappear.");
    if (!previous && order.logistics && !["Unscheduled", "Scheduled"].includes(order.logistics)) throw new Error("New bookings start unscheduled or scheduled. Save confirmation, dispatch or collection, and return as separate reviewed steps.");
    if (previous && order.status !== previous.status) {
      // Inspect the saved physical state, not a caller-supplied simultaneous
      // return/status patch that could release goods with no prior return.
      const error = reservationTransitionError({ ...order, status: previous.status, logistics: previous.logistics }, order.status, products, next, blocks, settings);
      if (error) throw new Error(error);
    }
    if (order.status === "Confirmed" && previous?.status !== "Confirmed") {
      const error = reservationTransitionError({ ...order, status: previous?.status ?? "Pending" }, "Confirmed", products, next, blocks, settings);
      if (error) throw new Error(error);
    }
    if (order.status === "Completed" && previous?.status !== "Completed") {
      const error = reservationTransitionError({ ...order, status: previous?.status ?? "Pending", logistics: previous?.logistics }, "Completed", products, next, blocks, settings);
      if (error) throw new Error(error);
      if (order.logistics !== "Returned") throw new Error("Keep the physical return recorded when completing a booking.");
    }
    if (previous && order.logistics !== previous.logistics) {
      const error = fulfillmentTransitionError(previous, order.logistics);
      if (error) throw new Error(error);
    }
    if (order.status === "Confirmed") {
      if (order.sample) throw new Error("Sample records cannot consume or become real confirmed reservations.");
      if (!order.logisticsApproved || order.paid + 0.005 < order.deposit) throw new Error("A confirmed reservation must retain approved logistics and its verified minimum payment. Review its status before removing either.");
      // A validated physical return reduces future custody. A newly discovered
      // conflict or archived SKU must not trap goods in the unreturned state.
      const recordingReturn = previous?.status === "Confirmed" && ["Delivered", "Collected"].includes(previous.logistics ?? "") && order.logistics === "Returned";
      const issue = recordingReturn ? null : orderStockIssue({ ...order, status: "Pending" }, next, products, blocks);
      if (issue) throw new Error(`Resolve inventory before saving: ${issue}`);
    }
  }
}
