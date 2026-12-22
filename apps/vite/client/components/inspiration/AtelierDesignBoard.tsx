import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Bookmark, Check, Download, Sparkles } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useRentals } from "../../lib/rental-store";
import { rentalPriceLabel } from "../../lib/rental-pricing";
import { atelierBoardText, atelierInputSignature, generateAtelierBoard, handoffAtelierBoard, saveAtelierBoard, useAtelierActivity, type AtelierBoard } from "../../lib/atelier-boards";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { useUnsavedWork } from "../../lib/use-unsaved-work";
import { AtelierBoardContents } from "./AtelierBoardContents";
import { AtelierBoardRefinements } from "./AtelierBoardRefinements";
import { WebsitePhoto } from "../../lib/website-photography";
import { confirmAction } from "../ConfirmDialog";

export function AtelierDesignBoard() {
  const edit = useGardeniaEdit();
  const rentals = useRentals();
  const activity = useAtelierActivity();
  const navigate = useNavigate();
  const [board, setBoard] = useState<AtelierBoard | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [savedId, setSavedId] = useState("");
  const input = { plan: rentals.eventPlan, date: rentals.eventDate, venue: rentals.address, mood: edit.mood, ideas: edit.ideas, palette: edit.board.photos.find(photo => photo.id === edit.board.activeId)?.palette || edit.image?.palette, rules: edit.venueRules, matches: edit.atelierMatches };
  const stale = !!board && board.signature !== atelierInputSignature(input);
  useUnsavedWork(dirty, "This design board has unsaved edits. Stay to save or download it, or leave and discard those edits?");
  const fail = (failure: unknown) => { setError(failure instanceof Error ? failure.message : "That action could not be completed. Your board is kept here."); setNotice(""); };
  const generate = async () => {
    setError(""); setNotice("");
    if (edit.atelierDraftError || (rentals.eventDate && !isEventDate(rentals.eventDate)) || (rentals.eventPlan.guests && !isGuestCount(rentals.eventPlan.guests, 10000))) {
      setError("Review and save the event details above before generating a board. Leave an undecided date or guest count blank."); return;
    }
    if (dirty && !(await confirmAction({ title: "Generate a new board?", message: "Generate a new board? Save or download your current board first if you want to keep its unsaved edits.", confirmLabel: "Generate new", cancelLabel: "Keep editing", destructive: true }))) return;
    setBoard(generateAtelierBoard(input)); setDirty(true); setSavedId("");
    setNotice("Your design draft is ready. Select the rental references you like, then save or continue to your inquiry.");
  };
  const patch = (update: Partial<AtelierBoard>) => {
    if (!board) return;
    setBoard({ ...board, ...update, updatedAt: new Date().toISOString(), review: "pending", reviewNote: "", reviewedAt: "" });
    setDirty(true); setSavedId(""); setNotice(""); setError("");
  };
  const save = () => {
    if (!board) return;
    if (!board.title.trim()) { setError("Give this board a title before saving."); document.getElementById("atelier-board-title")?.focus(); return; }
    try { const saved = saveAtelierBoard({ ...board, title: board.title.trim() }); setBoard(saved); setDirty(false); setSavedId(board.id); setNotice("Board and selected rental references saved in this browser. Nothing has been sent or reserved."); setError(""); }
    catch (failure) { fail(failure); }
  };
  const download = () => {
    if (!board) return;
    try {
      const url = URL.createObjectURL(new Blob([atelierBoardText(board)], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = "Gardenia-Atelier-Design-Board.txt"; document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Design-board text downloaded, including your selected references. It has not been sent to Gardenia."); setError("");
    } catch (failure) { fail(failure); }
  };
  const inquire = () => {
    if (!board || !board.title.trim()) { setError("Add a title before continuing."); return; }
    if (edit.atelierDraftError) { setError("Your latest event details are unsaved. Retry them above before continuing."); return; }
    const selected = board.picks.filter(pick => pick.selected);
    if (selected.some(pick => !rentals.products.some(product => product.id === pick.id && product.active))) { setError("A selected rental is no longer published. Deselect it before continuing; the rest of your board is kept."); return; }
    try {
      // Save first, then attach the exact reviewed snapshot. No quote quantities are created.
      const next = { ...board, title: board.title.trim(), references: board.references.filter(idea => idea.kind !== "product" || !board.picks.some(pick => pick.id === idea.id && !pick.selected)) };
      const saved = saveAtelierBoard(next); handoffAtelierBoard(saved); setDirty(false); setError("");
      navigate("/request-quote?service=design&from=atelier-board#quote-request");
    } catch (failure) { fail(failure); }
  };
  return <section id="atelier-design-board" aria-labelledby="atelier-board-heading" className="mt-ds-2xl border border-border bg-background">
    <header className="flex flex-wrap items-end justify-between gap-ds-lg border-b border-border bg-secondary p-ds-lg lg:p-ds-xl">
      <div className="min-w-0 max-w-2xl"><p className="type-label text-muted-foreground">02 / YOUR DESIGN BOARD</p><h2 id="atelier-board-heading" tabIndex={-1} className="type-heading mt-ds-sm">Bring it <em>together.</em></h2><p className="type-body mt-ds-md text-muted-foreground">A mood, a palette and pieces to make it yours.</p></div>
      <button type="button" onClick={() => { void generate(); }} className="ds-button ds-button-primary min-h-12 gap-ds-sm whitespace-normal"><Sparkles size={17} aria-hidden="true" /><span>{board ? "Create another direction" : "Create my board"}</span></button>
    </header>
    <div className="p-ds-lg lg:p-ds-xl">
      <p className="type-caption mb-ds-lg max-w-prose text-muted-foreground">Prototype draft from styling rules and catalog matches, not image generation. Studio review required.</p>
      {activity.boards.length > 0 && <div className="ds-field mb-ds-lg max-w-xl"><label htmlFor="atelier-saved-boards" className="ds-field-label">Reopen a saved board · this browser only</label><select id="atelier-saved-boards" value={savedId} className="ds-input type-body min-h-12 w-full" onChange={event => {
        const next = activity.boards.find(item => item.id === event.target.value); if (!next) return;
        const openSnapshot = () => { setBoard(next); setSavedId(next.id); setDirty(false); setError(""); setNotice("Saved snapshot opened. Continuing to inquiry uses this board’s event details, not any newer details above."); };
        if (!dirty) { openSnapshot(); return; }
        void confirmAction({ title: "Discard unsaved changes?", message: "Discard unsaved changes and open this saved snapshot?", confirmLabel: "Open snapshot", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) openSnapshot(); });
      }}><option value="">Choose a saved board</option>{activity.boards.map((item, index) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></div>}
      {stale && <div role="status" className="mb-ds-lg border-l-2 border-input bg-secondary p-ds-md"><p className="type-body">This board is a snapshot of earlier event details or selections.</p><p className="type-caption mt-ds-sm text-muted-foreground">Generate a new direction to use your latest inputs, or continue with the snapshot shown below.</p></div>}
      {board ? <>
        <div className="mb-ds-xl grid items-end gap-ds-lg md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="ds-field"><label htmlFor="atelier-board-title" className="ds-field-label">Name your board</label><input id="atelier-board-title" value={board.title} maxLength={100} onChange={event => patch({ title: event.target.value })} className="ds-input type-body min-h-12 w-full" /></div>
          <p className="type-caption text-muted-foreground">{dirty ? "Unsaved board edits" : "Saved snapshot · this browser"}</p>
        </div>
        <dl className="mb-ds-xl grid gap-ds-lg border-y border-border py-ds-lg sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="type-caption text-muted-foreground">Celebration</dt><dd className="type-body">{board.event.occasion}</dd></div>
          <div><dt className="type-caption text-muted-foreground">Date / guests</dt><dd className="type-body">{`${board.event.date || "Flexible"} · ${board.event.guests || "Undecided"} guests`}</dd></div>
          <div><dt className="type-caption text-muted-foreground">Setting / venue</dt><dd className="type-body break-words">{`${board.event.setting} · ${board.event.venue || "Undecided"}`}</dd></div>
          <div><dt className="type-caption text-muted-foreground">Styling focus</dt><dd className="type-body">{board.event.focus.join(" · ") || "Open to guidance"}</dd></div>
        </dl>
        <AtelierBoardRefinements board={board} onChange={patch} />
        <AtelierBoardContents board={board} />
        <section className="mt-ds-xl" aria-labelledby="atelier-board-rentals">
          <div className="flex flex-wrap items-baseline justify-between gap-ds-md"><h3 id="atelier-board-rentals" className="type-heading atelier-panel-heading">Pieces to build around.</h3><p className="type-label">{`${board.picks.filter(pick => pick.selected).length} references selected`}</p></div>
          <p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Select the pieces you’d like the studio to explore. These are references—not cart quantities or a quote total.</p>
          {board.picks.length ? <ul className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2 lg:grid-cols-3">
            {board.picks.map((pick, index) => {
              const product = rentals.products.find(item => item.id === pick.id && item.active);
              return <li key={pick.id} data-board-product={pick.id} className="min-w-0 border border-border bg-background">
                <div className="aspect-[4/3] overflow-hidden bg-secondary">{pick.image && <img src={pick.image} alt={pick.name} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</div>
                <div className="p-ds-lg"><p className="type-caption text-muted-foreground">{pick.category}</p><h4 className="type-heading atelier-card-heading mt-ds-sm">{pick.name}</h4><p className="type-body mt-ds-sm text-muted-foreground">{pick.reason}</p><p className="type-body mt-ds-md">{product ? `${rentalPriceLabel(product)} · unit reference rate` : "No longer published"}</p><p className="type-caption mt-ds-xs text-muted-foreground">Availability, final pricing and suitability need confirmation.</p>
                  <button type="button" aria-pressed={pick.selected} disabled={!product && !pick.selected} onClick={() => patch({ picks: board.picks.map(item => item.id === pick.id ? { ...item, selected: !item.selected } : item) })} className="ds-button ds-button-secondary mt-ds-lg min-h-12 w-full gap-ds-sm whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50">{pick.selected ? <Check size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}<span>{pick.selected ? "Selected for this board" : "Select rental reference"}</span></button>
                  {product && <Link to={`/rentals/${encodeURIComponent(pick.id)}`} className="type-label mt-ds-sm inline-flex min-h-11 items-center underline underline-offset-4">View rental details</Link>}
                </div>
              </li>;
            })}
          </ul> : <p className="type-body mt-ds-lg border border-dashed border-input p-ds-lg">No published pieces match these preferences yet. Your design board can still become an inquiry; ask the studio for suitable alternatives.</p>}
        </section>
        <div className="atelier-board-actions mt-ds-xl flex flex-wrap items-center gap-ds-md border-t border-border pt-ds-lg">
          <button type="button" onClick={inquire} className="ds-button ds-button-primary min-h-12 gap-ds-sm whitespace-normal">Review & inquire<ArrowRight size={16} aria-hidden="true" /></button>
          <button type="button" onClick={save} className="ds-button ds-button-secondary min-h-12 gap-ds-sm whitespace-normal"><Bookmark size={16} aria-hidden="true" />Save board & selections</button>
          <button type="button" onClick={download} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><Download size={16} aria-hidden="true" />Download board text</button>
        </div>
        <p className="type-caption mt-ds-md max-w-prose text-muted-foreground">Next, review the brief, add contact details and choose how to send it. Saved boards remain on this device, not in a private account. An inquiry is not a booking.</p>
      </> : <div className="grid items-center gap-ds-xl md:grid-cols-2">
        <figure><div className="aspect-[16/9] overflow-hidden bg-secondary"><WebsitePhoto slot="services.ceremony" loading="lazy" className="h-full w-full object-cover" /></div><figcaption className="type-caption mt-ds-sm text-muted-foreground">A reference for your direction, not a generated preview.</figcaption></figure>
        <div><h3 className="type-heading atelier-panel-heading">Your ideas, <em>in one place.</em></h3><p className="type-body mt-ds-md max-w-prose text-muted-foreground">Create a draft from your choices above. Refine it, save it in this browser, or take it to an inquiry.</p><p className="type-caption mt-ds-md text-muted-foreground">No booking, payment or inventory hold.</p></div>
      </div>}
      {(error || activity.error) && <p role="alert" className="type-body mt-ds-lg border-l-2 border-destructive p-ds-md text-destructive">{error || activity.error}</p>}
      <p role="status" className="type-body mt-ds-md text-accent-foreground">{notice}</p>
    </div>
  </section>;
}
