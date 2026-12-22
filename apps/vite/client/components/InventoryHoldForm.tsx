import { useEffect, useId, useState, type FormEvent } from "react";
import { LockKeyhole } from "lucide-react";
import { dateAfter, displayDate, useRentals, type Order, type Product } from "../lib/rental-store";
import { minimumFreeInRange, validInventoryDate } from "../lib/bulk-inventory";
import { useDashboardForm } from "../lib/use-dashboard-form";
import { DashboardFieldError, DashboardFormFeedback } from "./dashboard/DashboardFormFeedback";
import { useUnsavedWork } from "../lib/use-unsaved-work";
import { confirmAction } from "./ConfirmDialog";

export function InventoryHoldForm({ productId, selected, onSaved }: { productId?: string; selected: string; onSaved: (date: string) => void }) {
  const { products, orders, blocks, setBlocks } = useRentals();
  const id = useId();
  const [product, setProduct] = useState(productId ?? products[0]?.id ?? "");
  const [start, setStart] = useState(selected);
  const [end, setEnd] = useState(selected);
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const snapshot = { product, start, end, quantity, reason };
  const [baseline, setBaseline] = useState(() => JSON.stringify(snapshot));
  const dirty = JSON.stringify(snapshot) !== baseline;
  const feedback = useDashboardForm();
  useUnsavedWork(dirty || feedback.pending, "Leave the inventory calendar and discard this unsaved inventory hold? Choose Cancel to return and save it first.");
  useEffect(() => {
    if (dirty || feedback.pending) return;
    setStart(selected); setEnd(selected);
    setBaseline(JSON.stringify({ product, start: selected, end: selected, quantity, reason }));
  }, [selected]);
  const resetDraft = async () => {
    if (feedback.pending || (dirty && !(await confirmAction({ title: "Discard hold draft?", message: "Discard this unsaved hold and start again on the selected calendar day?", confirmLabel: "Discard draft", cancelLabel: "Keep editing", destructive: true })))) return;
    const nextProduct = productId ?? products[0]?.id ?? "";
    setProduct(nextProduct); setStart(selected); setEnd(selected); setQuantity("1"); setReason(""); feedback.reset();
    setBaseline(JSON.stringify({ product: nextProduct, start: selected, end: selected, quantity: "1", reason: "" }));
  };
  const item = products.find(value => value.id === (productId ?? product));
  const rangeValid = validInventoryDate(start) && validInventoryDate(end) && start >= dateAfter(0) && end >= start;
  const free = item && rangeValid ? minimumFreeInRange(item, start, end, orders, blocks) : null;
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (feedback.pending) return;
    const count = Number(quantity);
    if (!feedback.validate({
      [`${id}-product`]: !item ? "Choose an existing rental product." : "",
      [`${id}-start`]: !validInventoryDate(start) || start < dateAfter(0) ? "Choose a start date of today or later." : "",
      [`${id}-end`]: !validInventoryDate(end) || end < start ? "Choose an end date on or after the start date." : "",
      [`${id}-qty`]: !quantity.trim() || !Number.isSafeInteger(count) || count < 1 ? "Enter a whole quantity of at least 1." : free && count > free.quantity ? `Only ${Math.max(0, free.quantity)} units are free throughout this range (limiting date: ${displayDate(free.date)}). Reduce the quantity or change the dates.` : "",
      [`${id}-reason`]: !reason.trim() ? "Add a reason for the inventory hold." : reason.trim().length > 150 ? "Keep the reason within 150 characters." : "",
    }) || !item) return;
    const hold = { id: crypto.randomUUID(), productId: item.id, start, end, quantity: count, reason: reason.trim() };
    if (await feedback.run(() => setBlocks(latestBlocks => {
      const productData = localStorage.getItem("gardenia-products-v1");
      const orderData = localStorage.getItem("gardenia-orders-v1");
      const latestProducts = productData ? JSON.parse(productData) as Product[] : products;
      const latestOrders = orderData ? JSON.parse(orderData) as Order[] : orders;
      if (!Array.isArray(latestProducts) || !Array.isArray(latestOrders)) throw new Error("The saved inventory needs review. Your hold draft is retained; nothing was added.");
      const latestItem = latestProducts.find(value => value.id === item.id);
      if (!latestItem) throw new Error("This product was removed elsewhere. Choose an available product before saving this hold.");
      const latestFree = minimumFreeInRange(latestItem, start, end, latestOrders, latestBlocks);
      if (count > latestFree.quantity) throw new Error(`Availability changed. Only ${latestFree.quantity} units are free throughout these dates. Your hold draft is retained; reduce the quantity or change the dates.`);
      return [...latestBlocks, hold];
    }), "Inventory hold saved on this device. Availability has been updated.")) {
      setReason(""); setBaseline(JSON.stringify({ ...snapshot, reason: "" })); onSaved(start);
    }
  };
  return <section className="border border-border bg-secondary/50 p-ds-lg md:p-ds-xl" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`} className="type-label flex items-center gap-ds-sm"><LockKeyhole size={18} aria-hidden="true" />Block inventory</h3>
    <p className="type-caption mb-ds-lg mt-ds-sm text-muted-foreground">Maintenance, private events or turnaround. All fields are required. New holds cannot exceed the stock free throughout the selected dates.</p>
    {dirty && <p role="status" className="type-caption mb-ds-lg border border-border bg-warning p-ds-md text-warning-foreground">Unsaved hold draft · changing the selected calendar day will not replace these form dates.</p>}
    <form noValidate onSubmit={submit} onChangeCapture={feedback.editing} aria-busy={feedback.pending} className="space-y-ds-lg">
      <DashboardFormFeedback form={feedback} />
      <fieldset disabled={feedback.pending || !products.length} className="grid gap-ds-md sm:grid-cols-2">
        <legend className="sr-only">Inventory hold details</legend>
        {!productId && <div className="ds-field sm:col-span-2"><label htmlFor={`${id}-product`} className="ds-field-label">Rental product</label><select id={`${id}-product`} required value={product} onChange={event => setProduct(event.target.value)} {...feedback.field(`${id}-product`)} className="ds-input min-h-12"><option value="" disabled>Select a rental product</option>{products.map((value, index) => <option key={value.id} value={value.id}>{value.name}</option>)}</select><DashboardFieldError id={`${id}-product`} errors={feedback.errors} /></div>}
        <div className="ds-field"><label htmlFor={`${id}-start`} className="ds-field-label">From</label><input id={`${id}-start`} required type="date" min={dateAfter(0)} value={start} onChange={event => { setStart(event.target.value); if (event.target.value > end) setEnd(event.target.value); }} {...feedback.field(`${id}-start`)} className="ds-input min-h-12 min-w-0" /><DashboardFieldError id={`${id}-start`} errors={feedback.errors} /></div>
        <div className="ds-field"><label htmlFor={`${id}-end`} className="ds-field-label">Through, inclusive</label><input id={`${id}-end`} required type="date" min={start || dateAfter(0)} value={end} onChange={event => setEnd(event.target.value)} {...feedback.field(`${id}-end`)} className="ds-input min-h-12 min-w-0" /><DashboardFieldError id={`${id}-end`} errors={feedback.errors} /></div>
        <div className="ds-field"><label htmlFor={`${id}-qty`} className="ds-field-label">Quantity</label><input id={`${id}-qty`} required type="number" min="1" max={free ? Math.max(0, free.quantity) : undefined} step="1" inputMode="numeric" value={quantity} onChange={event => setQuantity(event.target.value)} {...feedback.field(`${id}-qty`, `${id}-free`)} className="ds-input min-h-12" /><DashboardFieldError id={`${id}-qty`} errors={feedback.errors} /><p id={`${id}-free`} className="type-caption text-muted-foreground">{free ? `${Math.max(0, free.quantity)} units free throughout this range` : "Choose a product and valid dates to check stock."}</p></div>
        <div className="ds-field"><label htmlFor={`${id}-reason`} className="ds-field-label">Reason</label><input id={`${id}-reason`} required value={reason} maxLength={150} onChange={event => setReason(event.target.value)} {...feedback.field(`${id}-reason`)} placeholder="e.g. Repair & refinishing" className="ds-input min-h-12" /><DashboardFieldError id={`${id}-reason`} errors={feedback.errors} /></div>
      </fieldset>
      {!products.length && <p className="type-body text-muted-foreground">Add a rental product before creating an inventory hold.</p>}
      <div className="flex flex-wrap gap-ds-sm"><button type="submit" disabled={feedback.pending || !products.length || !!productId && !item} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><LockKeyhole size={16} aria-hidden="true" /><span>{feedback.pending ? "Saving hold…" : "Save inventory hold"}</span></button><button type="button" disabled={feedback.pending || !dirty} onClick={() => { void resetDraft(); }} className="ds-button ds-button-secondary min-h-12">Reset hold draft</button></div>
    </form>
  </section>;
}
