import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EditorContent, useEditor } from "@tiptap/react";
import { ArrowLeft, ArrowUpRight, Check, Columns2, Download, Expand, Eye, HardDrive, Minimize2, Save } from "lucide-react";
import { useJournal } from "../../lib/journal-store";
import { downloadJournal, postSnapshot, readingTime, slugify, wordCount, type JournalPost, type PostContent } from "../../lib/journal-types";
import { journalExtensions } from "./journal-extensions";
import { JournalToolbar } from "./JournalToolbar";
import { JournalInspector } from "./JournalInspector";
import { JournalMediaPicker } from "./JournalMediaPicker";
import { JournalDialog } from "./JournalDialog";
import { JournalTitleComparison } from "./JournalTitleComparison";
import { prepareTitleComparison } from "../../lib/journal-title-comparison";
import { JournalStory } from "./JournalStory";
import { JournalPublishDialog } from "./JournalPublishDialog";
import { journalPublicationErrors, resolveJournalSchedule } from "../../lib/journal-publication";
import { confirmAction } from "../ConfirmDialog";

export function JournalWriter({ initialPost }: { initialPost: JournalPost }) {
  const journal = useJournal(); const [post, setPost] = useState(initialPost);
  const [saveState, setSaveState] = useState("saved"); const [focus, setFocus] = useState(false); const [settings, setSettings] = useState(() => window.matchMedia("(min-width: 1536px)").matches);
  const [preview, setPreview] = useState(false); const [publish, setPublish] = useState(false); const [media, setMedia] = useState<"cover" | "inline" | null>(null); const [notice, setNotice] = useState("");
  const [unpublish, setUnpublish] = useState(false);
  const [comparisonTitle, setComparisonTitle] = useState<string | null>(null);
  const dirty = useRef(false); const postRef = useRef(post); postRef.current = post;
  const discardOnLeave = useRef(false);
  const baseUpdatedAt = useRef(initialPost.updatedAt);
  const currentRecord = journal.posts.find(item => item.id === post.id);
  const peerConflict = !currentRecord || currentRecord.status === "trash" || currentRecord.updatedAt !== baseUpdatedAt.current;
  useEffect(() => {
    // Reflect a due schedule without replacing any newer, private draft text.
    if (currentRecord?.status !== "published" || currentRecord.updatedAt !== baseUpdatedAt.current || postRef.current.status !== "scheduled") return;
    setPost(previous => ({ ...previous, status: "published", published: currentRecord.published, publishedAt: currentRecord.publishedAt, scheduledAt: "", scheduledContent: null }));
  }, [currentRecord?.status, currentRecord?.updatedAt]);
  const saveVersion = (value: JournalPost) => {
    const saved = journal.savePost(value, baseUpdatedAt.current);
    if (saved) baseUpdatedAt.current = value.updatedAt;
    return saved;
  };
  const saveRef = useRef(saveVersion); saveRef.current = saveVersion;
  const patch = (value: Partial<JournalPost>) => { dirty.current = true; setSaveState("unsaved"); setPost(previous => ({ ...previous, ...value })); setNotice(""); };
  const editor = useEditor({ extensions: journalExtensions(), content: initialPost.content, editorProps: { attributes: { class: "journal-rich min-h-96 focus:outline-none", "aria-label": "Story content", role: "textbox", "aria-multiline": "true" } }, onUpdate: ({ editor: current }) => { dirty.current = true; setSaveState("unsaved"); setPost(previous => ({ ...previous, content: current.getJSON() })); } });
  const persist = (checkpoint = false) => {
    const current = resolveJournalSchedule(postRef.current); const date = new Date().toISOString();
    const revisions = checkpoint ? [{ id: crypto.randomUUID(), date, label: "Saved checkpoint", snapshot: postSnapshot(current) }, ...(current.revisions.length ? current.revisions : [{ id: crypto.randomUUID(), date: initialPost.updatedAt, label: "Opened in writer", snapshot: postSnapshot(initialPost) }])].slice(0, 12) : current.revisions;
    const next = { ...current, slug: current.slug || slugify(current.title), updatedAt: date, revisions };
    if (saveRef.current(next)) { dirty.current = false; setPost(next); setSaveState("saved"); if (checkpoint) setNotice("Checkpoint saved in this browser."); return true; }
    setSaveState("error"); return false;
  };
  const persistRef = useRef(persist); persistRef.current = persist;
  useEffect(() => {
    if (!dirty.current) return;
    const timer = setTimeout(() => persistRef.current(), 850); return () => clearTimeout(timer);
  }, [post]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") { event.preventDefault(); persistRef.current(true); } if (event.key === "Escape") setFocus(false); };
    const unload = (event: BeforeUnloadEvent) => { if (dirty.current) { event.preventDefault(); event.returnValue = ""; } };
    let bypassed = false;
    const guard = (event: MouseEvent) => {
      if (bypassed || !dirty.current || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const target = new URL(anchor.href);
      if (target.pathname === window.location.pathname && target.search === window.location.search) return;
      if (persistRef.current()) return;
      event.preventDefault(); event.stopImmediatePropagation();
      void confirmAction({ title: "Leave without saving?", message: "This story could not be saved. Choose Stay here to export your writing first, or Leave and discard the unsaved edits.", confirmLabel: "Leave & discard", cancelLabel: "Stay here", destructive: true }).then((ok) => {
        if (!ok) return;
        discardOnLeave.current = true;
        bypassed = true;
        if (target.origin === window.location.origin) {
          window.history.pushState({}, "", `${target.pathname}${target.search}${target.hash}`);
          window.dispatchEvent(new PopStateEvent("popstate"));
        } else {
          window.location.assign(target.href);
        }
        window.setTimeout(() => { bypassed = false; }, 0);
      });
    };
    document.addEventListener("keydown", key); window.addEventListener("beforeunload", unload);
    document.addEventListener("click", guard, true);
    return () => { document.removeEventListener("keydown", key); window.removeEventListener("beforeunload", unload); document.removeEventListener("click", guard, true); if (dirty.current && !discardOnLeave.current) saveRef.current({ ...postRef.current, updatedAt: new Date().toISOString() }); };
  }, []);
  const restore = (snapshot: PostContent) => { patch(snapshot); editor?.commands.setContent(snapshot.content, { emitUpdate: false }); setNotice("Revision restored to your draft. Publish separately to update the local Journal."); };
  const approveComparedTitle = (candidate: string) => {
    if (comparisonTitle === null || peerConflict || journal.storageError) return false;
    const current = postRef.current;
    const next = prepareTitleComparison(current, comparisonTitle, candidate, new Date().toISOString(), crypto.randomUUID(), postSnapshot);
    if (!next) return false;
    if (!saveVersion(next)) { setSaveState("error"); return false; }
    dirty.current = false; postRef.current = next; setPost(next); setSaveState("saved");
    setNotice("Proposed title saved to your draft. The original is in story revisions. Publishing remains separate.");
    return true;
  };
  const errors = journalPublicationErrors(post, journal.posts, post.id);
  const publishPost = (scheduledAt: string) => {
    if (errors.length) return;
    if (scheduledAt && (!Number.isFinite(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.now())) return;
    const date = new Date().toISOString(); const current = { ...resolveJournalSchedule(postRef.current), title: postRef.current.title.trim(), slug: slugify(postRef.current.slug || postRef.current.title), tags: postRef.current.tags.map(tag => tag.trim()).filter(Boolean) };
    const next: JournalPost = { ...current, status: scheduledAt ? "scheduled" : "published", scheduledAt, scheduledContent: scheduledAt ? postSnapshot(current) : null, updatedAt: date, publishedAt: scheduledAt ? current.publishedAt : current.publishedAt || date, published: scheduledAt ? current.published : postSnapshot(current), revisions: [{ id: crypto.randomUUID(), date, label: scheduledAt ? "Scheduled locally" : "Published locally", snapshot: postSnapshot(current) }, ...current.revisions].slice(0, 12) };
    if (saveRef.current(next)) { dirty.current = false; setPost(next); setSaveState("saved"); setPublish(false); setNotice(scheduledAt ? "This version is scheduled in this browser. Later draft edits stay private unless you schedule them again. The app must be open after the chosen time; deploy a public release separately." : "Your story is published in this browser’s Journal. Shared publishing is not connected."); }
    else setSaveState("error");
  };
  const returnToDraft = () => {
    const current = resolveJournalSchedule(postRef.current);
    const keepPublished = current.status === "scheduled" && !!current.published;
    const next: JournalPost = { ...current, status: keepPublished ? "published" : "draft", published: keepPublished ? current.published : null, scheduledAt: "", scheduledContent: null, updatedAt: new Date().toISOString() };
    if (saveRef.current(next)) { dirty.current = false; setPost(next); setSaveState("saved"); setUnpublish(false); setNotice(keepPublished ? "Schedule canceled. The previous published version remains on the local Journal." : "Returned to draft and removed from this browser’s Journal."); }
    else setSaveState("error");
  };
  const goToHeading = (index: number) => {
    if (!editor) return; let current = -1; let target: number | null = null;
    editor.state.doc.descendants((node, position) => { if (node.type.name === "heading") { current++; if (current === index) target = position + 1; } });
    if (target !== null) editor.chain().focus().setTextSelection(target).scrollIntoView().run();
  };
  const toggleSettings = () => {
    setSettings(value => !value);
    if (!settings) requestAnimationFrame(() => {
      const inspector = document.getElementById("journal-story-settings");
      const grid = document.getElementById("journal-editor-grid");
      if (inspector && grid && grid.getBoundingClientRect().width < 1100) {
        inspector.scrollIntoView({ block: "start" }); inspector.focus({ preventScroll: true });
      }
    });
  };
  const returnToWriting = () => { setSettings(false); requestAnimationFrame(() => { document.getElementById("journal-story-title")?.focus(); }); };
  return <div className={focus ? "journal-editor-layout journal-focus" : "journal-editor-layout min-w-0"}>
    <header className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border bg-background px-ds-lg py-ds-md lg:px-ds-xl">
      <div className="flex min-w-0 items-center gap-ds-lg"><Link to="/dashboard/journal" className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-border" aria-label="Return to all stories"><ArrowLeft size={16} aria-hidden="true" /><span className="hidden sm:inline">All stories</span></Link><div><h1 className="type-label text-xl">{post.published ? "Edit story" : "New story"}</h1><output aria-live="polite" data-error={saveState === "error"} className="type-caption flex items-center gap-ds-xs text-muted-foreground data-[error=true]:text-destructive">{saveState === "saved" && <Check size={12} aria-hidden="true" />}<span>{saveState === "saved" ? "Saved to this browser" : saveState === "error" ? "Not saved · export a copy" : "Unsaved changes…"}</span></output></div></div>
      <div className="owner-writer-actions flex flex-wrap items-center gap-ds-sm"><button type="button" onClick={() => persist(true)} aria-label={post.published ? "Save changes" : "Save draft"} className="ds-button min-h-11 gap-ds-sm"><Save size={16} aria-hidden="true" /><span className="hidden md:inline">{post.published ? "Save changes" : "Save draft"}</span></button><button type="button" onClick={() => setPreview(true)} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-border"><Eye size={16} aria-hidden="true" />Preview</button><button type="button" onClick={() => setPublish(true)} className="ds-button ds-button-primary min-h-11">{post.published ? "Publish update…" : "Publish…"}</button><button type="button" onClick={toggleSettings} aria-expanded={settings} aria-controls="journal-story-settings" aria-label="Toggle story settings" className="ds-button size-11 border border-border p-ds-sm"><Columns2 size={17} aria-hidden="true" /></button><button type="button" onClick={() => setFocus(!focus)} aria-pressed={focus} aria-label={focus ? "Leave focus mode" : "Enter focus mode"} className="ds-button size-11 p-ds-sm">{focus ? <Minimize2 size={17} aria-hidden="true" /> : <Expand size={17} aria-hidden="true" />}</button></div>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-ds-sm border-b border-border bg-secondary/50 px-ds-lg py-ds-sm lg:px-ds-xl"><span className="type-caption flex items-center gap-ds-sm text-muted-foreground"><HardDrive size={14} aria-hidden="true" />Local publishing · No connected CMS</span><button type="button" onClick={() => downloadJournal(postRef.current, `${slugify(post.title) || "gardenia-draft"}.json`)} className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Download size={14} aria-hidden="true" />Export story</button></div>
    {(notice || journal.storageError) && <p role={journal.storageError ? "alert" : "status"} data-error={!!journal.storageError} className="type-body border-b border-border bg-accent px-ds-lg py-ds-md text-accent-foreground data-[error=true]:bg-warning data-[error=true]:text-warning-foreground">{journal.storageError || notice}</p>}
    {peerConflict && !journal.storageError && <p role="alert" className="type-body border-b border-border bg-warning px-ds-lg py-ds-md text-warning-foreground">This story changed or was removed in another tab. Your open writing is preserved here. Export a copy before returning to the library; saving will not overwrite the newer record.</p>}
    <div id="journal-editor-grid" data-settings={settings} className="owner-editor-grid grid min-w-0 items-start data-[settings=true]:xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0"><JournalToolbar editor={editor} onImage={() => setMedia("inline")} />
        <div className="bg-muted/30 p-ds-md lg:p-ds-xl"><div className="journal-editor-document mx-auto min-h-[65vh] max-w-4xl border border-border bg-background px-ds-lg py-ds-xl lg:px-ds-xl"><p className="type-caption mb-ds-xl text-muted-foreground">{`THE GARDENIA JOURNAL / ${post.category.toUpperCase()}`}</p><label className="ds-field mb-ds-xl"><span className="ds-field-label mb-ds-sm text-muted-foreground">Story title</span><textarea id="journal-story-title" className="journal-title-input owner-page-title min-h-24 w-full border-0 bg-transparent p-0 text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:outline-2 focus-visible:outline-ring" placeholder="Give your story a title…" value={post.title} onChange={event => patch({ title: event.target.value })} maxLength={180} rows={2} /></label><button type="button" onClick={() => setComparisonTitle(postRef.current.title)} className="type-caption mb-ds-lg inline-flex min-h-11 items-center underline underline-offset-4">Compare title…</button><EditorContent editor={editor} /></div></div>
        <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-background px-ds-lg py-ds-md"><output className="type-caption text-muted-foreground">{`${wordCount(post.content)} words · ${readingTime(post.content)}`}</output><span className="type-caption text-muted-foreground">Ctrl / ⌘ S to save a checkpoint</span>{post.published && <Link to={`/journal/${post.published.slug}`} className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">View published version <ArrowUpRight size={14} /></Link>}</footer>
      </div>
      {settings && <JournalInspector post={post} patch={patch} onImage={() => setMedia("cover")} restore={restore} onHeading={goToHeading} onUnpublish={() => setUnpublish(true)} onClose={returnToWriting} />}
    </div>
    {media && <JournalMediaPicker onClose={() => setMedia(null)} onSelect={(image, caption) => { if (media === "cover") patch({ cover: image.src, coverAlt: image.alt }); else editor?.chain().focus().insertContent({ type: "image", attrs: { src: image.src, alt: image.alt, caption } }).run(); setMedia(null); }} />}
    {comparisonTitle !== null && <JournalTitleComparison original={comparisonTitle} blocked={peerConflict || !!journal.storageError} onClose={() => setComparisonTitle(null)} onApprove={approveComparedTitle} />}
    {preview && <JournalDialog title="Story preview · Unpublished changes" onClose={() => setPreview(false)} wide><JournalStory story={postSnapshot(post)} preview /></JournalDialog>}
    {publish && <JournalPublishDialog post={post} errors={errors} saveError={journal.storageError} onClose={() => setPublish(false)} onPublish={publishPost} />}
    {unpublish && <JournalDialog title={post.status === "scheduled" ? "Cancel this schedule?" : "Return this story to draft?"} onClose={() => setUnpublish(false)}><div className="p-ds-xl"><p className="type-body text-muted-foreground">{post.status === "scheduled" && post.published ? "The scheduled update will be canceled. The previous published version stays on the local Journal." : "The story will leave this browser’s Journal. Your writing and revisions remain available as a draft."}</p>{journal.storageError && <p role="alert" className="type-body mt-ds-md text-destructive">{journal.storageError}</p>}<div className="mt-ds-xl flex flex-wrap justify-end gap-ds-sm"><button type="button" className="ds-button ds-button-secondary min-h-12" onClick={() => setUnpublish(false)}>Keep as it is</button><button type="button" className="ds-button ds-button-primary min-h-12" onClick={returnToDraft}>{post.status === "scheduled" ? "Cancel schedule" : "Return to draft"}</button></div></div></JournalDialog>}
  </div>;
}
