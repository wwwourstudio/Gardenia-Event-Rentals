import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Download } from "lucide-react";
import { atelierBoardText, atelierReviewLabels, reviewAtelierBoard, useAtelierActivity, type AtelierReview } from "../../lib/atelier-boards";
import { useUnsavedWork } from "../../lib/use-unsaved-work";
import { AtelierBoardContents } from "../inspiration/AtelierBoardContents";

export function AtelierBoardReview() {
  const { boards, error: storageError } = useAtelierActivity();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selection, setSelection] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const filtered = boards.filter(board => (status === "all" || board.review === status) && `${board.title} ${board.event.occasion} ${board.event.venue} ${board.picks.filter(pick => pick.selected).map(pick => pick.category).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const board = filtered.find(item => item.id === selection) || filtered[0];
  const note = board ? notes[board.id] ?? board.reviewNote : "";
  const dirty = boards.some(item => notes[item.id] !== undefined && notes[item.id] !== item.reviewNote);
  useUnsavedWork(dirty, "You have unsaved ATELIER review notes. Stay to record a design decision, or leave and discard those notes?");
  const decide = (review: AtelierReview) => {
    if (!board) return;
    if (review === "changes" && !note.trim()) { setError("Add a refinement note so the next reviewer knows what to change."); document.getElementById("atelier-review-note")?.focus(); return; }
    try {
      reviewAtelierBoard(board.id, review, note, board.updatedAt);
      setNotes(previous => { const next = { ...previous }; delete next[board.id]; return next; });
      setNotice(`${board.title}: ${atelierReviewLabels[review].toLowerCase()}. Recorded only in this browser; no message was sent and nothing was booked.`); setError("");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The decision could not be saved. Your notes remain here."); }
  };
  const download = () => {
    if (!board) return;
    try {
      const url = URL.createObjectURL(new Blob([atelierBoardText(board)], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = `Gardenia-Atelier-${board.id.slice(0, 8)}.txt`; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Saved board snapshot downloaded. Any unsaved review notes are not included."); setError("");
    } catch { setError("The board could not be downloaded. Your saved snapshot is unchanged."); }
  };
  return <section aria-labelledby="atelier-review-heading" className="border border-border bg-card">
    <header className="border-b border-border p-ds-lg"><h2 id="atelier-review-heading" className="workspace-section-title">Design review queue</h2><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Review the creative direction, not an inventory promise. Approval never publishes products, trains JEPA or sends an email.</p></header>
    <div className="grid gap-ds-md border-b border-border p-ds-lg md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="ds-field"><label htmlFor="atelier-review-search" className="ds-field-label">Find a board</label><input id="atelier-review-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Board, occasion, venue or category" className="ds-input type-body min-h-12 w-full" /></div>
      <div className="ds-field"><label htmlFor="atelier-review-status" className="ds-field-label">Design review status</label><select id="atelier-review-status" value={status} onChange={event => setStatus(event.target.value)} className="ds-input type-body min-h-12 w-full"><option value="all">All statuses</option><option value="pending">Awaiting design review</option><option value="approved">Design direction approved</option><option value="changes">Refinements requested</option></select></div>
    </div>
    {(error || storageError) && <p role="alert" className="type-body border-l-2 border-destructive p-ds-lg text-destructive">{error || storageError}</p>}
    <p role="status" className="type-body px-ds-lg pt-ds-md text-accent-foreground">{notice}</p>
    {filtered.length ? <div className="grid min-w-0 items-start xl:grid-cols-[minmax(0,28%)_minmax(0,1fr)]">
      <nav aria-label="Saved boards for review" className="min-w-0 border-b border-border p-ds-lg xl:border-b-0 xl:border-r"><p className="type-caption mb-ds-md text-muted-foreground">{`${filtered.length} ${filtered.length === 1 ? "board" : "boards"}`}</p><ul className="space-y-ds-sm">{filtered.map((item, index) => <li key={item.id} data-review-board={item.id}><button type="button" aria-pressed={item.id === board?.id} aria-controls="atelier-review-detail" onClick={() => { setSelection(item.id); setError(""); setNotice(""); requestAnimationFrame(() => document.getElementById("atelier-review-detail-heading")?.focus({ preventScroll: true })); }} className="w-full border border-border bg-background p-ds-md text-left hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary"><span className="type-label block break-words">{item.title}</span><span className="type-caption mt-ds-sm block text-muted-foreground">{atelierReviewLabels[item.review]}</span><span className="type-caption mt-ds-xs block text-muted-foreground">{`${item.event.date || "Flexible date"} · ${item.picks.filter(pick => pick.selected).length} rental references`}</span></button></li>)}</ul></nav>
      {board && <article id="atelier-review-detail" aria-labelledby="atelier-review-detail-heading" className="min-w-0 p-ds-lg lg:p-ds-xl">
        <div className="mb-ds-xl flex flex-wrap items-start justify-between gap-ds-lg"><div><p className="type-caption text-muted-foreground">{`Saved ${new Date(board.createdAt).toLocaleDateString()} · ${atelierReviewLabels[board.review]}`}</p><h3 id="atelier-review-detail-heading" tabIndex={-1} className="workspace-section-title mt-ds-sm break-words">{board.title}</h3><p className="type-body mt-ds-sm text-muted-foreground">{`${board.event.occasion} · ${board.event.setting} · ${board.event.guests || "Undecided"} guests`}</p><p className="type-body mt-ds-sm break-words text-muted-foreground">{board.event.venue || "Venue undecided"}</p></div><button type="button" onClick={download} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />Download snapshot</button></div>
        <AtelierBoardContents board={board} studio />
        <section className="mt-ds-xl"><h4 className="workspace-section-title">Selected rental references</h4>{board.picks.some(pick => pick.selected) ? <ul className="mt-ds-md divide-y divide-border">{board.picks.filter(pick => pick.selected).map((pick, index) => <li key={pick.id} data-selected-rental={pick.id} className="flex flex-wrap items-center justify-between gap-ds-md py-ds-md"><div><p className="type-label">{pick.name}</p><p className="type-caption mt-ds-xs text-muted-foreground">{pick.category}</p></div><Link to="/dashboard/products" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Open product library</Link></li>)}</ul> : <p className="type-body mt-ds-md text-muted-foreground">No rental references selected. Recommend pieces before preparing an itemized quote.</p>}</section>
        <div className="mt-ds-xl border-t border-border pt-ds-lg"><h4 className="workspace-section-title">Record a design decision</h4><p className="type-caption mt-ds-sm text-muted-foreground">{board.reviewedAt ? `Last decision: ${new Date(board.reviewedAt).toLocaleString()}` : "No Studio decision recorded yet."}</p><div className="ds-field mt-ds-lg"><label htmlFor="atelier-review-note" className="ds-field-label">Review notes · required for refinements</label><textarea id="atelier-review-note" rows={4} maxLength={2000} value={note} onChange={event => { setNotes(previous => ({ ...previous, [board.id]: event.target.value })); setError(""); }} className="ds-input type-body w-full p-ds-md" /></div><div className="mt-ds-lg flex flex-wrap gap-ds-md"><button type="button" onClick={() => decide("approved")} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Check size={16} aria-hidden="true" />Approve design direction</button><button type="button" onClick={() => decide("changes")} className="ds-button ds-button-secondary min-h-12">Request refinements</button><button type="button" onClick={() => decide("pending")} className="type-label min-h-12 underline underline-offset-4">Mark awaiting review</button></div></div>
      </article>}
    </div> : <div className="p-ds-xl"><h3 className="workspace-section-title">{boards.length ? "No boards match these filters" : "Your first design board starts in ATELIER"}</h3><p className="type-body mt-ds-md max-w-prose text-muted-foreground">{boards.length ? "Try another title or review status. Saved records have not been removed." : "Generate and save a board in the public workspace on this browser to review its mood, palette, florals and selected rental references here."}</p>{boards.length ? <button type="button" onClick={() => { setQuery(""); setStatus("all"); }} className="ds-button ds-button-secondary mt-ds-lg min-h-12">Clear filters</button> : <Link to="/inspiration#atelier-design-board" className="ds-button ds-button-secondary mt-ds-lg min-h-12">Open public ATELIER</Link>}</div>}
  </section>;
}
