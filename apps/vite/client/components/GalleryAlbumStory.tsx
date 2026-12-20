import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@vibe/ui";
import { ArrowLeft, ArrowUpRight, Expand, Images, LayoutGrid, Rows3 } from "lucide-react";
import type { GalleryAlbum, GalleryEntry } from "../lib/gallery-store";

type Props = { album: GalleryAlbum; photos: GalleryEntry[]; cover?: GalleryEntry; preview: boolean; onOpen: (id: string) => void; onImageError?: (src: string) => void };

export function GalleryAlbumStory({ album, photos, cover, preview, onOpen, onImageError }: Props) {
  const location = useLocation();
  const requestedReturn = location.state?.galleryReturnTo;
  const returnTo = typeof requestedReturn === "string" && /^\/gallery(?:[?#]|$)/.test(requestedReturn) ? requestedReturn : "/gallery#gallery-albums";
  const remaining = photos.filter(photo => photo.id !== cover?.id);
  const [view, setView] = useState<"grid" | "story">("grid");

  return <section className="gallery-album-story editorial-shell pb-ds-2xl pt-ds-xl lg:pb-ds-3xl lg:pt-ds-2xl" aria-labelledby="gallery-title">
    <nav aria-label="Gallery navigation" className="mb-ds-xl"><Link to={returnTo} className="type-label inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16} strokeWidth={1.3} aria-hidden="true" />All galleries</Link></nav>
    <header className="grid items-end gap-ds-xl pb-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-7">
        <p className="type-caption mb-ds-lg text-muted-foreground">{album.category}</p>
        <h1 id="gallery-title" className="public-hero-title type-display">{album.title}</h1>
      </div>
      <div className="min-w-0 lg:col-span-5 lg:pl-ds-xl">
        <p className="type-body max-w-md text-muted-foreground">{album.description}</p>
        {!preview && <Link to={`/inspiration?gallery=${encodeURIComponent(album.id)}`} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm border-b border-border hover:border-foreground">Find pieces for this feeling<ArrowUpRight size={16} aria-hidden="true" /></Link>}
        <p className="type-caption mt-ds-lg flex items-center gap-ds-sm text-muted-foreground"><Images size={15} aria-hidden="true" />{`${photos.length} ${photos.length === 1 ? "photograph" : "photographs"} · Inspiration, not inventory`}</p>
        {remaining.length > 0 && <a href="#gallery-results" className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 lg:hidden">Browse all photographs <LayoutGrid size={16} aria-hidden="true" /></a>}
      </div>
    </header>

    {cover && <figure>
      <button type="button" data-gallery-photo={cover.id} onClick={() => onOpen(cover.id)} aria-haspopup="dialog" aria-label={`Enlarge ${cover.title}`} className="gallery-album-hero relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4 lg:aspect-[2/1]">
        <Images size={32} className="pointer-events-none absolute text-muted-foreground" aria-hidden="true" />
        <img key={cover.image} src={cover.image} alt={cover.alt || cover.title} width={1600} height={800} sizes="(min-width: 1536px) 1440px, 100vw" {...({ fetchpriority: "high" } as Record<string, string>)} decoding="async" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; onImageError?.(cover.image); }} />
        <span className="type-label pointer-events-none absolute bottom-ds-md right-ds-md inline-flex min-h-11 items-center gap-ds-sm bg-background px-ds-md text-foreground"><Expand size={15} aria-hidden="true" />A closer look</span>
      </button>
      <figcaption className="mt-ds-md flex flex-col justify-between gap-ds-sm border-b border-border pb-ds-lg sm:flex-row sm:flex-wrap">
        <span className="type-label break-words text-pretty text-foreground">{cover.title}</span>
        <span className="type-caption text-muted-foreground">{preview && !cover.published ? "Hidden photo · preview only" : "Original Gardenia photography"}</span>
      </figcaption>
    </figure>}

    {remaining.length > 0 && <div className="mt-ds-2xl">
      <div className="gallery-photo-toolbar mb-ds-xl flex flex-wrap items-end justify-between gap-ds-lg">
        <div>
          <h2 className="type-heading">Within the frame.</h2>
          <p className="type-body mt-ds-sm max-w-xl text-pretty text-muted-foreground">Open a photograph to see the full frame and save the details you love.</p>
        </div>
        <div role="group" aria-label="Photo layout" className="flex w-full gap-ds-sm sm:w-auto">
          <button type="button" aria-pressed={view === "grid"} aria-controls="gallery-results" onClick={() => setView("grid")} className="ds-button ds-button-secondary min-h-12 flex-1 gap-ds-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:flex-none"><LayoutGrid size={16} aria-hidden="true" />Photo grid</button>
          <button type="button" aria-pressed={view === "story"} aria-controls="gallery-results" onClick={() => setView("story")} className="ds-button ds-button-secondary min-h-12 flex-1 gap-ds-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:flex-none"><Rows3 size={16} aria-hidden="true" />Story view</button>
        </div>
      </div>
      <div id="gallery-results" tabIndex={-1} data-view={view} aria-label={view === "grid" ? "Gallery photo grid" : "Gallery story view"} className="gallery-album-photos grid grid-cols-2 items-start gap-x-ds-md gap-y-ds-xl outline-none sm:gap-x-ds-xl sm:gap-y-ds-2xl lg:grid-cols-3">
        {remaining.map((photo, index) => <figure key={photo.id} data-layout={photo.layout} data-placement={index % 4} className={cn("gallery-photo-entry min-w-0", photo.className)}>
          <button type="button" data-gallery-photo={photo.id} onClick={() => onOpen(photo.id)} aria-haspopup="dialog" aria-label={`Enlarge ${photo.title}`} className="gallery-album-photo relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">
            <Images size={24} className="pointer-events-none absolute text-muted-foreground" aria-hidden="true" />
            <img key={photo.image} src={photo.image} alt={photo.alt || photo.title} width={800} height={1000} sizes="(min-width: 1024px) 40vw, (min-width: 480px) 50vw, 100vw" loading="lazy" decoding="async" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; onImageError?.(photo.image); }} />
            <span className="type-label pointer-events-none absolute bottom-ds-sm right-ds-sm inline-flex min-h-8 items-center justify-center gap-ds-sm bg-background px-ds-sm text-foreground" aria-hidden="true"><Expand size={14} /><span className="hidden lg:inline">View photo</span></span>
          </button>
          <figcaption className="mt-ds-md border-b border-border pb-ds-md">
            <h3 className="type-label break-words">{photo.title}</h3>
            {photo.note && <p className="gallery-photo-description type-body mt-ds-sm max-w-prose text-muted-foreground">{photo.note}</p>}
            {preview && !photo.published && <span className="type-caption mt-ds-sm block text-muted-foreground">Hidden photo · preview only</span>}
          </figcaption>
        </figure>)}
      </div>
    </div>}

    {!photos.length && <div className="border-y border-border py-ds-2xl">
      <h2 className="type-heading">Photos to come.</h2>
      <p className="type-body mt-ds-lg text-pretty text-muted-foreground">{preview ? "Add photos in the gallery workspace." : "This collection is being prepared. Explore another gallery."}</p>
      {preview && <Link to={`/dashboard/gallery?gallery=${album.id}`} className="ds-button ds-button-secondary mt-ds-lg min-h-12">Add gallery photos</Link>}
    </div>}
    <div className="gallery-album-navigation mt-ds-2xl flex flex-wrap items-center justify-between gap-ds-lg border-t border-border pt-ds-xl lg:mt-ds-3xl">
      <Link to={returnTo} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><ArrowLeft size={16} aria-hidden="true" />All galleries</Link>
      <Link to="/contact#inquiry" className="type-label inline-flex min-h-12 items-center gap-ds-md border-b border-foreground">Share what inspired you<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
  </section>;
}
