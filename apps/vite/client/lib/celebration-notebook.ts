import { useState } from "react";

export type Keepsake = { id: string; kind: "product" | "gallery" | "story"; title: string; text: string };
export type VenueRules = { flame: "unknown" | "permitted" | "restricted"; access: "unknown" | "level" | "restricted"; weather: "unknown" | "covered" | "exposed" };
type Notebook = { ideas: Keepsake[]; rules: VenueRules };
const key = "gardenia-celebration-notebook-v1";
const empty = (): Notebook => ({ ideas: [], rules: { flame: "unknown", access: "unknown", weather: "unknown" } });
export function keepsakePath(idea: Keepsake) {
  return `${idea.kind === "product" ? "/rentals" : idea.kind === "gallery" ? "/gallery" : "/journal"}/${encodeURIComponent(idea.id)}`;
}
function readNotebook(): Notebook {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    if (!value || !Array.isArray(value.ideas) || !value.rules) return empty();
    const ideas = value.ideas.filter((idea: Keepsake) => idea && ["product", "gallery", "story"].includes(idea.kind) && typeof idea.id === "string" && idea.id.length <= 300 && typeof idea.title === "string" && idea.title.length <= 300 && typeof idea.text === "string" && idea.text.length <= 1600).slice(0, 12);
    const rules = value.rules;
    if (!["unknown", "permitted", "restricted"].includes(rules.flame) || !["unknown", "level", "restricted"].includes(rules.access) || !["unknown", "covered", "exposed"].includes(rules.weather)) return { ideas, rules: empty().rules };
    return { ideas, rules };
  } catch { return empty(); }
}
export function useCelebrationNotebook() {
  const [notebook, setNotebook] = useState<Notebook>(readNotebook);
  const [notebookNotice, setNotice] = useState("");
  const commit = (next: Notebook, message: string) => {
    setNotebook(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); setNotice(message); }
    catch { setNotice("Updated for this visit, but tab storage is unavailable. Download your brief before leaving."); }
  };
  const keep = (idea: Keepsake) => {
    if (notebook.ideas.some(item => item.kind === idea.kind && item.id === idea.id)) { setNotice("Already saved. Your rental selections are unchanged."); return true; }
    if (idea.kind === "product" && notebook.ideas.filter(item => item.kind === "product").length >= 3) { setNotice("You can save three rental ideas. Remove one to make room."); return false; }
    if (notebook.ideas.length >= 12) { setNotice("You can save 12 ideas. Remove one to make room."); return false; }
    commit({ ...notebook, ideas: [...notebook.ideas, { ...idea, title: idea.title.slice(0, 300), text: idea.text.slice(0, 1600) }] }, "Kept in your notebook for this tab. Nothing was added to your quote.");
    return true;
  };
  const keepMany = (candidates: Keepsake[]) => {
    const ideas = [...notebook.ideas];
    let added = 0;
    for (const idea of candidates) {
      if (ideas.some(item => item.kind === idea.kind && item.id === idea.id)) continue;
      if (ideas.length >= 12 || (idea.kind === "product" && ideas.filter(item => item.kind === "product").length >= 3)) continue;
      ideas.push({ ...idea, title: idea.title.slice(0, 300), text: idea.text.slice(0, 1600) });
      added++;
    }
    if (added) commit({ ...notebook, ideas }, `${added} ${added === 1 ? "reference" : "references"} added to this tab’s edit. No rental quantities or reservations were created.`);
    else setNotice("No new references added. Your edit holds up to 12 ideas, including 3 rental references; review saved ideas to make room.");
    return added;
  };
  return {
    ideas: notebook.ideas, venueRules: notebook.rules, notebookNotice, keep, keepMany,
    forget: (kind: Keepsake["kind"], id: string) => commit({ ...notebook, ideas: notebook.ideas.filter(idea => idea.kind !== kind || idea.id !== id) }, "Idea removed. Your quote is unchanged."),
    setVenueRules: (rules: VenueRules) => commit({ ...notebook, rules }, "Venue preferences updated. These are your notes, not verified venue approvals."),
    clearNotebook: () => commit(empty(), "Notebook and venue preferences cleared from this tab. Your quote is unchanged."),
  };
}
