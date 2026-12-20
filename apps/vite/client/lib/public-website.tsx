import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { assetPath } from "./assets";
import type { GalleryAlbum, GalleryEntry } from "./gallery-store";
import { postSnapshot, type JournalPost } from "./journal-types";
import type { InventoryBlock, Order, Product, Settings } from "./rental-store";
import type { Connections } from "./notifications";
import { emailPreferences } from "./email-settings";
import { MIN_GALLERY_LIBRARY_PHOTOS, photographKey } from "./photograph-key";
import { allocationStart, hasUnreturnedGoods, inventoryToday, validAllocationDate } from "./inventory-allocation";
import { productPricingError } from "./rental-pricing";
import { validateRentalSettings } from "./studio-preferences";
import { inventoryImportId } from "../data/inventory-sheet";

export const publicReleaseFile = "gardenia-public-content.json";
export type PublicWebsiteRelease = {
  app: "gardenia-public-website";
  version: 1;
  releasedAt: string;
  gallery: { albums: GalleryAlbum[]; entries: GalleryEntry[] };
  posts: JournalPost[];
  products: Product[];
  blocks: InventoryBlock[];
  categories: string[];
  settings: Settings;
  connections: Connections;
  inventoryImports?: string[];
};

// Deliberate allowlist: never serialize the stores themselves. In particular,
// orders, customers, messages, draft prose, revisions and automation jobs stay out.
export function createPublicRelease(input: Omit<PublicWebsiteRelease, "app" | "version" | "releasedAt">, orders: Order[] = []): PublicWebsiteRelease {
  const albums = input.gallery.albums.filter(album => album.published && new Set(input.gallery.entries.filter(photo => photo.galleryId === album.id && photo.published && photo.image.trim()).map(photo => photographKey(photo.image))).size >= MIN_GALLERY_LIBRARY_PHOTOS);
  const preferences = emailPreferences(input.connections.email);
  const reserved = new Map<string, { productId: string; start: string; end: string; quantity: number }>();
  const today = inventoryToday();
  for (const order of orders.filter(order => !order.sample && (order.status === "Confirmed" || hasUnreturnedGoods(order)))) {
    if (!Array.isArray(order.lines)) throw new Error("Recover the saved booking lines before publishing an inventory snapshot. No release was prepared.");
    const start = allocationStart(order, today);
    const end = hasUnreturnedGoods(order) ? "9999-12-31" : start;
    for (const line of order.lines) {
      if (!line || !Number.isSafeInteger(line.quantity) || line.quantity <= 0 || !start || !end || !validAllocationDate(order.date)) throw new Error("Recover invalid booking dates or quantities before publishing inventory. No release was prepared.");
      const key = `${line.productId}:${start}:${end}`;
      const previous = reserved.get(key);
      const quantity = (previous?.quantity ?? 0) + line.quantity;
      if (!Number.isSafeInteger(quantity)) throw new Error("Aggregate inventory exceeds the supported range. Review booking quantities before publishing.");
      reserved.set(key, { productId: line.productId, start, end, quantity });
    }
  }
  return {
    app: "gardenia-public-website", version: 1, releasedAt: new Date().toISOString(),
    gallery: {
      albums: albums.map(({ id, title, description, category, coverId, legacyIds }) => ({ id, title, description, category, coverId, legacyIds, published: true })),
      entries: input.gallery.entries.filter(photo => photo.published && albums.some(album => album.id === photo.galleryId)).map(({ id, title, image, alt, note, category, layout, galleryId }) => ({ id, title, image, alt, note, category, layout, galleryId, published: true })),
    },
    posts: input.posts.filter(post => post.published && post.status !== "trash").map(post => ({
      ...postSnapshot(post.published!), id: post.id, status: "published" as const, createdAt: post.publishedAt,
      updatedAt: post.publishedAt, publishedAt: post.publishedAt, scheduledAt: "", published: postSnapshot(post.published!), revisions: [],
    })),
    inventoryImports: [inventoryImportId],
    products: input.products.filter(product => product.active).map(({ id, name, category, price, stock, image, images, paymentRule, priceRules, description, dimensions, featured, priceOnRequest, stockUnconfirmed, availabilityOnRequest, availabilityNote, unitLabel }) => ({ id, name, category, price, stock, image, images, paymentRule, priceRules, description, dimensions, featured, priceOnRequest, stockUnconfirmed, availabilityOnRequest, availabilityNote, unitLabel, active: true })),
    // Only aggregate quantities/dates are public, never order IDs, event names,
    // customer identities, private calendar notes or payment records.
    blocks: [...input.blocks, ...reserved.values()].filter(block => input.products.some(product => product.active && product.id === block.productId)).map((block, index) => ({ id: `public-unavailable-${index}`, productId: block.productId, start: block.start, end: block.end, quantity: block.quantity, reason: "Unavailable in published calendar" })),
    categories: [...input.categories],
    settings: { depositType: input.settings.depositType, depositValue: input.settings.depositValue, deliveryFee: input.settings.deliveryFee, taxRate: input.settings.taxRate, checkoutUrl: input.settings.checkoutUrl, categoryPayments: input.settings.categoryPayments, deliveryOrigin: input.settings.deliveryOrigin, originConfirmed: input.settings.originConfirmed, pricing: input.settings.pricing },
    connections: { formEndpoint: input.connections.formEndpoint, attachments: input.connections.attachments, email: { senderName: preferences.senderName, senderEmail: "", replyTo: preferences.replyTo, recipients: [], templates: preferences.templates } },
  };
}

export function validatePublicRelease(value: unknown): value is PublicWebsiteRelease {
  if (!value || typeof value !== "object") return false;
  const data = value as PublicWebsiteRelease;
  return data.app === "gardenia-public-website" && data.version === 1 && Number.isFinite(Date.parse(data.releasedAt))
    && (data.inventoryImports === undefined || Array.isArray(data.inventoryImports) && data.inventoryImports.every(id => typeof id === "string"))
    && Array.isArray(data.gallery?.albums) && Array.isArray(data.gallery?.entries)
    && data.gallery.albums.every(album => typeof album.id === "string" && typeof album.title === "string" && typeof album.description === "string" && typeof album.category === "string" && album.published === true)
    && data.gallery.entries.every(photo => typeof photo.id === "string" && typeof photo.image === "string" && typeof photo.title === "string" && typeof photo.alt === "string" && typeof photo.note === "string" && typeof photo.category === "string" && photo.published === true && data.gallery.albums.some(album => album.id === photo.galleryId))
    && Array.isArray(data.posts) && data.posts.every(post => typeof post.id === "string" && post.status === "published" && typeof post.published?.slug === "string" && Array.isArray(post.published.tags) && post.published.content?.type === "doc")
    && Array.isArray(data.products) && data.products.every(product => !!product && typeof product.id === "string" && !!product.id.trim() && typeof product.name === "string" && typeof product.category === "string" && typeof product.image === "string" && typeof product.description === "string" && typeof product.dimensions === "string" && !productPricingError(product) && Number.isSafeInteger(product.stock) && product.stock >= 0 && product.active === true)
    && data.products.every(product => (product.priceOnRequest === undefined || typeof product.priceOnRequest === "boolean") && (product.stockUnconfirmed === undefined || typeof product.stockUnconfirmed === "boolean") && (product.unitLabel === undefined || typeof product.unitLabel === "string"))
    && data.products.every(product => (product.availabilityOnRequest === undefined || typeof product.availabilityOnRequest === "boolean") && (product.availabilityNote === undefined || typeof product.availabilityNote === "string"))
    && new Set(data.products.map(product => product.id.toLowerCase())).size === data.products.length
    && Array.isArray(data.blocks) && data.blocks.every(block => !!block && typeof block.productId === "string" && validAllocationDate(block.start) && validAllocationDate(block.end) && block.end >= block.start && Number.isSafeInteger(block.quantity) && block.quantity > 0 && data.products.some(product => product.id === block.productId))
    && Array.isArray(data.categories) && data.categories.every(category => typeof category === "string")
    && !!data.settings && typeof data.settings.checkoutUrl === "string" && [data.settings.depositValue, data.settings.deliveryFee, data.settings.taxRate].every(Number.isFinite) && !validateRentalSettings(data.settings)
    && typeof data.connections?.formEndpoint === "string";
}

function initialPreview() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("published") === "1") return false;
    return params.get("studioPreview") === "1" || sessionStorage.getItem("gardenia-studio-preview") === "1";
  }
  catch { return false; }
}
function usePublicWebsiteState() {
  const location = useLocation();
  const [release, setRelease] = useState<PublicWebsiteRelease | null>(null);
  const [preview, setPreview] = useState(initialPreview);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const refreshing = useRef(false);
  const isStudio = location.pathname === "/dashboard" || location.pathname.startsWith("/dashboard/");
  const params = new URLSearchParams(location.search);
  const activePreview = isStudio || (params.get("published") === "1" ? false : params.get("studioPreview") === "1" ? true : preview);
  useEffect(() => {
    if (isStudio) { setPreview(true); return; }
    const params = new URLSearchParams(location.search);
    if (params.get("published") === "1") setPreview(false);
    else if (params.get("studioPreview") === "1") setPreview(true);
  }, [location.search, isStudio]);
  useEffect(() => { try { sessionStorage.setItem("gardenia-studio-preview", preview ? "1" : "0"); } catch { /* Preview still works for this tab. */ } }, [preview]);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    setLoading(true); setError(""); refreshing.current = true;
    void fetch(assetPath(publicReleaseFile), { cache: "no-store", signal: controller.signal, credentials: "omit" }).then(async response => {
      if (!response.ok) throw new Error("The public content file could not be loaded. The last available website content is still shown.");
      // Rebase project-owned images when this SPA is hosted under a different
      // mount path. External and data URLs remain exactly as authored.
      const value: unknown = JSON.parse(await response.text(), (_key, item: unknown) => {
        if (typeof item !== "string" || item.startsWith("data:")) return item;
        const local = item.match(/^(?:https?:\/\/[^/]+)?\/.*?(mercury-(?:attachments|stock)\/.+)$/);
        return local ? assetPath(local[1]) : item;
      });
      if (value !== null && !validatePublicRelease(value)) throw new Error("The deployed content file is invalid. Export a new public release from Studio; existing content has been kept.");
      if (active) setRelease(value as PublicWebsiteRelease | null);
    }).catch(failure => {
      if (active) setError(failure instanceof Error && failure.name !== "AbortError" ? failure.message : "The public content request timed out. Check the connection and retry.");
    }).finally(() => { window.clearTimeout(timer); if (active) { setLoading(false); refreshing.current = false; } });
    return () => { active = false; controller.abort(); window.clearTimeout(timer); };
  }, [attempt]);
  const retry = useCallback(() => { if (!refreshing.current) setAttempt(value => value + 1); }, []);
  // Public data is a read-only projection. It is never imported into, or written
  // back over, the owner's editable browser library.
  return { release, content: !activePreview ? release : null, useLocalContent: activePreview, preview: activePreview, setPreview, loading, error, retry, isStudio };
}
const PublicWebsiteContext = createContext<ReturnType<typeof usePublicWebsiteState> | null>(null);
export function PublicWebsiteProvider({ children }: { children: ReactNode }) {
  return <PublicWebsiteContext.Provider value={usePublicWebsiteState()}>{children}</PublicWebsiteContext.Provider>;
}
export function usePublicWebsite() {
  const value = useContext(PublicWebsiteContext);
  if (!value) throw new Error("PublicWebsiteProvider is required");
  return value;
}
