import { Link } from "react-router-dom";
import { ArrowUpRight, FileCheck } from "lucide-react";
import type { JournalPost } from "../../lib/journal-types";

export function AutomaticDraftNotice({ post }: { post: JournalPost }) {
  const automatic = post.tags.some(tag => tag.startsWith("automation-batch:"));
  const galleryId = post.tags.find(tag => tag.startsWith("source-gallery:"))?.slice("source-gallery:".length);
  const editorial = post.tags.includes("auto-editorial-v2");
  if (!automatic && !editorial) return null;
  return <aside className="flex flex-wrap items-start justify-between gap-ds-md border-b border-border bg-secondary p-ds-md sm:px-ds-xl" aria-label="Automatic draft sources">
    <div className="flex max-w-4xl items-start gap-ds-md"><FileCheck size={20} className="mt-ds-xs shrink-0" aria-hidden="true" /><div><p className="type-label">{editorial ? "Prepared from published gallery sources" : "Prepared from your gallery upload"}</p><p className="type-body mt-ds-xs text-muted-foreground">{editorial ? `${post.tags.includes("auto-editorial-jepa") ? "Checked JEPA selected the topic ordering." : "Local text matching selected the topic ordering."} Caption-led templates prepared the article; no general language-writing model was used. Review the writing, source photos, permissions and cover description before publishing.` : "This caption-led, template-assisted article was written automatically in this browser. Review the writing, source photos and cover description before publishing. Your edits are never replaced by a later upload."}</p></div></div>
    {galleryId && <Link to={`/dashboard/gallery?gallery=${encodeURIComponent(galleryId)}`} className="type-label inline-flex min-h-11 shrink-0 items-center gap-ds-sm underline underline-offset-4">Review source gallery<ArrowUpRight size={14} aria-hidden="true" /></Link>}
  </aside>;
}
