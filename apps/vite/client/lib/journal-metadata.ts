import type { JSONContent } from "@tiptap/core";
import { plainText, type PostContent } from "./journal-types";

const headings = (node: JSONContent): string[] => node.type === "heading" ? [plainText(node)] : (node.content || []).flatMap(headings);
export const publicJournalTags = (story: PostContent) => story.tags.filter(tag => !/^(source-gallery:|automation-batch:|prepared-draft$|review-required$|auto-)/i.test(tag));
// Published metadata only, never draft bodies, account details or notebook notes.
export function journalMetadata(story: PostContent): string {
  return `${story.title} ${story.category} ${story.excerpt} ${publicJournalTags(story).join(" ")} ${headings(story.content).slice(0, 6).join(" ")}`;
}
