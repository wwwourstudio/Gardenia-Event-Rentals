import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, CircleAlert, Info, LockKeyhole, Minus, Package, Plus, Trash2 } from "lucide-react";
import { dateAfter, displayDate, useRentals, type Product } from "../../lib/rental-store";
import { dateKey, inventoryUsage, parseDay, shiftDay } from "../../lib/inventory-calendar";
import { InventoryHoldForm } from "../InventoryHoldForm";
import { hasUnreturnedGoods, orderReservesOnDate } from "../../lib/inventory-allocation";
import { confirmAction } from "../ConfirmDialog";

export function ProductInventory({ draft, saved, onChange, invalid, initialDate }: { draft: Product; saved: Product | null; onChange: (product: Product) => void; invalid: string; initialDate?: string }) {
  const { orders, blocks, setBlocks } = useRentals();
  const [selected, setSelected] = useState(initialDate || dateAfter(0));
  const [month, setMonth] = useState(initialDate || dateAfter(0));
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const date = parseDay(month);
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const length = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: Math.ceil((first.getDay() + length) / 7) * 7 }, (_, index) => shiftDay(dateKey(first), index - first.getDay()));
  const previewProduct = { ...draft, stock: Number.isInteger(draft.stock) && draft.stock >= 0 ? draft.stock : 0 };
  const selectedUsage = inventoryUsage(previewProduct, selected, orders, blocks);
  const productOrders = orders.filter(order => (order.date === selected && order.status !== "Cancelled" || hasUnreturnedGoods(order) && orderReservesOnDate(order, selected)) && order.lines.some(line => line.productId === draft.id));
  const selectedBlocks = blocks.filter(block => block.productId === draft.id && selected >= block.start && selected <= block.end);
  const canBlock = !!saved && saved.stock === draft.stock;
  const goMonth = (direction: number) => setMonth(dateKey(new Date(date.getFullYear(), date.getMonth() + direction, 1)));
  const release = async (blockId: string) => {
    if (!(await confirmAction({ title: "Release inventory hold?", message: "Release this inventory hold? These units may become available for new bookings.", confirmLabel: "Release hold", destructive: true }))) return;
    const reviewed = blocks.find(block => block.id === blockId);
    try {
      setBlocks(latest => {
        if (!reviewed || JSON.stringify(latest.find(block => block.id === blockId)) !== JSON.stringify(reviewed)) throw new Error("This hold changed or was removed. Review its latest dates and quantity before releasing it.");
        return latest.filter(block => block.id !== blockId);
      });
      setFeedback("Inventory hold released on this device."); setError("");
    } catch (failure) { setFeedback(""); setError(failure instanceof Error ? failure.message : "The hold could not be released because browser storage is unavailable."); }
  };
  return <div className="space-y-ds-xl">
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="product-stock-heading">
      <h3 id="product-stock-heading" className="type-body flex items-center gap-ds-sm font-bold text-foreground"><Package size={18} strokeWidth={1.5} aria-hidden="true" />Inventory quantity</h3>
      <p className="type-caption mt-ds-xs text-muted-foreground">Total pieces you own, including pieces currently reserved or on hold.</p>
      <div className="mt-ds-lg grid items-center gap-ds-lg sm:grid-cols-2">
        <div className="ds-field"><label htmlFor="edit-stock" className="ds-field-label">Total units <span className="text-destructive">*</span></label><div className="flex border border-input bg-background focus-within:outline-2 focus-within:outline-ring"><button type="button" aria-label="Decrease stock by one" disabled={!Number.isFinite(draft.stock) || draft.stock <= 0} onClick={() => onChange({ ...draft, stock: Math.max(0, draft.stock - 1) })} className="flex size-12 shrink-0 items-center justify-center hover:bg-muted disabled:opacity-30"><Minus size={17} aria-hidden="true" /></button><input id="edit-stock" type="number" inputMode="numeric" min="0" max="1000000" step="1" value={Number.isFinite(draft.stock) ? draft.stock : ""} onChange={event => onChange({ ...draft, stock: event.target.value === "" ? NaN : Number(event.target.value) })} aria-invalid={invalid === "edit-stock"} className="type-body min-h-12 w-full min-w-0 border-x border-border bg-background text-center text-foreground outline-none" /><button type="button" aria-label="Increase stock by one" onClick={() => onChange({ ...draft, stock: (Number.isFinite(draft.stock) ? draft.stock : 0) + 1 })} className="flex size-12 shrink-0 items-center justify-center hover:bg-muted"><Plus size={17} aria-hidden="true" /></button></div></div>
        <p className="type-caption text-muted-foreground">Availability subtracts confirmed bookings, unreturned dispatched goods and inventory holds. You cannot save less stock than is already committed. A physical return is not an inspection or QC release.</p>
      </div>
    </section>
    <section className="border border-border bg-card" aria-labelledby="product-calendar-title">
      <div className="border-b border-border p-ds-lg"><h3 id="product-calendar-title" className="type-body flex items-center gap-ds-sm font-bold text-foreground"><CalendarDays size={18} strokeWidth={1.5} aria-hidden="true" />Availability calendar</h3><p className="type-caption mt-ds-xs text-muted-foreground">Select a day to review bookings, holds, and remaining units.</p></div>
      <div className="p-ds-md sm:p-ds-lg">
        <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm"><h4 aria-live="polite" className="type-label text-foreground">{date.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h4><div className="flex gap-ds-xs"><button type="button" onClick={() => { setSelected(dateAfter(0)); setMonth(dateAfter(0)); }} className="ds-button ds-button-secondary min-h-11">Today</button><button type="button" onClick={() => goMonth(-1)} aria-label="Previous month" className="ds-button ds-button-secondary size-11"><ChevronLeft size={16} aria-hidden="true" /></button><button type="button" onClick={() => goMonth(1)} aria-label="Next month" className="ds-button ds-button-secondary size-11"><ChevronRight size={16} aria-hidden="true" /></button></div></div>
        <div className="grid grid-cols-7 text-center" aria-hidden="true"><span className="type-caption py-ds-sm text-muted-foreground">Su</span><span className="type-caption py-ds-sm text-muted-foreground">Mo</span><span className="type-caption py-ds-sm text-muted-foreground">Tu</span><span className="type-caption py-ds-sm text-muted-foreground">We</span><span className="type-caption py-ds-sm text-muted-foreground">Th</span><span className="type-caption py-ds-sm text-muted-foreground">Fr</span><span className="type-caption py-ds-sm text-muted-foreground">Sa</span></div>
        <div className="grid grid-cols-7 border-l border-t border-border" role="group" aria-label="Choose an availability date">{days.map((day, index) => {
          const usage = inventoryUsage(previewProduct, day, orders, blocks);
          const outside = parseDay(day).getMonth() !== date.getMonth();
          return <button key={day} type="button" onClick={() => { setSelected(day); if (outside) setMonth(day); }} aria-pressed={selected === day} aria-label={`${displayDate(day)}. ${usage.remaining} available, ${usage.booked} confirmed, ${usage.blocked} held${usage.excess ? `, ${usage.excess} over capacity` : ""}`} data-outside={outside} data-conflict={usage.excess > 0} className="flex min-h-16 min-w-0 flex-col items-center justify-center gap-ds-xs border-b border-r border-border bg-background p-ds-xs text-foreground hover:bg-secondary focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring data-[outside=true]:text-muted-foreground data-[conflict=true]:bg-warning data-[conflict=true]:text-warning-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"><span className="type-label tabular-nums">{parseDay(day).getDate()}</span>{(usage.booked > 0 || usage.blocked > 0) && <span className="type-caption tabular-nums">{usage.excess ? "Conflict" : `${usage.remaining} free`}</span>}</button>;
        })}</div>
        <div className="mt-ds-md flex flex-wrap gap-ds-md"><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><span className="size-2 bg-primary" aria-hidden="true" />Selected day</p><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><span className="size-2 border border-warning-foreground bg-warning" aria-hidden="true" />Over capacity</p></div>
      </div>
      <div className="border-t border-border bg-muted/30 p-ds-lg">
        <h4 className="type-label text-foreground">{displayDate(selected)}</h4>
        <dl aria-live="polite" className="mt-ds-md grid grid-cols-3 gap-ds-md"><div><dt className="type-caption text-muted-foreground">Allocated</dt><dd className="type-body mt-ds-xs font-bold text-foreground">{selectedUsage.booked}</dd></div><div><dt className="type-caption text-muted-foreground">On hold</dt><dd className="type-body mt-ds-xs font-bold text-foreground">{selectedUsage.blocked}</dd></div><div><dt className="type-caption text-muted-foreground">Available</dt><dd className="type-body mt-ds-xs font-bold text-foreground">{selectedUsage.needsReview ? "Review" : selectedUsage.remaining}</dd></div></dl>
        {selectedUsage.needsReview && <p role="alert" className="type-body mt-ds-md text-destructive">Saved inventory records need recovery. Availability is not verified; your product draft is kept.</p>}
        {selectedUsage.unreturned > 0 && <p className="type-body mt-ds-md text-warning-foreground">{`${selectedUsage.unreturned} allocated units have no saved physical return. Review custody in Reservations before making them available.`}</p>}
        {selectedUsage.excess > 0 && <p role="alert" className="type-caption mt-ds-md flex items-start gap-ds-sm text-destructive"><CircleAlert size={16} className="shrink-0" aria-hidden="true" />{`${selectedUsage.excess} units over capacity. Increase stock or resolve bookings and holds before saving.`}</p>}
        {saved && saved.stock !== draft.stock && <p className="type-caption mt-ds-md text-warning-foreground">Availability previews your unsaved quantity. Save the product to update rental availability.</p>}
        <ul className="mt-ds-md space-y-ds-sm">{productOrders.map((order, index) => <li key={order.id} className="flex flex-wrap justify-between gap-ds-sm border-t border-border py-ds-md"><div><p className="type-label text-foreground">{order.customer}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`${order.id} · ${order.status}${order.status === "Pending" ? " · Does not reserve stock" : ""}`}</p></div><p className="type-caption text-muted-foreground">{`${order.lines.filter(line => line.productId === draft.id).reduce((sum, line) => sum + line.quantity, 0)} units`}</p></li>)}{selectedBlocks.map((block, index) => <li key={block.id} className="flex items-start justify-between gap-ds-md border-t border-border py-ds-md"><div><p className="type-label flex items-center gap-ds-sm text-foreground"><LockKeyhole size={14} aria-hidden="true" />{block.reason}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`${block.quantity} units · ${displayDate(block.start)} – ${displayDate(block.end)}`}</p></div><button type="button" onClick={() => { void release(block.id); }} className="flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Release hold: ${block.reason}`}><Trash2 size={16} aria-hidden="true" /></button></li>)}</ul>
        {!productOrders.length && !selectedBlocks.length && <p className="type-caption mt-ds-md text-muted-foreground">No bookings or holds for this day.</p>}
      </div>
    </section>
    {error && <p role="alert" className="type-caption text-destructive">{error}</p>}
    {feedback && <p role="status" className="type-caption text-success-foreground">{feedback}</p>}
    {saved ? <div><div className="mb-ds-md flex items-start gap-ds-sm"><Info size={16} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><p className="type-caption text-muted-foreground">Holds and released holds save immediately on this device, separately from product changes. They are not undone when you cancel this editor.</p></div>{!canBlock && <p className="type-caption mb-ds-md border border-border bg-warning p-ds-md text-warning-foreground">Save your inventory quantity changes before creating a hold.</p>}<fieldset disabled={!canBlock} className="disabled:opacity-50"><InventoryHoldForm key={selected} productId={saved.id} selected={selected} onSaved={day => { setSelected(day); setMonth(day); }} /></fieldset></div> : <div className="flex items-start gap-ds-md border border-dashed border-border bg-secondary p-ds-lg"><LockKeyhole size={20} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><div><h3 className="type-label text-foreground">Save first, then manage date holds</h3><p className="type-caption mt-ds-xs text-muted-foreground">Create this product to unlock maintenance holds and reservation history. You can set the starting inventory quantity now.</p></div></div>}
  </div>;
}
