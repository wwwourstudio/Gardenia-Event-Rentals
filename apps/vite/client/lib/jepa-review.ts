import { useCallback, useRef, useState } from "react";
import { useJepaRecord } from "./use-jepa-record";

export const JEPA_REVIEW_KEY = "gardenia-jepa-review-v1";
export type PreferenceDecision = "pending" | "approved" | "rejected" | "hidden";
export type LearnedPreference = { id: string; category: string; sources: string[]; decision: PreferenceDecision; weight: number; updatedAt: string };
export type JepaEventKind = "run" | "checkpoint" | "preference" | "pause" | "reset" | "recommendation" | "error";
export type JepaTimelineEvent = { id: string; at: string; kind: JepaEventKind; title: string; detail: string; endedAt?: string; interrupted?: boolean };
type ReviewState = { version: 1; preferences: LearnedPreference[]; events: JepaTimelineEvent[] };
const empty = (): ReviewState => ({ version: 1, preferences: [], events: [] });
const kinds: JepaEventKind[] = ["run", "checkpoint", "preference", "pause", "reset", "recommendation", "error"];
const validDate = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));
function parseReview(raw: string | null): ReviewState {
    if (!raw) return empty();
    const value = JSON.parse(raw) as ReviewState;
    if (value?.version !== 1 || !Array.isArray(value.preferences) || !Array.isArray(value.events)
      || value.preferences.length > 80 || value.events.length > 120
      || value.preferences.some(p => !p || typeof p.id !== "string" || p.id.length > 400 || typeof p.category !== "string" || !p.category.trim() || p.category.length > 300 || !["pending", "approved", "rejected", "hidden"].includes(p.decision) || !Number.isInteger(p.weight) || p.weight < 1 || p.weight > 5 || !validDate(p.updatedAt) || !Array.isArray(p.sources) || p.sources.length > 80 || p.sources.some(id => typeof id !== "string" || id.length > 400))
      || new Set(value.preferences.map(p => p.id)).size !== value.preferences.length
      || value.events.some(e => !e || typeof e.id !== "string" || !validDate(e.at) || !kinds.includes(e.kind) || typeof e.title !== "string" || e.title.length > 500 || typeof e.detail !== "string" || e.detail.length > 3000 || (e.endedAt !== undefined && !validDate(e.endedAt)))) {
      throw new Error("Invalid saved review record");
    }
    return value;
}
// A worker cannot survive a reload. Do not invent a pause-end timestamp.
const prepareInitialReview = (value: ReviewState): ReviewState => ({ ...value, events: value.events.map(e => e.kind === "pause" && !e.endedAt ? { ...e, interrupted: true } : e) });
function newEvent(kind: JepaEventKind, title: string, detail: string): JepaTimelineEvent {
  return { id: crypto.randomUUID(), at: new Date().toISOString(), kind, title, detail };
}

export function useJepaReview() {
  const { state, getLatest, commit, warning: reviewWarning, needsRecovery: reviewNeedsRecovery, replaceUnreadable, conflicted: reviewConflict } = useJepaRecord(JEPA_REVIEW_KEY, parseReview, empty, "Preference history", prepareInitialReview);
  const [reviewNotice, setReviewNotice] = useState("");
  const replaceUnreadableReview = useCallback(() => {
    if (replaceUnreadable()) {
      setReviewNotice("The unreadable review record was replaced with this tab’s current review decisions and timeline. No model weights, gallery records, or quotes were changed.");
    }
  }, [replaceUnreadable]);
  const recordEvent = useCallback((kind: JepaEventKind, title: string, detail: string) => {
    const current = getLatest();
    if (!current) return;
    const at = new Date().toISOString();
    const events = current.events.map(e => e.kind === "pause" && !e.endedAt && !e.interrupted && kind !== "pause" && kind !== "preference" && kind !== "recommendation" ? { ...e, endedAt: at } : e);
    commit({ ...current, events: [...events, newEvent(kind, title, detail)].slice(-120) });
  }, [commit, getLatest]);
  const syncPreferenceSignals = useCallback((signals: { category: string; sources: string[] }[]) => {
    const current = getLatest();
    if (!current) return;
    const at = new Date().toISOString();
    const preferences = [...current.preferences];
    const events: JepaTimelineEvent[] = [];
    for (const signal of signals) {
      if (!signal.category.trim() || signal.category.length > 300) continue;
      const id = `category:${signal.category}`;
      const index = preferences.findIndex(p => p.id === id);
      const previous = preferences[index];
      const sources = [...new Set(signal.sources)].filter(id => id.length <= 400).slice(-80).sort();
      if (previous && previous.sources.join("|") === sources.join("|")) continue;
      if (!previous && (!sources.length || preferences.length >= 80)) continue;
      // Evidence updates never grant consent or silently change a reviewed weight.
      const next: LearnedPreference = previous ? { ...previous, sources, updatedAt: at } : { id, category: signal.category, sources, decision: "pending", weight: 3, updatedAt: at };
      if (index < 0) preferences.push(next); else preferences[index] = next;
      events.push(newEvent("preference", previous ? "Preference evidence updated" : "New preference awaiting review", `${signal.category} · ${sources.length} liked published photograph${sources.length === 1 ? "" : "s"}. ${previous ? "Your review decision is unchanged." : "Not used until you approve it."}`));
    }
    // Remove only the evidence, not the user's decisions, when likes disappear.
    for (let index = 0; index < preferences.length; index++) {
      const p = preferences[index];
      if (p.sources.length && !signals.some(s => `category:${s.category}` === p.id)) {
        preferences[index] = { ...p, sources: [], updatedAt: at };
        events.push(newEvent("preference", "Preference evidence removed", `${p.category} has no current liked photo sources. It is not used; your decision is retained.`));
      }
    }
    if (events.length) commit({ ...current, preferences, events: [...current.events, ...events].slice(-120) });
  }, [commit, getLatest]);
  const reviewPreference = useCallback((id: string, decision: PreferenceDecision, weight?: number) => {
    const current = getLatest();
    if (!current) return;
    const previous = current.preferences.find(p => p.id === id);
    if (!previous) return;
    if (!["pending", "approved", "rejected", "hidden"].includes(decision) || (weight !== undefined && !Number.isFinite(weight))) return;
    const nextWeight = Math.max(1, Math.min(5, Math.round(weight ?? previous.weight)));
    if (decision === previous.decision && nextWeight === previous.weight) return;
    const next = { ...previous, decision, weight: nextWeight, updatedAt: new Date().toISOString() };
    const message = `${previous.category}: ${decision === "approved" ? `approved at weight ${nextWeight} of 5` : decision === "pending" ? `awaiting approval at draft weight ${nextWeight} of 5` : decision}.`;
    const stored = commit({ ...current, preferences: current.preferences.map(p => p.id === id ? next : p), events: [...current.events, newEvent("preference", nextWeight !== previous.weight ? "Preference weight updated" : "Preference decision updated", `${message} Only approved preferences with current evidence can influence suggestions.`)].slice(-120) });
    setReviewNotice(`${message} ${stored ? "Saved in this browser." : "Applied in this tab only; check the storage notice."} ${decision === "approved" ? "It is eligible when learned ordering is active and current source evidence is available." : "It is excluded from learned preference weighting."}`);
  }, [commit, getLatest]);
  const lastRecommendations = useRef<string | null>(null);
  const recordRecommendations = useCallback((ids: string[], detail: string) => {
    const signature = ids.join("|");
    if (lastRecommendations.current === null) { lastRecommendations.current = signature; return; }
    if (lastRecommendations.current === signature) return;
    lastRecommendations.current = signature;
    recordEvent("recommendation", "Gallery recommendations changed", `${detail} ${ids.length} collection${ids.length === 1 ? "" : "s"} in the updated order. No rental was added or reserved.`);
  }, [recordEvent]);
  return { preferences: state.preferences, timeline: state.events, reviewWarning, reviewNotice, reviewNeedsRecovery, reviewConflict, replaceUnreadableReview, recordEvent, syncPreferenceSignals, reviewPreference, recordRecommendations };
}
