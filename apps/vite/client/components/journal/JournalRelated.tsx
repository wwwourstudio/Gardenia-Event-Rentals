import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useJournal } from "../../lib/journal-store";
import { readingTime, type PostContent } from "../../lib/journal-types";
import { useJournalGuidance } from "../../lib/use-journal-guidance";
import { JournalModelNote } from "./JournalModelNote";

export function JournalRelated({ story }: { story: PostContent }) {
  const [useModel, setUseModel] = useState(true);
  const { assess, status } = useJournalGuidance(story, useModel);
  const location = useLocation();
  const candidate = location.state?.journalReturnTo;
  const returnState = { journalReturnTo: typeof candidate === "string" && /^\/journal(?:[?#]|$)/.test(candidate) ? candidate : "/journal#journal-stories" };
  const { publicPosts } = useJournal();
  const ranked = publicPosts.filter(post => post.published!.slug !== story.slug).map(post => ({ post, match: assess(post.published!) }));
  const related = ranked.sort((a, b) => b.match.score - a.match.score || a.post.published!.title.localeCompare(b.post.published!.title)).slice(0, 2);
  if (!related.length) return null;

  return <section aria-labelledby="journal-related-title" className="journal-shell editorial-shell py-ds-xl lg:py-ds-2xl">
    <div className="mb-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-t border-foreground pt-ds-lg">
      <h2 id="journal-related-title" className="journal-feature-title type-heading">Keep reading.</h2>
      <Link to={returnState.journalReturnTo} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">All stories<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <div className="grid gap-ds-xl md:grid-cols-2 md:gap-ds-2xl">
      {related.map(({ post }, index) => {
        const item = post.published!;
        return <article key={post.id} data-related-post={post.id} className="min-w-0 border-b border-border pb-ds-xl">
          <p className="type-caption mb-ds-md text-muted-foreground">{`${item.category} · ${readingTime(item.content)}`}</p>
          <h3 className="journal-tile-title type-heading text-balance"><Link to={`/journal/${item.slug}`} state={returnState} className="underline-offset-4 hover:underline">{item.title}</Link></h3>
        </article>;
      })}
    </div>
    <details className="mt-ds-lg border-b border-border">
      <summary className="type-caption flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm text-muted-foreground"><span>About these suggestions</span><ChevronDown size={16} aria-hidden="true" className="journal-disclosure-icon shrink-0" /></summary>
      <div className="grid items-start gap-ds-lg pb-ds-lg md:grid-cols-2">
        <div>
          <p className="type-label">JEPA prototype guidance</p>
          <p role="status" className="type-caption mt-ds-sm text-muted-foreground">{status}</p>
          <button type="button" aria-pressed={useModel} onClick={() => setUseModel(previous => !previous)} className="ds-button ds-button-secondary mt-ds-md aria-pressed:bg-accent aria-pressed:text-accent-foreground">{useModel ? "Local guidance: on" : "Local guidance: off"}</button>
        </div>
        <JournalModelNote useModel={useModel} />
      </div>
    </details>
  </section>;
}
