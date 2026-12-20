import type { JSONContent } from "@tiptap/core";

export type PostStatus = "draft" | "published" | "scheduled" | "trash";
export type JournalMedia = { id: string; src: string; alt: string; name: string };
export type PostContent = {
  title: string; slug: string; excerpt: string; content: JSONContent;
  cover: string; coverAlt: string; category: string; tags: string[];
  author: string; seoTitle: string; seoDescription: string;
};
export type PostRevision = { id: string; date: string; label: string; snapshot: PostContent };
export type JournalPost = PostContent & {
  id: string; status: PostStatus; createdAt: string; updatedAt: string;
  publishedAt: string; scheduledAt: string; published: PostContent | null;
  scheduledContent?: PostContent | null;
  revisions: PostRevision[];
};
export const journalCategories = ["Design notes", "The art of gathering", "Flowers & foliage", "Planning beautifully"];
export const slugify = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export function plainText(node: JSONContent): string {
  if (typeof node.text === "string") return node.text;
  if (node.type === "hardBreak") return " ";
  return (node.content || []).map(plainText).join(["paragraph", "heading", "codeBlock"].includes(node.type || "") ? "" : " ");
}
export const wordCount = (content: JSONContent) => plainText(content).trim().split(/\s+/).filter(Boolean).length;
export const readingTime = (content: JSONContent) => `${Math.max(1, Math.ceil(wordCount(content) / 200))} min read`;
export function postSnapshot(post: PostContent): PostContent {
  const { title, slug, excerpt, content, cover, coverAlt, category, tags, author, seoTitle, seoDescription } = post;
  return { title, slug, excerpt, content, cover, coverAlt, category, tags, author, seoTitle, seoDescription };
}
export function downloadJournal(value: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
