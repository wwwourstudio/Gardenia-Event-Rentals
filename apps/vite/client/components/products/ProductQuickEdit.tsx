import { useEffect, useRef, useState, type FormEvent } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { ArrowUpRight, CircleAlert, Save, X } from "lucide-react";
import { dateAfter, displayDate, useRentals, type Product } from "../../lib/rental-store";
import { inventoryUsage } from "../../lib/inventory-calendar";
import { peakCommitment } from "../../lib/product-workflow";
import { ProductStockStatus } from "./ProductStockStatus";

export type QuickEditField = "price" | "stock";
type Props = { product: Product; field: QuickEditField; date: string; onClose: () => void; onSaved: (product: Product) => void; onFullEdit: (product: Product) => void };

export function ProductQuickEdit({ product, field, date, onClose, onSaved, onFullEdit }: Props) {
  const { products, setProducts, orders, blocks } = useRentals();
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stock));
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState<QuickEditField | "">("");
  const [discarding, setDiscarding] = useState(false);
  const initial = useRef({ price: product.price, stock: product.stock });
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const live = products.find(item => item.id === product.id);
  const peak = peakCommitment({ ...(live ?? product), stockUnconfirmed: false }, orders, blocks, dateAfter(0));
  const dirty = Number(price) !== initial.current.price || Number(stock) !== initial.current.stock || !price.trim() || !stock.trim();
  const validStock = stock.trim() && Number.isInteger(Number(stock)) && Number(stock) >= 0;
  const preview = { ...(live ?? product), stock: validStock ? Number(stock) : (live ?? product).stock };

  useEffect(() => {
    opener.current = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLInputElement>(`#quick-${field}`)?.focus();
    const releaseScroll = lockPageScroll();
    return () => {
      releaseScroll();
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
      else document.getElementById("products-search")?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const close = () => { if (dirty) setDiscarding(true); else onClose(); };
  const fail = (message: string, name: QuickEditField | "" = "") => {
    setError(message); setInvalid(name);
    requestAnimationFrame(() => document.getElementById(name ? `quick-${name}` : "quick-edit-error")?.focus());
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!live) { fail("This product no longer exists. Close this window and check the library."); return; }
    if (live.price !== initial.current.price || live.stock !== initial.current.stock) { fail("The rate or quantity changed while you were editing. Close and reopen Quick edit to use the latest values."); return; }
    if (!price.trim() || !Number.isSafeInteger(Math.round(Number(price) * 100)) || Number(price) < 0) { fail("Enter a valid daily rate of $0 or more within the supported currency range.", "price"); return; }
    if (!stock.trim() || !Number.isInteger(Number(stock)) || Number(stock) < 0 || Number(stock) > 1000000) { fail("Enter a whole quantity from 0 to 1,000,000.", "stock"); return; }
    // Recalculate against the latest bookings and holds immediately before saving.
    const required = peakCommitment({ ...live, stockUnconfirmed: false }, orders, blocks, dateAfter(0));
    if (required.needsReview) { fail("Saved reservations or holds need recovery before this product can be changed. Your draft is kept.", "stock"); return; }
    if (Number(stock) < required.quantity) { fail(`At least ${required.quantity} units are booked or held on ${displayDate(required.date)}. Release commitments before reducing stock.`, "stock"); return; }
    const value = { ...live, price: Math.round(Number(price) * 100) / 100, stock: Number(stock) };
    try {
      setProducts(latest => {
        const current = latest.find(item => item.id === product.id);
        if (!current || current.price !== initial.current.price || current.stock !== initial.current.stock) throw new Error("The product’s rate or stock changed in another window. Your edits are kept; reopen Quick edit before saving.");
        return latest.map(item => item.id === product.id ? { ...item, price: value.price, stock: value.stock } : item);
      });
    } catch (failure) { fail(failure instanceof Error ? failure.message : "Nothing was saved. Your edits are still here; retry when storage is available."); return; }
    onSaved(value); onClose();
  };

  return <dialog ref={dialog} aria-labelledby="quick-edit-title" aria-describedby="quick-edit-description" onCancel={event => { event.preventDefault(); close(); }} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  }} className="fixed inset-0 m-auto max-h-[90dvh] w-full max-w-xl overflow-y-auto border border-border bg-card p-0 font-body text-foreground backdrop:bg-primary/50">
    <form onSubmit={submit} noValidate onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); event.currentTarget.requestSubmit(); } }}>
      <header className="flex items-start justify-between gap-ds-md border-b border-border p-ds-lg">
        <div className="min-w-0"><p className="type-caption text-muted-foreground">Quick edit</p><h2 id="quick-edit-title" className="type-body mt-ds-xs break-words font-bold">{product.name}</h2><p className="type-caption mt-ds-xs text-muted-foreground">{product.id}</p></div>
        <button type="button" onClick={close} aria-label="Close quick edit" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><X size={18} aria-hidden="true" /></button>
      </header>
      <div className="space-y-ds-lg p-ds-lg">
        <p id="quick-edit-description" className="type-caption text-muted-foreground">Update the essentials here. Photos, descriptions and date-specific rules stay unchanged.</p>
        <div className="grid gap-ds-lg sm:grid-cols-2">
          <div className="ds-field"><label htmlFor="quick-price" className="ds-field-label">Base daily rate (USD)</label><input id="quick-price" type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={event => { setPrice(event.target.value); setError(""); setInvalid(""); setDiscarding(false); }} aria-invalid={invalid === "price"} aria-describedby="quick-price-help" className="ds-input min-h-12 w-full" /><p id="quick-price-help" className="type-caption text-muted-foreground">Existing booking totals are unchanged.</p></div>
          <div className="ds-field"><label htmlFor="quick-stock" className="ds-field-label">Total quantity owned</label><input id="quick-stock" type="number" min="0" max="1000000" step="1" inputMode="numeric" value={stock} onChange={event => { setStock(event.target.value); setError(""); setInvalid(""); setDiscarding(false); }} aria-invalid={invalid === "stock"} aria-describedby="quick-stock-help" className="ds-input min-h-12 w-full" /><p id="quick-stock-help" className="type-caption text-muted-foreground">{peak.needsReview ? "Availability cannot be verified until saved records are recovered." : peak.quantity ? `Minimum ${peak.quantity} · commitments on ${displayDate(peak.date)}` : "No upcoming bookings, unreturned goods or holds."}</p></div>
        </div>
        <section aria-label="Availability preview" className="border border-border bg-muted/30 p-ds-md"><h3 className="type-label mb-ds-md">{`Availability preview · ${displayDate(date)}`}</h3><ProductStockStatus product={preview} usage={inventoryUsage(preview, date, orders, blocks)} /><p className="type-caption mt-ds-md text-muted-foreground">{live?.active ? "Active on storefront. Pending inquiries do not reserve stock." : "Archived. Stock is tracked, but this piece stays hidden from the storefront."}</p></section>
        {error && <p id="quick-edit-error" tabIndex={-1} role="alert" className="type-caption flex items-start gap-ds-sm border border-destructive/30 bg-destructive/5 p-ds-md text-destructive"><CircleAlert size={16} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>{error}</span></p>}
        {discarding && <div className="border border-border bg-secondary p-ds-md"><p role="status" className="type-label">Discard your unsaved changes?</p><div className="mt-ds-sm flex flex-wrap gap-ds-sm"><button type="button" onClick={() => setDiscarding(false)} className="ds-button ds-button-secondary min-h-11">Keep editing</button><button type="button" onClick={onClose} className="ds-button ds-button-primary min-h-11">Discard changes</button></div></div>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border p-ds-lg">
        <button type="button" onClick={() => { if (dirty) { setError("Save or discard your quick edits before opening the full editor."); return; } onFullEdit(live ?? product); }} className="type-label flex min-h-11 items-center gap-ds-xs underline underline-offset-4">Full editor <ArrowUpRight size={15} aria-hidden="true" /></button>
        <div className="flex gap-ds-sm"><button type="button" onClick={close} className="ds-button ds-button-secondary min-h-12">Cancel</button><button type="submit" disabled={!dirty || !live} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Save size={16} aria-hidden="true" /> Save changes</button></div>
        <p className="type-caption w-full text-muted-foreground">Saved in this browser only, not to a shared inventory database.</p>
      </footer>
    </form>
  </dialog>;
}
