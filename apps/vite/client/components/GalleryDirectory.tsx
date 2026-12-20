import { useRef } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { cn } from "@vibe/ui";
import { ArrowUpRight, Images, Search, X } from "lucide-react";
import { galleryPhotos, type GalleryAlbum, type GalleryEntry } from "../lib/gallery-store";
import { useWebsitePhotography } from "../lib/website-photography";

type Props = { albums: GalleryAlbum[]; entries: GalleryEntry[] };

export function GalleryDirectory({ albums, entries }: Props) {
  const { directory, reportUnavailable, unavailableCounts } = useWebsitePhotography();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const search = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLParagraphElement>(null);
  const category = params.get("category") || "";
  const query = params.get("q") || "";
  const categories = [...new Set(albums.map(album => album.category))];
  const collections = albums.map(album => ({ album, photos: galleryPhotos(album, entries, true) }));
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const filtered = collections.filter(({ album, photos }) => {
    if (category && album.category !== category) return false;
    const cover = directory.get(album.id);
    const text = `${album.title} ${album.description} ${album.category} ${[...photos, ...(cover ? [cover] : [])].map(photo => `${photo.title} ${photo.alt} ${photo.note} ${photo.automation?.tags?.join(" ") || ""}`).join(" ")}`.toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const updateParams = (next: URLSearchParams) => navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true });
  const changeFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    updateParams(next);
  };
  const reset = () => {
    const next = new URLSearchParams(params);
    next.delete("category"); next.delete("q");
    updateParams(next);
    search.current?.focus({ preventScroll: true });
  };
  const returnState = { galleryReturnTo: `/gallery${location.search}#gallery-albums` };
  const activeFilters = Boolean(category || query);
  const resultText = activeFilters
    ? `${filtered.length} of ${albums.length} ${albums.length === 1 ? "gallery" : "galleries"}${category ? ` · ${category}` : ""}`
    : `${albums.length} ${albums.length === 1 ? "gallery" : "galleries"} to explore`;

  return <section aria-labelledby="gallery-title" className="gallery-directory editorial-shell pb-ds-2xl pt-ds-xl lg:pb-ds-3xl lg:pt-ds-2xl">
    <header className="gallery-directory-intro grid items-end gap-ds-lg pb-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl">
      <h1 id="gallery-title" className="gallery-directory-title type-display break-words text-balance lg:col-span-7">Celebrations in bloom.</h1>
      <p className="type-body max-w-md text-pretty text-muted-foreground lg:col-span-4 lg:col-start-9">Real Gardenia celebrations, from the whole room to the smallest detail.</p>
    </header>

    {[...unavailableCounts.values()].some(count => count > 0) && <aside className="mb-ds-lg border border-border bg-secondary p-ds-lg">
      <p role="status" className="type-body text-muted-foreground">Some photographs couldn’t load. Explore the available images or try again.</p>
      <button type="button" onClick={() => window.location.reload()} className="type-label mt-ds-sm min-h-12 underline underline-offset-4">Retry collection images</button>
    </aside>}

    <div className="gallery-directory-tools grid gap-ds-lg border-y border-border py-ds-lg">
      <fieldset className="gallery-category-field min-w-0">
        <legend className="type-label mb-ds-sm">Browse by occasion</legend>
        <div className="gallery-category-options flex flex-wrap gap-ds-sm">
          <button type="button" aria-pressed={!category} aria-controls="gallery-albums" onClick={() => changeFilter("category", "")} className="ds-button ds-button-secondary min-h-12 gap-ds-sm px-ds-md hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">All galleries</button>
          {categories.map((name, index) => <button key={name} data-category={name} type="button" aria-pressed={category === name} aria-controls="gallery-albums" onClick={() => changeFilter("category", name)} className="ds-button ds-button-secondary min-h-12 px-ds-md hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{name}</button>)}
        </div>
      </fieldset>
      <form role="search" aria-label="Search galleries" onSubmit={event => { event.preventDefault(); results.current?.focus({ preventScroll: true }); results.current?.scrollIntoView({ block: "nearest" }); }} className="ds-field gallery-search-field min-w-0">
        <label htmlFor="public-gallery-search" className="ds-field-label type-label">Search galleries</label>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input ref={search} id="public-gallery-search" value={query} onChange={event => changeFilter("q", event.target.value)} type="search" enterKeyHint="search" autoComplete="off" placeholder="Florals or candlelight" aria-controls="gallery-albums" aria-describedby="gallery-result-count" className="ds-input min-h-12 w-full pl-ds-2xl pr-ds-2xl [&::-webkit-search-cancel-button]:appearance-none" />
          {query && <button type="button" onClick={() => { changeFilter("q", ""); search.current?.focus(); }} aria-label="Clear gallery search" className="absolute right-0 top-0 flex size-12 items-center justify-center text-muted-foreground hover:text-foreground"><X size={18} aria-hidden="true" /></button>}
        </div>
      </form>
    </div>
    <div className="gallery-results-summary flex min-h-12 flex-wrap items-center justify-between gap-x-ds-lg gap-y-ds-sm py-ds-lg">
      <p id="gallery-result-count" ref={results} role="status" tabIndex={-1} aria-live="polite" aria-atomic="true" className="type-caption break-words text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">{resultText}</p>
      {activeFilters ? <button type="button" onClick={reset} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><X size={15} aria-hidden="true" />Clear filters</button> : <p className="type-caption text-muted-foreground">Inspiration, not rental inventory.</p>}
    </div>

    <div id="gallery-albums" data-filtered={activeFilters} className="gallery-albums grid items-start gap-x-ds-xl gap-y-ds-2xl lg:gap-x-ds-2xl">
      {!filtered.length && <div className="gallery-empty-state border-b border-border py-ds-2xl">
        <Search size={28} strokeWidth={1.2} className="mb-ds-lg text-muted-foreground" aria-hidden="true" />
        <h2 className="type-heading">{albums.length ? "No galleries found." : "More to come."}</h2>
        <p className="type-body mt-ds-md max-w-xl text-pretty text-muted-foreground">{albums.length ? "Try a broader search, choose another occasion, or clear your filters to see every gallery." : "New collections will appear here when published. In the meantime, tell the studio about your occasion."}</p>
        {albums.length ? <button type="button" onClick={reset} className="ds-button ds-button-secondary mt-ds-xl min-h-12">Show all galleries</button> : <Link to="/contact" className="ds-button ds-button-secondary mt-ds-xl min-h-12">Tell us your vision</Link>}
      </div>}
      {filtered.map(({ album, photos }, index) => {
        const cover = directory.get(album.id);
        return <article key={album.id} data-album-id={album.id} data-placement={index % 4} data-wide={!activeFilters && filtered.length % 2 === 1 && index === filtered.length - 1} className={cn("gallery-album-card min-w-0 border-b border-border pb-ds-xl", album.className)}>
          <Link to={`/gallery/${encodeURIComponent(album.id)}`} state={returnState} aria-label={`Explore ${album.title}, ${photos.length} photographs`} className="gallery-album-cover group relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">
            <Images size={36} strokeWidth={1} className="pointer-events-none absolute text-muted-foreground" aria-hidden="true" />
            {cover ? <img key={cover.image} src={cover.image} alt={cover.alt || album.title} width={1200} height={900} sizes="(min-width: 1536px) 820px, (min-width: 1280px) 54vw, (min-width: 768px) 46vw, 100vw" loading={index < 2 ? "eager" : "lazy"} decoding="async" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; reportUnavailable(cover.image); }} /> : <span className="type-caption relative mt-ds-3xl px-ds-md text-center text-muted-foreground">Preview unavailable · Open gallery</span>}
          </Link>
          <div className="gallery-album-copy min-w-0 pt-ds-lg">
            <div className="flex flex-wrap items-center justify-between gap-ds-sm">
              <p className="type-caption text-pretty text-muted-foreground">{album.category}</p>
              <span className="type-caption tabular-nums text-muted-foreground">{`${photos.length} ${photos.length === 1 ? "photograph" : "photographs"}`}</span>
            </div>
            <h2 className="type-heading mt-ds-sm break-words text-pretty"><Link to={`/gallery/${encodeURIComponent(album.id)}`} state={returnState} className="gallery-album-title-link flex min-h-12 items-start justify-between gap-ds-lg hover:underline hover:underline-offset-4"><span>{album.title}</span><ArrowUpRight size={24} strokeWidth={1.2} className="mt-ds-sm shrink-0" aria-hidden="true" /></Link></h2>
            {album.description && <p className="type-body mt-ds-md max-w-xl text-pretty text-muted-foreground">{album.description}</p>}
            {!!unavailableCounts.get(album.id) && <p className="type-caption mt-ds-sm text-muted-foreground">Some photographs couldn’t load. Available images are still shown.</p>}
            <Link to={`/inspiration?gallery=${encodeURIComponent(album.id)}`} className="type-label mt-ds-md inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Use as inspiration<ArrowUpRight size={15} className="shrink-0" aria-hidden="true" /></Link>
          </div>
        </article>;
      })}
    </div>
  </section>;
}
