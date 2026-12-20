import { useState } from "react";
import { Link } from "react-router-dom";
import { useGallery } from "../../lib/gallery-store";
import { useWebsitePhotography } from "../../lib/website-photography";

export function WebsitePhotoLocations() {
  const gallery = useGallery();
  const { locationFor } = useWebsitePhotography();
  const [query, setQuery] = useState("");
  const results = gallery.entries.filter(photo => `${photo.title} ${photo.category}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section aria-labelledby="website-photo-heading" className="min-w-0 border border-border bg-card p-ds-lg lg:p-ds-xl">
    <div className="flex flex-wrap items-end justify-between gap-ds-lg"><div><h2 id="website-photo-heading" className="type-label text-xl">Where did this photograph go?</h2><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">A photograph appears only once across the public website. See the preview destination instead of uploading a duplicate to another page.</p></div><div className="ds-field w-full sm:max-w-sm"><label htmlFor="website-photo-query" className="ds-field-label">Find a photograph</label><input type="search" id="website-photo-query" value={query} onChange={event => setQuery(event.target.value)} className="ds-input" placeholder="Search title or collection" /></div></div>
    <ul className="mt-ds-lg divide-y divide-border">
      {results.slice(0, 15).map((photo, index) => {
        const destination = locationFor(photo.image);
        const parent = gallery.albums.find(album => album.id === photo.galleryId);
        const visible = photo.published && parent?.published;
        return <li key={photo.id} className={photo.className}><div className="flex flex-wrap items-center justify-between gap-ds-md py-ds-md"><div className="min-w-0 flex-1"><p className="type-label break-words">{photo.title}</p><p className="type-caption mt-ds-xs text-muted-foreground">{visible ? destination ? `Preview location: ${destination}` : "Visible · not assigned a public image slot" : "Hidden · excluded from public gallery releases"}</p></div><div className="flex flex-wrap gap-ds-lg"><Link to={`/dashboard/gallery?gallery=${photo.galleryId}`} className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Edit source</Link>{visible && destination && <Link to={`${destination}?studioPreview=1`} target="_blank" rel="noopener noreferrer" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">View placement</Link>}</div></div></li>;
      })}
    </ul>
    {!results.length && <p role="status" className="type-body mt-ds-lg text-muted-foreground">No photographs match this search.</p>}
    {results.length > 15 && <p className="type-caption mt-ds-md text-muted-foreground">{`Showing 15 of ${results.length} photographs. Search a title to narrow the list.`}</p>}
  </section>;
}
