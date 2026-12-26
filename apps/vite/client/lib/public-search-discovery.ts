import { matchesSearch, normalizeSearch } from "./search";

export type SearchSection = "Rental pieces" | "Galleries" | "Journal stories" | "Explore Gardenia";
export type PublicSearchResult = {
  id: string;
  title: string;
  detail: string;
  keywords: string;
  to: string;
  section: SearchSection;
  className: string;
};
export type SearchIdea = { label: string; query: string; className: string };
export type MetadataScorer = (query: string, document: string) => number | null;

// These are search aliases, not model-generated claims about inventory.
const aliases: Record<string, string> = {
  candlelight: "candle", candlelit: "candle", candles: "candle", arches: "arch",
  flowers: "flower", florals: "floral", tablescapes: "table", tablecloths: "tablecloth",
};
function searchTerms(query: string) {
  return normalizeSearch(query).split(" ").map(term => aliases[term] || term).join(" ");
}
function metadata(item: PublicSearchResult) {
  return `${item.title} ${item.detail} ${item.keywords}`;
}
function overlap(context: string, text: string) {
  const tokens = [...new Set(normalizeSearch(context).split(" ").filter(token => token.length > 3))];
  const target = normalizeSearch(text);
  return Math.min(4, tokens.filter(token => target.includes(token)).length);
}
function learnedScore(scorer: MetadataScorer | undefined, query: string, text: string) {
  if (!scorer || !query.trim()) return 0;
  try {
    const score = scorer(query, text);
    return typeof score === "number" && Number.isFinite(score) ? Math.max(-1, Math.min(1, score)) * 1.5 : 0;
  } catch { return 0; } // Search remains usable if local inference fails.
}
export function searchPublicCatalog(catalog: PublicSearchResult[], query: string, context: string, scorer?: MetadataScorer) {
  const expanded = searchTerms(query);
  return catalog.filter(item => matchesSearch(query, metadata(item)) || matchesSearch(expanded, metadata(item)))
    .map((item, index) => ({ item, index, score:
      (normalizeSearch(item.title) === normalizeSearch(query) ? 30 : 0)
      + (matchesSearch(expanded, item.title) ? 12 : 0)
      + (matchesSearch(expanded, item.detail) ? 5 : 0)
      + overlap(context, metadata(item)) * 0.5
      + learnedScore(scorer, `${query} ${context}`, metadata(item)),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(result => result.item);
}

/** Query completions always come from published content, never invented stock.
 * Only an already-active, runtime-checked JEPA checkpoint may refine ranking. */
export function suggestPublicSearches(catalog: PublicSearchResult[], query: string, context: string, scorer?: MetadataScorer): SearchIdea[] {
  const candidates = new Map<string, SearchIdea>();
  const labels = new Set<string>();
  const add = (label: string, value = label, className = "search-idea-content") => {
    const labelKey = normalizeSearch(label);
    const key = searchTerms(value);
    // Alias and catalog metadata can otherwise produce two visually identical
    // chips (e.g. Candlelight -> candle and Candlelight -> candlelight).
    if (!labelKey || label.length > 42 || !key || key === searchTerms(query) || labels.has(labelKey) || candidates.has(key)) return;
    labels.add(labelKey);
    candidates.set(key, { label, query: value, className });
  };
  if (catalog.some(item => matchesSearch("candle", metadata(item)))) add("Candlelight", "candle", "search-idea-candlelight");
  if (catalog.some(item => matchesSearch("arch", metadata(item)))) add("Arches", "arch", "search-idea-arches");
  if (catalog.some(item => matchesSearch("flower", metadata(item)))) add("Flowers", "flower", "search-idea-flowers");
  for (const item of catalog) {
    if (item.section !== "Explore Gardenia") add(item.detail);
    add(item.title);
  }
  const expanded = searchTerms(query);
  return [...candidates.values()].flatMap((candidate, index) => {
    if (query && !matchesSearch(expanded, candidate.label, candidate.query)) return [];
    const supporting = catalog.filter(item => matchesSearch(candidate.query, metadata(item)));
    if (!supporting.length) return [];
    const text = supporting.slice(0, 4).map(metadata).join(" ");
    const score = overlap(context, `${candidate.label} ${text}`) * 2
      + learnedScore(scorer, query ? `${query} ${context}` : context, `${candidate.label} ${text}`)
      + (query && normalizeSearch(candidate.label).startsWith(normalizeSearch(query)) ? 8 : 0);
    return [{ ...candidate, score, index }];
  }).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 3);
}

export function suggestedSearchPlaces(catalog: PublicSearchResult[], context: string, scorer?: MetadataScorer) {
  if (!context.trim()) return ["rentals", "gallery", "atelier"].flatMap(id => {
    const result = catalog.find(item => item.id === id);
    return result ? [result] : [];
  });
  const ranked = catalog.map((item, index) => ({ item, index, score: overlap(context, metadata(item)) * 2 + learnedScore(scorer, context, metadata(item)) }))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  // A varied shortlist rather than three near-identical pieces.
  const chosen: PublicSearchResult[] = [];
  for (const result of ranked) {
    if (chosen.some(item => item.section === result.item.section)) continue;
    chosen.push(result.item);
    if (chosen.length === 3) break;
  }
  return chosen;
}
