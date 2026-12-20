import { useEffect, useRef, useState, type FormEvent } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { CalendarRange, CircleAlert, Tag, X } from "lucide-react";
import { dateAfter, displayDate, useRentals, type InventoryBlock, type Product } from "../../lib/rental-store";
import { minimumFreeInRange, overlappingHolds, releaseHoldsInRange, validInventoryDate } from "../../lib/bulk-inventory";

export type BulkEditAction = "category" | "availability";
type Props = { action: BulkEditAction; items: Product[]; date: string; onClose: () => void; onSaved: (message: string) => void };

export function ProductBulkEdit({ action, items, date, onClose, onSaved }: Props) {
  const { products, setProducts, categories, orders, blocks, setBlocks } = useRentals();
  const [ids] = useState(() => new Set(items.map(item => item.id)));
  const [category, setCategory] = useState("");
  const [operation, setOperation] = useState<"block" | "release">("block");
  const [start, setStart] = useState(date < dateAfter(0) ? dateAfter(0) : date);
  const [end, setEnd] = useState(date < dateAfter(0) ? dateAfter(0) : date);
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [reviewSignature, setReviewSignature] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const reviewTitle = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const current = products.filter(product => ids.has(product.id));
  const isCategory = action === "category";
  const rangeValid = validInventoryDate(start) && validInventoryDate(end) && start >= dateAfter(0) && end >= start;
  const count = Number(quantity);
  const quantityValid = !!quantity.trim() && Number.isSafeInteger(count) && count > 0 && count <= 1000000;
  const holds = rangeValid ? overlappingHolds(blocks, ids, start, end) : [];
  const availability = rangeValid ? current.map(product => ({ product, minimum: minimumFreeInRange(product, start, end, orders, blocks) })) : [];
  const conflicts = operation === "block" && quantityValid ? availability.filter(item => item.minimum.quantity < count) : [];
  const affected = isCategory ? current.filter(product => product.category !== category) : operation === "block" ? current : current.filter(product => holds.some(hold => hold.productId === product.id));
  const unchanged = current.length - affected.length;
  const reviewing = reviewSignature !== null;
  const dirty = !!category || !!reason.trim() || quantity !== "1" || operation !== "block" || start !== (date < dateAfter(0) ? dateAfter(0) : date) || end !== (date < dateAfter(0) ? dateAfter(0) : date);
  // Compare the reviewed inputs and the relevant live data again at commit time.
  const signature = JSON.stringify({ action, category, operation, start, end, count, reason: reason.trim(), current: current.map(product => ({ id: product.id, category: product.category, stock: product.stock })), holds, availability });

  useEffect(() => {
    opener.current = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLSelectElement>("select")?.focus();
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
  useEffect(() => { if (reviewing) reviewTitle.current?.focus(); }, [reviewing]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

  const close = () => { if (dirty || reviewing) setDiscarding(true); else onClose(); };
  const edited = () => { setError(""); setDiscarding(false); setReviewSignature(null); };
  const validation = () => {
    if (current.length !== ids.size) return "One or more selected items no longer exist. Close this panel and select the items again.";
    if (isCategory) {
      if (!category || !categories.includes(category)) return "Choose an existing rental category.";
      if (!affected.length) return "All selected items already use this category. Choose a different category.";
    } else {
      if (!rangeValid) return "Choose a valid date range starting today or later. The end date must be on or after the start date.";
      if (operation === "block") {
        if (!quantityValid) return "Enter a whole quantity from 1 to 1,000,000 units per item.";
        if (!reason.trim()) return "Add a reason for these availability holds.";
        if (conflicts.length) return "The requested quantity is not free for every item throughout this range. Reduce the quantity, change dates, or revise your selection. Nothing has been changed.";
      } else if (!holds.length) return "There are no inventory holds to release for these items in this date range. Confirmed bookings cannot be released here.";
    }
    return "";
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const invalid = validation();
    if (invalid) { setError(invalid); setReviewSignature(null); return; }
    if (!reviewing) { setReviewSignature(signature); return; }
    if (reviewSignature !== signature) { setReviewSignature(null); setError("Inventory or your selection changed after the preview. Review the latest details before applying."); return; }
    try {
      if (isCategory) {
        setProducts(latest => {
          if (JSON.stringify(latest) !== JSON.stringify(products)) throw new Error("The catalog changed after your review. Your edits are retained; review the current selection before applying.");
          return latest.map(product => ids.has(product.id) ? { ...product, category } : product);
        });
      } else {
        setBlocks(latest => {
          if (JSON.stringify(latest) !== JSON.stringify(blocks)) throw new Error("Inventory holds changed after your review. Your edits are retained; review the range again before applying.");
          const next: InventoryBlock[] = operation === "block"
            ? [...latest, ...current.map(product => ({ id: crypto.randomUUID(), productId: product.id, start, end, quantity: count, reason: reason.trim() }))]
            : releaseHoldsInRange(latest, ids, start, end);
          return next;
        });
      }
    } catch (failure) { setReviewSignature(null); setError(failure instanceof Error ? failure.message : "Nothing was saved. Your edits are still here; restore browser storage and retry."); return; }
    const noun = affected.length === 1 ? "item" : "items";
    const message = isCategory
      ? `${affected.length} ${noun} moved to “${category}”.${unchanged ? ` ${unchanged} already in this category left unchanged.` : ""}`
      : operation === "block"
        ? `${count} ${count === 1 ? "unit" : "units"} per item held for ${affected.length} ${noun}, ${displayDate(start)}–${displayDate(end)}.`
        : `Holds released for ${affected.length} ${noun} within ${displayDate(start)}–${displayDate(end)}. Holds outside this range are unchanged.`;
    onSaved(`${message} Saved on this device; existing bookings are unchanged.`);
    onClose();
  };

  return <dialog ref={dialog} aria-labelledby="bulk-edit-title" aria-describedby="bulk-edit-description" onCancel={event => { event.preventDefault(); close(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-full max-w-3xl overflow-y-auto border border-border bg-card p-0 font-body text-foreground backdrop:bg-primary/50">
    <form noValidate onSubmit={submit}>
      <header className="flex items-start justify-between gap-ds-md border-b border-border p-ds-lg sm:p-ds-xl">
        <div>
          <p className="type-caption text-muted-foreground">Bulk actions</p>
          <h2 id="bulk-edit-title" className="type-body mt-ds-xs flex items-center gap-ds-sm font-bold">{isCategory ? <Tag size={18} aria-hidden="true" /> : <CalendarRange size={18} aria-hidden="true" />}<span>{isCategory ? "Change rental category" : "Update availability"}</span></h2>
          <p id="bulk-edit-description" className="type-caption mt-ds-sm text-muted-foreground">{`${ids.size} selected ${ids.size === 1 ? "item" : "items"} across pages. Review all changes before saving.`}</p>
        </div>
        <button type="button" onClick={close} aria-label="Close bulk editor" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><X size={18} aria-hidden="true" /></button>
      </header>

      <div className="space-y-ds-lg p-ds-lg sm:p-ds-xl">
        {!reviewing && <>
          {isCategory ? <div className="ds-field">
            <label htmlFor="bulk-category" className="ds-field-label">Move selected items to</label>
            <select id="bulk-category" value={category} onChange={event => { setCategory(event.target.value); edited(); }} className="ds-input min-h-12 w-full" aria-describedby="bulk-category-help">
              <option value="">Choose a category</option>
              {categories.map((name, index) => <option key={name} value={name}>{name}</option>)}
            </select>
            <p id="bulk-category-help" className="type-caption text-muted-foreground">Items already in this category will be skipped. Category payment rules may affect future estimates; existing bookings stay unchanged.</p>
          </div> : <>
            <div className="ds-field">
              <label htmlFor="bulk-availability-operation" className="ds-field-label">Availability action</label>
              <select id="bulk-availability-operation" value={operation} onChange={event => { setOperation(event.target.value as "block" | "release"); edited(); }} className="ds-input min-h-12 w-full" aria-describedby="bulk-availability-help">
                <option value="block">Block units for a date range</option>
                <option value="release">Release inventory holds for a date range</option>
              </select>
              <p id="bulk-availability-help" className="type-caption text-muted-foreground">{operation === "block" ? "Reserve units for maintenance, turnaround or private use. Availability is checked for every day in the range." : "Release all inventory holds on selected items within these dates, including holds created individually. Portions outside the range are preserved."}</p>
            </div>
            <div className="grid gap-ds-md sm:grid-cols-2">
              <div className="ds-field"><label htmlFor="bulk-start" className="ds-field-label">From</label><input id="bulk-start" type="date" min={dateAfter(0)} value={start} onChange={event => { setStart(event.target.value); if (event.target.value > end) setEnd(event.target.value); edited(); }} className="ds-input min-h-12 min-w-0 w-full" /></div>
              <div className="ds-field"><label htmlFor="bulk-end" className="ds-field-label">Through, inclusive</label><input id="bulk-end" type="date" min={start || dateAfter(0)} value={end} onChange={event => { setEnd(event.target.value); edited(); }} className="ds-input min-h-12 min-w-0 w-full" /></div>
            </div>
            {operation === "block" && <div className="grid gap-ds-md sm:grid-cols-[1fr_2fr]">
              <div className="ds-field"><label htmlFor="bulk-quantity" className="ds-field-label">Units per item</label><input id="bulk-quantity" type="number" inputMode="numeric" min="1" max="1000000" step="1" value={quantity} onChange={event => { setQuantity(event.target.value); edited(); }} className="ds-input min-h-12 w-full" /><p className="type-caption text-muted-foreground">Same quantity for each rental item.</p></div>
              <div className="ds-field"><label htmlFor="bulk-reason" className="ds-field-label">Hold reason</label><input id="bulk-reason" value={reason} maxLength={150} onChange={event => { setReason(event.target.value); edited(); }} placeholder="e.g. Maintenance and refinishing" className="ds-input min-h-12 w-full" /></div>
            </div>}
          </>}
        </>}

        <section aria-labelledby="bulk-preview-title" className="border border-border">
          <div className="border-b border-border bg-muted/30 p-ds-md">
            <h3 id="bulk-preview-title" ref={reviewTitle} tabIndex={-1} className="type-label focus-visible:outline-2 focus-visible:outline-ring">{reviewing ? "Review your changes" : "Selected items"}</h3>
            {reviewing && <p className="type-caption mt-ds-sm text-muted-foreground">{isCategory ? `Move to “${category}”. ${affected.length} to update; ${unchanged} unchanged.` : `${operation === "block" ? `Hold ${count} units per item` : "Release holds"} · ${displayDate(start)}–${displayDate(end)} (inclusive). ${affected.length} items affected.`}</p>}
            {reviewing && !isCategory && operation === "block" && <p className="type-caption mt-ds-xs text-muted-foreground">{`Reason: ${reason.trim()}`}</p>}
          </div>
          <ul className="max-h-64 overflow-y-auto divide-y divide-border">
            {current.map((product, index) => {
              const minimum = availability.find(item => item.product.id === product.id)?.minimum;
              const itemHolds = holds.filter(hold => hold.productId === product.id);
              const blocked = !isCategory && operation === "block" && quantityValid && minimum && minimum.quantity < count;
              const detail = isCategory ? category ? product.category === category ? `${product.category} · unchanged` : `${product.category} → ${category}` : product.category
                : operation === "release" ? `${itemHolds.length} ${itemHolds.length === 1 ? "hold" : "holds"} ${reviewing ? "will be released within these dates" : "overlap these dates"}${!itemHolds.length ? " · unchanged" : ""}`
                  : minimum ? `${minimum.quantity} units free throughout range${reviewing ? ` → ${minimum.quantity - count} after hold` : ""}` : "Choose valid dates to check availability";
              return <li key={product.id} data-conflict={!!blocked} className={`flex flex-wrap items-start justify-between gap-ds-sm p-ds-md data-[conflict=true]:bg-destructive/5 ${product.className ?? ""}`}>
                <div className="min-w-0"><p className="type-label break-words">{product.name}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`${product.id}${product.active ? "" : " · Archived"}`}</p></div>
                <div className="min-w-0 sm:max-w-sm sm:text-right"><p data-conflict={!!blocked} className="type-caption break-words text-muted-foreground data-[conflict=true]:text-destructive">{detail}</p>{blocked && minimum && <p className="type-caption mt-ds-xs text-destructive">{`Not enough units on ${displayDate(minimum.date)}`}</p>}</div>
              </li>;
            })}
          </ul>
        </section>
        {!isCategory && operation === "release" && holds.length > 0 && <section aria-label="Holds affected" className="border border-border bg-secondary/40 p-ds-md">
          <h3 className="type-label">Holds affected within these dates</h3>
          <ul className="mt-ds-sm max-h-40 overflow-y-auto space-y-ds-sm">{holds.map((hold, index) => <li key={hold.id} className="type-caption break-words">{`${current.find(product => product.id === hold.productId)?.name ?? hold.productId} · ${hold.quantity} units · ${hold.reason} · ${displayDate(hold.start < start ? start : hold.start)}–${displayDate(hold.end > end ? end : hold.end)}`}</li>)}</ul>
        </section>}
        <p className="type-caption text-muted-foreground">{isCategory ? "Prices, stock, photos and storefront status are not changed." : "Confirmed bookings, total quantity owned and storefront status are never changed. Releasing a hold does not override booked units. All selected items must pass validation; nothing is partially saved."}</p>
        {error && <p ref={errorRef} tabIndex={-1} role="alert" className="type-caption flex items-start gap-ds-sm text-destructive focus-visible:outline-2 focus-visible:outline-ring"><CircleAlert size={17} className="shrink-0" aria-hidden="true" /><span>{error}</span></p>}
        {discarding && <div role="alert" className="border border-border bg-secondary p-ds-md"><p className="type-label">Discard these bulk edits?</p><p className="type-caption mt-ds-xs text-muted-foreground">No changes have been saved.</p><div className="mt-ds-md flex flex-wrap gap-ds-sm"><button type="button" onClick={() => setDiscarding(false)} className="ds-button ds-button-secondary min-h-11">Keep editing</button><button type="button" onClick={onClose} className="ds-button ds-button-primary min-h-11">Discard edits</button></div></div>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-card p-ds-lg sm:px-ds-xl">
        <p className="type-caption text-muted-foreground">Saved in this browser only.</p>
        <div className="flex flex-wrap gap-ds-sm"><button type="button" onClick={reviewing ? () => { setReviewSignature(null); setError(""); setDiscarding(false); } : close} className="ds-button ds-button-secondary min-h-12">{reviewing ? "Back to edits" : "Cancel"}</button><button type="submit" disabled={discarding} className="ds-button ds-button-primary min-h-12">{reviewing ? `Apply to ${affected.length} ${affected.length === 1 ? "item" : "items"}` : "Review changes"}</button></div>
      </footer>
    </form>
  </dialog>;
}
