import type { PostContent } from "./journal-types";

export function needsEditorialApproval(story: PostContent): boolean {
  return story.tags.includes("auto-editorial-v2");
}

// Confirmation is specific to the complete editable publication snapshot.
export function editorialApprovalSignature(story: PostContent): string {
  const { title, slug, excerpt, content, cover, coverAlt, category, tags, author, seoTitle, seoDescription } = story;
  return JSON.stringify({ title, slug, excerpt, content, cover, coverAlt, category, tags, author, seoTitle, seoDescription });
}

export function canPublishPreparedArticle(story: PostContent, approval: string | null): boolean {
  return !needsEditorialApproval(story) || approval === editorialApprovalSignature(story);
}
