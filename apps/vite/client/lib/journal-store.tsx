import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { initialJournalMedia, initialJournalPosts } from "./journal-seed";
import { portfolioJournalMedia, portfolioJournalPosts, portfolioJournalRelease } from "./portfolio-journal-release";
import { additionalJournalMedia, additionalJournalPosts, additionalJournalRelease } from "./portfolio-journal-additions";
import { gatheringJournalMedia, gatheringJournalPosts, gatheringJournalRelease } from "./portfolio-gathering-journal";
import { botanicalJournalMedia, botanicalJournalPosts, botanicalJournalRelease } from "./portfolio-botanical-journal";
import { ceremonyJournalMedia, ceremonyJournalPosts, ceremonyJournalRelease } from "./portfolio-ceremony-journal";
import { framesJournalMedia, framesJournalPosts, framesJournalRelease } from "./portfolio-frames-journal";
import { tablesideJournalMedia, tablesideJournalPosts, tablesideJournalRelease } from "./portfolio-tableside-journal";
import { orchidJournalMedia, orchidJournalPosts, orchidJournalRelease } from "./portfolio-orchid-journal";
import { atmosphereJournalMedia, atmosphereJournalPosts, atmosphereJournalRelease } from "./portfolio-atmosphere-journal";
import { expressionJournalMedia, expressionJournalPosts, expressionJournalRelease } from "./portfolio-expression-journal";
import { reverieJournalMedia, reverieJournalPosts, reverieJournalRelease } from "./portfolio-reverie-journal";
import { contrastJournalMedia, contrastJournalPosts, contrastJournalRelease } from "./portfolio-contrast-journal";
import { passageJournalMedia, passageJournalPosts, passageJournalRelease } from "./portfolio-passage-journal";
import { keepsakeJournalMedia, keepsakeJournalPosts, keepsakeJournalRelease } from "./portfolio-keepsake-journal";
import { journalCategories, type JournalMedia, type JournalPost } from "./journal-types";
import { usePublicWebsite } from "./public-website";
import { deepenKnownJournal } from "./journal-depth";
import { recoverKnownJournal } from "./journal-recovery";
import { journalPublicationErrors, resolveJournalSchedule } from "./journal-publication";

const KEY = "gardenia-journal-v1";
const editorialOriginals = [...initialJournalPosts, ...portfolioJournalPosts, ...additionalJournalPosts, ...gatheringJournalPosts, ...botanicalJournalPosts, ...ceremonyJournalPosts, ...framesJournalPosts, ...tablesideJournalPosts, ...orchidJournalPosts, ...atmosphereJournalPosts, ...expressionJournalPosts, ...reverieJournalPosts, ...contrastJournalPosts, ...passageJournalPosts, ...keepsakeJournalPosts];
type JournalState = { posts: JournalPost[]; media: JournalMedia[]; appliedContentReleases?: string[] };
function includePortfolioStories(data: JournalState): JournalState {
  let next = data;
  for (const release of [
    { id: portfolioJournalRelease, posts: portfolioJournalPosts, media: portfolioJournalMedia },
    { id: additionalJournalRelease, posts: additionalJournalPosts, media: additionalJournalMedia },
    { id: gatheringJournalRelease, posts: gatheringJournalPosts, media: gatheringJournalMedia },
    { id: botanicalJournalRelease, posts: botanicalJournalPosts, media: botanicalJournalMedia },
    { id: ceremonyJournalRelease, posts: ceremonyJournalPosts, media: ceremonyJournalMedia },
    { id: framesJournalRelease, posts: framesJournalPosts, media: framesJournalMedia },
    { id: tablesideJournalRelease, posts: tablesideJournalPosts, media: tablesideJournalMedia },
    { id: orchidJournalRelease, posts: orchidJournalPosts, media: orchidJournalMedia },
    { id: atmosphereJournalRelease, posts: atmosphereJournalPosts, media: atmosphereJournalMedia },
    { id: expressionJournalRelease, posts: expressionJournalPosts, media: expressionJournalMedia },
    { id: reverieJournalRelease, posts: reverieJournalPosts, media: reverieJournalMedia },
    { id: contrastJournalRelease, posts: contrastJournalPosts, media: contrastJournalMedia },
    { id: passageJournalRelease, posts: passageJournalPosts, media: passageJournalMedia },
    { id: keepsakeJournalRelease, posts: keepsakeJournalPosts, media: keepsakeJournalMedia },
  ]) {
    if (next.appliedContentReleases?.includes(release.id)) continue;
    // Separate release markers preserve deletions and all earlier owner edits.
    next = {
      ...next,
      posts: [...release.posts.filter(post => !next.posts.some(item => item.id === post.id || item.slug === post.slug || item.published?.slug === post.slug)), ...next.posts],
      media: [...release.media.filter(photo => !next.media.some(item => item.id === photo.id || item.src === photo.src)), ...next.media],
      appliedContentReleases: [...(next.appliedContentReleases || []), release.id],
    };
  }
  return { ...next, posts: deepenKnownJournal(recoverKnownJournal(next.posts, editorialOriginals), editorialOriginals).map(post => resolveJournalSchedule(post)) };
}
function load(): JournalState {
  try { const saved = JSON.parse(localStorage.getItem(KEY) || "null"); if (Array.isArray(saved?.posts) && Array.isArray(saved?.media)) return includePortfolioStories(saved); } catch { /* A fresh local workspace is still available. */ }
  return includePortfolioStories({ posts: initialJournalPosts, media: initialJournalMedia });
}
const sourceJournalPosts = includePortfolioStories({ posts: initialJournalPosts, media: initialJournalMedia }).posts;
function useJournalState() {
  const { content, useLocalContent } = usePublicWebsite();
  const [data, setData] = useState<JournalState>(load);
  const current = useRef(data);
  const [storageError, setStorageError] = useState("");
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const refresh = () => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw === null) return;
        const saved = JSON.parse(raw);
        if (!Array.isArray(saved?.posts) || !Array.isArray(saved?.media)) return;
        const next = includePortfolioStories(saved);
        if (JSON.stringify(next) !== JSON.stringify(current.current)) { current.current = next; setData(next); }
      } catch { /* Never overwrite usable writing with a malformed peer save. */ }
    };
    const receive = (event: StorageEvent) => { if (event.key === KEY || event.key === null) refresh(); };
    window.addEventListener("storage", receive); window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", receive); window.removeEventListener("focus", refresh); };
  }, []);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const commit = useCallback((next: JournalState) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); current.current = next; setData(next); setStorageError(""); return true; }
    catch { setStorageError("Browser storage is full or unavailable. Export your writing before leaving, or remove unused uploads and try saving again."); return false; }
  }, []);
  // One durable write per upload batch. Stable IDs make retries idempotent and
  // preserve every existing draft, including manually edited or trashed posts.
  const saveGeneratedPosts = useCallback((posts: JournalPost[]) => {
    const previous = load();
    const missing = posts.filter(post => !previous.posts.some(value => value.id === post.id));
    return !missing.length || commit({ ...previous, posts: [...missing, ...previous.posts] });
  }, [commit]);
  const savePost = useCallback((post: JournalPost, expectedUpdatedAt?: string) => {
    const previous = load();
    const existing = previous.posts.find(item => item.id === post.id);
    if (expectedUpdatedAt !== undefined && (!existing || existing.updatedAt !== expectedUpdatedAt)) {
      setStorageError("This story changed or was removed in another tab. Your writing is still open. Export it before reopening the latest version; it has not been overwritten.");
      return false;
    }
    if (existing?.status === "trash") {
      setStorageError("This story is in trash. Export your open writing, then restore the story from the library before editing it.");
      return false;
    }
    const next = resolveJournalSchedule(post);
    const publication = next.status === "scheduled" ? next.scheduledContent : next.published;
    const previousPublication = next.status === "scheduled" ? existing?.scheduledContent : existing?.published;
    if (publication && JSON.stringify(publication) !== JSON.stringify(previousPublication)) {
      const errors = journalPublicationErrors(publication, previous.posts, next.id);
      if (errors.length) { setStorageError(errors.join(" ")); return false; }
    }
    if (next.status === "scheduled" && !Number.isFinite(Date.parse(next.scheduledAt))) {
      setStorageError("Choose a valid future date and time before scheduling."); return false;
    }
    return commit({ ...previous, posts: existing ? previous.posts.map(item => item.id === post.id ? next : item) : [next, ...previous.posts] });
  }, [commit]);
  const createPost = () => {
    const date = new Date().toISOString();
    const post: JournalPost = { id: crypto.randomUUID(), title: "", slug: "", excerpt: "", content: { type: "doc", content: [{ type: "paragraph" }] }, cover: "", coverAlt: "", category: "Design notes", tags: [], author: "Gardenia Studio", seoTitle: "", seoDescription: "", status: "draft", createdAt: date, updatedAt: date, publishedAt: "", scheduledAt: "", published: null, revisions: [] };
    return savePost(post) ? post.id : null;
  };
  // Read immediately before every mutation, not just writer saves: another
  // open Studio tab may have newer stories or media than this render.
  const mutate = (change: (previous: JournalState) => JournalState) => commit(change(load()));
  const updateStatus = (ids: string[], status: "draft" | "trash") => mutate(previous => ({ ...previous, posts: previous.posts.map(post => ids.includes(post.id) ? { ...post, status, published: status === "draft" ? null : post.published, scheduledAt: "", scheduledContent: null, updatedAt: new Date().toISOString() } : post) }));
  const deletePosts = (ids: string[]) => {
    const previous = load();
    if (ids.some(id => previous.posts.some(post => post.id === id && post.status !== "trash"))) {
      setStorageError("A selected story was restored in another tab. Nothing was deleted. Close this dialog and review the library."); return false;
    }
    return commit({ ...previous, posts: previous.posts.filter(post => !ids.includes(post.id)) });
  };
  const duplicate = (post: JournalPost) => {
    const id = crypto.randomUUID(); const date = new Date().toISOString();
    return savePost({ ...post, id, title: `${post.title || "Untitled"} (copy)`, slug: `${post.slug || "untitled"}-${id.slice(0, 6)}`, status: "draft", published: null, publishedAt: "", scheduledAt: "", scheduledContent: null, createdAt: date, updatedAt: date, revisions: [] }) ? id : null;
  };
  const addMedia = (media: JournalMedia) => mutate(previous => ({ ...previous, media: [media, ...previous.media.filter(item => item.id !== media.id)] }));
  const removeMedia = (id: string) => mutate(previous => ({ ...previous, media: previous.media.filter(item => item.id !== id) }));
  const posts = useMemo(() => data.posts.map(post => resolveJournalSchedule(post, now)), [data.posts, now]);
  const publicPosts = useMemo(() => {
    const source = useLocalContent ? posts : deepenKnownJournal(recoverKnownJournal(content?.posts ?? sourceJournalPosts, editorialOriginals), editorialOriginals);
    return source.map(post => resolveJournalSchedule(post, now)).filter(post => post.status !== "trash" && post.published)
      .sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));
  }, [posts, useLocalContent, content?.posts, now]);
  const categories = [...new Set([...journalCategories, ...data.posts.filter(post => post.status !== "trash").map(post => post.category)])];
  return { ...data, posts, publicPosts, categories, storageError, savePost, saveGeneratedPosts, createPost, updateStatus, deletePosts, duplicate, addMedia, removeMedia };
}
const JournalContext = createContext<ReturnType<typeof useJournalState> | null>(null);
export function JournalProvider({ children }: { children: ReactNode }) { const state = useJournalState(); return <JournalContext.Provider value={state}>{children}</JournalContext.Provider>; }
export function useJournal() { const value = useContext(JournalContext); if (!value) throw new Error("JournalProvider is required"); return value; }
