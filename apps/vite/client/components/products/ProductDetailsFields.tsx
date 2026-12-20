import { useState } from "react";
import { useRentals, type Product } from "../../lib/rental-store";

export function ProductDetailsFields({ draft, onChange, invalid }: { draft: Product; onChange: (product: Product) => void; invalid: string }) {
  const { categories, addCategory } = useRentals();
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const createCategory = () => {
    try {
      const saved = addCategory(newCategory);
      onChange({ ...draft, category: saved });
      setAddingCategory(false); setNewCategory(""); setCategoryError("");
      requestAnimationFrame(() => document.getElementById("edit-category")?.focus());
    } catch (error) { setCategoryError(error instanceof Error ? error.message : "The category could not be saved. Please try again."); }
  };
  const categoryOptions = Array.from(new Set([...categories, draft.category])).filter(Boolean);
  return <div className="space-y-ds-lg">
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="product-information-title">
      <h3 id="product-information-title" className="type-label text-xl">Product information</h3>
      <p className="type-body mt-ds-sm text-muted-foreground">The essentials clients need to choose the right piece.</p>
      <div className="ds-field mt-ds-lg">
        <label htmlFor="edit-product-name" className="ds-field-label">Product name · Required</label>
        <input id="edit-product-name" autoFocus required maxLength={180} value={draft.name} onChange={event => onChange({ ...draft, name: event.target.value })} aria-invalid={invalid === "edit-product-name"} className="ds-input min-h-12 w-full aria-invalid:border-destructive" placeholder="Name this rental piece" />
      </div>
      <div className="mt-ds-lg grid items-start gap-ds-lg sm:grid-cols-2">
        <div className="ds-field min-w-0">
          <label htmlFor="edit-category" className="ds-field-label">Category · Required</label>
          <select id="edit-category" required value={draft.category} onChange={event => onChange({ ...draft, category: event.target.value })} aria-invalid={invalid === "edit-category"} className="ds-input min-h-12 w-full aria-invalid:border-destructive"><option value="" disabled>Select a category</option>{categoryOptions.map((category, index) => <option key={category} value={category}>{category}</option>)}</select>
          <button id="add-inline-category" type="button" aria-expanded={addingCategory} aria-controls="inline-rental-category" onClick={() => { setAddingCategory(value => !value); setCategoryError(""); }} className="type-caption inline-flex min-h-11 items-center self-start underline underline-offset-4">Add category</button>
        </div>
        <div className="ds-field min-w-0"><label htmlFor="edit-rental-unit" className="ds-field-label">Rental unit</label><input id="edit-rental-unit" value={draft.unitLabel ?? "piece"} onChange={event => onChange({ ...draft, unitLabel: event.target.value })} maxLength={50} className="ds-input min-h-12 w-full" /><p className="type-caption text-muted-foreground">For example, piece or set of 3.</p></div>
      </div>
      {addingCategory && <div id="inline-rental-category" className="space-y-ds-sm border border-border bg-secondary p-ds-md">
        <label htmlFor="inline-rental-category-name" className="ds-field-label">New category name</label>
        <input id="inline-rental-category-name" autoFocus maxLength={80} value={newCategory} onChange={event => { setNewCategory(event.target.value); setCategoryError(""); }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); createCategory(); } }} aria-invalid={!!categoryError} aria-describedby="inline-rental-category-help" className="ds-input min-h-12 w-full aria-invalid:border-destructive" />
        <p id="inline-rental-category-help" className="type-caption text-muted-foreground">The category saves immediately on this device, even if you discard the product draft.</p>
        {categoryError && <p role="alert" className="type-caption text-destructive">{categoryError}</p>}
        <div className="flex flex-wrap gap-ds-sm"><button type="button" onClick={createCategory} className="ds-button ds-button-primary">Create & select</button><button type="button" onClick={() => { setAddingCategory(false); setCategoryError(""); requestAnimationFrame(() => document.getElementById("add-inline-category")?.focus()); }} className="ds-button ds-button-secondary">Cancel</button></div>
      </div>}
      <div className="ds-field mt-ds-lg"><label htmlFor="edit-description" className="ds-field-label">Description & inclusions · Required</label><textarea id="edit-description" required rows={5} value={draft.description} onChange={event => onChange({ ...draft, description: event.target.value })} aria-invalid={invalid === "edit-description"} aria-describedby="product-description-help" className="ds-input w-full resize-y aria-invalid:border-destructive" placeholder="Describe the item, finish and what is included…" /><p id="product-description-help" className="type-caption text-muted-foreground">Use confirmed facts. Include exclusions and care restrictions where relevant.</p></div>
      <div className="ds-field mt-ds-lg"><label htmlFor="edit-dimensions" className="ds-field-label">Dimensions & rental details</label><input id="edit-dimensions" value={draft.dimensions} onChange={event => onChange({ ...draft, dimensions: event.target.value })} className="ds-input min-h-12 w-full" placeholder="Height × width · material · rental duration" /></div>
    </section>
    {draft.source && <details className="border border-border bg-card p-ds-lg">
      <summary className="type-label min-h-11 cursor-pointer py-ds-sm">Original inventory record & review notes</summary>
      <p className="type-caption mt-ds-sm break-words text-muted-foreground">{`${draft.source.file} · Record ${draft.source.record} · CSV line ${draft.source.line}`}</p>
      <dl className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2"><div><dt className="type-label">Original name</dt><dd className="type-body mt-ds-xs">{draft.source.originalName}</dd></div><div><dt className="type-label">Source rate / availability</dt><dd className="type-body mt-ds-xs">{`${draft.source.originalPrice || "Not supplied"} / ${draft.source.originalAvailability || "Not supplied"}`}</dd></div></dl>
      <p className="type-body mt-ds-md whitespace-pre-line text-muted-foreground">{draft.source.originalDescription || "No source description supplied."}</p>
      {draft.source.reviewNotes.length > 0 && <ul className="mt-ds-md list-disc space-y-ds-sm pl-ds-lg">{draft.source.reviewNotes.map((note, index) => <li key={index} className="type-body text-warning-foreground">{note}</li>)}</ul>}
    </details>}
  </div>;
}
