import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUp, ChevronDown } from "lucide-react";
import { readingTime, type PostContent } from "../../lib/journal-types";
import { journalCategoryLink, prepareStory } from "../../lib/journal-reading";
import { publicJournalTags } from "../../lib/journal-metadata";
import { JournalRichText } from "./JournalRichText";
import { JournalShare } from "./JournalShare";
import { JournalContents } from "./JournalContents";
import { JournalStoryActions } from "./JournalStoryActions";
import { JournalImage } from "./JournalImage";
import "./journal-public.css";

export function JournalStory({ story, preview = false, backTo = "/journal#journal-stories" }: { story: PostContent; preview?: boolean; backTo?: string }) {
  const { sections } = useMemo(() => prepareStory(story.content), [story.content]);
  const tags = publicJournalTags(story);

  return <article id="journal-story-top" className="journal-essay journal-shell editorial-shell py-ds-xl lg:py-ds-2xl">
    {!preview && <nav aria-label="Journal navigation" className="mb-ds-xl">
      <Link to={backTo} className="type-label inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"><ArrowLeft size={16} aria-hidden="true" />The Journal</Link>
    </nav>}

    <header className="mx-auto max-w-5xl text-center">
      {preview ? <p className="type-label mb-ds-lg text-muted-foreground">{story.category}</p> : <Link to={journalCategoryLink(story.category)} className="type-label mb-ds-md inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 hover:underline">{story.category}</Link>}
      {preview ? <h2 className="journal-essay-title type-display text-balance">{story.title || "Untitled story"}</h2> : <h1 className="journal-essay-title type-display text-balance">{story.title || "Untitled story"}</h1>}
      {story.excerpt && <p className="type-body mx-auto mt-ds-lg max-w-2xl text-pretty text-muted-foreground">{story.excerpt}</p>}
      <p className="type-caption mt-ds-lg text-muted-foreground">{`${story.author || "Gardenia Studio"} · ${readingTime(story.content)}`}</p>
    </header>

    {story.cover && <figure className="my-ds-xl lg:my-ds-2xl">
      <div className="aspect-[3/2] overflow-hidden bg-secondary md:aspect-[2/1]">
        <JournalImage src={story.cover} alt={story.coverAlt || story.title} fetchPriority={preview ? "auto" : "high"} className="h-full w-full object-cover" />
      </div>
    </figure>}

    <div id="journal-reading-start" className="journal-reading-copy mx-auto w-full min-w-0 pt-ds-xl">
      {!preview && <JournalContents sections={sections} />}
      <JournalRichText content={story.content} anchorSections={!preview} />
      {tags.length > 0 && <ul aria-label="Story topics" className="mt-ds-xl flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
        {tags.map((tag, index) => <li key={tag} data-topic={tag}><Link to={`/journal?q=${encodeURIComponent(tag)}#journal-stories`} className="type-caption inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4">{tag}</Link></li>)}
      </ul>}

      {!preview && <div className="mt-ds-xl border-t border-border">
        <details className="border-b border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm"><span>Save & use as inspiration</span><ChevronDown size={16} aria-hidden="true" className="journal-disclosure-icon shrink-0" /></summary>
          <JournalStoryActions key={story.slug} story={story} />
        </details>
        <details className="border-b border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm"><span>Share article</span><ChevronDown size={16} aria-hidden="true" className="journal-disclosure-icon shrink-0" /></summary>
          <JournalShare key={story.slug} title={story.title} />
        </details>
        <footer className="mt-ds-lg flex flex-wrap items-center justify-between gap-ds-md">
          <Link to={backTo} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><ArrowLeft size={15} aria-hidden="true" />All stories</Link>
          <a href="#journal-story-top" className="type-caption inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground underline underline-offset-4">Back to top<ArrowUp size={14} aria-hidden="true" /></a>
        </footer>
      </div>}
    </div>
  </article>;
}
