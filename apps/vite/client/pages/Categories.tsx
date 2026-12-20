import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, FolderOpen, HardDrive, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { CategoryDialog, type CategoryAction } from "../components/products/CategoryDialog";
import { money, useRentals } from "../lib/rental-store";

export default function Categories() {
  const { products, categories, settings } = useRentals();
  const [query, setQuery] = useState("");
  const [action, setAction] = useState<CategoryAction | null>(null);
  const [feedback, setFeedback] = useState("");
  const visible = categories.filter(name => name.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => a.localeCompare(b));
  const used = categories.filter(name => products.some(product => product.category === name)).length;
  const open = (next: CategoryAction) => { setFeedback(""); setAction(next); };

  return <main className="owner-page min-h-screen bg-background px-ds-md py-ds-xl font-body text-foreground sm:px-ds-lg lg:p-ds-2xl">
    <div className="flex w-full min-w-0 flex-col gap-ds-xl">
      <header className="owner-page-header">
        <p className="type-caption mb-ds-lg flex items-center gap-ds-sm text-muted-foreground"><HardDrive size={14} strokeWidth={1.5} aria-hidden="true" />Device-local rental organization</p>
        <div className="flex flex-wrap items-end justify-between gap-ds-lg">
          <div>
            <h1 className="owner-page-title">Rental categories</h1>
            <p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Create, rename, and organize rental categories.</p>
          </div>
          <div className="owner-actions flex flex-wrap gap-ds-sm">
            <Link to="/dashboard/products" className="ds-button ds-button-secondary min-h-12 border-border bg-card">Manage products</Link>
            <button id="add-rental-category" type="button" onClick={() => open({ kind: "add" })} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Plus size={18} strokeWidth={1.5} aria-hidden="true" />Add category</button>
          </div>
        </div>
      </header>

      {feedback && <div className="flex items-center gap-ds-md border border-border bg-card px-ds-lg py-ds-sm">
        <CheckCircle2 size={18} className="shrink-0 text-success-foreground" aria-hidden="true" />
        <p role="status" className="type-caption min-w-0 flex-1">{feedback}</p>
        <button type="button" onClick={() => setFeedback("")} aria-label="Dismiss notification" className="flex size-11 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-ring"><X size={18} aria-hidden="true" /></button>
      </div>}

      <div className="owner-category-grid grid items-start gap-ds-xl xl:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-labelledby="category-library-title" className="min-w-0 border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-ds-lg border-b border-border p-ds-lg lg:p-ds-xl">
            <div>
              <h2 id="category-library-title" className="type-label text-xl">Category library</h2>
              <p className="type-caption mt-ds-xs text-muted-foreground">{`${categories.length} total · ${used} with assigned products · ${categories.length - used} empty`}</p>
            </div>
            <Link to="/rentals#rental-collection" className="type-caption inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">View rentals <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
          <div className="border-b border-border p-ds-lg lg:px-ds-xl">
            <label htmlFor="search-rental-categories" className="ds-field-label mb-ds-sm block">Find a category</label>
            <div className="relative max-w-xl">
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input id="search-rental-categories" type="search" value={query} onChange={event => setQuery(event.target.value)} className="ds-input min-h-12 w-full pl-ds-2xl" placeholder="Search category names…" />
            </div>
            <p role="status" className="type-caption mt-ds-sm text-muted-foreground">{`${visible.length} ${visible.length === 1 ? "category" : "categories"} shown`}</p>
          </div>

          {visible.length > 0 ? <ul className="divide-y divide-border">
            {visible.map((name, index) => {
              const assigned = products.filter(product => product.category === name);
              const active = assigned.filter(product => product.active).length;
              const rule = settings.categoryPayments?.[name];
              return <li key={name} data-category-name={name} data-category-order={index} className="grid items-center gap-ds-lg p-ds-lg lg:grid-cols-[minmax(0,1fr)_auto] lg:px-ds-xl">
                <div className="min-w-0">
                  <h3 className="type-label break-words">{name}</h3>
                  <p className="type-caption mt-ds-xs text-muted-foreground">{`${assigned.length} ${assigned.length === 1 ? "product" : "products"} · ${active} active · ${assigned.length - active} archived`}</p>
                  <p className="type-caption mt-ds-sm text-muted-foreground">{rule ? `Category payment minimum: ${rule.type === "percent" ? `${rule.value}%` : money(rule.value)}` : "Studio payment default · Product overrides still apply"}</p>
                </div>
                <div className="flex flex-wrap gap-ds-sm">
                  <button type="button" onClick={() => open({ kind: "edit", name })} aria-label={`Edit ${name}`} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-border"><Pencil size={15} strokeWidth={1.5} aria-hidden="true" />Edit</button>
                  <button type="button" onClick={() => open({ kind: "delete", name })} aria-label={`Delete ${name}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm px-ds-md text-destructive hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />Delete</button>
                </div>
              </li>;
            })}
          </ul> : <div className="flex min-h-64 flex-col items-center justify-center p-ds-xl text-center">
            <FolderOpen size={28} strokeWidth={1.3} className="mb-ds-lg text-muted-foreground" aria-hidden="true" />
            <h3 className="type-body font-bold">{categories.length ? "No matching categories" : "A place for every piece"}</h3>
            <p className="type-caption mt-ds-sm max-w-sm text-muted-foreground">{categories.length ? "Try another name or clear your search to see every category." : "Create your first rental category, then assign it when adding or editing a product."}</p>
            {categories.length ? <button type="button" onClick={() => setQuery("")} className="ds-button ds-button-secondary mt-ds-lg min-h-12">Clear search</button> : <button type="button" onClick={() => open({ kind: "add" })} className="ds-button ds-button-primary mt-ds-lg min-h-12">Add your first category</button>}
          </div>}
        </section>

        <aside className="space-y-ds-lg" aria-label="Category guidance">
          <section className="border border-border bg-card p-ds-lg lg:p-ds-xl">
            <p className="type-caption mb-ds-lg text-muted-foreground">FROM STUDIO TO STOREFRONT</p>
            <h2 className="type-body font-bold">One list, throughout Rentals.</h2>
            <p className="type-body mt-ds-md text-muted-foreground">Categories are used in product editing, dashboard filters, payment settings and the public Rentals filters in this browser.</p>
            <ol className="mt-ds-lg list-inside list-decimal space-y-ds-md">
              <li className="type-caption text-muted-foreground">Add a category with a clear, unique name.</li>
              <li className="type-caption text-muted-foreground">Assign rental products in the product editor.</li>
              <li className="type-caption text-muted-foreground">Rename anytime, or move products before deleting.</li>
            </ol>
            <Link to="/dashboard/products" className="type-label mt-ds-lg inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open product library <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </section>
          <section className="border border-border bg-secondary p-ds-lg lg:p-ds-xl">
            <h2 className="type-body font-bold text-secondary-foreground">Your inventory stays intact.</h2>
            <p className="type-body mt-ds-md text-secondary-foreground">Renaming keeps product assignments and category payment rules together. Deleting never deletes products and requires a destination for every assigned piece.</p>
            <Link to="/dashboard/settings?section=payments" className="type-caption mt-ds-md inline-flex min-h-11 items-center gap-ds-sm text-secondary-foreground underline underline-offset-4">Review payment settings <ArrowUpRight size={14} aria-hidden="true" /></Link>
          </section>
          <p className="type-caption text-muted-foreground">Saved on this device only. Changes do not sync to another browser or update a shared live catalog.</p>
        </aside>
      </div>
    </div>
    {action && <CategoryDialog key={`${action.kind}-${action.name ?? "new"}`} action={action} onClose={() => setAction(null)} onSaved={message => { setFeedback(message); setQuery(""); setAction(null); }} />}
  </main>;
}
