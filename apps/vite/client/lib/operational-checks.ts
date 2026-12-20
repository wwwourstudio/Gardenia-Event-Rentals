import type { InventoryBlock, Order, Product, Settings } from "./rental-store";
import { assertBlockChanges, assertOrderChanges, assertProductChanges } from "./rental-integrity";
import { fulfillmentTransitionError, inventoryUsage, reservationTransitionError } from "./inventory-calendar";
import { minimumFreeInRange, releaseHoldsInRange } from "./bulk-inventory";
import { peakCommitment } from "./product-workflow";
import { calculateRentalQuote, rentalRate } from "./quote";
import { matchColumns, parseProductCsv, reviewProductImport } from "./rental-import";
import { safeJournalLink } from "./journal-links";
import { validCheckoutUrl } from "./delivery";
import { commitLocalBatch } from "./local-batch";
import { hasRentalPrice, needsRentalInquiry, rentalPriceLabel } from "./rental-pricing";
import { applyInventoryReviewRules, inventoryAttachmentProducts, inventorySheet } from "../data/inventory-sheet";
import { orderStockIssue } from "./order-workspace";
import { completeProductDocument } from "./product-completion";

export type OperationalCheck = { id: string; label: string; passed: boolean; detail: string; className: string };
export type OperationalCheckRun = { at: string; kind: "Synthetic local regression fixtures"; checks: OperationalCheck[] };
const rejects = (action: () => void) => { try { action(); return false; } catch { return true; } };

// Uses the actual application functions and synthetic records only. No writes,
// sends, model training, account access, or live availability requests. Batch
// failure fixtures use an injected in-memory storage adapter, not localStorage.
export function runOperationalChecks(): OperationalCheckRun {
  const checks: OperationalCheck[] = [];
  const test = (id: string, label: string, action: () => boolean) => {
    try { const passed = action(); checks.push({ id, label, passed, detail: passed ? "Fixture matched its expected result." : "Unexpected result; review the implementation before relying on this safeguard.", className: `audit-check-${id}` }); }
    catch (failure) { checks.push({ id, label, passed: false, detail: failure instanceof Error ? failure.message : "Fixture raised an unexpected error.", className: `audit-check-${id}` }); }
  };
  const product: Product = { id: "AUDIT-ONLY", name: "Synthetic fixture", category: "Fixture", price: 12.25, stock: 10, image: "", description: "Synthetic, not inventory", dimensions: "", active: true };
  const settings: Settings = { depositType: "percent", depositValue: 25, deliveryFee: 20, taxRate: 7.5, checkoutUrl: "", originConfirmed: false };
  const order: Order = { id: "AUDIT-ORDER", customer: "Synthetic", email: "fixture@example.invalid", date: "2099-06-10", created: "2099-01-01", total: 100, deposit: 25, paid: 100, status: "Confirmed", lines: [{ productId: product.id, quantity: 6 }], address: "Not a real address", logisticsApproved: true, logistics: "Delivered" };
  const hold: InventoryBlock = { id: "AUDIT-HOLD", productId: product.id, start: "2099-06-09", end: "2099-06-11", quantity: 3, reason: "Synthetic inspection hold" };
  test("csv-completion-no-sku", "CSV completion assigns a stable SKU and reads owner-supplied each pricing", () => {
    const source = parseProductCsv("Item name,Availability,description,Images,Rental Price\nGold chair,24,Gold metal chair,,$10 each");
    const prepared = completeProductDocument(source, matchColumns(source.headers), [], ["Seating"], "fixture.csv");
    const [row] = reviewProductImport(prepared.document, matchColumns(prepared.document.headers), []);
    return !row.errors.length && row.product?.category === "Seating" && row.product.price === 10 && row.product.stock === 24 && !!row.product.description && !!row.product.dimensions && row.id.startsWith("CSV-");
  });
  test("csv-completion-safe-unknowns", "Completion does not invent prices, stock, photos or specifications", () => {
    const source = parseProductCsv("name,description\nCandelabra,");
    const prepared = completeProductDocument(source, matchColumns(source.headers), [], [], "fixture.csv");
    const [row] = reviewProductImport(prepared.document, matchColumns(prepared.document.headers), []);
    return !row.errors.length && !!row.product?.priceOnRequest && !!row.product.stockUnconfirmed && !row.product.image && row.product.dimensions.includes("not supplied") && needsRentalInquiry(row.product);
  });
  test("csv-completion-idempotent", "Reimporting the same SKU-less source updates only its proven source record", () => {
    const source = parseProductCsv("name,description\nCandelabra,");
    const first = completeProductDocument(source, matchColumns(source.headers), [], [], "fixture.csv").document;
    const [original] = reviewProductImport(first, matchColumns(first.headers), []);
    const catalog = [original.product!];
    const second = completeProductDocument(source, matchColumns(source.headers), catalog, [], "fixture.csv").document;
    const [row] = reviewProductImport(second, matchColumns(second.headers), catalog);
    return row.id === original.id && row.action === "Unchanged" && !row.errors.length;
  });
  test("csv-completion-source-match", "The exact attached inventory reuses variant SKUs without overwriting owner edits", () => {
    const catalog = inventoryAttachmentProducts.map((item, index) => index === 1 ? { ...item, price: 123 } : item);
    const prepared = completeProductDocument(inventorySheet, matchColumns(inventorySheet.headers), catalog, [], "inventory.csv");
    const rows = reviewProductImport(prepared.document, matchColumns(prepared.document.headers), catalog);
    return prepared.summary.sourceMatched && rows.length === catalog.length && rows.every(row => row.previous && !row.errors.length) && rows[1].product?.price === 123 && rows.filter(row => row.id.startsWith("GD-INV-019-")).length === 4 && rows[rows.length - 1]?.product?.active === false;
  });
  test("csv-completion-provenance-collision", "A generated SKU cannot overwrite an unrelated existing record", () => {
    const source = parseProductCsv("name,description\nCandelabra,");
    const prepared = completeProductDocument(source, matchColumns(source.headers), [], [], "fixture.csv").document;
    const [row] = reviewProductImport(prepared, matchColumns(prepared.headers), []);
    return rejects(() => completeProductDocument(source, matchColumns(source.headers), [{ ...row.product!, source: undefined }], [], "fixture.csv"));
  });
  test("csv-completion-no-name-duplicates", "A SKU-less row resembling existing inventory requires explicit identity", () => {
    const source = parseProductCsv("name,description\nSynthetic fixture,");
    return rejects(() => completeProductDocument(source, matchColumns(source.headers), [product], [], "fixture.csv"));
  });
  test("csv-safeguard-not-clearable", "Imported false flags cannot turn unknown stock or a zero rate into confirmed facts", () => {
    const source = parseProductCsv("sku,name,category,price,stock,price_on_request,stock_unconfirmed\nAUDIT-CSV,Fixture,Fixture,,,false,false");
    const [row] = reviewProductImport(source, matchColumns(source.headers), []);
    return !!row.product?.stockUnconfirmed && !!row.product.priceOnRequest && needsRentalInquiry(row.product);
  });
  test("same-stock-pool", "Bookings and holds consume the same stock", () => inventoryUsage(product, order.date, [order], [hold]).remaining === 1);
  test("inclusive-hold", "The final hold date remains unavailable", () => inventoryUsage(product, hold.end, [], [hold]).blocked === 3);
  test("pending-no-reservation", "Pending quotes do not reserve inventory", () => inventoryUsage(product, order.date, [{ ...order, status: "Pending" }], []).remaining === 10);
  test("sample-no-stock", "Sample orders do not consume real stock", () => inventoryUsage(product, order.date, [{ ...order, sample: true }], []).remaining === 10);
  test("peak-not-sum", "Separate event days use peak occupancy, not summed bookings", () => peakCommitment(product, [order, { ...order, id: "AUDIT-LATER", date: "2099-06-15" }], [], "2099-01-01").quantity === 6);
  test("range-boundary", "Range checks catch a booking inside a long hold", () => minimumFreeInRange(product, "2099-01-01", "2099-12-31", [order], []).quantity === 4);
  test("stock-floor", "An edit cannot reduce stock below existing commitments", () => rejects(() => assertProductChanges([product], [{ ...product, stock: 8 }], [order], [hold], "2099-01-01")));
  test("historical-source", "A product with order history cannot be deleted", () => rejects(() => assertProductChanges([product], [], [order], [], "2099-01-01")));
  test("hold-overbooking", "A hold cannot consume already booked units", () => rejects(() => assertBlockChanges([], [{ ...hold, quantity: 5 }], [product], [order])));
  test("hold-release", "Partial hold release preserves both outside portions", () => {
    const result = releaseHoldsInRange([{ ...hold, start: "2099-06-01", end: "2099-06-20" }], new Set([product.id]), "2099-06-08", "2099-06-12");
    return result.length === 2 && result[0].end === "2099-06-07" && result[1].start === "2099-06-13" && result.every(item => item.quantity === 3 && item.reason === hold.reason) && result[0].id !== result[1].id;
  });
  test("return-before-close", "Completion is blocked before physical return", () => !!reservationTransitionError(order, "Completed", [product], [order], [], settings));
  test("no-skipped-confirmation", "A pending quote cannot jump straight to completion", () => rejects(() => assertOrderChanges([{ ...order, status: "Pending", logistics: "Returned" }], [{ ...order, status: "Completed", logistics: "Returned" }], [product], [], settings)));
  test("returned-settled", "A returned, fully paid confirmed booking can complete", () => {
    assertOrderChanges([{ ...order, logistics: "Returned" }], [{ ...order, status: "Completed", logistics: "Returned" }], [product], [], settings); return true;
  });
  test("duplicate-lines", "Duplicate product lines cannot bypass a stock check", () => rejects(() => assertOrderChanges([order], [{ ...order, lines: [{ productId: product.id, quantity: 6 }, { productId: product.id, quantity: 6 }] }], [product], [], settings)));
  test("invalid-payment", "Invalid recorded payment amounts are rejected", () => rejects(() => assertOrderChanges([order], [{ ...order, paid: Number.NaN }], [product], [], settings)));
  test("dispatched-no-cancel", "Cancelling cannot release goods still with a client", () => rejects(() => assertOrderChanges([order], [{ ...order, status: "Cancelled" }], [product], [], settings)));
  test("dispatched-no-unconfirm", "Reverting to a quote cannot release dispatched stock", () => rejects(() => assertOrderChanges([order], [{ ...order, status: "Pending" }], [product], [], settings)));
  test("separate-return-release", "A return and cancellation cannot be combined to bypass saved return history", () => rejects(() => assertOrderChanges([order], [{ ...order, status: "Cancelled", logistics: "Returned" }], [product], [], settings)));
  test("no-dispatch-rewind", "Client possession cannot be erased by moving its label backwards", () => !!fulfillmentTransitionError(order, "Scheduled"));
  test("dispatch-before-delivery", "Delivery requires a previously recorded dispatch", () => !!fulfillmentTransitionError({ ...order, logistics: "Scheduled" }, "Delivered"));
  test("ready-before-collection", "Pickup collection requires a ready-for-pickup record", () => !!fulfillmentTransitionError({ ...order, eventDetails: { clientName: "", email: "", eventName: "", eventType: "", guests: "", tables: "", style: "", setting: "", focus: [], budget: "", fulfillment: "pickup", notes: "" }, logistics: "Scheduled" }, "Collected"));
  test("return-no-rewind", "A saved physical return cannot be removed by changing its label", () => !!fulfillmentTransitionError({ ...order, logistics: "Returned" }, "Delivered"));
  test("new-no-dispatch", "A new record cannot arrive already dispatched or returned", () => rejects(() => assertOrderChanges([], [{ ...order, status: "Pending", logistics: "Returned" }], [product], [], settings)));
  test("dispatched-lines-retained", "Dispatched rental lines cannot be edited to release original quantities", () => rejects(() => assertOrderChanges([order], [{ ...order, lines: [{ productId: product.id, quantity: 1 }] }], [product], [], settings)));
  test("sample-relabel", "A real reservation cannot be reclassified as a sample", () => rejects(() => assertOrderChanges([order], [{ ...order, sample: true }], [product], [], settings)));
  test("completion-history", "Completed bookings cannot be reopened by a status edit", () => {
    const completed: Order = { ...order, status: "Completed", logistics: "Returned" };
    return rejects(() => assertOrderChanges([completed], [{ ...completed, status: "Pending" }], [product], [], settings));
  });
  test("settlement-history", "Completed payment history cannot be silently reduced", () => {
    const completed: Order = { ...order, status: "Completed", logistics: "Returned" };
    return rejects(() => assertOrderChanges([completed], [{ ...completed, paid: 0 }], [product], [], settings));
  });
  test("pending-quantities", "Pending quotes still reject malformed rental quantities", () => rejects(() => assertOrderChanges([], [{ ...order, status: "Pending", logistics: "Unscheduled", lines: [{ productId: product.id, quantity: -1 }] }], [product], [], settings)));
  test("dated-price", "Seasonal prices include both boundary dates", () => {
    const dated = { ...product, priceRules: [{ id: "rate", label: "Fixture", start: "2099-06-10", end: "2099-06-11", price: 20 }] };
    return rentalRate(dated, "2099-06-10") === 20 && rentalRate(dated, "2099-06-11") === 20 && rentalRate(dated, "2099-06-12") === 12.25;
  });
  test("quote-arithmetic", "Quote subtotal, charges, tax and minimum reconcile", () => {
    const quote = calculateRentalQuote([{ productId: product.id, quantity: 2 }], [product], settings, "delivery", order.date);
    return quote.subtotal === 24.5 && quote.delivery === 20 && quote.tax === 3.34 && quote.total === 47.84 && quote.deposit === 11.96 && quote.balance === 35.88;
  });
  test("missing-not-free", "Missing products produce a review state, not a zero price", () => !Number.isFinite(calculateRentalQuote([{ productId: "MISSING", quantity: 1 }], [product], settings, "pickup", order.date).total));
  test("zero-not-free", "A restored zero rate is inquiry-only, never a free checkout", () => {
    const item = { ...product, price: 0 };
    return !hasRentalPrice(item) && rentalPriceLabel(item) === "Price on request" && needsRentalInquiry(item) && !calculateRentalQuote(order.lines, [item], settings, "pickup", order.date).ready;
  });
  test("zero-rate-boundary", "A zero rate requires an explicit price-on-request safeguard to save", () => rejects(() => assertProductChanges([product], [{ ...product, price: 0 }], [], [], "2099-01-01")) && !rejects(() => assertProductChanges([product], [{ ...product, price: 0, priceOnRequest: true }], [], [], "2099-01-01")));
  test("zero-seasonal-review", "A zero seasonal rate cannot bypass the positive base rate", () => !hasRentalPrice({ ...product, priceRules: [{ id: "zero", label: "Invalid free rate", start: order.date, end: order.date, price: 0 }] }));
  test("unknown-stock-quote", "Unconfirmed stock blocks quote totals even when its rate is known", () => {
    const item = { ...product, stockUnconfirmed: true };
    const quote = calculateRentalQuote(order.lines, [item], settings, "pickup", order.date);
    return needsRentalInquiry(item) && !quote.ready && !Number.isFinite(quote.total) && inventoryUsage(item, order.date, [], []).remaining === 0;
  });
  test("allocation-quote-gate", "Shared-finish allocation blocks quotes without erasing physical commitments", () => {
    const item = { ...product, availabilityOnRequest: true };
    return !calculateRentalQuote(order.lines, [item], settings, "pickup", order.date).ready && !!orderStockIssue({ ...order, status: "Pending" }, [], [item], []) && inventoryUsage(item, order.date, [order], [hold]).remaining === 1;
  });
  test("inactive-quote-gate", "An archived item cannot remain a priced checkout line", () => !calculateRentalQuote(order.lines, [{ ...product, active: false }], settings, "pickup", order.date).ready);
  test("source-missing-rates", "Every active missing source rate stays inquiry-only", () => {
    const items = inventoryAttachmentProducts.filter(item => item.active && item.priceOnRequest);
    return items.length === 4 && items.every(item => item.price === 0 && needsRentalInquiry(item) && rentalPriceLabel(item) === "Price on request");
  });
  test("source-packages", "Unknown package quantities never turn components into available sets", () => ["GD-INV-009", "GD-INV-022"].every(id => {
    const item = inventoryAttachmentProducts.find(item => item.id === id);
    return !!item && item.stock === 0 && item.stockUnconfirmed === true && needsRentalInquiry(item);
  }));
  test("source-shared-finishes", "Shared chair, tree and column finishes require explicit allocation", () => ["GD-INV-012", "GD-INV-014", "GD-INV-019-24", "GD-INV-019-36", "GD-INV-019-48", "GD-INV-019-60"].every(id => {
    const item = inventoryAttachmentProducts.find(item => item.id === id);
    return !!item && hasRentalPrice(item) && item.availabilityOnRequest === true && needsRentalInquiry(item);
  }));
  test("review-migration", "Safety defaults preserve owner prices and explicit allocation decisions", () => {
    const old = { ...product, id: "GD-INV-014", price: 7.25, stock: 250 };
    const reviewed = applyInventoryReviewRules(old);
    return reviewed.price === 7.25 && reviewed.stock === 250 && reviewed.availabilityOnRequest === true && applyInventoryReviewRules({ ...old, availabilityOnRequest: false }).availabilityOnRequest === false;
  });
  test("import-unknown-safe", "CSV blanks and zero rates create inquiry safeguards instead of free inventory", () => {
    const csv = parseProductCsv("sku,name,category,price,stock\nUNKNOWN,Unknown,Fixture,,\nZERO,Zero,Fixture,0,4");
    const rows = reviewProductImport(csv, matchColumns(csv.headers), []);
    return rows.every(row => !row.errors.length && !!row.product && needsRentalInquiry(row.product)) && rows[0].product?.stockUnconfirmed === true && rows[1].product?.priceOnRequest === true;
  });
  test("fixed-minimum-once", "Duplicate cart entries do not multiply a fixed product minimum", () => {
    const quoted = calculateRentalQuote([{ productId: product.id, quantity: 1 }, { productId: product.id, quantity: 1 }], [{ ...product, paymentRule: { type: "fixed", value: 10 } }], { ...settings, taxRate: 0 }, "pickup", order.date);
    return quoted.total === 24.5 && quoted.deposit === 10 && quoted.paymentLines.length === 1;
  });
  test("minimum-rounding", "A full-payment rule includes every allocated cent", () => {
    const catalog = [product, { ...product, id: "AUDIT-B" }, { ...product, id: "AUDIT-C" }].map(item => ({ ...item, price: 1 }));
    const quoted = calculateRentalQuote(catalog.map(item => ({ productId: item.id, quantity: 1 })), catalog, { ...settings, depositValue: 100, deliveryFee: 0.01, taxRate: 0 }, "delivery", order.date);
    return quoted.total === 3.01 && quoted.deposit === 3.01 && quoted.balance === 0 && Math.round(quoted.paymentLines.reduce((sum, item) => sum + item.amount, 0) * 100) === 301;
  });
  test("fixed-cent-rounding", "A shared one-cent minimum is not lost across three lines", () => {
    const catalog = [product, { ...product, id: "AUDIT-B" }, { ...product, id: "AUDIT-C" }].map(item => ({ ...item, price: 1 }));
    const quoted = calculateRentalQuote(catalog.map(item => ({ productId: item.id, quantity: 1 })), catalog, { ...settings, depositType: "fixed", depositValue: 0.01, taxRate: 0 }, "pickup", order.date);
    return quoted.deposit === 0.01 && quoted.paymentLines.filter(line => line.amount === 0.01).length === 1;
  });
  test("invalid-rule-review", "Malformed category payment rules invalidate the estimate instead of clamping", () => !Number.isFinite(calculateRentalQuote([{ productId: product.id, quantity: 1 }], [product], { ...settings, categoryPayments: { Fixture: { type: "percent", value: 150 } } }, "pickup", order.date).total));
  test("overlapping-price-review", "Overlapping seasonal rates require review instead of choosing the first", () => {
    const invalid: Product = { ...product, priceRules: [{ id: "A", label: "First", start: "2099-06-01", end: "2099-06-10", price: 20 }, { id: "B", label: "Second", start: "2099-06-10", end: "2099-06-20", price: 30 }] };
    return !Number.isFinite(rentalRate(invalid, order.date)) && rejects(() => assertProductChanges([product], [invalid], [], [], "2099-01-01"));
  });
  test("fractional-cent-rate", "Sub-cent seasonal rates are rejected at the shared product boundary", () => rejects(() => assertProductChanges([product], [{ ...product, priceRules: [{ id: "A", label: "Invalid precision", start: "2099-06-01", end: "2099-06-10", price: 1.001 }] }], [], [], "2099-01-01")));
  test("quote-safe-range", "Arithmetic overflow produces a review state", () => !Number.isFinite(calculateRentalQuote([{ productId: product.id, quantity: Number.MAX_SAFE_INTEGER }], [product], settings, "delivery", order.date).total));
  test("batch-stale", "A stale multi-record save changes no related records", () => {
    const saved = new Map([["categories", "newer"], ["products", "original"]]);
    const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value); }, removeItem: (key: string) => { saved.delete(key); } };
    return rejects(() => commitLocalBatch([{ key: "categories", expectedRaw: "stale", value: [] }, { key: "products", expectedRaw: "original", value: [] }], storage)) && saved.get("categories") === "newer" && saved.get("products") === "original";
  });
  test("batch-rollback", "A failed related save restores earlier writes without touching customer storage", () => {
    const saved = new Map([["categories", "original"], ["products", "original"]]);
    let fail = true;
    const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { if (key === "products" && fail) { fail = false; throw new Error("Synthetic quota failure"); } saved.set(key, value); }, removeItem: (key: string) => { saved.delete(key); } };
    return rejects(() => commitLocalBatch([{ key: "categories", expectedRaw: "original", value: [] }, { key: "products", expectedRaw: "original", value: [] }], storage)) && saved.get("categories") === "original" && saved.get("products") === "original";
  });
  test("batch-recovery-conflict", "Recovery refuses to overwrite an intervening edit", () => {
    const saved = new Map([["categories", "original"], ["products", "original"]]);
    const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { if (key === "products") { saved.set("categories", "intervening edit"); throw new Error("Synthetic failure"); } saved.set(key, value); }, removeItem: (key: string) => { saved.delete(key); } };
    return rejects(() => commitLocalBatch([{ key: "categories", expectedRaw: "original", value: [] }, { key: "products", expectedRaw: "original", value: [] }], storage)) && saved.get("categories") === "intervening edit";
  });
  test("csv-quoted", "CSV preserves quoted commas and multiline descriptions", () => {
    const csv = parseProductCsv('sku,name,description\nX,"Candle, brass","Line one\nLine two"');
    return csv.rows[0][1] === "Candle, brass" && csv.rows[0][2] === "Line one\nLine two";
  });
  test("csv-commitments", "CSV review rejects stock below the commitment floor", () => {
    const csv = parseProductCsv(`sku,name,category,price,stock\n${product.id},Synthetic fixture,Fixture,12.25,2`);
    const rows = reviewProductImport(csv, matchColumns(csv.headers), [product], {}, undefined, { orders: [order], blocks: [], today: "2099-01-01" });
    return rows[0].errors.length > 0;
  });
  test("safe-editorial-links", "Journal links reject executable and network-relative URLs", () => safeJournalLink("javascript:alert(1)") === "" && safeJournalLink("//example.com") === "" && safeJournalLink("/rentals") === "/rentals");
  test("hosted-payments", "Payment links reject credentials and unsupported providers", () => !validCheckoutUrl("https://user:password@buy.stripe.com/test") && !validCheckoutUrl("https://example.com/checkout") && validCheckoutUrl("https://buy.stripe.com/test"));
  return { at: new Date().toISOString(), kind: "Synthetic local regression fixtures", checks };
}
