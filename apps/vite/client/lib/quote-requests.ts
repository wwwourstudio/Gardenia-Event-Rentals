import { useSyncExternalStore } from "react";
import type { Order, Product } from "./rental-store";
import type { StudioMessage } from "./studio-data";
import type { RentalPricingSnapshot } from "./quote";
import { assertUnusedRentalReference } from "./reservation-workflow";

export const quoteStages = ["New", "Reviewing", "Quoted", "Closed"] as const;
export type QuoteStage = typeof quoteStages[number];
export type QuoteDelivery = "Prepared locally" | "Accepted by form service" | "Delivery unconfirmed" | "Send failed" | "Legacy local record";
export type QuoteRequestItem = { productId: string; name: string; quantity: number; unitPrice: number | null };
export type QuoteRequest = {
  id: string; created: string; updated: string; source: "Rentals" | "Design inquiry";
  name: string; email: string; phone: string; date: string; flexibleDate: boolean;
  venue: string; occasion: string; guests: string; budget: string; fulfillment: string;
  services: string[]; vision: string; inspiration: string; items: QuoteRequestItem[];
  estimate?: { subtotal: number; delivery: number; tax: number; total: number; minimum: number };
  pricingSnapshot?: RentalPricingSnapshot;
  savedTotal?: number;
  message: string; orderId?: string; stage: QuoteStage; archived: boolean;
  delivery: QuoteDelivery; internalNotes: string; history: { date: string; text: string }[];
};
export type QuoteRequestInput = Omit<QuoteRequest, "created" | "updated" | "stage" | "archived" | "delivery" | "internalNotes" | "history"> & { created?: string; delivery?: QuoteDelivery };
const key = "gardenia-quote-requests-v1";
const eventName = "gardenia-quote-requests-update";
const empty: QuoteRequest[] = [];
let cachedRaw: string | null | undefined;
let cached: QuoteRequest[] = empty;

function snapshot(): QuoteRequest[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw === cachedRaw) return cached;
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return cached;
    cachedRaw = raw;
    cached = parsed.filter((item): item is QuoteRequest => !!item && typeof item.id === "string" && typeof item.name === "string" && typeof item.created === "string" && Array.isArray(item.items) && Array.isArray(item.history) && quoteStages.includes(item.stage));
    return cached;
  } catch { return cached; }
}
function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === key || event.key === null) listener(); };
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(eventName, listener); window.removeEventListener("storage", onStorage); };
}
export function useQuoteRequests() { return useSyncExternalStore(subscribe, snapshot, () => empty); }
function writableSnapshot(): QuoteRequest[] {
  // Rendering may retain its last readable snapshot. Writes must not turn that
  // fallback into a destructive replacement of unreadable request history.
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some(item => !item || typeof item.id !== "string" || typeof item.name !== "string" || typeof item.created !== "string" || !Array.isArray(item.items) || !Array.isArray(item.history) || !quoteStages.includes(item.stage)) || new Set(parsed.map(item => item.id)).size !== parsed.length) throw new Error("Invalid request history");
    return parsed as QuoteRequest[];
  } catch { throw new Error("Saved quote history could not be read safely. Your draft is retained and nothing was overwritten. Restore storage access or recover a backup before saving."); }
}
function commit(records: QuoteRequest[], saveRelated?: () => void) {
  // Checkout writes a quote and its device-local order together. Publish the
  // quote snapshot only after both synchronous writes succeed.
  let before: string | null = null;
  let wrote = false;
  const written = JSON.stringify(records);
  try {
    before = localStorage.getItem(key);
    localStorage.setItem(key, written); wrote = true;
    saveRelated?.();
  } catch (failure) {
    if (wrote) {
      try {
        if (localStorage.getItem(key) !== written) throw new Error("Recovery conflict");
        if (before === null) localStorage.removeItem(key); else localStorage.setItem(key, before);
      }
      catch {
        cachedRaw = undefined; window.dispatchEvent(new Event(eventName));
        throw new Error("Browser storage failed during recovery. Nothing was sent or charged. Keep this page open and contact Gardenia with your reference before preparing another request.");
      }
    }
    if (failure instanceof Error) throw new Error(`The request was not prepared. ${failure.message} Keep your draft open; nothing was sent or charged.`);
    throw new Error("Your changes could not be saved. Browser storage may be full or unavailable. Keep these details open, free storage and try again.");
  }
  cachedRaw = undefined;
  window.dispatchEvent(new Event(eventName));
}
/** saveRelated must be a synchronous device-local write, never a network call. */
export function saveQuoteRequest(input: QuoteRequestInput, saveRelated?: () => void) {
  const records = writableSnapshot();
  // A checkout request has a paired order; it is an insert, never a retry-upsert.
  if (saveRelated) assertUnusedRentalReference(records, input.id);
  const previous = records.find(item => item.id === input.id);
  const now = new Date().toISOString();
  const record: QuoteRequest = {
    ...input, created: previous?.created ?? input.created ?? now, updated: now,
    stage: previous?.stage ?? "New", archived: previous?.archived ?? false,
    delivery: input.delivery ?? previous?.delivery ?? "Prepared locally",
    internalNotes: previous?.internalNotes ?? "",
    history: previous?.history ?? [{ date: now, text: input.delivery === "Legacy local record" ? "Imported existing device-local request" : "Request prepared and saved on this device" }],
  };
  commit(previous ? records.map(item => item.id === record.id ? record : item) : [record, ...records], saveRelated);
  return record;
}
export function updateQuoteRequest(id: string, patch: Partial<Pick<QuoteRequest, "stage" | "internalNotes" | "archived" | "delivery">>, expectedUpdatedAt?: string) {
  const records = writableSnapshot();
  const record = records.find(item => item.id === id);
  if (!record) throw new Error("This request is no longer available. Refresh the workspace and try again.");
  if (expectedUpdatedAt !== undefined && record.updated !== expectedUpdatedAt) throw new Error("This request changed in another tab. Your draft is retained; review the latest record before saving again.");
  const now = new Date().toISOString();
  const changes: string[] = [];
  if (patch.stage && patch.stage !== record.stage) changes.push(`Status changed from ${record.stage} to ${patch.stage}`);
  if (patch.archived !== undefined && patch.archived !== record.archived) changes.push(patch.archived ? "Request archived" : "Request restored");
  if (patch.internalNotes !== undefined && patch.internalNotes !== record.internalNotes) changes.push("Internal notes updated");
  if (patch.delivery && patch.delivery !== record.delivery) changes.push(patch.delivery === "Accepted by form service" ? "Form service accepted submission; inbox delivery not verified" : patch.delivery === "Delivery unconfirmed" ? "Submission outcome is unconfirmed; check the reference with the studio before resending" : patch.delivery === "Send failed" ? "Direct submission failed; follow up required" : "Request saved locally");
  if (!changes.length) return;
  commit(records.map(item => item.id === id ? { ...item, ...patch, updated: now, history: [...changes.map(text => ({ date: now, text })), ...item.history] } : item));
}
export function markQuoteDelivery(id: string, delivery: QuoteDelivery) {
  // Notification sending must remain available even if local storage is blocked.
  if (snapshot().some(item => item.id === id)) updateQuoteRequest(id, { delivery });
}
export function importExistingQuoteRequests(orders: Order[], products: Product[], messages: StudioMessage[]) {
  const ids = new Set(snapshot().map(item => item.id));
  orders.filter(order => !order.sample && order.status === "Pending" && !ids.has(order.id)).forEach(order => {
    const plan = order.eventDetails;
    saveQuoteRequest({ id: order.id, orderId: order.id, created: order.created, source: "Rentals", name: order.customer, email: order.email, phone: order.phone ?? "", date: order.date, flexibleDate: false, venue: order.address, occasion: plan?.eventType ?? "", guests: plan?.guests ?? "", budget: plan?.budget ?? "", fulfillment: plan?.fulfillment === "pickup" ? "Pickup requested" : "Delivery requested", services: ["Curated rentals"], vision: plan?.notes ?? "", inspiration: "", items: order.lines.map(line => ({ ...line, name: products.find(product => product.id === line.productId)?.name ?? line.productId, unitPrice: null })), savedTotal: order.total, message: "Imported from an existing pending rental request. Original item rates were not saved; refer to the saved total and verify pricing before responding.", delivery: "Legacy local record" });
    ids.add(order.id);
  });
  messages.filter(message => !message.sample && /^(Rental request|Custom design inquiry) · GQ-[A-F0-9]{8}$/.test(message.subject)).forEach(message => {
    const id = message.subject.split(" · ")[1];
    if (ids.has(id)) return;
    saveQuoteRequest({ id, created: message.date, source: message.subject.startsWith("Rental") ? "Rentals" : "Design inquiry", name: message.name, email: message.email, phone: "", date: "", flexibleDate: false, venue: "", occasion: "", guests: "", budget: "", fulfillment: "See original request", services: [], vision: "", inspiration: "", items: [], message: message.body, delivery: "Legacy local record" });
    ids.add(id);
  });
}
export function quoteReceivedDate(date: string) {
  const value = new Date(date.length === 10 ? `${date}T12:00:00` : date);
  return Number.isNaN(value.getTime()) ? "Not recorded" : value.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
export function quoteReplyLink(request: QuoteRequest) {
  return `mailto:${encodeURIComponent(request.email)}?subject=${encodeURIComponent(`Your Gardenia quote request · ${request.id}`)}&body=${encodeURIComponent(`Hello ${request.name},\n\nThank you for sharing your plans with Gardenia. Regarding your request ${request.id}:\n\n`)}`;
}
