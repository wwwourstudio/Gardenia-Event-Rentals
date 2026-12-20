import { useEffect, useRef, useState, type FormEvent } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { CircleAlert, X } from "lucide-react";
import { money, useRentals } from "../../lib/rental-store";

export type CategoryAction = { kind: "add"; name?: never } | { kind: "edit" | "delete"; name: string };

export function CategoryDialog({ action, onClose, onSaved }: { action: CategoryAction; onClose: () => void; onSaved: (message: string) => void }) {
  const { products, categories, settings, addCategory, renameCategory, deleteCategory } = useRentals();
  const [name, setName] = useState(action.name ?? "");
  const [replacement, setReplacement] = useState("");
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const deleting = action.kind === "delete";
  const assigned = products.filter(product => product.category === action.name);
  const alternatives = categories.filter(category => category !== action.name);
  const rule = action.name ? settings.categoryPayments?.[action.name] : undefined;
  const destinationRule = replacement ? settings.categoryPayments?.[replacement] : undefined;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.current?.open) dialog.current?.showModal();
    const releaseScroll = lockPageScroll();
    return () => {
      releaseScroll();
      requestAnimationFrame(() => {
        if (opener?.isConnected) opener.focus({ preventScroll: true });
        else document.getElementById("add-rental-category")?.focus({ preventScroll: true });
      });
    };
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      if (action.kind === "add") {
        const saved = addCategory(name);
        onSaved(`“${saved}” added. It is ready to assign to rental products.`);
      } else if (action.kind === "edit") {
        const saved = renameCategory(action.name, name);
        onSaved(`Category saved as “${saved}”. Assigned products and any category payment rule have been updated.`);
      } else {
        deleteCategory(action.name, replacement);
        onSaved(assigned.length ? `“${action.name}” deleted. ${assigned.length} ${assigned.length === 1 ? "product moved" : "products moved"} to “${replacement}”. No products were deleted.` : `“${action.name}” deleted. No products were deleted.`);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The category could not be saved. Please try again.");
      requestAnimationFrame(() => errorRef.current?.focus());
    }
  };

  return <dialog ref={dialog} aria-labelledby="category-dialog-title" aria-describedby="category-dialog-description" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) onClose();
  }} className="fixed inset-0 m-auto max-h-[90dvh] w-full max-w-xl overflow-y-auto border border-border bg-card p-0 font-body text-foreground backdrop:bg-primary/50">
    <header className="flex items-start justify-between gap-ds-md border-b border-border p-ds-lg sm:p-ds-xl">
      <div className="min-w-0">
        <p className="type-caption mb-ds-sm text-muted-foreground">Rental organization</p>
        <h2 id="category-dialog-title" className="type-body font-bold">{deleting ? "Delete category" : action.kind === "edit" ? "Edit category" : "Add category"}</h2>
        <p id="category-dialog-description" className="type-caption mt-ds-sm text-muted-foreground">{deleting ? "Remove a category without deleting any rental products." : action.kind === "edit" ? "Renaming updates every assigned product, including archived pieces, and preserves its category payment rule." : "Create a category for organizing and filtering your rental collection."}</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Close category dialog" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><X size={18} aria-hidden="true" /></button>
    </header>
    <form onSubmit={submit} noValidate>
      <div className="space-y-ds-lg p-ds-lg sm:p-ds-xl">
        {deleting ? <>
          <p className="type-body break-words font-bold">{action.name}</p>
          <p className="type-caption text-muted-foreground">{`${assigned.length} ${assigned.length === 1 ? "product is" : "products are"} assigned to this category, including archived products. Existing bookings and product-specific payment rules stay unchanged.`}</p>
          {assigned.length > 0 && <div className="ds-field">
            <label htmlFor="category-replacement" className="ds-field-label">Move all assigned products to</label>
            <select id="category-replacement" required value={replacement} onChange={event => { setReplacement(event.target.value); setError(""); }} aria-describedby="category-replacement-help" className="ds-input min-h-12 w-full">
              <option value="" disabled>Select another category</option>
              {alternatives.map((category, index) => <option key={category} data-category-order={index} value={category}>{category}</option>)}
            </select>
            <p id="category-replacement-help" className="type-caption text-muted-foreground">{alternatives.length ? "A destination is required before this category can be deleted." : "Add another category first, or reassign or delete these products before removing their last category."}</p>
          </div>}
          {(rule || assigned.length > 0) && <div className="border border-border bg-warning p-ds-md">
            <p className="type-label text-warning-foreground">Review payment rules</p>
            <p className="type-caption mt-ds-sm text-warning-foreground">{rule ? `This category’s ${rule.type === "percent" ? `${rule.value}%` : money(rule.value)} payment rule will be removed. It will not be copied to the destination.` : "Moved products will follow their destination category’s payment rule, unless they have a product-specific override."}</p>
            {replacement && assigned.length > 0 && <p className="type-caption mt-ds-sm text-warning-foreground">{destinationRule ? `Destination rule: ${destinationRule.type === "percent" ? `${destinationRule.value}%` : money(destinationRule.value)}. Unsaved estimates may change; saved booking totals do not.` : "The destination uses the studio default when a product has no override. Unsaved estimates may change; saved booking totals do not."}</p>}
          </div>}
          <p className="type-caption text-muted-foreground">Deletion cannot be undone. You can create the category again later.</p>
        </> : <>
          <div className="ds-field">
            <label htmlFor="rental-category-name" className="ds-field-label">Category name</label>
            <input id="rental-category-name" autoFocus required maxLength={80} value={name} onChange={event => { setName(event.target.value); setError(""); }} aria-invalid={!!error} aria-describedby="rental-category-help" className="ds-input min-h-12 w-full aria-invalid:border-destructive" autoComplete="off" placeholder="Enter a category name" />
            <p id="rental-category-help" className="type-caption text-muted-foreground">Use a unique, descriptive name. Maximum 80 characters.</p>
          </div>
          {action.kind === "edit" && <p className="type-caption border border-border bg-secondary p-ds-md text-secondary-foreground">{`${assigned.length} assigned ${assigned.length === 1 ? "product will" : "products will"} use the updated name. Products, stock quantities and saved bookings will not be deleted or reset.`}</p>}
        </>}
        {error && <div className="flex items-start gap-ds-sm border border-destructive p-ds-md"><CircleAlert size={18} className="shrink-0 text-destructive" aria-hidden="true" /><p ref={errorRef} tabIndex={-1} role="alert" className="type-caption text-destructive focus:outline-none">{error}</p></div>}
        <p className="type-caption text-muted-foreground">Changes are saved in this browser, not shared across devices.</p>
      </div>
      <footer className="flex flex-wrap justify-end gap-ds-sm border-t border-border p-ds-lg sm:px-ds-xl">
        <button type="button" autoFocus={deleting} onClick={onClose} className="ds-button ds-button-secondary min-h-12">Cancel</button>
        <button type="submit" disabled={deleting && assigned.length > 0 && !replacement} className="ds-button ds-button-primary min-h-12 disabled:cursor-not-allowed disabled:opacity-50">{deleting ? "Delete category" : action.kind === "edit" ? "Save changes" : "Add category"}</button>
      </footer>
    </form>
  </dialog>;
}
