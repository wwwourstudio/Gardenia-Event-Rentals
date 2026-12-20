import { postSnapshot, slugify, wordCount, type JournalPost, type PostContent } from "./journal-types";

// A schedule owns a frozen snapshot, never the writer's subsequent draft edits.
// Legacy schedules get a snapshot the first time they enter this workspace.
export function resolveJournalSchedule(post: JournalPost, now = Date.now()): JournalPost {
  if (post.status !== "scheduled") return post;
  const scheduledContent = post.scheduledContent || postSnapshot(post);
  const due = Date.parse(post.scheduledAt);
  if (Number.isFinite(due) && due <= now) return {
    ...post, status: "published", published: scheduledContent,
    publishedAt: post.scheduledAt, scheduledAt: "", scheduledContent: null,
  };
  return post.scheduledContent ? post : { ...post, scheduledContent };
}

export function journalPublicationErrors(story: PostContent, posts: JournalPost[], id: string): string[] {
  const slug = slugify(story.slug || story.title);
  return [
    ...(!story.title.trim() ? ["Add a story title."] : []),
    ...(!slug ? ["Add a valid URL slug in Search & sharing."] : []),
    ...(posts.some(other => other.id !== id && other.status !== "trash" &&
      [other.slug, other.published?.slug, other.scheduledContent?.slug].some(value => value && slugify(value) === slug))
      ? ["This URL slug is already used by another story. Choose a different slug in Search & sharing."] : []),
    ...(!wordCount(story.content) ? ["Write some story content."] : []),
    ...(story.cover && !story.coverAlt.trim() ? ["Describe the featured image with alternative text."] : []),
  ];
}
