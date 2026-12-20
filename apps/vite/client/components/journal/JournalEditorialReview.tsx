import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { useJournal } from "../../lib/journal-store";
import { wordCount, type JournalPost } from "../../lib/journal-types";

export function JournalEditorialReview({ post }: { post: JournalPost }) {
  const model = useBrowserJepa();
  const { publicPosts } = useJournal();
  const live = publicPosts.find(item => item.id === post.id)?.published;
  const sampled = model.corpus.documents.some(document => document.id === `journal:${post.id}`);
  const words = wordCount(post.content);
  const sections = (post.content.content || []).filter(node => node.type === "heading").length;
  return <section aria-labelledby="journal-editorial-review-title" className="border-b border-border pb-ds-lg">
    <h2 id="journal-editorial-review-title" className="type-label">JEPA · Journal integration</h2>
    <p className="type-caption mt-ds-sm text-muted-foreground">Prototype guidance · browser-local</p>
    <p role="status" className="type-caption mt-ds-md text-muted-foreground">{!live ? "Draft excluded from the public metadata corpus." : sampled ? "Published snapshot included in the current metadata sample." : "Published snapshot eligible; not selected in the bounded metadata sample."}</p>
    <p className="type-caption mt-ds-md text-muted-foreground">Only published titles, excerpts, topics and headings feed local learning. Saving a draft does not train it or change public reading recommendations. Publishing can make the saved model stale; text matching continues while it refreshes.</p>
    <h3 className="type-label mt-ds-lg">Editorial depth check</h3>
    <p className="type-caption mt-ds-sm text-muted-foreground">{`${words} words · ${sections} sections · ${model.corpus.journalPublished} public Journal sources`}</p>
    <ul className="type-caption mt-ds-md list-disc space-y-ds-sm pl-ds-lg text-muted-foreground">
      <li>{words < 600 ? "For a deeper read, develop the reasoning, a practical example and the trade-offs—not just a longer introduction." : "Review the argument and remove repetition; length alone does not establish editorial quality."}</li>
      <li>{sections < 3 ? "Add descriptive headings so readers can navigate a longer story." : "Check that each heading answers a different reader question."}</li>
      <li>Verify all claims and sources. JEPA does not fact-check or write the article.</li>
      <li>Public articles show reading time, not publication dates. Studio schedules and revision history remain private.</li>
    </ul>
    <div className="mt-ds-md flex flex-col items-start">
      {live && <Link to={`/journal/${live.slug}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">View published story<ArrowUpRight size={14} aria-hidden="true" /></Link>}
      <Link to="/dashboard/intelligence" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review local model status<ArrowUpRight size={14} aria-hidden="true" /></Link>
    </div>
  </section>;
}
