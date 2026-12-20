import { useEffect, useRef } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { ArrowRight, X } from "lucide-react";
import type { QuoteRequest } from "../../lib/quote-requests";
import { quoteReceivedDate } from "../../lib/quote-requests";
import { quoteEventDate } from "../../lib/quote-calendar";
import { money } from "../../lib/rental-store";

export function QuoteCalendarPreview({ request, onClose, onOpen }: {
  request: QuoteRequest; onClose: () => void; onOpen: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    const releaseScroll = lockPageScroll();
    return () => {
      element?.close();
      releaseScroll();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  const date = quoteEventDate(request);
  const total = request.estimate?.total ?? request.savedTotal;
  return <dialog ref={dialog} aria-labelledby="quote-preview-title" aria-describedby="quote-preview-note"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose(); } }}
    className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_var(--ds-space-xl))] max-w-xl overflow-y-auto border border-border bg-popover p-0 text-popover-foreground backdrop:bg-primary/50">
    <header className="flex items-start justify-between gap-ds-md border-b border-border p-ds-lg">
      <div className="min-w-0">
        <p className="type-caption text-muted-foreground">EVENT QUICK PREVIEW</p>
        <h2 id="quote-preview-title" className="type-body mt-ds-sm break-words font-semibold">{request.name}</h2>
        <p className="type-caption mt-ds-xs break-words text-muted-foreground">{`${request.id} · ${request.source}`}</p>
      </div>
      <button type="button" autoFocus onClick={onClose} aria-label="Close quick preview" className="ds-button ds-button-secondary size-11 shrink-0 border-border p-0"><X size={18} aria-hidden="true" /></button>
    </header>
    <div className="p-ds-lg">
      <div className="flex flex-wrap items-center gap-ds-sm">
        <span data-stage={request.stage} className="type-label border border-border bg-muted px-ds-sm py-ds-xs text-muted-foreground data-[stage=New]:border-warning-foreground/20 data-[stage=New]:bg-warning data-[stage=New]:text-warning-foreground data-[stage=Reviewing]:border-primary data-[stage=Reviewing]:bg-primary data-[stage=Reviewing]:text-primary-foreground data-[stage=Quoted]:border-success-foreground/20 data-[stage=Quoted]:bg-success data-[stage=Quoted]:text-success-foreground">{request.stage}</span>
        {request.archived && <span className="type-caption text-muted-foreground">Archived</span>}
        <span data-failed={request.delivery === "Send failed"} className="type-caption text-muted-foreground data-[failed=true]:text-destructive">{request.delivery}</span>
      </div>
      <dl className="mt-ds-xl grid grid-cols-2 gap-ds-lg">
        <div><dt className="type-caption text-muted-foreground">Event date</dt><dd className="type-label mt-ds-xs">{date ? quoteReceivedDate(request.date) : request.flexibleDate ? "Flexible date" : "Date to confirm"}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Occasion</dt><dd className="type-label mt-ds-xs break-words">{request.occasion || "Not supplied"}</dd></div>
        <div className="col-span-2"><dt className="type-caption text-muted-foreground">Venue / address</dt><dd className="type-body mt-ds-xs break-words">{request.venue || "To be confirmed"}</dd></div>
        <div className="col-span-2"><dt className="type-caption text-muted-foreground">Delivery / pickup</dt><dd className="type-label mt-ds-xs break-words">{request.fulfillment || "To be confirmed"}</dd></div>
      </dl>
      <section aria-labelledby="preview-rentals-heading" className="mt-ds-xl border-t border-border pt-ds-lg">
        <h3 id="preview-rentals-heading" className="type-label">Selected rentals</h3>
        {request.items.length ? <ul className="mt-ds-sm space-y-ds-sm">{request.items.slice(0, 3).map((item, index) => <li key={`${item.productId}-${index}`} className="type-body break-words">{`${item.quantity} × ${item.name}`}</li>)}</ul> : <p className="type-body mt-ds-sm text-muted-foreground">No structured rental selections. Review the full brief.</p>}
        {request.items.length > 3 && <p className="type-caption mt-ds-sm text-muted-foreground">{`Plus ${request.items.length - 3} more rental lines in the full request.`}</p>}
        {total !== undefined && <p className="type-label mt-ds-lg">{`Saved estimate: ${money(total)}`}</p>}
      </section>
      {request.email && <a href={`mailto:${encodeURIComponent(request.email)}`} className="type-body mt-ds-lg inline-flex min-h-11 max-w-full items-center break-all underline underline-offset-4">{request.email}</a>}
      <p id="quote-preview-note" className="type-caption mt-ds-md text-muted-foreground">Requested event date, not a confirmed booking or stock reservation. Records are stored on this device.</p>
    </div>
    <footer className="flex flex-wrap justify-end gap-ds-sm border-t border-border p-ds-lg">
      <button type="button" onClick={onClose} className="ds-button ds-button-secondary min-h-11 border-border">Back to calendar</button>
      <button type="button" onClick={() => { const id = request.id; onClose(); window.requestAnimationFrame(() => onOpen(id)); }} className="ds-button ds-button-primary min-h-11 gap-ds-sm">Open full request <ArrowRight size={16} aria-hidden="true" /></button>
    </footer>
  </dialog>;
}
