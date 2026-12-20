import { Link } from "react-router-dom";
import { Archive, CheckCircle2, FolderOpen, PackagePlus, Plus, SearchX } from "lucide-react";
import type { Product } from "../../lib/rental-store";
import type { ProductVisibility } from "../../lib/product-workflow";

type Props = {
  hasProducts: boolean; query: string; category: string; status: ProductVisibility; hasFilters: boolean; outsideMatches: number;
  onReset: () => void; onClearSearch: () => void; onShowMatches: () => void; onEdit: (product: Product | null) => void;
};

export function ProductEmptyState({ hasProducts, query, category, status, hasFilters, outsideMatches, onReset, onClearSearch, onShowMatches, onEdit }: Props) {
  if (!hasProducts) return <div className="grid gap-ds-xl p-ds-lg md:p-ds-2xl 2xl:grid-cols-2">
    <div className="self-center">
      <PackagePlus size={32} strokeWidth={1.25} className="text-muted-foreground" aria-hidden="true" />
      <h3 className="type-body mt-ds-lg font-bold">Add your first rental piece</h3>
      <p className="type-body mt-ds-sm max-w-md text-muted-foreground">Build your collection with your own photos, rental rates and quantities. Your saved pieces will appear here.</p>
      <button type="button" onClick={() => onEdit(null)} className="ds-button ds-button-primary mt-ds-xl min-h-12 gap-ds-sm"><Plus size={17} aria-hidden="true" /> Add first product</button>
      <p className="type-caption mt-ds-md text-muted-foreground">No sample products or prices are added.</p>
    </div>
    <div className="border-l border-border pl-ds-lg">
      <h4 className="type-label">Have these details ready</h4>
      <ol className="mt-ds-md space-y-ds-lg">
        <li><h5 className="type-label">1. Name &amp; category</h5><p className="type-caption mt-ds-xs text-muted-foreground">Make the piece easy to find in your collection.</p></li>
        <li><h5 className="type-label">2. Photos &amp; description</h5><p className="type-caption mt-ds-xs text-muted-foreground">Show what is included, with dimensions if relevant.</p></li>
        <li><h5 className="type-label">3. Daily rate &amp; total quantity</h5><p className="type-caption mt-ds-xs text-muted-foreground">Set what you charge and how many pieces you own.</p></li>
      </ol>
      <Link to="/dashboard/categories" className="type-label mt-ds-lg inline-flex min-h-11 items-center underline underline-offset-4">Manage categories first</Link>
    </div>
  </div>;

  const cleanAttention = status === "attention" && !query.trim() && category === "all" && !hasFilters;
  const archived = status === "archived" && !query.trim() && category === "all" && !hasFilters;
  return <div className="mx-auto max-w-xl px-ds-lg py-ds-2xl text-center">
    {query.trim() ? <SearchX size={32} strokeWidth={1.25} className="mx-auto text-muted-foreground" aria-hidden="true" /> : cleanAttention ? <CheckCircle2 size={32} strokeWidth={1.25} className="mx-auto text-success-foreground" aria-hidden="true" /> : archived ? <Archive size={32} strokeWidth={1.25} className="mx-auto text-muted-foreground" aria-hidden="true" /> : <FolderOpen size={32} strokeWidth={1.25} className="mx-auto text-muted-foreground" aria-hidden="true" />}
    <h3 className="type-body mt-ds-lg break-words font-bold">{query.trim() ? `No results for “${query.trim()}” in this view` : cleanAttention ? "Your active listings are ready" : archived ? "No archived products" : category !== "all" ? `No matching pieces in ${category}` : "No products match these filters"}</h3>
    <p className="type-body mt-ds-sm text-muted-foreground">{query.trim() ? "Try fewer words, a SKU, material or dimension. Search checks names, categories and product details." : cleanAttention ? "Every active product has a lead photo and stock, with no inventory conflict on the selected date." : archived ? "Products you archive will appear here. Archiving hides a listing without deleting its booking history." : "Change the stock filter or category to widen your view. Checking another date may reveal more available pieces."}</p>
    {outsideMatches > 0 && <p className="type-label mt-ds-lg text-accent-foreground">{`${outsideMatches} ${outsideMatches === 1 ? "matching product is" : "matching products are"} hidden by other filters.`}</p>}
    <div className="mt-ds-lg flex flex-wrap justify-center gap-ds-sm">
      {outsideMatches > 0 ? <button type="button" onClick={onShowMatches} className="ds-button ds-button-primary min-h-12">Search all products</button> : query.trim() ? <button type="button" onClick={onClearSearch} className="ds-button ds-button-primary min-h-12">Clear search</button> : <button type="button" onClick={onReset} className="ds-button ds-button-secondary min-h-12">View all products</button>}
      {query.trim() && <button type="button" onClick={onReset} className="ds-button ds-button-secondary min-h-12">Reset all filters</button>}
      {category !== "all" && !query.trim() && <button type="button" onClick={() => onEdit(null)} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Plus size={16} aria-hidden="true" /> Add product</button>}
    </div>
    <p className="type-caption mt-ds-lg text-muted-foreground">Your products are unchanged. Only this view is filtered.</p>
  </div>;
}
