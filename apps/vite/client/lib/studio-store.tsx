import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  writeBatch,
  type DocumentData,
  type Query,
  type QuerySnapshot,
  type WriteBatch,
} from "firebase/firestore";
import {
  clientsKey,
  messagesKey,
  readLocal,
  persistLocal,
  type ClientRecord,
  type StudioMessage,
  type CloudConfig,
} from "./studio-data";
import {
  auth as provisionedAuth,
  createCachedFirestore,
  db as provisionedDb,
  defaultFirebaseConfig,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from "./firebase";
import { assertStudioRecordVersion, readStudioRecords } from "./studio-record-version";
import { sameStudioWebIdentity, studioConnectionIdentity } from "./studio-connection-identity";
import {
  acknowledgeOutboxEntries,
  captureSupersededOutboxEntries,
  enqueueOutboxEntries,
  isAuthTokenError,
  isRetryableFirestoreError,
  outboxEntryKey,
  pendingIdsForOwner,
  readOutbox,
  type OutboxEntry,
} from "./studio-outbox";
import type { QuoteRequest } from "./quote-requests";
import type { InventoryBlock, Order, Product } from "./rental-store";

const configKey = "gardenia-firebase-public-v1";
const quoteRequestsKey = "gardenia-quote-requests-v1";
const productsKey = "gardenia-products-v1";
const blocksKey = "gardenia-inventory-blocks-v1";
const ordersKey = "gardenia-orders-v1";
const validId = (id: string) => /^[a-zA-Z0-9_-]{1,128}$/.test(id);
const clamp = (value: string, max: number) => String(value ?? "").slice(0, max);

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.filter(item => item !== undefined).map(item => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined && !(typeof v === "number" && !Number.isFinite(v))) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function realLocalRecords<T extends { sample?: boolean }>(key: string): T[] {
  const saved = readLocal<T[]>(key, []);
  if (!Array.isArray(saved)) return [];
  const records = saved.filter(record => !record.sample);
  if (records.length !== saved.length) {
    try {
      persistLocal(key, records);
    } catch {
      /* Still hide sample records if storage is unavailable. */
    }
  }
  return records;
}

function connectionFailure(failure: { code?: string; message?: string } | Error, area: string) {
  const code = "code" in failure && typeof failure.code === "string" ? failure.code : undefined;
  if (code?.includes("permission-denied")) {
    return `${area} access was denied. Sign in with your verified studio Google account to view private records.`;
  }
  if (code?.includes("unauthenticated") || code?.includes("user-token-expired")) {
    return `Your studio session expired. Sign in again to load ${area.toLowerCase()}.`;
  }
  return `${area} could not be loaded. Check your connection and retry.`;
}

function safeImageUrl(value: string | undefined): string {
  const raw = String(value ?? "").trim();
  if (!raw || raw.startsWith("data:") || raw.length > 2048) return "";
  return raw;
}

function normalizeClientForCloud(client: ClientRecord, ownerId: string) {
  const id = validId(client.id) ? client.id : crypto.randomUUID();
  return {
    id,
    ownerId,
    name: clamp(client.name.trim(), 120),
    username: clamp(client.username ?? "", 100),
    email: clamp(client.email.trim(), 254),
    phone: clamp(client.phone ?? "", 40),
    venue: clamp(client.venue ?? "", 500),
    eventDate: clamp(client.eventDate ?? "", 32),
    notes: clamp(client.notes ?? "", 10000),
    stage: (["Inquiry", "Planning", "Booked", "Past event"].includes(client.stage) ? client.stage : "Inquiry") as ClientRecord["stage"],
    created: clamp(client.created || new Date().toISOString(), 64),
  };
}

function normalizeMessageForCloud(message: StudioMessage, ownerId: string) {
  const id = validId(message.id) ? message.id : crypto.randomUUID();
  return {
    id,
    ownerId,
    clientId: clamp(message.clientId ?? "", 128),
    email: clamp(message.email ?? "", 254),
    name: clamp(message.name ?? "", 120),
    subject: clamp(message.subject ?? "", 200),
    body: clamp(message.body ?? "", 20000),
    date: clamp(message.date || new Date().toISOString(), 64),
    folder: (["Inbox", "Drafts", "Sent"].includes(message.folder) ? message.folder : "Drafts") as StudioMessage["folder"],
    status: (["Received locally", "Draft", "Email app opened", "Manually marked sent"].includes(message.status)
      ? message.status
      : "Draft") as StudioMessage["status"],
  };
}

function normalizeQuoteForCloud(request: QuoteRequest, ownerId: string) {
  return {
    id: request.id,
    ownerId,
    created: clamp(request.created || new Date().toISOString(), 64),
    updated: clamp(request.updated || new Date().toISOString(), 64),
    source: request.source,
    name: clamp(request.name || "Inquiry", 120),
    email: clamp(request.email ?? "", 254),
    phone: clamp(request.phone ?? "", 40),
    date: clamp(request.date ?? "", 32),
    flexibleDate: Boolean(request.flexibleDate),
    venue: clamp(request.venue ?? "", 500),
    occasion: clamp(request.occasion ?? "", 120),
    guests: clamp(request.guests ?? "", 40),
    budget: clamp(request.budget ?? "", 120),
    fulfillment: clamp(request.fulfillment ?? "", 120),
    services: (request.services ?? []).slice(0, 20).map(item => clamp(String(item), 120)),
    vision: clamp(request.vision ?? "", 5000),
    inspiration: clamp(request.inspiration ?? "", 1000),
    items: (request.items ?? []).slice(0, 100).map(item => ({
      productId: clamp(item.productId, 128),
      name: clamp(item.name, 200),
      quantity: Number.isFinite(item.quantity) ? Math.max(0, Math.round(item.quantity)) : 0,
      unitPrice: typeof item.unitPrice === "number" && Number.isFinite(item.unitPrice) ? item.unitPrice : null,
    })),
    message: clamp(request.message ?? "", 10000),
    ...(request.orderId ? { orderId: clamp(request.orderId, 128) } : {}),
    stage: request.stage,
    archived: Boolean(request.archived),
    delivery: request.delivery,
    internalNotes: clamp(request.internalNotes ?? "", 10000),
  };
}

function normalizeProductForCloud(product: Product, ownerId: string) {
  if (!validId(product.id)) return null;
  const images = Array.isArray(product.images)
    ? product.images.map(safeImageUrl).filter(Boolean).slice(0, 20)
    : undefined;
  const priceRules = Array.isArray(product.priceRules)
    ? product.priceRules.slice(0, 30).map(rule => ({
        id: clamp(rule.id, 128),
        label: clamp(rule.label, 120),
        start: clamp(rule.start, 32),
        end: clamp(rule.end, 32),
        price: Number.isFinite(rule.price) ? Math.max(0, Math.min(1000000, rule.price)) : 0,
      }))
    : undefined;
  const paymentRule =
    product.paymentRule &&
    (product.paymentRule.type === "percent" || product.paymentRule.type === "fixed") &&
    Number.isFinite(product.paymentRule.value)
      ? { type: product.paymentRule.type, value: Math.max(0, Math.min(1000000, product.paymentRule.value)) }
      : undefined;
  return stripUndefined({
    id: product.id,
    ownerId,
    name: clamp((product.name || product.id).trim(), 160),
    category: clamp(product.category ?? "", 100),
    price: Number.isFinite(product.price) ? Math.max(0, Math.min(1000000, product.price)) : 0,
    stock: Number.isFinite(product.stock) ? Math.max(0, Math.min(1000000, Math.round(product.stock))) : 0,
    image: safeImageUrl(product.image),
    ...(images && images.length ? { images } : {}),
    description: clamp(product.description ?? "", 5000),
    dimensions: clamp(product.dimensions ?? "", 500),
    active: Boolean(product.active),
    ...(product.featured !== undefined ? { featured: Boolean(product.featured) } : {}),
    ...(product.priceOnRequest !== undefined ? { priceOnRequest: Boolean(product.priceOnRequest) } : {}),
    ...(product.stockUnconfirmed !== undefined ? { stockUnconfirmed: Boolean(product.stockUnconfirmed) } : {}),
    ...(product.availabilityOnRequest !== undefined ? { availabilityOnRequest: Boolean(product.availabilityOnRequest) } : {}),
    ...(product.availabilityNote !== undefined ? { availabilityNote: clamp(product.availabilityNote, 600) } : {}),
    ...(product.unitLabel !== undefined ? { unitLabel: clamp(product.unitLabel, 80) } : {}),
    ...(paymentRule ? { paymentRule } : {}),
    ...(priceRules && priceRules.length ? { priceRules } : {}),
    updatedAt: clamp(new Date().toISOString(), 64),
  });
}

function normalizeBlockForCloud(block: InventoryBlock, ownerId: string) {
  if (!validId(block.id) || !validId(block.productId)) return null;
  if (!block.start || !block.end || !block.reason?.trim()) return null;
  return {
    id: block.id,
    ownerId,
    productId: block.productId,
    start: clamp(block.start, 32),
    end: clamp(block.end, 32),
    quantity: Math.max(1, Math.min(1000000, Math.round(Number(block.quantity) || 1))),
    reason: clamp(block.reason.trim(), 500),
    updatedAt: clamp(new Date().toISOString(), 64),
  };
}

function normalizeOrderForCloud(order: Order, ownerId: string) {
  if (!validId(order.id) || order.sample) return null;
  const status = ["Pending", "Confirmed", "Completed", "Cancelled"].includes(order.status) ? order.status : "Pending";
  const allowedLogistics = ["Unscheduled", "Scheduled", "Out for delivery", "Delivered", "Ready for pickup", "Collected", "Returned"];
  const eventDetails = order.eventDetails
    ? Object.fromEntries(Object.entries(stripUndefined(order.eventDetails)).slice(0, 20))
    : undefined;
  const pricingSnapshot = order.pricingSnapshot
    ? Object.fromEntries(Object.entries(stripUndefined(order.pricingSnapshot)).slice(0, 40))
    : undefined;
  return stripUndefined({
    id: order.id,
    ownerId,
    customer: clamp((order.customer || "Guest").trim(), 120),
    email: clamp(order.email ?? "", 254),
    ...(order.phone ? { phone: clamp(order.phone, 40) } : {}),
    date: clamp(order.date ?? "", 32),
    address: clamp(order.address ?? "", 500),
    status,
    total: Number.isFinite(order.total) ? Math.max(0, Math.min(10000000, order.total)) : 0,
    ...(Number.isFinite(order.deposit) ? { deposit: Math.max(0, Math.min(10000000, order.deposit)) } : {}),
    paid: Number.isFinite(order.paid) ? Math.max(0, Math.min(10000000, order.paid)) : 0,
    ...(Array.isArray(order.lines)
      ? {
          lines: order.lines.slice(0, 100).map(line => ({
            productId: clamp(line.productId, 128),
            quantity: Math.max(1, Math.round(Number(line.quantity) || 1)),
          })),
        }
      : {}),
    ...(order.logistics && allowedLogistics.includes(order.logistics) ? { logistics: order.logistics } : {}),
    ...(order.paymentLink ? { paymentLink: clamp(order.paymentLink, 2048) } : {}),
    ...(Number.isFinite(order.approvedAmount) ? { approvedAmount: Math.max(0, Math.min(10000000, Number(order.approvedAmount))) } : {}),
    ...(order.logisticsApproved !== undefined ? { logisticsApproved: Boolean(order.logisticsApproved) } : {}),
    ...(order.receiptUrl ? { receiptUrl: clamp(order.receiptUrl, 2048) } : {}),
    ...(eventDetails && Object.keys(eventDetails).length ? { eventDetails } : {}),
    ...(pricingSnapshot && Object.keys(pricingSnapshot).length ? { pricingSnapshot } : {}),
    created: clamp(order.created || new Date().toISOString(), 64),
  });
}

function readInitialConfig(): CloudConfig {
  const stored = readLocal<CloudConfig | null>(configKey, null);
  if (stored?.projectId && stored.apiKey && stored.authDomain && stored.appId) return stored;
  return {
    apiKey: defaultFirebaseConfig.apiKey,
    authDomain: defaultFirebaseConfig.authDomain,
    projectId: defaultFirebaseConfig.projectId,
    appId: defaultFirebaseConfig.appId,
  };
}

async function commitBatches(ops: ((batch: WriteBatch) => void)[], dbInstance: typeof provisionedDb, path: string) {
  const chunkSize = 400;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(dbInstance);
    for (const apply of ops.slice(i, i + chunkSize)) apply(batch);
    try {
      await batch.commit();
    } catch (failure) {
      handleFirestoreError(failure, OperationType.WRITE, path);
    }
  }
}

const emptyErrors = { clients: "", messages: "", quotes: "", products: "", blocks: "", orders: "" };

function useStudioState() {
  const [config, setConfig] = useState<CloudConfig | null>(() => readInitialConfig());
  const [session, setSession] = useState<{ auth: typeof provisionedAuth; user: User | null } | null>(null);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [messages, setMessages] = useState<StudioMessage[]>([]);
  const [syncedQuotes, setSyncedQuotes] = useState<QuoteRequest[]>([]);
  const [syncedProducts, setSyncedProducts] = useState<Product[]>([]);
  const [syncedBlocks, setSyncedBlocks] = useState<InventoryBlock[]>([]);
  const [syncedOrders, setSyncedOrders] = useState<Order[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [blocksLoaded, setBlocksLoaded] = useState(false);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const currentClients = useRef(clients);
  const currentMessages = useRef(messages);
  currentClients.current = clients;
  currentMessages.current = messages;
  const [authError, setAuthError] = useState("");
  const [loadErrors, setLoadErrors] = useState(emptyErrors);
  const [authInitializing, setAuthInitializing] = useState(true);
  const [recordLoading, setRecordLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== "undefined" ? !navigator.onLine : false));
  const [fromCache, setFromCache] = useState(false);
  const [hasPendingWrites, setHasPendingWrites] = useState(false);
  const [outboxEntries, setOutboxEntries] = useState<OutboxEntry[]>(() => readOutbox());
  const [outboxError, setOutboxError] = useState("");
  const flushInFlight = useRef(false);
  // Keep permanently rejected batches recoverable, without automatic retry loops.
  const rejectedOutboxScope = useRef<string | null>(null);
  const source = useRef("");

  const identity = useMemo(() => studioConnectionIdentity(config, defaultFirebaseConfig), [config]);
  const usingProvisioned = identity?.kind === "provisioned";

  const services = useMemo(() => {
    if (!config || !identity) return null;
    if (identity.kind === "provisioned") {
      return { auth: provisionedAuth, db: provisionedDb };
    }
    try {
      const existing = getApps().find(item => item.name === identity.appName);
      if (existing && !sameStudioWebIdentity(existing.options, config)) return null;
      const app = existing ?? initializeApp({
        apiKey: config.apiKey, authDomain: config.authDomain, projectId: config.projectId, appId: config.appId,
      }, identity.appName);
      return { auth: getAuth(app), db: createCachedFirestore(app, identity.databaseId) };
    } catch {
      return null;
    }
  }, [config, identity]);

  // A session read from one SDK instance is never a session for another.
  const user = services && session?.auth === services.auth ? session.user : null;

  const pendingIds = useMemo(
    () => pendingIdsForOwner(outboxEntries, user?.uid ?? null),
    [outboxEntries, user?.uid]
  );

  const pendingSyncCount = useMemo(
    () => (user?.uid ? outboxEntries.filter(entry => entry.ownerId === user.uid).length : 0),
    [outboxEntries, user?.uid]
  );

  const queueOutbox = useCallback((entries: OutboxEntry[]) => {
    if (!entries.length) return;
    try {
      setOutboxEntries(enqueueOutboxEntries(entries));
    } catch (failure) {
      setOutboxError(failure instanceof Error ? failure.message : "Pending changes could not be saved. Review browser storage.");
      throw failure;
    }
  }, []);

  const flushOutbox = useCallback(async (manualRetry = false) => {
    if (flushInFlight.current || !services || !user || !user.emailVerified) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    const scope = `${config?.projectId ?? ""}:${user.uid}`;
    if (manualRetry) rejectedOutboxScope.current = null;
    else if (rejectedOutboxScope.current === scope) return;
    const ownerEntries = readOutbox().filter(entry => entry.ownerId === user.uid);
    if (!ownerEntries.length) return;
    flushInFlight.current = true;
    try {
      const chunkSize = 400;
      const completedEntries: OutboxEntry[] = [];
      let rejected = false;
      for (let i = 0; i < ownerEntries.length; i += chunkSize) {
        const chunk = ownerEntries.slice(i, i + chunkSize);
        const batch = writeBatch(services.db);
        for (const entry of chunk) {
          const ref = doc(services.db, `owners/${user.uid}/${entry.area}/${entry.id}`);
          if (entry.op === "delete") batch.delete(ref);
          else if (entry.payload) batch.set(ref, entry.payload);
        }
        try {
          await batch.commit();
          completedEntries.push(...chunk);
        } catch (failure) {
          if (isAuthTokenError(failure)) {
            try {
              await user.getIdToken(true);
            } catch {
              /* Will retry on next reconnect/refresh. */
            }
          }
          if (!isRetryableFirestoreError(failure)) {
            // A rejected batch is not an acknowledgement. Keep the entire
            // pending batch for an explicit repair/retry.
            rejected = true;
            rejectedOutboxScope.current = scope;
            setOutboxError("Cloud sync rejected pending changes. They remain on this device; review the connection and records before retrying.");
            try {
              handleFirestoreError(failure, OperationType.WRITE, `owners/${user.uid}`);
            } catch {
              // Logged as structured JSON; surfaced gracefully.
            }
          }
          break;
        }
      }
      if (completedEntries.length) {
        const remaining = acknowledgeOutboxEntries(completedEntries);
        setOutboxEntries(remaining);
        if (!rejected && !remaining.some(entry => entry.ownerId === user.uid)) setOutboxError("");
      }
    } catch (failure) {
      // Acknowledgement persistence failure is not a successful local dequeue.
      setOutboxError(failure instanceof Error ? failure.message : "Pending changes could not be updated. Review browser storage.");
    } finally {
      flushInFlight.current = false;
    }
  }, [services, user, config?.projectId]);

  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      void flushOutbox();
    };
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [flushOutbox]);

  useEffect(() => {
    if (!services) {
      setSession(null);
      setAuthInitializing(false);
      setRecordLoading(false);
      setAuthError(config ? "The studio connection is incomplete. Review your Firebase configuration in Data & access." : "");
      setClients(config ? [] : realLocalRecords<ClientRecord>(clientsKey));
      setMessages(config ? [] : realLocalRecords<StudioMessage>(messagesKey));
      setSyncedQuotes([]);
      setSyncedProducts([]);
      setSyncedBlocks([]);
      setSyncedOrders([]);
      setProductsLoaded(false);
      setBlocksLoaded(false);
      setOrdersLoaded(false);
      return;
    }
    setAuthInitializing(true);
    setAuthError("");
    let active = true;
    const stop = onAuthStateChanged(
      services.auth,
      account => {
        if (!active) return;
        setSession({ auth: services.auth, user: account });
        setAuthInitializing(false);
      },
      failure => {
        if (!active) return;
        setSession(null);
        setAuthError(connectionFailure(failure, "Studio sign-in"));
        setAuthInitializing(false);
      }
    );
    return () => { active = false; stop(); };
  }, [services, config, attempt]);

  const clearCloudData = () => {
    setClients([]);
    setMessages([]);
    setSyncedQuotes([]);
    setSyncedProducts([]);
    setSyncedBlocks([]);
    setSyncedOrders([]);
    setProductsLoaded(false);
    setBlocksLoaded(false);
    setOrdersLoaded(false);
    setFromCache(false);
    setHasPendingWrites(false);
  };

  useEffect(() => {
    if (!services || !user || authInitializing) {
      if (config) clearCloudData();
      source.current = "";
      setRecordLoading(false);
      setLoadErrors(emptyErrors);
      return;
    }
    if (!user.emailVerified) {
      clearCloudData();
      source.current = "";
      setRecordLoading(false);
      setAuthError("Please verify your Google account email before accessing synced studio records.");
      return;
    }
    const identity = JSON.stringify([services.auth.app.name, user.uid]);
    if (source.current !== identity) clearCloudData();
    source.current = identity;
    setRecordLoading(true);
    setLoadErrors(emptyErrors);
    const settled = new Set<string>();
    const cacheFlags = new Map<string, boolean>();
    const pendingFlags = new Map<string, boolean>();
    const recoverFns: (() => void)[] = [];
    const cleanups: (() => void)[] = [];
    let active = true;
    const labels: Record<keyof typeof emptyErrors, string> = {
      clients: "Client records",
      messages: "Correspondence",
      quotes: "Quote requests",
      products: "Rental catalog",
      blocks: "Inventory holds",
      orders: "Bookings",
    };

    const updateMetadata = (area: keyof typeof emptyErrors, snapshot: QuerySnapshot<DocumentData>) => {
      cacheFlags.set(area, snapshot.metadata.fromCache);
      pendingFlags.set(area, snapshot.metadata.hasPendingWrites);
      setFromCache([...cacheFlags.values()].some(Boolean));
      setHasPendingWrites([...pendingFlags.values()].some(Boolean));
      if (!snapshot.metadata.fromCache) {
        void flushOutbox();
      }
    };

    const done = (area: string) => {
      if (!active) return;
      settled.add(area);
      if (settled.size === 6) setRecordLoading(false);
    };

    const subscribeWithRecovery = (
      area: keyof typeof emptyErrors,
      path: string,
      liveQuery: Query<DocumentData>,
      onData: (snapshot: QuerySnapshot<DocumentData>) => void
    ) => {
      let unsubscribe: (() => void) | null = null;
      let timer: number | null = null;
      let retries = 0;
      let tokenRefreshes = 0;
      let stopped = false;

      const clearTimer = () => {
        if (timer !== null) {
          window.clearTimeout(timer);
          timer = null;
        }
      };

      const attach = () => {
        if (!active) return;
        clearTimer();
        unsubscribe?.();
        stopped = false;
        unsubscribe = onSnapshot(
          liveQuery,
          { includeMetadataChanges: true },
          snapshot => {
            if (!active) return;
            retries = 0;
            tokenRefreshes = 0;
            updateMetadata(area, snapshot);
            onData(snapshot);
            setLoadErrors(previous => (previous[area] ? { ...previous, [area]: "" } : previous));
            done(area);
          },
          failure => {
            if (!active) return;
            unsubscribe?.();
            unsubscribe = null;
            stopped = true;
            if (isAuthTokenError(failure) && tokenRefreshes < 2) {
              tokenRefreshes += 1;
              void user
                .getIdToken(true)
                .then(() => {
                  if (active) attach();
                })
                .catch(() => {
                  setLoadErrors(previous => ({ ...previous, [area]: connectionFailure(failure, labels[area]) }));
                  done(area);
                });
              return;
            }
            if (isRetryableFirestoreError(failure) && retries < 4) {
              const backoff = Math.min(8000, 500 * Math.pow(2, retries)) + Math.floor(Math.random() * 250);
              retries += 1;
              timer = window.setTimeout(attach, backoff);
              if (!settled.has(area)) {
                setLoadErrors(previous => ({ ...previous, [area]: `${labels[area]} reconnecting…` }));
              }
              return;
            }
            setLoadErrors(previous => ({ ...previous, [area]: connectionFailure(failure, labels[area]) }));
            try {
              handleFirestoreError(failure, OperationType.LIST, path);
            } catch {
              // Already logged as structured JSON and surfaced in UI state.
            }
            if (area === "products") setProductsLoaded(true);
            if (area === "blocks") setBlocksLoaded(true);
            if (area === "orders") setOrdersLoaded(true);
            done(area);
          }
        );
      };

      recoverFns.push(() => {
        if (stopped || !unsubscribe) {
          retries = 0;
          tokenRefreshes = 0;
          attach();
        }
      });

      cleanups.push(() => {
        clearTimer();
        unsubscribe?.();
        unsubscribe = null;
      });

      attach();
    };

    const clientsPath = `owners/${user.uid}/clients`;
    const messagesPath = `owners/${user.uid}/messages`;
    const quotesPath = `owners/${user.uid}/quoteRequests`;
    const productsPath = `owners/${user.uid}/products`;
    const blocksPath = `owners/${user.uid}/inventoryBlocks`;
    const ordersPath = `owners/${user.uid}/orders`;

    subscribeWithRecovery(
      "clients",
      clientsPath,
      query(collection(services.db, clientsPath), limit(100)),
      snapshot => {
        setClients(snapshot.docs.map(item => ({ ...item.data(), id: item.id } as ClientRecord)).filter(client => !client.sample));
      }
    );
    subscribeWithRecovery(
      "messages",
      messagesPath,
      query(collection(services.db, messagesPath), limit(100)),
      snapshot => {
        setMessages(
          snapshot.docs
            .map(item => ({ ...item.data(), id: item.id } as StudioMessage))
            .filter(message => !message.sample)
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      }
    );
    subscribeWithRecovery(
      "quotes",
      quotesPath,
      query(collection(services.db, quotesPath), limit(100)),
      snapshot => {
        setSyncedQuotes(
          snapshot.docs
            .map(item => ({
              ...item.data(),
              id: item.id,
              history: Array.isArray(item.data().history) ? item.data().history : [],
              items: Array.isArray(item.data().items) ? item.data().items : [],
              services: Array.isArray(item.data().services) ? item.data().services : [],
            } as QuoteRequest))
            .sort((a, b) => b.updated.localeCompare(a.updated))
        );
      }
    );
    subscribeWithRecovery(
      "products",
      productsPath,
      query(collection(services.db, productsPath), limit(200)),
      snapshot => {
        setSyncedProducts(
          snapshot.docs.map(item => {
            const data = item.data();
            return {
              id: item.id,
              name: String(data.name ?? item.id),
              category: String(data.category ?? ""),
              price: Number(data.price ?? 0),
              stock: Number(data.stock ?? 0),
              image: String(data.image ?? ""),
              ...(Array.isArray(data.images) ? { images: data.images } : {}),
              description: String(data.description ?? ""),
              dimensions: String(data.dimensions ?? ""),
              active: Boolean(data.active),
              ...(data.featured !== undefined ? { featured: Boolean(data.featured) } : {}),
              ...(data.priceOnRequest !== undefined ? { priceOnRequest: Boolean(data.priceOnRequest) } : {}),
              ...(data.stockUnconfirmed !== undefined ? { stockUnconfirmed: Boolean(data.stockUnconfirmed) } : {}),
              ...(data.availabilityOnRequest !== undefined ? { availabilityOnRequest: Boolean(data.availabilityOnRequest) } : {}),
              ...(data.availabilityNote !== undefined ? { availabilityNote: String(data.availabilityNote) } : {}),
              ...(data.unitLabel !== undefined ? { unitLabel: String(data.unitLabel) } : {}),
              ...(data.paymentRule ? { paymentRule: data.paymentRule } : {}),
              ...(Array.isArray(data.priceRules) ? { priceRules: data.priceRules } : {}),
            } as Product;
          })
        );
        setProductsLoaded(true);
      }
    );
    subscribeWithRecovery(
      "blocks",
      blocksPath,
      query(collection(services.db, blocksPath), limit(200)),
      snapshot => {
        setSyncedBlocks(
          snapshot.docs.map(item => {
            const data = item.data();
            return {
              id: item.id,
              productId: String(data.productId ?? ""),
              start: String(data.start ?? ""),
              end: String(data.end ?? ""),
              quantity: Number(data.quantity ?? 1),
              reason: String(data.reason ?? ""),
            } as InventoryBlock;
          })
        );
        setBlocksLoaded(true);
      }
    );
    subscribeWithRecovery(
      "orders",
      ordersPath,
      query(collection(services.db, ordersPath), limit(100)),
      snapshot => {
        setSyncedOrders(
          snapshot.docs
            .map(item => {
              const data = item.data();
              const status = data.status === "Delivered" || data.status === "Returned" ? "Completed" : data.status;
              return {
                id: item.id,
                customer: String(data.customer ?? ""),
                email: String(data.email ?? ""),
                ...(data.phone ? { phone: String(data.phone) } : {}),
                date: String(data.date ?? ""),
                created: String(data.created ?? ""),
                total: Number(data.total ?? 0),
                deposit: Number(data.deposit ?? 0),
                paid: Number(data.paid ?? 0),
                status: (["Pending", "Confirmed", "Completed", "Cancelled"].includes(status) ? status : "Pending") as Order["status"],
                lines: Array.isArray(data.lines) ? data.lines : [],
                address: String(data.address ?? ""),
                ...(data.logistics ? { logistics: data.logistics } : {}),
                ...(data.paymentLink ? { paymentLink: String(data.paymentLink) } : {}),
                ...(data.approvedAmount !== undefined ? { approvedAmount: Number(data.approvedAmount) } : {}),
                ...(data.logisticsApproved !== undefined ? { logisticsApproved: Boolean(data.logisticsApproved) } : {}),
                ...(data.receiptUrl ? { receiptUrl: String(data.receiptUrl) } : {}),
                ...(data.eventDetails ? { eventDetails: data.eventDetails } : {}),
                ...(data.pricingSnapshot ? { pricingSnapshot: data.pricingSnapshot } : {}),
              } as Order;
            })
            .sort((a, b) => b.created.localeCompare(a.created))
        );
        setOrdersLoaded(true);
      }
    );

    const handleInstantRecovery = () => {
      if (document.visibilityState === "hidden") return;
      for (const recover of recoverFns) recover();
      void flushOutbox();
    };
    window.addEventListener("online", handleInstantRecovery);
    document.addEventListener("visibilitychange", handleInstantRecovery);

    return () => {
      active = false;
      window.removeEventListener("online", handleInstantRecovery);
      document.removeEventListener("visibilitychange", handleInstantRecovery);
      for (const stop of cleanups) stop();
    };
  }, [services, user, config, authInitializing, attempt, flushOutbox]);

  useEffect(() => {
    if (config) return;
    const refresh = () => {
      setClients(realLocalRecords<ClientRecord>(clientsKey));
      setMessages(realLocalRecords<StudioMessage>(messagesKey));
    };
    const receive = (event: StorageEvent) => {
      if (event.key === clientsKey || event.key === messagesKey || event.key === null) refresh();
    };
    window.addEventListener("gardenia-studio-update", refresh);
    window.addEventListener("storage", receive);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("gardenia-studio-update", refresh);
      window.removeEventListener("storage", receive);
      window.removeEventListener("focus", refresh);
    };
  }, [config]);

  const configure = (value: CloudConfig | null) => {
    try {
      if (value) persistLocal(configKey, value);
      else localStorage.removeItem(configKey);
    } catch {
      /* Continue in memory if storage is blocked. */
    }
    setAuthError("");
    setOutboxError("");
    setLoadErrors(emptyErrors);
    setSession(null);
    setConfig(value);
  };

  const retryConnection = () => {
    rejectedOutboxScope.current = null;
    setAttempt(value => value + 1);
    void flushOutbox(true);
  };

  const login = async () => {
    if (!services) throw new Error("Firebase studio connection is not ready yet.");
    setAuthError("");
    try {
      await signInWithPopup(services.auth, usingProvisioned ? googleProvider : new GoogleAuthProvider());
    } catch (failure) {
      const msg = failure instanceof Error ? failure.message : "Google sign-in could not complete.";
      setAuthError(msg);
      throw failure;
    }
  };

  const logout = async () => {
    if (services) await signOut(services.auth);
    setSession(null);
    clearCloudData();
  };

  const saveClient = async (client: ClientRecord, expected?: ClientRecord | null) => {
    if (!client.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) {
      throw new Error("A client name and valid email are required. Your draft is retained.");
    }
    if (config) {
      if (!services || !user) throw new Error("Sign in with Google before saving private client details.");
      const payload = normalizeClientForCloud(client, user.uid);
      const path = `owners/${user.uid}/clients/${payload.id}`;
      const reference = doc(services.db, path);
      try {
        await runTransaction(services.db, async transaction => {
          const snapshot = await transaction.get(reference);
          assertStudioRecordVersion(snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as ClientRecord) : null, expected);
          transaction.set(reference, payload);
        });
      } catch (failure) {
        if (failure instanceof Error && failure.message.includes("changed")) throw failure;
        handleFirestoreError(failure, OperationType.WRITE, path);
      }
    } else {
      const latest = readStudioRecords<ClientRecord>(clientsKey);
      assertStudioRecordVersion(latest.find(item => item.id === client.id), expected);
      if (latest.some(item => item.id !== client.id && item.email.trim().toLowerCase() === client.email.trim().toLowerCase())) {
        throw new Error("This email already belongs to a saved client. Your draft is retained; reopen that client instead.");
      }
      const next = [client, ...latest.filter(item => item.id !== client.id)];
      persistLocal(clientsKey, next);
      currentClients.current = next;
      setClients(next);
    }
  };

  const saveMessage = async (message: StudioMessage, expected?: StudioMessage | null) => {
    if (config) {
      if (!services || !user) throw new Error("Sign in with Google before saving correspondence.");
      const payload = normalizeMessageForCloud(message, user.uid);
      const path = `owners/${user.uid}/messages/${payload.id}`;
      const reference = doc(services.db, path);
      try {
        await runTransaction(services.db, async transaction => {
          const snapshot = await transaction.get(reference);
          assertStudioRecordVersion(snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as StudioMessage) : null, expected);
          transaction.set(reference, payload);
        });
      } catch (failure) {
        if (failure instanceof Error && failure.message.includes("changed")) throw failure;
        handleFirestoreError(failure, OperationType.WRITE, path);
      }
    } else {
      const latest = readStudioRecords<StudioMessage>(messagesKey);
      assertStudioRecordVersion(latest.find(item => item.id === message.id), expected);
      const next = [message, ...latest.filter(item => item.id !== message.id)];
      persistLocal(messagesKey, next);
      currentMessages.current = next;
      setMessages(next);
    }
  };

  const removeClient = async (id: string) => {
    if (config) {
      if (!services || !user) throw new Error("Sign in with Google before deleting a client.");
      const path = `owners/${user.uid}/clients/${id}`;
      try {
        await deleteDoc(doc(services.db, path));
      } catch (failure) {
        handleFirestoreError(failure, OperationType.DELETE, path);
      }
    } else {
      const next = readStudioRecords<ClientRecord>(clientsKey).filter(item => item.id !== id);
      persistLocal(clientsKey, next);
      currentClients.current = next;
      setClients(next);
    }
  };

  const syncQuoteToCloud = useCallback(
    async (request: QuoteRequest) => {
      if (!services || !user || !user.emailVerified || !validId(request.id)) return;
      const path = `owners/${user.uid}/quoteRequests/${request.id}`;
      const payload = normalizeQuoteForCloud(request, user.uid);
      const entry: OutboxEntry = {
        key: outboxEntryKey("quoteRequests", request.id),
        area: "quoteRequests",
        id: request.id,
        ownerId: user.uid,
        op: "set",
        payload,
        updatedAt: new Date().toISOString(),
      };
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        queueOutbox([entry]);
        return;
      }
      try {
        const superseded = captureSupersededOutboxEntries([entry]);
        await setDoc(doc(services.db, path), payload);
        setOutboxEntries(acknowledgeOutboxEntries([...superseded, entry]));
      } catch (failure) {
        if (isRetryableFirestoreError(failure)) {
          queueOutbox([entry]);
          return;
        }
        handleFirestoreError(failure, OperationType.WRITE, path);
      }
    },
    [services, user, queueOutbox]
  );

  const commitOrQueueEntries = useCallback(
    async (entries: OutboxEntry[], path: string) => {
      if (!services || !user || !entries.length) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        queueOutbox(entries);
        return;
      }
      const chunkSize = 400;
      const completedEntries: OutboxEntry[] = [];
      for (let i = 0; i < entries.length; i += chunkSize) {
        const chunk = entries.slice(i, i + chunkSize);
        const superseded = captureSupersededOutboxEntries(chunk);
        const batch = writeBatch(services.db);
        for (const entry of chunk) {
          const ref = doc(services.db, `owners/${user.uid}/${entry.area}/${entry.id}`);
          if (entry.op === "delete") batch.delete(ref);
          else if (entry.payload) batch.set(ref, entry.payload);
        }
        try {
          await batch.commit();
          completedEntries.push(...superseded, ...chunk);
        } catch (failure) {
          if (isAuthTokenError(failure)) {
            void user.getIdToken(true).catch(() => { /* Retry on next reconnect. */ });
          }
          if (isRetryableFirestoreError(failure)) {
            const remaining = entries.slice(i);
            queueOutbox(remaining);
            if (completedEntries.length) setOutboxEntries(acknowledgeOutboxEntries(completedEntries));
            return;
          }
          if (completedEntries.length) setOutboxEntries(acknowledgeOutboxEntries(completedEntries));
          handleFirestoreError(failure, OperationType.WRITE, path);
        }
      }
      if (completedEntries.length) {
        setOutboxEntries(acknowledgeOutboxEntries(completedEntries));
      }
    },
    [services, user, queueOutbox]
  );

  const syncProductChanges = useCallback(
    async (before: Product[], next: Product[]) => {
      if (!services || !user || !user.emailVerified) return;
      const beforeMap = new Map(before.map(item => [item.id, item]));
      const nextIds = new Set(next.map(item => item.id));
      const now = new Date().toISOString();
      const entries: OutboxEntry[] = [];
      for (const product of next) {
        const previous = beforeMap.get(product.id);
        if (previous && JSON.stringify(previous) === JSON.stringify(product)) continue;
        const payload = normalizeProductForCloud(product, user.uid);
        if (!payload) continue;
        entries.push({
          key: outboxEntryKey("products", payload.id),
          area: "products",
          id: payload.id,
          ownerId: user.uid,
          op: "set",
          payload,
          updatedAt: now,
        });
      }
      for (const previous of before) {
        if (!nextIds.has(previous.id) && validId(previous.id)) {
          entries.push({
            key: outboxEntryKey("products", previous.id),
            area: "products",
            id: previous.id,
            ownerId: user.uid,
            op: "delete",
            updatedAt: now,
          });
        }
      }
      if (entries.length) await commitOrQueueEntries(entries, `owners/${user.uid}/products`);
    },
    [services, user, commitOrQueueEntries]
  );

  const syncBlockChanges = useCallback(
    async (before: InventoryBlock[], next: InventoryBlock[]) => {
      if (!services || !user || !user.emailVerified) return;
      const beforeMap = new Map(before.map(item => [item.id, item]));
      const nextIds = new Set(next.map(item => item.id));
      const now = new Date().toISOString();
      const entries: OutboxEntry[] = [];
      for (const block of next) {
        const previous = beforeMap.get(block.id);
        if (previous && JSON.stringify(previous) === JSON.stringify(block)) continue;
        const payload = normalizeBlockForCloud(block, user.uid);
        if (!payload) continue;
        entries.push({
          key: outboxEntryKey("inventoryBlocks", payload.id),
          area: "inventoryBlocks",
          id: payload.id,
          ownerId: user.uid,
          op: "set",
          payload,
          updatedAt: now,
        });
      }
      for (const previous of before) {
        if (!nextIds.has(previous.id) && validId(previous.id)) {
          entries.push({
            key: outboxEntryKey("inventoryBlocks", previous.id),
            area: "inventoryBlocks",
            id: previous.id,
            ownerId: user.uid,
            op: "delete",
            updatedAt: now,
          });
        }
      }
      if (entries.length) await commitOrQueueEntries(entries, `owners/${user.uid}/inventoryBlocks`);
    },
    [services, user, commitOrQueueEntries]
  );

  const syncOrderChanges = useCallback(
    async (before: Order[], next: Order[]) => {
      if (!services || !user || !user.emailVerified) return;
      const beforeMap = new Map(before.map(item => [item.id, item]));
      const now = new Date().toISOString();
      const entries: OutboxEntry[] = [];
      for (const order of next) {
        if (order.sample) continue;
        const previous = beforeMap.get(order.id);
        if (previous && JSON.stringify(previous) === JSON.stringify(order)) continue;
        const payload = normalizeOrderForCloud(order, user.uid);
        if (!payload) continue;
        entries.push({
          key: outboxEntryKey("orders", payload.id),
          area: "orders",
          id: payload.id,
          ownerId: user.uid,
          op: "set",
          payload,
          updatedAt: now,
        });
      }
      if (entries.length) await commitOrQueueEntries(entries, `owners/${user.uid}/orders`);
    },
    [services, user, commitOrQueueEntries]
  );

  const importLocalToCloud = async () => {
    if (!services || !user) throw new Error("Sign in with Google before importing device-local records.");
    const localClients = realLocalRecords<ClientRecord>(clientsKey);
    const localMessages = realLocalRecords<StudioMessage>(messagesKey);
    const localQuotes = readLocal<QuoteRequest[]>(quoteRequestsKey, []).filter(item => item && typeof item.id === "string" && validId(item.id));
    const localProducts = readLocal<Product[]>(productsKey, []).filter(item => item && typeof item.id === "string" && validId(item.id));
    const localBlocks = readLocal<InventoryBlock[]>(blocksKey, []).filter(item => item && typeof item.id === "string" && validId(item.id));
    const localOrders = readLocal<Order[]>(ordersKey, []).filter(item => item && !item.sample && typeof item.id === "string" && validId(item.id));

    const ops: ((batch: WriteBatch) => void)[] = [];
    for (const client of localClients.slice(0, 100)) {
      const payload = normalizeClientForCloud(client, user.uid);
      ops.push(batch => batch.set(doc(services.db, `owners/${user.uid}/clients/${payload.id}`), payload));
    }
    for (const message of localMessages.slice(0, 100)) {
      const payload = normalizeMessageForCloud(message, user.uid);
      ops.push(batch => batch.set(doc(services.db, `owners/${user.uid}/messages/${payload.id}`), payload));
    }
    for (const request of localQuotes.slice(0, 100)) {
      const payload = normalizeQuoteForCloud(request, user.uid);
      ops.push(batch => batch.set(doc(services.db, `owners/${user.uid}/quoteRequests/${payload.id}`), payload));
    }
    for (const product of localProducts.slice(0, 200)) {
      const payload = normalizeProductForCloud(product, user.uid);
      if (payload) ops.push(batch => batch.set(doc(services.db, `owners/${user.uid}/products/${payload.id}`), payload));
    }
    for (const block of localBlocks.slice(0, 200)) {
      const payload = normalizeBlockForCloud(block, user.uid);
      if (payload) ops.push(batch => batch.set(doc(services.db, `owners/${user.uid}/inventoryBlocks/${payload.id}`), payload));
    }
    for (const order of localOrders.slice(0, 100)) {
      const payload = normalizeOrderForCloud(order, user.uid);
      if (payload) ops.push(batch => batch.set(doc(services.db, `owners/${user.uid}/orders/${payload.id}`), payload));
    }
    if (ops.length > 0) await commitBatches(ops, services.db, `owners/${user.uid}`);
    return ops.length;
  };

  const error =
    authError ||
    outboxError ||
    [loadErrors.clients, loadErrors.messages, loadErrors.quotes, loadErrors.products, loadErrors.blocks, loadErrors.orders]
      .filter(Boolean)
      .join(" ");

  return {
    config,
    configure,
    user,
    clients,
    messages,
    syncedQuotes,
    syncedProducts,
    syncedBlocks,
    syncedOrders,
    productsLoaded,
    blocksLoaded,
    ordersLoaded,
    isOffline,
    fromCache,
    hasPendingWrites,
    pendingIds,
    pendingSyncCount,
    flushOutbox: () => flushOutbox(true),
    error,
    loading: authInitializing || recordLoading,
    authInitializing,
    retryConnection,
    login,
    logout,
    saveClient,
    saveMessage,
    removeClient,
    syncQuoteToCloud,
    syncProductChanges,
    syncBlockChanges,
    syncOrderChanges,
    importLocalToCloud,
    cloud: Boolean(config),
    usingProvisioned,
  };
}

const StudioContext = createContext<ReturnType<typeof useStudioState> | null>(null);
export function StudioProvider({ children }: { children: ReactNode }) {
  const value = useStudioState();
  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}
export function useStudio() {
  const value = useContext(StudioContext);
  if (!value) throw new Error("StudioProvider is required");
  return value;
}
