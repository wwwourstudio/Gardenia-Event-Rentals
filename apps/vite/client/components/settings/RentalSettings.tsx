import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, CircleHelp, CreditCard, Eye, Info, MapPin, Package, Percent, Search, ShieldCheck, Truck } from "lucide-react";
import { money, useRentals, type Settings } from "../../lib/rental-store";
import { calculateRentalQuote } from "../../lib/quote";
import { validateRentalSettings } from "../../lib/studio-preferences";
import { DeliveryConnectionTest } from "./DeliveryConnectionTest";
import { PricingBreakdown } from "../PricingBreakdown";
import { defaultChargePolicy } from "../../lib/rental-charge-policy";

export type SettingsUpdate = <K extends keyof Settings>(key: K, value: Settings[K]) => void;

export function PaymentSettings({ draft, update, invalidCategory }: { draft: Settings; update: SettingsUpdate; invalidCategory?: string }) {
  const { products, categories } = useRentals();
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [customOnly, setCustomOnly] = useState(false);
  const categoryNames = Array.from(new Set([...categories, ...products.map(product => product.category), ...Object.keys(draft.categoryPayments ?? {})]));
  const visible = categoryNames.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()) && (!customOnly || !!draft.categoryPayments?.[name]));
  const ruleCount = Object.keys(draft.categoryPayments ?? {}).length;
  useEffect(() => {
    if (!invalidCategory) return;
    setEditing(invalidCategory); setQuery(""); setCustomOnly(false);
    const timer = window.setTimeout(() => document.getElementById(`category-value-${encodeURIComponent(invalidCategory)}`)?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, [invalidCategory]);
  return <div className="grid items-start gap-ds-lg 2xl:grid-cols-[minmax(0,1fr)_320px]">
    <div className="min-w-0 space-y-ds-lg">
      <section className="border border-border bg-card" aria-labelledby="default-payment-title">
        <div className="flex items-start gap-ds-md border-b border-border p-ds-lg lg:p-ds-xl"><span className="type-label flex size-10 shrink-0 items-center justify-center border border-border bg-muted/40 text-muted-foreground">01</span><div><h3 id="default-payment-title" className="type-body font-bold">Your studio default</h3><p className="type-caption mt-ds-xs text-muted-foreground">The starting rule for every rental estimate.</p></div></div>
        <div className="p-ds-lg lg:p-ds-xl">
          <fieldset className="min-w-0"><legend className="type-label mb-ds-md">How much is required to reserve?</legend>
            <div className="ds-radio-group grid gap-ds-md sm:grid-cols-2">
              <label data-selected={draft.depositType === "percent"} className="ds-radio relative cursor-pointer items-start gap-ds-sm border border-border bg-background p-ds-lg data-[selected=true]:border-primary data-[selected=true]:bg-accent/40">
                <input type="radio" name="deposit-type" value="percent" checked={draft.depositType === "percent"} onChange={() => { update("depositType", "percent"); update("depositValue", 0); }} /><span><Percent size={21} strokeWidth={1.3} className="mb-ds-md" aria-hidden="true" /><span className="type-label block">Percentage of total</span><span className="type-caption mt-ds-xs block text-muted-foreground">A share of the full event estimate, including tax and delivery.</span></span>
              </label>
              <label data-selected={draft.depositType === "fixed"} className="ds-radio relative cursor-pointer items-start gap-ds-sm border border-border bg-background p-ds-lg data-[selected=true]:border-primary data-[selected=true]:bg-accent/40">
                <input type="radio" name="deposit-type" value="fixed" checked={draft.depositType === "fixed"} onChange={() => { update("depositType", "fixed"); update("depositValue", 0); }} /><span><CreditCard size={21} strokeWidth={1.3} className="mb-ds-md" aria-hidden="true" /><span className="type-label block">Fixed minimum</span><span className="type-caption mt-ds-xs block text-muted-foreground">One amount per quote, capped at the full event total.</span></span>
              </label>
            </div>
          </fieldset>
          <div className="mt-ds-xl grid items-start gap-ds-lg sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="ds-field"><label htmlFor="deposit-value" className="ds-field-label">{draft.depositType === "percent" ? "Reservation deposit (%)" : "Reservation minimum ($)"}</label><input id="deposit-value" type="number" inputMode="decimal" min="0" max={draft.depositType === "percent" ? 100 : 100000} step="0.01" value={draft.depositValue || ""} onChange={event => update("depositValue", Number(event.target.value))} className="ds-input min-h-12 w-full" placeholder={draft.depositType === "percent" ? "Enter percentage" : "Enter amount"} aria-describedby="deposit-hint" /><p id="deposit-hint" className="type-caption mt-ds-xs text-muted-foreground">{draft.depositType === "percent" ? "Up to 100%. Leave blank or enter zero to mark the minimum as unconfigured." : "Up to $100,000. Leave blank or enter zero to mark the minimum as unconfigured."}</p></div>
            <div className="border-l border-border pl-ds-lg"><p className="type-label">See it before you save</p><p className="type-caption mt-ds-sm text-muted-foreground">The preview uses actual pieces in your current rental bag, including product and category exceptions. No sample prices are added.</p></div>
          </div>
        </div>
        <p className="type-caption flex items-start gap-ds-sm border-t border-border bg-muted/30 px-ds-lg py-ds-md text-muted-foreground lg:px-ds-xl"><ShieldCheck size={17} className="shrink-0" aria-hidden="true" />This calculates a payment minimum. It does not take payment or confirm a reservation.</p>
      </section>
      <section className="border border-border bg-card" aria-labelledby="category-payment-title">
        <div className="flex flex-wrap items-start justify-between gap-ds-md border-b border-border p-ds-lg lg:p-ds-xl"><div className="flex items-start gap-ds-md"><span className="type-label flex size-10 shrink-0 items-center justify-center border border-border bg-muted/40 text-muted-foreground">02</span><div><h3 id="category-payment-title" className="type-body font-bold">Category exceptions</h3><p className="type-caption mt-ds-xs text-muted-foreground">Use your default, or give a collection its own rule.</p></div></div><span className="type-caption border border-border bg-muted/40 px-ds-sm py-ds-xs text-muted-foreground">{`${ruleCount} custom ${ruleCount === 1 ? "rule" : "rules"}`}</span></div>
        <div className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border px-ds-lg py-ds-md lg:px-ds-xl"><div className="ds-field relative min-w-0 flex-1"><label className="sr-only" htmlFor="category-rule-search">Find a category</label><Search size={15} className="pointer-events-none absolute left-ds-sm top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input id="category-rule-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a category" className="ds-input min-h-11 w-full pl-ds-xl" /></div><label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm text-muted-foreground"><input type="checkbox" checked={customOnly} onChange={event => setCustomOnly(event.target.checked)} className="size-4 accent-primary" />Custom rules only</label></div>
        <ul className="divide-y divide-border">
          {visible.map((name, index) => {
            const rule = draft.categoryPayments?.[name];
            const expanded = editing === name;
            const fieldKey = encodeURIComponent(name);
            const change = (next: typeof rule) => { const values = { ...draft.categoryPayments }; if (next) values[name] = next; else delete values[name]; update("categoryPayments", values); };
            return <li key={name} data-category={name} className="category-payment-row bg-card">
              <button type="button" aria-expanded={expanded} aria-controls={`category-rule-${fieldKey}`} onClick={() => setEditing(expanded ? null : name)} className="flex min-h-16 w-full flex-wrap items-center gap-ds-md px-ds-lg py-ds-lg text-left hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring lg:px-ds-xl"><Package size={18} strokeWidth={1.4} className="shrink-0 text-muted-foreground" aria-hidden="true" /><span className="type-label min-w-0 flex-1">{name}</span><span data-custom={!!rule} className="type-caption border border-transparent px-ds-sm py-ds-xs text-muted-foreground data-[custom=true]:border-border data-[custom=true]:bg-accent data-[custom=true]:text-accent-foreground">{rule ? rule.value > 0 ? rule.type === "percent" ? `${rule.value}% deposit` : `${money(rule.value)} / line` : "Set amount" : "Studio default"}</span><ChevronDown size={16} data-expanded={expanded} className="shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none data-[expanded=true]:rotate-180" aria-hidden="true" /></button>
              <div id={`category-rule-${fieldKey}`} hidden={!expanded} className="border-t border-border bg-muted/30 p-ds-lg lg:px-ds-xl">
                <div className="grid gap-ds-md sm:grid-cols-2"><div className="ds-field"><label htmlFor={`category-type-${fieldKey}`} className="ds-field-label">Payment rule</label><select id={`category-type-${fieldKey}`} className="ds-input min-h-12 w-full" value={rule?.type ?? "inherit"} onChange={event => change(event.target.value === "inherit" ? undefined : { type: event.target.value as "percent" | "fixed", value: 0 })}><option value="inherit">Use studio default</option><option value="percent">Percentage deposit</option><option value="fixed">Fixed minimum per product line</option></select></div>{rule && <div className="ds-field"><label htmlFor={`category-value-${fieldKey}`} className="ds-field-label">{rule.type === "percent" ? "Deposit (%)" : "Minimum per product line ($)"}</label><input id={`category-value-${fieldKey}`} type="number" inputMode="decimal" min="0.01" max={rule.type === "percent" ? 100 : 100000} step="0.01" className="ds-input min-h-12 w-full" value={rule.value || ""} placeholder="Enter amount" aria-invalid={invalidCategory === name || undefined} onChange={event => change({ ...rule, value: Number(event.target.value) })} /></div>}</div>
                <p className="type-caption mt-ds-md text-muted-foreground">A fixed category minimum applies once per product line, not per unit. Percentage rules include proportional tax and delivery.</p>{rule && <button type="button" onClick={() => change(undefined)} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">Remove exception & use studio default</button>}
              </div>
            </li>;
          })}
        </ul>
        {!visible.length && <div className="p-ds-xl text-center"><p className="type-label">No categories match</p><p className="type-caption mt-ds-sm text-muted-foreground">Clear your search or show all category rules.</p><button type="button" onClick={() => { setQuery(""); setCustomOnly(false); }} className="ds-button ds-button-secondary mt-ds-lg min-h-11">Clear filters</button></div>}
        <div className="border-t border-border bg-muted/30 px-ds-lg py-ds-lg lg:px-ds-xl"><h4 className="type-label flex items-center gap-ds-sm"><Info size={16} aria-hidden="true" />Which payment rule wins?</h4><ol className="type-caption mt-ds-md flex flex-wrap items-center gap-ds-sm text-muted-foreground"><li className="border border-border bg-background px-ds-sm py-ds-xs">1. Product rule</li><li className="border border-border bg-background px-ds-sm py-ds-xs">2. Category exception</li><li className="border border-border bg-background px-ds-sm py-ds-xs">3. Studio default</li></ol></div>
      </section>
    </div>
    <aside className="space-y-ds-lg 2xl:sticky 2xl:top-ds-xl">
      <QuotePreview draft={draft} id="payment" />
      <div className="border border-border bg-card p-ds-lg"><CircleHelp size={21} strokeWidth={1.5} className="text-muted-foreground" aria-hidden="true" /><h3 className="type-label mt-ds-md">A special rule for one piece?</h3><p className="type-caption mt-ds-sm text-muted-foreground">Product-level payment rules take priority over the settings here.</p><Link to="/dashboard/products" className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open product inventory <ArrowRight size={15} aria-hidden="true" /></Link></div>
    </aside>
  </div>;
}

export function QuotePreview({ draft, id = "default" }: { draft: Settings; id?: string }) {
  const { cart, products, eventDate, eventPlan } = useRentals();
  const [previewDate, setPreviewDate] = useState(eventDate);
  const [fulfillment, setFulfillment] = useState(eventPlan.fulfillment);
  const [waiver, setWaiver] = useState(eventPlan.damageWaiver === true);
  const lines = cart.filter(line => products.some(product => product.id === line.productId && product.active));
  const invalid = validateRentalSettings(draft);
  const quote = calculateRentalQuote(lines, products, draft, fulfillment, previewDate, waiver);
  const policy = draft.pricing ?? defaultChargePolicy();
  return <section className="overflow-hidden border border-border bg-card" aria-labelledby={`quote-preview-title-${id}`}>
    <div className="bg-primary p-ds-lg text-primary-foreground"><p className="type-caption flex items-center justify-between gap-ds-sm text-primary-foreground/70"><span>DRAFT PRICING PREVIEW</span><Eye size={17} aria-hidden="true" /></p><h3 id={`quote-preview-title-${id}`} className="type-body mt-ds-lg font-bold text-primary-foreground">Your current rental bag</h3><p className="type-caption mt-ds-xs text-primary-foreground/70">Actual pieces and draft rules. Nothing is reserved.</p></div>
    <div className="p-ds-lg">
      {!lines.length ? <><p className="type-body text-muted-foreground">Add inventory pieces to your rental bag to preview pricing. No example amounts or products are inserted.</p><Link to="/rentals" className="ds-button ds-button-secondary mt-ds-lg min-h-11 w-full">Browse rentals</Link></> : invalid ? <p className="type-caption border border-border bg-warning p-ds-md text-warning-foreground">{invalid.message}</p> : <>
        <div className="ds-field"><label htmlFor={`pricing-preview-date-${id}`} className="ds-field-label">Scenario event date</label><input id={`pricing-preview-date-${id}`} type="date" value={previewDate} onChange={event => setPreviewDate(event.target.value)} className="ds-input min-h-12 w-full" /></div>
        <div className="ds-field mt-ds-md"><label htmlFor={`pricing-preview-fulfillment-${id}`} className="ds-field-label">Scenario fulfillment</label><select id={`pricing-preview-fulfillment-${id}`} value={fulfillment} onChange={event => setFulfillment(event.target.value as typeof fulfillment)} className="ds-input min-h-12 w-full"><option value="delivery">Delivery</option><option value="pickup">Pickup</option></select></div>
        {policy.waiverMode === "optional" && <label className="type-body mt-ds-md flex min-h-11 items-center gap-ds-sm"><input type="checkbox" checked={waiver} onChange={event => setWaiver(event.target.checked)} className="size-5 accent-primary" /><span>Include optional waiver in scenario</span></label>}
        <p className="type-caption mt-ds-md text-muted-foreground">Scenario controls do not change the customer’s event details or rental bag.</p>
        <div className="mt-ds-lg border-y border-border py-ds-lg"><PricingBreakdown quote={quote} compact showPayment /></div>
        <ul className="mt-ds-md space-y-ds-sm">{quote.paymentLines.map((line, index) => <li key={line.productId} className={line.className}><p className="type-caption">{line.name}</p><p className="type-caption text-muted-foreground">{`${line.source} · ${line.label}`}</p></li>)}</ul>
      </>}
      <p className="type-caption mt-ds-lg border-t border-border pt-ds-md text-muted-foreground">Includes product and category rules. Saved changes affect new estimates in this browser; existing orders are unchanged. Eligibility and stock still need review.</p>
    </div>
  </section>;
}

export function DeliverySettings({ draft, update }: { draft: Settings; update: SettingsUpdate }) {
  return <div className="grid items-start gap-ds-lg 2xl:grid-cols-[minmax(0,1fr)_320px]">
    <div className="min-w-0 space-y-ds-lg">
      <section className="border border-border bg-card" aria-labelledby="delivery-area-title">
        <div className="flex items-start gap-ds-md border-b border-border p-ds-lg lg:p-ds-xl"><span className="type-label flex size-10 shrink-0 items-center justify-center border border-border bg-muted/40 text-muted-foreground">01</span><div><h3 id="delivery-area-title" className="type-body font-bold">Where your pieces travel</h3><p className="type-caption mt-ds-xs text-muted-foreground">Start with the address your rentals leave from.</p></div></div>
        <div className="p-ds-lg lg:p-ds-xl"><div className="flex items-start gap-ds-md border border-border bg-secondary/60 p-ds-lg"><MapPin size={24} strokeWidth={1.3} className="shrink-0" aria-hidden="true" /><div className="flex-1"><h4 className="type-label">Local delivery · 25 miles</h4><p className="type-caption mt-ds-xs text-muted-foreground">Measured from the dispatch origin below, not necessarily your public contact address.</p></div></div>
          <div className="ds-field mt-ds-xl"><label htmlFor="delivery-origin" className="ds-field-label">Dispatch origin address</label><input id="delivery-origin" value={draft.deliveryOrigin ?? ""} onChange={event => { update("deliveryOrigin", event.target.value); update("originConfirmed", false); }} className="ds-input min-h-12 w-full" placeholder="Street address, city, state and ZIP" autoComplete="street-address" aria-describedby="origin-address-hint" /><p id="origin-address-hint" className="type-caption mt-ds-xs text-muted-foreground">Use the complete, owner-confirmed dispatch address.</p></div>
          <label className="type-body mt-ds-lg flex min-h-11 cursor-pointer items-start gap-ds-md border border-border p-ds-md"><input type="checkbox" checked={!!draft.originConfirmed} onChange={event => update("originConfirmed", event.target.checked)} className="mt-ds-xs size-4 shrink-0 accent-primary" /><span>I confirm this dispatch address and the 25-mile service radius.</span></label>
          <p data-ready={!!draft.originConfirmed && !!draft.deliveryOrigin} className="type-caption mt-ds-md flex items-start gap-ds-sm text-warning-foreground data-[ready=true]:text-success-foreground"><Info size={16} className="shrink-0" aria-hidden="true" /><span>{draft.originConfirmed && draft.deliveryOrigin ? "Owner confirmation recorded in this draft. Save to apply it." : "Delivery checks need a saved, confirmed origin."}</span></p>
        </div>
      </section>
      <section className="border border-border bg-card" aria-labelledby="estimated-charges-title"><div className="flex items-start gap-ds-md border-b border-border p-ds-lg lg:p-ds-xl"><span className="type-label flex size-10 shrink-0 items-center justify-center border border-border bg-muted/40 text-muted-foreground">02</span><div><h3 id="estimated-charges-title" className="type-body font-bold">Make the estimate transparent</h3><p className="type-caption mt-ds-xs text-muted-foreground">Owner-set charges used in customer estimates.</p></div></div><div className="p-ds-lg lg:p-ds-xl"><div className="grid gap-ds-lg sm:grid-cols-2"><div className="ds-field"><label htmlFor="delivery-fee" className="ds-field-label">Local delivery estimate ($)</label><input id="delivery-fee" type="number" inputMode="decimal" min="0" max="10000" step="0.01" value={draft.deliveryFee} onChange={event => update("deliveryFee", Number(event.target.value))} className="ds-input min-h-12 w-full" aria-describedby="delivery-fee-hint" /><p id="delivery-fee-hint" className="type-caption mt-ds-xs text-muted-foreground">Added once when delivery is selected.</p></div><div className="ds-field"><label htmlFor="tax-rate" className="ds-field-label">Estimated sales tax (%)</label><input id="tax-rate" type="number" inputMode="decimal" min="0" max="20" step="0.01" value={draft.taxRate} onChange={event => update("taxRate", Number(event.target.value))} className="ds-input min-h-12 w-full" aria-describedby="tax-rate-hint" /><p id="tax-rate-hint" className="type-caption mt-ds-xs text-muted-foreground">Applied to rental subtotal plus delivery.</p></div></div><p className="type-caption mt-ds-lg flex items-start gap-ds-sm border-t border-border pt-ds-lg text-muted-foreground"><Info size={16} className="shrink-0" aria-hidden="true" />Review actual logistics and applicable taxes before issuing an invoice.</p></div></section>
      <section className="border border-border bg-accent/40 p-ds-lg lg:p-ds-xl"><h3 className="type-label flex items-center gap-ds-sm"><Truck size={18} strokeWidth={1.5} aria-hidden="true" />A boundary, not a delivery guarantee</h3><ul className="type-caption mt-ds-lg list-disc space-y-ds-sm pl-ds-md text-muted-foreground"><li>Changing the dispatch address clears your owner confirmation.</li><li>Address checks do not approve access, delivery timing or inventory.</li><li>Review out-of-area requests with the client before making commitments.</li></ul></section>
    </div>
    <aside className="space-y-ds-lg 2xl:sticky 2xl:top-ds-xl"><DeliveryConnectionTest draft={draft} /><QuotePreview draft={draft} id="delivery" /></aside>
  </div>;
}
