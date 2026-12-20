/** Predictable local search; no inference or availability claims. */
export function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function matchesSearch(query: string, ...values: string[]) {
  const terms = normalizeSearch(query).split(" ").filter(Boolean);
  const text = normalizeSearch(values.join(" "));
  return terms.every(term => text.includes(term));
}
