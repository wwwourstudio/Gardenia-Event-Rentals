import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { readJepaAutomatic, mayCheckJepaRuntime } from "./explicit-automation.mjs";
import { useGallery } from "./gallery-store";
import { useJournal } from "./journal-store";
import { journalMetadata } from "./journal-metadata";
import { useJepaReview } from "./jepa-review";
import { useJepaModeration } from "./jepa-moderation";
import { checkJepaRuntime, type JepaRuntimeCheck } from "./jepa-worker-client";
import { browserJepaScope } from "./browser-jepa-scope";
import {
  JEPA_CONFIG, JEPA_STORAGE_KEY, corpusFingerprint, hashMetadata, isJepaCheckpoint,
  explainJepaMetadata, metadataTokens,
  type JepaCheckpoint, type JepaDocument, type JepaPoint, type JepaWorkerEvent,
} from "./browser-jepa-model";

type Saved = { checkpoint: JepaCheckpoint | null; enabled: boolean; raw?: string | null; warning?: string };
const AUTOMATIC_KEY = "gardenia-jepa-automatic-v1";
const LEARNED_OPT_IN_KEY = "gardenia-jepa-learned-opt-in-v1";
function readAutomatic() {
  return readJepaAutomatic(() => localStorage.getItem(AUTOMATIC_KEY));
}
function readSaved(): Saved {
  let raw: string | null | undefined;
  try {
    raw = localStorage.getItem(JEPA_STORAGE_KEY);
    if (!raw) return { checkpoint: null, enabled: false, raw };
    const parsed = JSON.parse(raw);
    if (!parsed || !isJepaCheckpoint(parsed.checkpoint)) return { checkpoint: null, enabled: false, raw, warning: "The saved model could not be read. Train a new checkpoint to replace it; ordinary gallery suggestions still work." };
    return { checkpoint: parsed.checkpoint, enabled: parsed.enabled === true && (readAutomatic() || readJepaAutomatic(() => localStorage.getItem(LEARNED_OPT_IN_KEY))), raw };
  } catch {
    return { checkpoint: null, enabled: false, raw, warning: "Saved weights are unavailable. You can train for this session; allow browser storage to keep them after a reload." };
  }
}
function useBrowserJepaState(recommendationOpen: boolean) {
  const { pathname } = useLocation();
  const { publicAlbums, entries, loading, error: galleryError } = useGallery();
  const { publicPosts } = useJournal();
  const review = useJepaReview();
  const moderation = useJepaModeration();
  const { recordEvent } = review;
  const [initial] = useState(readSaved);
  const savedRaw = useRef(initial.raw);
  const unsavedModel = useRef(false);
  const [modelConflict, setModelConflict] = useState(false);
  const [checkpoint, setCheckpoint] = useState<JepaCheckpoint | null>(initial.checkpoint);
  const [enabled, setEnabled] = useState(initial.enabled);
  const enabledRef = useRef(enabled); enabledRef.current = enabled;
  const [automatic, setAutomaticEnabled] = useState(readAutomatic);
  const automaticRef = useRef(automatic);
  const automaticAttempts = useRef(new Set<string>());
  const [automaticWarning, setAutomaticWarning] = useState("");
  const [storageWarning, setStorageWarning] = useState(initial.warning || "");
  const [training, setTraining] = useState(false);
  const [paused, setPaused] = useState(false);
  const [controlPending, setControlPending] = useState(false);
  const [points, setPoints] = useState<JepaPoint[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [runtimeRevision, setRuntimeRevision] = useState(0);
  const [manualRuntimeRequested, setManualRuntimeRequested] = useState(false);
  const [runtime, setRuntime] = useState<{ key: string; state: "checking" | "ready" | "failed"; error: string; result?: JepaRuntimeCheck }>({ key: "", state: "checking", error: "" });
  const running = useRef<{ worker: Worker; corpusKey: string; state: "running" | "pausing" | "paused" | "resuming"; fail?: (message: string) => void } | null>(null);
  const watchdog = useRef<number | undefined>(undefined);
  const clearWatchdog = useCallback(() => { window.clearTimeout(watchdog.current); watchdog.current = undefined; }, []);
  const armWatchdog = useCallback((ms = 30000) => {
    window.clearTimeout(watchdog.current);
    const check = () => {
      // Background tabs can suspend both workers and timers. Do not label this
      // browser throttling as a dead model connection.
      if (document.hidden) { watchdog.current = window.setTimeout(check, ms); return; }
      running.current?.fail?.("The local worker stopped responding. The unfinished run was discarded; your previous checkpoint is unchanged. Retry training in an active browser tab.");
    };
    watchdog.current = window.setTimeout(check, ms);
  }, []);
  const corpus = useMemo(() => {
    const visible = new Set(publicAlbums.map(album => album.id));
    const seen = new Set<string>();
    const documents: JepaDocument[] = [];
    // Only public photo descriptions and published Journal snapshots are eligible.
    // Never include notebook entries, uploads held in a tab, quotes or accounts.
    for (const entry of [...entries].sort((a, b) => a.id.localeCompare(b.id))) {
      if (!entry.published || !entry.galleryId || !visible.has(entry.galleryId)) continue;
      const tokens = metadataTokens(`${entry.title} ${entry.category} ${entry.alt} ${entry.note}`).slice(0, 256);
      const key = tokens.join(" ");
      if (tokens.length < 4 || seen.has(key)) continue;
      seen.add(key);
      documents.push({ id: entry.id, tokens });
    }
    const galleryDocuments = [...documents];
    for (const post of publicPosts) {
      if (!post.published) continue;
      const tokens = metadataTokens(journalMetadata(post.published)).slice(0, 256);
      const key = tokens.join(" ");
      if (tokens.length < 4 || seen.has(key)) continue;
      seen.add(key);
      documents.push({ id: `journal:${post.id}`, tokens });
    }
    const stableOrder = (a: JepaDocument, b: JepaDocument) => hashMetadata(a.id) - hashMetadata(b.id) || a.id.localeCompare(b.id);
    // Reserve room for both sources; a large gallery cannot crowd out the Journal.
    const stories = documents.slice(galleryDocuments.length).sort(stableOrder);
    const photos = galleryDocuments.sort(stableOrder);
    const half = Math.floor(JEPA_CONFIG.maxRecords / 2);
    const chosen = [...photos.slice(0, half), ...stories.slice(0, half)];
    const ids = new Set(chosen.map(doc => doc.id));
    const sampled = [...chosen, ...documents.filter(doc => !ids.has(doc.id)).sort(stableOrder)].slice(0, JEPA_CONFIG.maxRecords);
    const key = corpusFingerprint(sampled);
    const galleryPublished = entries.filter(entry => entry.published && !!entry.galleryId && visible.has(entry.galleryId)).length;
    const journalPublished = publicPosts.length;
    const published = galleryPublished + journalPublished;
    return { key, documents: sampled, total: documents.length, published, galleryPublished, journalPublished, excluded: published - documents.length };
  }, [publicAlbums, entries, publicPosts]);
  const currentKey = useRef(corpus.key);
  currentKey.current = corpus.key;
  const stale = !!checkpoint && !loading && checkpoint.corpusKey !== corpus.key;
  const usable = !!checkpoint && !loading && !galleryError && !stale && checkpoint.metrics.spread >= 0.025;
  const runtimeVersion = `${corpus.key}:${checkpoint?.trainedAt || "none"}:${usable}:${runtimeRevision}`;
  const [editorialRequested, setEditorialRequested] = useState(false);
  const editorialEligible = enabled && usable && !modelConflict && !review.reviewConflict;
  const scope = browserJepaScope(pathname, recommendationOpen, editorialEligible, editorialRequested, manualRuntimeRequested);
  const runtimeInvited = mayCheckJepaRuntime({ route: scope.checkRuntime, automatic, enabled, manual: manualRuntimeRequested });
  const runtimeChecking = runtimeInvited && !loading && !galleryError && (runtime.key !== runtimeVersion || runtime.state === "checking");
  const runtimeError = runtime.key === runtimeVersion && runtime.state === "failed" ? runtime.error : "";
  const active = scope.useLearned && enabled && usable && !modelConflict && !review.reviewConflict && runtime.key === runtimeVersion && runtime.state === "ready" && runtime.result?.checkedCheckpoint === true;
  useEffect(() => {
    if (!runtimeInvited || loading || galleryError) return;
    if (runtime.key === runtimeVersion && runtime.state === "ready") { setManualRuntimeRequested(false); return; }
    const controller = new AbortController();
    setRuntime({ key: runtimeVersion, state: "checking", error: "" });
    void checkJepaRuntime(usable ? checkpoint : null, corpus.documents, controller.signal).then(result => {
      if (!controller.signal.aborted) { setRuntime({ key: runtimeVersion, state: "ready", error: "", result }); setManualRuntimeRequested(false); }
    }).catch(failure => {
      if (controller.signal.aborted) return;
      const message = failure instanceof Error ? failure.message : "The local JEPA connection could not be checked. Styling suggestions remain available.";
      setRuntime({ key: runtimeVersion, state: "failed", error: message });
      setManualRuntimeRequested(false);
      recordEvent("error", "Local JEPA connection needs review", message);
    });
    return () => controller.abort();
  }, [runtimeInvited, runtimeVersion, loading, galleryError, recordEvent]);
  const approvedPreferences = useMemo(() => loading || galleryError || review.reviewConflict ? [] : review.preferences.filter(p => p.decision === "approved" && p.sources.some(id => entries.some(entry => entry.id === id && entry.category === p.category && entry.published && publicAlbums.some(album => album.id === entry.galleryId)))), [loading, galleryError, review.reviewConflict, review.preferences, entries, publicAlbums]);
  const mayWriteModel = () => {
    try {
      if (localStorage.getItem(JEPA_STORAGE_KEY) !== savedRaw.current) {
        setModelConflict(true); setEnabled(false);
        setStorageWarning("The saved model changed in another tab. Nothing was overwritten and learned ordering is off. Export this tab’s weights if needed, then reload the latest model.");
        return false;
      }
    } catch { /* Session-only training still works without storage access. */ }
    return true;
  };
  const persist = (next: JepaCheckpoint, useLearned: boolean) => {
    if (!mayWriteModel()) return false;
    setCheckpoint(next); setEnabled(useLearned);
    try {
      const raw = JSON.stringify({ checkpoint: next, enabled: useLearned });
      localStorage.setItem(JEPA_STORAGE_KEY, raw); savedRaw.current = raw; unsavedModel.current = false;
      setStorageWarning("");
    } catch {
      unsavedModel.current = true;
      setStorageWarning("The model works in this tab, but its latest weights or preference could not be saved. Allow browser storage or export the checkpoint before leaving.");
    }
    return true;
  };
  const stop = () => {
    if (!running.current) return;
    clearWatchdog(); running.current.worker.terminate(); running.current = null;
    setTraining(false); setPaused(false); setControlPending(false); setPoints([]); setError("");
    setNotice("The unfinished run was discarded. Your previous checkpoint and ordering preference are unchanged. Start a new run whenever you’re ready.");
    recordEvent("run", "Unfinished run discarded", "The previous checkpoint is unchanged. Any paused period ended when this run was discarded.");
  };
  const pause = () => {
    if (!running.current || running.current.state !== "running") return;
    running.current.state = "pausing"; setControlPending(true); setNotice("");
    armWatchdog(8000);
    running.current.worker.postMessage({ type: "pause" });
  };
  const resume = () => {
    if (!running.current || running.current.state !== "paused") return;
    running.current.state = "resuming"; setControlPending(true); setNotice("");
    armWatchdog(8000);
    running.current.worker.postMessage({ type: "resume" });
  };
  useEffect(() => () => { clearWatchdog(); running.current?.worker.terminate(); }, [clearWatchdog]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== JEPA_STORAGE_KEY && event.key !== AUTOMATIC_KEY && event.key !== LEARNED_OPT_IN_KEY && event.key !== null) return;
      try { if (event.storageArea !== localStorage) return; } catch { return; }
      const saved = readSaved();
      const automaticNow = readAutomatic();
      if (event.key === AUTOMATIC_KEY || event.key === null) {
        automaticRef.current = automaticNow; setAutomaticEnabled(automaticNow);
        if (!automaticNow) { setEnabled(false); setManualRuntimeRequested(false); }
      }
      if (saved.raw !== savedRaw.current || !automaticNow) {
        clearWatchdog(); running.current?.worker.terminate(); running.current = null;
        setTraining(false); setPaused(false); setControlPending(false); setPoints([]);
      }
      if (saved.raw === savedRaw.current) {
        if (event.key === LEARNED_OPT_IN_KEY) setEnabled(saved.enabled);
        return;
      }
      if (unsavedModel.current) {
        setModelConflict(true); setEnabled(false); automaticRef.current = false; setAutomaticEnabled(false);
        setStorageWarning("Another tab changed the saved model while this tab has unsaved weights. Learned ordering is off. Export these weights before reloading; neither copy was overwritten.");
        return;
      }
      savedRaw.current = saved.raw; setCheckpoint(saved.checkpoint); setEnabled(saved.enabled);
      setModelConflict(false); setStorageWarning(saved.warning || ""); setError("");
      setNotice("Model settings changed in another tab. The latest saved record is loaded and unfinished local training was discarded; suggestions will be checked again.");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [clearWatchdog]);
  useEffect(() => {
    if (!training || automatic) return;
    const protectRun = (event: BeforeUnloadEvent) => {
      event.preventDefault(); event.returnValue = "";
    };
    window.addEventListener("beforeunload", protectRun);
    return () => window.removeEventListener("beforeunload", protectRun);
  }, [training, automatic]);
  useEffect(() => {
    if (running.current && (running.current.corpusKey !== corpus.key || loading || galleryError)) {
      if (automaticRef.current && !galleryError) automaticAttempts.current.delete(running.current.corpusKey);
      clearWatchdog(); running.current.worker.terminate(); running.current = null;
      setTraining(false); setPaused(false); setControlPending(false); setPoints([]);
      const willRefresh = automaticRef.current && !galleryError;
      setError(willRefresh ? "" : "Public gallery or Journal metadata changed or became unavailable during training. The unfinished run was discarded. Resolve source errors and start again with current published metadata.");
      if (willRefresh) setNotice("Published gallery or Journal descriptions changed. The unfinished run was discarded; automatic mode will prepare current suggestions once the sources are ready.");
      recordEvent(willRefresh ? "run" : "error", "Run stopped after public metadata changes", willRefresh ? "The unfinished run was discarded. Automatic mode will use the current published metadata after loading settles; previous weights and quotes are unchanged." : "The unfinished run was discarded to avoid saving weights for outdated or unavailable metadata. Retrain using current published descriptions.");
    }
  }, [corpus.key, loading, galleryError, recordEvent, clearWatchdog]);
  const train = () => {
    if (running.current) return;
    setError(""); setNotice("");
    if (loading) { setError("Wait for the gallery metadata to finish loading, then try again."); return; }
    if (galleryError) { setError("Resolve the gallery storage error before training. Your previous checkpoint is unchanged."); return; }
    if (corpus.documents.length < JEPA_CONFIG.minRecords) { setError(`Training needs at least ${JEPA_CONFIG.minRecords} distinct published gallery or Journal descriptions. Text-matched suggestions remain available.`); return; }
    setPoints([]); setTraining(true); setPaused(false); setControlPending(false);
    try {
      const worker = new Worker(new URL("./browser-jepa.worker.ts", import.meta.url), { type: "module" });
      let lastEpoch = -1;
      running.current = { worker, corpusKey: corpus.key, state: "running" };
      recordEvent("run", "Training started", `${corpus.documents.length} published descriptions · ${JEPA_CONFIG.epochs} planned epochs. The previous checkpoint remains unchanged until completion.`);
      const fail = (message: string) => {
        if (running.current?.worker !== worker) return;
        clearWatchdog(); worker.terminate(); running.current = null; setTraining(false); setPaused(false); setControlPending(false); setPoints([]); setError(message);
        recordEvent("error", "Training did not complete", message);
      };
      running.current.fail = fail;
      armWatchdog();
      worker.onmessage = (event: MessageEvent<JepaWorkerEvent>) => {
        if (running.current?.worker !== worker) return;
        const result = event.data;
        if (!result || typeof result.type !== "string") { fail("The training worker returned an unreadable message. Your previous checkpoint is unchanged; retry the local connection check."); return; }
        if (result.type === "progress") {
          if (!result.point || !Number.isInteger(result.point.epoch) || result.point.epoch <= lastEpoch || result.point.epoch > JEPA_CONFIG.epochs || !Number.isFinite(result.point.training) || result.point.training < 0 || !Number.isFinite(result.point.heldOut) || result.point.heldOut < 0) { fail("Training returned invalid or out-of-order measurements. Your previous checkpoint is unchanged."); return; }
          lastEpoch = result.point.epoch;
          if (running.current.state === "running") armWatchdog(); setPoints(previous => [...previous, result.point]); return;
        }
        if (result.type === "paused") {
          clearWatchdog();
          running.current.state = "paused"; setPaused(true); setControlPending(false);
          recordEvent("pause", "Training paused", "The worker acknowledged pause between batches. Progress is held in this tab, not in a checkpoint.");
          setNotice("Training is paused. Resume from the same epoch in this tab, or discard this run. Reloading closes the unfinished run; your previous checkpoint is safe."); return;
        }
        if (result.type === "resumed") {
          armWatchdog();
          running.current.state = "running"; setPaused(false); setControlPending(false);
          recordEvent("run", "Training resumed", "Continued the same local run from its paused epoch.");
          setNotice("Training resumed from the paused epoch. No steps were restarted."); return;
        }
        if (result.type === "error") { fail(result.message); return; }
        if (result.type !== "complete") { if (running.current.state === "running") armWatchdog(); return; }
        if (!isJepaCheckpoint(result.checkpoint) || result.checkpoint.corpusKey !== currentKey.current) { fail("The completed checkpoint did not match the current public metadata. Your previous model is unchanged; try again."); return; }
        clearWatchdog(); worker.terminate(); running.current = null; setTraining(false); setPaused(false); setControlPending(false); setPoints([]);
        const useLearned = (automaticRef.current || enabledRef.current) && result.checkpoint.metrics.spread >= 0.025;
        if (!persist(result.checkpoint, useLearned)) return;
        if (!useLearned) setManualRuntimeRequested(true);
        recordEvent("checkpoint", "Checkpoint completed", `${JEPA_CONFIG.epochs} epochs · held-out error ${result.checkpoint.metrics.heldOut.toFixed(5)} · spread ${result.checkpoint.metrics.spread.toFixed(4)}. ${useLearned ? "Bounded local text similarity is enabled, subject to the worker check. Recommendation quality is not validated." : "Learned ordering remains off."}`);
        setNotice(result.checkpoint.metrics.spread >= 0.025
          ? useLearned ? "Training completed. Your local model will contribute to bounded text-metadata ordering after its worker check. Recommendation quality is unvalidated; your quote is unchanged." : "Training completed in this browser. You can enable learned ordering in model settings."
          : "Training completed, but embedding diversity is too low to use safely. Text-matched ordering remains active. Add more varied public descriptions and retrain.");
      };
      worker.onerror = event => { event.preventDefault(); fail("The browser could not run the training worker. Your previous model is unchanged. Reload and retry, or continue with ordinary suggestions."); };
      worker.onmessageerror = () => fail("The training result could not be read. Your previous checkpoint is unchanged; try again.");
      worker.postMessage({ type: "train", corpusKey: corpus.key, documents: corpus.documents });
    } catch {
      clearWatchdog(); running.current?.worker.terminate(); running.current = null; setTraining(false); setPaused(false); setControlPending(false);
      setError("This browser blocked the local training worker. No model was replaced. Try a current browser or continue with ordinary gallery suggestions.");
      recordEvent("error", "Training worker unavailable", "The browser blocked the local worker. No checkpoint was replaced. Retry in a current browser; styling rules remain available.");
    }
  };
  const setLearnedOrdering = (next: boolean) => {
    if (running.current || !checkpoint || (next && (!usable || runtimeChecking || !!runtimeError || modelConflict || review.reviewConflict))) return;
    if (!next && automaticRef.current) setAutomatic(false);
    if (!persist(checkpoint, next)) return;
    try { localStorage.setItem(LEARNED_OPT_IN_KEY, next ? "on" : "off"); }
    catch { setStorageWarning("Learned ordering choice applies in this tab only; storage permission is required to preserve it."); }
    setNotice(next ? "Experimental learned similarity is now a small signal in gallery and Journal ordering. Rental eligibility and quotes are unchanged." : "Gallery and Journal ordering now use their ordinary text-matching rules only.");
    recordEvent("recommendation", next ? "Learned ordering enabled" : "Learned ordering disabled", next ? "Local metadata similarity and approved preference weights are eligible for gallery ranking. No recommendation quality improvement is implied." : "Returned to the original styling rules. Review decisions are retained, but the learned model is not used.");
  };
  const reset = () => {
    if (running.current || !mayWriteModel()) return false;
    try { localStorage.removeItem(JEPA_STORAGE_KEY); savedRaw.current = null; unsavedModel.current = false; }
    catch { setStorageWarning("Browser storage could not be cleared, so the checkpoint was kept. Allow storage access and try again."); return false; }
    // Do not persist the old checkpoint while turning off automatic mode.
    automaticRef.current = false; setAutomaticEnabled(false); setManualRuntimeRequested(false);
    try { localStorage.setItem(AUTOMATIC_KEY, "off"); localStorage.setItem(LEARNED_OPT_IN_KEY, "off"); setAutomaticWarning(""); }
    catch { setAutomaticWarning("Automatic mode is off in this tab only. Allow browser storage to retain that choice after reload."); }
    setCheckpoint(null); setEnabled(false); setModelConflict(false); setPoints([]); setError(""); setStorageWarning(""); setPaused(false); setControlPending(false);
    setNotice("Model reset. Automatic mode is off until you resume it. Your gallery likes, event details, account, and quote are unchanged.");
    recordEvent("reset", "Browser model reset", "Saved weights and learned ordering were removed. Review decisions and this local timeline are retained; gallery likes, event details, and quotes are unchanged.");
    return true;
  };
  const exportCheckpoint = () => {
    if (!checkpoint) return;
    try {
      const blob = new Blob([JSON.stringify({ ...checkpoint, architecture: "Tiny metadata JEPA prototype: trainable context encoder, latent predictor, stop-gradient EMA target; masked disjoint caption token sets; variance regularization.", config: JEPA_CONFIG }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gardenia-atelier-browser-jepa.json";
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Checkpoint download requested. It contains model weights and diagnostics, not photos or account details.");
    } catch { setError("The checkpoint download could not be started. Your model is still available in this tab; try again."); }
  };
  const explanationCache = useMemo(() => new Map<string, ReturnType<typeof explainJepaMetadata>>(), [active, checkpoint, approvedPreferences]);
  const explainMetadata = useCallback((query: string, document: string) => {
    if (!active || !checkpoint) return null;
    const key = JSON.stringify([query, document]);
    if (explanationCache.has(key)) return explanationCache.get(key)!;
    const explanation = explainJepaMetadata(checkpoint, query, document, approvedPreferences);
    if (explanationCache.size >= 256) explanationCache.clear();
    explanationCache.set(key, explanation);
    return explanation;
  }, [active, checkpoint, approvedPreferences, explanationCache]);
  const scoreMetadata = useCallback((query: string, document: string): number | null => explainMetadata(query, document)?.score ?? null, [explainMetadata]);
  function setAutomatic(next: boolean) {
    if (modelConflict && next) { setNotice("Export any unsaved weights, then reload to resolve the model conflict before resuming automatic mode."); return; }
    try {
      localStorage.setItem(AUTOMATIC_KEY, next ? "on" : "off");
      if (next && !readAutomatic()) throw new Error("Automatic invitation was not retained.");
      setAutomaticWarning("");
    } catch {
      if (next) {
        automaticRef.current = false; setAutomaticEnabled(false);
        setAutomaticWarning("Automatic mode remains off until your explicit choice can be saved. Manual local training is still available.");
        return;
      }
      setAutomaticWarning("Automatic mode is off in this tab only. Allow browser storage to retain that choice after reload.");
    }
    automaticRef.current = next;
    setAutomaticEnabled(next);
    if (next) {
      automaticAttempts.current.clear();
      setError("");
    } else {
      setManualRuntimeRequested(false);
      try { localStorage.setItem(LEARNED_OPT_IN_KEY, "off"); } catch { /* checkpoint disable below still applies */ }
      stop();
      if (checkpoint) persist(checkpoint, false);
    }
    setNotice(next ? "Automatic mode is on. JEPA will prepare and use a local model when enough public gallery and Journal descriptions are available." : "Automatic mode is off. Text-matched suggestions still work; your saved model and quote are unchanged.");
    recordEvent("recommendation", next ? "Automatic mode resumed" : "Automatic mode paused", "Published gallery and Journal metadata only. No customer information is trained on and no site content, stock, payment, or quote is changed.");
  }
  // Only prepare the local metadata worker on dedicated discovery/intelligence
  // routes so the public homepage and storefront stay fast and idle.
  const automaticScope = scope.allowAutomaticTraining;
  useEffect(() => {
    if (!automatic || !readAutomatic() || !automaticScope || loading || galleryError || modelConflict || running.current || error || corpus.documents.length < JEPA_CONFIG.minRecords) return;
    if (checkpoint && !stale) {
      if (usable && !enabled) persist(checkpoint, true);
      return;
    }
    // Debounce source updates so gallery hydration/edit batches cannot start
    // overlapping runs or consume an attempt before a worker actually starts.
    if (automaticAttempts.current.has(corpus.key)) return;
    const timer = window.setTimeout(() => {
      if (running.current || !automaticRef.current || !readAutomatic() || automaticAttempts.current.has(corpus.key)) return;
      automaticAttempts.current.add(corpus.key);
      train();
    }, 500);
    return () => window.clearTimeout(timer);
  }, [automatic, automaticScope, loading, galleryError, modelConflict, corpus.key, corpus.documents.length, checkpoint, stale, usable, enabled, training, error]);
  return {
    ...review, ...moderation, approvedPreferences,
    checkpoint, training, paused, controlPending, active, usable, stale, loading, galleryError, corpus,
    automatic, setAutomatic, automaticWarning,
    runtimeChecking, runtimeError, runtimeCheck: runtime.key === runtimeVersion ? runtime.result : undefined,
    editorialEligible, setEditorialRequested,
    recheckRuntime: () => { setManualRuntimeRequested(true); setRuntimeRevision(previous => previous + 1); },
    history: training ? points : checkpoint?.history || [],
    epoch: points[points.length - 1]?.epoch || 0,
    error, notice, storageWarning, train, pause, resume, stop, reset, exportCheckpoint, setLearnedOrdering, scoreMetadata, explainMetadata,
  };
}
const BrowserJepaContext = createContext<ReturnType<typeof useBrowserJepaState> | null>(null);
export function BrowserJepaProvider({ children, recommendationOpen = false }: { children: ReactNode; recommendationOpen?: boolean }) {
  const value = useBrowserJepaState(recommendationOpen);
  return <BrowserJepaContext.Provider value={value}>{children}</BrowserJepaContext.Provider>;
}
export function useBrowserJepa() {
  const context = useContext(BrowserJepaContext);
  if (!context) throw new Error("BrowserJepaProvider is required");
  return context;
}
