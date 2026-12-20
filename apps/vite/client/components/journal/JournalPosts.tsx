import { useEffect, useMemo, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronDown, Search, X } from "lucide-react";
import { journalCategories, plainText, readingTime } from "../../lib/journal-types";
import { useJournalGuidance } from "../../lib/use-journal-guidance";
import { useWebsitePhotography } from "../../lib/website-photography";
import { usePublicWebsite } from "../../lib/public-website";
import { JournalFeatured } from "./JournalFeatured";
import { JournalReadingDesk } from "./JournalReadingDesk";
import { JournalImage } from "./JournalImage";

const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const pageSize = 6;

export function JournalPosts() {
  const { journalIndex: publicPosts } = useWebsitePhotography();
  const { loading, error, retry, useLocalContent } = usePublicWebsite();
  const { assess } = useJournalGuidance();
  const assessments = useMemo(() => new Map(publicPosts.map(post => [post.id, assess(post.published!)])), [publicPosts, assess]);
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const category = params.get("category") || "All stories";
  const query = params.get("q") || "";
  const order = ["newest", "title"].includes(params.get("sort") || "") ? params.get("sort")! : "curated";
  const searchInput = useRef<HTMLInputElement>(null);
  const resultsStatus = useRef<HTMLParagraphElement>(null);
  const focusPage = useRef(false);
  const searchTerm = query.trim();
  const hasCategory = category !== "All stories";
  const hasFilters = hasCategory || Boolean(searchTerm);
  const curated = !hasFilters && order === "curated";
  const categories = [...new Set([...journalCategories, ...publicPosts.map(post => post.published!.category)])]
    .filter(item => publicPosts.some(post => post.published!.category === item));
  const terms = normalize(searchTerm).split(/\s+/).filter(Boolean);
  const filtered = publicPosts.filter(post => {
    const story = post.published!;
    if (hasCategory && story.category !== category) return false;
    const text = normalize(`${story.title} ${story.excerpt} ${story.category} ${story.author} ${story.tags.join(" ")} ${plainText(story.content)}`);
    return terms.every(term => text.includes(term));
  }).sort((a, b) => {
    if (order === "newest") return (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0) || a.published!.title.localeCompare(b.published!.title);
    if (order === "title") return a.published!.title.localeCompare(b.published!.title);
    return (assessments.get(b.id)?.score || 0) - (assessments.get(a.id)?.score || 0) || a.published!.title.localeCompare(b.published!.title);
  });
  const featuredPosts = curated ? filtered.slice(0, 1) : [];
  const stories = filtered.filter(post => !featuredPosts.some(featured => featured.id === post.id));
  const pageCount = Math.max(1, Math.ceil(stories.length / pageSize));
  const requestedPage = Number(params.get("page") || 1);
  const page = Math.min(pageCount, Math.max(1, Number.isSafeInteger(requestedPage) ? requestedPage : 1));
  const visible = stories.slice((page - 1) * pageSize, page * pageSize);
  const showArchive = stories.length > 0 || !featuredPosts.length;
  const returnState = { journalReturnTo: `${location.pathname}${location.search}#journal-stories` };
  const pageNumbers = Array.from({ length: pageCount }, (_, index) => index + 1)
    .filter(number => number === 1 || number === pageCount || Math.abs(number - page) <= 1);

  useEffect(() => {
    if (!focusPage.current) return;
    focusPage.current = false;
    const frame = requestAnimationFrame(() => {
      const heading = document.getElementById("journal-results-heading");
      if (navigator.userActivation?.hasBeenActive !== false) heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key]);

  const filterLink = (changes: Record<string, string>) => {
    const next = new URLSearchParams(location.search);
    next.delete("page");
    Object.entries(changes).forEach(([key, value]) => {
      if (!value || (key === "category" && value === "All stories") || (key === "sort" && value === "curated")) next.delete(key);
      else next.set(key, value);
    });
    return { pathname: location.pathname, search: next.toString() ? `?${next}` : "", hash: location.hash };
  };
  const updateFilters = (changes: Record<string, string>) => navigate(filterLink(changes), { replace: true, preventScrollReset: true });
  const clearFilters = () => updateFilters({ q: "", category: "" });
  const pageLink = (number: number) => {
    const next = new URLSearchParams(location.search);
    if (number === 1) next.delete("page"); else next.set("page", String(number));
    return { pathname: location.pathname, search: next.toString() ? `?${next}` : "", hash: "#journal-results-heading" };
  };

  return <section id="journal-stories" aria-label="Browse the Journal" className="journal-library journal-shell editorial-shell pb-ds-2xl">
    <div className="journal-browse-controls grid gap-ds-lg border-y border-border py-ds-lg">
      <nav aria-label="Journal topics" className="hidden min-w-0 xl:block">
        <ul className="flex flex-wrap items-center gap-x-ds-lg gap-y-ds-xs">
          <li><Link to={filterLink({ category: "" })} replace preventScrollReset aria-current={!hasCategory ? "page" : undefined} className="journal-topic-link type-label inline-flex min-h-11 items-center py-ds-sm text-muted-foreground">All stories</Link></li>
          {categories.map((item, index) => <li key={item} data-category={item}>
            <Link to={filterLink({ category: item })} replace preventScrollReset aria-current={category === item ? "page" : undefined} className="journal-topic-link type-label inline-flex min-h-11 items-center py-ds-sm text-muted-foreground">{item}</Link>
          </li>)}
          {hasCategory && !categories.includes(category) && <li><span aria-current="page" className="journal-topic-link type-label inline-flex min-h-11 items-center py-ds-sm">{category}</span></li>}
        </ul>
      </nav>
      <div className="ds-field xl:hidden">
        <label htmlFor="journal-story-topic" className="ds-field-label">Topic</label>
        <select id="journal-story-topic" value={category} aria-controls="journal-results" onChange={event => updateFilters({ category: event.target.value })} className="ds-input w-full">
          <option value="All stories">All stories</option>
          {categories.map((item, index) => <option key={item} value={item}>{item}</option>)}
          {hasCategory && !categories.includes(category) && <option value={category}>{category}</option>}
        </select>
      </div>
      <form role="search" aria-label="Search the Journal" onSubmit={event => {
        event.preventDefault();
        const target = document.getElementById("journal-results-heading") || document.getElementById("journal-featured-title") || resultsStatus.current;
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior });
      }} className="ds-field journal-search min-w-0">
        <label htmlFor="journal-story-search" className="ds-field-label">Search the Journal</label>
        <div className="relative">
        <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input ref={searchInput} id="journal-story-search" type="search" enterKeyHint="search" aria-controls="journal-results" placeholder="Search stories" value={query} onChange={event => updateFilters({ q: event.target.value })} className="ds-input w-full min-w-0 pl-ds-2xl pr-ds-2xl [&::-webkit-search-cancel-button]:appearance-none" />
        {query && <button type="button" aria-label="Clear search" onClick={() => { updateFilters({ q: "" }); searchInput.current?.focus(); }} className="absolute inset-y-0 right-0 flex min-w-11 items-center justify-center text-muted-foreground hover:text-foreground"><X size={17} aria-hidden="true" /></button>}
        </div>
      </form>
    </div>

    {!useLocalContent && (loading || error) && <aside aria-label="Journal connection status" className="mt-ds-lg flex flex-wrap items-center justify-between gap-ds-md border border-border bg-secondary p-ds-md">
      <p role="status" className="type-body max-w-prose text-muted-foreground">{loading ? "Checking for new stories…" : "Updates couldn’t load. Available stories are still readable."}</p>
      {error && <button type="button" onClick={retry} disabled={loading} className="ds-button ds-button-secondary disabled:cursor-wait">Try again</button>}
    </aside>}

    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{`${filtered.length} ${filtered.length === 1 ? "story" : "stories"} found${searchTerm ? ` for “${searchTerm}”` : ""}.`}</p>
    <div id="journal-results">
      {curated && page === 1 && <JournalFeatured posts={featuredPosts} />}
      {showArchive && <>
      <div className="journal-results-toolbar flex flex-wrap items-center justify-between gap-ds-lg pb-ds-xl pt-ds-2xl">
        <div className="flex flex-wrap items-baseline gap-ds-md">
          <h2 id="journal-results-heading" tabIndex={-1} className="type-heading journal-tile-title">{searchTerm ? "Search results" : hasCategory ? category : curated ? "More stories" : "All stories"}</h2>
          <p ref={resultsStatus} tabIndex={-1} className="type-caption text-muted-foreground">{`${stories.length} ${stories.length === 1 ? "story" : "stories"}${searchTerm ? ` for “${searchTerm}”` : ""}`}</p>
          {hasFilters && <button type="button" onClick={clearFilters} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Clear filters<X size={14} aria-hidden="true" /></button>}
        </div>
        <div className="journal-sort flex w-full items-center gap-ds-md sm:w-auto">
          <label htmlFor="journal-story-order" className="type-caption shrink-0 text-muted-foreground">Sort by</label>
          <select id="journal-story-order" value={order} aria-controls="journal-results" onChange={event => updateFilters({ sort: event.target.value })} className="ds-input w-full min-w-0 max-w-full sm:w-auto">
            <option value="curated">Studio picks</option><option value="newest">Newest</option><option value="title">Title, A–Z</option>
          </select>
        </div>
      </div>

      <div className="journal-stories-grid grid items-start gap-x-ds-xl gap-y-ds-2xl md:grid-cols-2 xl:grid-cols-3">
        {visible.map((post, index) => {
          const story = post.published!;
          return <article key={post.id} data-post-id={post.id} data-variant="story-tile" aria-labelledby={`journal-title-${post.id}`} className="journal-story-tile min-w-0 border-b border-border pb-ds-lg">
            {story.cover && <Link to={`/journal/${story.slug}`} state={returnState} aria-label={`Read ${story.title}`} tabIndex={-1} className="mb-ds-md block aspect-[3/2] overflow-hidden bg-secondary">
              <JournalImage src={story.cover} alt={story.coverAlt || story.title} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </Link>}
            <p className="type-caption mb-ds-sm text-muted-foreground">{`${story.category} · ${readingTime(story.content)}`}</p>
            <h3 id={`journal-title-${post.id}`} className="journal-tile-title public-card-title type-heading text-balance"><Link to={`/journal/${story.slug}`} state={returnState} className="underline-offset-4 hover:underline">{story.title}</Link></h3>
            {story.excerpt && <p className="type-body mt-ds-md line-clamp-2 text-muted-foreground">{story.excerpt}</p>}
          </article>;
        })}
      </div>

      {!filtered.length && !((loading || error) && !useLocalContent && !publicPosts.length) && <div className="border-y border-border py-ds-2xl">
        <h3 className="type-heading">{publicPosts.length ? "No stories found." : "New stories, coming soon."}</h3>
        <p className="type-body mt-ds-md max-w-xl text-muted-foreground">{publicPosts.length ? "Try another search or browse all stories." : "Explore the gallery while the next story takes shape."}</p>
        {publicPosts.length ? <button type="button" onClick={clearFilters} className="ds-button ds-button-secondary mt-ds-lg">View all stories</button> : <Link to="/gallery" className="ds-button ds-button-secondary mt-ds-lg">Explore the gallery</Link>}
      </div>}
      </>}
    </div>

    {pageCount > 1 && <nav aria-label="Journal pages" className="mt-ds-2xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-lg">
      {page > 1 ? <Link to={pageLink(page - 1)} preventScrollReset onClick={() => { focusPage.current = true; }} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><ArrowLeft size={16} aria-hidden="true" />Previous</Link> : <span aria-disabled="true" className="type-label inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground"><ArrowLeft size={16} aria-hidden="true" />Previous</span>}
      <p className="type-caption text-muted-foreground sm:hidden">{`Page ${page} of ${pageCount}`}</p>
      <ol className="hidden items-center gap-ds-sm sm:flex">
        {pageNumbers.map((number, index) => <li key={number} data-page={number} className="flex items-center gap-ds-sm">
          {index > 0 && number - pageNumbers[index - 1] > 1 && <span aria-hidden="true" className="type-caption text-muted-foreground">…</span>}
          <Link to={pageLink(number)} preventScrollReset aria-label={`Page ${number}`} aria-current={page === number ? "page" : undefined} onClick={() => { focusPage.current = number !== page; }} className="type-label inline-flex min-h-11 min-w-11 items-center justify-center border-b border-transparent text-muted-foreground aria-[current=page]:border-foreground aria-[current=page]:text-foreground">{number}</Link>
        </li>)}
      </ol>
      {page < pageCount ? <Link to={pageLink(page + 1)} preventScrollReset onClick={() => { focusPage.current = true; }} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Next<ArrowRight size={16} aria-hidden="true" /></Link> : <span aria-disabled="true" className="type-label inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground">Next<ArrowRight size={16} aria-hidden="true" /></span>}
    </nav>}

    <details className="mt-ds-xl border-b border-border">
      <summary className="type-caption flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm text-muted-foreground"><span>Reading preferences</span><ChevronDown size={16} aria-hidden="true" className="journal-disclosure-icon shrink-0" /></summary>
      <JournalReadingDesk onDirectionChange={() => updateFilters({ sort: "curated" })} />
    </details>
  </section>;
}
