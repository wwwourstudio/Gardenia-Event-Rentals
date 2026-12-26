import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useGalleryCuration } from "../lib/gallery-curation";
import { HomePhotoBand } from "./HomePhotoBand";

export function GalleryPreview() {
  const { taste, toggle } = useGalleryCuration();
  return <section id="home-gallery" data-no-depth aria-labelledby="gallery-preview-heading" className="home-section editorial-shell py-ds-2xl lg:py-ds-3xl">
    <p className="type-caption text-muted-foreground">GARDENIA CELEBRATIONS</p>
    <div className="mb-ds-2xl mt-ds-lg flex flex-col items-start justify-between gap-ds-lg md:flex-row md:items-end">
      <h2 id="gallery-preview-heading" className="type-heading">All the beauty.<br /><em>All the feeling.</em></h2>
      <Link to="/gallery" className="type-label inline-flex min-h-12 shrink-0 items-center gap-ds-lg border-b border-foreground hover:text-muted-foreground">Explore the gallery <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
    </div>
    <HomePhotoBand />
    <div className="mt-ds-xl flex flex-wrap items-center justify-between gap-x-ds-xl gap-y-ds-md border-t border-border pt-ds-md">
      <p className="type-body max-w-lg text-muted-foreground">Real celebrations. Inspiration for your own.</p>
      <nav aria-label="More Gardenia inspiration" className="flex flex-wrap gap-x-ds-xl gap-y-ds-sm">
        <Link to="/journal" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Read the Journal <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to="/inspiration" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Save your inspiration <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </nav>
    </div>
    <details className="group mt-ds-sm max-w-xl">
      <summary className="type-caption inline-flex min-h-11 cursor-pointer list-none items-center gap-ds-sm text-muted-foreground"><span>Inspiration preferences</span><ChevronDown size={14} className="shrink-0 group-open:rotate-180" aria-hidden="true" /></summary>
      <p className="type-body mt-ds-sm text-muted-foreground">Controls gallery photo ranking only. Atelier and search preferences are unchanged.</p>
      <button type="button" aria-pressed={taste.enabled} onClick={toggle} className="type-label mt-ds-sm min-h-11 text-left underline underline-offset-4">{taste.enabled ? "Pause photo personalization" : "Resume photo personalization"}</button>
    </details>
  </section>;
}
