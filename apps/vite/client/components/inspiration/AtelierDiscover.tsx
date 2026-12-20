import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Bookmark, BookOpen, Check, Heart, ImageIcon, Plus, Search, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useGalleryCuration } from "../../lib/gallery-curation";
import { galleryCover, galleryPhotos, useGallery } from "../../lib/gallery-store";
import { useRentals } from "../../lib/rental-store";
import { hasRentalPrice, needsRentalInquiry, rentalInquiryPath, rentalPriceLabel } from "../../lib/rental-pricing";
import { keepsakePath, type Keepsake } from "../../lib/celebration-notebook";
import { rentalCategoryShortLabel } from "../../lib/rental-categories";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { useJournal } from "../../lib/journal-store";
import { readingTime } from "../../lib/journal-types";
import { editMoods } from "../../lib/gardenia-matching";
import { useWebsitePhotography } from "../../lib/website-photography";

export type AtelierView = "galleries" | "rentals" | "journal" | "saved";
type Props = { view: AtelierView; setView: (view: AtelierView) => void; savedReview: number };
const pageSize = 4;

export function AtelierDiscover({ view, setView, savedReview }: Props) {
  const location = useLocation();
  const rentalReturnState = { rentalReturnTo: `${location.pathname}${location.search}#edit-results-heading` };
  const { atelierGalleries: galleries, atelierMatches: matches, mood, ideas, keep, keepMany, forget, validDate, chooseAlbum, notebookNotice, dismissed, dismiss, restore, recommendationPreferences } = useGardeniaEdit();
  const { loading, error: galleryError } = useGallery();
  const { galleryAlbums, albumEntries } = useWebsitePhotography();
  const { products, cart, eventDate, eventPlan, setEventPlan, available, addToCart, rate } = useRentals();
  const { publicPosts } = useJournal();
  const curation = useGalleryCuration();
  const model = useBrowserJepa();
  const [queries, setQueries] = useState<Record<AtelierView, string>>({ galleries: "", rentals: "", journal: "", saved: "" });
  const [limits, setLimits] = useState<Record<AtelierView, number>>({ galleries: pageSize, rentals: pageSize, journal: pageSize, saved: 12 });
  const [sort, setSort] = useState("suggested");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [lastAdded, setLastAdded] = useState("");
  const [category, setCategory] = useState("");
  const categoryOptions = [...new Set(matches.map(match => match.product.category))].sort();
  const categoryKey = categoryOptions.join("|");
  useEffect(() => { if (category && !categoryOptions.includes(category)) setCategory(""); }, [category, categoryKey]);
  const [removed, setRemoved] = useState<{ idea: Keepsake; included: boolean } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setErrors({}); setLastAdded(""); }, [eventDate]);
  useEffect(() => {
    if (!savedReview) return;
    setQueries(previous => ({ ...previous, saved: "" }));
    setLimits(previous => ({ ...previous, saved: 12 }));
  }, [savedReview]);
  const query = queries[view];
  const search = query.trim().toLowerCase();
  const setQuery = (value: string) => { setQueries(previous => ({ ...previous, [view]: value })); setLimits(previous => ({ ...previous, [view]: pageSize })); };
  const isSaved = (kind: Keepsake["kind"], id: string) => ideas.some(idea => idea.kind === kind && idea.id === id);
  const toggleSave = (idea: Keepsake) => { if (isSaved(idea.kind, idea.id)) forget(idea.kind, idea.id); else keep(idea); setStatus("notebook"); };
  const galleryResults = galleries.filter(match => galleryAlbums.some(album => album.id === match.album.id) && `${match.album.title} ${match.album.category} ${match.album.description}`.toLowerCase().includes(search));
  const rentalResults = matches.filter(match => (!category || match.product.category === category) && `${match.product.name} ${match.product.category} ${match.product.description}`.toLowerCase().includes(search)).sort((a, b) => {
    if (sort === "price-low" || sort === "price-high") {
      const aRate = validDate ? rate(a.product) : a.product.price;
      const bRate = validDate ? rate(b.product) : b.product.price;
      const aPriced = hasRentalPrice(a.product) && Number.isFinite(aRate);
      const bPriced = hasRentalPrice(b.product) && Number.isFinite(bRate);
      if (!aPriced || !bPriced) return Number(!aPriced) - Number(!bPriced) || a.product.name.localeCompare(b.product.name);
      return (sort === "price-low" ? aRate - bRate : bRate - aRate) || a.product.name.localeCompare(b.product.name);
    }
    return b.score - a.score;
  });
  const journalResults = publicPosts.filter(post => post.published && `${post.published.title} ${post.published.excerpt} ${post.published.category} ${post.published.tags.join(" ")}`.toLowerCase().includes(search)).map(post => {
    const story = post.published!;
    const text = `${story.title} ${story.excerpt} ${story.tags.join(" ")}`.toLowerCase();
    const score = editMoods[mood].terms.filter(term => text.includes(term)).length;
    return { post, story, score };
  }).sort((a, b) => b.score - a.score || a.story.title.localeCompare(b.story.title));
  const savedResults = ideas.filter(idea => `${idea.title} ${idea.text}`.toLowerCase().includes(search));
  const resultCount = view === "galleries" ? galleryResults.length : view === "rentals" ? rentalResults.length : view === "journal" ? journalResults.length : savedResults.length;
  const shownCount = Math.min(limits[view], resultCount);
  const selectDate = () => {
    const input = document.getElementById("edit-event-date");
    input?.scrollIntoView({ block: "center" }); input?.focus({ preventScroll: true });
    setStatus("Choose an event date in Your event edit. Calendar figures are a snapshot; the studio confirms availability.");
  };
  const tabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const order: AtelierView[] = ["rentals", "galleries", "journal", "saved"];
    const index = order.indexOf(view);
    const next = order[event.key === "Home" ? 0 : event.key === "End" ? order.length - 1 : (index + (event.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
    setView(next); document.getElementById(`atelier-tab-${next}`)?.focus();
  };
  return <section aria-labelledby="edit-results-heading" className="min-w-0">
    <p className="type-label text-muted-foreground">02 / FIND & SAVE IDEAS</p>
    <div className="mt-ds-md flex flex-wrap items-end justify-between gap-ds-md"><h2 id="edit-results-heading" ref={heading} tabIndex={-1} className="type-heading">An edit, <em>just for you.</em></h2><a href="#saved-inspiration" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Bookmark size={15} aria-hidden="true" /><span>{`Review brief (${ideas.length} ideas)`}</span></a></div>
    <p className="type-body mt-ds-md max-w-2xl text-muted-foreground">Save references for your brief, or add dated rental quantities to your quote. They’re two different things.</p>
    <div className="mt-ds-lg flex flex-wrap items-center gap-ds-sm" aria-label="Current matching context"><span className="type-label border border-border bg-secondary px-ds-md py-ds-sm">{editMoods[mood].title}</span>{eventPlan.focus.map((focus, index) => <span key={focus} className="type-caption border border-border px-ds-md py-ds-sm">{focus}</span>)}{recommendationPreferences.maximumUnitPrice !== "" && <span className="type-caption border border-border px-ds-md py-ds-sm">{`Up to $${recommendationPreferences.maximumUnitPrice} / unit`}</span>}<a href="#atelier-event-heading" className="type-label inline-flex min-h-11 items-center px-ds-sm underline underline-offset-4">Refine edit</a></div>
    <div className="ds-tabs mt-ds-xl">
      <div role="tablist" aria-label="Explore and collect" onKeyDown={tabKey} className="ds-tab-list atelier-browse-tabs gap-x-ds-lg gap-y-ds-xs">
        <button type="button" role="tab" id="atelier-tab-rentals" aria-controls="atelier-results-panel" aria-selected={view === "rentals"} tabIndex={view === "rentals" ? 0 : -1} onClick={() => setView("rentals")} className="ds-tab min-h-12">Rental pieces</button>
        <button type="button" role="tab" id="atelier-tab-galleries" aria-controls="atelier-results-panel" aria-selected={view === "galleries"} tabIndex={view === "galleries" ? 0 : -1} onClick={() => setView("galleries")} className="ds-tab min-h-12">Celebrations</button>
        <button type="button" role="tab" id="atelier-tab-journal" aria-controls="atelier-results-panel" aria-selected={view === "journal"} tabIndex={view === "journal" ? 0 : -1} onClick={() => setView("journal")} className="ds-tab min-h-12">Journal notes</button>
        <button type="button" role="tab" id="atelier-tab-saved" aria-controls="atelier-results-panel" aria-selected={view === "saved"} tabIndex={view === "saved" ? 0 : -1} onClick={() => setView("saved")} className="ds-tab min-h-12">{`Saved (${ideas.length})`}</button>
      </div>
      <div id="atelier-results-panel" role="tabpanel" aria-labelledby={`atelier-tab-${view}`} tabIndex={0} className="ds-tab-panel min-w-0 pt-ds-lg text-foreground">
        <p className="type-body max-w-2xl text-muted-foreground">{view === "galleries" ? "Published celebrations, ordered by your chosen direction. Inspiration is not inventory." : view === "rentals" ? "Published pieces ranked by style, brief and preferences. Inquiry-only pieces are clearly marked." : view === "journal" ? "Reading connected to your selected direction." : "Your brief’s references. No quantities, charges or reservations."}</p>
        <div className="my-ds-lg flex flex-wrap items-end gap-ds-md">
          <div className="ds-field min-w-0 flex-1"><label htmlFor="atelier-search" className="ds-field-label">{view === "saved" ? "Find a saved idea" : view === "rentals" ? "Find a suggested piece" : view === "journal" ? "Find a design note" : "Find a celebration"}</label><div className="relative"><Search size={17} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" /><input id="atelier-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={view === "rentals" ? "Candle, arch, glass…" : "A name, style or detail…"} className="ds-input min-h-12 w-full pl-ds-2xl" /></div></div>
          {view === "rentals" && <div className="ds-field w-full sm:w-auto"><label htmlFor="atelier-sort" className="ds-field-label">Sort pieces</label><select id="atelier-sort" value={sort} onChange={event => setSort(event.target.value)} className="ds-input min-h-12 w-full"><option value="suggested">Suggested for you</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div>}
          {view === "rentals" && <div className="ds-field w-full sm:w-auto"><label htmlFor="atelier-category" className="ds-field-label">Category</label><select id="atelier-category" value={category} onChange={event => { setCategory(event.target.value); setLimits(previous => ({ ...previous, rentals: pageSize })); }} className="ds-input min-h-12 w-full"><option value="">All matched categories</option>{categoryOptions.map((value, index) => <option key={value} value={value}>{rentalCategoryShortLabel(value)}</option>)}</select></div>}
        </div>
        <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm"><p role="status" className="type-caption text-muted-foreground">{`${shownCount} of ${resultCount} ${view === "galleries" ? "collections" : view === "rentals" ? "pieces" : view === "journal" ? "notes" : "saved ideas"}${search ? ` matching “${query.trim()}”` : ` · ${editMoods[mood].title}`}`}</p>{search && <button type="button" onClick={() => setQuery("")} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Clear search<X size={14} aria-hidden="true" /></button>}</div>
        <p role="status" aria-live="polite" className="type-caption mb-ds-md text-accent-foreground">{status === "notebook" ? notebookNotice : status === "curation" ? curation.notice : status}</p>
        {view === "rentals" && rentalResults.length > 0 && <div className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-md border-y border-border py-ds-md"><p className="type-caption max-w-sm text-muted-foreground">Start a shortlist with up to three pieces shown. This adds references, not rental quantities.</p><button type="button" onClick={() => { keepMany(rentalResults.slice(0, 3).map(match => ({ id: match.product.id, kind: "product" as const, title: match.product.name, text: `${match.product.name} · ${match.product.category}. ${match.reasons.join(" ")}` }))); setStatus("notebook"); }} className="ds-button ds-button-secondary gap-ds-sm"><Bookmark size={15} aria-hidden="true" /><span>{rentalResults.length === 1 ? "Save this idea" : `Save first ${Math.min(3, rentalResults.length)} ideas`}</span></button></div>}
        {view === "galleries" && <>
          {galleryError && <p role="status" className="type-body mb-ds-lg border-l-2 border-input bg-secondary p-ds-md">The gallery couldn’t refresh. Last available collections are shown; your saved edit is unchanged.</p>}
          {loading ? <p role="status" className="type-body border-y border-border py-ds-2xl text-muted-foreground">Gathering the published celebrations…</p> : <div className="border-t border-border">
            {galleryResults.slice(0, limits.galleries).map((match, index) => {
              const cover = galleryCover(match.album, albumEntries, true);
              const saved = isSaved("gallery", match.album.id);
              return <article key={match.album.id} id={index === 0 ? "inspiration-photo" : undefined} className={`atelier-gallery-card grid min-w-0 gap-ds-md border-b border-border py-ds-xl sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-ds-lg ${match.className}`}>
                <span aria-hidden="true" className="type-heading text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                <div className="min-w-0"><p className="type-caption text-muted-foreground">{`${match.album.category} · ${galleryPhotos(match.album, albumEntries, true).length} photographs`}</p><h3 className="type-heading atelier-card-heading mt-ds-sm"><Link to={`/gallery/${match.album.id}`} className="underline-offset-4 hover:underline">{match.album.title}</Link></h3>
                  {cover && <Link to={`/gallery/${match.album.id}`} aria-label={`Explore ${match.album.title}`} className="mt-ds-lg block aspect-[16/9] overflow-hidden bg-secondary"><img src={cover.image} alt={cover.alt || match.album.title} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></Link>}
                  <p className="type-body mt-ds-md max-w-2xl text-muted-foreground">{match.album.description || "A collection of considered details from a Gardenia celebration."}</p>
                  <p className="type-caption mt-ds-md text-muted-foreground">{match.moodMatches.length ? `Connected by ${match.moodMatches.slice(0, 3).join(", ")}.` : "A different perspective to explore."}</p>
                  <div className="mt-ds-md flex flex-wrap items-center gap-x-ds-lg gap-y-ds-sm"><Link to={`/gallery/${match.album.id}`} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Explore celebration<ArrowUpRight size={15} aria-hidden="true" /></Link><button type="button" aria-pressed={saved} onClick={() => toggleSave({ id: match.album.id, kind: "gallery", title: match.album.title, text: match.album.description })} className="ds-button ds-button-secondary gap-ds-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground">{saved ? <Check size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}<span>{saved ? "Saved to edit" : "Save idea"}</span></button></div>
                  <details className="mt-ds-sm"><summary className="type-caption min-h-11 cursor-pointer py-ds-sm text-muted-foreground">Refine this direction</summary><div className="flex flex-wrap gap-x-ds-lg">{cover && <button type="button" aria-pressed={curation.taste.liked.includes(cover.id)} onClick={() => { curation.like(cover); setStatus("curation"); }} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><Heart size={15} aria-hidden="true" /><span>{curation.taste.liked.includes(cover.id) ? "Preference noted · undo" : "More like this"}</span></button>}<button type="button" onClick={() => { try { if (chooseAlbum(match.album.id)) setStatus(`Your starting point is now ${match.album.title}.`); else setStatus("This gallery is no longer published. Your current edit is unchanged."); } catch { setStatus("The starting point couldn’t be saved. Your current edit is kept; restore browser storage and try again."); } }} className="type-label min-h-12 underline underline-offset-4">Use as starting point</button><button type="button" onClick={() => model.setReportTarget({ id: match.album.id, kind: "gallery", title: match.album.title, reasons: [match.reason] })} className="type-caption min-h-12 underline underline-offset-4">Report a concern</button></div></details>
                </div>
              </article>;
            })}
          </div>}
        </>}
        {view === "rentals" && <>
          <p className="type-caption mb-ds-lg border-l-2 border-input pl-ds-md text-muted-foreground">Published inventory is a snapshot, not a live stock check. A date refines pricing; the studio confirms availability and final terms.</p>
          <div className="grid items-start gap-ds-lg md:grid-cols-2">
            {rentalResults.slice(0, limits.rentals).map((match, index) => {
              const { product } = match;
              const inquiryOnly = needsRentalInquiry(product);
              const inQuote = cart.filter(line => line.productId === product.id).reduce((sum, line) => sum + line.quantity, 0);
              const stock = validDate && !inquiryOnly ? Math.max(0, available(product.id) - inQuote) : null;
              const raw = quantities[product.id] ?? "1";
              const saved = isSaved("product", product.id);
              const add = () => {
                if (inquiryOnly) return;
                if (!validDate) { selectDate(); return; }
                const quantity = Number(raw);
                if (!/^\d+$/.test(raw) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > (stock || 0)) { setErrors(previous => ({ ...previous, [product.id]: `Choose a whole quantity from 1 to ${stock || 0}.` })); document.getElementById(`atelier-qty-${product.id}`)?.focus(); return; }
                if (!addToCart(product.id, quantity)) { setErrors(previous => ({ ...previous, [product.id]: "This piece couldn’t be added. Check your quote, date and browser storage, or ask the studio. Your existing selections are kept." })); return; }
                setErrors(previous => ({ ...previous, [product.id]: "" }));
                setStatus(`${quantity} × ${product.name} added to your rental quote. Nothing is reserved.`);
                setLastAdded(product.id);
              };
              return <article key={product.id} data-inquiry={inquiryOnly} className={`flex min-w-0 flex-col border border-border bg-card p-ds-md ${match.className}`}>
                <Link to={`/rentals/${product.id}`} state={rentalReturnState} aria-label={`View ${product.name}`} data-photo={!!product.image} className="relative mb-ds-md block aspect-[4/3] overflow-hidden bg-secondary data-[photo=false]:aspect-[16/9]">{!product.image && <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-ds-sm text-muted-foreground"><ImageIcon size={28} strokeWidth={1} aria-hidden="true" /><span className="type-caption">Product photo pending</span></span>}{product.image && <img src={product.image} alt={product.name} loading="lazy" className="h-full w-full object-contain" onError={event => { event.currentTarget.hidden = true; }} />}</Link>
                <div className="flex items-start justify-between gap-ds-md"><p className="type-caption text-muted-foreground">{rentalCategoryShortLabel(product.category)}</p><button type="button" aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${product.name}`} onClick={() => toggleSave({ id: product.id, kind: "product", title: product.name, text: `${product.name} ${product.category} ${match.reasons[0] || ""}` })} className="flex size-11 shrink-0 items-center justify-center border border-input aria-pressed:bg-primary aria-pressed:text-primary-foreground">{saved ? <Check size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}</button></div>
                <h3 className="type-heading atelier-card-heading mt-ds-md"><Link to={`/rentals/${product.id}`} state={rentalReturnState} className="underline-offset-4 hover:underline">{product.name}</Link></h3>
                <p className="type-body mt-ds-sm text-muted-foreground">{match.reasons[0] || "A published piece for your chosen direction."}</p>
                <p className="type-body mt-ds-md font-semibold tabular-nums">{rentalPriceLabel(product, validDate ? rate(product) : product.price)}</p>
                {hasRentalPrice(product) && <p className="type-body text-muted-foreground">{`/ ${product.unitLabel || "piece"} · event day`}</p>}
                <p id={`atelier-stock-${product.id}`} data-unavailable={stock === 0} className="type-caption mt-ds-sm text-muted-foreground data-[unavailable=true]:text-destructive">{inquiryOnly ? "Inquiry only · Studio confirms pricing and allocation" : stock === null ? "Base rate · Select a date for a stock preview" : stock === 0 ? "No additional units in the date snapshot" : `${stock} additional units in snapshot · Studio confirms`}</p>
                {inQuote > 0 && <Link to="/quote" state={rentalReturnState} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Check size={15} aria-hidden="true" /><span>{`${inQuote} already in your quote · Review`}</span></Link>}
                <Link to={`/rentals/${product.id}`} state={rentalReturnState} className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">View photos & details<ArrowUpRight size={15} aria-hidden="true" /></Link>
                <div className="mt-auto pt-ds-md">
                {inquiryOnly ? <Link to={rentalInquiryPath(product)} className="ds-button ds-button-secondary min-h-12 w-full gap-ds-sm">Ask about this piece<ArrowUpRight size={15} aria-hidden="true" /></Link> : <div className="flex flex-wrap items-end gap-ds-sm"><div className="ds-field w-20 shrink-0"><label htmlFor={`atelier-qty-${product.id}`} className="ds-field-label">Quantity</label><input id={`atelier-qty-${product.id}`} aria-label={`Quantity of ${product.name}`} type="number" inputMode="numeric" min="1" step="1" max={stock ?? undefined} disabled={stock === 0} value={raw} aria-invalid={!!errors[product.id]} aria-describedby={`atelier-stock-${product.id}${errors[product.id] ? ` atelier-error-${product.id}` : ""}`} onChange={event => { setQuantities(previous => ({ ...previous, [product.id]: event.target.value })); setErrors(previous => ({ ...previous, [product.id]: "" })); }} className="ds-input min-h-12 w-full min-w-0" /></div><button type="button" onClick={add} disabled={stock === 0} className="ds-button ds-button-primary min-h-12 min-w-0 flex-1 gap-ds-sm whitespace-normal"><Plus size={15} aria-hidden="true" /><span>{stock === 0 ? "Unavailable in snapshot" : validDate ? "Add to quote" : "Select date"}</span></button></div>}
                </div>
                {errors[product.id] && <p id={`atelier-error-${product.id}`} role="alert" className="type-caption mt-ds-sm text-destructive">{errors[product.id]}</p>}
                {lastAdded === product.id && <p role="status" className="type-caption mt-ds-sm text-success-foreground">Added to your quote. Nothing is reserved.</p>}
                <details className="mt-ds-md border-t border-border"><summary className="type-caption min-h-11 cursor-pointer py-ds-sm text-muted-foreground">Why this piece & more options</summary><p className="type-body text-muted-foreground">{match.reasons[0] || "A piece to consider for your direction."}</p><div className="flex flex-wrap gap-x-ds-lg"><button type="button" onClick={() => { dismiss(product.id); setStatus(`${product.name} hidden. Restore hidden pieces below to undo.`); heading.current?.focus({ preventScroll: true }); }} className="type-caption min-h-12 underline underline-offset-4">Hide suggestion</button><button type="button" onClick={() => model.setReportTarget({ id: product.id, kind: "rental", title: product.name, reasons: match.allReasons })} className="type-caption min-h-12 underline underline-offset-4">Report a concern</button></div></details>
              </article>;
            })}
          </div>
          {dismissed.length > 0 && <button type="button" onClick={() => { restore(); setStatus("Hidden rental suggestions restored."); }} className="type-label mt-ds-md min-h-12 underline underline-offset-4">Restore hidden pieces</button>}
        </>}
        {view === "journal" && <div className="divide-y divide-border border-y border-border">
          {journalResults.slice(0, limits.journal).map(({ post, story, score }, index) => {
            const saved = isSaved("story", post.id);
            return <article key={post.id} className="grid min-w-0 gap-ds-md py-ds-xl sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-ds-lg"><BookOpen size={24} strokeWidth={1} aria-hidden="true" className="mt-ds-xs text-muted-foreground" /><div><p className="type-caption text-muted-foreground">{`${story.category} · ${readingTime(story.content)}`}</p><h3 className="type-heading atelier-card-heading mt-ds-sm"><Link to={`/journal/${story.slug}`} className="underline-offset-4 hover:underline">{story.title}</Link></h3><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">{story.excerpt}</p>{score > 0 && <p className="type-caption mt-ds-md text-muted-foreground">Shared details with your selected direction.</p>}<div className="mt-ds-md flex flex-wrap items-center gap-ds-lg"><Link to={`/journal/${story.slug}`} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Read the note<ArrowUpRight size={15} aria-hidden="true" /></Link><button type="button" aria-pressed={saved} onClick={() => toggleSave({ id: post.id, kind: "story", title: story.title, text: `${story.excerpt} ${story.tags.join(" ")}` })} className="ds-button ds-button-secondary gap-ds-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground">{saved ? <Check size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}<span>{saved ? "Saved to edit" : "Save note"}</span></button></div></div></article>;
          })}
        </div>}
        {view === "saved" && <>
          {removed && <div role="status" className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-sm bg-accent p-ds-md"><p className="type-caption">{`Removed ${removed.idea.title}.`}</p><button type="button" onClick={() => { if (keep(removed.idea)) { if (removed.included) setEventPlan(previous => ({ ...previous, inspiration: [...(previous.inspiration || []), removed.idea] })); setRemoved(null); } setStatus("notebook"); }} className="type-label min-h-11 underline underline-offset-4">Undo removal</button></div>}
          <ol className="divide-y divide-border border-y border-border">
            {savedResults.slice(0, limits.saved).map((idea, index) => {
              const published = idea.kind === "gallery" ? galleryAlbums.some(album => album.id === idea.id) : idea.kind === "product" ? products.some(product => product.id === idea.id && product.active) : publicPosts.some(post => post.published && (post.id === idea.id || post.published.slug === idea.id));
              return <li key={`${idea.kind}-${idea.id}`} data-idea-kind={idea.kind} className="flex min-w-0 items-start gap-ds-md py-ds-lg"><span aria-hidden="true" className="type-heading text-muted-foreground">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1"><p className="type-caption text-muted-foreground">{idea.kind === "product" ? "RENTAL REFERENCE · NO QUANTITY" : idea.kind === "gallery" ? "CELEBRATION INSPIRATION" : "JOURNAL NOTE"}</p><h3 className="type-label mt-ds-sm break-words">{published ? <Link to={keepsakePath(idea)} className="inline-flex min-h-11 items-center underline underline-offset-4">{idea.title}</Link> : <span>{idea.title}</span>}</h3><p className="type-body mt-ds-sm line-clamp-3 text-muted-foreground">{idea.text}</p>{!published && <p className="type-caption mt-ds-sm text-muted-foreground">No longer published. Your reference is kept in the brief; ask the studio for details.</p>}<button type="button" onClick={() => { setRemoved({ idea, included: !!eventPlan.inspiration?.some(item => item.kind === idea.kind && item.id === idea.id) }); forget(idea.kind, idea.id); setStatus("notebook"); heading.current?.focus({ preventScroll: true }); }} className="type-caption mt-ds-sm flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><X size={14} aria-hidden="true" />Remove idea</button></div></li>;
            })}
          </ol>
        </>}
        {resultCount === 0 && !(view === "galleries" && loading) && <div className="border border-border bg-secondary p-ds-lg sm:p-ds-xl"><Bookmark size={24} strokeWidth={1} aria-hidden="true" /><h3 className="type-heading atelier-card-heading mt-ds-md">{search || category ? "Let’s widen the search." : view === "saved" ? "Your edit starts with one idea." : "No matches in this edit."}</h3><p className="type-body mt-ds-md max-w-xl text-muted-foreground">{view === "saved" ? "Save a celebration, rental reference or Journal note to build your brief." : "Your direction, price limit, category and hidden-item preferences may narrow the results. This is not the full catalog; your saved ideas and quote are unchanged."}</p><div className="mt-ds-lg flex flex-wrap gap-ds-md">{(search || category) && <button type="button" onClick={() => { setQuery(""); setCategory(""); }} className="ds-button ds-button-secondary">Clear search & category</button>}{view === "saved" ? <button type="button" onClick={() => setView("galleries")} className="ds-button ds-button-primary gap-ds-sm">Explore celebrations<ArrowRight size={16} aria-hidden="true" /></button> : <Link to={view === "rentals" ? "/rentals" : view === "galleries" ? "/gallery" : "/journal"} className="ds-button ds-button-primary">Browse the full collection</Link>}<a href="#atelier-browser-model" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Review preferences</a></div></div>}
        {resultCount > shownCount && <button type="button" onClick={() => setLimits(previous => ({ ...previous, [view]: previous[view] + pageSize }))} className="ds-button ds-button-secondary mt-ds-xl w-full gap-ds-md"><span>{`Show ${Math.min(pageSize, resultCount - shownCount)} more`}</span><Plus size={16} aria-hidden="true" /></button>}
        {view !== "saved" && <div className="mt-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-lg"><p className="type-caption max-w-sm text-muted-foreground">A starting point, not the whole picture.</p><Link to={view === "galleries" ? "/gallery" : view === "journal" ? "/journal" : "/rentals"} className="type-label inline-flex min-h-12 items-center gap-ds-sm border-b border-foreground"><span>{view === "galleries" ? "All celebrations" : view === "journal" ? "Visit the Journal" : "All rental pieces"}</span><ArrowUpRight size={16} aria-hidden="true" /></Link></div>}
      </div>
    </div>
  </section>;
}
