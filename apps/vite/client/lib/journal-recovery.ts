import { plainText, slugify, type JournalPost } from "./journal-types";

// Repair incomplete published snapshots only. Drafts, publication decisions,
// deleted posts and nonempty owner-written prose remain exactly as saved.
export function recoverKnownJournal(posts: JournalPost[], originals: JournalPost[]): JournalPost[] {
  const sources = new Map(originals.map(post => [post.id, post]));
  return posts.map(post => {
    const baseline = sources.get(post.id)?.published;
    if (!post.published || !baseline || post.status === "trash") return post;
    const saved = post.published;
    const missingContent = !saved.content || !plainText(saved.content).trim();
    if (saved.title?.trim() && saved.slug?.trim() && !missingContent) return post;
    return { ...post, published: {
      ...saved,
      title: saved.title?.trim() ? saved.title : baseline.title,
      slug: saved.slug?.trim() ? saved.slug : baseline.slug,
      excerpt: saved.excerpt || baseline.excerpt,
      content: missingContent ? baseline.content : saved.content,
    } };
  });
}

function routeKey(value: string) {
  let decoded = value;
  try { decoded = decodeURIComponent(value); } catch { /* Compare the original malformed path safely. */ }
  return decoded.trim().replace(/^\/+|\/+$/g, "").replace(/\.html?$/i, "").toLowerCase();
}

export function findPublicJournalPost(posts: JournalPost[], slug: string | undefined) {
  if (!slug) return undefined;
  const key = routeKey(slug);
  // Published slugs always win over legacy title, ID or working-slug aliases.
  return posts.find(post => post.published && routeKey(post.published.slug) === key)
    || posts.find(post => post.published && [post.id, post.slug, slugify(post.published.title)].some(alias => routeKey(alias) === key));
}
