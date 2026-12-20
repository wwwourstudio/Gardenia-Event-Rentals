import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Download, MapPin, Pencil, ShieldCheck, Truck } from "lucide-react";
import { dateAfter, displayDate, money, useRentals } from "../lib/rental-store";
import { notificationIsEnabled } from "../lib/notifications";
import { isEventDate } from "../lib/public-validation";
import { DamageWaiverChoice, PricingBreakdown } from "./PricingBreakdown";

type Props = {
  onDownload: () => void;
  downloading: boolean;
  onContinue: () => void;
  onEditDetails: (field?: string) => void;
  onReviewItems: () => void;
  returnTo: string;
  notify: boolean;
  onNotifyChange: (value: boolean) => void;
  notificationStatus: string;
  downloadError?: string;
};

export function QuoteSummary({ onDownload, downloading, onContinue, onEditDetails, onReviewItems, returnTo, notify, onNotifyChange, notificationStatus, downloadError }: Props) {
  const { cart, eventDate, address, eventPlan, total, deposit, paymentLines, pricing, cartValid, connections } = useRentals();
  const canNotify = notificationIsEnabled(connections, "Quote downloaded");
  const validDate = isEventDate(eventDate);
  const hasVenue = address.trim().length >= 3;
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const nextLabel = !validDate ? "Select dates" : !cartValid ? "Review flagged pieces" : !pricing.minimumMet && Number.isFinite(pricing.total) ? "Review rental minimum" : !pricing.ready ? "Review pricing" : !hasVenue ? "Add venue" : "Continue quote request";
  const next = () => {
    if (!validDate) onEditDetails("quote-event-date");
    else if (!cartValid) onReviewItems();
    else if (!pricing.ready) onContinue();
    else if (!hasVenue) onEditDetails("quote-address");
    else onContinue();
  };

  return <aside aria-labelledby="quote-summary-heading" className="border border-border bg-secondary p-ds-lg md:p-ds-xl">
    <div className="flex flex-wrap items-center justify-between gap-ds-sm">
      <p className="type-caption text-muted-foreground">QUOTE SUMMARY</p>
      <span aria-live="polite" className="type-caption border border-border bg-background px-ds-sm py-ds-xs">{`${count} ${count === 1 ? "piece" : "pieces"} · ${cart.length} ${cart.length === 1 ? "item" : "items"}`}</span>
    </div>
    <h2 id="quote-summary-heading" tabIndex={-1} className="type-heading mt-ds-md">Your <em>estimate.</em></h2>
    <button type="button" onClick={onReviewItems} className="type-caption mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><Pencil size={14} aria-hidden="true" />Edit items & quantities</button>

    <DamageWaiverChoice id="quote-optional-waiver" />
    <div className="mt-ds-lg border-t border-border pt-ds-lg"><PricingBreakdown quote={pricing} /></div>
    <p className="type-body mt-ds-sm text-pretty text-muted-foreground">An estimate, not a reservation. Prices and availability require studio confirmation.</p>
    <p id="quote-summary-terms" className="type-body mt-ds-sm text-muted-foreground">Nothing due now. Pay only an approved, exact-amount invoice.</p>

    <p id="quote-summary-next-step" role="status" data-conflict={!cartValid || !pricing.ready} className="type-caption mt-ds-lg text-pretty text-muted-foreground data-[conflict=true]:text-destructive">{!validDate ? "Select dates to check stock, or download an undated estimate." : !cartValid ? "Adjust or remove flagged pieces to continue." : !pricing.ready ? pricing.pricingIssue || `Your collection is ${money(pricing.minimumShortfall)} below the rental minimum. Add pieces or contact Gardenia for a custom inquiry.` : !hasVenue ? "Add a venue or address for logistics review." : "Next: contact details and final review."}</p>
    <button type="button" onClick={next} aria-describedby="quote-summary-next-step quote-summary-terms" className="ds-button ds-button-primary mt-ds-md min-h-14 w-full justify-between gap-ds-md whitespace-normal px-ds-lg"><span>{nextLabel}</span><ArrowRight size={17} className="shrink-0" aria-hidden="true" /></button>
    <button type="button" onClick={onDownload} disabled={downloading} aria-busy={downloading} className="ds-button ds-button-secondary mt-ds-sm min-h-12 w-full gap-ds-md"><Download size={16} aria-hidden="true" /><span>{downloading ? "Preparing your PDF…" : "Download estimate PDF"}</span></button>
    {downloadError && <p role="alert" className="type-caption mt-ds-sm text-destructive">{downloadError}</p>}
    <Link to={returnTo} className="type-caption mt-ds-sm flex min-h-11 items-center justify-center gap-ds-sm underline underline-offset-4">Keep choosing pieces <ArrowRight size={14} aria-hidden="true" /></Link>

    <div className="my-ds-lg border-y border-border py-ds-lg">
      <h3 className="type-label mb-ds-md">The occasion</h3>
      <dl className="space-y-ds-md">
        <div>
          <dt className="type-caption mb-ds-xs flex items-center gap-ds-sm text-muted-foreground"><CalendarDays size={15} aria-hidden="true" />Event date</dt>
          <dd className="type-body">{validDate ? displayDate(eventDate) : eventDate ? "Date needs updating" : "Not selected yet"}</dd>
        </div>
        <div>
          <dt className="type-caption mb-ds-xs flex items-center gap-ds-sm text-muted-foreground"><MapPin size={15} aria-hidden="true" />Venue / event address</dt>
          <dd className="type-body break-words">{address.trim() || "Add a venue to continue"}</dd>
        </div>
        <div>
          <dt className="type-caption mb-ds-xs flex items-center gap-ds-sm text-muted-foreground"><Truck size={15} aria-hidden="true" />Delivery or pickup</dt>
          <dd className="type-body">{eventPlan.fulfillment === "delivery" ? "Delivery · eligibility not yet checked" : "Pickup · studio approval needed"}</dd>
        </div>
      </dl>
      <button type="button" onClick={() => onEditDetails()} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Pencil size={14} aria-hidden="true" />Edit event details</button>
    </div>

    <div className="mt-ds-lg border border-border bg-background p-ds-md">
      <dl className="space-y-ds-sm">
        <div className="flex flex-wrap justify-between gap-ds-sm"><dt className="type-body text-muted-foreground">Minimum after studio approval</dt><dd className="type-body tabular-nums">{deposit > 0 ? money(deposit) : "To be confirmed"}</dd></div>
        {deposit > 0 && <div className="flex flex-wrap justify-between gap-ds-sm"><dt className="type-body text-muted-foreground">Balance after minimum</dt><dd className="type-body tabular-nums">{money(Math.max(0, total - deposit))}</dd></div>}
      </dl>
      <details className="mt-ds-sm border-t border-border pt-ds-xs">
        <summary className="type-caption min-h-11 cursor-pointer content-center underline underline-offset-4">View item payment rules</summary>
        <ul className="space-y-ds-md pb-ds-sm">
          {paymentLines.map((line, index) => <li key={line.productId} data-line={index} className={line.className}>
            <div className="flex flex-wrap justify-between gap-ds-md"><span className="type-body">{line.name}</span><span className="type-body shrink-0 tabular-nums">{money(line.amount)}</span></div>
            <p className="type-body mt-ds-xs text-muted-foreground">{`${line.source} · ${line.label}`}</p>
          </li>)}
        </ul>
      </details>
    </div>

    {canNotify && <label className="type-caption mt-ds-md flex min-h-11 items-start gap-ds-sm"><input type="checkbox" checked={notify} disabled={downloading} onChange={event => onNotifyChange(event.target.checked)} className="mt-ds-xs size-4 shrink-0 accent-primary" /><span>Notify Gardenia when I download. Share my contact details, event and itemized estimate through the connected form service. The PDF stays on my device.</span></label>}
    {notify && canNotify && !eventPlan.email && <p className="type-caption mt-ds-sm text-muted-foreground">Add your email in event details for the download notification. You can always download without sharing.</p>}
    {notificationStatus && <p role="status" className="type-caption mt-ds-md border border-border bg-background p-ds-md">{notificationStatus}</p>}
    <p className="type-caption mt-ds-md flex items-start gap-ds-sm border-t border-border pt-ds-md text-muted-foreground"><ShieldCheck size={17} strokeWidth={1} className="shrink-0" aria-hidden="true" /><span>Estimate only, not a reservation. Dates, inventory, delivery within the 25-mile service area or pickup approval, and payment are confirmed with the studio.</span></p>
  </aside>;
}
