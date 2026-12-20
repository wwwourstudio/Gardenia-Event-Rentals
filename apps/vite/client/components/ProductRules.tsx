import { useState } from "react";
import { Calculator, ChevronDown, CircleAlert, CreditCard, Plus, Tag, Trash2 } from "lucide-react";
import { dateAfter, money, useRentals, type PaymentRule, type Product } from "../lib/rental-store";
import { calculateRentalQuote } from "../lib/quote";

export function PaymentRuleFields({ rule, onChange, prefix, inheritLabel = "Use studio default" }: { rule?: PaymentRule; onChange: (rule?: PaymentRule) => void; prefix: string; inheritLabel?: string }) {
  return <div className="space-y-ds-lg">
    <fieldset className="ds-radio-group">
      <legend className="ds-field-label mb-ds-sm">How should the reservation minimum be calculated?</legend>
      <label data-selected={!rule} className="ds-radio min-h-12 gap-ds-sm border border-border p-ds-md data-[selected=true]:border-primary data-[selected=true]:bg-secondary"><input type="radio" name={`${prefix}-rule`} checked={!rule} onChange={() => onChange(undefined)} /><span className="type-label text-foreground">{inheritLabel}</span></label>
      <label data-selected={rule?.type === "percent"} className="ds-radio min-h-12 gap-ds-sm border border-border p-ds-md data-[selected=true]:border-primary data-[selected=true]:bg-secondary"><input type="radio" name={`${prefix}-rule`} checked={rule?.type === "percent"} onChange={() => onChange({ type: "percent", value: 0 })} /><span className="type-label text-foreground">Percentage deposit</span></label>
      <label data-selected={rule?.type === "fixed"} className="ds-radio min-h-12 gap-ds-sm border border-border p-ds-md data-[selected=true]:border-primary data-[selected=true]:bg-secondary"><input type="radio" name={`${prefix}-rule`} checked={rule?.type === "fixed"} onChange={() => onChange({ type: "fixed", value: 0 })} /><span className="type-label text-foreground">Fixed minimum amount</span></label>
    </fieldset>
    {rule && <div className="ds-field max-w-sm"><label htmlFor={`${prefix}-value`} className="ds-field-label">{rule.type === "percent" ? "Deposit percentage (%)" : "Minimum per product line (USD)"}</label><input id={`${prefix}-value`} type="number" inputMode="decimal" min="0.01" max={rule.type === "percent" ? "100" : undefined} step="0.01" value={Number.isFinite(rule.value) ? rule.value : ""} onChange={event => onChange({ ...rule, value: event.target.value === "" ? NaN : Number(event.target.value) })} className="ds-input min-h-12" aria-describedby={`${prefix}-help`} /><p id={`${prefix}-help`} className="type-caption text-muted-foreground">{rule.type === "percent" ? "Enter a percentage greater than 0 and no more than 100." : "Applied once to this product line, not to each individual unit."}</p></div>}
  </div>;
}

export function ProductRules({ draft, onChange, invalid = "" }: { draft: Product; onChange: (product: Product) => void; invalid?: string }) {
  const rules = draft.priceRules ?? [];
  const { settings } = useRentals();
  const [previewDate, setPreviewDate] = useState(dateAfter(0));
  const [previewQuantity, setPreviewQuantity] = useState(1);
  const [previewDelivery, setPreviewDelivery] = useState(false);
  const previewProduct = { ...draft, price: Number.isFinite(draft.price) ? draft.price : 0, id: draft.id || "preview" };
  const preview = calculateRentalQuote([{ productId: previewProduct.id, quantity: previewQuantity }], [previewProduct], settings, previewDelivery ? "delivery" : "pickup", previewDate);
  const configured = draft.paymentRule ?? settings.categoryPayments?.[draft.category] ?? { type: settings.depositType, value: settings.depositValue };
  const calculationValid = Number.isFinite(preview.total) && Number.isFinite(preview.deposit) && configured.value > 0 && (configured.type !== "percent" || configured.value <= 100);
  return <div className="space-y-ds-xl">
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="product-base-rate-title">
      <h3 id="product-base-rate-title" className="type-body flex items-center gap-ds-sm font-bold text-foreground"><Tag size={18} strokeWidth={1.5} aria-hidden="true" />Base rental rate</h3>
      <p className="type-caption mt-ds-xs text-muted-foreground">Your standard price, before configured tax and fulfillment charges.</p>
      <div className="mt-ds-lg grid items-start gap-ds-lg sm:grid-cols-2">
        <div className="ds-field"><label htmlFor="edit-price" className="ds-field-label">Rate per unit / event day (USD) <span className="text-destructive">*</span></label><input id="edit-price" type="number" inputMode="decimal" min="0" step="0.01" value={Number.isFinite(draft.price) ? draft.price : ""} onChange={event => onChange({ ...draft, price: event.target.value === "" ? NaN : Number(event.target.value) })} aria-invalid={invalid === "edit-price"} className="ds-input min-h-12 aria-invalid:border-destructive" /></div>
        <p className="type-body border-l border-border pl-ds-md text-muted-foreground">Enter an owner-confirmed rate greater than $0. If pricing is unknown, keep Price on request enabled in Details; a $0 placeholder is never offered as a free rental. Date-based rates must also be positive.</p>
      </div>
    </section>
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="product-payment-title">
      <h3 id="product-payment-title" className="type-body flex items-center gap-ds-sm font-bold text-foreground"><CreditCard size={18} strokeWidth={1.5} aria-hidden="true" />Reservation payment</h3>
      <p className="type-caption mb-ds-lg mt-ds-xs text-muted-foreground">Keep your default, or set a minimum specifically for this piece.</p>
      <PaymentRuleFields rule={draft.paymentRule} prefix="product-payment" inheritLabel="Inherit category, then studio default" onChange={paymentRule => onChange({ ...draft, paymentRule })} />
      <p className="type-caption mt-ds-lg border-t border-border pt-ds-md text-muted-foreground">Product rules override category rules; category rules override the studio default. Percentages include this line’s share of tax and fulfillment. Fixed minimums are capped at that share of the total.</p>
      <p className="type-caption mt-ds-sm text-muted-foreground">Setting a rule does not collect a payment or confirm a booking.</p>
    </section>
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="product-date-rates-title">
      <div className="flex flex-wrap items-start justify-between gap-ds-md"><div><h3 id="product-date-rates-title" className="type-body font-bold text-foreground">Date-based rates</h3><p className="type-caption mt-ds-xs text-muted-foreground">Optional pricing for a season or a special event date.</p></div><button type="button" onClick={() => onChange({ ...draft, priceRules: [...rules, { id: `rate-${crypto.randomUUID()}`, label: "", start: "", end: "", price: Number.isFinite(draft.price) ? draft.price : 0 }] })} className="ds-button ds-button-secondary min-h-11 gap-ds-sm"><Plus size={16} aria-hidden="true" />Add rate</button></div>
      {!rules.length && <div className="mt-ds-lg border border-dashed border-border bg-muted/30 p-ds-lg"><p className="type-label text-foreground">One rate. Every date.</p><p className="type-caption mt-ds-xs text-muted-foreground">Your base rate applies to all event dates. Add an override only when you need one.</p></div>}
      <ul className="mt-ds-lg space-y-ds-lg">{rules.map((rule, index) => {
        const patch = (values: Partial<typeof rule>) => onChange({ ...draft, priceRules: rules.map(item => item.id === rule.id ? { ...item, ...values } : item) });
        const overlaps = rule.start && rule.end && rules.some(other => other.id !== rule.id && other.start && other.end && rule.start <= other.end && rule.end >= other.start);
        return <li key={rule.id} data-overlap={!!overlaps} className="border border-border p-ds-md data-[overlap=true]:border-destructive">
          <div className="mb-ds-md flex items-center justify-between gap-ds-md"><p className="type-label text-foreground">{`Date rate ${index + 1}`}</p><button type="button" onClick={() => onChange({ ...draft, priceRules: rules.filter(item => item.id !== rule.id) })} aria-label={`Remove date rate ${index + 1}`} className="flex size-11 items-center justify-center text-muted-foreground hover:bg-muted hover:text-destructive focus-visible:outline-2 focus-visible:outline-ring"><Trash2 size={16} aria-hidden="true" /></button></div>
          <div className="ds-field"><label htmlFor={`${rule.id}-label`} className="ds-field-label">Rate name</label><input id={`${rule.id}-label`} value={rule.label} onChange={event => patch({ label: event.target.value })} maxLength={80} placeholder="e.g. Holiday season" className="ds-input min-h-12 w-full" /></div>
          <div className="mt-ds-md grid gap-ds-md sm:grid-cols-2"><div className="ds-field"><label htmlFor={`${rule.id}-start`} className="ds-field-label">From</label><input id={`${rule.id}-start`} type="date" value={rule.start} onChange={event => patch({ start: event.target.value })} className="ds-input min-h-12 min-w-0 w-full" /></div><div className="ds-field"><label htmlFor={`${rule.id}-end`} className="ds-field-label">Through, inclusive</label><input id={`${rule.id}-end`} type="date" min={rule.start} value={rule.end} onChange={event => patch({ end: event.target.value })} className="ds-input min-h-12 min-w-0 w-full" /></div></div>
          <div className="ds-field mt-ds-md max-w-sm"><label htmlFor={`${rule.id}-price`} className="ds-field-label">Rate per unit / event day (USD)</label><input id={`${rule.id}-price`} type="number" inputMode="decimal" min="0" step="0.01" value={Number.isFinite(rule.price) ? rule.price : ""} onChange={event => patch({ price: event.target.value === "" ? NaN : Number(event.target.value) })} className="ds-input min-h-12" /></div>
          {overlaps && <p role="alert" className="type-caption mt-ds-md text-destructive">This date range overlaps another rate. Choose non-overlapping dates.</p>}
        </li>;
      })}</ul>
      <p className="type-caption mt-ds-md text-muted-foreground">Date ranges cannot overlap. New quotes use the applicable rate; saved requests retain their original totals.</p>
    </section>
    <details className="group border border-border bg-secondary" open>
      <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md p-ds-lg text-foreground"><span className="flex items-center gap-ds-sm"><Calculator size={18} aria-hidden="true" />Test the customer calculation</span><ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" /></summary>
      <div className="border-t border-border p-ds-lg lg:p-ds-xl">
        <p className="type-caption mb-ds-lg text-muted-foreground">Preview unsaved rates with your studio’s configured tax and fulfillment charges. No payment is taken.</p>
        <div className="grid gap-ds-md sm:grid-cols-2"><div className="ds-field"><label htmlFor="rule-preview-date" className="ds-field-label">Event date</label><input id="rule-preview-date" type="date" value={previewDate} onChange={event => setPreviewDate(event.target.value || dateAfter(0))} className="ds-input min-h-12 min-w-0" /></div><div className="ds-field"><label htmlFor="rule-preview-count" className="ds-field-label">Quantity</label><input id="rule-preview-count" type="number" inputMode="numeric" min="1" max="10000" step="1" value={previewQuantity} onChange={event => setPreviewQuantity(Math.min(10000, Math.max(1, Math.floor(Number(event.target.value)) || 1)))} className="ds-input min-h-12" /></div></div>
        <label className="type-caption mt-ds-md flex min-h-11 cursor-pointer items-center gap-ds-sm text-foreground"><input type="checkbox" checked={previewDelivery} onChange={event => setPreviewDelivery(event.target.checked)} className="size-4 accent-primary" />Include configured delivery estimate</label>
        <dl aria-live="polite" className="mt-ds-lg grid gap-ds-lg border-t border-border pt-ds-lg sm:grid-cols-3"><div><dt className="type-caption text-muted-foreground">Rental subtotal</dt><dd className="type-body mt-ds-xs font-bold text-foreground">{Number.isFinite(preview.subtotal) ? money(preview.subtotal) : "—"}</dd></div><div><dt className="type-caption text-muted-foreground">Estimated total</dt><dd className="type-body mt-ds-xs font-bold text-foreground">{Number.isFinite(preview.total) ? money(preview.total) : "—"}</dd></div><div><dt className="type-caption text-muted-foreground">Required to reserve</dt><dd className="type-body mt-ds-xs font-bold text-foreground">{calculationValid ? money(preview.deposit) : "Not configured"}</dd></div></dl>
        {calculationValid ? <p className="type-caption mt-ds-lg text-muted-foreground">{`${preview.paymentLines[0]?.source} · ${preview.paymentLines[0]?.label} · ${money(preview.balance)} balance after the minimum payment`}</p> : <p className="type-caption mt-ds-lg flex items-start gap-ds-sm text-warning-foreground"><CircleAlert size={16} className="shrink-0" aria-hidden="true" />Set a valid product, category, or studio payment minimum before accepting reservations.</p>}
      </div>
    </details>
  </div>;
}
