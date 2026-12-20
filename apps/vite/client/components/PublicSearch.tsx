import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { Link } from "react-router-dom";
import { ArrowUpRight, Search, Sparkles, X } from "lucide-react";
import { useRentals } from "../lib/rental-store";
import { useJournal } from "../lib/journal-store";
import { useGallery } from "../lib/gallery-store";
import { useBrowserJepa } from "../lib/browser-jepa";
import { useGardeniaEdit } from "../lib/gardenia-edit";
import { editMoods } from "../lib/gardenia-matching";
import { allowsRecommendation } from "../lib/recommendation-policy";
import { searchPublicCatalog, suggestPublicSearches, suggestedSearchPlaces, type PublicSearchResult, type SearchSection } from "../lib/public-search-discovery";
import "./public-search.css";

type SearchScope = "all" | SearchSection;
const destinations: PublicSearchResult[] = [
  { id: "rentals", title: "The rental collection", detail: "Rentals", keywords: "Browse pieces choose dates build a rental quote", to: "/rentals#rental-collection", section: "Explore Gardenia", className: "search-rentals" },
  { id: "gallery", title: "Galleries", detail: "Inspiration", keywords: "Wedding flowers celebrations tablescapes finishing details", to: "/gallery", section: "Explore Gardenia", className: "search-galleries" },
  { id: "atelier", title: "Atelier / Inspiration", detail: "Your personal edit", keywords: "Save inspiration explore style-led rental suggestions", to: "/inspiration", section: "Explore Gardenia", className: "search-atelier" },
  { id: "planner", title: "Planning desk", detail: "Planning tools", keywords: "Table calculator event checklist downloadable event brief", to: "/planner", section: "Explore Gardenia", className: "search-planner" },
  { id: "services", title: "Floral design & event styling", detail: "Services", keywords: "Discover Gardenia services flowers celebration", to: "/services", section: "Explore Gardenia", className: "search-services" },
  { id: "journal", title: "Blog / Journal", detail: "Design notes", keywords: "Stories flowers art of gathering", to: "/journal", section: "Explore Gardenia", className: "search-journal" },
  { id: "contact", title: "Contact the studio", detail: "A little guidance", keywords: "Ask about a piece venue planning support", to: "/contact", section: "Explore Gardenia", className: "search-contact" },
  { id: "inquiry", title: "Request a design quote", detail: "Floral & styling inquiries", keywords: "Tell studio floral design event styling needs", to: "/request-quote", section: "Explore Gardenia", className: "search-inquiry" },
  { id: "custom", title: "Custom pieces", detail: "Made for your occasion", keywords: "Explore custom pieces", to: "/custom-pieces", section: "Explore Gardenia", className: "search-custom" },
  { id: "about", title: "About Gardenia", detail: "Meet the studio", keywords: "Studio flowers settings story", to: "/about", section: "Explore Gardenia", className: "search-about" },
];

export function PublicSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const pointerOutside = useRef(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const term = useDeferredValue(query).trim();
  const { products, eventPlan, eventDate, available } = useRentals();
  const { publicPosts } = useJournal();
  const { publicAlbums, loading, error } = useGallery();
  const { active, scoreMetadata, approvedPreferences } = useBrowserJepa();
  const { ideas, mood, explored, recommendationPreferences, validDate } = useGardeniaEdit();

  const catalog = useMemo<PublicSearchResult[]>(() => [
    ...products.filter(item => item.active).map(item => ({ id: `piece-${item.id}`, title: item.name, detail: item.category, keywords: item.description, to: `/rentals/${encodeURIComponent(item.id)}`, section: "Rental pieces" as const, className: item.className || "search-piece" })),
    ...publicAlbums.map(album => ({ id: `gallery-${album.id}`, title: album.title, detail: album.category, keywords: album.description, to: `/gallery/${encodeURIComponent(album.id)}`, section: "Galleries" as const, className: album.className || "search-gallery" })),
    // Search only published snapshots; owner drafts never enter suggestions.
    ...publicPosts.flatMap(post => post.published ? [{ id: `story-${post.id}`, title: post.published.title, detail: post.published.category, keywords: `${post.published.excerpt} ${post.published.tags.join(" ")}`, to: `/journal/${encodeURIComponent(post.published.slug)}`, section: "Journal stories" as const, className: "search-story" }] : []),
    ...destinations,
  ], [products, publicAlbums, publicPosts]);
  const context = useMemo(() => [
    explored ? `${editMoods[mood].title} ${editMoods[mood].terms.join(" ")}` : "",
    ...eventPlan.focus,
    ...ideas.map(idea => `${idea.title} ${idea.text}`),
    ...recommendationPreferences.preferredCategories,
    ...approvedPreferences.map(preference => Array.from({ length: preference.weight }, () => preference.category).join(" ")),
  ].join(" ").trim(), [explored, mood, eventPlan.focus, ideas, recommendationPreferences.preferredCategories, approvedPreferences]);
  // A hide/budget/availability preference governs predictions, never explicit
  // catalog search. Merely searching does not approve a learned preference.
  const suggestionCatalog = useMemo(() => {
    const eligible = new Set(products.filter(item => item.active && allowsRecommendation(item, recommendationPreferences, eventDate, validDate, validDate ? available(item.id) : undefined)).map(item => `piece-${item.id}`));
    return catalog.filter(item => item.section !== "Rental pieces" || eligible.has(item.id));
  }, [catalog, products, recommendationPreferences, eventDate, validDate, available]);
  const discovery = useMemo(() => {
    if (!open) return { allResults: [] as PublicSearchResult[], suggestions: [] as ReturnType<typeof suggestPublicSearches> };
    const scorer = active ? scoreMetadata : undefined;
    return {
      allResults: term ? searchPublicCatalog(catalog, term, context, scorer) : suggestedSearchPlaces(suggestionCatalog, context, scorer),
      suggestions: suggestPublicSearches(suggestionCatalog, term, context, scorer),
    };
  }, [open, term, catalog, suggestionCatalog, context, active, scoreMetadata]);
  const results = scope === "all" || !term ? discovery.allResults : discovery.allResults.filter(item => item.section === scope);
  const resetList = () => { if (list.current) list.current.scrollTop = 0; };
  const exploreTerm = (value: string) => { setQuery(value); setScope("all"); resetList(); input.current?.focus(); };
  const guidance = active
    ? context ? "Shaped by your saved ideas and approved preferences." : "On-device matching of published descriptions."
    : context ? "Style-based fallback from your saved details." : "Style-based fallback; learned matching is not active.";

  useEffect(() => {
    if (!open || !dialog.current) return;
    const element = dialog.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery(""); setScope("all");
    if (!element.open) element.showModal();
    input.current?.focus();
    const releaseScroll = lockPageScroll();
    return () => { element.close(); releaseScroll(); previous?.focus({ preventScroll: true }); };
  }, [open]);

  return <dialog ref={dialog} id="gardenia-search" aria-labelledby="public-search-title" aria-describedby="public-search-help" className="public-search m-auto overflow-hidden border border-border bg-background p-0 text-foreground" onCancel={event => { event.preventDefault(); onClose(); }} onPointerDown={event => {
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerOutside.current = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  }} onClick={event => { if (event.target === event.currentTarget && pointerOutside.current) onClose(); }} onKeyDown={event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target !== input.current && !list.current?.contains(event.target as Node)) return;
    const links = Array.from(list.current?.querySelectorAll<HTMLAnchorElement>("a[data-search-result]") ?? []);
    if (event.key === "Enter" && event.target === input.current && term && query.trim() === term && links[0]) { event.preventDefault(); links[0].click(); return; }
    if (!["ArrowDown", "ArrowUp"].includes(event.key) || !links.length) return;
    event.preventDefault();
    const current = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === "ArrowUp" && current === 0) { input.current?.focus(); return; }
    const next = current < 0 ? (event.key === "ArrowDown" ? 0 : links.length - 1) : (current + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
    links[next].focus({ preventScroll: true }); links[next].scrollIntoView({ block: "nearest" });
  }}>
    <header className="flex shrink-0 items-center justify-between gap-ds-md px-ds-md pb-ds-md pt-ds-lg sm:px-ds-lg">
      <h2 id="public-search-title" className="type-heading text-balance">Find your next detail.</h2>
      <button type="button" onClick={onClose} aria-label="Close search" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><X size={20} strokeWidth={1.5} aria-hidden="true" /></button>
    </header>
    <div className="shrink-0 px-ds-md sm:px-ds-lg">
      <label htmlFor="gardenia-search-input" className="ds-field-label sr-only">Search Gardenia</label>
      <div className="relative">
        <Search size={20} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input ref={input} id="gardenia-search-input" type="search" autoComplete="off" spellCheck={false} maxLength={160} value={query} onChange={event => { setQuery(event.target.value); resetList(); }} placeholder="A piece, a mood, an idea…" aria-controls="gardenia-search-results" aria-describedby="public-search-guidance" className="ds-input w-full pl-ds-2xl pr-ds-2xl" />
        {query && <button type="button" onClick={() => exploreTerm("")} aria-label="Clear search" className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><X size={16} aria-hidden="true" /></button>}
      </div>
      {discovery.suggestions.length > 0 && <div role="group" aria-label="Suggested searches" className="mt-ds-sm flex flex-wrap items-center gap-ds-sm">
        {discovery.suggestions.map((idea, index) => <button key={idea.query} type="button" title={idea.label} onClick={() => exploreTerm(idea.query)} className={`search-prediction ds-button ds-button-secondary ${idea.className}`}><span className="max-w-40 truncate">{idea.label}</span><ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" /></button>)}
      </div>}
      <p id="public-search-guidance" className="type-caption mt-ds-sm flex items-start gap-ds-sm text-muted-foreground"><Sparkles size={14} aria-hidden="true" className="mt-ds-xs shrink-0" /><span><span className="type-label">JEPA prototype.</span>{` ${guidance}`}</span></p>
    </div>
    <div className="flex shrink-0 items-center justify-between gap-ds-md px-ds-md pb-ds-xs pt-ds-sm sm:px-ds-lg">
      <p role="status" aria-live="polite" aria-atomic="true" className="type-label text-muted-foreground">{term ? `${results.length} ${results.length === 1 ? "result" : "results"}` : context ? "A few ideas for you" : "Start exploring"}</p>
      {term ? <div className="flex items-center gap-ds-sm"><label htmlFor="gardenia-search-scope" className="sr-only">Filter search results</label><select id="gardenia-search-scope" value={scope} onChange={event => { setScope(event.target.value as SearchScope); resetList(); }} className="search-scope ds-input max-w-40 bg-background px-ds-sm">
        <option value="all">All results</option>
        <option value="Rental pieces">Rentals</option>
        <option value="Galleries">Galleries</option>
        <option value="Journal stories">Blog</option>
        <option value="Explore Gardenia">Pages</option>
      </select></div> : <span className="type-caption hidden text-muted-foreground sm:inline" aria-hidden="true">↑ ↓ to explore</span>}
    </div>
    <div ref={list} id="gardenia-search-results" aria-label="Search results" aria-busy={query.trim() !== term} className="min-h-0 overflow-y-auto px-ds-md pb-ds-sm sm:px-ds-lg">
      <ul>
        {results.map((item, index) => <li key={item.id} className={item.className}>
          <Link data-search-result to={item.to} onClick={onClose} title={`${item.title} · ${item.detail}`} className="group flex min-h-12 items-center justify-between gap-ds-sm border-b border-border/60 px-ds-sm py-ds-sm hover:bg-secondary focus-visible:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
            <span className="type-body min-w-0 flex-1 truncate">{item.title}</span>
            <span className="type-caption hidden max-w-40 truncate text-muted-foreground sm:block">{item.section === "Rental pieces" ? `Rental · ${item.detail}` : item.section === "Galleries" ? "Gallery" : item.section === "Journal stories" ? "Blog" : item.detail}</span>
            <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted-foreground group-hover:text-foreground" />
          </Link>
        </li>)}
      </ul>
      {!results.length && <div className="bg-secondary p-ds-md">
        <h3 className="type-label">{scope !== "all" && discovery.allResults.length ? "Try another section." : "No match just yet."}</h3>
        <p className="type-body mt-ds-xs text-muted-foreground">{scope !== "all" && discovery.allResults.length ? "Your search has matches elsewhere." : "Try a shorter detail, or ask the studio."}</p>
        <div className="mt-ds-sm flex flex-wrap items-center gap-ds-md"><button type="button" onClick={() => scope !== "all" && discovery.allResults.length ? setScope("all") : exploreTerm("")} className="ds-button ds-button-secondary">{scope !== "all" && discovery.allResults.length ? "Show all results" : "Clear search"}</button><Link to="/contact" onClick={onClose} className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Ask the studio</Link></div>
      </div>}
      {(loading || error) && <p role="status" className="type-caption py-ds-sm text-muted-foreground">{loading ? "Gallery results are loading; other sections are ready." : "Gallery results are unavailable; other sections still work."}</p>}
    </div>
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-x-ds-lg border-t border-border bg-secondary px-ds-md sm:px-ds-lg">
      <nav aria-label="Search shortcuts" className="flex flex-wrap gap-ds-md">
        <Link to="/rentals" onClick={onClose} className="type-label inline-flex min-h-11 items-center hover:underline focus-visible:underline">Rentals</Link>
        <Link to="/inspiration" onClick={onClose} className="type-label inline-flex min-h-11 items-center hover:underline focus-visible:underline">Atelier</Link>
        <Link to="/gallery" onClick={onClose} className="type-label inline-flex min-h-11 items-center hover:underline focus-visible:underline">Gallery</Link>
        <Link to="/journal" onClick={onClose} className="type-label inline-flex min-h-11 items-center hover:underline focus-visible:underline">Blog</Link>
      </nav>
      <p className="type-caption py-ds-sm text-muted-foreground">Availability is checked in your quote.</p>
      <p id="public-search-help" className="sr-only">Type to search rentals, galleries, blog stories, and pages. Suggestions use published descriptions, saved ideas, and approved preferences, not live availability. Use Tab for suggested searches, up and down arrows for results, Enter to open, and Escape to close.</p>
    </footer>
  </dialog>;
}
