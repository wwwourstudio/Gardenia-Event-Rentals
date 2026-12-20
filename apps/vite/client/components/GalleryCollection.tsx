import { useState } from "react";
import { ArrowDownToLine, ArrowUp, ArrowUpRight, Columns2, Copy, Grid2X2, X } from "lucide-react";
import { Link } from "react-router-dom";
import type { GalleryCategory, GalleryMoment } from "../lib/gallery-portfolio";

type Props = {
  items: GalleryMoment[];
  onOpen: (id: string, items?: GalleryMoment[]) => void;
  savedIds: string[];
  storageAvailable: boolean;
};

export function PortfolioGallery({ items: galleryMoments, onOpen, savedIds, storageAvailable }: Props) {
  const [category, setCategory] = useState<GalleryCategory>("All moments");
  const [savedOnly, setSavedOnly] = useState(false);
  const [view, setView] = useState<"editorial" | "grid">("editorial");
  const [copyStatus, setCopyStatus] = useState("");
  const customCategories = [...new Set(galleryMoments.map(item => item.category))].filter(name => !["Weddings", "Florals & details", "Celebrations"].includes(name));
  const filtered = galleryMoments.filter(item => (category === "All moments" || item.category === category) && (!savedOnly || savedIds.includes(item.id)));
  const count = (name: GalleryCategory) => galleryMoments.filter(item => (name === "All moments" || item.category === name) && (!savedOnly || savedIds.includes(item.id))).length;
  const selectCategory = (name: GalleryCategory) => { setCategory(name); setCopyStatus(""); };
  const resetFilters = () => { setCategory("All moments"); setSavedOnly(false); setCopyStatus(""); };
  const inspirationText = () => [
    "MY GARDENIA INSPIRATION",
    "Photographs are inspiration only, not a rental reservation or confirmation of availability.",
    "",
    ...galleryMoments.filter(item => savedIds.includes(item.id)).map((item, index) => `${index + 1}. ${item.title} — ${item.category}\n${item.image.startsWith("data:") ? "Uploaded photograph (saved in this browser)" : item.image}\n`),
    "The details I love:",
    "My event date and location:",
  ].join("\n");
  const copyFavorites = async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(inspirationText());
      setCopyStatus("Your inspiration list is copied. Paste it into the event details of your inquiry.");
    } catch {
      setCopyStatus("This browser couldn’t copy the list. Download it instead, or mention the photograph titles in your inquiry.");
    }
  };
  const downloadFavorites = () => {
    const url = URL.createObjectURL(new Blob([inspirationText()], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-gardenia-inspiration.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setCopyStatus("Your inspiration list is ready to download. Keep it for your planning conversation.");
  };

  return <section id="portfolio" aria-labelledby="portfolio-title" className="editorial-shell pb-ds-2xl lg:pb-ds-3xl">
    <div className="grid items-end gap-ds-xl border-t border-border pb-ds-2xl pt-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="lg:col-span-7">
        <p className="type-caption mb-ds-lg text-muted-foreground">01 / THE COLLECTED MOMENTS</p>
        <h2 id="portfolio-title" className="type-heading">The whole room.<br /><em>The smallest detail.</em></h2>
      </div>
      <p className="type-body max-w-md text-muted-foreground lg:col-span-4 lg:col-start-9">Follow an occasion, linger over the flowers, or simply see where your eye takes you. Save what you love to create your own little edit.</p>
    </div>

    <div className="grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <aside aria-label="Browse and save gallery photographs" className="gallery-sidebar min-w-0 border-t border-border pt-ds-lg lg:sticky lg:top-ds-xl lg:col-span-3 lg:border-t-0 lg:pt-0 lg:pr-ds-md xl:pr-ds-xl">
        <p className="type-caption mb-ds-md text-muted-foreground">EXPLORE BY OCCASION</p>
        <div role="group" aria-label="Filter photographs by category" className="mobile-gallery-categories flex gap-ds-sm overflow-x-auto pb-ds-sm lg:flex-col lg:overflow-visible lg:pb-0">
          <button type="button" aria-pressed={category === "All moments"} aria-controls="gallery-results" onClick={() => selectCategory("All moments")} className="ds-button ds-button-secondary min-h-11 shrink-0 justify-between gap-ds-lg border-transparent px-ds-md py-ds-md text-muted-foreground hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:w-full"><span>All moments</span><span className="type-caption">{String(count("All moments")).padStart(2, "0")}</span></button>
          <button type="button" aria-pressed={category === "Weddings"} aria-controls="gallery-results" onClick={() => selectCategory("Weddings")} className="ds-button ds-button-secondary min-h-11 shrink-0 justify-between gap-ds-lg border-transparent px-ds-md py-ds-md text-muted-foreground hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:w-full"><span>Weddings</span><span className="type-caption">{String(count("Weddings")).padStart(2, "0")}</span></button>
          <button type="button" aria-pressed={category === "Florals & details"} aria-controls="gallery-results" onClick={() => selectCategory("Florals & details")} className="ds-button ds-button-secondary min-h-11 shrink-0 justify-between gap-ds-lg border-transparent px-ds-md py-ds-md text-muted-foreground hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:w-full"><span>Florals & details</span><span className="type-caption">{String(count("Florals & details")).padStart(2, "0")}</span></button>
          <button type="button" aria-pressed={category === "Celebrations"} aria-controls="gallery-results" onClick={() => selectCategory("Celebrations")} className="ds-button ds-button-secondary min-h-11 shrink-0 justify-between gap-ds-lg border-transparent px-ds-md py-ds-md text-muted-foreground hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:w-full"><span>Celebrations</span><span className="type-caption">{String(count("Celebrations")).padStart(2, "0")}</span></button>
          {customCategories.map((name, index) => <button key={name} type="button" aria-pressed={category === name} aria-controls="gallery-results" onClick={() => selectCategory(name)} className="ds-button ds-button-secondary min-h-11 shrink-0 justify-between gap-ds-lg border-transparent px-ds-md py-ds-md text-muted-foreground hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground lg:w-full"><span>{name}</span><span className="type-caption">{String(count(name)).padStart(2, "0")}</span></button>)}
        </div>

        <div className="mt-ds-lg border-t border-border pt-ds-lg lg:mt-ds-2xl lg:pt-ds-xl">
          <div className="flex items-start gap-ds-md">
            <div>
              <h3 className="type-label">Keep what moves you.</h3>
              <p className="type-caption mt-ds-sm max-w-xs text-muted-foreground">A palette, a place setting, a feeling. Open a photograph to save it to your inspiration.</p>
            </div>
          </div>
          <button type="button" aria-pressed={savedOnly} aria-controls="gallery-results" onClick={() => { setSavedOnly(value => !value); setCopyStatus(""); }} className="ds-button ds-button-secondary mt-ds-lg min-h-11 w-full justify-between gap-ds-md border-border px-ds-md py-ds-md aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"><span>Your saved edit</span><span className="type-caption">{String(savedIds.length).padStart(2, "0")}</span></button>
          <p className="type-caption mt-ds-md text-muted-foreground">{storageAvailable ? "Saved in this browser. No account needed." : "Browser storage is unavailable. Favorites last for this visit only."}</p>
        </div>
        <div className="mt-ds-2xl hidden border-t border-border pt-ds-xl lg:block">
          <p className="type-caption max-w-xs text-muted-foreground">These are moments of inspiration, not inventory. Find current pieces and date-based availability in our rental collection.</p>
          <Link to="/rentals" className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-md border-b border-border hover:border-foreground">Explore rentals <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
        </div>
      </aside>

      <div className="min-w-0 lg:col-span-9">
        <div className="mb-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-y border-border py-ds-sm">
          <p role="status" aria-atomic="true" className="type-caption text-muted-foreground">{`${String(filtered.length).padStart(2, "0")} PHOTOGRAPHS / ${savedOnly ? "YOUR SAVED EDIT" : category.toUpperCase()}`}</p>
          <div role="group" aria-label="Gallery layout" className="flex items-center gap-ds-xs">
            <button type="button" aria-label="Editorial layout" title="Editorial layout" aria-pressed={view === "editorial"} onClick={() => setView("editorial")} className="ds-button ds-button-secondary size-11 border-transparent p-0 text-muted-foreground hover:bg-secondary aria-pressed:border-border aria-pressed:bg-secondary aria-pressed:text-foreground"><Columns2 size={18} strokeWidth={1.3} aria-hidden="true" /></button>
            <button type="button" aria-label="Compact grid layout" title="Compact grid layout" aria-pressed={view === "grid"} onClick={() => setView("grid")} className="ds-button ds-button-secondary size-11 border-transparent p-0 text-muted-foreground hover:bg-secondary aria-pressed:border-border aria-pressed:bg-secondary aria-pressed:text-foreground"><Grid2X2 size={18} strokeWidth={1.3} aria-hidden="true" /></button>
          </div>
        </div>

        {savedOnly && savedIds.length > 0 && <aside aria-labelledby="inspiration-edit-heading" className="mb-ds-2xl bg-secondary p-ds-lg md:p-ds-xl">
          <div className="flex flex-wrap items-start justify-between gap-ds-lg">
            <div className="max-w-md">
              <p className="type-caption mb-ds-sm text-muted-foreground">YOURS TO KEEP</p>
              <h3 id="inspiration-edit-heading" className="type-heading">Your inspiration edit.</h3>
              <p className="type-body mt-ds-md text-muted-foreground">Copy or download your list, then share the details you love in your event inquiry. Your favorites aren’t sent automatically.</p>
            </div>
            <button type="button" onClick={resetFilters} className="type-caption inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground hover:text-foreground">Exit saved edit <X size={15} aria-hidden="true" /></button>
          </div>
          <div className="mt-ds-lg flex flex-wrap gap-ds-md">
            <button type="button" onClick={copyFavorites} className="ds-button ds-button-primary min-h-11 gap-ds-md px-ds-lg py-ds-md"><Copy size={16} strokeWidth={1.3} aria-hidden="true" />Copy inspiration list</button>
            <button type="button" onClick={downloadFavorites} className="ds-button ds-button-secondary min-h-11 gap-ds-md px-ds-lg py-ds-md"><ArrowDownToLine size={16} strokeWidth={1.3} aria-hidden="true" />Download list</button>
            <Link to="/request-quote" className="type-label inline-flex min-h-11 items-center gap-ds-md px-ds-sm underline decoration-border underline-offset-4 hover:decoration-foreground">Start an inquiry <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
          {copyStatus && <p role="status" className="type-caption mt-ds-md text-muted-foreground">{copyStatus}</p>}
        </aside>}

        <div id="gallery-results" role="region" aria-label="Gallery photographs" tabIndex={-1} className="outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
          {filtered.length > 0 ? <div className="gallery-mosaic" data-view={view} data-filtered={category !== "All moments" || savedOnly}>
            {filtered.map((item, index) => <figure key={item.id} className={item.layout} data-result-index={index}>
              <div className="relative">
                <button type="button" onClick={() => onOpen(item.id, filtered)} aria-label={`Open photograph: ${item.title}`} className="gallery-image-surface group relative block w-full overflow-hidden bg-secondary">
                  <img key={item.image} src={item.image} alt={item.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
                </button>
              </div>
              <figcaption className="mt-ds-md border-t border-border pt-ds-md">
                <div className="flex flex-wrap items-start justify-between gap-x-ds-md gap-y-ds-xs">
                  <h3 className="type-label text-foreground"><button type="button" onClick={() => onOpen(item.id, filtered)} className="min-h-11 text-left hover:underline">{item.title}</button></h3>
                  <p className="type-caption shrink-0 pt-ds-sm text-muted-foreground">{item.category}</p>
                </div>
                <p className="type-caption mt-ds-xs max-w-md text-muted-foreground">{item.note}</p>
              </figcaption>
            </figure>)}
          </div> : <div className="border border-border bg-secondary px-ds-lg py-ds-2xl text-center lg:py-ds-3xl">
            <h3 className="type-heading">{!galleryMoments.length ? "A collection in the making." : savedOnly && savedIds.length === 0 ? "Your edit starts here." : "A little more to discover."}</h3>
            <p className="type-body mx-auto mt-ds-lg max-w-md text-muted-foreground">{!galleryMoments.length ? "There are no photographs in this collection yet. You can still explore our rentals or get in touch to plan your occasion." : !savedOnly ? "No photographs are currently shown in this category. Explore all moments to see the rest of the collection." : savedIds.length === 0 ? "Open a photograph and select Save to your inspiration. It will be waiting here for your next planning conversation." : "You haven’t saved any photographs in this category. Your other favorites are still in your edit."}</p>
            <button type="button" onClick={() => { if (savedIds.length > 0) selectCategory("All moments"); else resetFilters(); }} className="ds-button ds-button-primary mt-ds-xl min-h-11 gap-ds-lg px-ds-lg py-ds-md"><span>{savedIds.length > 0 ? "View all saved photographs" : "Explore all moments"}</span><ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" /></button>
          </div>}
        </div>
        <div className="mt-ds-2xl flex flex-wrap items-center justify-between gap-ds-lg border-t border-border pt-ds-lg lg:mt-ds-3xl">
          <p className="type-caption max-w-md text-muted-foreground">Seen something you love? Save it for the conversation. Portfolio styling does not confirm rental availability.</p>
          <a href="#portfolio" className="type-caption inline-flex min-h-11 items-center gap-ds-md text-muted-foreground hover:text-foreground">Back to the collection <ArrowUp size={16} strokeWidth={1.3} aria-hidden="true" /></a>
        </div>
      </div>
    </div>
  </section>;
}
