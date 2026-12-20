import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Download, FileText, Play, Square } from "lucide-react";
import { useGallery } from "../../lib/gallery-store";
import { useJournal } from "../../lib/journal-store";
import { downloadJournal, slugify, type JournalPost } from "../../lib/journal-types";
import { prepareEditorial, type PreparedStory } from "../../lib/editorial-preparation";
import { useLocalTask } from "../../lib/use-local-task";

const makeWorker = () => new Worker(new URL("../../lib/editorial-preparation.worker.ts", import.meta.url), { type: "module" });

export function EditorialAssistants() {
  const gallery = useGallery();
  const journal = useJournal();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [approved, setApproved] = useState<string[]>([]);
  const [rights, setRights] = useState(false);
  const input = useMemo(() => {
    const albums = gallery.albums.filter(album => album.published);
    const ids = new Set(albums.map(album => album.id));
    return { albums, entries: gallery.entries.filter(photo => photo.published && ids.has(photo.galleryId || "")) };
  }, [gallery.albums, gallery.entries]);
  const revision = JSON.stringify(input);
  const job = useLocalTask(makeWorker, prepareEditorial, revision);
  const stories = job.result?.value || [];
  const outdated = job.stale || gallery.loading || !!gallery.error;
  useEffect(() => { setApproved([]); setRights(false); setNotice(""); setError(""); }, [revision]);

  const run = () => {
    if (gallery.loading || gallery.error || job.busy) return;
    setError(""); setNotice(""); setApproved([]); setRights(false);
    job.run(input);
  };
  const save = (story: PreparedStory) => {
    if (job.busy || outdated || !story.cover || !story.photos) return;
    const tag = `source-gallery:${story.galleryId}`;
    if (journal.posts.some(post => post.status !== "trash" && post.tags.includes(tag))) { setError("A draft for this gallery already exists. Open it below rather than overwriting your edits."); return; }
    const now = new Date().toISOString(); const id = crypto.randomUUID();
    const post: JournalPost = { id, title: story.title, slug: `${slugify(story.title)}-${id.slice(0, 6)}`, excerpt: story.excerpt, cover: story.cover, coverAlt: story.coverAlt, content: story.content, category: "Design notes", tags: [tag, "prepared-draft", "review-required"], author: "Gardenia Studio", seoTitle: story.title, seoDescription: story.excerpt.slice(0, 160), status: "draft", createdAt: now, updatedAt: now, publishedAt: "", scheduledAt: "", published: null, revisions: [] };
    try {
      if (journal.savePost(post)) { setError(""); setNotice("Prepared article saved as a browser-local draft. Open the writer to review it; it is not published."); }
      else setError("The draft could not be saved. Free browser storage or export the preparation package.");
    } catch { setError("The draft could not be saved. Your preparation results are retained; retry or export the reviewed records."); }
  };
  const exportReviewed = () => {
    if (!rights || !approved.length || job.busy || outdated) return;
    const selected = stories.filter(story => approved.includes(story.galleryId));
    if (!selected.length) return;
    downloadJournal({ schema: "gardenia-reviewed-editorial-v1", generatedAt: new Date().toISOString(), preparedAt: job.result?.at, method: "metadata-only local rules; not JEPA training", review: "Owner selected records and confirmed rights for preparation export. Further model-dataset validation is required.", records: selected.map(story => ({ galleryId: story.galleryId, title: story.title, sources: story.sources, issues: story.issues })) }, "gardenia-reviewed-editorial.json");
    setNotice("Selected preparation records exported. No model was trained and no data was sent to a service.");
  };

  return <section id="editorial-assistants" aria-labelledby="editorial-helpers-title" className="mb-ds-xl scroll-mt-ds-3xl border border-border bg-card p-ds-lg lg:p-ds-xl">
    <header className="flex flex-wrap items-start justify-between gap-ds-lg"><div><p className="type-caption text-muted-foreground">COMPASS / LOCAL EDITORIAL HELPERS</p><h2 id="editorial-helpers-title" className="workspace-section-title mt-ds-sm">Let the helpers handle the groundwork.</h2><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Check published gallery metadata, flag repeated image references, and assemble caption-led article drafts locally. Review the sources before saving a draft or exporting preparation records.</p></div><span className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs">JEPA prototype · no model training</span></header>
    <div className="mt-ds-lg flex flex-wrap items-center gap-ds-md"><button type="button" onClick={run} disabled={job.busy || gallery.loading || !!gallery.error || !input.albums.length} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Play size={15} aria-hidden="true" />{job.busy ? "Preparing gallery notes…" : stories.length || job.state === "failed" ? "Run helpers again" : "Run local helpers"}</button>{job.busy && <button type="button" onClick={() => job.cancel("Preparation stopped. No drafts or galleries were changed.")} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Square size={14} aria-hidden="true" />Stop</button>}<Link to="/dashboard/intelligence?view=helpers" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open all local checks<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    <p className="type-caption mt-ds-md text-muted-foreground">No paid calls · no private customer records · no autonomous publishing · browser fallback if workers are unavailable</p>
    {gallery.error && <p role="alert" className="type-body mt-ds-md text-destructive">{gallery.error}</p>}
    {!gallery.loading && !gallery.error && !input.albums.length && <p className="type-body mt-ds-lg text-muted-foreground">Publish a gallery with authorized photographs to create a preparation source. Existing Journal drafts remain available below.</p>}
    {job.stale && <p role="status" className="type-body mt-ds-lg border border-border bg-warning p-ds-md text-warning-foreground">The source galleries changed. Saving and export are paused until you rerun the helpers and review the new results.</p>}
    {stories.length > 0 && <>
      <p className="type-caption mt-ds-lg text-muted-foreground">{job.result ? `Prepared ${new Date(job.result.at).toLocaleString()} · ${job.result.duration} ms · ${job.result.transport === "worker" ? "background worker" : "local browser fallback"}` : ""}</p>
      <ul className="mt-ds-md divide-y divide-border border-y border-border">{stories.map((story, index) => {
        const existing = journal.posts.find(post => post.status !== "trash" && post.tags.includes(`source-gallery:${story.galleryId}`));
        return <li key={story.galleryId} data-gallery-id={story.galleryId} className="grid items-start gap-ds-lg py-ds-lg lg:grid-cols-[auto_minmax(0,1fr)_auto]">
          <FileText size={20} className="mt-ds-xs" aria-hidden="true" />
          <div className="min-w-0"><h3 className="type-label">{story.title}</h3><p className="type-caption mt-ds-sm text-muted-foreground">{`${story.photos} published photographs · ${story.issues.length} metadata issues · human editorial review required`}</p><ul className="mt-ds-sm list-inside list-disc">{story.issues.map((issue, issueIndex) => <li key={issue} className="type-body text-warning-foreground">{issue}</li>)}</ul>
            <details className="mt-ds-md border border-border"><summary className="type-label min-h-11 cursor-pointer p-ds-sm">Inspect draft & source captions</summary><div className="space-y-ds-md border-t border-border p-ds-md"><p className="type-body whitespace-pre-line text-muted-foreground">{story.excerpt || "The gallery needs an introductory description."}</p><ol className="list-inside list-decimal space-y-ds-md">{story.sources.map((source, sourceIndex) => <li key={source.id} className="type-label">{source.title || "Untitled photograph"}<p className="type-body mt-ds-xs text-muted-foreground">{source.note || "No editorial caption supplied."}</p></li>)}</ol><Link to={`/dashboard/gallery?gallery=${encodeURIComponent(story.galleryId)}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review source gallery<ArrowUpRight size={15} aria-hidden="true" /></Link></div></details>
            <label className="type-body mt-ds-md flex items-start gap-ds-sm"><input type="checkbox" disabled={outdated || job.busy} className="mt-ds-xs size-5 shrink-0 accent-primary" checked={approved.includes(story.galleryId)} onChange={event => setApproved(value => event.target.checked ? [...value, story.galleryId] : value.filter(id => id !== story.galleryId))} /><span>I reviewed this gallery’s metadata for export</span></label>
          </div>
          {existing ? <Link to={`/dashboard/journal/${existing.id}`} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Open prepared draft<ArrowUpRight size={15} aria-hidden="true" /></Link> : <button type="button" disabled={outdated || job.busy || !story.cover || !story.photos} onClick={() => save(story)} className="ds-button ds-button-secondary min-h-12">Save article draft</button>}
        </li>;
      })}</ul>
      <div className="mt-ds-lg flex flex-wrap items-start justify-between gap-ds-lg"><label className="type-body flex max-w-3xl items-start gap-ds-md"><input type="checkbox" checked={rights} disabled={outdated || job.busy} onChange={event => setRights(event.target.checked)} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>I confirm permission to export the selected public gallery metadata. This is preparation material, not a validated training dataset.</span></label><button type="button" disabled={!rights || !approved.length || outdated || job.busy} onClick={exportReviewed} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />Export reviewed records</button></div>
    </>}
    {(error || job.error) && <p role="alert" className="type-body mt-ds-lg text-destructive">{error || job.error}</p>}
    <p role="status" className="type-body mt-ds-md text-muted-foreground">{notice || job.notice}</p>
    <details className="mt-ds-md border-t border-border pt-ds-sm"><summary className="type-caption min-h-11 cursor-pointer py-ds-sm text-muted-foreground">What would make these real model agents?</summary><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">A deployed inference and job service, resource and spending limits, rights-reviewed datasets, evaluations, and secure admin authorization. These helpers are deterministic browser tasks, not a JEPA encoder or a language model. They do not infer unseen details, self-improve, train weights, or publish for other visitors.</p><Link to="/dashboard/intelligence?view=roadmap" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review the model roadmap<ArrowUpRight size={15} aria-hidden="true" /></Link></details>
  </section>;
}
