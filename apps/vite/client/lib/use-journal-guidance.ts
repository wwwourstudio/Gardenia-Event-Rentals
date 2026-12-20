import { useCallback } from "react";
import { useBrowserJepa } from "./browser-jepa";
import { metadataTokens } from "./browser-jepa-model";
import { useGardeniaEdit } from "./gardenia-edit";
import { editMoods } from "./gardenia-matching";
import { journalMetadata, publicJournalTags } from "./journal-metadata";
import type { PostContent } from "./journal-types";

export function useJournalGuidance(context?: PostContent, useModel = true) {
  const model = useBrowserJepa();
  const { mood } = useGardeniaEdit();
  const direction = editMoods[mood];
  const query = context ? journalMetadata(context) : `${direction.title} ${direction.terms.join(" ")}`;
  const active = useModel && model.active;
  const assess = useCallback((story: PostContent) => {
    const text = journalMetadata(story);
    const documentTokens = new Set(metadataTokens(text));
    const shared = metadataTokens(query).filter(token => documentTokens.has(token));
    const tags = context ? publicJournalTags(story).filter(tag => publicJournalTags(context).some(current => current.toLowerCase() === tag.toLowerCase())) : [];
    const moodTerms = context ? [] : direction.terms.filter(term => text.toLowerCase().includes(term));
    const sameCategory = !!context && story.category === context.category;
    const grounded = shared.length > 0 || sameCategory;
    let learned: number | null = null;
    try { if (active && grounded) learned = model.scoreMetadata(query, text); }
    catch { /* A model failure must not remove the ordinary reading list. */ }
    const learnedUsed = typeof learned === "number" && Number.isFinite(learned);
    const score = tags.length * 4 + (sameCategory ? 3 : 0) + shared.length + moodTerms.length * 3 + (learnedUsed ? Math.max(-1, Math.min(1, learned!)) * 0.75 : 0);
    const reason = tags.length ? `Shared topic: ${tags.slice(0, 2).join(", ")}` : moodTerms.length ? `Direction match: ${moodTerms.slice(0, 3).join(", ")}` : sameCategory ? `More on ${story.category.toLowerCase()}` : shared.length ? `Shared language: ${shared.slice(0, 3).join(", ")}` : "An adjacent subject to explore";
    return { score, reason, learnedUsed };
  }, [query, context, direction, active, model.scoreMetadata]);
  const status = active ? "Local metadata model + text matching" : model.training ? "Text matching · local model preparing" : model.runtimeChecking ? "Text matching · local model checking" : "Text matching · local model not in use";
  return { assess, active, status, direction, issue: model.runtimeError || model.error || model.galleryError || "", journalRecords: model.corpus.journalPublished };
}
