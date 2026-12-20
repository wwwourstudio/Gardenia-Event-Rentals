import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, Check, ImagePlus, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods, type EditMood } from "../../lib/gardenia-matching";
import { sampleInspirationImage } from "../../lib/inspiration-image";
import { assetPath } from "../../lib/assets";
import { useRentals } from "../../lib/rental-store";
import { isEventDate, isGuestCount } from "../../lib/public-validation";

export function AtelierDirection() {
  const { mood, chooseMood, image, sourceAlbum, adoptImage, clearSource, board, connectIdeas, atelierDraftError } = useGardeniaEdit();
  const navigate = useNavigate();
  const { eventDate, eventPlan } = useRentals();
  const fileInput = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const request = useRef(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => { request.current++; }, []);
  const choose = (next: EditMood) => { request.current++; setBusy(false); setError(""); try { chooseMood(next); } catch { setError("The direction couldn’t be saved. Your current edit is kept; restore browser storage and try again."); } };
  const acceptFile = async (file?: File) => {
    if (!file) return;
    const id = ++request.current;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPG, PNG, or WebP photograph."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("Choose an image smaller than 10 MB."); return; }
    const url = URL.createObjectURL(file);
    setBusy(true);
    try {
      const palette = await sampleInspirationImage(url);
      if (id !== request.current) { URL.revokeObjectURL(url); return; }
      adoptImage({ url, name: file.name, palette });
    } catch {
      URL.revokeObjectURL(url);
      if (id === request.current) setError("We couldn’t read that photo. Try another image; your saved ideas haven’t changed.");
    } finally { if (id === request.current) setBusy(false); }
  };
  return <section aria-labelledby="edit-mood-heading" className="pt-ds-lg pb-ds-lg">
    <div className="grid items-end gap-ds-lg md:grid-cols-12">
      <div className="md:col-span-7"><p className="type-label text-muted-foreground">01 / YOUR CELEBRATION</p><h2 id="edit-mood-heading" className="type-heading mt-ds-md" tabIndex={-1}>Start with <em>a feeling.</em></h2></div>
      <p className="type-body max-w-lg text-muted-foreground md:col-span-5">Choose a direction. We’ll use it as a starting point, not a fixed package. Your saved ideas stay when you switch.</p>
    </div>
    <p className="type-caption mt-ds-lg text-muted-foreground sm:hidden">Choose one of four directions. Change it anytime.</p>
    <div role="group" aria-label="Choose one of four styling directions" className="atelier-mood-grid mt-ds-xl grid grid-cols-2 gap-ds-md lg:grid-cols-4 lg:gap-ds-lg">
      <button type="button" aria-pressed={mood === "romantic"} onClick={() => choose("romantic")} className="group min-w-0 border border-border bg-background text-left hover:border-input aria-pressed:border-primary aria-pressed:bg-secondary">
        <span className="relative block aspect-[16/9] overflow-hidden bg-secondary"><img src={assetPath("mercury-stock/adobe-stock-481399932-4b551fcb590b.jpg")} alt="Soft flowers and considered stationery at a wedding table" loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></span>
        <span className="block p-ds-md"><span className="type-caption block text-muted-foreground">SOFT · LAYERED · TIMELESS</span><span className="type-heading atelier-mood-title mt-ds-sm block">Timeless romance</span><span className="type-label mt-ds-md flex items-center justify-between gap-ds-sm"><span>{mood === "romantic" ? "Selected direction" : "Choose direction"}</span><Check size={16} aria-hidden="true" className="opacity-0 group-aria-pressed:opacity-100" /></span></span>
      </button>
      <button type="button" aria-pressed={mood === "garden"} onClick={() => choose("garden")} className="group min-w-0 border border-border bg-background text-left hover:border-input aria-pressed:border-primary aria-pressed:bg-secondary">
        <span className="relative block aspect-[16/9] overflow-hidden bg-secondary"><img src={assetPath("mercury-stock/adobe-stock-488429246-d179c47795eb.jpg")} alt="Abundant greenery and floral arrangements decorating a celebration table" loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></span>
        <span className="block p-ds-md"><span className="type-caption block text-muted-foreground">ORGANIC · AIRY · ABUNDANT</span><span className="type-heading atelier-mood-title mt-ds-sm block">Garden poetry</span><span className="type-label mt-ds-md flex items-center justify-between gap-ds-sm"><span>{mood === "garden" ? "Selected direction" : "Choose direction"}</span><Check size={16} aria-hidden="true" className="opacity-0 group-aria-pressed:opacity-100" /></span></span>
      </button>
      <button type="button" aria-pressed={mood === "sculptural"} onClick={() => choose("sculptural")} className="group min-w-0 border border-border bg-background text-left hover:border-input aria-pressed:border-primary aria-pressed:bg-secondary">
        <span className="relative block aspect-[16/9] overflow-hidden bg-secondary"><img src={assetPath("mercury-stock/adobe-stock-219929028-319f742f4287.jpg")} alt="Ordered white ceremony seating framing a wedding arch" loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></span>
        <span className="block p-ds-md"><span className="type-caption block text-muted-foreground">CLEAN · CONSIDERED · EXPRESSIVE</span><span className="type-heading atelier-mood-title mt-ds-sm block">Sculpted simplicity</span><span className="type-label mt-ds-md flex items-center justify-between gap-ds-sm"><span>{mood === "sculptural" ? "Selected direction" : "Choose direction"}</span><Check size={16} aria-hidden="true" className="opacity-0 group-aria-pressed:opacity-100" /></span></span>
      </button>
      <button type="button" aria-pressed={mood === "candlelit"} onClick={() => choose("candlelit")} className="group min-w-0 border border-border bg-background text-left hover:border-input aria-pressed:border-primary aria-pressed:bg-secondary">
        <span className="relative block aspect-[16/9] overflow-hidden bg-secondary"><img src={assetPath("mercury-stock/adobe-stock-277557043-f54893401772.jpg")} alt="An intimate outdoor evening setting illuminated by lights and candles" loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></span>
        <span className="block p-ds-md"><span className="type-caption block text-muted-foreground">WARM · INTIMATE · INVITING</span><span className="type-heading atelier-mood-title mt-ds-sm block">After the last light</span><span className="type-label mt-ds-md flex items-center justify-between gap-ds-sm"><span>{mood === "candlelit" ? "Selected direction" : "Choose direction"}</span><Check size={16} aria-hidden="true" className="opacity-0 group-aria-pressed:opacity-100" /></span></span>
      </button>
    </div>
    <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-md">
      <p className="type-caption text-muted-foreground">Editorial mood references, not a catalogue of available rental pieces.</p>
      <a href="#edit-results-heading" className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Explore your direction<ArrowDown size={15} aria-hidden="true" /></a>
    </div>
    <div className="mt-ds-lg grid items-center gap-ds-lg border-y border-border py-ds-lg md:grid-cols-2 md:gap-ds-2xl">
      <div className="flex items-start gap-ds-md"><ImagePlus size={24} strokeWidth={1} className="mt-ds-xs shrink-0" aria-hidden="true" /><div><h3 className="type-heading atelier-card-heading">Or start with a photo.</h3><p id="atelier-upload-help" className="type-body mt-ds-sm max-w-xl text-muted-foreground">Sample its colours to refine suggestions. This does not identify or recreate the items in your photo.</p><p className="type-caption mt-ds-sm text-muted-foreground">JPG, PNG or WebP · Up to 10 MB · Stays in this tab unless included in an inquiry</p></div></div>
      <div className="min-w-0">
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose an inspiration photo" aria-describedby="atelier-upload-help atelier-upload-status" tabIndex={-1} className="sr-only" onChange={event => { void acceptFile(event.target.files?.[0]); event.target.value = ""; }} />
        {(image || sourceAlbum) && <div className="mb-ds-md flex items-start gap-ds-md bg-secondary p-ds-md">
          {image && <img src={image.url} alt="Your private inspiration reference" className="size-16 shrink-0 object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
          <div className="min-w-0 flex-1"><p className="type-label break-words">{image?.name || sourceAlbum?.title}</p><p className="type-caption mt-ds-xs text-muted-foreground">{image ? image.palette.description : "This gallery’s descriptions help guide your edit."}</p>{image && <div className="mt-ds-sm flex gap-ds-xs" aria-label="Sampled image palette">{image.palette.colors.map((color, index) => <span key={`${color}-${index}`} role="img" aria-label={`Sampled colour ${index + 1}: ${color}`} className="h-5 w-8 border border-input" style={{ backgroundColor: color }} />)}</div>}</div>
          <button type="button" disabled={busy} onClick={() => { clearSource(); trigger.current?.focus(); }} aria-label="Remove inspiration source" className="flex size-11 shrink-0 items-center justify-center"><X size={16} aria-hidden="true" /></button>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-ds-md"><p role="status" className="type-label">{`Your direction: ${editMoods[mood].title}`}</p><button ref={trigger} type="button" onClick={() => fileInput.current?.click()} disabled={busy} aria-busy={busy} className="ds-button ds-button-secondary gap-ds-sm"><ImagePlus size={16} aria-hidden="true" /><span>{busy ? "Reading your palette…" : image ? "Change your photo" : "Add your own photo"}</span></button></div>
        <p id="atelier-upload-status" role={error ? "alert" : "status"} className="type-caption mt-ds-sm text-destructive">{error}</p>
        {image && <button type="button" disabled={busy || board.busy} onClick={async () => {
          if (atelierDraftError) { setError("Retry your unsaved event details below before continuing to an inquiry."); return; }
          const invalid = eventDate && !isEventDate(eventDate) ? "edit-event-date" : eventPlan.guests && !isGuestCount(eventPlan.guests, 10000) ? "atelier-guests" : "";
          if (invalid) { setError("Review the highlighted event detail below, or leave it blank before continuing."); const field = document.getElementById(invalid); field?.scrollIntoView({ block: "center" }); field?.focus({ preventScroll: true }); return; }
          try { connectIdeas(); if (await board.importPhoto(image.url, image.name)) navigate("/request-quote?service=design&from=atelier#quote-request"); }
          catch { setError("Your edit couldn’t be carried forward. It is still here; restore browser storage and try again."); }
        }} className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 disabled:opacity-50"><span>{board.busy ? "Preparing your inquiry board…" : "Use this photo in a design inquiry"}</span><ArrowDown size={15} className="-rotate-90" aria-hidden="true" /></button>}
        {board.error && <p role="alert" className="type-body mt-ds-sm text-destructive">{board.error}</p>}
      </div>
    </div>
  </section>;
}
