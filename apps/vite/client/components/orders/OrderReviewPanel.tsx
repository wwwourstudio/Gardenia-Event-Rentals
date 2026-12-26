import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Check, CircleAlert, Mail, MapPin, Package, ShieldCheck, X } from "lucide-react";
import { validCheckoutUrl } from "../../lib/delivery";
import { orderStockIssue } from "../../lib/order-workspace";
import { reservationInvoiceReadiness } from "../../lib/reservation-workflow";
import { dateAfter, displayDate, money, useRentals, type Order, type OrderStatus } from "../../lib/rental-store";
import { validStripeReceiptUrl } from "../../lib/stripe-payments";
import { dashboardSaveError, validDashboardDate, validMoney } from "../../lib/use-dashboard-form";
import { PricingBreakdown } from "../PricingBreakdown";
import { confirmAction } from "../ConfirmDialog";

type ReviewTab = "overview" | "payments" | "fulfillment";

export function OrderReviewPanel({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { orders, setOrders, products, blocks, settings } = useRentals();
  const navigate = useNavigate();
  const order = orders.find(item => item.id === orderId);
  const dialog = useRef<HTMLDialogElement>(null);
  const baseline = useRef<Order | null>(null);
  const [tab, setTab] = useState<ReviewTab>("overview");
  const [paid, setPaid] = useState("");
  const [status, setStatus] = useState<OrderStatus>("Pending");
  const [invoice, setInvoice] = useState("");
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState("");
  const [approved, setApproved] = useState(false);
  const [logistics, setLogistics] = useState<NonNullable<Order["logistics"]>>("Unscheduled");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const paidValue = Number(paid);
  const dirty = !!order && (paid === "" || paidValue !== order.paid || status !== order.status || invoice.trim() !== (order.paymentLink || "") || receipt.trim() !== (order.receiptUrl || "") || (amount === "" ? undefined : Number(amount)) !== order.approvedAmount || approved !== !!order.logisticsApproved || logistics !== (order.logistics || "Unscheduled"));
  const stockIssue = order ? orderStockIssue({ ...order, status: "Pending" }, orders, products, blocks) : null;
  const remainingMinimum = order ? Math.max(0, order.deposit - (Number.isFinite(paidValue) ? paidValue : 0)) : 0;
  const pickup = order?.eventDetails?.fulfillment === "pickup";
  const fulfillmentKnown = pickup || order?.eventDetails?.fulfillment === "delivery";
  const hasOrder = !!order;

  useEffect(() => {
    if (!orderId || !order) { dialog.current?.close(); return; }
    baseline.current = order;
    setTab("overview"); setPaid(String(order.paid)); setStatus(order.status); setInvoice(order.paymentLink || ""); setAmount(order.approvedAmount === undefined ? "" : String(order.approvedAmount)); setReceipt(order.receiptUrl || ""); setApproved(!!order.logisticsApproved); setLogistics(order.logistics || "Unscheduled"); setError(""); setSaved(false);
    if (!dialog.current?.open) dialog.current?.showModal();
    const releaseScroll = lockPageScroll();
    return releaseScroll;
  }, [orderId, hasOrder]);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);
  const close = () => {
    if (!dirty) { onClose(); return; }
    void confirmAction({ title: "Discard order changes?", message: "Discard the unsaved changes to this order?", confirmLabel: "Discard changes", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) onClose(); });
  };
  const edited = () => { setSaved(false); setError(""); };
  const fail = (message: string, target?: ReviewTab) => { setError(message); setSaved(false); if (target) setTab(target); };
  const save = async () => {
    if (!order) return;
    const recordingReturn = order.status === "Confirmed" && status === "Confirmed" && ["Delivered", "Collected"].includes(order.logistics ?? "") && logistics === "Returned";
    const needsLogisticsReview = !recordingReturn && (status === "Confirmed" || approved && !order.logisticsApproved);
    if (JSON.stringify(order) !== JSON.stringify(baseline.current)) { fail("This order changed while you were editing. Your draft is still open. Copy your changes, then close and reopen the latest record before saving."); return; }
    if (!paid.trim() || !validMoney(paidValue) || paidValue > order.total) { fail("Verified payments must be an amount in dollars and cents between zero and the order total.", "payments"); return; }
    if (receipt.trim() && (order.sample || paidValue <= 0 || !validStripeReceiptUrl(receipt.trim()))) { fail("Use an official HTTPS pay.stripe.com/receipts/ link for an independently verified payment. A receipt requires a positive recorded payment.", "payments"); return; }
    if (invoice.trim() && (!validCheckoutUrl(invoice.trim()) || remainingMinimum > 0 && (!amount || !Number.isFinite(Number(amount)) || Math.abs(Number(amount) - remainingMinimum) > 0.005))) { fail(`Use a supported HTTPS hosted invoice and verify its exact amount of ${money(remainingMinimum)}, the remaining reservation minimum.`, "payments"); return; }
    if (amount && !validMoney(Number(amount))) { fail("The verified invoice amount must be a non-negative amount in dollars and cents.", "payments"); return; }
    if (needsLogisticsReview && !validDashboardDate(order.date)) { fail("Confirm a valid event date before approving logistics or confirming this booking.", "overview"); return; }
    if (!fulfillmentKnown && (approved && !order.logisticsApproved || status === "Confirmed" && order.status !== "Confirmed")) { fail("Confirm whether the client requested pickup or delivery. Review the original quote or prepare a revised request before approving logistics.", "fulfillment"); return; }
    if (approved && needsLogisticsReview && fulfillmentKnown && !pickup && (!settings.originConfirmed || !settings.deliveryOrigin)) { fail("Confirm the delivery dispatch origin in studio settings before approving delivery eligibility.", "fulfillment"); return; }
    if (needsLogisticsReview && stockIssue) { fail(`Resolve the inventory issue before approving or confirming: ${stockIssue}`, "overview"); return; }
    if (status === "Confirmed" && paidValue + 0.005 < order.deposit) { fail("Verify and record the required minimum payment before confirming this booking.", "payments"); return; }
    if (status === "Confirmed" && !approved) { fail("Independently verify and approve delivery or pickup eligibility before confirming this booking.", "fulfillment"); return; }
    if (status === "Confirmed" && order.status !== "Confirmed" && order.date < dateAfter(0)) { fail("A past event cannot become a new confirmed reservation.", "overview"); return; }
    if (status === "Completed" && paidValue + 0.005 < order.total) { fail("Record the full event balance before marking this booking completed.", "payments"); return; }
    if ((paidValue !== order.paid || receipt.trim() && receipt.trim() !== (order.receiptUrl || "")) && !(await confirmAction({ title: "Save verified payment record?", message: "Only record independently verified payments. Confirm in your provider that the customer, amount, receipt, and event reference match this booking. Save this manually verified record?", confirmLabel: "Save record" }))) return;
    if (status === "Cancelled" && order.status !== "Cancelled" && !(await confirmAction({ title: "Cancel this booking?", message: "Cancel this booking? Undispatched reservations may be released; dispatched goods remain protected until returned. This does not refund payments or notify the client. Arrange those separately.", confirmLabel: "Cancel booking", destructive: true }))) return;
    const updated: Order = { ...order, paid: paidValue, status, paymentLink: invoice.trim(), approvedAmount: amount === "" ? undefined : Number(amount), receiptUrl: receipt.trim() || undefined, logisticsApproved: approved, logistics };
    try {
      setOrders(previous => {
        const latest = previous.find(item => item.id === order.id);
        if (!latest || JSON.stringify(latest) !== JSON.stringify(baseline.current)) throw new Error("This order changed or was removed in another tab. Your draft is retained; reopen the latest record before saving.");
        const conflict = needsLogisticsReview ? orderStockIssue({ ...updated, status: "Pending" }, previous, products, blocks) : null;
        if (conflict) throw new Error(`Availability changed. Resolve this conflict before saving: ${conflict}`);
        return previous.map(item => item.id === order.id ? updated : item);
      });
      baseline.current = updated;
      setError(""); setSaved(true);
    } catch (failure) { fail(dashboardSaveError(failure)); }
  };
  const tabKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault(); tabs[next]?.focus(); tabs[next]?.click();
  };
  const confirmationEmail = order && order.email && fulfillmentKnown ? `mailto:${encodeURIComponent(order.email.trim())}?subject=${encodeURIComponent(`Gardenia booking confirmation · ${order.id}`)}&body=${encodeURIComponent([`Hello ${order.customer},`, "", "Gardenia has reviewed your event and recorded your booking as confirmed.", `Reference: ${order.id}`, `Event: ${displayDate(order.date)}`, `Venue: ${order.address}`, `Fulfillment: ${pickup ? "Pickup" : "Delivery"}`, "", ...order.lines.map(line => `${line.quantity} × ${products.find(product => product.id === line.productId)?.name || line.productId}`), "", `Event total: ${money(order.total)}`, `Payment recorded by studio: ${money(order.paid)}`, `Remaining balance: ${money(Math.max(0, order.total - order.paid))}`, "", "Please refer to your signed rental agreement for collection, return and balance payment terms. Your official receipt is issued separately by your payment provider.", "", "Gardenia Event Decor"].join("\n"))}` : "";
  const invoiceReady = !!order && fulfillmentKnown && !dirty && reservationInvoiceReadiness(order, settings, !stockIssue).ready;
  const invoiceEmail = invoiceReady && order && order.email ? `mailto:${encodeURIComponent(order.email.trim())}?subject=${encodeURIComponent(`Gardenia reservation minimum · ${order.id}`)}&body=${encodeURIComponent(`Hello ${order.customer},\n\nPlease review your Gardenia invoice for ${displayDate(order.date)}.\nEvent total: ${money(order.total)}\nRemaining minimum: ${money(Math.max(0, order.deposit - order.paid))}\n\nSecure invoice: ${order.paymentLink || ""}\n\nPlease check the amount and event details before payment. Your date is confirmed only after Gardenia verifies payment and inventory.\n\nGardenia Event Decor`)}` : "";

  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }} aria-labelledby="order-review-title" className="owner-booking-review fixed inset-y-0 left-auto right-0 m-0 ml-auto h-dvh max-h-dvh w-full max-w-6xl max-sm:max-w-full border-l border-border bg-background p-0 font-body text-foreground backdrop:bg-primary/60">
    {order && <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 border-b border-border px-ds-lg pt-ds-lg sm:px-ds-xl">
        <div className="flex items-start justify-between gap-ds-lg"><div className="min-w-0"><p className="type-caption text-muted-foreground">{`${order.id} · Booking details`}</p><h2 id="order-review-title" className="type-label mt-ds-sm break-words text-2xl lg:text-3xl">{order.customer || "Unnamed client"}</h2><p className="type-caption mt-ds-md text-muted-foreground">{`Requested ${displayDate(order.created.slice(0, 10))} · Saved in this browser`}</p></div><button type="button" onClick={close} aria-label="Close booking review" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><X size={20} aria-hidden="true" /></button></div>
        <div className="ds-tabs mt-ds-lg"><div role="tablist" aria-label="Booking details" onKeyDown={tabKeys} className="ds-tab-list overflow-x-auto whitespace-nowrap">
          <button type="button" role="tab" id="order-review-tab-overview" aria-controls="order-review-content" aria-selected={tab === "overview"} tabIndex={tab === "overview" ? 0 : -1} onClick={() => setTab("overview")} className="ds-tab min-h-12 shrink-0">Event & collection</button>
          <button type="button" role="tab" id="order-review-tab-payments" aria-controls="order-review-content" aria-selected={tab === "payments"} tabIndex={tab === "payments" ? 0 : -1} onClick={() => setTab("payments")} className="ds-tab min-h-12 shrink-0">Payments & invoice</button>
          <button type="button" role="tab" id="order-review-tab-fulfillment" aria-controls="order-review-content" aria-selected={tab === "fulfillment"} tabIndex={tab === "fulfillment" ? 0 : -1} onClick={() => setTab("fulfillment")} className="ds-tab min-h-12 shrink-0">Fulfillment</button>
        </div></div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="owner-booking-review-grid grid items-start gap-ds-xl p-ds-lg sm:p-ds-xl lg:grid-cols-[minmax(0,1fr)_300px]">
          <div id="order-review-content" role="tabpanel" aria-labelledby={`order-review-tab-${tab}`} tabIndex={0} className="ds-tab-panel min-w-0 text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            {tab === "overview" && <div className="space-y-ds-xl">
              <section aria-labelledby="review-event-title"><h3 id="review-event-title" className="type-body mb-ds-md font-bold">The occasion</h3><div className="space-y-ds-md border border-border p-ds-lg"><p className="type-label flex items-center gap-ds-sm"><CalendarDays size={17} aria-hidden="true" /><time dateTime={order.date}>{displayDate(order.date)}</time></p><p className="type-body flex items-start gap-ds-sm text-muted-foreground"><MapPin size={17} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>{order.address || "Venue has not been provided."}</span></p><p className="type-caption text-muted-foreground">{pickup ? "Client pickup requested" : order.eventDetails?.fulfillment === "delivery" ? "Local delivery requested" : "Fulfillment method needs confirmation"}</p></div></section>
              <section aria-labelledby="review-client-title"><h3 id="review-client-title" className="type-body mb-ds-md font-bold">Client contact</h3><div className="border border-border px-ds-lg py-ds-md">{order.email ? <a href={`mailto:${encodeURIComponent(order.email.trim())}`} className="type-label flex min-h-11 items-center gap-ds-sm break-all underline underline-offset-4"><Mail size={16} className="shrink-0" aria-hidden="true" />{order.email}</a> : <p className="type-label flex min-h-11 items-center gap-ds-sm text-muted-foreground"><Mail size={16} className="shrink-0" aria-hidden="true" />Email not provided</p>}{order.phone && <a href={`tel:${order.phone.replace(/[^+\d]/g, "")}`} className="type-body inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4">{order.phone}</a>}</div></section>
              <section aria-labelledby="review-collection-title"><div className="mb-ds-md flex items-center justify-between gap-ds-sm"><h3 id="review-collection-title" className="type-body font-bold">Rental collection</h3><span className="type-caption text-muted-foreground">{`${order.lines.reduce((sum, line) => sum + line.quantity, 0)} pieces`}</span></div>
                <ul className="divide-y divide-border border-y border-border">{order.lines.map((line, index) => {
                  const product = products.find(item => item.id === line.productId);
                  return <li key={`${line.productId}-${index}`} data-product-id={line.productId} className="flex items-center gap-ds-md py-ds-md"><span className="flex size-11 shrink-0 items-center justify-center bg-muted"><Package size={18} strokeWidth={1.5} aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="type-label">{product?.name || line.productId}</p><p className="type-caption mt-ds-xs text-muted-foreground">{product?.category || "Product no longer in catalog"}</p></div><span className="type-label tabular-nums">{`× ${line.quantity}`}</span></li>;
                })}</ul>
                {!order.lines.length && <p className="type-body border border-border p-ds-lg text-muted-foreground">No rental items are attached to this booking.</p>}
                {(order.status === "Pending" || order.status === "Confirmed") && <p data-issue={!!stockIssue} className="type-caption mt-ds-md flex items-start gap-ds-sm bg-success p-ds-md text-success-foreground data-[issue=true]:bg-warning data-[issue=true]:text-warning-foreground">{stockIssue ? <CircleAlert size={17} className="mt-ds-xs shrink-0" aria-hidden="true" /> : <Check size={17} className="mt-ds-xs shrink-0" aria-hidden="true" />}<span>{stockIssue || "Current inventory covers this request. Stock is checked again when you save a confirmation."}</span></p>}
              </section>
            </div>}
            {tab === "payments" && <div className="space-y-ds-xl">
              {order.pricingSnapshot && <section className="border border-border p-ds-lg" aria-labelledby="review-saved-pricing"><h3 id="review-saved-pricing" className="type-body mb-ds-lg font-bold">Saved quote math</h3><PricingBreakdown quote={order.pricingSnapshot} compact showPayment /><p className="type-caption mt-ds-md text-muted-foreground">Frozen at request preparation. Recording a payment does not recalculate charges.</p></section>}
              <section aria-labelledby="review-payments-title"><h3 id="review-payments-title" className="type-body font-bold">Record a verified payment</h3><p className="type-caption mt-ds-sm text-muted-foreground">Verify the transaction in your payment provider first. This changes your records only; it does not charge the client.</p><div className="ds-field mt-ds-lg"><label htmlFor="review-paid" className="ds-field-label">Total payments received (USD)</label><input id="review-paid" type="number" min="0" max={order.total} step="0.01" value={paid} onChange={event => { setPaid(event.target.value); edited(); }} className="ds-input min-h-12 w-full" /><p className="type-caption text-muted-foreground">Enter the cumulative verified amount, not just the latest payment.</p></div></section>
              <section aria-labelledby="review-invoice-title" className="border border-border bg-secondary/50 p-ds-lg"><h3 id="review-invoice-title" className="type-body font-bold">Hosted reservation invoice</h3><p className="type-caption mt-ds-sm text-muted-foreground">Create an exact-amount invoice with Stripe, Square, or PayPal. Verify the event reference and remaining minimum before sharing the public link.</p><div className="ds-field mt-ds-lg"><label htmlFor="review-invoice" className="ds-field-label">Public hosted invoice URL</label><input id="review-invoice" type="url" value={invoice} onChange={event => { setInvoice(event.target.value); edited(); }} placeholder="https://buy.stripe.com/…" className="ds-input min-h-12 w-full" /></div><div className="ds-field mt-ds-lg"><label htmlFor="review-invoice-amount" className="ds-field-label">Verified invoice amount (USD)</label><input id="review-invoice-amount" type="number" min="0" step="0.01" value={amount} onChange={event => { setAmount(event.target.value); edited(); }} className="ds-input min-h-12 w-full" /><p className="type-caption text-muted-foreground">{remainingMinimum > 0 ? `Must match the remaining reservation minimum: ${money(remainingMinimum)}.` : "The reservation minimum is met. A saved invoice is retained for reference only."}</p></div></section>
              <section aria-labelledby="review-receipt-title"><h3 id="review-receipt-title" className="type-body font-bold">Official Stripe receipt</h3><p className="type-caption mt-ds-sm text-muted-foreground">Optional. Copy the official receipt from the matching Stripe payment after checking the client, amount, and event reference.</p><div className="ds-field mt-ds-md"><label htmlFor="review-receipt" className="ds-field-label">Studio-verified receipt URL</label><input id="review-receipt" type="url" value={receipt} disabled={!!order.sample} onChange={event => { setReceipt(event.target.value); edited(); }} placeholder="https://pay.stripe.com/receipts/…" className="ds-input min-h-12 w-full" /></div><p className="type-caption mt-ds-md text-muted-foreground">Receipt links can expose payment information. This browser-local workspace is not suitable for private customer data and does not provide webhook verification.</p></section>
            </div>}
            {tab === "fulfillment" && <div className="space-y-ds-xl">
              <section aria-labelledby="review-fulfillment-title"><h3 id="review-fulfillment-title" className="type-body font-bold">Delivery & pickup plan</h3><p className="type-body mt-ds-sm text-muted-foreground">{!fulfillmentKnown ? "Confirm the client’s pickup or delivery preference from the original quote before approving logistics." : pickup ? "Coordinate collection and return arrangements with your client." : "Verify the venue is within 25 miles of the owner-confirmed dispatch origin and coordinate installation and collection."}</p><div className="mt-ds-lg border border-border p-ds-lg"><p className="type-label">{pickup ? "Client pickup" : order.eventDetails?.fulfillment === "delivery" ? "Local delivery" : "Fulfillment to confirm"}</p><p className="type-body mt-ds-sm text-muted-foreground">{order.address || "Venue not provided"}</p>{fulfillmentKnown && !pickup && <p className="type-caption mt-ds-md text-muted-foreground">{settings.originConfirmed && settings.deliveryOrigin ? `Dispatch origin: ${settings.deliveryOrigin}` : "A dispatch origin must be confirmed in studio settings before delivery can be approved."}</p>}</div><div className="ds-field mt-ds-lg"><label htmlFor="review-logistics" className="ds-field-label">Fulfillment status</label><select id="review-logistics" value={logistics} onChange={event => { setLogistics(event.target.value as NonNullable<Order["logistics"]>); edited(); }} className="ds-input min-h-12 w-full"><option>Unscheduled</option><option>Scheduled</option><option>Out for delivery</option><option>Delivered</option><option>Ready for pickup</option><option>Collected</option><option>Returned</option></select></div></section>
              <section aria-labelledby="review-approval-title" className="border border-border bg-secondary/50 p-ds-lg"><ShieldCheck size={22} strokeWidth={1.5} aria-hidden="true" /><h3 id="review-approval-title" className="type-body mt-ds-md font-bold">Independent eligibility check</h3><p className="type-caption mt-ds-sm text-muted-foreground">Approval is a manual owner verification, not an automatic distance or route check.</p><label className="type-body mt-ds-lg flex min-h-11 cursor-pointer items-start gap-ds-md"><input type="checkbox" disabled={!fulfillmentKnown && !approved} checked={approved} onChange={event => { setApproved(event.target.checked); edited(); }} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>{!fulfillmentKnown ? "The fulfillment method must be confirmed before eligibility can be approved." : pickup ? "I have independently verified pricing, stock, pickup suitability, and the collection and return arrangements for this event." : "I have independently verified pricing, stock, and delivery within 25 miles of the owner-confirmed dispatch origin, including installation and collection arrangements."}</span></label></section>
              <Link to="/dashboard/settings" onClick={event => { if (!dirty) { onClose(); return; } event.preventDefault(); void confirmAction({ title: "Discard order changes?", message: "Discard your unsaved order changes and open studio settings?", confirmLabel: "Open settings", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) { onClose(); navigate("/dashboard/settings"); } }); }} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review delivery & payment settings <ArrowUpRight size={16} aria-hidden="true" /></Link>
            </div>}
          </div>
          <aside aria-label="Booking summary and status" className="space-y-ds-lg border border-border bg-muted/20 p-ds-lg lg:sticky lg:top-ds-xl">
            <div className="flex items-center justify-between gap-ds-sm"><h3 className="type-body font-bold">Booking summary</h3>{dirty && <span className="type-caption text-warning-foreground">Unsaved</span>}</div>
            <dl className="space-y-ds-md"><div className="flex justify-between gap-ds-md"><dt className="type-caption text-muted-foreground">Saved order total</dt><dd className="type-label tabular-nums">{money(order.total)}</dd></div><div className="flex justify-between gap-ds-md"><dt className="type-caption text-muted-foreground">Required minimum</dt><dd className="type-caption tabular-nums">{money(order.deposit)}</dd></div><div className="flex justify-between gap-ds-md"><dt className="type-caption text-muted-foreground">Recorded payments</dt><dd className="type-caption tabular-nums">{money(order.paid)}</dd></div><div className="flex justify-between gap-ds-md border-t border-border pt-ds-md"><dt className="type-label">Saved balance</dt><dd className="type-label tabular-nums">{order.status === "Cancelled" ? "—" : money(Math.max(0, order.total - order.paid))}</dd></div></dl>
            <div className="ds-field border-t border-border pt-ds-lg"><label htmlFor="review-status" className="ds-field-label">Booking status</label><select id="review-status" value={status} onChange={event => { setStatus(event.target.value as OrderStatus); edited(); }} className="ds-input min-h-12 w-full"><option>Pending</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select><p className="type-caption mt-ds-sm text-muted-foreground">Confirmed reservations reduce availability. Dispatched goods stay protected until returned, even after cancellation. Confirmation requires verified minimum payment and eligibility approval.</p></div>
            {status === "Cancelled" && <p className="type-caption border border-border bg-warning p-ds-md text-warning-foreground">Cancellation does not return dispatched goods, issue a refund or notify the client. Record returns separately.</p>}
            <div className="border-t border-border pt-ds-md"><Link to={`/checkout?request=${order.id}`} onClick={event => { if (!dirty) { onClose(); return; } event.preventDefault(); void confirmAction({ title: "Discard order changes?", message: "Discard your unsaved changes and preview customer checkout?", confirmLabel: "Preview checkout", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) { onClose(); navigate(`/checkout?request=${order.id}`); } }); }} className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Preview customer checkout <ArrowUpRight size={14} aria-hidden="true" /></Link></div>
            {confirmationEmail && order.status === "Confirmed" && order.logisticsApproved && order.paid >= order.deposit && !order.sample && <div className="border-t border-border pt-ds-md"><a href={confirmationEmail} className="type-label flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Mail size={15} className="shrink-0" aria-hidden="true" />Draft confirmation email</a><p className="type-caption mt-ds-xs text-muted-foreground">Uses saved details. Review and send from your email app; nothing is sent automatically.</p></div>}
            {invoiceEmail && <a href={invoiceEmail} className="type-label flex min-h-11 items-center gap-ds-sm border-t border-border pt-ds-md underline underline-offset-4"><Mail size={15} className="shrink-0" aria-hidden="true" />Draft invoice email</a>}
          </aside>
        </div>
      </div>
      <footer className="shrink-0 border-t border-border bg-card px-ds-lg py-ds-md sm:px-ds-xl">
        {error && <p role="alert" className="type-label mb-ds-md flex items-start gap-ds-sm text-destructive"><CircleAlert size={18} aria-hidden="true" className="shrink-0" /><span>{error}</span></p>}
        {saved && !dirty && <p role="status" className="type-label mb-ds-md flex items-center gap-ds-sm text-success-foreground"><Check size={17} aria-hidden="true" />Booking updated in this browser.</p>}
        <div className="flex flex-wrap items-center justify-between gap-ds-md"><p className="type-caption max-w-sm text-muted-foreground">No card is charged and no client is notified when you save.</p><div className="flex gap-ds-sm"><button type="button" onClick={close} className="ds-button ds-button-secondary min-h-12 border-border">{dirty ? "Discard & close" : "Close"}</button><button type="button" onClick={() => { void save(); }} disabled={!dirty} className="ds-button ds-button-primary min-h-12 gap-ds-sm disabled:cursor-not-allowed disabled:opacity-40"><Check size={16} aria-hidden="true" />Save changes</button></div></div>
      </footer>
    </div>}
  </dialog>;
}
