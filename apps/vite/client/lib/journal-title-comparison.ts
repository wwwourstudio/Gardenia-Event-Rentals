import type { JournalPost, PostContent } from "./journal-types";

export const MAX_JOURNAL_TITLE_LENGTH = 180;

/** A proposed title is not written anywhere until an explicit owner approval. */
export function titleComparisonError(original: string, candidate: string): string {
  if (!candidate.trim()) return "Enter a proposed title.";
  if (candidate.trim().length > MAX_JOURNAL_TITLE_LENGTH) return "Keep the proposed title at 180 characters or fewer.";
  if (candidate.trim() === original.trim()) return "Enter a different title to compare.";
  return "";
}

/** Preserve the old title with the existing revision mechanism; never alter publish state. */
export function prepareTitleComparison(current: JournalPost, openedTitle: string, candidate: string, date: string, revisionId: string, snapshot: (post: PostContent) => PostContent): JournalPost | null {
  if (current.status === "trash" || current.title !== openedTitle || titleComparisonError(openedTitle, candidate)) return null;
  return {
    ...current,
    title: candidate.trim(),
    updatedAt: date,
    revisions: [{ id: revisionId, date, label: "Before title comparison", snapshot: snapshot(current) }, ...current.revisions].slice(0, 12),
  };
}
