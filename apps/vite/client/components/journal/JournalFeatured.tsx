import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { readingTime, type JournalPost } from "../../lib/journal-types";
import { JournalImage } from "./JournalImage";

export function JournalFeatured({ posts }: { posts: JournalPost[] }) {
  const location = useLocation();
  const lead = posts[0];
  if (!lead?.published) return null;
  const story = lead.published;
  const returnState = { journalReturnTo: `${location.pathname}${location.search}#journal-stories` };

  return <article aria-labelledby="journal-featured-title" data-has-cover={Boolean(story.cover)} className="journal-featured grid items-center gap-ds-lg border-b border-border py-ds-xl lg:grid-cols-12 lg:gap-ds-2xl lg:py-ds-2xl">
    {story.cover && <Link to={`/journal/${story.slug}`} state={returnState} aria-label={`Read ${story.title}`} tabIndex={-1} className="journal-featured-photo block aspect-[3/2] overflow-hidden bg-secondary lg:col-span-7">
      <JournalImage src={story.cover} alt={story.coverAlt || story.title} fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
    </Link>}
    <div data-has-cover={Boolean(story.cover)} className="min-w-0 py-ds-sm lg:col-span-5 data-[has-cover=false]:lg:col-span-12">
      <p className="type-label mb-ds-md text-muted-foreground">FEATURED STORY</p>
      <h2 id="journal-featured-title" tabIndex={-1} className="journal-feature-title type-heading text-balance"><Link to={`/journal/${story.slug}`} state={returnState} className="underline-offset-4 hover:underline">{story.title}</Link></h2>
      {story.excerpt && <p className="type-body mt-ds-lg max-w-prose text-pretty text-muted-foreground">{story.excerpt}</p>}
      <p className="type-caption mt-ds-lg text-muted-foreground">{`${story.category} · ${readingTime(story.content)}`}</p>
      <Link to={`/journal/${story.slug}`} state={returnState} className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-md underline underline-offset-4">Read story <ArrowUpRight size={18} aria-hidden="true" /></Link>
    </div>
  </article>;
}
