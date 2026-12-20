import { useRef, useState } from "react";
import { Download, ExternalLink, LoaderCircle } from "lucide-react";
import { useGalleryAutomation } from "../../lib/gallery-automation-context";
import { GARDENIA_GALLERY_URL, SOURCE_GALLERY_COUNT, extractGardeniaPhotos, fetchGardeniaPhotos, sourcePhotoEntries, verifiedGalleryPhotos, verifyGardeniaPhotos, type SourcePhoto } from "../../lib/gardenia-gallery-import";

export function GardeniaSourceImport({ disabled }: { disabled: boolean }) {
  const { ingest } = useGalleryAutomation();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [discovered, setDiscovered] = useState(0);
  const [progress, setProgress] = useState("");
  const [failedPhotos, setFailedPhotos] = useState<SourcePhoto[]>([]);
  const [unsavedPhotos, setUnsavedPhotos] = useState<SourcePhoto[]>([]);
  const importPhotos = async (get: () => Promise<SourcePhoto[]>) => {
    if (lock.current || disabled) return;
    lock.current = true; setBusy(true); setError(""); setNotice(""); setProgress("Reading source gallery…");
    try {
      const photos = await get();
      if (!photos.length) throw new Error("No rendered gallery images were found. In the original gallery, click Load More before saving the HTML, or supply a JSON array of exact image URLs.");
      setDiscovered(photos.length);
      const checked = await verifyGardeniaPhotos(photos, (completed, total) => setProgress(`Checking source images ${completed} of ${total}…`));
      setFailedPhotos(checked.failed);
      if (!checked.usable.length) throw new Error("None of the source image links could be loaded. No images were added. Retry the links or import a new copy of the gallery.");
      setProgress("Saving verified image links…");
      setUnsavedPhotos(checked.usable);
      const result = await ingest(sourcePhotoEntries(checked.usable), { source: "gardenia" });
      setUnsavedPhotos([]);
      setNotice(`${result.added} verified image links added · ${result.duplicates} already in your library. ${checked.usable.length === SOURCE_GALLERY_COUNT ? "100 unique source links processed; compare with the original gallery and review image descriptions." : `${checked.usable.length} usable links in this attempt; the original inspection found 100. This is not a verified complete import. Load all photos on the source page and import the saved HTML for the rest.`} ${result.added ? "Blog drafts are queued." : "Existing blog drafts are unchanged."} Original files remain on Gardenia’s image host.`);
      if (checked.failed.length) setError(`${checked.failed.length} image links could not be loaded and were not imported. The other photographs are retained; retry only the failed links below.`);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The source could not be imported. Your existing galleries are unchanged."); }
    finally { lock.current = false; setBusy(false); setProgress(""); if (input.current) input.current.value = ""; }
  };
  return <section aria-labelledby="original-gallery-heading" className="border-t border-border pt-ds-lg">
    <div className="flex flex-wrap items-start justify-between gap-ds-md">
      <div className="min-w-0 max-w-2xl"><h3 id="original-gallery-heading" className="type-label">Bring over your original gallery</h3><p className="type-body mt-ds-sm text-muted-foreground">100 photographs were found on Gardenia’s original gallery. Import without duplicating images already here, then check the verified coverage in the results below.</p></div>
      <button type="button" disabled={disabled || busy} onClick={() => { void importPhotos(fetchGardeniaPhotos); }} className="ds-button ds-button-secondary min-h-12 shrink-0 gap-ds-sm">{busy ? <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}{busy ? "Importing source…" : "Import source gallery"}</button>
    </div>
    {progress && <p role="status" className="type-caption mt-ds-md text-muted-foreground">{progress}</p>}
    {notice && <p role="status" className="type-body mt-ds-md border border-border bg-success p-ds-md text-success-foreground">{notice}</p>}
    {error && <p role="alert" className="type-body mt-ds-md border border-destructive p-ds-md text-destructive">{error}</p>}
    {unsavedPhotos.length > 0 && !busy && <div className="mt-ds-md flex flex-wrap items-center gap-ds-md"><p className="type-body text-muted-foreground">{`${unsavedPhotos.length} verified links are retained in this tab for another save attempt.`}</p><button type="button" disabled={disabled} onClick={() => { void importPhotos(async () => unsavedPhotos); }} className="ds-button ds-button-secondary min-h-11">Retry saving verified links</button></div>}
    {failedPhotos.length > 0 && <button type="button" disabled={disabled || busy} onClick={() => { void importPhotos(async () => failedPhotos); }} className="ds-button ds-button-secondary mt-ds-md min-h-11">Retry failed image links</button>}
    <details open={error ? true : undefined} className="mt-ds-md">
      <summary className="type-caption min-h-11 cursor-pointer py-ds-sm text-muted-foreground">Source access & complete-gallery import</summary>
      <div className="grid gap-ds-lg border border-border bg-muted/30 p-ds-lg lg:grid-cols-12">
        <div className="lg:col-span-8"><p className="type-body text-muted-foreground">The source loads more images after the page opens. A direct browser import may be blocked or return only the first 25; neither counts as importing all 100.</p><ol className="type-body mt-ds-md list-inside list-decimal space-y-ds-sm"><li>Open the original gallery and select Load More.</li><li>Wait for all photographs to load, then save as “Webpage, HTML only” to retain the original image links.</li><li>Import the saved HTML here. Reimports skip images already present.</li></ol><div className="mt-ds-md flex flex-wrap gap-ds-sm"><a href={GARDENIA_GALLERY_URL} target="_blank" rel="noopener noreferrer" className="ds-button ds-button-secondary min-h-11 gap-ds-sm">Open original gallery<ExternalLink size={14} aria-hidden="true" /></a><button type="button" disabled={disabled || busy} onClick={() => input.current?.click()} className="ds-button ds-button-secondary min-h-11">Import saved HTML / JSON</button></div><input ref={input} type="file" accept=".html,.htm,.json,text/html,application/json" className="sr-only" aria-label="Import original gallery HTML or image manifest" onChange={event => { const file = event.target.files?.[0]; if (!file) return; void importPhotos(async () => { if (file.size > 25_000_000) throw new Error("Choose a saved page smaller than 25 MB."); return extractGardeniaPhotos(await file.text()); }); }} disabled={disabled || busy} /><p className="type-caption mt-ds-md text-muted-foreground">Only image links from Gardenia’s Wix gallery are accepted. No scripts run, visitor data is not imported, and source categories or event facts are never invented.</p></div>
        <div className="lg:col-span-4"><div className="grid grid-cols-3 gap-ds-xs">{verifiedGalleryPhotos.map((photo, index) => <figure key={photo.url} className="aspect-square overflow-hidden bg-secondary"><img src={photo.url} alt={`Verified Gardenia source preview ${index + 1}`} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></figure>)}</div><p className="type-caption mt-ds-sm text-muted-foreground">Three verified previews · not the full collection.</p><button type="button" disabled={disabled || busy} onClick={() => { void importPhotos(async () => verifiedGalleryPhotos); }} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">Import only these 3 verified links</button><p className="type-caption mt-ds-sm text-muted-foreground">{discovered ? `${discovered} unique source links discovered in the last attempt.` : "Full-gallery import is pending; no background sync is connected."}</p></div>
      </div>
    </details>
  </section>;
}
