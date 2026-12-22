import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, ClipboardCheck, Download, Flag, LockKeyhole, RotateCcw, Search } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { useGallery } from "../../lib/gallery-store";
import { JEPA_CONFIG, hashMetadata } from "../../lib/browser-jepa-model";
import { useOperations } from "../../lib/operations-context";
import { endpointError } from "../../lib/operations-endpoint";
import { useUnsavedWork } from "../../lib/use-unsaved-work";
import { confirmAction } from "../ConfirmDialog";
import "../inspiration/jepa-layouts.css";

type QueueItem = { key: string; kind: "preference" | "flag" | "training" | "fix"; title: string; summary: string; evidence: string[]; next: string; at?: string; to: string; link: string };
const labels = { preference: "User-approved preference", flag: "Flagged recommendation", training: "Training event", fix: "Suggested fix" };
const statusLabels = { pending: "Needs review", approved: "Reviewed for handoff", rejected: "Held from handoff" };
export function JepaReviewQueue() {
  const model = useBrowserJepa();
  const { entries, publicAlbums } = useGallery();
  const ops = useOperations();
  const [kind, setKind] = useState("attention");
  const [status, setStatus] = useState("pending");
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [limit, setLimit] = useState(8);
  const [draft, setDraft] = useState<{ key: string; note: string; original?: string; baseline?: string }>({ key: "", note: "" });
  const [actionError, setActionError] = useState("");
  const [exportNotice, setExportNotice] = useState("");
  const detail = useRef<HTMLElement>(null);
  const filterControl = useRef<HTMLSelectElement>(null);
  const items = useMemo(() => {
    const result: QueueItem[] = [];
    for (const flag of model.recommendationFlags) result.push({
      key: `flag:${flag.id}`, kind: "flag", title: flag.target.title, summary: flag.reason, at: flag.at,
      evidence: [`Reported ${flag.target.kind} recommendation · ${flag.target.id}`, ...flag.target.reasons, flag.note ? `Reporter note: ${flag.note}` : "No additional reporter note."],
      next: "Compare the report with the current source. Record a local decision; the user’s preferences stay unchanged.",
      to: flag.target.kind === "rental" ? `/rentals/${flag.target.id}` : flag.target.kind === "gallery" ? `/gallery/${flag.target.id}` : "/inspiration#inspiration-photo", link: "Inspect current source",
    });
    for (const p of model.preferences.filter(p => p.decision === "approved")) {
      const sources = entries.filter(e => p.sources.includes(e.id) && e.category === p.category && e.published && publicAlbums.some(a => a.id === e.galleryId));
      result.push({ key: `preference:${p.id}:${p.updatedAt}:${hashMetadata(JSON.stringify(sources.map(s => [s.id, s.title, s.galleryId, s.category, s.alt, s.note, s.image])))}`, kind: "preference", title: p.category, summary: `User approved · weight ${p.weight} / 5 · ${sources.length} current sources`, at: p.updatedAt,
        evidence: ["Scope: this browser only, not an identified customer or cross-user consent.", model.approvedPreferences.some(a => a.id === p.id) ? "Current evidence is eligible for local weighting when its relevant control is enabled." : "No current source evidence. Not eligible for local weighting.", ...sources.map(s => `${s.title || "Untitled photograph"} · ${s.id}`)],
        next: "Check the category and its sources. Staff cannot override personal choices or authorize use across users.", to: "/inspiration#jepa-preferences", link: "Review preference sources" });
    }
    for (const event of model.timeline.filter(e => ["run", "checkpoint", "pause", "reset", "error"].includes(e.kind))) result.push({
      key: `training:${event.id}:${event.endedAt || "open"}:${event.interrupted ? "interrupted" : "recorded"}`, kind: "training", title: event.title, summary: event.detail, at: event.at,
      evidence: [event.detail, event.kind === "pause" ? event.interrupted ? "Run interrupted; pause end time is unknown." : event.endedAt ? `Pause ended: ${new Date(event.endedAt).toLocaleString()}` : "No end time recorded yet." : "Actual retained browser event, not a service log.", "A completed run is not validation of recommendation quality."],
      next: "Check this event against the current gallery and saved model. Reviewing it does not enable sitewide use.", to: "/inspiration#jepa-timeline", link: "View activity timeline" });
    const addFix = (id: string, title: string, summary: string, next: string, to: string, version = summary) => result.push({ key: `fix:${id}:${version}`, kind: "fix", title, summary, evidence: [summary], next, to, link: "Open recommended workflow" });
    if (model.error) addFix("training-error", "Review the stopped training run", model.error, "Check worker support and metadata. Retain the previous checkpoint; retry explicitly.", "/inspiration#atelier-browser-model");
    if (model.storageWarning || model.reviewWarning || model.moderationWarning) addFix("storage", "Protect local records before leaving", [model.storageWarning, model.reviewWarning, model.moderationWarning].filter(Boolean).join(" "), "Keep this tab open. Export reviewed items, allow site storage, and inspect diagnostics without deleting application records.", "/dashboard/intelligence?view=diagnostics");
    if (!model.loading && !model.galleryError && model.corpus.documents.length < JEPA_CONFIG.minRecords) addFix("metadata", "Add more gallery descriptions", `${model.corpus.documents.length} of ${JEPA_CONFIG.minRecords} distinct descriptions ready.`, "Add varied, factual descriptions to published photos. Automatic mode will prepare the local model when enough are ready.", "/dashboard/gallery", model.corpus.key);
    if (model.stale && !model.training && !model.automatic) addFix("stale", "Refresh the saved local model", "Published gallery descriptions have changed.", "Resume automatic mode or prepare a new local model in Inspiration settings. Styling suggestions remain available.", "/inspiration#atelier-model-review", `${model.checkpoint?.trainedAt}:${model.corpus.key}`);
    const issue = ops.endpoint ? endpointError(ops.endpoint) : "";
    if (issue || ops.modelError) addFix("endpoint", "Inspect the advisory adapter", issue || ops.modelError, "Inspect HTTPS, CORS, and the response contract. Keep access rules enabled; send only an owner-reviewed request.", "/dashboard/connections#intelligence-endpoint");
    return result.sort((a, b) => Number(b.kind === "flag" || b.kind === "fix") - Number(a.kind === "flag" || a.kind === "fix") || (b.at ? Date.parse(b.at) : 0) - (a.at ? Date.parse(a.at) : 0));
  }, [model.recommendationFlags, model.preferences, model.approvedPreferences, model.timeline, model.error, model.storageWarning, model.reviewWarning, model.moderationWarning, model.loading, model.galleryError, model.corpus, model.stale, model.checkpoint, model.training, model.automatic, entries, publicAlbums, ops.endpoint, ops.modelError]);
  const decisions = new Map(model.staffDecisions.map(d => [d.key, d]));
  const filtered = items.filter(item => (kind === "all" || (kind === "attention" ? item.kind === "flag" || item.kind === "fix" : item.kind === kind)) && (status === "all" || (decisions.get(item.key)?.decision || "pending") === status) && `${item.title} ${item.summary} ${item.kind}`.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = filtered.find(item => item.key === selectedKey);
  const selectedDecision = selected ? decisions.get(selected.key) : undefined;
  const note = selected ? draft.key === selected.key ? draft.note : selectedDecision?.note || "" : "";
  const dirty = !!draft.key && draft.note !== (draft.original ?? decisions.get(draft.key)?.note ?? "");
  const mayLeaveDraft = (message = "Leave this review without recording the changed note? The current staff decision will stay unchanged.") =>
    !dirty ? Promise.resolve(true) : confirmAction({ title: "Discard note changes?", message, confirmLabel: "Discard note", cancelLabel: "Keep reviewing", destructive: true });
  useUnsavedWork(dirty, "Leave this JEPA review? Your changed note has not been recorded. Stay to copy or finish it first.");
  useEffect(() => {
    if (!dirty) return;
    const protectView = (event: Event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      const proceed = (event as CustomEvent<{ proceed?: () => void }>).detail?.proceed;
      void confirmAction({ title: "Discard note changes?", message: "Leave this JEPA review without recording the changed note? Stay to copy or finish it first.", confirmLabel: "Discard note", cancelLabel: "Keep reviewing", destructive: true }).then((ok) => {
        if (ok) proceed?.();
      });
    };
    window.addEventListener("gardenia:before-jepa-navigation", protectView);
    return () => window.removeEventListener("gardenia:before-jepa-navigation", protectView);
  }, [dirty]);
  const pending = items.filter(item => (item.kind === "flag" || item.kind === "fix") && !decisions.has(item.key)).length;
  const approved = items.filter(item => decisions.get(item.key)?.decision === "approved");
  const resetSelection = () => { setSelectedKey(""); setDraft({ key: "", note: "" }); setActionError(""); setLimit(8); };
  const review = (decision: "approved" | "rejected" | "pending") => {
    if (!selected) return;
    if (decision !== "pending" && !note.trim()) { setActionError("Add a short review note before making a decision."); document.getElementById("jepa-staff-note")?.focus(); return; }
    const expected = draft.key === selected.key ? draft.baseline : JSON.stringify(selectedDecision || null);
    if (!model.saveStaffDecision(selected.key, decision, note, expected)) { setActionError("This decision could not be recorded. Check the storage notice and keep your note; nothing was published."); return; }
    setActionError(""); setSelectedKey(""); setDraft({ key: "", note: "" });
    requestAnimationFrame(() => filterControl.current?.focus({ preventScroll: true }));
  };
  const exportApproved = () => {
    if (!approved.length) return;
    try {
      const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), scope: "Device-local manual handoff only. No shared consent, deployment, training, or publishing authorization is implied.", items: approved.map(item => ({ ...item, review: decisions.get(item.key) })) }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "gardenia-jepa-reviewed-handoff.json"; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportNotice("Download requested for current reviewed items only. Review the file before sharing; it may contain reporter and staff notes. Nothing was sent or published.");
    } catch { setExportNotice("The download could not start. Decisions and notes remain available here; try again."); }
  };
  return <section id="jepa-staff-queue" aria-labelledby="jepa-staff-heading" className="jepa-review-queue min-w-0 space-y-ds-lg">
    <header className="grid gap-ds-lg border border-border bg-card p-ds-md sm:p-ds-lg lg:p-ds-xl xl:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0"><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><ClipboardCheck size={17} aria-hidden="true" />JEPA / STAFF REVIEW</p><h2 id="jepa-staff-heading" className="workspace-section-title mt-ds-sm">Review what needs attention.</h2><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Reported suggestions and fixes come first. Preferences and model activity are available in the review filter.</p></div>
      <dl className="grid grid-cols-2 gap-ds-lg self-center"><div><dt className="type-caption text-muted-foreground">Needs attention</dt><dd className="type-body mt-ds-sm font-semibold tabular-nums">{pending}</dd></div><div><dt className="type-caption text-muted-foreground">Reviewed for handoff</dt><dd className="type-body mt-ds-sm font-semibold tabular-nums">{approved.length}</dd></div></dl>
    </header>
    <p className="type-caption flex items-start gap-ds-sm border border-border bg-secondary p-ds-md"><LockKeyhole size={17} className="shrink-0" aria-hidden="true" /><span>Local review only. Shared queue & publishing: Not connected. Decisions here do not change a user’s preferences.</span></p>
    <div className="grid min-w-0 items-end gap-ds-md md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="ds-field"><label htmlFor="jepa-queue-kind" className="ds-field-label">Review type</label><select ref={filterControl} id="jepa-queue-kind" value={kind} onChange={event => { const nextValue = event.target.value; void mayLeaveDraft().then(ok => { if (!ok) return; setKind(nextValue); resetSelection(); }); }} className="ds-input min-h-12 w-full"><option value="attention">Reports & fixes</option><option value="all">All review types</option><option value="preference">User-approved preferences</option><option value="flag">Flagged recommendations</option><option value="training">Training events</option><option value="fix">Suggested fixes</option></select></div>
      <div className="ds-field"><label htmlFor="jepa-queue-status" className="ds-field-label">Staff decision</label><select id="jepa-queue-status" value={status} onChange={event => { const nextValue = event.target.value; void mayLeaveDraft().then(ok => { if (!ok) return; setStatus(nextValue); resetSelection(); }); }} className="ds-input min-h-12 w-full"><option value="pending">Needs review</option><option value="approved">Reviewed for handoff</option><option value="rejected">Held from handoff</option><option value="all">All decisions</option></select></div>
      <div className="ds-field md:col-span-2 xl:col-span-1"><label htmlFor="jepa-queue-search" className="ds-field-label">Search this queue</label><div className="relative"><Search size={17} className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input id="jepa-queue-search" type="search" value={query} onChange={event => { const nextValue = event.target.value; void mayLeaveDraft().then(ok => { if (!ok) return; setQuery(nextValue); resetSelection(); }); }} className="ds-input min-h-12 w-full pl-ds-2xl" placeholder="Category, recommendation, or event" /></div></div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-ds-md"><p role="status" className="type-caption text-muted-foreground">{`${filtered.length} current items · source changes require a fresh review`}</p><button type="button" onClick={exportApproved} disabled={!approved.length} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />Export reviewed handoff</button></div>
    {model.loading && <p role="status" className="type-body text-muted-foreground">Checking current gallery evidence. Local reports and retained events remain available.</p>}
    {dirty && draft.key !== selected?.key && <section aria-labelledby="jepa-retained-note" className="border border-border bg-warning p-ds-lg text-warning-foreground"><h3 id="jepa-retained-note" className="type-label">Your unrecorded review note is retained</h3><p className="type-body mt-ds-sm">The source or queue changed while you were writing. Copy your note before selecting a current item; no decision was recorded for the changed source.</p><div className="ds-field mt-ds-md"><label htmlFor="jepa-retained-note-copy" className="ds-field-label">Note to keep</label><textarea id="jepa-retained-note-copy" readOnly value={draft.note} rows={4} className="ds-input w-full" /></div><button type="button" onClick={() => { void mayLeaveDraft().then(ok => { if (ok) setDraft({ key: "", note: "" }); }); }} className="ds-button ds-button-secondary mt-ds-md">Discard retained note</button></section>}
    <div data-inspecting={!!selected} data-empty={!filtered.length} className="jepa-queue-split min-w-0 items-start gap-ds-lg">
      <div className="jepa-queue-inbox min-w-0 border border-border bg-card">
        <h3 className="type-label border-b border-border p-ds-md sm:p-ds-lg">Review inbox</h3>
        {!filtered.length ? <div className="p-ds-md sm:p-ds-lg"><ClipboardCheck size={24} aria-hidden="true" /><h4 className="type-label mt-ds-md">{model.loading ? "Checking local activity…" : kind === "attention" && status === "pending" && !query ? "Nothing needs review here" : items.length ? "No items match these filters" : "No local activity yet"}</h4><p className="type-body mt-ds-sm text-muted-foreground">{model.loading ? "Reports remain on this device while gallery evidence loads." : kind === "attention" && status === "pending" && !query ? "No pending reports or fixes in this browser. Routine learning needs no staff decision." : items.length ? "Try another filter. Saved reviews and notes are unchanged." : "Preferences, reports and model activity appear as people use Inspiration in this browser."}</p>{items.length > 0 ? <button type="button" onClick={() => { setQuery(""); setKind("all"); setStatus("all"); resetSelection(); }} className="ds-button ds-button-secondary mt-ds-md min-h-12">View all local activity</button> : !model.loading && <Link to="/inspiration" className="ds-button ds-button-secondary mt-ds-md">Explore Inspiration</Link>}</div> : <ul className="divide-y divide-border" aria-label="JEPA staff review items">{filtered.slice(0, limit).map((item, index) => <li key={item.key} className="min-w-0" data-review-kind={item.kind}>
          <button type="button" aria-pressed={selectedKey === item.key} aria-controls="jepa-queue-detail" onClick={() => { const open = () => { if (selectedKey !== item.key) setDraft({ key: "", note: "" }); setSelectedKey(item.key); setActionError(""); requestAnimationFrame(() => { detail.current?.focus({ preventScroll: true }); detail.current?.scrollIntoView({ block: "nearest", behavior: "auto" }); }); }; if (selectedKey !== item.key) { void mayLeaveDraft().then(ok => { if (ok) open(); }); } else open(); }} className="block min-h-12 w-full min-w-0 border-l-2 border-transparent p-ds-md text-left hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:bg-secondary sm:p-ds-lg">
            <span className="type-caption flex flex-wrap justify-between gap-ds-sm text-muted-foreground"><span>{labels[item.kind]}</span><span>{statusLabels[decisions.get(item.key)?.decision || "pending"]}</span></span>
            <span className="type-label mt-ds-sm block break-words">{item.title}</span><span className="type-body mt-ds-sm line-clamp-2 block break-words text-muted-foreground">{item.summary}</span>
            {item.at && <time dateTime={item.at} className="type-caption mt-ds-sm block text-muted-foreground">{new Date(item.at).toLocaleString()}</time>}
          </button>
        </li>)}</ul>}
        {filtered.length > limit && <div className="border-t border-border p-ds-md"><button type="button" onClick={() => setLimit(value => value + 8)} className="ds-button ds-button-secondary min-h-12 w-full">Show more review items</button></div>}
      </div>
      {(selected || filtered.length > 0) && <section ref={detail} id="jepa-queue-detail" tabIndex={-1} aria-labelledby="jepa-queue-detail-title" className="min-w-0 scroll-mt-ds-3xl border border-border bg-card p-ds-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring sm:p-ds-lg lg:p-ds-xl">
        {selected ? <>
          <button type="button" onClick={() => { void mayLeaveDraft().then(ok => { if (!ok) return; resetSelection(); requestAnimationFrame(() => filterControl.current?.focus({ preventScroll: true })); }); }} className="jepa-queue-back ds-button ds-button-secondary mb-ds-lg min-h-12">Back to review inbox</button>
          <p className="type-caption text-muted-foreground">{labels[selected.kind]}</p><h3 id="jepa-queue-detail-title" className="workspace-section-title mt-ds-sm break-words">{selected.title}</h3>
          <p className="type-label mt-ds-md border-l-2 border-primary bg-secondary p-ds-md">{statusLabels[selectedDecision?.decision || "pending"]}</p>
          <details key={selected.key} className="mt-ds-md border-b border-border"><summary className="type-label min-h-12 cursor-pointer py-ds-sm">Source evidence & explanation</summary><ul className="mb-ds-md list-disc space-y-ds-sm pl-ds-lg">{selected.evidence.map((line, index) => <li key={index} className="type-body break-words text-muted-foreground">{line}</li>)}</ul></details>
          <h4 className="type-label mt-ds-lg">Recommended review</h4><p className="type-body mt-ds-sm text-muted-foreground">{selected.next}</p><Link to={selected.to} className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">{selected.link}<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></Link>
          {selectedDecision && <p className="type-caption mt-ds-md text-muted-foreground"><span>Last staff decision on this device: </span><time dateTime={selectedDecision.at}>{new Date(selectedDecision.at).toLocaleString()}</time></p>}
          <div className="ds-field mt-ds-lg"><label htmlFor="jepa-staff-note" className="ds-field-label">Review note (required for a decision)</label><textarea id="jepa-staff-note" rows={3} maxLength={1000} value={note} aria-invalid={!!actionError} aria-describedby="jepa-staff-note-hint" onChange={event => setDraft(previous => ({ key: selected.key, note: event.target.value, original: previous.key === selected.key ? previous.original : selectedDecision?.note || "", baseline: previous.key === selected.key ? previous.baseline : JSON.stringify(selectedDecision || null) }))} className="ds-input w-full" /><p id="jepa-staff-note-hint" className="type-caption text-muted-foreground">Record evidence and follow-up, not personal details. Notes are included in manual exports.</p></div>
          {actionError && <p role="alert" className="type-body mt-ds-md text-destructive">{actionError}</p>}
          {draft.key === selected.key && draft.baseline !== JSON.stringify(selectedDecision || null) && <div className="mt-ds-md border border-border bg-warning p-ds-md text-warning-foreground"><h4 className="type-label">This review changed in another tab</h4><p className="type-body mt-ds-sm">Your note is intact. Compare the latest recorded note before making another decision.</p><p className="type-body mt-ds-sm whitespace-pre-wrap break-words">{selectedDecision?.note || "The review was reopened; no current note is recorded."}</p><button type="button" onClick={() => { setDraft(previous => ({ ...previous, original: selectedDecision?.note || "", baseline: JSON.stringify(selectedDecision || null) })); setActionError(""); }} className="ds-button ds-button-secondary mt-ds-md">Keep my note & use this version</button></div>}
          <div className="mt-ds-lg grid gap-ds-sm sm:grid-cols-2"><button type="button" disabled={model.loading && selected.kind === "preference"} onClick={() => review("approved")} className="ds-button ds-button-primary min-h-12 gap-ds-sm whitespace-normal"><Check size={16} aria-hidden="true" />Review for handoff</button><button type="button" onClick={() => review("rejected")} className="ds-button ds-button-secondary min-h-12 gap-ds-sm whitespace-normal"><Flag size={16} aria-hidden="true" />Hold from handoff</button></div>
          {selectedDecision && <button type="button" onClick={() => review("pending")} className="ds-button ds-button-secondary mt-ds-sm min-h-12 w-full gap-ds-sm"><RotateCcw size={16} aria-hidden="true" />Reopen review</button>}
          <p className="type-caption mt-ds-md text-muted-foreground">Review is a local disposition only. It cannot publish, retrain, override user consent, or grant cross-user access. Changed sources appear as new, unreviewed versions; retired sources are excluded from exports.</p>
        </> : <><ClipboardCheck size={26} strokeWidth={1.3} aria-hidden="true" /><h3 id="jepa-queue-detail-title" className="workspace-section-title mt-ds-lg">Choose an item to review</h3><p className="type-body mt-ds-md text-muted-foreground">Check the source, add a note, and record your decision. Nothing is published automatically.</p></>}
      </section>}
    </div>
    {model.moderationNotice && <p role="status" className="type-body border border-border bg-secondary p-ds-md">{model.moderationNotice}</p>}
    {model.moderationWarning && <p role="alert" className="type-body border border-border bg-warning p-ds-md text-warning-foreground">{model.moderationWarning}</p>}
    {model.moderationNeedsRecovery && <button type="button" onClick={() => { void confirmAction({ title: "Replace local queue?", message: "Replace the unreadable saved staff queue with this tab’s current reports and decisions? The original record will be removed.", confirmLabel: "Replace queue", destructive: true }).then(ok => { if (ok) model.replaceUnreadableModeration(); }); }} className="ds-button ds-button-secondary">Replace unreadable local queue</button>}
    {exportNotice && <p role="status" className="type-body border border-border p-ds-md">{exportNotice}</p>}
    <p className="type-caption text-muted-foreground">Retains up to 100 local reports and 600 staff decisions. Source training history is limited to the latest 120 events. No staff identity is verified by this device-local review prototype.</p>
  </section>;
}
