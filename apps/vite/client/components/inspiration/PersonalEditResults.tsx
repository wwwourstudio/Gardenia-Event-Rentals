import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Bookmark, CalendarDays, CircleAlert, Images, Plus, Search, ShoppingBag, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { displayDate, money, useRentals } from "../../lib/rental-store";
import { galleryCover, galleryPhotos, useGallery } from "../../lib/gallery-store";
import { rentalCategoryShortLabel } from "../../lib/rental-categories";
import { useBrowserJepa } from "../../lib/browser-jepa";

export function PersonalEditResults() {
  const model = useBrowserJepa();
  const { matches, mood, image, sourceAlbum, galleries, validDate, dismiss, dismissed, restore, ideas, keep, forget, notebookNotice } = useGardeniaEdit();
  const { products, cart, eventDate, available, addToCart, rate, subtotal, cartValid } = useRentals();
  const { entries, loading, error: galleryError } = useGallery();
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("relevance");
  const [saveTarget, setSaveTarget] = useState("");
  const visibleMatches = matches.filter(match => `${match.product.name} ${match.product.category}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => {
    const price = (product: typeof a.product) => validDate ? rate(product) : product.price;
    return sort === "price-low" ? price(a.product) - price(b.product) : sort === "price-high" ? price(b.product) - price(a.product) : b.score - a.score;
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const quoteHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setErrors({}); }, [eventDate, mood]);
  const focusResults = () => requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  const chooseDate = () => { const input = document.getElementById("edit-event-date"); input?.focus(); input?.scrollIntoView({ block: "center" }); };
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const activeInventory = products.filter(product => product.active).length;
  const returnState = { rentalReturnTo: "/inspiration#edit-results-heading" };
  return <section aria-labelledby="edit-results-heading" className="min-w-0">
    <div className="border-b border-border pb-ds-xl">
      <span className="type-caption text-muted-foreground">03 / CONSIDERED FOR YOU</span>
      <h2 ref={heading} id="edit-results-heading" tabIndex={-1} className="type-heading mt-ds-md scroll-mt-ds-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">A collection, <em>considered.</em></h2>
      <p className="type-body mt-ds-md max-w-2xl text-pretty text-muted-foreground">{editMoods[mood].story}</p>
      <a href="#saved-inspiration" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Bookmark size={15} aria-hidden="true" />{`Review saved ideas (${ideas.length})`}</a>
      <ul className="mt-ds-lg flex flex-wrap gap-ds-sm" aria-label="Your matching context">
        <li className="type-caption border border-border bg-secondary px-ds-md py-ds-sm">{editMoods[mood].title}</li>
        <li className="type-caption border border-border px-ds-md py-ds-sm">{validDate ? displayDate(eventDate) : "Select dates for availability"}</li>
        {image && <li className="type-caption border border-border px-ds-md py-ds-sm">{`${image.palette.direction} image palette`}</li>}
        {sourceAlbum && <li className="type-caption max-w-full break-words border border-border px-ds-md py-ds-sm">{`Inspired by ${sourceAlbum.title}`}</li>}
        {cart.length > 0 && <li className="type-caption border border-border px-ds-md py-ds-sm">{`${cart.length} selected ${cart.length === 1 ? "design" : "designs"} considered`}</li>}
      </ul>
    </div>

    {cart.length > 0 && <aside aria-labelledby="edit-quote-heading" className="my-ds-xl border border-border bg-secondary p-ds-lg">
      <div className="flex flex-wrap items-center justify-between gap-ds-lg">
        <div><h3 ref={quoteHeading} id="edit-quote-heading" tabIndex={-1} className="type-label inline-flex items-center gap-ds-sm"><ShoppingBag size={17} aria-hidden="true" />Your celebration, collected</h3><p className="type-body mt-ds-sm">{`${count} ${count === 1 ? "piece" : "pieces"} · ${money(subtotal)} rental subtotal`}</p></div>
        <Link to="/quote" state={returnState} className="ds-button ds-button-primary min-h-12 gap-ds-md">Review your quote<ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <ul className="mt-ds-lg flex flex-wrap gap-ds-sm" aria-label="Pieces in your quote">{cart.map((line, index) => {
        const product = products.find(item => item.id === line.productId);
        return <li key={line.productId} className={`type-caption inline-flex max-w-full items-center gap-ds-sm border border-border bg-background pl-ds-md ${product?.className || ""}`}><span className="break-words">{`${line.quantity} × ${product?.name || "Unlisted rental"}`}</span><Link to="/quote#quote-items-heading" state={returnState} aria-label={`Edit ${product?.name || "rental"} in your quote`} className="inline-flex min-h-11 shrink-0 items-center px-ds-md underline underline-offset-4">Edit</Link></li>;
      })}</ul>
      <p className="type-caption mt-ds-md text-muted-foreground">Excludes configured charges. No pieces are reserved until the studio confirms your request.</p>
      {(!cartValid || !validDate) && <p role="status" className="type-caption mt-ds-sm flex items-start gap-ds-sm text-destructive"><CircleAlert size={16} className="shrink-0" aria-hidden="true" /><span>{!validDate ? "Select a current or future event date to recheck your quote." : "Some selected quantities need review for this date. Open your quote to adjust them."}</span></p>}
    </aside>}

    <div className="my-ds-xl flex flex-wrap items-center justify-between gap-ds-md">
      <h3 className="type-label">Pieces to bring the feeling to life</h3>
      <Link to="/rentals#rental-collection" className="type-caption inline-flex min-h-11 items-center gap-ds-sm border-b border-border hover:border-foreground">All rental pieces<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{`${editMoods[mood].title}: ${matches.length} rental suggestions and ${galleries.length} gallery collections. ${validDate ? `Availability checked against the rental calendar for ${displayDate(eventDate)}.` : "Select dates for rental availability."}`}</p>
    <p role="status" aria-live="polite" className="type-caption text-muted-foreground">{message}</p>
    {matches.length ? <>
      <div className="mb-ds-xl grid items-end gap-ds-md sm:grid-cols-[minmax(0,1fr)_auto]"><div className="ds-field"><label htmlFor="atelier-piece-search" className="ds-field-label">Find within your recommendations</label><div className="relative"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" /><input id="atelier-piece-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="A piece or a category" className="ds-input min-h-12 w-full pl-ds-2xl" /></div></div><div className="ds-field"><label htmlFor="atelier-piece-sort" className="ds-field-label">Sort pieces</label><select id="atelier-piece-sort" value={sort} onChange={event => setSort(event.target.value)} className="ds-input min-h-12"><option value="relevance">Best match</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div><p role="status" className="type-caption text-muted-foreground sm:col-span-2">{`${visibleMatches.length} of ${matches.length} suggested designs shown · original product photos are never personalized`}</p></div>
      {!visibleMatches.length && <div className="border border-border bg-secondary p-ds-lg"><h4 className="type-label">No pieces match that search.</h4><p className="type-body mt-ds-sm text-muted-foreground">Your styling direction and selected rentals are unchanged.</p><button type="button" onClick={() => setQuery("")} className="ds-button ds-button-secondary mt-ds-md min-h-12">Clear recommendation search</button></div>}
      <div className="grid items-start gap-x-ds-lg gap-y-ds-xl sm:grid-cols-2 xl:grid-cols-3">
        {visibleMatches.map((match, index) => {
          const { product } = match;
          const stock = validDate ? available(product.id) : null;
          const unavailable = stock === 0;
          const raw = quantities[product.id] ?? "1";
          const qty = Number(raw);
          const issue = errors[product.id];
          const add = () => {
            if (!validDate) { chooseDate(); return; }
            if (!/^\d+$/.test(raw) || !Number.isSafeInteger(qty) || qty < 1 || qty > (stock || 0)) { setErrors(previous => ({ ...previous, [product.id]: `Choose a whole quantity from 1 to ${stock}.` })); document.getElementById(`edit-qty-${product.id}`)?.focus(); return; }
            if (!addToCart(product.id, qty)) { setErrors(previous => ({ ...previous, [product.id]: "Availability changed. Choose fewer pieces or another date." })); return; }
            setMessage(`${qty} × ${product.name} added to your quote. More pieces to complement your selection are shown below.`);
            requestAnimationFrame(() => { (matches.length === 1 ? quoteHeading.current : heading.current)?.focus({ preventScroll: true }); });
          };
          return <article key={product.id} className={`min-w-0 ${match.className}`}>
            <div className="relative">
              <Link to={`/rentals/${product.id}`} state={returnState} aria-label={`View ${product.name}`} className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-secondary"><Images size={25} strokeWidth={1} aria-hidden="true" className="pointer-events-none absolute text-muted-foreground" />{product.image && <img key={product.image} src={product.image} alt={product.name} loading="lazy" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</Link>
              <button type="button" onClick={() => { dismiss(product.id); setMessage(`${product.name} hidden from this edit.`); focusResults(); }} aria-label={`Hide suggestion: ${product.name}`} className="type-label absolute right-ds-sm top-ds-sm flex min-h-11 items-center justify-center gap-ds-sm bg-background px-ds-md text-foreground hover:bg-secondary"><X size={15} aria-hidden="true" />Hide</button>
            </div>
            <p className="type-caption mt-ds-md text-muted-foreground">{rentalCategoryShortLabel(product.category)}</p>
            <h4 className="type-label mt-ds-xs text-foreground"><Link to={`/rentals/${product.id}`} state={returnState} className="underline-offset-4 hover:underline">{product.name}</Link></h4>
            <button type="button" aria-pressed={ideas.some(idea => idea.kind === "product" && idea.id === product.id)} onClick={() => {
              setSaveTarget(`product-${product.id}`);
              if (ideas.some(idea => idea.kind === "product" && idea.id === product.id)) forget("product", product.id);
              else keep({ id: product.id, kind: "product", title: product.name, text: `${product.name} ${product.category} ${match.reasons[0] || ""}` });
            }} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 aria-pressed:text-accent-foreground"><Bookmark size={15} aria-hidden="true" />{ideas.some(idea => idea.kind === "product" && idea.id === product.id) ? "Saved · remove" : "Save idea"}</button>
            {saveTarget === `product-${product.id}` && <p role="status" className="type-caption text-muted-foreground">{notebookNotice}</p>}
            <p className="type-body mt-ds-sm">{`${money(validDate ? rate(product) : product.price)} / rental unit`}</p>
            {!validDate && <p className="type-caption text-muted-foreground">Base rate · Date-specific pricing may vary</p>}
            <p data-unavailable={unavailable} data-limited={stock !== null && stock > 0 && stock <= 3} className="type-caption inline-flex items-start gap-ds-sm text-muted-foreground data-[unavailable=true]:text-destructive data-[limited=true]:text-warning-foreground"><CalendarDays size={14} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>{stock === null ? "Select dates for availability" : unavailable ? "Unavailable on your date" : stock <= 3 ? `Limited · ${stock} in the rental calendar` : `${stock} in the rental calendar`}</span></p>
            <div className="mt-ds-md flex items-end gap-ds-sm">
              <div className="ds-field w-20 shrink-0"><label htmlFor={`edit-qty-${product.id}`} className="ds-field-label">Qty</label><input id={`edit-qty-${product.id}`} aria-label={`Quantity of ${product.name}`} aria-invalid={!!issue} aria-describedby={issue ? `edit-qty-error-${product.id}` : undefined} type="number" inputMode="numeric" min="1" max={stock ?? undefined} step="1" value={raw} disabled={unavailable} onChange={event => { setQuantities(previous => ({ ...previous, [product.id]: event.target.value })); setErrors(previous => ({ ...previous, [product.id]: "" })); }} className="ds-input min-h-12 w-full min-w-0" /></div>
              <button type="button" onClick={add} disabled={unavailable} className="ds-button ds-button-primary min-h-12 min-w-0 flex-1 gap-ds-sm whitespace-normal px-ds-md disabled:cursor-not-allowed disabled:opacity-50">{validDate ? <Plus size={15} className="shrink-0" aria-hidden="true" /> : <CalendarDays size={15} className="shrink-0" aria-hidden="true" />}{unavailable ? "Unavailable" : validDate ? "Add to quote" : "Select dates"}</button>
            </div>
            {issue && <p id={`edit-qty-error-${product.id}`} role="alert" className="type-caption mt-ds-sm text-destructive">{issue}</p>}
            <details className="jepa-explanation mt-ds-md border-b border-border">
              <summary className="type-label min-h-12 cursor-pointer py-ds-sm">Why this piece?</summary>
              <p className="type-body text-muted-foreground">{match.reasons[0] || "A styling suggestion for your chosen event direction."}</p>
              <p className="type-caption mt-ds-sm text-muted-foreground">Styling rules, not learned photo preferences. Change your event details to refine these pieces.</p>
              <details className="mt-ds-sm"><summary className="type-caption min-h-11 cursor-pointer py-ds-sm underline underline-offset-4">All styling inputs</summary><ul className="list-disc space-y-ds-sm pl-ds-lg" aria-label={`Ranking inputs for ${product.name}`}>{match.allReasons.map((reason, reasonIndex) => <li key={reasonIndex} className="type-body text-muted-foreground">{reason}</li>)}</ul></details>
              <div className="flex flex-wrap gap-x-ds-lg"><a href="#edit-details-heading" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Refine event details</a><button type="button" onClick={() => model.setReportTarget({ id: product.id, kind: "rental", title: product.name, reasons: ["Styling rules only; no learned JEPA preference weighting.", ...match.allReasons] })} className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Report a concern</button></div>
            </details>
          </article>;
        })}
      </div>
      <p className="type-caption mt-ds-xl border-t border-border pt-ds-md text-muted-foreground">Suggestions are styling ideas, not verified packages. Check each listing for dimensions and inclusions; stock and venue suitability need studio confirmation.</p>
    </> : <div className="border-y border-border bg-secondary p-ds-xl lg:p-ds-2xl">
      <h4 className="type-heading">{activeInventory ? "A little room for discovery." : "Let’s find your pieces, personally."}</h4>
      <p className="type-body mt-ds-md max-w-2xl text-pretty text-muted-foreground">{!activeInventory ? "There are no published rental listings to match right now. Explore the galleries below, then ask the studio about pieces for your setting." : cart.length ? "Your selected pieces are kept in your quote. Explore another mood or ask the studio for a finishing touch." : "No further pieces match this direction. Try another mood, restore hidden suggestions, or explore the full collection."}</p>
      <div className="mt-ds-lg flex flex-wrap gap-ds-md"><Link to="/request-quote?service=rentals" className="ds-button ds-button-primary min-h-12 gap-ds-md">Ask the studio<ArrowUpRight size={16} aria-hidden="true" /></Link>{activeInventory > 0 && <Link to="/rentals#rental-collection" className="ds-button ds-button-secondary min-h-12">Browse all rentals</Link>}</div>
    </div>}
    {dismissed.length > 0 && <button type="button" onClick={() => { restore(); setMessage("Hidden suggestions restored."); focusResults(); }} className="type-caption mt-ds-md min-h-11 underline underline-offset-4">Restore hidden suggestions</button>}

    <section aria-labelledby="edit-galleries-heading" className="mt-ds-2xl border-t border-border pt-ds-xl lg:mt-ds-3xl">
      <div className="flex flex-wrap items-end justify-between gap-ds-lg"><div><p className="type-caption mb-ds-sm text-muted-foreground">THE FEELING, IN FULL</p><h3 id="edit-galleries-heading" className="type-heading">Stories with a similar <em>soul.</em></h3></div><Link to="/gallery" className="type-caption inline-flex min-h-11 items-center gap-ds-sm border-b border-border hover:border-foreground">All galleries<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
      <p className="type-body mt-ds-md max-w-2xl text-muted-foreground">Original Gardenia gatherings, chosen for their mood. Photography is inspiration, not a rental inventory.</p>
      {loading ? <p role="status" className="type-body mt-ds-xl text-muted-foreground">Gathering your gallery suggestions…</p> : <div className="mt-ds-xl grid items-start gap-ds-xl md:grid-cols-2">
        {galleries.map((match, index) => {
          const cover = galleryCover(match.album, entries, true);
          return <article key={match.album.id} data-featured={index === 0} className={`min-w-0 data-[featured=true]:md:col-span-2 ${match.className}`}>
            <Link to={`/gallery/${match.album.id}`} aria-label={`Explore ${match.album.title}`} data-featured={index === 0} className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-secondary data-[featured=true]:md:aspect-[2.4/1]">
              <Images size={28} className="pointer-events-none absolute text-muted-foreground" aria-hidden="true" />{cover && <img key={cover.image} src={cover.image} alt={cover.alt} loading="lazy" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
              <span className="type-caption pointer-events-none absolute bottom-ds-md right-ds-md inline-flex items-center gap-ds-sm bg-background px-ds-md py-ds-sm text-foreground">{`${galleryPhotos(match.album, entries, true).length} photos`}<ArrowUpRight size={15} aria-hidden="true" /></span>
            </Link>
            <h4 className="type-heading mt-ds-md"><Link to={`/gallery/${match.album.id}`} className="hover:text-muted-foreground">{match.album.title}</Link></h4>
            <div className="mt-ds-sm flex flex-wrap items-center gap-x-ds-lg">
              <Link to={`/gallery/${match.album.id}`} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">View collection<ArrowUpRight size={15} aria-hidden="true" /></Link>
              <button type="button" aria-pressed={ideas.some(idea => idea.kind === "gallery" && idea.id === match.album.id)} onClick={() => {
                setSaveTarget(`gallery-${match.album.id}`);
                if (ideas.some(idea => idea.kind === "gallery" && idea.id === match.album.id)) forget("gallery", match.album.id);
                else keep({ id: match.album.id, kind: "gallery", title: match.album.title, text: match.album.description });
              }} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 aria-pressed:text-accent-foreground"><Bookmark size={15} aria-hidden="true" />{ideas.some(idea => idea.kind === "gallery" && idea.id === match.album.id) ? "Saved · remove" : "Save idea"}</button>
              {ideas.length > 0 && <a href="#saved-inspiration" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Review saved ideas</a>}
            </div>
            {saveTarget === `gallery-${match.album.id}` && <p role="status" className="type-caption text-muted-foreground">{notebookNotice}</p>}
            <details className="jepa-explanation mt-ds-sm border-b border-border">
              <summary className="type-label min-h-12 cursor-pointer py-ds-sm">Why this collection?</summary>
              <p className="type-body text-muted-foreground">{match.moodMatches.length ? `Its descriptions echo your mood: ${match.moodMatches.slice(0, 3).join(", ")}.` : "A different direction to explore from the published galleries."}</p>
              {match.paletteMatches.length > 0 && <p className="type-body mt-ds-sm text-muted-foreground">{`Palette connections: ${match.paletteMatches.slice(0, 3).join(", ")}.`}</p>}
              {match.explanation && match.explanation.preferences.length > 0 && <ul className="mt-ds-sm flex flex-wrap gap-ds-sm" aria-label={`Preference inputs for ${match.album.title}`}>{match.explanation.preferences.map((preference, preferenceIndex) => <li key={preference.id} className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs">{`${preference.category} · influence ${preference.weight}/5`}</li>)}</ul>}
              <p className="type-caption mt-ds-sm text-muted-foreground">{match.explanation ? "Local JEPA compares descriptions, not images. These are preference inputs, not match guarantees." : "Chosen with styling rules. Learned preferences did not affect this order."}</p>
              <div className="mt-ds-sm">
                <p className="type-body text-muted-foreground">Change your mood or adjust preferences for a different direction.</p>
                <div className="mt-ds-sm flex flex-wrap gap-x-ds-lg"><a href="#jepa-preferences" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Adjust preferences</a><a href="#edit-mood-heading" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Change mood</a></div>
                <button type="button" onClick={() => model.setReportTarget({ id: match.album.id, kind: "gallery", title: match.album.title, reasons: [match.reason, `Mood words: ${match.moodMatches.join(", ") || "none"}. Palette words: ${match.paletteMatches.join(", ") || "none"}.`, `Rule score ${match.baseScore}; model adjustment ${match.learnedContribution.toFixed(3)}.`, ...(match.explanation ? match.explanation.preferences.map(p => `Approved ${p.category} · weight ${p.weight}/5 · similarity ${p.similarity.toFixed(3)}`) : ["Learned ordering off or unavailable; no learned preferences contributed."])] })} className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Report a concern</button>
              </div>
            </details>
          </article>;
        })}
      </div>}
      {!loading && !galleries.length && <div className="mt-ds-lg border border-border bg-secondary p-ds-lg"><h4 className="type-label">No gallery suggestions available yet</h4><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Your mood and event details are intact. Browse the library or ask the studio for a personal starting point.</p><div className="mt-ds-md flex flex-wrap gap-ds-sm"><Link to="/gallery" className="ds-button ds-button-secondary">Browse galleries</Link><Link to="/contact" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Ask the studio</Link></div></div>}
      {galleryError && <p role="status" className="type-caption mt-ds-lg text-muted-foreground">Some saved gallery updates couldn’t be loaded. These are the collections currently available in this browser.</p>}
    </section>
  </section>;
}
