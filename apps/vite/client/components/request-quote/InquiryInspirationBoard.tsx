import { useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Download, ImagePlus, Link2, Loader2, Share2, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { boardPhotoLimit, type BoardPhoto } from "../../lib/inquiry-board";
import { editMoods, type EditMood } from "../../lib/gardenia-matching";
import { isInspirationUrl } from "../../lib/public-validation";
import type { QuoteRequestController } from "./useQuoteRequest";

export function BoardFileActions({ photos, title, reference, link = "" }: { photos: BoardPhoto[]; title: string; reference: string; link?: string }) {
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  if (!photos.length) return null;
  async function exportBoard(share = false) {
    if (lock.current) return;
    lock.current = true; setWorking(true); setError(""); setFeedback("");
    try {
      const { createInquiryBoardPdf, downloadBoardBlob } = await import("../../lib/export-inquiry-board");
      const blob = await createInquiryBoardPdf(title, photos, reference, isInspirationUrl(link) ? link.trim() : "");
      const filename = `Gardenia-Inspiration-${reference}.pdf`;
      const file = new File([blob], filename, { type: "application/pdf" });
      if (share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: title || "My Gardenia inspiration board" });
          setFeedback("Board handed to your device’s share sheet. Delivery is not confirmed here.");
        } catch (failure) {
          if (failure instanceof DOMException && failure.name === "AbortError") return;
          downloadBoardBlob(blob, filename);
          setFeedback("The share sheet couldn’t open. Your board download is prepared so you can attach it manually.");
        }
      } else {
        downloadBoardBlob(blob, filename);
        setFeedback(share ? "File sharing isn’t available here. Your board download is ready to attach to an email." : "Board download prepared. Attach the PDF when you email Gardenia; it has not been sent.");
      }
    } catch (failure) {
      if (!(failure instanceof DOMException && failure.name === "AbortError")) setError("The board couldn’t be exported. Your photos are still here. Try again or attach your originals manually.");
    } finally { lock.current = false; setWorking(false); }
  }
  return <div className="space-y-ds-sm">
    <div className="flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
      <button type="button" disabled={working} onClick={() => void exportBoard()} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 disabled:opacity-50">{working ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}<span>{working ? "Preparing board…" : "Download inspiration board"}</span></button>
      <button type="button" disabled={working} onClick={() => void exportBoard(true)} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 disabled:opacity-50"><Share2 size={16} aria-hidden="true" />Share board file</button>
    </div>
    {feedback && <p role="status" className="type-caption text-muted-foreground">{feedback}</p>}
    {error && <p role="alert" className="type-body text-destructive">{error}</p>}
  </div>;
}

export function InquiryInspirationBoard({ controller }: { controller: QuoteRequestController }) {
  const { board, image, ideas, connectIdeas, clearSource, chooseMood, galleries, mood, keep } = useGardeniaEdit();
  const model = useBrowserJepa();
  const { draft, update, issues, rentals, reference } = controller;
  const input = useRef<HTMLInputElement>(null);
  const uploadButton = useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = useState(false);
  const [ideaNotice, setIdeaNotice] = useState("");
  const full = board.photos.length >= boardPhotoLimit;
  const paletteMoods: Record<BoardPhoto["palette"]["direction"], EditMood> = { warm: "candlelit", airy: "romantic", botanical: "garden", vivid: "garden", moody: "candlelit" };
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); setDragging(false);
    if (!board.busy && !full) void board.addFiles(Array.from(event.dataTransfer.files));
  }
  function usePalette(photo: BoardPhoto) {
    clearSource(); board.select(photo.id); chooseMood(paletteMoods[photo.palette.direction]);
  }
  const included = rentals.eventPlan.inspiration || [];
  const missingIdeas = ideas.filter(idea => !included.some(item => item.id === idea.id && item.kind === idea.kind));
  return <section aria-labelledby="rq-board-heading" className="inquiry-board space-y-ds-lg border-t border-border pt-ds-xl">
    <div className="inquiry-board-heading-grid grid gap-ds-md md:grid-cols-12">
      <div className="md:col-span-8"><p className="type-caption text-muted-foreground">YOUR VISUAL BRIEF · OPTIONAL</p><h4 id="rq-board-heading" className="type-heading mt-ds-sm">Show us what you love.</h4></div>
      <p className="type-body text-muted-foreground md:col-span-4">A whole board or one small detail. You don’t need a finished vision.</p>
    </div>
    <div className="ds-field bg-secondary/60 p-ds-lg">
      <label htmlFor="rq-inspiration" className="ds-field-label flex items-center gap-ds-sm"><Link2 size={17} aria-hidden="true" />Already have a board? Share its link.</label>
      <input id="rq-inspiration" type="url" inputMode="url" maxLength={2000} value={draft.inspiration} onChange={event => update("inspiration", event.target.value)} placeholder="https:// — Pinterest, Canva, Drive or another board" aria-invalid={Boolean(issues.inspiration)} aria-describedby={`rq-board-link-hint${issues.inspiration ? " rq-inspiration-error" : ""}`} className="ds-input type-body min-h-12 w-full min-w-0 bg-background px-ds-md" />
      <p id="rq-board-link-hint" className="type-caption text-muted-foreground">Use a view-only link Gardenia can open without signing in. Links are included in your inquiry, not opened or analysed by JEPA.</p>
      {issues.inspiration && <p id="rq-inspiration-error" className="type-caption text-destructive">{issues.inspiration}</p>}
    </div>
    <div onDragOver={event => { event.preventDefault(); if (!full && !board.busy) setDragging(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }} onDrop={onDrop} data-dragging={dragging} aria-busy={board.busy} className="inquiry-board-drop grid items-center gap-ds-lg border border-dashed border-input bg-background p-ds-lg data-[dragging=true]:bg-accent">
      <div className="flex items-start gap-ds-md"><ImagePlus size={28} strokeWidth={1} className="mt-ds-xs shrink-0" aria-hidden="true" /><div><h5 className="type-label">Or build a little inspiration board here.</h5><p id="rq-board-upload-help" className="type-body mt-ds-sm text-muted-foreground">Drop photos or screenshots. Tell us whether it’s the flowers, the light, the colours—or simply the feeling.</p><p className="type-caption mt-ds-sm text-muted-foreground">Up to 6 unique JPG, PNG or WebP images · 10 MB each · Copies resized for sharing</p></div></div>
      <div className="flex flex-col items-start gap-ds-sm">
        <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Add inspiration photos" aria-describedby="rq-board-upload-help rq-board-status" tabIndex={-1} className="sr-only" disabled={full || board.busy} onChange={event => { void board.addFiles(Array.from(event.target.files || [])); event.target.value = ""; }} />
        <button ref={uploadButton} type="button" disabled={full || board.busy} onClick={() => input.current?.click()} className="ds-button ds-button-secondary min-h-12 gap-ds-sm disabled:opacity-50">{board.busy ? <Loader2 size={17} className="motion-safe:animate-spin" aria-hidden="true" /> : <ImagePlus size={17} aria-hidden="true" />}<span>{board.busy ? "Preparing your photos…" : full ? "Your board is full" : board.photos.length ? "Add more photos" : "Choose inspiration photos"}</span></button>
        <p className="type-caption text-muted-foreground">{`${board.photos.length} / ${boardPhotoLimit} photos`}</p>
      </div>
    </div>
    {image && !full && <button type="button" disabled={board.busy} onClick={() => void board.importPhoto(image.url, image.name)} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><ImagePlus size={16} aria-hidden="true" />Include the photo I chose in Atelier</button>}
    <p id="rq-board-status" role="status" className="type-caption text-muted-foreground">{board.busy ? "Preparing private image copies and sampling their colours…" : board.notice}</p>
    {board.error && <p role="alert" className="type-body text-destructive">{board.error}</p>}
    {board.photos.length > 0 && <>
      <div className="ds-field"><label htmlFor="rq-board-title" className="ds-field-label">Give your board a name</label><input id="rq-board-title" maxLength={100} value={board.title} onChange={event => board.setTitle(event.target.value)} className="ds-input type-body min-h-12 w-full px-ds-md" /></div>
      <ol aria-label="Your inspiration photos" className="inquiry-board-photos grid gap-ds-lg sm:grid-cols-2">
        {board.photos.map((photo, index) => <li key={photo.id} data-photo-id={photo.id} className="min-w-0 border border-border bg-background">
          <div className="relative aspect-[4/3] bg-secondary"><img src={photo.dataUrl} alt={photo.note ? `Inspiration reference: ${photo.note}` : `Your inspiration reference ${index + 1}`} className="h-full w-full object-contain" onError={event => { event.currentTarget.hidden = true; }} /><span className="type-caption pointer-events-none absolute left-ds-sm top-ds-sm bg-background px-ds-sm py-ds-xs">{`REFERENCE ${String(index + 1).padStart(2, "0")}`}</span><button type="button" disabled={board.busy} aria-label={`Remove inspiration reference ${index + 1}`} onClick={() => { board.remove(photo.id); requestAnimationFrame(() => uploadButton.current?.focus()); }} className="absolute right-ds-sm top-ds-sm flex size-11 items-center justify-center border border-input bg-background"><X size={17} aria-hidden="true" /></button></div>
          <div className="space-y-ds-md p-ds-md">
            <div className="ds-field"><label htmlFor={`rq-board-note-${photo.id}`} className="ds-field-label">What do you love about this?</label><textarea id={`rq-board-note-${photo.id}`} value={photo.note} maxLength={400} rows={3} onChange={event => board.updateNote(photo.id, event.target.value)} placeholder="The loose flowers, not the table colour…" className="ds-input type-body w-full resize-y p-ds-sm" /><p className="type-caption text-right text-muted-foreground">{`${photo.note.length} / 400`}</p></div>
            <div><p className="type-caption mb-ds-sm text-muted-foreground">SAMPLED COLOURS</p><ul aria-label={`Colours sampled from reference ${index + 1}`} className="flex flex-wrap gap-ds-xs">{photo.palette.colors.map((color, colorIndex) => <li key={`${color}-${colorIndex}`} className="h-6 w-8 border border-input" style={{ backgroundColor: color }}><span className="sr-only">{color}</span></li>)}</ul></div>
            <button type="button" aria-pressed={board.activeId === photo.id} onClick={() => board.activeId === photo.id ? board.select(null) : usePalette(photo)} className="type-label inline-flex min-h-11 w-full items-center justify-between gap-ds-sm border-t border-border py-ds-sm text-left underline underline-offset-4 aria-pressed:text-accent-foreground"><span>{board.activeId === photo.id ? "Palette in use · Stop using" : "Use this palette for suggestions"}</span>{board.activeId === photo.id && <Check size={16} className="shrink-0" aria-hidden="true" />}</button>
          </div>
        </li>)}
      </ol>
      <div className="border-l-2 border-input bg-secondary/40 p-ds-lg">
        <p className="type-label">JEPA · Prototype guidance</p>
        <p className="type-body mt-ds-sm text-muted-foreground">Colours are sampled on your device. Choose a palette to explore a direction; JEPA compares your written notes with published descriptions only when its local metadata model is active. It does not recognise photographs, open board links or train on your uploads.</p>
        {board.activeId && <div className="mt-ds-lg">
          <p role="status" className="type-label">{`${editMoods[mood].title} · ${model.active ? "Local metadata model + styling rules" : "Styling rules only · learned model inactive"}`}</p>
          <p className="type-body mt-ds-sm text-muted-foreground">A starting point to discuss, not a match guarantee. Your notes remain the source of truth.</p>
          {galleries.length > 0 ? <ul className="mt-ds-md divide-y divide-border">{galleries.slice(0, 2).map((match, index) => <li key={match.album.id} className="flex flex-wrap items-center justify-between gap-x-ds-md py-ds-sm"><Link to={`/gallery/${encodeURIComponent(match.album.id)}`} target="_blank" rel="noopener noreferrer" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">{match.album.title}<ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only">Opens in a new tab</span></Link><button type="button" disabled={included.some(idea => idea.kind === "gallery" && idea.id === match.album.id)} onClick={() => {
            const idea = { id: match.album.id, kind: "gallery" as const, title: match.album.title, text: match.album.description };
            if (!keep(idea)) { setIdeaNotice("Your saved ideas are full. Review them in Atelier before adding another."); return; }
            rentals.setEventPlan(previous => ({ ...previous, inspiration: [...(previous.inspiration || []).filter(item => item.kind !== "gallery" || item.id !== idea.id), idea] }));
            setIdeaNotice("Gallery reference included in your inquiry. No rental items added.");
          }} className="type-label min-h-11 underline underline-offset-4 disabled:no-underline disabled:text-muted-foreground">{included.some(idea => idea.kind === "gallery" && idea.id === match.album.id) ? "Included in inquiry" : "Include reference"}</button></li>)}</ul> : <p className="type-body mt-ds-sm text-muted-foreground">No published gallery references are available. Your photos and notes are enough to start the conversation.</p>}
        </div>}
      </div>
      <BoardFileActions photos={board.photos} title={board.title} reference={reference} link={draft.inspiration} />
      <p role="status" className="type-caption text-muted-foreground">{board.stored ? "Photo copies and notes saved privately in this tab. Avoid shared devices." : "Tab storage is unavailable. Keep this page open and download your board before leaving."}</p>
    </>}
    {missingIdeas.length > 0 && <div className="border-t border-border pt-ds-md"><p className="type-body text-muted-foreground">Already collected ideas in Atelier or the Journal?</p><button type="button" onClick={() => { connectIdeas([...included, ...missingIdeas]); setIdeaNotice("Your saved references are now included in this inquiry."); }} className="type-label min-h-11 underline underline-offset-4">{`Include ${missingIdeas.length} saved ${missingIdeas.length === 1 ? "idea" : "ideas"}`}</button></div>}
    {ideaNotice && <p role="status" className="type-caption text-muted-foreground">{ideaNotice}</p>}
    <p className="type-body border-t border-border pt-ds-md text-muted-foreground">Your photos stay on this device—not a hosted board. Links and notes travel with your inquiry; photo files do not. Download the board and attach it to your email, or use the downloadable email draft with its board attachment.</p>
  </section>;
}

export function InquiryBoardReview({ controller }: { controller: QuoteRequestController }) {
  const { board, reference, draft, canSend } = controller;
  if (!board.photos.length) return null;
  return <section aria-labelledby="rq-board-review-heading" className="space-y-ds-md border-t border-border pt-ds-lg">
    <h5 id="rq-board-review-heading" className="type-label">{`${board.title || "My celebration inspiration"} · ${board.photos.length} photos`}</h5>
    <ol className="space-y-ds-sm">{board.photos.map((photo, index) => <li key={photo.id} className="flex min-w-0 items-start gap-ds-md"><img src={photo.dataUrl} alt={`Inspiration reference ${index + 1}`} className="size-16 shrink-0 bg-secondary object-contain" onError={event => { event.currentTarget.hidden = true; }} /><p className="type-body min-w-0 break-words">{photo.note || `Reference ${index + 1} · Open to interpretation`}</p></li>)}</ol>
    <p className="type-body text-warning-foreground">{canSend ? "Online sending includes your links and notes only, not photo files. Email the downloaded board separately with your inquiry reference." : "Photos are not attached by the Open email button. Download your board and attach it, or download the email draft with the PDF already attached."}</p>
    <BoardFileActions photos={board.photos} title={board.title} reference={reference} link={draft.inspiration} />
  </section>;
}
