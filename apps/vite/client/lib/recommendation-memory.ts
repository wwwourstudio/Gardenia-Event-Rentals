import { useState } from "react";
import { emptyRecommendationPreferences, guidancePage, validRecommendationPreferences, type RecommendationPreferences } from "./recommendation-policy";

export type GuidanceSignal = { id: string; at: string; page: string; action: "more-like-this" | "not-for-me" | "preferences-updated"; productId: string; category: string };
type Memory = { preferences: RecommendationPreferences; signals: GuidanceSignal[] };
const key = "gardenia-explicit-guidance-v1";
const empty = (): Memory => ({ preferences: emptyRecommendationPreferences(), signals: [] });
function load(): Memory {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || "null");
    if (!data || !validRecommendationPreferences(data.preferences) || !Array.isArray(data.signals)) return empty();
    const signals = data.signals.filter((signal: GuidanceSignal) => signal && typeof signal.id === "string" && typeof signal.at === "string" && typeof signal.page === "string" && signal.page.length <= 100 && typeof signal.productId === "string" && signal.productId.length <= 300 && typeof signal.category === "string" && signal.category.length <= 300 && ["more-like-this", "not-for-me", "preferences-updated"].includes(signal.action)).slice(-80);
    return { preferences: data.preferences, signals };
  } catch { return empty(); }
}

export function useRecommendationMemory() {
  const [memory, setMemory] = useState<Memory>(load);
  const [guidanceNotice, setNotice] = useState("");
  const persist = (next: Memory, message: string) => {
    setMemory(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); setNotice(message); }
    catch { setNotice("Updated in memory only. Tab storage is unavailable; preferences will be lost on refresh."); }
  };
  const signal = (page: string, action: GuidanceSignal["action"], productId = "", category = ""): GuidanceSignal => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, at: new Date().toISOString(), page: guidancePage(page), action, productId, category });
  const updateRecommendationPreferences = (preferences: RecommendationPreferences, page: string) => {
    if (!validRecommendationPreferences(preferences)) return;
    persist({ preferences, signals: [...memory.signals, signal(page, "preferences-updated")].slice(-80) }, "Suggestion preferences updated for this tab. Your selected rentals are unchanged.");
  };
  const reactToRecommendation = (productId: string, category: string, reaction: "more-like-this" | "not-for-me", page: string) => {
    const previous = memory.preferences;
    const preferences: RecommendationPreferences = reaction === "more-like-this" ? { ...previous, preferredCategories: [...new Set([...previous.preferredCategories, category])].slice(-80), excludedCategories: previous.excludedCategories.filter(item => item !== category), hiddenProducts: previous.hiddenProducts.filter(id => id !== productId) } : { ...previous, hiddenProducts: [...new Set([...previous.hiddenProducts, productId])].slice(-100) };
    persist({ preferences, signals: [...memory.signals, signal(page, reaction, productId, category)].slice(-80) }, reaction === "more-like-this" ? "This category now has more weight in suggestions. No rental was added." : "This piece is hidden from suggestions in this tab. It remains in the full catalog.");
  };
  return {
    recommendationPreferences: memory.preferences, guidanceSignals: memory.signals, guidanceNotice,
    updateRecommendationPreferences, reactToRecommendation,
    clearGuidanceSignals: () => persist({ ...memory, signals: [] }, "Local feedback history cleared. Your preferences and quote are unchanged."),
    resetRecommendationMemory: () => persist(empty(), "Suggestion preferences and feedback cleared. Your event plan, notebook, and quote are unchanged."),
  };
}
