import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, Check, FileText, Mail } from "lucide-react";
import { HostedPayment } from "./HostedPayment";
import { SendStudioRequest } from "./SendStudioRequest";
import { QuoteResponseGuidance } from "./QuoteResponseGuidance";
import { displayDate, money, useRentals, type Order } from "../lib/rental-store";
import { contactEmail } from "../lib/gardenia-editorial";
import { useQuoteRequests } from "../lib/quote-requests";
import { PricingBreakdown } from "./PricingBreakdown";
import { pricingText } from "../lib/quote";

export function RentalRequestPreview({ order }: { order: Order }) {
  const { products, notifications } = useRentals();
  const requests = useQuoteRequests();
  const savedRequest = requests.find(request => request.id === order.id);
  const [sentReference, setSentReference] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (navigator.userActivation?.hasBeenActive !== false) heading.current?.focus({ preventScroll: true }); }, [order.id]);
  const sent = sentReference === order.id || savedRequest?.delivery === "Accepted by form service" || notifications.some(entry => entry.reference === order.id && entry.kind === "Rental request" && entry.state === "accepted");
  const unconfirmed = !sent && (savedRequest?.delivery === "Delivery unconfirmed" || notifications.some(entry => entry.reference === order.id && entry.kind === "Rental request" && ["unknown", "sending"].includes(entry.state)));
  const plan = order.eventDetails;
  const confirmed = order.status === "Confirmed" || order.status === "Completed";
  const emailBody = [
    `Rental request ${order.id} · Planning estimate / ${order.status}`,
    `Name: ${order.customer}`, `Email: ${order.email}`, `Phone: ${order.phone || "Not supplied"}`,
    `Event: ${plan?.eventName || plan?.eventType || "Celebration"}`, `Event date: ${displayDate(order.date)}`,
    `Guests: ${plan?.guests || "To be confirmed"}`, `Venue: ${order.address}`,
    `Fulfillment: ${plan?.fulfillment === "pickup" ? "Pickup requested — approval required" : "Local delivery requested — studio confirmation required"}`,
    "", ...order.lines.map(line => `${line.quantity} × ${savedRequest?.items.find(item => item.productId === line.productId)?.name ?? products.find(product => product.id === line.productId)?.name ?? line.productId}`),
    "", ...(order.pricingSnapshot ? pricingText(order.pricingSnapshot) : [`Saved estimate total: ${money(order.total)}`, `Owner-set minimum: ${money(order.deposit)}`]),
    `Recorded paid by studio: ${money(order.paid)}`, "This browser does not verify payments or hold shared inventory.",
    "", `Event notes: ${plan?.notes || "None supplied"}`, "",
    "Please confirm actual pricing, stock, service-area eligibility, fulfillment and terms, then provide an order-specific secure payment link. I can attach my Gardenia estimate PDF to this email.",
  ].join("\n");
  return <main className="rental-request-preview min-h-screen bg-background text-foreground">
    <section className="editorial-shell py-ds-2xl lg:py-ds-3xl">
      <Link to="/quote" className="type-caption mb-ds-xl inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground"><ArrowLeft size={16} />Back to my collection</Link>
      <div className="grid items-start gap-ds-xl lg:grid-cols-[1.15fr_0.85fr] lg:gap-ds-2xl">
        <div className="min-w-0">
          <p className="type-caption mb-ds-lg text-muted-foreground">{`${order.id} · ${order.status.toUpperCase()} · DEVICE-LOCAL RECORD`}</p>
          <h1 ref={heading} tabIndex={-1} className="type-heading">Your plans,<br /><em>together.</em></h1>
          <p className="type-body mt-ds-lg max-w-xl text-pretty text-muted-foreground">{confirmed ? "Confirmed in this device’s records. Your studio confirmation and Stripe receipt are authoritative." : sent ? "Accepted by the email service for delivery, not yet acknowledged by the studio." : unconfirmed ? "A submission started, but delivery is unconfirmed. Check this reference with Gardenia before sending again. No payment taken; no date or stock reserved." : "Saved on this device, not sent. No payment taken; no date or stock reserved."}</p>
          <ol aria-label="Request and booking steps" className="my-ds-xl grid gap-ds-lg border-y border-border py-ds-lg sm:grid-cols-3">
            <li className="flex flex-col items-start gap-ds-sm"><Check size={18} strokeWidth={1.2} /><span className="type-label">01 / Prepared</span><span className="type-caption text-muted-foreground">Saved on this device</span></li>
            <li className="flex flex-col items-start gap-ds-sm"><Mail size={18} strokeWidth={1.2} /><span className="type-label">02 / Studio review</span><span className="type-caption text-muted-foreground">{order.logisticsApproved ? "Logistics approved by studio" : sent ? "Sent to email service · review pending" : "Send once to begin"}</span></li>
            <li className="flex flex-col items-start gap-ds-sm"><CalendarDays size={18} strokeWidth={1.2} /><span className="type-label">03 / Booking</span><span className="type-caption text-muted-foreground">{confirmed ? "Recorded by studio" : "After studio approval & verified payment"}</span></li>
          </ol>
          <section className="border border-border p-ds-lg md:p-ds-xl" aria-labelledby="saved-event-heading"><h2 id="saved-event-heading" className="type-label">Your occasion, considered.</h2>
            <dl className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2"><div><dt className="type-caption text-muted-foreground">EVENT DATE</dt><dd className="type-body mt-ds-sm">{displayDate(order.date)}</dd></div><div><dt className="type-caption text-muted-foreground">FULFILLMENT</dt><dd className="type-body mt-ds-sm">{plan?.fulfillment === "pickup" ? "Pickup requested" : "Local delivery requested"}</dd></div><div className="sm:col-span-2"><dt className="type-caption text-muted-foreground">VENUE</dt><dd className="type-body mt-ds-sm break-words">{order.address}</dd></div></dl>
            <ul className="mt-ds-lg divide-y divide-border border-t border-border">{order.lines.map((line, index) => { const product = products.find(item => item.id === line.productId); return <li key={line.productId} className="saved-request-line flex items-center gap-ds-md py-ds-md"><div className="size-16 shrink-0 bg-secondary">{product?.image && <img src={product.image} alt={product.name} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</div><div className="min-w-0 flex-1"><p className="type-label">{product?.name ?? line.productId}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`Quantity: ${line.quantity}`}</p></div></li>; })}</ul>
            {order.pricingSnapshot ? <div className="mt-ds-lg border-t border-border pt-ds-lg"><h3 className="type-label mb-ds-lg">Your saved pricing breakdown</h3><PricingBreakdown quote={order.pricingSnapshot} showPayment /><p className="type-caption mt-ds-md text-muted-foreground">Saved when you prepared this request. Later catalog or pricing changes do not alter these amounts.</p></div> : <div className="mt-ds-md flex flex-wrap items-baseline justify-between gap-ds-md border-t border-border pt-ds-lg"><p className="type-label">Saved event total</p><p className="type-heading">{money(order.total)}</p></div>}
          </section>
          {!confirmed && order.status !== "Cancelled" && <SendStudioRequest key={order.id} payload={{ kind: "Rental request", reference: order.id, email: order.email, name: order.customer, message: emailBody }} onAccepted={() => setSentReference(order.id)} />}
          {!sent && <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Rental request ${order.id}`)}&body=${encodeURIComponent(emailBody)}`} className="ds-button ds-button-secondary mt-ds-lg min-h-14 w-full gap-ds-md"><Mail size={17} />Open email to Gardenia <ArrowRight size={17} /></a>}
          {!confirmed && order.status !== "Cancelled" && <>
            <p className="type-body mt-ds-lg text-pretty text-muted-foreground">{sent ? "Booking still needs studio approval and verified payment." : "Send once: directly or through your email app. No need to resend an existing request."}</p>
            <QuoteResponseGuidance reference={order.id} email={order.email} sent={sent} eventDate={order.date} />
          </>}
          <Link to="/quote" className="type-caption mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline"><FileText size={16} />Return to my quote & downloadable PDF</Link>
          <p className="type-caption mt-ds-lg text-pretty text-muted-foreground">{sent ? "Keep a copy. This device-local page isn’t a live booking tracker." : "Attach your estimate manually when emailing. This page is device-local, not a live tracker."}</p>
        </div>
        <div className="min-w-0 lg:sticky lg:top-ds-xl"><HostedPayment order={order} /></div>
      </div>
    </section>
  </main>;
}
