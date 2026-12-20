import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowDown, Check, ChevronDown, CircleAlert, Download, Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { JEPA_CONFIG, type JepaPoint } from "../../lib/browser-jepa-model";
import { JepaPreferenceReview } from "./JepaPreferenceReview";
import { JepaTrainingTimeline } from "./JepaTrainingTimeline";
import { JepaInferenceProbe } from "./JepaInferenceProbe";
import { useGalleryCuration } from "../../lib/gallery-curation";
import "./jepa-layouts.css";

type SettingsView = "preferences" | "activity" | "model";

function LearningCurve({ points }: { points: JepaPoint[] }) {
  if (!points.length) return <p className="type-body text-muted-foreground">Measurements appear after a training run starts.</p>;
  const width = 600; const height = 120; const inset = 12;
  const maximum = Math.max(0.0001, ...points.flatMap(point => [point.training, point.heldOut]));
  const path = (key: "training" | "heldOut") => points.map((point, index) => `${index ? "L" : "M"}${inset + point.epoch / JEPA_CONFIG.epochs * (width - inset * 2)},${height - inset - point[key] / maximum * (height - inset * 2)}`).join(" ");
  return <figure>
    <svg viewBox={`0 0 ${width} ${height}`} className="pointer-events-none block w-full text-border" aria-hidden="true">
      <path d={`M${inset},${height - inset}H${width - inset}`} stroke="currentColor" fill="none" />
      <path d={path("training")} className="text-primary" stroke="currentColor" strokeWidth="2" fill="none" />
      <path d={path("heldOut")} className="text-muted-foreground" stroke="currentColor" strokeWidth="2" strokeDasharray="7 5" fill="none" />
    </svg>
    <figcaption className="type-caption mt-ds-sm text-muted-foreground">Latent prediction error · solid: training, dashed: held-out descriptions. Not recommendation accuracy.</figcaption>
  </figure>;
}

export function BrowserJepaStudio() {
  const model = useBrowserJepa();
  const curation = useGalleryCuration();
  const { hash } = useLocation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [view, setView] = useState<SettingsView>("preferences");
  const [confirmReset, setConfirmReset] = useState(false);
  const resetButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const settingsSummary = useRef<HTMLElement>(null);
  const notEnoughData = model.corpus.documents.length < JEPA_CONFIG.minRecords;
  const checkpoint = model.checkpoint;
  const needsAttention = !!(model.error || model.galleryError || model.runtimeError);
  const status = !model.automatic ? model.active ? "Saved model + styling rules · automatic training off" : "Automatic mode is paused"
    : model.loading ? "Gathering your inspiration…"
    : needsAttention ? "Styling suggestions are still available"
    : model.training ? model.paused ? "Local learning is paused" : "Preparing your local suggestions…"
    : model.runtimeChecking ? "Checking your local suggestions…"
    : model.active ? "Local model + styling rules"
    : notEnoughData ? "Styling rules · More published descriptions needed for local learning"
    : checkpoint && !model.usable ? "Styling rules · Saved model not active"
    : "Styling rules · Local model not active";
  const detail = !model.automatic ? model.active ? "Your saved model is contributing to local text-metadata ordering. Automatic training is off; turn saved-model use off in settings to return to styling rules only." : "Your choices and quote are intact. Resume automatic mode whenever you like."
    : needsAttention ? "Local suggestions need a check. Keep exploring with styling suggestions, or retry in settings."
    : notEnoughData ? "Keep exploring with text-matched suggestions. Local learning will start when more public descriptions are ready."
    : "A browser-local prototype compares published gallery and Journal descriptions. It does not inspect images, verify taste, check stock or make bookings.";

  useEffect(() => {
    const revealSettings = (target = window.location.hash.slice(1)) => {
      if (!["jepa-preferences", "jepa-timeline", "atelier-model-review", "atelier-learned-ordering", "atelier-settings"].includes(target)) return;
      setView(target === "jepa-preferences" || target === "atelier-settings" ? "preferences" : target === "jepa-timeline" ? "activity" : "model");
      setSettingsOpen(true);
      requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ block: "nearest" }));
    };
    const onHashChange = () => revealSettings();
    const onAnchorClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (anchor?.origin === window.location.origin && anchor.pathname === window.location.pathname) revealSettings(anchor.hash.slice(1));
    };
    revealSettings();
    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("click", onAnchorClick);
    return () => { window.removeEventListener("hashchange", onHashChange); document.removeEventListener("click", onAnchorClick); };
  }, [hash]);
  useEffect(() => { if (confirmReset) cancelButton.current?.focus(); }, [confirmReset]);
  const cancelReset = () => { setConfirmReset(false); requestAnimationFrame(() => resetButton.current?.focus()); };

  return <section id="atelier-browser-model" aria-labelledby="atelier-model-heading" className="min-w-0 scroll-mt-ds-3xl border-y border-border bg-secondary/30">
    <p id="atelier-model-heading" role="status" className="type-caption px-ds-lg py-ds-sm text-muted-foreground">{`Prototype guidance · ${status}`}</p>
    {(model.storageWarning || model.automaticWarning || model.reviewWarning) && !settingsOpen && <div className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-warning px-ds-lg py-ds-md text-warning-foreground lg:px-ds-xl"><p role="status" className="type-body max-w-2xl">Local storage needs attention. You can still explore; keep this tab open and review the notice in settings.</p><button type="button" onClick={() => { setView(model.reviewWarning ? "preferences" : "model"); setSettingsOpen(true); requestAnimationFrame(() => settingsSummary.current?.focus({ preventScroll: true })); }} className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Review storage notice</button></div>}
    <details id="atelier-settings" open={settingsOpen} onToggle={event => setSettingsOpen(event.currentTarget.open)} className="group border-t border-border bg-background">
      <summary ref={settingsSummary} className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md px-ds-lg py-ds-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:px-ds-xl"><span className="inline-flex items-center gap-ds-sm"><SlidersHorizontal size={15} aria-hidden="true" />Suggestion settings & limits</span><ChevronDown size={17} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary>
      {settingsOpen && <div className="border-t border-border p-ds-md sm:p-ds-lg lg:p-ds-xl">
        <p className="type-body mb-ds-md max-w-prose text-muted-foreground">{detail}</p>
        <div className="mb-ds-lg flex flex-wrap items-center gap-ds-md">
          <button type="button" onClick={() => model.setAutomatic(!model.automatic)} aria-pressed={model.automatic} className="ds-button ds-button-secondary">{model.automatic ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}<span>{model.automatic ? "Pause automatic training" : "Resume automatic training"}</span></button>
          {model.error && !model.galleryError && <button type="button" onClick={model.train} disabled={model.training || model.loading || notEnoughData} className="ds-button ds-button-secondary">Retry local learning</button>}
          <p className="type-caption max-w-prose text-muted-foreground">No image recognition, image generation, live stock checks or automatic bookings.</p>
        </div>
        <div role="group" aria-label="Choose settings to review" className="mb-ds-lg flex flex-wrap gap-ds-sm">
          <button type="button" onClick={() => setView("preferences")} aria-pressed={view === "preferences"} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Your preferences</button>
          <button type="button" onClick={() => setView("activity")} aria-pressed={view === "activity"} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Activity</button>
          <button type="button" onClick={() => setView("model")} aria-pressed={view === "model"} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Model details</button>
        </div>
        {view === "preferences" && <>
          <div className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-md border-b border-border pb-ds-lg"><p className="type-body max-w-2xl text-muted-foreground">Personal suggestions use your chosen mood and the photo categories you explicitly like. You can change your mind here.</p><button type="button" onClick={curation.toggle} aria-pressed={curation.taste.enabled} className="ds-button ds-button-secondary min-h-12">{curation.taste.enabled ? "Turn personal suggestions off" : "Turn personal suggestions on"}</button></div>
          <JepaPreferenceReview />
          <details className="mt-ds-lg border-t border-border"><summary className="type-label min-h-12 cursor-pointer py-ds-md">Reset photo feedback</summary><p className="type-body max-w-2xl text-muted-foreground">Clear your photo likes and restore hidden photos. Category review decisions, model weights, event details, and your quote stay intact. Categories without liked sources stop influencing suggestions.</p><button type="button" onClick={curation.reset} className="ds-button ds-button-secondary mt-ds-md min-h-12">Clear likes & restore photos</button></details>
          {curation.notice && <p role="status" className="type-body mt-ds-md text-muted-foreground">{curation.notice}</p>}
        </>}
        {view === "activity" && <JepaTrainingTimeline />}
        {view === "model" && <div id="atelier-model-review" className="grid min-w-0 items-start gap-ds-xl lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="type-label">Browser JEPA · Prototype guidance</h3>
            <p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">A small JEPA-style prototype learns from published gallery descriptions and Journal metadata on this device. After a worker and saved-weight check, it adds a bounded text-similarity signal to gallery, photo, Journal and rental styling suggestions. It does not recognize images, write or fact-check articles, verify suitability or change rental eligibility.</p>
            <dl className="mt-ds-lg grid gap-ds-md border-y border-border py-ds-lg sm:grid-cols-2">
              <div><dt className="type-caption text-muted-foreground">Sampled public descriptions</dt><dd className="type-body tabular-nums">{model.loading ? "Loading…" : model.corpus.documents.length}</dd></div>
              <div><dt className="type-caption text-muted-foreground">Published Journal sources</dt><dd className="type-body tabular-nums">{model.corpus.journalPublished}</dd></div>
              <div><dt className="type-caption text-muted-foreground">Suggestion ordering</dt><dd className="type-body">{model.active ? "Local model + styling rules" : "Styling rules"}</dd></div>
              <div><dt className="type-caption text-muted-foreground">Last completed run</dt><dd className="type-body">{checkpoint ? <time dateTime={checkpoint.trainedAt}>{new Date(checkpoint.trainedAt).toLocaleString()}</time> : "No saved model yet"}</dd></div>
              <div><dt className="type-caption text-muted-foreground">Hosted JEPA</dt><dd className="type-body">Not connected · not required</dd></div>
            </dl>
            <p className="type-caption mt-ds-md text-muted-foreground">Only public text is trained on. No account details, uploads, quotes, site edits, payments, or stock changes. Storage is browser-local, not a cloud backup.</p>
          </div>
          <div id="atelier-learned-ordering" className="min-w-0 space-y-ds-md">
            <h3 className="type-label">Manual controls</h3>
            <p className="type-body text-muted-foreground">Optional. Automatic mode prepares a model and refreshes it when published gallery or Journal metadata changes. Draft edits are excluded.</p>
            <div className="flex flex-wrap gap-ds-sm">
              <button type="button" onClick={model.train} disabled={model.training || model.loading || !!model.galleryError || notEnoughData || confirmReset} className="ds-button ds-button-secondary min-h-12 gap-ds-sm disabled:cursor-not-allowed disabled:opacity-50"><Play size={15} aria-hidden="true" />{checkpoint ? "Retrain locally" : "Train locally"}</button>
              {model.training && <button type="button" onClick={model.paused ? model.resume : model.pause} disabled={model.controlPending} className="ds-button ds-button-secondary min-h-12 disabled:opacity-50">{model.controlPending ? "Please wait…" : model.paused ? "Resume run" : "Pause run"}</button>}
              {model.training && <button type="button" onClick={model.stop} className="ds-button ds-button-secondary min-h-12">Discard run</button>}
              {checkpoint && <button type="button" onClick={model.exportCheckpoint} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={15} aria-hidden="true" />Export weights</button>}
              <button ref={resetButton} type="button" onClick={() => setConfirmReset(true)} disabled={!checkpoint || model.training || confirmReset} className="ds-button ds-button-secondary min-h-12 gap-ds-sm disabled:opacity-50"><RotateCcw size={15} aria-hidden="true" />Reset model</button>
            </div>
            {!model.automatic && <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-md"><input type="checkbox" checked={model.active} disabled={!model.usable || model.runtimeChecking || !!model.runtimeError || model.training || confirmReset} onChange={event => model.setLearnedOrdering(event.target.checked)} className="size-5 accent-primary" />Use saved model without automatic training</label>}
            {notEnoughData && <p className="type-body text-muted-foreground">{`Training needs ${JEPA_CONFIG.minRecords} distinct published descriptions. You can keep browsing in the meantime.`}</p>}
            {model.training && <div><label htmlFor="atelier-training-progress" className="type-caption">{`${model.paused ? "Paused" : "Preparing model"} · ${Math.round(model.epoch / JEPA_CONFIG.epochs * 100)}%`}</label><progress id="atelier-training-progress" value={model.epoch} max={JEPA_CONFIG.epochs} className="mt-ds-sm block h-2 w-full accent-primary" /></div>}
            {model.error && <div role="alert"><p className="type-body text-destructive">{model.error}</p><button type="button" onClick={model.train} disabled={model.training || model.loading || !!model.galleryError || notEnoughData} className="ds-button ds-button-secondary mt-ds-md min-h-12 disabled:opacity-50">Retry local learning</button></div>}
            {model.galleryError && <p role="alert" className="type-body text-destructive">{model.galleryError}</p>}
            {model.runtimeError && <div role="alert"><p className="type-body text-destructive">{model.runtimeError}</p><button type="button" onClick={model.recheckRuntime} disabled={model.runtimeChecking} className="ds-button ds-button-secondary mt-ds-md">Recheck local connection</button></div>}
            {model.runtimeChecking && <p role="status" className="type-body text-muted-foreground">Checking the local connection. Styling suggestions stay available.</p>}
            {model.notice && <p role="status" className="type-body text-muted-foreground">{model.notice}</p>}
            {confirmReset && <div role="group" aria-labelledby="atelier-reset-title" className="border border-destructive p-ds-md" onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); cancelReset(); } }}>
              <h4 id="atelier-reset-title" className="type-label">Remove this browser’s model?</h4>
              <p className="type-body mt-ds-sm text-muted-foreground">Saved weights will be removed and automatic mode paused. Likes, review decisions, event details, and your quote stay intact. This cannot be undone.</p>
              <div className="mt-ds-md flex flex-wrap gap-ds-sm"><button ref={cancelButton} type="button" onClick={cancelReset} className="ds-button ds-button-primary min-h-12">Keep model</button><button type="button" onClick={() => { if (model.reset()) { setConfirmReset(false); requestAnimationFrame(() => resetButton.current?.focus()); } }} className="ds-button ds-button-secondary min-h-12 text-destructive">Remove model</button></div>
            </div>}
          </div>
          <details className="min-w-0 border-t border-border pt-ds-md lg:col-span-2"><summary className="type-label min-h-12 cursor-pointer py-ds-md">Training measurements & inference test</summary>
            <div className="grid items-start gap-ds-xl py-ds-lg lg:grid-cols-2"><div className="min-w-0"><LearningCurve points={model.history} />{checkpoint && <p className="type-body mt-ds-md text-muted-foreground">{`Held-out error ${checkpoint.metrics.heldOut.toFixed(5)} · constant baseline ${checkpoint.metrics.meanBaseline.toFixed(5)} · embedding spread ${checkpoint.metrics.spread.toFixed(4)}. These diagnostics do not establish recommendation quality.`}</p>}</div><JepaInferenceProbe /></div>
          </details>
        </div>}
        {(model.storageWarning || model.automaticWarning) && <p role="status" className="type-body mt-ds-lg border border-border bg-warning p-ds-md text-warning-foreground">{model.storageWarning || model.automaticWarning}</p>}
        <button type="button" onClick={() => { setSettingsOpen(false); requestAnimationFrame(() => { const heading = document.getElementById("edit-results-heading"); heading?.scrollIntoView({ block: "start" }); heading?.focus({ preventScroll: true }); }); }} className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Back to my edit<ArrowDown size={15} aria-hidden="true" /></button>
      </div>}
    </details>
  </section>;
}
