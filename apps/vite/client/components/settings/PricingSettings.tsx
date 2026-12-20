import { Link } from "react-router-dom";
import { Calculator, CalendarDays, ShieldCheck, Truck } from "lucide-react";
import type { Settings } from "../../lib/rental-store";
import { defaultChargePolicy, type RentalChargePolicy } from "../../lib/rental-charge-policy";
import { QuotePreview, type SettingsUpdate } from "./RentalSettings";

export function PricingSettings({ draft, update }: { draft: Settings; update: SettingsUpdate }) {
  const policy = draft.pricing ?? defaultChargePolicy();
  const patch = (change: Partial<RentalChargePolicy>) => update("pricing", { ...policy, ...change });
  return <div className="owner-settings-panel-grid grid items-start gap-ds-xl 2xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.65fr)]">
    <div className="min-w-0 space-y-ds-lg">
      <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="pricing-minimum-title">
        <p className="type-caption mb-ds-sm text-muted-foreground">01 / ORDER ELIGIBILITY</p>
        <h3 id="pricing-minimum-title" className="type-body flex items-center gap-ds-sm font-bold"><Calculator size={20} aria-hidden="true" />Rental order minimums</h3>
        <p className="type-body mt-ds-sm text-muted-foreground">A minimum rental spend, not a deposit. Below-minimum collections stay editable, but cannot continue to checkout. Nothing is silently added to meet a minimum.</p>
        <div className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2">
          <div className="ds-field"><label htmlFor="pricing-minimum-delivery" className="ds-field-label">Delivery rental minimum ($)</label><input id="pricing-minimum-delivery" type="number" min="0" max="100000" step="0.01" inputMode="decimal" value={policy.minimumDelivery} onChange={event => patch({ minimumDelivery: event.target.valueAsNumber })} className="ds-input min-h-12 w-full" /></div>
          <div className="ds-field"><label htmlFor="pricing-minimum-pickup" className="ds-field-label">Pickup rental minimum ($)</label><input id="pricing-minimum-pickup" type="number" min="0" max="100000" step="0.01" inputMode="decimal" value={policy.minimumPickup} onChange={event => patch({ minimumPickup: event.target.valueAsNumber })} className="ds-input min-h-12 w-full" /></div>
        </div>
        <p className="type-caption mt-ds-md text-muted-foreground">Uses rental subtotal after weekend adjustment, before waiver, delivery, labor and tax. $0 disables that minimum.</p>
        <Link to="?section=payments" className="type-label mt-ds-md inline-flex min-h-11 items-center underline underline-offset-4">Configure minimum payments separately</Link>
      </section>

      <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="pricing-weekend-title">
        <p className="type-caption mb-ds-sm text-muted-foreground">02 / DATE-BASED PRICING</p>
        <h3 id="pricing-weekend-title" className="type-body flex items-center gap-ds-sm font-bold"><CalendarDays size={20} aria-hidden="true" />Weekend multiplier</h3>
        <p className="type-body mt-ds-sm text-muted-foreground">Apply once based on the event’s calendar day. Date-specific product rates are selected first; service fees are never multiplied.</p>
        <div className="ds-field mt-ds-lg max-w-xs"><label htmlFor="pricing-weekend-multiplier" className="ds-field-label">Rental multiplier</label><input id="pricing-weekend-multiplier" type="number" min="1" max="10" step="0.01" inputMode="decimal" value={policy.weekendMultiplier} onChange={event => patch({ weekendMultiplier: event.target.valueAsNumber })} className="ds-input min-h-12 w-full" aria-describedby="pricing-weekend-hint" /><p id="pricing-weekend-hint" className="type-caption mt-ds-xs text-muted-foreground">1.00 = no adjustment; 1.25 = a 25% increase.</p></div>
        <fieldset className="mt-ds-lg"><legend className="type-label mb-ds-sm">Applicable event days</legend><div className="flex flex-wrap gap-ds-sm">
          {[{ day: 1, label: "Mon" }, { day: 2, label: "Tue" }, { day: 3, label: "Wed" }, { day: 4, label: "Thu" }, { day: 5, label: "Fri" }, { day: 6, label: "Sat" }, { day: 0, label: "Sun" }].map((item, index) => <label key={item.day} data-selected={policy.weekendDays.includes(item.day)} className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-border px-ds-md data-[selected=true]:border-primary data-[selected=true]:bg-accent"><input type="checkbox" checked={policy.weekendDays.includes(item.day)} onChange={event => patch({ weekendDays: event.target.checked ? [...policy.weekendDays, item.day].sort() : policy.weekendDays.filter(day => day !== item.day) })} className="size-4 accent-primary" /><span>{item.label}</span></label>)}
        </div></fieldset>
        <p className="type-caption mt-ds-md text-muted-foreground">Uses the event date as entered, not the viewer’s timezone. Not a multi-day rental rate.</p>
      </section>

      <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="pricing-waiver-title">
        <p className="type-caption mb-ds-sm text-muted-foreground">03 / DAMAGE POLICY</p>
        <h3 id="pricing-waiver-title" className="type-body flex items-center gap-ds-sm font-bold"><ShieldCheck size={20} aria-hidden="true" />A clearly disclosed damage waiver</h3>
        <div className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2">
          <div className="ds-field sm:col-span-2"><label htmlFor="pricing-waiver-mode" className="ds-field-label">Waiver policy</label><select id="pricing-waiver-mode" value={policy.waiverMode} onChange={event => patch({ waiverMode: event.target.value as RentalChargePolicy["waiverMode"] })} className="ds-input min-h-12 w-full"><option value="off">Off · no fee</option><option value="optional">Optional · customer chooses, off by default</option><option value="required">Required · included on every rental quote</option></select></div>
          <div className="ds-field"><label htmlFor="pricing-waiver-type" className="ds-field-label">Calculation</label><select id="pricing-waiver-type" value={policy.waiverType} onChange={event => patch({ waiverType: event.target.value as RentalChargePolicy["waiverType"], waiverValue: 0 })} className="ds-input min-h-12 w-full"><option value="percent">Percentage of adjusted rentals</option><option value="fixed">Flat event fee</option></select></div>
          <div className="ds-field"><label htmlFor="pricing-waiver-value" className="ds-field-label">{policy.waiverType === "percent" ? "Waiver rate (%)" : "Waiver fee ($)"}</label><input id="pricing-waiver-value" type="number" min="0" max={policy.waiverType === "percent" ? 100 : 100000} step="0.01" inputMode="decimal" value={policy.waiverValue} onChange={event => patch({ waiverValue: event.target.valueAsNumber })} className="ds-input min-h-12 w-full" /></div>
          <div className="ds-field sm:col-span-2"><label htmlFor="pricing-waiver-terms" className="ds-field-label">Coverage, exclusions & terms shown to customers</label><textarea id="pricing-waiver-terms" rows={4} maxLength={2000} value={policy.waiverTerms} onChange={event => patch({ waiverTerms: event.target.value })} className="ds-input w-full resize-y" aria-describedby="pricing-waiver-hint" /><p id="pricing-waiver-hint" className="type-caption mt-ds-xs text-muted-foreground">Owner-written terms are required to enable the waiver. A waiver fee is not a refundable security deposit; this app makes no insurance claim.</p></div>
        </div>
      </section>

      <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="pricing-service-title">
        <p className="type-caption mb-ds-sm text-muted-foreground">04 / FULFILLMENT & TAX</p>
        <h3 id="pricing-service-title" className="type-body flex items-center gap-ds-sm font-bold"><Truck size={20} aria-hidden="true" />Delivery & labor, without hidden math</h3>
        <div className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2">
          <div className="ds-field"><label htmlFor="pricing-delivery-fee" className="ds-field-label">Flat delivery fee ($)</label><input id="pricing-delivery-fee" type="number" min="0" max="10000" step="0.01" inputMode="decimal" value={draft.deliveryFee} onChange={event => update("deliveryFee", event.target.valueAsNumber)} className="ds-input min-h-12 w-full" /><p className="type-caption mt-ds-xs text-muted-foreground">Once per delivery event; never added for pickup.</p></div>
          <div className="ds-field"><label htmlFor="pricing-labor-fee" className="ds-field-label">Flat event labor fee ($)</label><input id="pricing-labor-fee" type="number" min="0" max="100000" step="0.01" inputMode="decimal" value={policy.laborFee} onChange={event => patch({ laborFee: event.target.valueAsNumber })} className="ds-input min-h-12 w-full" /><p className="type-caption mt-ds-xs text-muted-foreground">$0 disables labor. Not a per-person or hourly fee.</p></div>
          <div className="ds-field"><label htmlFor="pricing-labor-scope" className="ds-field-label">Apply labor to</label><select id="pricing-labor-scope" value={policy.laborScope} onChange={event => patch({ laborScope: event.target.value as RentalChargePolicy["laborScope"] })} className="ds-input min-h-12 w-full"><option value="delivery">Delivery events only</option><option value="all">Delivery and pickup events</option></select></div>
          <div className="ds-field"><label htmlFor="pricing-tax-rate" className="ds-field-label">Sales tax rate (%)</label><input id="pricing-tax-rate" type="number" min="0" max="20" step="0.0001" inputMode="decimal" value={draft.taxRate} onChange={event => update("taxRate", event.target.valueAsNumber)} className="ds-input min-h-12 w-full" /></div>
        </div>
        <fieldset className="mt-ds-lg border-t border-border pt-ds-lg"><legend className="type-label">Taxable fees</legend><p className="type-body mt-ds-sm text-muted-foreground">Adjusted rentals are taxable. Confirm local requirements with your tax adviser; no jurisdiction rules are inferred.</p>
          <label className="type-body mt-ds-md flex min-h-11 cursor-pointer items-center gap-ds-sm"><input id="pricing-tax-delivery" type="checkbox" checked={policy.taxDelivery} onChange={event => patch({ taxDelivery: event.target.checked })} className="size-5 accent-primary" /><span>Include delivery in taxable amount</span></label>
          <label className="type-body flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={policy.taxLabor} onChange={event => patch({ taxLabor: event.target.checked })} className="size-5 accent-primary" /><span>Include labor in taxable amount</span></label>
          <label className="type-body flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={policy.taxWaiver} onChange={event => patch({ taxWaiver: event.target.checked })} className="size-5 accent-primary" /><span>Include damage waiver in taxable amount</span></label>
        </fieldset>
        <p className="type-caption mt-ds-lg border-t border-border pt-ds-md text-muted-foreground">Charges apply only to nonempty collections. Delivery eligibility and actual access/setup requirements still need studio approval.</p>
      </section>
    </div>
    <aside className="space-y-ds-lg 2xl:sticky 2xl:top-ds-xl"><QuotePreview draft={draft} id="pricing" /><section className="border border-border bg-secondary p-ds-lg"><h3 className="type-label">One calculation, every step</h3><ol className="type-body mt-ds-md list-decimal space-y-ds-sm pl-ds-lg text-muted-foreground"><li>Date-specific unit rates × quantities.</li><li>Weekend adjustment, then rental minimum check.</li><li>Waiver, delivery and labor, each once.</li><li>Tax on the configured taxable amount.</li><li>Payment rules allocated across the full total.</li></ol><p className="type-body mt-ds-md text-muted-foreground">Amounts round to cents. Prepared requests keep their pricing snapshot; settings never silently reprice existing orders.</p></section></aside>
  </div>;
}
