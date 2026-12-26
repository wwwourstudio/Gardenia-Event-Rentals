import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Download, FileText, Play, Square } from "lucide-react";
import { useGallery } from "../../lib/gallery-store";
import { useJournal } from "../../lib/journal-store";
import { downloadJournal, slugify, type JournalPost } from "../../lib/journal-types";
import { prepareEditorial, type PreparedStory } from "../../lib/editorial-preparation";
import { useLocalTask } from "../../lib/use-local-task";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { editorialSources, rankEditorialTopics, type EditorialRanking } from "../../lib/editorial-topic-ranking";

const makeWorker = () => new Worker(new URL("../../lib/editorial-preparation.worker.ts", import.meta.url), { type: "module" });

export function EditorialAssistants() {
  const gallery = useGallery();
  const journal = useJournal();
  const jepa = useBrowserJepa();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [approved, setApproved] = useState<string[]>([]);
  const [rights, setRights] = useState(false);
  const [topic, setTopic] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [rankMethod, setRankMethod] = useState<EditorialRanking>("text-match");
  const request = useRef<string | null>(null);
  // These are the same eligible published collections and photographs used by
  // the website preview, not unpublished uploads or owner/private metadata.
  const input = useMemo(() => editorialSources(gallery.publicAlbums, gallery.visible), [gallery.publicAlbums, gallery.visible]);
  const revision = JSON.stringify([input, topic]);
  const job = useLocalTask(makeWorker, prepareEditorial, revision);
  const stories = job.result?.value || [];
  const outdated = job.stale || gallery.loading || !!gallery.error;
  useEffect(() => {
    setApproved([]); setRights(false); setNotice(""); setError("");
    if (request.current && request.current !== revision) {
      request.current = null; setWaiting(false); jepa.setEditorialRequested(false);
      setNotice("Topic or sources changed. Run preparation again against the current selection.");
    }
  }, [revision, jepa.setEditorialRequested]);
  useEffect(() => () => { request.current = null; jepa.setEditorialRequested(false); }, [jepa.setEditorialRequested]);

  const complete = (learned: boolean) => {
    if (request.current !== revision) return;
    request.current = null;
    const ordered = rankEditorialTopics(input.albums, topic, learned && jepa.active ? jepa.scoreMetadata : undefined);
    setRankMethod(ordered.method); setWaiting(false);
    jepa.setEditorialRequested(false);
    job.run({ albums: ordered.albums, entries: input.entries });
  };
  // Wait briefly for an already-enabled checked checkpoint. Never start model
  // training on Journal, and never use unverified scores to order article topics.
  useEffect(() => {
    if (!waiting) return;
    if (jepa.active) complete(true);
    else if (!jepa.editorialEligible || jepa.runtimeError) complete(false);
  }, [waiting, jepa.active, jepa.editorialEligible, jepa.runtimeError, revision]);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => complete(false), 5000);
    return () => window.clearTimeout(timer);
  }, [waiting, revision]);

  const run = () => {
    if (gallery.loading || gallery.error || job.busy || waiting || !input.albums.length) return;
    setError(""); setNotice(""); setApproved([]); setRights(false);
    request.current = revision;
    if (jepa.editorialEligible) {
      setWaiting(true); jepa.setEditorialRequested(true);
    } else complete(false);
  };
  const stop = () => {
    if (waiting) { request.current = null; setWaiting(false); jepa.setEditorialRequested(false); setNotice("Topic ranking stopped. No draft was saved."); }
    else job.cancel("Preparation stopped. No drafts or galleries were changed.");
  };
  const save = (story: PreparedStory) => {
    if (waiting || job.busy || outdated || !story.cover || !story.photos || !approved.includes(story.galleryId)) return;
    const tag = `source-gallery:${story.galleryId}`;
    if (journal.posts.some(post => post.status !== "trash" && post.tags.includes(tag))) { setError("A draft for this gallery already exists. Open it below rather than overwriting your edits."); return; }
    const now = new Date().toISOString(); const id = crypto.randomUUID();
    const post: JournalPost = { id, title: story.title, slug: `${slugify(story.title)}-${id.slice(0, 6)}`, excerpt: story.excerpt, cover: story.cover, coverAlt: story.coverAlt, content: story.content, category: "Design notes", tags: [tag, "prepared-draft", "review-required", "auto-editorial-v2", rankMethod === "checked-jepa" ? "auto-editorial-jepa" : "auto-editorial-text"], author: "Gardenia Studio", seoTitle: story.title, seoDescription: story.excerpt.slice(0, 160), status: "draft", createdAt: now, updatedAt: now, publishedAt: "", scheduledAt: "", published: null, revisions: [] };
    try {
      if (journal.savePost(post)) { setError(""); setNotice("Prepared article saved as a browser-local draft. Open the writer to edit and approve it; nothing was published."); }
      else setError("The draft could not be saved. Free browser storage or export the preparation package.");
    } catch { setError("The draft could not be saved. Your preparation results are retained; retry or export the reviewed records."); }
  };
  const exportReviewed = () => {
    if (!rights || !approved.length || waiting || job.busy || outdated) return;
    const selected = stories.filter(story => approved.includes(story.galleryId));
    if (!selected.length) return;
    downloadJournal({ schema: "gardenia-reviewed-editorial-v1", generatedAt: new Date().toISOString(), preparedAt: job.result?.at, method: rankMethod === "checked-jepa" ? "checked local JEPA topic ranking; metadata-only article templates; not model training" : "local text-match topic ordering; metadata-only article templates; not model training", review: "Owner selected records and confirmed rights for preparation export. Further model-dataset validation is required.", records: selected.map(story => ({ galleryId: story.galleryId, title: story.title, sources: story.sources, issues: story.issues })) }, "gardenia-reviewed-editorial.json");
    setNotice("Selected preparation records exported. No model was trained and no data was sent to a service.");
  };

  return <section id="editorial-assistants" aria-labelledby="editorial-helpers-title" className="mb-ds-xl scroll-mt-ds-3xl border border-border bg-card p-ds-lg lg:p-ds-xl">
    <header className="flex flex-wrap items-start justify-between gap-ds-lg"><div><p className="type-caption text-muted-foreground">COMPASS / LOCAL EDITORIAL HELPERS</p><h2 id="editorial-helpers-title" className="workspace-section-title mt-ds-sm">Let the helpers handle the groundwork.</h2><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Choose a topic. A checked local JEPA can prioritize published gallery collections; factual article drafts are then assembled from their existing descriptions and captions. Review and edit before sharing.</p></div><span className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs">Local editorial preparation · no model training</span></header>
    <div className="mt-ds-lg ds-field max-w-xl"><label htmlFor="editorial-topic" className="ds-field-label">Article topic or theme (optional)</label><input id="editorial-topic" className="ds-input min-h-12" maxLength={120} value={topic} onChange={event => setTopic(event.target.value)} placeholder="Example: floral ceremony inspiration" /><p className="type-caption text-muted-foreground">A topic orders eligible source collections; it is not inserted as a new fact.</p></div>
    <div className="mt-ds-lg flex flex-wrap items-center gap-ds-md"><button type="button" onClick={run} disabled={waiting || job.busy || gallery.loading || !!gallery.error || !input.albums.length} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Play size={15} aria-hidden="true" />{waiting ? "Checking local topic ranking…" : job.busy ? "Preparing gallery notes…" : stories.length || job.state === "failed" ? "Prepare drafts again" : "Prepare article drafts"}</button>{(waiting || job.busy) && <button type="button" onClick={stop} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Square size={14} aria-hidden="true" />Stop</button>}<Link to="/dashboard/intelligence?view=helpers" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open all local checks<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    <p className="type-caption mt-ds-md text-muted-foreground">No paid calls · no private customer records · no autonomous publishing · browser fallback if workers are unavailable</p>
    {gallery.error && <p role="alert" className="type-body mt-ds-md text-destructive">{gallery.error}</p>}
    {!gallery.loading && !gallery.error && !input.albums.length && <p className="type-body mt-ds-lg text-muted-foreground">Publish a gallery with authorized photographs to create a preparation source. Existing Journal drafts remain available below.</p>}
    {job.stale && <p role="status" className="type-body mt-ds-lg border border-border bg-warning p-ds-md text-warning-foreground">The topic or source galleries changed. Saving and export are paused until you prepare and review the new results.</p>}
    {stories.length > 0 && <>
      <p className="type-caption mt-ds-lg text-muted-foreground">{rankMethod === "checked-jepa" ? "Checked local JEPA ranked these topics. Article text is deterministic source-based preparation, not general language-model writing." : "Local text-match topic ranking used because an enabled checked JEPA was unavailable or not ready. Article text uses source-based templates."}</p>
      <p className="type-caption mt-ds-lg text-muted-foreground">{job.result ? `Prepared ${new Date(job.result.at).toLocaleString()} · ${job.result.duration} ms · ${job.result.transport === "worker" ? "background worker" : "local browser fallback"}` : ""}</p>
      <ul className="mt-ds-md divide-y divide-border border-y border-border">{stories.map((story, index) => {
        const existing = journal.posts.find(post => post.status !== "trash" && post.tags.includes(`source-gallery:${story.galleryId}`));
        return <li key={story.galleryId} data-gallery-id={story.galleryId} className="grid items-start gap-ds-lg py-ds-lg lg:grid-cols-[auto_minmax(0,1fr)_auto]">
          <FileText size={20} className="mt-ds-xs" aria-hidden="true" />
          <div className="min-w-0"><h3 className="type-label">{story.title}</h3><p className="type-caption mt-ds-sm text-muted-foreground">{`${story.photos} published photographs · ${story.issues.length} metadata issues · human editorial review required`}</p><ul className="mt-ds-sm list-inside list-disc">{story.issues.map((issue, issueIndex) => <li key={issue} className="type-body text-warning-foreground">{issue}</li>)}</ul>
            <details className="mt-ds-md border border-border"><summary className="type-label min-h-11 cursor-pointer p-ds-sm">Inspect draft & source captions</summary><div className="space-y-ds-md border-t border-border p-ds-md"><p className="type-body whitespace-pre-line text-muted-foreground">{story.excerpt || "The gallery needs an introductory description."}</p><ol className="list-inside list-decimal space-y-ds-md">{story.sources.map((source, sourceIndex) => <li key={source.id} className="type-label">{source.title || "Untitled photograph"}<p className="type-body mt-ds-xs text-muted-foreground">{source.note || "No editorial caption supplied."}</p></li>)}</ol><Link to={`/dashboard/gallery?gallery=${encodeURIComponent(story.galleryId)}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review source gallery<ArrowUpRight size={15} aria-hidden="true" /></Link></div></details>
            <label className="type-body mt-ds-md flex items-start gap-ds-sm"><input type="checkbox" disabled={outdated || waiting || job.busy} className="mt-ds-xs size-5 shrink-0 accent-primary" checked={approved.includes(story.galleryId)} onChange={event => setApproved(value => event.target.checked ? [...value, story.galleryId] : value.filter(id => id !== story.galleryId))} /><span>I reviewed this gallery’s source captions and references for a local draft or export</span></label>
          </div>
          {existing ? <Link to={`/dashboard/journal/${existing.id}`} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Open prepared draft<ArrowUpRight size={15} aria-hidden="true" /></Link> : <button type="button" disabled={outdated || waiting || job.busy || !story.cover || !story.photos || !approved.includes(story.galleryId)} onClick={() => save(story)} className="ds-button ds-button-secondary min-h-12">Save article draft</button>}
        </li>;
      })}</ul>
      <div className="mt-ds-lg flex flex-wrap items-start justify-between gap-ds-lg"><label className="type-body flex max-w-3xl items-start gap-ds-md"><input type="checkbox" checked={rights} disabled={outdated || waiting || job.busy} onChange={event => setRights(event.target.checked)} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>I confirm permission to export the selected public gallery metadata. This is preparation material, not a validated training dataset.</span></label><button type="button" disabled={!rights || !approved.length || outdated || waiting || job.busy} onClick={exportReviewed} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />Export reviewed records</button></div>
    </>}
    {(error || job.error) && <p role="alert" className="type-body mt-ds-lg text-destructive">{error || job.error}</p>}
    <p role="status" className="type-body mt-ds-md text-muted-foreground">{notice || job.notice}</p>
    <details className="mt-ds-md border-t border-border pt-ds-sm"><summary className="type-caption min-h-11 cursor-pointer py-ds-sm text-muted-foreground">What would make these real model agents?</summary><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">The existing checked local metadata JEPA can order topics, not generate natural-language prose. A separate qualified language-writing capability would be needed for new research-based paragraphs. These drafts use only approved public gallery descriptions and captions. No unseen detail, external research, training, or publishing is performed.</p><Link to="/dashboard/intelligence?view=roadmap" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review the model roadmap<ArrowUpRight size={15} aria-hidden="true" /></Link></details>
  </section>;
}
