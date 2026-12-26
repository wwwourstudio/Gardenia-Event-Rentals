import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type SetStateAction } from "react";
import { assetPath } from "./assets";
import { calculateRentalQuote, defaultEventPlan, rentalRate, type EventPlan } from "./quote";
import { sendStudioNotification, UnconfirmedSubmissionError, type Connections, type NotificationLog, type NotificationPayload } from "./notifications";
import { captureLocalInquiry } from "./studio-data";
import { usePreferenceStorage } from "./use-preference-storage";
import { connectionsKey, emptySettings, settingsKey, validateEmailConnection, validateRentalSettings } from "./studio-preferences";
import { markQuoteDelivery } from "./quote-requests";
import { refreshRentalCopy } from "./rental-copy";
import { useSharedBrowserState as useStored } from "./use-shared-browser-state";
import { usePublicWebsite } from "./public-website";
import { isEventDate } from "./public-validation";
import { validateAppliedTableEstimate } from "./table-planning";
import { assertBlockChanges, assertOrderChanges, assertProductChanges, readRentalRecords } from "./rental-integrity";
import { commitLocalBatch, type LocalBatchWrite } from "./local-batch";
import { calculateInventoryUsage } from "./inventory-allocation";
import type { RentalChargePolicy } from "./rental-charge-policy";
import type { RentalPricingSnapshot } from "./quote";
import { addInventoryAttachment, applyInventoryReviewRules, inventoryAttachmentProducts, inventoryImportId, inventoryImportKey, publishedAttachmentProducts } from "../data/inventory-sheet";
import { needsRentalInquiry } from "./rental-pricing";
import { useStudio } from "./studio-store";
import { decideRentalSnapshotAdoption, rentalSnapshotNotice, type RentalSnapshotIssue, type RentalSnapshotArea } from "./rental-snapshot-policy";

export type PaymentRule = { type: "percent" | "fixed"; value: number };
export type PriceRule = { id: string; label: string; start: string; end: string; price: number };
export type InventoryBlock = { id: string; productId: string; start: string; end: string; quantity: number; reason: string };
export type Product = { id: string; name: string; category: string; price: number; stock: number; image: string; images?: string[]; paymentRule?: PaymentRule; priceRules?: PriceRule[]; description: string; dimensions: string; active: boolean; featured?: boolean; className?: string; priceOnRequest?: boolean; stockUnconfirmed?: boolean; availabilityOnRequest?: boolean; availabilityNote?: string; unitLabel?: string; source?: { importId: string; file: string; record: number; line: number; originalName: string; originalDescription: string; originalPrice: string; originalAvailability: string; reviewNotes: string[] } };
export type CartLine = { productId: string; quantity: number };
export type OrderStatus = "Confirmed" | "Pending" | "Completed" | "Cancelled";
export type Order = { id: string; customer: string; email: string; phone?: string; date: string; created: string; total: number; deposit: number; paid: number; status: OrderStatus; lines: CartLine[]; address: string; sample?: boolean; eventDetails?: EventPlan; pricingSnapshot?: RentalPricingSnapshot; logistics?: "Unscheduled" | "Scheduled" | "Out for delivery" | "Delivered" | "Ready for pickup" | "Collected" | "Returned"; paymentLink?: string; approvedAmount?: number; logisticsApproved?: boolean; receiptUrl?: string };
export type Settings = { depositType: "percent" | "fixed"; depositValue: number; deliveryFee: number; checkoutUrl: string; taxRate: number; categoryPayments?: Record<string, PaymentRule>; deliveryOrigin?: string; originConfirmed?: boolean; pricing?: RentalChargePolicy };
const defaultCategories = ["Candlelight", "Arches & backdrops", "Tabletop & glassware", "Tables & linens", "Pedestals", "Decorative walls", "Tablecloths", "Sweetheart Tables"];
const emptyProducts: Product[] = [];
const emptyBlocks: InventoryBlock[] = [];
const emptyConnections: Connections = { formEndpoint: "", attachments: false };
const categoriesKey = "gardenia-rental-categories-v1";
export const money = (value: number) => Number.isFinite(value) ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value) : "Requires review";
export function dateAfter(days: number) { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
export function displayDate(date: string) {
  if (!date) return "Choose a date";
  const parsed = new Date(`${date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return "Date needs review";
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
// Migration fingerprints only. These illustrative products are never seeded again.
const legacyDemoProducts: Product[] = [
  { id: "GD-001", name: "The golden candelabra", category: "Candlelight", price: 38, stock: 24, image: assetPath("mercury-stock/adobe-stock-467546595-8e10789dd9ef.jpg"), description: "An elegant centerpiece for an evening that glows. Gold-finish metal with five arms. Candles and floral styling are not included.", dimensions: "30 in. tall · Gold finish · 24-hour rental", active: true, featured: true },
  { id: "GD-002", name: "Glass hurricane trio", category: "Candlelight", price: 18, stock: 40, image: assetPath("mercury-stock/adobe-stock-700235436-2ac5567d66f9.jpg"), description: "A trio of clear glass hurricanes in graduated heights. Beautiful in clusters along the aisle or at the center of your table. Candles not included.", dimensions: "Set of 3 · 8, 10 & 12 in. · 24-hour rental", active: true },
  { id: "GD-003", name: "The golden circle arch", category: "Arches & backdrops", price: 185, stock: 4, image: assetPath("mercury-stock/adobe-stock-489710838-a4f7345c5e44.jpg"), description: "Frame your most meaningful moment with a timeless gold circle. Freestanding frame rental only; floral design is quoted separately.", dimensions: "7 ft. diameter · Metal frame · 24-hour rental", active: true, featured: true },
  { id: "GD-004", name: "Classic crystal goblet", category: "Tabletop & glassware", price: 3.5, stock: 200, image: assetPath("mercury-stock/adobe-stock-305507111-0620b1c6c397.jpg"), description: "Beautifully clear stemware that complements every place setting. Professionally cleaned and ready for your celebration.", dimensions: "12 oz. · Clear glass · Rented individually", active: true },
  { id: "GD-005", name: "Champagne charger plate", category: "Tabletop & glassware", price: 4, stock: 150, image: assetPath("mercury-stock/adobe-stock-285874270-c842f4fe8bf2.jpg"), description: "A warm metallic detail that brings your tablescape together. Decorative charger; dinnerware and cutlery are not included.", dimensions: "13 in. diameter · Champagne gold · Decorative use", active: true, featured: true },
  { id: "GD-006", name: "Ivory garden table linen", category: "Tables & linens", price: 28, stock: 35, image: assetPath("mercury-stock/adobe-stock-259306023-aff63fb11996.jpg"), description: "Soft ivory linen with a graceful drape, the perfect foundation for a layered tablescape. Laundering included.", dimensions: "120 in. round · Ivory · 24-hour rental", active: true },
  { id: "GD-007", name: "White display pedestal", category: "Pedestals", price: 45, stock: 12, image: assetPath("mercury-stock/adobe-stock-216928343-0eb145806543.jpg"), description: "A clean-lined pedestal for a statement floral arrangement, welcome display, or sculptural detail. Flowers and accessories not included.", dimensions: "36 in. tall · White finish · Indoor use", active: true },
  { id: "GD-008", name: "The sweetheart table", category: "Tables & linens", price: 150, stock: 3, image: assetPath("mercury-stock/adobe-stock-294651920-acbecfed0b8f.jpg"), description: "A special place for the two of you. Our intimate sweetheart table makes a lovely focal point for your reception. Styling is additional.", dimensions: "48 × 24 in. · Seats 2 · 24-hour rental", active: true }
];
function removeDemoProducts(saved: Product[]) {
  let referenced = new Set<string>();
  try {
    const realOrders = (JSON.parse(localStorage.getItem("gardenia-orders-v1") ?? "[]") as Order[]).filter(order => !order.sample);
    const savedHolds = JSON.parse(localStorage.getItem("gardenia-inventory-blocks-v1") ?? "[]") as InventoryBlock[];
    referenced = new Set([...realOrders.flatMap(order => order.lines.map(line => line.productId)), ...savedHolds.map(block => block.productId)]);
  } catch { return saved; } // Never remove inventory if order history cannot be read.
  return saved.filter(product => referenced.has(product.id) || !legacyDemoProducts.some(legacy =>
    Object.keys(product).length === Object.keys(legacy).length &&
    (Object.keys(legacy) as (keyof Product)[]).every(key => JSON.stringify(product[key]) === JSON.stringify(legacy[key]))
  ));
}
const reviewProduct = (product: Product) => applyInventoryReviewRules(refreshRentalCopy(product));

function useRentalState() {
  const { content, useLocalContent } = usePublicWebsite();
  const studio = useStudio();
  const [snapshotIssues, setSnapshotIssues] = useState<Partial<Record<RentalSnapshotArea, RentalSnapshotIssue>>>({});
  const updateSnapshotIssue = (area: RentalSnapshotArea, issue: RentalSnapshotIssue | undefined) => {
    setSnapshotIssues(previous => previous[area] === issue ? previous : { ...previous, [area]: issue });
  };
  const blockedArea = (["inventory", "inventory holds", "orders"] as const).find(area => snapshotIssues[area]);
  const snapshotWarning = useLocalContent && studio.user && studio.cloud && blockedArea
    ? rentalSnapshotNotice(blockedArea, snapshotIssues[blockedArea]!)
    : "";
  const [storedConnections, setConnections, adoptConnections] = usePreferenceStorage<Connections>(connectionsKey, { formEndpoint: "", attachments: false });
  const connections = useLocalContent ? storedConnections : content?.connections ?? emptyConnections;
  const [notifications, setNotifications] = useStored<NotificationLog[]>("gardenia-notifications-v1", [], saved => Array.isArray(saved) ? saved.filter(entry => !(entry as NotificationLog & { sample?: boolean; demo?: boolean }).sample && !(entry as NotificationLog & { demo?: boolean }).demo) : []);
  const notifyStudio = async (payload: NotificationPayload) => {
    if (payload.kind !== "Connection test" && payload.kind !== "Quote downloaded") captureLocalInquiry({ name: payload.name, email: payload.email, subject: `${payload.kind} · ${payload.reference}`, body: payload.message });
    const id = crypto.randomUUID();
    const entry: NotificationLog = { id, kind: payload.kind, reference: payload.reference, created: new Date().toISOString(), state: "sending", detail: "Contacting hosted email service" };
    // Logging is best-effort. A full device must neither block a real send nor
    // turn a provider-accepted request into a reported delivery failure.
    const log = (state: NotificationLog["state"], detail: string) => {
      try { setNotifications(previous => [{ ...entry, state, detail }, ...previous.filter(item => item.id !== id)].slice(0, 40)); }
      catch { /* The actual provider outcome remains authoritative. */ }
    };
    log("sending", entry.detail);
    try {
      await sendStudioNotification(connections, payload);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Email service unavailable. Use your email app instead.";
      const unconfirmed = error instanceof UnconfirmedSubmissionError;
      try { markQuoteDelivery(payload.reference, unconfirmed ? "Delivery unconfirmed" : "Send failed"); } catch { /* Preserve the original delivery error. */ }
      log(unconfirmed ? "unknown" : "failed", message);
      throw error instanceof Error ? error : new Error(message);
    }
    try { markQuoteDelivery(payload.reference, "Accepted by form service"); } catch { setNotice("The form service accepted the request, but its local delivery status could not be saved. Keep your reference; do not resend."); }
    log("accepted", "Accepted by form service; inbox delivery not verified");
  };
  const [storedProducts, storeProducts, adoptProducts] = useStored<Product[]>("gardenia-products-v1", inventoryAttachmentProducts, saved => removeDemoProducts(saved).map(reviewProduct));
  // Ship the attached inventory with the site, not just this browser. A later
  // Studio release records the import so archiving/deletion stays authoritative.
  const releasedProducts = content?.inventoryImports?.includes(inventoryImportId) ? content.products : content ? addInventoryAttachment(content.products).filter(product => product.active) : publishedAttachmentProducts;
  const products = useLocalContent ? storedProducts : releasedProducts.map(applyInventoryReviewRules);
  const [orders, storeOrders, adoptOrders] = useStored<Order[]>("gardenia-orders-v1", [], saved => saved.filter(order => !order.sample));
  const [storedSettings, setSettings, adoptSettings] = usePreferenceStorage<Settings>(settingsKey, emptySettings);
  const settings = useLocalContent ? storedSettings : content?.settings ?? emptySettings;
  const [storedCategories, , adoptCategories] = useStored<string[]>(categoriesKey, defaultCategories, saved => Array.isArray(saved) && saved.every(name => typeof name === "string" && !!name.trim()) ? [...new Set(saved)] : defaultCategories);
  const savedCategories = useLocalContent ? storedCategories : content?.categories ?? defaultCategories;
  // Keep existing inventory and payment-rule categories visible during migration.
  // Once renamed or deleted, no static list can silently recreate them.
  const categories = [...new Set([...savedCategories, ...products.map(product => product.category), ...Object.keys(settings.categoryPayments ?? {})])].filter(Boolean);
  const categoryName = (input: string, previous?: string) => {
    const name = input.trim().replace(/\s+/g, " ");
    if (!name || name.length > 80) throw new Error("Enter a category name between 1 and 80 characters.");
    if (["all", "all rentals", "__proto__", "prototype", "constructor"].includes(name.toLowerCase())) throw new Error("This name is reserved. Choose another category name.");
    if (categories.some(item => item !== previous && item.toLowerCase() === name.toLowerCase())) throw new Error("A category with this name already exists. Choose a different name.");
    return name;
  };
  const commitCategories = (nextCategories: string[], nextProducts: Product[], nextSettings: Settings) => {
    if (snapshotWarning && nextProducts !== products) throw new Error("Cloud inventory is not fully confirmed. Keep your catalog draft and review the snapshot before saving.");
    const baseline = <T,>(key: string, fallback: T, expected: T, normalize: (value: T) => T = value => value) => {
      let raw: string | null; let latest: T;
      try { raw = localStorage.getItem(key); latest = raw === null ? fallback : JSON.parse(raw) as T; }
      catch { throw new Error("Related category records could not be read. Nothing was saved; keep your draft and restore storage access."); }
      if (JSON.stringify(normalize(latest)) !== JSON.stringify(expected)) throw new Error("Categories, inventory or pricing changed in another tab. Nothing was saved. Keep your draft and review the latest records before retrying.");
      return raw;
    };
    // Validate BEFORE persisting: writing products first would let the shared
    // setter mistake the stale replacement for the current catalog.
    const categoryRaw = baseline(categoriesKey, defaultCategories, storedCategories, value => {
      if (!Array.isArray(value) || value.some(name => typeof name !== "string" || !name.trim())) throw new Error("Saved categories need recovery before editing.");
      return [...new Set(value)];
    });
    const productRaw = baseline<Product[]>("gardenia-products-v1", [], storedProducts, value => removeDemoProducts(value).map(reviewProduct));
    const settingsRaw = baseline(settingsKey, emptySettings, storedSettings);
    assertProductChanges(storedProducts, nextProducts, readRentalRecords("gardenia-orders-v1", orders), readRentalRecords("gardenia-inventory-blocks-v1", storedBlocks), dateAfter(0));
    const issue = validateRentalSettings(nextSettings);
    if (issue) throw new Error(issue.message);
    const writes: LocalBatchWrite[] = [{ key: categoriesKey, expectedRaw: categoryRaw, value: nextCategories }];
    if (nextProducts !== products) writes.push({ key: "gardenia-products-v1", expectedRaw: productRaw, value: nextProducts });
    if (nextSettings !== settings) writes.push({ key: settingsKey, expectedRaw: settingsRaw, value: nextSettings });
    commitLocalBatch(writes);
    adoptCategories(nextCategories);
    if (nextProducts !== products) {
      adoptProducts(nextProducts);
      if (studio.user && studio.cloud) void studio.syncProductChanges(storedProducts, nextProducts).catch(() => setNotice("Saved locally. Cloud rental sync could not complete; retry in Data & access."));
    }
    if (nextSettings !== settings) adoptSettings(nextSettings);
  };
  const addCategory = (input: string) => {
    const name = categoryName(input);
    commitCategories([...categories, name], products, settings);
    return name;
  };
  const renameCategory = (previous: string, input: string) => {
    if (!categories.includes(previous)) throw new Error("This category no longer exists. Close the editor and try again.");
    const name = categoryName(input, previous);
    if (name === previous) return name;
    const rules = Object.entries(settings.categoryPayments ?? {});
    const nextSettings = rules.some(([key]) => key === previous) ? { ...settings, categoryPayments: Object.fromEntries(rules.map(([key, value]) => [key === previous ? name : key, value])) } : settings;
    commitCategories(categories.map(item => item === previous ? name : item), products.map(product => product.category === previous ? { ...product, category: name } : product), nextSettings);
    return name;
  };
  const deleteCategory = (name: string, replacement = "") => {
    if (!categories.includes(name)) throw new Error("This category no longer exists. Close the editor and try again.");
    const assigned = products.some(product => product.category === name);
    if (assigned && (!replacement || replacement === name || !categories.includes(replacement))) throw new Error("Choose another category for the assigned products before deleting.");
    const rules = Object.entries(settings.categoryPayments ?? {});
    const nextSettings = rules.some(([key]) => key === name) ? { ...settings, categoryPayments: Object.fromEntries(rules.filter(([key]) => key !== name)) } : settings;
    commitCategories(categories.filter(item => item !== name), assigned ? products.map(product => product.category === name ? { ...product, category: replacement } : product) : products, nextSettings);
  };
  const restorePreferences = (next: { settings: Settings; connections: Connections }) => {
    const settingsIssue = validateRentalSettings(next.settings);
    const connectionIssue = validateEmailConnection(next.connections);
    if (settingsIssue || connectionIssue) throw new Error(settingsIssue?.message || connectionIssue);
    const beforeSettings = localStorage.getItem(settingsKey);
    const beforeConnections = localStorage.getItem(connectionsKey);
    commitLocalBatch([{ key: settingsKey, expectedRaw: beforeSettings, value: next.settings }, { key: connectionsKey, expectedRaw: beforeConnections, value: next.connections }]);
    adoptSettings(next.settings); adoptConnections(next.connections);
  };
  const [cart, setCart] = useStored<CartLine[]>("gardenia-cart-v1", [], saved => saved.filter(line => typeof line.productId === "string" && Number.isSafeInteger(line.quantity) && line.quantity > 0));
  const [eventDate, setEventDate] = useStored<string>("gardenia-date-v1", "");
  const [address, setAddress] = useStored<string>("gardenia-address-v1", "");
  const [eventPlan, storeEventPlan] = useStored<EventPlan>("gardenia-event-plan-v1", defaultEventPlan, validateAppliedTableEstimate);
  const setEventPlan = (next: SetStateAction<EventPlan>) => storeEventPlan(previous => validateAppliedTableEstimate(typeof next === "function" ? next(previous) : next));
  // Orphaned holds need review, not silent deletion during a catalog migration.
  const [storedBlocks, storeBlocks, adoptBlocks] = useStored<InventoryBlock[]>("gardenia-inventory-blocks-v1", []);
  const blocks = useLocalContent ? storedBlocks : content?.blocks ?? emptyBlocks;
  const latestProductsRef = useRef(storedProducts);
  const latestBlocksRef = useRef(storedBlocks);
  const latestOrdersRef = useRef(orders);
  latestProductsRef.current = storedProducts;
  latestBlocksRef.current = storedBlocks;
  latestOrdersRef.current = orders;
  // Adopt cloud snapshots safely when the owner is signed in. Always compare
  // against live refs and preserve records with pending offline/in-flight edits.
  const mergeWithPending = <T extends { id: string }>(incoming: T[], local: T[], pending: Map<string, "set" | "delete">): T[] => {
    if (pending.size === 0) return incoming;
    const localById = new Map(local.map(item => [item.id, item]));
    const result: T[] = [];
    const seen = new Set<string>();
    for (const item of incoming) {
      const pendingOp = pending.get(item.id);
      if (pendingOp === "delete") continue;
      if (pendingOp === "set" && localById.has(item.id)) {
        result.push(localById.get(item.id)!);
      } else {
        result.push(item);
      }
      seen.add(item.id);
    }
    for (const [id, op] of pending) {
      if (op === "set" && !seen.has(id) && localById.has(id)) {
        result.unshift(localById.get(id)!);
      }
    }
    return result;
  };
  useEffect(() => {
    if (!studio.user || !studio.cloud || !studio.productsLoaded) return;
    const current = latestProductsRef.current;
    const sourceById = new Map(current.filter(item => item.source).map(item => [item.id, item.source]));
    const incoming = studio.syncedProducts.map(item => {
      const source = sourceById.get(item.id);
      return reviewProduct(source ? { ...item, source } : item);
    });
    const merged = mergeWithPending(incoming, current, studio.pendingIds.products);
    // Counts are limited by studio-store's existing queries (200). No server/cache
    // or completeness metadata is available yet; never infer a deletion.
    const decision = decideRentalSnapshotAdoption(studio.syncedProducts.length, 200, current, merged);
    if (decision.adopt === false) {
      updateSnapshotIssue("inventory", decision.reason);
      return;
    }
    updateSnapshotIssue("inventory", undefined);
    if (JSON.stringify(merged) !== JSON.stringify(current)) {
      try { localStorage.setItem("gardenia-products-v1", JSON.stringify(merged)); } catch { /* Keep in memory if storage is blocked. */ }
      latestProductsRef.current = merged;
      adoptProducts(merged);
    }
  }, [studio.user, studio.cloud, studio.productsLoaded, studio.syncedProducts, studio.pendingIds.products, useLocalContent]);
  useEffect(() => {
    if (!studio.user || !studio.cloud || !studio.blocksLoaded) return;
    const current = latestBlocksRef.current;
    const merged = mergeWithPending(studio.syncedBlocks, current, studio.pendingIds.blocks);
    // Counts are limited by studio-store's existing queries (200). No server/cache
    // or completeness metadata is available yet; never infer a deletion.
    const decision = decideRentalSnapshotAdoption(studio.syncedBlocks.length, 200, current, merged);
    if (decision.adopt === false) {
      updateSnapshotIssue("inventory holds", decision.reason);
      return;
    }
    updateSnapshotIssue("inventory holds", undefined);
    if (JSON.stringify(merged) !== JSON.stringify(current)) {
      try { localStorage.setItem("gardenia-inventory-blocks-v1", JSON.stringify(merged)); } catch { /* Keep in memory if storage is blocked. */ }
      latestBlocksRef.current = merged;
      adoptBlocks(merged);
    }
  }, [studio.user, studio.cloud, studio.blocksLoaded, studio.syncedBlocks, studio.pendingIds.blocks, useLocalContent]);
  useEffect(() => {
    if (!studio.user || !studio.cloud || !studio.ordersLoaded) return;
    const current = latestOrdersRef.current;
    const merged = mergeWithPending(studio.syncedOrders, current, studio.pendingIds.orders);
    // Counts are limited by studio-store's existing queries (100). No server/cache
    // or completeness metadata is available yet; never infer a deletion.
    const decision = decideRentalSnapshotAdoption(studio.syncedOrders.length, 100, current, merged);
    if (decision.adopt === false) {
      updateSnapshotIssue("orders", decision.reason);
      return;
    }
    updateSnapshotIssue("orders", undefined);
    if (JSON.stringify(merged) !== JSON.stringify(current)) {
      try { localStorage.setItem("gardenia-orders-v1", JSON.stringify(merged)); } catch { /* Keep in memory if storage is blocked. */ }
      latestOrdersRef.current = merged;
      adoptOrders(merged);
    }
  }, [studio.user, studio.cloud, studio.ordersLoaded, studio.syncedOrders, studio.pendingIds.orders, useLocalContent]);
  // Guard every editor, importer and board at the shared write boundary. Read
  // the other local stores again, not just their potentially stale React lists.
  const setProducts = (change: SetStateAction<Product[]>) => {
    if (snapshotWarning) throw new Error("Cloud inventory is not fully confirmed. Keep your catalog draft and review the snapshot before saving.");
    let beforeSnapshot: Product[] = [];
    let afterSnapshot: Product[] = [];
    storeProducts(latest => {
      beforeSnapshot = latest;
      const next = typeof change === "function" ? change(latest) : change;
      assertProductChanges(latest, next, readRentalRecords("gardenia-orders-v1", orders), readRentalRecords("gardenia-inventory-blocks-v1", storedBlocks), dateAfter(0));
      afterSnapshot = next;
      return next;
    });
    if (studio.user && studio.cloud && afterSnapshot !== beforeSnapshot) {
      void studio.syncProductChanges(beforeSnapshot, afterSnapshot).catch(() => setNotice("Saved locally. Cloud rental sync could not complete; retry in Data & access."));
    }
  };
  const setBlocks = (change: SetStateAction<InventoryBlock[]>) => {
    if (snapshotWarning) throw new Error("Cloud inventory is not fully confirmed. Keep your hold draft and review the snapshot before saving.");
    let beforeSnapshot: InventoryBlock[] = [];
    let afterSnapshot: InventoryBlock[] = [];
    storeBlocks(latest => {
      beforeSnapshot = latest;
      const next = typeof change === "function" ? change(latest) : change;
      assertBlockChanges(latest, next, readRentalRecords("gardenia-products-v1", storedProducts), readRentalRecords("gardenia-orders-v1", orders));
      afterSnapshot = next;
      return next;
    });
    if (studio.user && studio.cloud && afterSnapshot !== beforeSnapshot) {
      void studio.syncBlockChanges(beforeSnapshot, afterSnapshot).catch(() => setNotice("Saved locally. Cloud inventory hold sync could not complete; retry in Data & access."));
    }
  };
  const setOrders = (change: SetStateAction<Order[]>) => {
    if (snapshotWarning) throw new Error("Cloud rental records are not fully confirmed. Keep your booking draft and review the snapshot before saving.");
    let beforeSnapshot: Order[] = [];
    let afterSnapshot: Order[] = [];
    storeOrders(latest => {
      beforeSnapshot = latest;
      const next = typeof change === "function" ? change(latest) : change;
      let currentSettings = storedSettings;
      try { const raw = localStorage.getItem(settingsKey); if (raw !== null) currentSettings = JSON.parse(raw) as Settings; }
      catch { throw new Error("Saved pricing policies could not be read. Your draft is kept; restore storage before changing a booking."); }
      assertOrderChanges(latest, next, readRentalRecords("gardenia-products-v1", storedProducts).map(reviewProduct), readRentalRecords("gardenia-inventory-blocks-v1", storedBlocks), currentSettings);
      afterSnapshot = next;
      return next;
    });
    if (studio.user && studio.cloud && afterSnapshot !== beforeSnapshot) {
      void studio.syncOrderChanges(beforeSnapshot, afterSnapshot).catch(() => setNotice("Saved locally. Cloud booking sync could not complete; retry in Data & access."));
    }
  };
  // Also clean an already-open workspace during hot refresh, not just new sessions.
  // Keep migration writes device-local so opening the app never triggers cloud writes.
  useEffect(() => {
    try {
      if (localStorage.getItem(inventoryImportKey) !== JSON.stringify(inventoryImportId)) {
        const raw = localStorage.getItem("gardenia-products-v1");
        const latest = raw === null ? inventoryAttachmentProducts : JSON.parse(raw) as Product[];
        if (!Array.isArray(latest)) throw new Error("Recover the saved catalog before importing.");
        const next = addInventoryAttachment(removeDemoProducts(latest).map(reviewProduct));
        assertProductChanges(latest, next, readRentalRecords("gardenia-orders-v1", orders), readRentalRecords("gardenia-inventory-blocks-v1", storedBlocks), dateAfter(0));
        commitLocalBatch([{ key: "gardenia-products-v1", expectedRaw: raw, value: next }, { key: inventoryImportKey, expectedRaw: localStorage.getItem(inventoryImportKey), value: inventoryImportId }]);
        adoptProducts(next);
      } else {
        storeProducts(latest => removeDemoProducts(latest).map(reviewProduct));
      }
      storeOrders(previous => previous.some(order => order.sample) ? previous.filter(order => !order.sample) : previous);
    } catch { setNotice("Saved inventory needs review. No automatic cleanup was applied to the affected records; keep a backup and review them in Studio."); }
  }, []);
  // Keep requested items when switching between preview and deployed releases.
  // A removed/inactive item fails cartValid and can be reviewed or removed by
  // the visitor instead of silently deleting an in-progress quote.
  const [bagOpen, setBagOpen] = useState(false);
  const [temporaryNotice, setNotice] = useState("");
  const notice = snapshotWarning || temporaryNotice;
  useEffect(() => { if (temporaryNotice) { const id = window.setTimeout(() => setNotice(""), 3500); return () => window.clearTimeout(id); } }, [temporaryNotice]);
  const available = (id: string, date = eventDate) => {
    // A retained local baseline is useful for review, not authorizing an
    // allocation. Returning no allocatable quantity fails closed; the existing
    // persistent notice explains that this does not establish zero live stock.
    if (snapshotWarning) return 0;
    const product = products.find(item => item.id === id);
    return product?.active && !needsRentalInquiry(product) && isEventDate(date) ? calculateInventoryUsage(product, date, useLocalContent ? orders : [], blocks).remaining : 0;
  };
  const addToCart = (id: string, quantity = 1) => {
    if (snapshotWarning) return false;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || !products.find(p => p.id === id)?.active) return false;
    if (products.some(product => product.id === id && needsRentalInquiry(product))) { setNotice("This piece needs studio confirmation of its rate, rental units or finish allocation. Please inquire; it has not been added as a free rental."); return false; }
    if (!isEventDate(eventDate)) { setNotice("Select a current or future event date before adding pieces. Your existing quote is kept."); return false; }
    let added = false;
    // useStored resolves synchronously against the newest persisted cart. Check
    // that value too, so an addition from another tab cannot exceed the limit.
    try {
      setCart(prev => {
        const exists = prev.some(line => line.productId === id);
        const next = prev.filter(line => line.productId === id).reduce((sum, line) => sum + line.quantity, 0) + quantity;
        if (!Number.isSafeInteger(next) || next > available(id)) return prev;
        added = true;
        return exists ? [...prev.filter(line => line.productId !== id), { productId: id, quantity: next }] : [...prev, { productId: id, quantity }];
      });
    } catch { setNotice("Your addition could not be saved because browser storage is unavailable. Your existing quote is kept; free space and try again."); return false; }
    if (!added) { setNotice("This quantity exceeds the current inventory snapshot. Adjust the number or explore another date; nothing is reserved."); return false; }
    setNotice("A thoughtful addition to your celebration. Added to your rental quote.");
    return true;
  };
  const updateQuantity = (id: string, quantity: number, date = eventDate) => {
    if (!Number.isSafeInteger(quantity) || quantity < 0) return false;
    if (quantity > 0 && snapshotWarning) return false;
    if (quantity > 0 && products.some(product => product.id === id && needsRentalInquiry(product))) { setNotice("This piece needs studio review before it can be included in a calculated quote. Your selection is kept."); return false; }
    if (quantity > 0 && !products.find(product => product.id === id)?.active) { setNotice("This rental is no longer listed. Your selection is kept; remove it or ask Gardenia for an alternative."); return false; }
    // Only an explicit removal may delete a selection. A stock change must not
    // silently erase it while the visitor is trying to edit the quantity.
    if (quantity > 0 && quantity > available(id, date)) {
      setNotice("That quantity exceeds the current inventory snapshot. Your selection is kept; choose a smaller quantity, remove it, or ask Gardenia for help.");
      return false;
    }
    let updated = false;
    try {
      setCart(prev => {
        if (!prev.some(line => line.productId === id)) return prev;
        updated = true;
        return quantity === 0 ? prev.filter(line => line.productId !== id) : [...prev.filter(line => line.productId !== id), { productId: id, quantity }];
      });
    } catch { setNotice("Your quote change could not be saved because browser storage is unavailable. Your previous selections are kept; free space and try again."); return false; }
    return updated;
  };
  const rate = (product: Product) => rentalRate(product, eventDate);
  const estimate = (lines: CartLine[]) => calculateRentalQuote(lines, products, settings, eventPlan.fulfillment, eventDate, eventPlan.damageWaiver);
  const pricing = estimate(cart);
  const { subtotal, delivery, tax, total, deposit, paymentLines } = pricing;
  const quantities = new Map<string, number>();
  cart.forEach(line => quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity));
  const cartValid = cart.length > 0 && cart.every(line => Number.isSafeInteger(line.quantity) && line.quantity >= 1) && [...quantities].every(([id, quantity]) => Number.isSafeInteger(quantity) && quantity <= available(id) && products.some(product => product.id === id && product.active && !needsRentalInquiry(product)));
  return { products, setProducts, categories, addCategory, renameCategory, deleteCategory, orders, setOrders, settings, setSettings, restorePreferences, blocks, setBlocks, cart, setCart, eventDate, setEventDate, address, setAddress, eventPlan, setEventPlan, bagOpen, setBagOpen, notice, setNotice, available, addToCart, updateQuantity, rate, estimate, pricing, subtotal, delivery, tax, total, deposit, paymentLines, cartValid, connections, setConnections, notifications, setNotifications, notifyStudio };
}
const RentalContext = createContext<ReturnType<typeof useRentalState> | null>(null);
export function RentalProvider({ children }: { children: ReactNode }) { const value = useRentalState(); return <RentalContext.Provider value={value}>{children}</RentalContext.Provider>; }
export function useRentals() { const value = useContext(RentalContext); if (!value) throw new Error("RentalProvider is required"); return value; }
