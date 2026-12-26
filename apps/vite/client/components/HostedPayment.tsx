import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CreditCard, LockKeyhole, ShieldCheck } from "lucide-react";
import { stripeCheckoutUrl, validCheckoutUrl } from "../lib/delivery";
import { validStripeReceiptUrl } from "../lib/stripe-payments";
import { money, useRentals, type Order } from "../lib/rental-store";
import { orderStockIssue } from "../lib/order-workspace";
import { isEventDate } from "../lib/public-validation";

export function HostedPayment({ order }: { order: Order }) {
  const { settings, products, orders, blocks } = useRentals();
  const due = Math.max(0, Math.round((order.deposit - order.paid) * 100) / 100);
  const pickup = order.eventDetails?.fulfillment === "pickup";
  const fulfillmentKnown = pickup || order.eventDetails?.fulfillment === "delivery";
  const inventoryValid = !orderStockIssue({ ...order, status: "Pending" }, orders, products, blocks);
  const validAmounts = Number.isFinite(order.total) && order.total >= 0 && Number.isFinite(order.deposit) && order.deposit >= 0 && order.deposit <= order.total && Number.isFinite(order.paid) && order.paid >= 0 && order.paid <= order.total;
  const reasons: string[] = [];
  if (order.sample) reasons.push("This is a sample reservation. It cannot accept a real payment.");
  if (!validAmounts) reasons.push("The saved payment amounts need studio review; do not pay from this record.");
  if (!order.paymentLink || !validCheckoutUrl(order.paymentLink)) reasons.push("An order-specific hosted invoice is needed from the studio.");
  if (!fulfillmentKnown) reasons.push("Confirm with Gardenia whether this event uses client pickup or local delivery.");
  if (fulfillmentKnown && !order.logisticsApproved) reasons.push(pickup ? "Pickup suitability and collection / return times await studio approval." : "Gardenia must approve delivery within 25 miles of its confirmed dispatch origin.");
  if (fulfillmentKnown && !pickup && (!settings.originConfirmed || !settings.deliveryOrigin)) reasons.push("The owner-confirmed delivery origin is not configured.");
  if (!Number.isFinite(due) || order.deposit <= 0 || order.deposit > order.total || order.paid < 0 || !Number.isFinite(order.approvedAmount) || order.approvedAmount === undefined || Math.abs(order.approvedAmount - due) > 0.005) reasons.push("The studio-approved invoice must match the exact remaining reservation minimum.");
  if (!inventoryValid) reasons.push("Availability changed. The studio must resolve an inventory or date conflict.");
  if (!isEventDate(order.date)) reasons.push("Choose a current or future event date with the studio.");
  if (order.status === "Cancelled" || order.status === "Completed") reasons.push("This request is closed and cannot accept a reservation payment here.");
  const ready = reasons.length === 0 && due > 0;
  const paymentUrl = stripeCheckoutUrl(order.paymentLink ?? "", order.id, order.email);
  const stripe = paymentUrl ? new URL(paymentUrl).hostname.endsWith(".stripe.com") : false;
  return <section className="border border-border bg-secondary p-ds-lg md:p-ds-xl" aria-labelledby="hosted-payment-heading">
    <div className="flex items-center justify-between gap-ds-lg"><p className="type-caption text-muted-foreground">YOUR RESERVATION PAYMENT</p><CreditCard size={25} strokeWidth={1} /></div>
    <h2 id="hosted-payment-heading" className="type-heading mt-ds-lg">A date worth<br /><em>saving.</em></h2>
    <dl className="my-ds-xl space-y-ds-md border-y border-border py-ds-lg">
      <div className="flex justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Event total</dt><dd className="type-body">{money(order.total)}</dd></div>
      <div className="flex justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Recorded paid by studio</dt><dd className="type-body">{money(order.paid)}</dd></div>
      <div className="border-t border-border pt-ds-lg"><dt className="type-caption text-muted-foreground">{due > 0 ? "REQUIRED NOW, ONCE APPROVED" : "REMAINING RESERVATION MINIMUM"}</dt><dd className="type-heading mt-ds-sm">{money(due)}</dd></div>
      <div className="flex justify-between gap-ds-md"><dt className="type-caption text-muted-foreground">Balance after this minimum</dt><dd className="type-label">{money(Math.max(0, order.total - Math.max(order.deposit, order.paid)))}</dd></div>
    </dl>
    {validAmounts && order.deposit > 0 && due > 0 ? <>
      <p className="type-label flex items-center gap-ds-sm">{ready ? <Check size={17} /> : <LockKeyhole size={17} />}<span>{ready ? "Studio-approved invoice ready" : "A few details before payment"}</span></p>
      {reasons.length > 0 && <ul className="type-caption mt-ds-md list-inside list-disc space-y-ds-sm text-muted-foreground">{reasons.map((reason, index) => <li key={reason} className="payment-prerequisite">{reason}</li>)}</ul>}
      {ready ? <a href={paymentUrl} target="_blank" rel="noopener noreferrer" className="ds-button ds-button-primary mt-ds-lg min-h-14 w-full gap-ds-md"><span>{stripe ? `Pay ${money(due)} on Stripe` : `Pay ${money(due)} on hosted invoice`}</span><ArrowUpRight size={18} /></a> : <button type="button" disabled className="ds-button ds-button-primary mt-ds-lg min-h-14 w-full gap-ds-md"><LockKeyhole size={16} />Awaiting studio approval</button>}
      {ready && <p className="type-caption mt-ds-sm text-muted-foreground">Opens the payment provider in a new tab. Make sure the amount, request reference and event details match before paying.</p>}
    </> : <p className="type-body text-accent-foreground">{!validAmounts ? "The saved amounts need studio review. Nothing on this page verifies a payment; contact Gardenia before paying." : order.deposit <= 0 ? "No reservation minimum is configured for this record. No payment is requested here; contact Gardenia to confirm pricing and booking terms." : "The payment recorded by the studio covers this minimum. Refer to your studio-issued booking confirmation for your reservation status."}</p>}
    <p className="type-caption mt-ds-lg flex items-start gap-ds-sm text-muted-foreground"><ShieldCheck size={17} className="shrink-0" /><span>Only Stripe or your payment provider collects card details and issues payment receipts. Returning from checkout does not confirm a booking. Gardenia must verify payment and inventory before reserving your date.</span></p>
    {!order.sample && order.paid > 0 && order.receiptUrl && validStripeReceiptUrl(order.receiptUrl) && <div className="mt-ds-lg border-t border-border pt-ds-lg"><p className="type-label">Your payment record</p><a href={order.receiptUrl} target="_blank" rel="noopener noreferrer" className="ds-button ds-button-secondary mt-ds-md min-h-12 gap-ds-sm">View studio-supplied Stripe receipt <ArrowUpRight size={16} /></a><p className="type-caption mt-ds-sm text-muted-foreground">Opens Stripe’s official receipt. The studio supplied this link; this app has not verified it through a webhook.</p></div>}
    <Link to="/contact" className="type-caption mt-ds-sm inline-flex min-h-11 items-center underline">Questions about your payment? Contact Gardenia.</Link>
    <div className="mobile-booking-bar fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-ds-md border-t border-border bg-background px-ds-lg py-ds-md lg:hidden"><div className="min-w-0"><p className="type-caption text-muted-foreground">{ready ? "Approved minimum" : "After studio approval"}</p><p className="type-label">{money(due)}</p></div>{ready ? <a href={paymentUrl} target="_blank" rel="noopener noreferrer" className="ds-button ds-button-primary min-h-12 gap-ds-sm"><span>{stripe ? "Pay on Stripe" : "Pay invoice"}</span><ArrowUpRight size={16} /></a> : <a href="#hosted-payment-heading" className="ds-button ds-button-secondary min-h-12">Review details</a>}</div>
  </section>;
}
