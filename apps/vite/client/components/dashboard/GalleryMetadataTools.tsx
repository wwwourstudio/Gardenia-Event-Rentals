import { LoaderCircle, Sparkles } from "lucide-react";
import { useGallery } from "../../lib/gallery-store";
import { useGalleryAutomation } from "../../lib/gallery-automation-context";
import { photoNeedsDetails } from "../../lib/gallery-photo-metadata";

export function GalleryMetadataTools({ galleryId, disabled }: { galleryId?: string; disabled: boolean }) {
  const { entries } = useGallery();
  const automation = useGalleryAutomation();
  const remaining = entries.filter(photo => (!galleryId || photo.galleryId === galleryId) && photoNeedsDetails(photo)).length;
  return <section aria-label="Automatic photo details" className="border border-border bg-secondary p-ds-lg">
    <div className="flex flex-wrap items-start justify-between gap-ds-lg">
      <div className="max-w-3xl">
        <h3 className="type-label inline-flex items-center gap-ds-sm"><Sparkles size={17} aria-hidden="true" />Let your photographs do the writing.</h3>
        <p className="type-body mt-ds-sm text-muted-foreground">New uploads get titles, captions, image descriptions, suggested categories and search tags automatically. Complete older uploads here without rewriting your existing copy.</p>
        <p className="type-caption mt-ds-sm text-muted-foreground">{`${remaining} photographs ${galleryId ? "in this gallery" : "across your library"} need details or a visual-description retry. Photos stay in their current visibility state.`}</p>
      </div>
      <button type="button" disabled={disabled || automation.processing || !remaining} onClick={() => { void automation.completeDetails(galleryId); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">
        {automation.metadataRunning ? <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
        Complete missing details
      </button>
    </div>
    {automation.metadataRunning && <div className="mt-ds-lg border-t border-border pt-ds-md" aria-busy="true">
      <div className="flex flex-wrap items-center justify-between gap-ds-md"><p role="status" className="type-caption text-muted-foreground">{automation.detailsProgress.message}</p>{automation.repairing && <button type="button" onClick={automation.stopDetails} className="type-label min-h-11 underline underline-offset-4">Stop after current photo</button>}</div>
      <progress aria-label="Photographs completed" value={automation.detailsProgress.done} max={Math.max(1, automation.detailsProgress.total)} className="mt-ds-sm h-2 w-full accent-primary" />
    </div>}
    {automation.detailsNotice && <p role="status" className="type-body mt-ds-md text-muted-foreground">{automation.detailsNotice}</p>}
    {automation.error && <p role="alert" className="type-body mt-ds-md text-destructive">{automation.error}</p>}
    <p className="type-caption mt-ds-md text-muted-foreground">Visual descriptions run on your device using a downloadable model, separate from JEPA. First use downloads several hundred MB and can take a few minutes. Suggestions can be inaccurate: review before publishing. If unavailable, clearly marked filename or collection suggestions keep your upload intact.</p>
  </section>;
}
