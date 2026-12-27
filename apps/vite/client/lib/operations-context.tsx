import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { dateAfter, useRentals } from "./rental-store";
import { useStudio } from "./studio-store";
import { useGallery } from "./gallery-store";
import { useJournal } from "./journal-store";
import { useQuoteRequests } from "./quote-requests";
import { validFormEndpoint } from "./notifications";
import { deriveOperations, signalVersion, type OperationSignal } from "./operations-engine";
import { callOperationsEndpoint, serializeOperationsRequest, OperationsEndpointError, type OperationsConnectionIssue, type ModelResponse } from "./operations-endpoint";
import { useAdminWorkspace } from "./admin-workspace";
import { advisoryEndpointKey, readAdvisoryBinding, sameAdvisoryBinding, type AdvisoryBinding } from "./operations-connection";
import { buildServiceRegistry } from "./operations-registry";
import { useBrowserJepa } from "./browser-jepa";

type Decision = { version: string; state: "reviewed" | "snoozed"; day: string };
type AuditEvent = { id: string; at: string; action: string; detail: string };
type Feedback = { signalId: string; version: string; rating: "helpful" | "needs-review"; at: string; title: string; sources: string[]; detail: string };
export type ModelRequestLog = { id: string; at: string; duration: number; state: "validated" | "failed" | "cancelled"; detail: string; suggestions: number };
type ConnectionCheck = { endpoint: string; revision?: string; at: string; state: "responded" | "failed"; detail: string; issue?: OperationsConnectionIssue };
function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
}
function readConnectionCheck(binding: AdvisoryBinding): ConnectionCheck | null {
  const endpoint = binding.url;
  const value = read<ConnectionCheck | null>("gardenia-ops-connection-check-v1", null);
  if (!value || !endpoint || value.endpoint !== endpoint || !["responded", "failed"].includes(value.state) || typeof value.at !== "string" || !Number.isFinite(Date.parse(value.at)) || typeof value.detail !== "string" || value.detail.length > 8000) return null;
  if (value.revision !== binding.revision && !(value.revision === undefined && binding.revision.startsWith("legacy:"))) return null;
  if (value.issue && (!["route", "access", "rate-limit", "service", "network", "contract", "timeout"].includes(value.issue.kind) || typeof value.issue.nextStep !== "string" || value.issue.nextStep.length > 4000 || (value.issue.retryAt !== undefined && !Number.isFinite(Date.parse(value.issue.retryAt))))) return null;
  return value;
}
function useOperationsState() {
  const browserJepa = useBrowserJepa();
  const rentals = useRentals();
  const studio = useStudio();
  const gallery = useGallery();
  const journal = useJournal();
  const requests = useQuoteRequests();
  const { preferences } = useAdminWorkspace();
  const accessBlocked = studio.cloud && !studio.user;
  const [scan, setScan] = useState(() => new Date().toISOString());
  const [selectedId, inspect] = useState<string | null>(null);
  const [modelRequestOpen, setModelRequestOpen] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, Decision>>(() => { const saved = read<unknown>("gardenia-ops-decisions-v1", {}); return saved && typeof saved === "object" && !Array.isArray(saved) ? saved as Record<string, Decision> : {}; });
  const [audit, setAudit] = useState<AuditEvent[]>(() => { const saved = read<unknown>("gardenia-ops-audit-v1", []); return Array.isArray(saved) ? saved.filter(item => item && typeof item.action === "string" && typeof item.at === "string" && typeof item.detail === "string").slice(0, 100) : []; });
  const [feedback, setFeedback] = useState<Feedback[]>(() => { const saved = read<unknown>("gardenia-ops-feedback-v1", []); return Array.isArray(saved) ? saved.filter(item => item && typeof item.signalId === "string" && typeof item.version === "string" && typeof item.detail === "string" && typeof item.title === "string" && Array.isArray(item.sources) && ["helpful", "needs-review"].includes(item.rating)).slice(0, 100) : []; });
  const [requestLog, setRequestLog] = useState<ModelRequestLog[]>([]);
  const auditRef = useRef(audit);
  const readBinding = () => readAdvisoryBinding(key => localStorage.getItem(key));
  const [binding, setBinding] = useState(readBinding);
  const endpoint = binding.url;
  const bindingRef = useRef(binding);
  const [storageError, setStorageError] = useState("");
  const [connectionCheck, setConnectionCheck] = useState<ConnectionCheck | null>(() => readConnectionCheck(binding));
  const [modelError, setModelError] = useState(() => connectionCheck?.state === "failed" ? connectionCheck.detail : "");
  const endpointRevision = useRef(0);
  const [running, setRunning] = useState(false);
  const [remote, setRemote] = useState<{ result: ModelResponse; fingerprint: string; receivedAt: string; duration: number } | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const activeFingerprint = useRef("");
  const cancelMessage = useRef("");
  const today = dateAfter(0);
  useEffect(() => { const timer = window.setInterval(() => setScan(new Date().toISOString()), 60000); return () => { clearInterval(timer); activeRequest.current?.abort(); }; }, []);
  const input = useMemo(() => ({ products: rentals.products, categories: rentals.categories, orders: rentals.orders, blocks: rentals.blocks, settings: rentals.settings, requests, posts: journal.posts, albums: gallery.albums, entries: gallery.entries, formConfigured: !!rentals.connections.formEndpoint && validFormEndpoint(rentals.connections.formEndpoint), deliveryFailures: rentals.notifications.filter(item => !item.sample && !item.demo && ["failed", "unknown"].includes(item.state)).length, cloud: studio.cloud, signedIn: !!studio.user, clientCount: studio.clients.length, messageCount: studio.messages.length }), [rentals.products, rentals.categories, rentals.orders, rentals.blocks, rentals.settings, rentals.connections.formEndpoint, rentals.notifications, requests, journal.posts, gallery.albums, gallery.entries, studio.cloud, studio.user, studio.clients.length, studio.messages.length]);
  const world = useMemo(() => deriveOperations(input, today), [input, today, scan]);
  const preferredArea = preferences.focus === "collection" ? "Collection" : preferences.focus === "editorial" ? "Publishing" : "Sales";
  const signals = useMemo(() => {
    if (accessBlocked) return [];
    const rank = { Critical: 0, Review: 1, Opportunity: 2 };
    return [...world.signals].sort((a, b) => rank[a.priority] - rank[b.priority] || Number(b.area === preferredArea) - Number(a.area === preferredArea));
  }, [accessBlocked, world, preferredArea]);
  useEffect(() => { if (selectedId && !signals.some(signal => signal.id === selectedId)) inspect(null); }, [selectedId, signals]);
  const snapshot = useMemo(() => ({ generatedOn: today, engine: "gardenia-rules-v2", counts: accessBlocked ? {} : { activeProducts: world.counts.products, openRequests: world.counts.requests, upcomingConfirmedEvents: world.counts.upcoming, inventoryConflicts: world.counts.conflicts, journalStories: world.counts.posts, galleryAlbums: world.counts.galleries }, catalog: accessBlocked ? [] : rentals.products.filter(product => product.active).map(product => ({ id: product.id, name: product.name, category: product.category })), signals: signals.map(signal => ({ id: signal.id, area: signal.area, priority: signal.priority, title: signal.title, detail: signal.detail, sources: signal.sources })) }), [world, rentals.products, accessBlocked, today, signals]);
  const requestPreview = useMemo(() => {
    try { return { body: serializeOperationsRequest(snapshot), error: "" }; }
    catch (failure) { return { body: "", error: failure instanceof Error ? failure.message : "The snapshot could not be prepared. No data was sent." }; }
  }, [snapshot]);
  // This opaque revision stays local. Private source records never enter the request payload.
  const contextVersion = useMemo(() => crypto.randomUUID(), [input]);
  const fingerprint = JSON.stringify([contextVersion, snapshot]);
  const currentFingerprint = useRef(fingerprint); currentFingerprint.current = fingerprint;
  const cancelModel = (message = "Request cancelled by the owner. Local guidance is unchanged.") => { if (activeRequest.current) { cancelMessage.current = message; activeRequest.current.abort(); } };
  useEffect(() => {
    if (activeRequest.current && activeFingerprint.current !== fingerprint) cancelModel("Source records changed during the request. Review the updated snapshot before trying again.");
  }, [fingerprint]);
  // Withdrawals and replacements in another tab invalidate the exact approval,
  // including same-URL remove/re-add. Never apply old advice to a new binding.
  const adoptBinding = (next: AdvisoryBinding) => {
    if (sameAdvisoryBinding(bindingRef.current, next)) return false;
    bindingRef.current = next;
    endpointRevision.current += 1;
    cancelModel("Endpoint changed. The previous request was cancelled.");
    setBinding(next); setRemote(null); setModelError(""); setConnectionCheck(null); setModelRequestOpen(false);
    return true;
  };
  const syncBinding = () => !adoptBinding(readBinding());
  useEffect(() => {
    const refresh = () => { syncBinding(); };
    const storage = (event: StorageEvent) => { if (event.key === advisoryEndpointKey || event.key === null) refresh(); };
    window.addEventListener("storage", storage);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", storage); window.removeEventListener("focus", refresh); };
  }, []);
  const appendAudit = (action: string, detail: string) => {
    const next = [{ id: crypto.randomUUID(), at: new Date().toISOString(), action, detail }, ...auditRef.current].slice(0, 100);
    try { localStorage.setItem("gardenia-ops-audit-v1", JSON.stringify(next)); auditRef.current = next; setAudit(next); } catch { setStorageError("The action could not be written to the local activity log. Check browser storage."); }
  };
  const decide = (signal: OperationSignal, state: Decision["state"] | "reset") => {
    const next = { ...decisions };
    if (state === "reset") delete next[signal.id]; else next[signal.id] = { version: signalVersion(signal), state, day: today };
    try { localStorage.setItem("gardenia-ops-decisions-v1", JSON.stringify(next)); setDecisions(next); setStorageError(""); appendAudit(state === "reset" ? "Review reset" : state === "reviewed" ? "Signal reviewed" : "Snoozed until tomorrow", signal.title); } catch { setStorageError("Your review could not be saved. The signal remains unchanged."); }
  };
  const decisionFor = (signal: OperationSignal) => {
    const saved = decisions[signal.id];
    return saved?.version === signalVersion(signal) && (saved.state === "reviewed" || saved.day === today) ? saved.state : null;
  };
  const rateSignal = (signal: OperationSignal, rating: Feedback["rating"]) => {
    const next = [{ signalId: signal.id, version: signalVersion(signal), rating, at: new Date().toISOString(), title: signal.title, sources: signal.sources, detail: signal.detail }, ...feedback.filter(item => item.signalId !== signal.id || item.version !== signalVersion(signal))].slice(0, 100);
    try { localStorage.setItem("gardenia-ops-feedback-v1", JSON.stringify(next)); setFeedback(next); setStorageError(""); appendAudit("Guidance feedback saved", `${signal.title} · ${rating === "helpful" ? "Helpful" : "Needs correction"}. Saved locally; not used for automatic training.`); } catch { setStorageError("Feedback could not be saved. Check browser storage and try again."); }
  };
  const clearFeedback = () => {
    try { localStorage.removeItem("gardenia-ops-feedback-v1"); setFeedback([]); setStorageError(""); } catch { setStorageError("Feedback could not be cleared from browser storage."); }
  };
  const feedbackFor = (signal: OperationSignal) => feedback.find(item => item.signalId === signal.id && item.version === signalVersion(signal))?.rating;
  const saveEndpoint = (value: string) => {
    const clean = value.trim();
    if (clean) throw new Error("External AI endpoint configuration is retired. Dojo is not connected; continue with local guidance.");
    const next = { url: clean, revision: crypto.randomUUID() };
    localStorage.setItem(advisoryEndpointKey, JSON.stringify(next));
    adoptBinding(next);
    try { localStorage.removeItem("gardenia-ops-connection-check-v1"); } catch { setStorageError("The endpoint changed in this tab, but its previous connection history could not be removed from storage."); }
    appendAudit(clean ? "Endpoint saved" : "Endpoint removed", "Public advisory adapter configuration changed. No model request was sent.");
  };
  const runModel = async () => {
    // Storage is authoritative even when a background tab has not received an
    // event yet. Do not transmit under a stale, withdrawn or replaced binding.
    if (!syncBinding() || !sameAdvisoryBinding(binding, bindingRef.current) || activeRequest.current) return;
    if (accessBlocked || !endpoint) { setModelError(accessBlocked ? "Sign in to the configured owner workspace first." : "Dojo is not connected to Gardenia. Local guidance remains available."); return; }
    if (requestPreview.error) { setModelError(requestPreview.error); return; }
    if (connectionCheck?.issue?.retryAt && Date.parse(connectionCheck.issue.retryAt) > Date.now()) { setModelError(connectionCheck.issue.nextStep); return; }
    const controller = new AbortController(); activeRequest.current = controller; activeFingerprint.current = fingerprint; cancelMessage.current = "";
    const sentRevision = endpointRevision.current;
    const sentBinding = bindingRef.current;
    const rememberConnection = (value: ConnectionCheck) => {
      setConnectionCheck(value);
      try { localStorage.setItem("gardenia-ops-connection-check-v1", JSON.stringify(value)); }
      catch { setStorageError("Connection results are available in this tab only. Allow site storage to retain them after a reload."); }
    };
    const started = performance.now();
    const at = new Date().toISOString();
    setRunning(true); setModelError(""); setRemote(null);
    try {
      const result = await callOperationsEndpoint(endpoint, snapshot, new Set(signals.map(item => item.id)), controller.signal);
      if (!syncBinding() || !sameAdvisoryBinding(sentBinding, bindingRef.current) || controller.signal.aborted) throw new Error(cancelMessage.current);
      if (endpointRevision.current !== sentRevision || currentFingerprint.current !== fingerprint) { cancelMessage.current = "Source records or connection changed. Previous advice was discarded; review a fresh snapshot."; controller.abort(); throw new Error(cancelMessage.current); }
      const duration = Math.round(performance.now() - started);
      setRemote({ result, fingerprint, receivedAt: new Date().toISOString(), duration });
      rememberConnection({ endpoint, revision: sentBinding.revision, at: new Date().toISOString(), state: "responded", detail: "The last request returned schema-valid advice. This is a historical result, not a continuous health check or proof of a JEPA model." });
      setRequestLog(previous => [{ id: crypto.randomUUID(), at, duration, state: "validated" as const, detail: `Schema-valid response from ${result.model}. Model identity and training are unverified.`, suggestions: result.suggestions.length }, ...previous].slice(0, 20));
      appendAudit("Model response validated", `${result.suggestions.length} advisory suggestions. No records were changed.`);
    } catch (failure) {
      syncBinding();
      const message = controller.signal.aborted ? cancelMessage.current || "Request cancelled." : failure instanceof TypeError ? "The endpoint could not be reached. Check HTTPS, network access, and the endpoint’s CORS policy." : (failure as Error).message || "The request failed.";
      const cancelled = controller.signal.aborted && !message.includes("timed out");
      if (endpointRevision.current === sentRevision && !cancelled) {
        setModelError(message);
        rememberConnection({ endpoint, revision: sentBinding.revision, at: new Date().toISOString(), state: "failed", detail: message, issue: failure instanceof OperationsEndpointError ? failure.issue : undefined });
      }
      setRequestLog(previous => [{ id: crypto.randomUUID(), at, duration: Math.round(performance.now() - started), state: cancelled ? "cancelled" as const : "failed" as const, detail: message, suggestions: 0 }, ...previous].slice(0, 20));
      appendAudit(cancelled ? "Model request cancelled" : "Model request failed", message);
    } finally { if (activeRequest.current === controller) { activeRequest.current = null; setRunning(false); } }
  };
  const currentRemote = !accessBlocked && remote?.fingerprint === fingerprint ? remote : null;
  const services = buildServiceRegistry({ cloud: studio.cloud, signedIn: !!studio.user, loading: studio.loading, databaseError: !!studio.error, formConfigured: input.formConfigured, paymentConfigured: !!rentals.settings.checkoutUrl, deliveryConfigured: !!rentals.settings.originConfirmed && !!rentals.settings.deliveryOrigin?.trim(), modelConfigured: !!endpoint, modelValidated: !!currentRemote, modelError: !!modelError, modelRunning: running, jepa: { training: browserJepa.training, paused: browserJepa.paused, active: browserJepa.active, usable: browserJepa.usable, stale: browserJepa.stale, checkpoint: !!browserJepa.checkpoint, error: !!browserJepa.error || !!browserJepa.galleryError || !!browserJepa.runtimeError, loading: browserJepa.loading || browserJepa.runtimeChecking } });
  return { signals, services, counts: world.counts, snapshot, requestBody: requestPreview.body, requestValidationError: requestPreview.error, contextVersion, scan, accessBlocked, selectedId, inspect, selected: signals.find(item => item.id === selectedId), decisionFor, decide, audit, storageError, endpoint, connectionCheck, saveEndpoint, runModel, cancelModel, running, modelError, remote: currentRemote, remoteStale: !!remote && !currentRemote, refresh: () => setScan(new Date().toISOString()), modelRequestOpen, setModelRequestOpen, requestLog, feedback, rateSignal, feedbackFor, clearFeedback };
}
const OperationsContext = createContext<ReturnType<typeof useOperationsState> | null>(null);
export function OperationsProvider({ children }: { children: ReactNode }) {
  const value = useOperationsState();
  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}
export function useOperations() {
  const value = useContext(OperationsContext);
  if (!value) throw new Error("OperationsProvider is required");
  return value;
}
