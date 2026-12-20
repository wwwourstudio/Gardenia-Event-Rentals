export function assetPath(path: string) { return `${import.meta.env.BASE_URL}${path}`; }
export const photos = {
  hero: assetPath("mercury-stock/adobe-stock-304132185-db8e9d28761a.jpg"),
  candles: assetPath("mercury-stock/adobe-stock-431954087-f05c8c3e7a87.jpg"),
  tables: assetPath("mercury-stock/adobe-stock-294881801-c8bff7b8a1ca.jpg"),
  story: assetPath("mercury-stock/adobe-stock-271978218-095599f2cc6f.jpg"),
  arches: assetPath("mercury-stock/adobe-stock-535897857-8119cc24ad84.jpg"),
  glassware: assetPath("mercury-stock/adobe-stock-160092021-dda7d0cc3f07.jpg"),
};
