import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useGalleryCuration } from "../lib/gallery-curation";
import { useJournalGuidance } from "../lib/use-journal-guidance";
import { useJournal } from "../lib/journal-store";

export function CuratedChapter() {
  const { pathname } = useLocation();
  const { taste, notice, toggle, reset } = useGalleryCuration();
  const { assess } = useJournalGuidance();
  const { publicPosts } = useJournal();
  const journalPage = pathname === "/journal" || pathname.startsWith("/journal/");
  const story = [...publicPosts].sort((a, b) => {
    return assess(b.published!).score - assess(a.published!).score || a.published!.title.localeCompare(b.published!.title);
  }).find(post => `/journal/${post.published?.slug}` !== pathname)?.published;
  if (pathname === "/inspiration" || pathname === "/checkout" || pathname === "/quote" || pathname === "/request-quote" || pathname.startsWith("/rentals/")) return null;
  return <section aria-label={journalPage ? "Gallery photo preferences" : undefined} aria-labelledby={journalPage ? undefined : "curated-chapter-title"} data-journal={journalPage} className="border-t border-border bg-secondary/40 py-ds-2xl lg:py-ds-3xl data-[journal=true]:bg-background data-[journal=true]:py-ds-lg lg:data-[journal=true]:py-ds-lg">
    <div data-journal={journalPage} className="editorial-shell grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl data-[journal=true]:block">
      {!journalPage && <div className="min-w-0 lg:col-span-5">
        <p className="type-caption text-muted-foreground">COMPASS / A DIFFERENT PERSPECTIVE</p>
        <h2 id="curated-chapter-title" className="type-heading mt-ds-md">Follow what moves you.</h2>
        <p className="type-body mt-ds-md max-w-xl text-muted-foreground">Find a fresh starting point in the Journal, or bring your favourite details together in the Atelier.</p>
        <Link to="/inspiration" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-md underline underline-offset-4">Explore your direction <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>}
      <div className="min-w-0 lg:col-span-6 lg:col-start-7">
        {journalPage && <p className="type-caption mb-ds-sm text-muted-foreground">Photo preferences affect gallery suggestions, not your Journal reading order.</p>}
        {!journalPage && story && <article className="border-t border-border pt-ds-lg"><p className="type-caption text-muted-foreground">FROM THE JOURNAL / MATCHED TO YOUR DIRECTION</p><h3 className="type-label mt-ds-sm"><Link to={`/journal/${story.slug}`} className="inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">{story.title}<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></Link></h3><p className="type-body mt-ds-sm max-w-xl text-muted-foreground">{story.excerpt}</p></article>}
        <details data-journal={journalPage} className="mt-ds-lg border-t border-border pt-ds-sm data-[journal=true]:mt-0 data-[journal=true]:border-t-0 data-[journal=true]:pt-0"><summary className="type-caption min-h-11 cursor-pointer py-ds-sm text-muted-foreground">Your curation preferences</summary><p className="type-body mt-ds-sm max-w-xl text-muted-foreground">JEPA prototype guidance uses your chosen mood, explicit preferences and written descriptions. It does not recognize images or confirm availability. Photographs have fixed placements rather than rotating across pages.</p><div className="mt-ds-md flex flex-wrap gap-ds-sm"><button type="button" aria-pressed={taste.enabled} onClick={toggle} className="ds-button ds-button-secondary min-h-11">{taste.enabled ? "Taste matching: on" : "Taste matching: off"}</button><button type="button" onClick={reset} className="ds-button ds-button-secondary min-h-11">Reset photo preferences</button></div></details>
        {notice && <p role="status" className="type-caption mt-ds-sm text-muted-foreground">{notice}</p>}
      </div>
    </div>
  </section>;
}
