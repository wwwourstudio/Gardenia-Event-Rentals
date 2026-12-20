import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CreditCard, Download, LockKeyhole, ShieldCheck } from "lucide-react";
import { money, useRentals } from "../lib/rental-store";

export function StripeSetupPanel() {
  const { settings, products, orders } = useRentals();
  const [downloaded, setDownloaded] = useState(false);
  const approved = orders.filter(order => !order.sample && order.paymentLink && order.logisticsApproved).length;
  const handoff = () => {
    const brief = [
      "GARDENIA EVENT DECOR — SECURE RESERVATION INTEGRATION BRIEF",
      "Status: NOT CONNECTED. This static Vite application cannot host Stripe secret keys, Payment Intent creation, or webhook handlers.",
      "",
      "CURRENT PAYMENT PREFERENCES (browser-local; migrate to owner-protected storage)",
      JSON.stringify({ studioDefault: { type: settings.depositType, value: settings.depositValue }, categories: settings.categoryPayments ?? {}, products: products.filter(product => product.paymentRule).map(product => ({ id: product.id, rule: product.paymentRule })), dispatchOriginConfirmed: !!settings.originConfirmed }, null, 2),
      "",
      "1. AUTHENTICATION & DATA",
      "Deploy an external authenticated booking service. Enforce owner roles on inventory, prices, payment rules, templates and all settings. Keep database row-level access rules and allowed-origin restrictions ON. A public form is not authorization and a browser-local order is not a trusted record.",
      "2. SERVER-SIDE QUOTE & ELIGIBILITY",
      "Accept product IDs, whole quantities, event date, fulfillment method and validated venue details. Load authoritative prices, date rules, inventory blocks and deposit rules. Recompute taxes and configured charges in integer cents. Validate the 25-mile delivery limit against the owner-confirmed dispatch origin, or validate pickup eligibility. Never trust client totals, paid values or eligibility flags.",
      "3. ATOMIC HOLD & DEPOSIT",
      "In one transaction create an expiring shared inventory hold and an immutable quote version. Rule precedence: product, category, studio. Match the app’s exact fixed-per-line and proportional percentage semantics. Clamp the deposit to total, subtract only independently verified prior payments, reject zero/invalid amounts. Revalidate immediately before payment. Never allow two concurrent checkouts to reserve the same stock.",
      "4. STRIPE-HOSTED PAYMENT",
      "Create the exact-amount Stripe-hosted Checkout Session server-side with its Payment Intent and order/hold/quote metadata. Use server-held secrets only, idempotency keys and the customer email. Store the Stripe IDs. Return only the hosted checkout URL to the browser. Expire the session and release the hold together. An in-app Payment Element or client-secret flow is not supported in this static app.",
      "5. WEBHOOK CONFIRMATION",
      "Verify the Stripe-Signature against the raw request body using a server-held webhook secret. Deduplicate event IDs and process transactionally. For synchronous and delayed methods, confirm only after independently verified paid/succeeded status, exact amount/currency, matching order/hold/quote and correct Stripe account. Handle failed, canceled, expired, refunded and disputed payments. Release or reconcile holds safely; payments arriving after hold expiry need manual review/refund, never silent overbooking. Never confirm based on a success URL.",
      "6. RECEIPTS & EMAIL",
      "After durable webhook confirmation, commit inventory, record payment and remaining balance, then enqueue one booking email using a verified sender. Fetch the official Stripe Charge receipt_url, or hosted invoice/PDF, and expose it only to authorized customers/owners. Enable Stripe successful-payment receipt emails. Keep refunds and receipt status synchronized. Browser inquiry notifications must never issue booking confirmations or payment receipts.",
      "7. CUSTOMER RETURN & OWNER CALENDAR",
      "The return page must fetch the authorized reservation state from the booking service and show processing/confirmed/failed accurately, with retry and contact paths. Make the shared calendar use the same booking source as checkout, with audit logs and authenticated status edits. Do not use this browser’s local storage as the authoritative calendar.",
      "8. ACCEPTANCE TESTS",
      "Test product/category/studio deposit rules, fixed deposits, rounding, full payment, duplicate clicks, webhook retries/out-of-order events, delayed payments, expired holds, concurrent stock claims, delivery outside 25 miles, pickup, refunds, unauthorized edits and email failures. Verify actual receipts and live-mode account configuration before launch.",
      "",
      "NEXT INPUT NEEDED: a deployed, documented booking provider and its public configuration or hosted checkout URL. Never share secret keys here. Keep authentication, row-level access rules, spam protection and allowed origins enabled before real customer data is used."
    ].join("\n\n");
    const url = URL.createObjectURL(new Blob([brief], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gardenia-stripe-integration-brief.txt"; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setDownloaded(true);
  };
  return <div className="space-y-ds-xl py-ds-lg">
    <div className="grid items-start gap-ds-xl xl:grid-cols-[1.15fr_0.85fr]">
      <section>
        <p className="type-caption mb-ds-sm text-muted-foreground">PAYMENT OPERATIONS</p><h3 className="type-label flex items-center gap-ds-sm"><CreditCard size={20} />Stripe-hosted payments. Clear boundaries.</h3>
        <p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Collect the owner-defined reservation minimum with a real, exact-amount hosted invoice. Automatic Payment Intents, deposits and webhook-confirmed bookings need an external booking backend that has not been connected.</p>
        <dl className="mt-ds-xl grid grid-cols-2 border-l border-t border-border">
          <div className="border-b border-r border-border p-ds-lg"><dt className="type-caption text-muted-foreground">Studio minimum</dt><dd className="type-label mt-ds-sm">{settings.depositType === "percent" ? `${settings.depositValue}% of event total` : `${money(settings.depositValue)} per quote`}</dd></div>
          <div className="border-b border-r border-border p-ds-lg"><dt className="type-caption text-muted-foreground">Approved non-sample invoice links</dt><dd className="type-label mt-ds-sm">{approved}</dd></div>
        </dl>
        <p className="type-caption mt-ds-md text-muted-foreground">Product rules override category rules, then studio defaults. Minimums never exceed the event total. Configure these rules below; final amounts require independent studio verification.</p>
        <div className="mt-ds-xl flex flex-wrap gap-ds-md"><Link to="/dashboard/orders" className="ds-button ds-button-primary min-h-12 gap-ds-sm">Manage hosted invoices <ArrowUpRight size={16} /></Link><a href="https://dashboard.stripe.com/" target="_blank" rel="noopener noreferrer" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Open Stripe <ArrowUpRight size={16} /></a></div>
      </section>
      <aside className="border border-border bg-secondary p-ds-lg md:p-ds-xl"><LockKeyhole size={25} strokeWidth={1.2} /><h3 className="type-label mt-ds-lg">Automatic reservation is not connected</h3><p className="type-body mt-ds-md text-muted-foreground">This app is static and browser-local. It cannot safely create charges, hold shared inventory or receive webhooks. No card form or simulated payment is shown.</p><ul className="type-caption mt-ds-lg space-y-ds-md text-muted-foreground"><li>Payment Intent creation: requires external server</li><li>Webhook verification: requires external server</li><li>Shared stock holds: requires protected database</li><li>Receipts: issued by Stripe, never invented here</li></ul></aside>
    </div>
    <section className="border border-border p-ds-lg md:p-ds-xl"><h3 className="type-label">A safe reservation, in four steps</h3><ol className="mt-ds-lg grid gap-ds-lg md:grid-cols-2 2xl:grid-cols-4"><li className="border-t border-border pt-ds-md"><span className="type-caption text-muted-foreground">01 / VERIFY</span><p className="type-label mt-ds-sm">Check the event</p><p className="type-caption mt-ds-sm text-muted-foreground">Independently approve stock, date, pricing and pickup or delivery within 25 miles of your confirmed dispatch origin.</p></li><li className="border-t border-border pt-ds-md"><span className="type-caption text-muted-foreground">02 / INVOICE</span><p className="type-label mt-ds-sm">Invoice the exact minimum</p><p className="type-caption mt-ds-sm text-muted-foreground">Create an order-specific Stripe invoice. Add the request reference and paste the public hosted URL and verified amount in Reservations.</p></li><li className="border-t border-border pt-ds-md"><span className="type-caption text-muted-foreground">03 / RECONCILE</span><p className="type-label mt-ds-sm">Verify, then reserve</p><p className="type-caption mt-ds-sm text-muted-foreground">Verify the payment in Stripe before recording it. A checkout return is not proof of payment. Retire paid or obsolete reusable Payment Links.</p></li><li className="border-t border-border pt-ds-md"><span className="type-caption text-muted-foreground">04 / RECEIPT</span><p className="type-label mt-ds-sm">Let Stripe issue the receipt</p><p className="type-caption mt-ds-sm text-muted-foreground">Collect the customer email in Stripe and enable successful-payment emails. Attach the official Stripe receipt link after independently verifying payment.</p></li></ol></section>
    <section className="flex flex-wrap items-start justify-between gap-ds-xl border border-border bg-primary p-ds-lg text-primary-foreground md:p-ds-xl">
      <div className="max-w-3xl"><h3 className="type-label flex items-center gap-ds-sm"><ShieldCheck size={19} />Ready for an external booking service</h3><p className="type-body mt-ds-md text-primary-foreground/80">The integration brief covers server-calculated deposits, atomic holds, idempotent Payment Intents, verified webhooks and official receipts. Connect a deployed service before enabling automatic reservations.</p><p className="type-caption mt-ds-md text-primary-foreground/80">Keep owner authentication, database access rules and allowed origins enabled. Share only public configuration or hosted links, never secret keys.</p></div>
      <button type="button" onClick={handoff} className="ds-button ds-button-secondary min-h-12 gap-ds-sm border-primary-foreground text-primary-foreground"><Download size={16} />Download integration brief</button>
      {downloaded && <p role="status" className="type-caption w-full text-primary-foreground/80">Integration brief prepared for download. No backend connection or payment has been created.</p>}
    </section>
  </div>;
}
