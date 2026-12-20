import { useCallback, useState } from "react";
import { useJepaRecord } from "./use-jepa-record";

export const JEPA_MODERATION_KEY = "gardenia-jepa-staff-review-v1";
export type RecommendationSnapshot = { id: string; kind: "photo" | "gallery" | "rental"; title: string; reasons: string[] };
export type RecommendationFlag = { id: string; at: string; target: RecommendationSnapshot; reason: string; note: string };
export type StaffDecision = { key: string; decision: "approved" | "rejected"; note: string; at: string };
type ModerationState = { version: 1; flags: RecommendationFlag[]; decisions: StaffDecision[] };
const empty = (): ModerationState => ({ version: 1, flags: [], decisions: [] });
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max;
const date = (value: unknown) => text(value, 50) && Number.isFinite(Date.parse(value));
function parseModeration(raw: string | null): ModerationState {
    if (!raw) return empty();
    const value = JSON.parse(raw) as ModerationState;
    if (value?.version !== 1 || !Array.isArray(value.flags) || !Array.isArray(value.decisions) || value.flags.length > 100 || value.decisions.length > 600
      || value.flags.some(f => !f || !text(f.id, 100) || !date(f.at) || !text(f.reason, 100) || !text(f.note, 1000) || !f.target || !text(f.target.id, 400) || !text(f.target.title, 500) || !["photo", "gallery", "rental"].includes(f.target.kind) || !Array.isArray(f.target.reasons) || f.target.reasons.length > 100 || f.target.reasons.some(r => !text(r, 1000)))
      || value.decisions.some(d => !d || !text(d.key, 10000) || !["approved", "rejected"].includes(d.decision) || !text(d.note, 1000) || !date(d.at))) throw new Error("Invalid review data");
    if (new Set(value.flags.map(f => f.id)).size !== value.flags.length || new Set(value.decisions.map(d => d.key)).size !== value.decisions.length) throw new Error("Duplicate review records");
    return value;
}

// Separate from preference consent and model weights. No queue decision is read
// by recommendation scoring, training, curation, or any publishing adapter.
export function useJepaModeration() {
  const { state, getLatest, commit, warning: moderationWarning, setWarning, needsRecovery: moderationNeedsRecovery, replaceUnreadable: replaceUnreadableModeration } = useJepaRecord(JEPA_MODERATION_KEY, parseModeration, empty, "Staff review");
  const [moderationNotice, setNotice] = useState("");
  const [reportTarget, setReportTarget] = useState<RecommendationSnapshot | null>(null);
  const flagRecommendation = useCallback((target: RecommendationSnapshot, reason: string, note: string) => {
    if (!reason.trim() || !target.id || !target.title || note.length > 1000) return "Choose a reason and keep your note under 1,000 characters.";
    const current = getLatest();
    if (!current) return "The review queue changed in another tab. Keep your note and reload after preserving this tab’s work; nothing was overwritten.";
    if (current.flags.length >= 100) return "This browser has reached its 100-report limit. Ask staff to review the existing device-local queue; your recommendation and quote are unchanged.";
    const next: RecommendationFlag = { id: crypto.randomUUID(), at: new Date().toISOString(), target: { ...target, id: target.id.slice(0, 400), title: target.title.slice(0, 500), reasons: target.reasons.slice(0, 100).map(r => r.slice(0, 1000)) }, reason: reason.slice(0, 100), note: note.trim() };
    const stored = commit({ ...current, flags: [...current.flags, next] });
    setNotice(stored ? "Report saved to this browser’s staff review queue. It was not sent to a shared service; suggestions and quotes are unchanged." : "Report added in this tab only. Staff can review it on this device, but it was not saved or sent. Keep this tab open.");
    return "";
  }, [commit, getLatest]);
  const saveStaffDecision = useCallback((key: string, decision: StaffDecision["decision"] | "pending", note: string, expected?: string) => {
    if (!key || key.length > 10000 || !["pending", "approved", "rejected"].includes(decision) || (decision !== "pending" && !note.trim()) || note.length > 1000) return false;
    const current = getLatest();
    if (!current) return false;
    if (expected !== undefined && JSON.stringify(current.decisions.find(d => d.key === key) || null) !== expected) {
      setWarning("This item was reviewed in another tab after you opened the note. Your note is retained; compare the latest decision before recording a new review."); return false;
    }
    const remaining = current.decisions.filter(d => d.key !== key);
    if (decision !== "pending" && remaining.length >= 600) { setWarning("This browser’s review-decision limit has been reached. Export reviewed items before creating further decisions; nothing was published."); return false; }
    const next = decision === "pending" ? remaining : [...remaining, { key, decision, note: note.trim(), at: new Date().toISOString() }];
    const stored = commit({ ...current, decisions: next });
    setNotice(`${decision === "pending" ? "Item reopened" : decision === "approved" ? "Marked reviewed for handoff" : "Held from handoff"}${stored ? " in browser storage" : " in this tab only"}. No sitewide personalization or user preference was changed.`);
    return true;
  }, [commit, getLatest, setWarning]);
  return { recommendationFlags: state.flags, staffDecisions: state.decisions, moderationWarning, moderationNotice, moderationNeedsRecovery, replaceUnreadableModeration, reportTarget, setReportTarget, flagRecommendation, saveStaffDecision };
}
