import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Check, ImagePlus, Upload, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { sampleInspirationImage } from "../../lib/inspiration-image";
import { galleryCover, useGallery } from "../../lib/gallery-store";

export function InspirationMoodboard() {
  const { mood, chooseMood } = useGardeniaEdit();
  return <section aria-labelledby="edit-mood-heading" className="editorial-shell pb-ds-2xl">
    <div className="mb-ds-lg flex flex-wrap items-baseline justify-between gap-ds-md">
      <div><span className="type-caption mb-ds-md block text-muted-foreground">01 / YOUR AESTHETIC</span><h2 id="edit-mood-heading" className="type-heading">Find your atmosphere.</h2></div>
      <p role="status" aria-live="polite" className="type-body text-muted-foreground">{`Your direction: ${editMoods[mood].title}`}</p>
    </div>
    <div className="grid gap-ds-xl lg:grid-cols-12">
      <div role="group" aria-label="Choose your event mood" className="grid grid-cols-2 items-start gap-ds-md lg:col-span-8 xl:grid-cols-4">
        <button type="button" aria-pressed={mood === "romantic"} onClick={() => chooseMood("romantic")} className="group min-w-0 border border-transparent p-ds-xs text-left text-foreground transition-colors hover:border-border aria-pressed:border-primary">
          <div className="relative aspect-[5/4] overflow-hidden bg-secondary xl:aspect-[4/5]">
            <img src={editMoods.romantic.image} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
            <span className="type-caption pointer-events-none absolute left-ds-sm top-ds-sm flex size-8 items-center justify-center bg-background text-foreground">01</span>
            <span className="pointer-events-none absolute bottom-ds-sm right-ds-sm flex size-8 items-center justify-center bg-primary text-primary-foreground opacity-0 group-aria-pressed:opacity-100"><Check size={17} aria-hidden="true" /></span>
          </div>
          <span className="type-label mt-ds-md block">Timeless romance</span>
          <span className="type-caption mb-ds-sm mt-ds-xs block text-muted-foreground">Soft layers. A little grandeur.</span>
        </button>
        <button type="button" aria-pressed={mood === "garden"} onClick={() => chooseMood("garden")} className="group min-w-0 border border-transparent p-ds-xs text-left text-foreground transition-colors hover:border-border aria-pressed:border-primary">
          <div className="relative aspect-[5/4] overflow-hidden bg-secondary xl:aspect-[4/5]">
            <img src={editMoods.garden.image} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
            <span className="type-caption pointer-events-none absolute left-ds-sm top-ds-sm flex size-8 items-center justify-center bg-background text-foreground">02</span>
            <span className="pointer-events-none absolute bottom-ds-sm right-ds-sm flex size-8 items-center justify-center bg-primary text-primary-foreground opacity-0 group-aria-pressed:opacity-100"><Check size={17} aria-hidden="true" /></span>
          </div>
          <span className="type-label mt-ds-md block">Garden poetry</span>
          <span className="type-caption mb-ds-sm mt-ds-xs block text-muted-foreground">Natural texture. Flowers in motion.</span>
        </button>
        <button type="button" aria-pressed={mood === "sculptural"} onClick={() => chooseMood("sculptural")} className="group min-w-0 border border-transparent p-ds-xs text-left text-foreground transition-colors hover:border-border aria-pressed:border-primary">
          <div className="relative aspect-[5/4] overflow-hidden bg-secondary xl:aspect-[4/5]">
            <img src={editMoods.sculptural.image} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
            <span className="type-caption pointer-events-none absolute left-ds-sm top-ds-sm flex size-8 items-center justify-center bg-background text-foreground">03</span>
            <span className="pointer-events-none absolute bottom-ds-sm right-ds-sm flex size-8 items-center justify-center bg-primary text-primary-foreground opacity-0 group-aria-pressed:opacity-100"><Check size={17} aria-hidden="true" /></span>
          </div>
          <span className="type-label mt-ds-md block">Sculpted simplicity</span>
          <span className="type-caption mb-ds-sm mt-ds-xs block text-muted-foreground">Clean lines. Beautiful restraint.</span>
        </button>
        <button type="button" aria-pressed={mood === "candlelit"} onClick={() => chooseMood("candlelit")} className="group min-w-0 border border-transparent p-ds-xs text-left text-foreground transition-colors hover:border-border aria-pressed:border-primary">
          <div className="relative aspect-[5/4] overflow-hidden bg-secondary xl:aspect-[4/5]">
            <img src={editMoods.candlelit.image} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
            <span className="type-caption pointer-events-none absolute left-ds-sm top-ds-sm flex size-8 items-center justify-center bg-background text-foreground">04</span>
            <span className="pointer-events-none absolute bottom-ds-sm right-ds-sm flex size-8 items-center justify-center bg-primary text-primary-foreground opacity-0 group-aria-pressed:opacity-100"><Check size={17} aria-hidden="true" /></span>
          </div>
          <span className="type-label mt-ds-md block">After the last light</span>
          <span className="type-caption mb-ds-sm mt-ds-xs block text-muted-foreground">Warm reflections. Intimate evenings.</span>
        </button>
      </div>
      <InspirationUpload />
    </div>
  </section>;
}

function InspirationUpload() {
  const { image, sourceAlbum, adoptImage, clearSource } = useGardeniaEdit();
  const { entries } = useGallery();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);
  const acceptFile = async (file?: File) => {
    if (!file) return;
    const id = ++request.current;
    setError(""); setBusy(false);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPG, PNG, or WebP photograph."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("Choose an image smaller than 10 MB."); return; }
    const url = URL.createObjectURL(file);
    setBusy(true);
    try {
      const palette = await sampleInspirationImage(url);
      if (id !== request.current) { URL.revokeObjectURL(url); return; }
      adoptImage({ url, name: file.name, palette });
    } catch (failure) {
      URL.revokeObjectURL(url);
      if (id === request.current) setError(failure instanceof Error && failure.message.includes("transparent") ? failure.message : "We couldn’t read this image. Try another JPG, PNG, or WebP photograph.");
    } finally { if (id === request.current) setBusy(false); }
  };
  const change = (event: ChangeEvent<HTMLInputElement>) => { void acceptFile(event.target.files?.[0]); event.target.value = ""; };
  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); setDragging(false);
    if (event.dataTransfer.files.length !== 1) { setError("Add one inspiration photograph at a time."); return; }
    void acceptFile(event.dataTransfer.files[0]);
  };
  const cover = sourceAlbum ? galleryCover(sourceAlbum, entries, true) : undefined;
  return <div className="public-inverse flex min-w-0 flex-col bg-primary p-ds-lg text-primary-foreground lg:col-span-4 lg:p-ds-xl">
    <div className="flex items-start justify-between gap-ds-md">
      <h3 className="type-label">Bring your own inspiration.</h3><ImagePlus size={21} strokeWidth={1.2} aria-hidden="true" />
    </div>
    {(image || cover) ? <div className="mt-ds-lg">
      <div className="relative aspect-[2/1] overflow-hidden bg-secondary">
        <img key={image?.url || cover?.image} src={image?.url || cover?.image} alt={image ? "Your uploaded inspiration" : cover?.alt} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
        <button type="button" disabled={busy} onClick={() => { clearSource(); setError(""); trigger.current?.focus(); }} aria-label="Remove inspiration source" className="absolute right-ds-sm top-ds-sm flex size-11 items-center justify-center bg-background text-foreground disabled:opacity-50"><X size={18} aria-hidden="true" /></button>
      </div>
      <p className="type-caption mt-ds-sm truncate text-primary-foreground/80">{image?.name || sourceAlbum?.title}</p>
      {image && <><div className="mt-ds-md flex gap-ds-xs" aria-label="Colors sampled from your image">{image.palette.colors.map((color, index) => <span key={`${color}-${index}`} className="h-6 flex-1 border border-primary-foreground/30" style={{ backgroundColor: color }} aria-label={`Sampled color ${index + 1}: ${color}`} role="img" />)}</div><p className="type-body mt-ds-md text-primary-foreground/90">{image.palette.description}</p></>}
      {sourceAlbum && <p className="type-body mt-ds-md text-primary-foreground/90">The mood of this collection now guides your edit.</p>}
    </div> : <div data-dragging={dragging} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop} className="mt-ds-lg flex flex-1 flex-col items-center justify-center border border-dashed border-primary-foreground/50 p-ds-lg text-center data-[dragging=true]:border-primary-foreground data-[dragging=true]:bg-primary-foreground/10">
      <Upload size={26} strokeWidth={1} aria-hidden="true" />
      <p className="type-body mt-ds-md max-w-xs text-primary-foreground/90">A room. A table. A detail you love.</p>
      <p className="type-caption mt-ds-sm text-primary-foreground/75">Drop a photo to explore its palette.</p>
    </div>}
    <input ref={input} id="edit-inspiration-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={change} aria-label="Upload an inspiration image" aria-describedby="edit-upload-help edit-upload-feedback" className="sr-only" tabIndex={-1} />
    <button ref={trigger} type="button" onClick={() => input.current?.click()} disabled={busy} aria-controls="edit-inspiration-file" aria-describedby="edit-upload-help edit-upload-feedback" className="ds-button ds-button-secondary mt-ds-lg min-h-12 w-full gap-ds-sm border-primary-foreground/70 text-primary-foreground hover:bg-primary-foreground hover:text-primary disabled:cursor-wait disabled:opacity-60"><Upload size={16} aria-hidden="true" />{busy ? "Reading your palette…" : image || cover ? "Choose another image" : "Choose an image"}</button>
    <p id="edit-upload-help" className="type-caption mt-ds-md text-primary-foreground/75">JPG, PNG, WebP · Up to 10 MB. Private to this tab; never attached to your quote.</p>
    <p id="edit-upload-feedback" role={error ? "alert" : "status"} className="type-caption mt-ds-sm text-primary-foreground">{error || (busy ? "Sampling colors from your image…" : image ? "Palette ready. Your suggestions have been refreshed." : "")}</p>
  </div>;
}
