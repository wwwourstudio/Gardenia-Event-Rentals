import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight, Copy, Download, FileText, HardDrive, Plus, Search, Trash2, Undo2 } from "lucide-react";
import { useJournal } from "../lib/journal-store";
import { downloadJournal, type PostStatus } from "../lib/journal-types";
import { JournalDialog } from "../components/journal/JournalDialog";
import { EditorialAssistants } from "../components/journal/EditorialAssistants";
import { WorkflowEmpty, WorkflowNotice } from "../components/dashboard/WorkflowState";
import { TableScrollRegion } from "../components/dashboard/TableScrollRegion";
import { StudioPagination } from "../components/dashboard/StudioPagination";
import { photographSource } from "../lib/photograph-key";
import "../components/journal/journal.css";

export default function JournalManager() {
  const journal = useJournal(); const navigate = useNavigate();
  const journalCategories = [...new Set([...journal.categories, ...journal.posts.map(post => post.category)])];
  const [status, setStatus] = useState<"all" | PostStatus>("all"); const [query, setQuery] = useState("");
  const [category, setCategory] = useState(""); const [sort, setSort] = useState("updated");
  const [selected, setSelected] = useState<string[]>([]); const [confirm, setConfirm] = useState<string[] | null>(null); const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const selectPage = useRef<HTMLInputElement>(null);
  const posts = journal.posts.filter(post => (status === "all" ? post.status !== "trash" : post.status === status) && (!category || post.category === category) && `${post.title} ${post.excerpt} ${post.author}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : Date.parse(sort === "created" ? b.createdAt : b.updatedAt) - Date.parse(sort === "created" ? a.createdAt : a.updatedAt));
  const count = (value: string) => journal.posts.filter(post => value === "all" ? post.status !== "trash" : post.status === value).length;
  const pageCount = Math.max(1, Math.ceil(posts.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visiblePosts = posts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const allSelected = visiblePosts.length > 0 && visiblePosts.every(post => selected.includes(post.id));
  const someSelected = visiblePosts.some(post => selected.includes(post.id));
  useEffect(() => { setSelected([]); setPage(1); }, [query, category, sort, status, pageSize]);
  useEffect(() => { setSelected([]); }, [currentPage]);
  useEffect(() => {
    setSelected(previous => {
      const next = previous.filter(id => visiblePosts.some(post => post.id === id));
      return next.length === previous.length ? previous : next;
    });
  }, [journal.posts, query, category, sort, status, currentPage, pageSize]);
  useEffect(() => { if (selectPage.current) selectPage.current.indeterminate = someSelected && !allSelected; }, [someSelected, allSelected]);
  const automaticDrafts = journal.posts.filter(post => post.status === "draft" && post.tags.some(tag => tag.startsWith("automation-batch:"))).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const switchStatus = (value: typeof status) => { setStatus(value); setSelected([]); };
  const create = () => { const id = journal.createPost(); if (id) navigate(`/dashboard/journal/${id}`); };
  const setState = (ids: string[], state: "draft" | "trash") => { setMessage(""); if (journal.updateStatus(ids, state)) { setSelected([]); setMessage(state === "trash" ? "Stories moved to trash. You can restore them at any time." : "Stories restored as drafts. Previous schedules were canceled; review before publishing again."); } };
  const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.click(); tabs[next]?.focus(); tabs[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return <main className="owner-page min-h-screen bg-muted/30 px-ds-md py-ds-xl sm:px-ds-lg lg:p-ds-2xl">
    <header className="owner-page-header mb-ds-xl flex flex-wrap items-start justify-between gap-ds-lg"><div><p className="type-caption text-muted-foreground">COLLECTION & CONTENT / JOURNAL</p><h1 className="owner-page-title mt-ds-sm">Journal</h1><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Write, review and organize your stories. Published versions feed your website preview; drafts stay in Studio.</p></div><div className="owner-actions flex flex-wrap gap-ds-sm"><Link to="/dashboard/website" className="ds-button ds-button-secondary min-h-11 border-border">Website & publishing</Link><Link to="/journal?studioPreview=1" className="ds-button ds-button-secondary min-h-11 border-border">Preview journal <ArrowUpRight size={16} aria-hidden="true" /></Link><button type="button" onClick={create} className="ds-button ds-button-primary min-h-11"><Plus size={17} aria-hidden="true" />Write a story</button></div></header>
    <aside className="mb-ds-xl flex flex-wrap items-center justify-between gap-ds-md border border-border bg-secondary px-ds-lg py-ds-md"><div className="flex items-start gap-ds-md"><HardDrive size={18} className="mt-ds-xs shrink-0" aria-hidden="true" /><div><h2 className="type-label">Browser-local editorial workspace</h2><p className="type-caption mt-ds-xs max-w-3xl text-muted-foreground">No connected CMS. Publishing a story updates the saved website preview across open tabs. Use Website & publishing to deploy a public release. A writing backup includes private drafts and must not be used as the public content file.</p></div></div><button type="button" onClick={() => downloadJournal({ posts: journal.posts, media: journal.media }, "gardenia-journal-backup.json")} className="ds-button ds-button-secondary min-h-11 border-border"><Download size={15} aria-hidden="true" />Export writing backup</button></aside>
    <aside className="mb-ds-xl flex flex-wrap items-center justify-between gap-ds-lg border border-border bg-card p-ds-lg"><div className="max-w-3xl"><h2 className="type-label">{automaticDrafts.length ? `${automaticDrafts.length} automatic blog drafts ready to review` : "Your next upload can become your next story"}</h2><p className="type-body mt-ds-sm text-muted-foreground">{automaticDrafts.length ? "Prepared from your gallery uploads and existing captions. Review and publish when ready; no articles were published automatically." : "Upload photographs in Galleries. Collections and caption-led blog drafts are prepared in this browser, without copying details into a blank article."}</p></div>{automaticDrafts[0] ? <Link to={`/dashboard/journal/${automaticDrafts[0].id}`} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Review newest draft<ArrowUpRight size={16} aria-hidden="true" /></Link> : <Link to="/dashboard/gallery" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Upload photographs<ArrowUpRight size={16} aria-hidden="true" /></Link>}</aside>
    {journal.storageError && <div className="mb-ds-lg"><WorkflowNotice tone="error" title="Journal storage needs attention" detail={journal.storageError} /></div>}
    {message && <div className="mb-ds-lg"><WorkflowNotice tone="success" title="Local story records updated" detail={message}><button type="button" onClick={() => setMessage("")} className="type-label min-h-11 underline underline-offset-4">Dismiss message</button></WorkflowNotice></div>}
    <section aria-label="Journal stories" className="border border-border bg-card">
      <h2 id="journal-library-heading" tabIndex={-1} className="type-label border-b border-border px-ds-lg py-ds-lg text-xl focus-visible:outline-2 focus-visible:outline-ring">Story library</h2>
      <div className="ds-tabs border-b border-border px-ds-lg pt-ds-sm"><div onKeyDown={navigateTabs} className="ds-tab-list border-0" role="tablist" aria-label="Filter stories by status">
        <button id="journal-tab-all" type="button" role="tab" tabIndex={status === "all" ? 0 : -1} aria-controls="journal-post-list" aria-selected={status === "all"} onClick={() => switchStatus("all")} className="ds-tab min-h-11 px-ds-md"><span>All stories</span><span className="type-caption ml-ds-sm">{count("all")}</span></button>
        <button id="journal-tab-published" type="button" role="tab" tabIndex={status === "published" ? 0 : -1} aria-controls="journal-post-list" aria-selected={status === "published"} onClick={() => switchStatus("published")} className="ds-tab min-h-11 px-ds-md"><span>Published</span><span className="type-caption ml-ds-sm">{count("published")}</span></button>
        <button id="journal-tab-draft" type="button" role="tab" tabIndex={status === "draft" ? 0 : -1} aria-controls="journal-post-list" aria-selected={status === "draft"} onClick={() => switchStatus("draft")} className="ds-tab min-h-11 px-ds-md"><span>Drafts</span><span className="type-caption ml-ds-sm">{count("draft")}</span></button>
        <button id="journal-tab-scheduled" type="button" role="tab" tabIndex={status === "scheduled" ? 0 : -1} aria-controls="journal-post-list" aria-selected={status === "scheduled"} onClick={() => switchStatus("scheduled")} className="ds-tab min-h-11 px-ds-md"><span>Scheduled</span><span className="type-caption ml-ds-sm">{count("scheduled")}</span></button>
        <button id="journal-tab-trash" type="button" role="tab" tabIndex={status === "trash" ? 0 : -1} aria-controls="journal-post-list" aria-selected={status === "trash"} onClick={() => switchStatus("trash")} className="ds-tab min-h-11 px-ds-md"><span>Trash</span><span className="type-caption ml-ds-sm">{count("trash")}</span></button>
      </div></div>
      <div className="owner-journal-tools gap-ds-md border-b border-border p-ds-lg">
        <div className="ds-field"><label htmlFor="journal-story-search" className="ds-field-label">Find a story</label><div className="relative"><Search size={17} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" /><input id="journal-story-search" type="search" className="ds-input w-full pl-ds-2xl" value={query} onChange={event => setQuery(event.target.value)} placeholder="Title, introduction or author…" /></div></div>
        <div className="ds-field"><label htmlFor="journal-story-category" className="ds-field-label">Category</label><select id="journal-story-category" className="ds-input w-full" value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{journalCategories.map((item, index) => <option key={item}>{item}</option>)}</select></div>
        <div className="ds-field"><label htmlFor="journal-story-sort" className="ds-field-label">Sort by</label><select id="journal-story-sort" className="ds-input w-full" value={sort} onChange={event => setSort(event.target.value)}><option value="updated">Recently edited</option><option value="created">Newest first</option><option value="title">Title A–Z</option></select></div>
      </div>
      {selected.length > 0 && <div className="flex flex-wrap items-center gap-ds-md border-b border-border bg-accent px-ds-lg py-ds-sm"><span className="type-label">{`${selected.length} selected`}</span>{status === "trash" ? <><button className="ds-button ds-button-secondary min-h-11" onClick={() => setState(selected, "draft")}><Undo2 size={15} />Restore drafts</button><button className="ds-button min-h-11 text-destructive" onClick={() => setConfirm(selected)}><Trash2 size={15} />Delete permanently</button></> : <button className="ds-button ds-button-secondary min-h-11" onClick={() => setState(selected, "trash")}><Trash2 size={15} />Move to trash</button>}<button type="button" className="type-label min-h-11 underline" onClick={() => setSelected([])}>Clear selection</button></div>}
      <div id="journal-post-list" role="tabpanel" tabIndex={0} aria-labelledby={`journal-tab-${status}`} className="min-w-0 focus-visible:outline-2 focus-visible:outline-ring">
        <TableScrollRegion label="Journal story library">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <caption className="sr-only">Saved stories, publication status and editing actions. Select stories on this page for bulk actions.</caption>
            <thead><tr>
              <th scope="col" className="w-14 px-ds-lg py-ds-sm"><label className="flex min-h-11 items-center"><input ref={selectPage} type="checkbox" aria-label="Select all stories on this page" aria-checked={someSelected && !allSelected ? "mixed" : allSelected} className="size-4 accent-primary" checked={allSelected} onChange={event => setSelected(previous => event.target.checked ? [...new Set([...previous, ...visiblePosts.map(post => post.id)])] : previous.filter(id => !visiblePosts.some(post => post.id === id)))} /></label></th>
              <th scope="col" className="type-label px-ds-md py-ds-md">Story</th>
              <th scope="col" className="type-label px-ds-lg py-ds-md">Status</th>
              <th scope="col" className="type-label px-ds-lg py-ds-md">Category</th>
              <th scope="col" className="type-label px-ds-lg py-ds-md">Last edited</th>
              <th scope="col" className="type-label px-ds-lg py-ds-md"><span className="sr-only">Actions</span></th>
            </tr></thead>
            <tbody>{visiblePosts.map((post, index) => <tr key={post.id} data-story-id={post.id} aria-selected={selected.includes(post.id)} className="border-t border-border hover:bg-secondary/40">
              <td className="px-ds-lg py-ds-md"><label className="flex min-h-11 items-center"><input type="checkbox" className="size-4 accent-primary" aria-label={`Select ${post.title || "Untitled story"}`} checked={selected.includes(post.id)} onChange={event => setSelected(previous => event.target.checked ? [...previous, post.id] : previous.filter(id => id !== post.id))} /></label></td>
              <td className="px-ds-md py-ds-md"><div className="flex items-center gap-ds-md">
                <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden bg-secondary"><FileText className="pointer-events-none absolute text-muted-foreground" size={22} aria-hidden="true" />{post.cover && <img key={post.cover} src={photographSource(post.cover)} alt="" loading="lazy" className="relative h-full w-full bg-secondary object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</div>
                <div className="max-w-md"><Link to={`/dashboard/journal/${post.id}`} className="type-label inline-flex min-h-11 items-center underline-offset-4 hover:underline">{post.title || "Untitled story"}</Link><p className="type-caption line-clamp-1 text-muted-foreground">{post.excerpt || "Add a short introduction to your story."}</p><span className="type-caption mt-ds-xs block text-muted-foreground">{post.author}</span></div>
              </div></td>
              <td className="px-ds-lg py-ds-md"><span data-status={post.status} className="type-caption inline-flex bg-muted px-ds-sm py-ds-xs capitalize data-[status=published]:bg-success data-[status=published]:text-success-foreground data-[status=scheduled]:bg-warning data-[status=scheduled]:text-warning-foreground">{post.status}</span>{post.status === "published" && <span className="type-caption mt-ds-xs block text-muted-foreground">Browser preview</span>}</td>
              <td className="type-caption px-ds-lg py-ds-md">{post.category}</td>
              <td className="px-ds-lg py-ds-md"><time className="type-caption whitespace-nowrap text-muted-foreground" dateTime={post.updatedAt}>{new Date(post.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</time></td>
              <td className="px-ds-md py-ds-md"><div className="flex gap-ds-xs">{post.status === "trash" ? <>
                <button type="button" title="Restore story as a draft" className="ds-button min-h-11 min-w-11 p-ds-sm" aria-label={`Restore ${post.title}`} onClick={() => setState([post.id], "draft")}><Undo2 size={17} aria-hidden="true" /></button>
                <button type="button" title="Delete story permanently" className="ds-button min-h-11 min-w-11 p-ds-sm text-destructive" aria-label={`Delete ${post.title} permanently`} onClick={() => setConfirm([post.id])}><Trash2 size={17} aria-hidden="true" /></button>
              </> : <>
                <button type="button" title="Duplicate story" className="ds-button min-h-11 min-w-11 p-ds-sm" aria-label={`Duplicate ${post.title}`} onClick={() => { const id = journal.duplicate(post); if (id) navigate(`/dashboard/journal/${id}`); }}><Copy size={16} aria-hidden="true" /></button>
                <button type="button" title="Move story to trash" className="ds-button min-h-11 min-w-11 p-ds-sm text-muted-foreground" aria-label={`Move ${post.title} to trash`} onClick={() => setState([post.id], "trash")}><Trash2 size={16} aria-hidden="true" /></button>
              </>}</div></td>
            </tr>)}</tbody>
          </table>
        </TableScrollRegion>
      </div>
      {!posts.length && <WorkflowEmpty title={query || category ? "No stories match these filters" : status !== "all" ? "No stories with this status" : "Start your first story"} detail={query || category || status !== "all" ? "Clear the current view to return to all stories. Your saved writing is unchanged." : "Create a draft, add your words and imagery, then preview before publishing locally."}>{query || category || status !== "all" ? <button type="button" onClick={() => { setQuery(""); setCategory(""); switchStatus("all"); }} className="ds-button ds-button-secondary">Show all stories</button> : <button type="button" onClick={create} className="ds-button ds-button-primary">Write your first story</button>}</WorkflowEmpty>}
      <footer className="border-t border-border"><StudioPagination label="Story library pages" noun="stories" total={posts.length} page={currentPage} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} focusTarget="journal-library-heading" /></footer>
    </section>
    <details className="mt-ds-xl border border-border bg-card"><summary className="type-label min-h-12 cursor-pointer p-ds-lg">Optional editorial helpers · Prototype guidance</summary><div className="border-t border-border p-ds-md sm:p-ds-lg"><EditorialAssistants /></div></details>
    {confirm && <JournalDialog title="Delete permanently?" onClose={() => setConfirm(null)}><div className="p-ds-xl"><p className="type-body text-muted-foreground">This removes these stories and their revisions from this browser. Export a backup first if you want to keep them.</p><ul className="mt-ds-md list-disc space-y-ds-sm pl-ds-lg">{confirm.map((id, index) => <li key={id} className="type-body break-words">{journal.posts.find(post => post.id === id)?.title || "Untitled story"}</li>)}</ul>{journal.storageError && <p role="alert" className="type-body mt-ds-lg text-destructive">{journal.storageError}</p>}<div className="mt-ds-xl flex flex-wrap justify-end gap-ds-sm"><button type="button" className="ds-button ds-button-secondary min-h-11" onClick={() => setConfirm(null)}>Keep stories</button><button type="button" className="ds-button ds-button-primary min-h-11" onClick={() => { setMessage(""); if (journal.deletePosts(confirm)) { setSelected([]); setConfirm(null); setMessage("Stories permanently deleted."); } }}>Delete permanently</button></div></div></JournalDialog>}
  </main>;
}
