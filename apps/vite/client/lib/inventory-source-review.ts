/** Non-persisting source review. Stable source IDs locate actual editable records;
 * missing or duplicate IDs remain review-only. Never manufacture a new record. */
export function matchSourceProducts<T extends { id: string }, U extends { id: string }>(
  templates: readonly T[],
  existing: readonly U[],
) {
  const byId = new Map<string, U[]>();
  for (const item of existing) {
    const key = item.id.toLowerCase();
    byId.set(key, [...(byId.get(key) ?? []), item]);
  }
  return templates.map(template => {
    const matches = byId.get(template.id.toLowerCase()) ?? [];
    return { template, installed: matches.length === 1 ? matches[0] : null, status: matches.length === 1 ? "installed" as const : matches.length ? "ambiguous" as const : "not-installed" as const };
  });
}

export function isCatalogDemo(manifest: { firebase?: unknown }, search: string, localPreview: boolean): boolean {
  const params = new URLSearchParams(search);
  return manifest.firebase === null && localPreview
    && params.get("studioPreview") === "1" && params.get("catalogDemo") === "1"
    && params.get("published") !== "1";
}

type DisplaySource = { price: number; stock: number; priceOnRequest?: boolean; stockUnconfirmed?: boolean };
// Example values are intentionally plain display strings, not product data.
// These labels must never be consumed by quote, inventory or release logic.
export function catalogDemoLabels(product: DisplaySource): { exampleRate: string | null; exampleQuantity: string | null } {
  return {
    exampleRate: product.priceOnRequest || !Number.isFinite(product.price) || product.price <= 0 ? "DEMO $100 / day" : null,
    exampleQuantity: product.stockUnconfirmed || !Number.isSafeInteger(product.stock) || product.stock < 0 ? "DEMO quantity 1 · unconfirmed" : null,
  };
}
