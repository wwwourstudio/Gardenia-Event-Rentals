import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Download, FileText, Inbox, List, X } from "lucide-react";
import { QuoteRequestsOverview } from "../components/quotes/QuoteRequestsOverview";
import { QuoteRequestsRegister, defaultQuoteFilters, type QuoteFilters } from "../components/quotes/QuoteRequestsRegister";
import { QuoteRequestDetail } from "../components/quotes/QuoteRequestDetail";
import { QuoteRequestsCalendar } from "../components/quotes/QuoteRequestsCalendar";
import { downloadCsv } from "../lib/download";
import { importExistingQuoteRequests, quoteStages, updateQuoteRequest, useQuoteRequests, type QuoteRequest, type QuoteStage } from "../lib/quote-requests";
import { dateAfter, useRentals } from "../lib/rental-store";
import { useStudio } from "../lib/studio-store";
import { useUnsavedWork } from "../lib/use-unsaved-work";
import { useQueryOverlay } from "../lib/use-query-overlay";
import { confirmAction } from "../components/ConfirmDialog";

export default function QuoteRequests() {
  const requests = useQuoteRequests();
  const { orders, products } = useRentals();
  const studio = useStudio();
  const { messages } = studio;
  const [params, setParams] = useSearchParams();
  const [requestId, setRequestParam] = useQueryOverlay("request");
  const selectedId = requestId ?? "";
  const calendarView = params.get("view") === "calendar";
  const changeView = (calendar: boolean) => {
    const next = new URLSearchParams(params);
    if (calendar) next.set("view", "calendar"); else next.delete("view");
    setParams(next, { preventScrollReset: true });
  };
  const [filters, setFilters] = useState<QuoteFilters>(defaultQuoteFilters);
  const [page, setPage] = useState(1);
  const [dirty, setDirty] = useState(false);
  useUnsavedWork(dirty, "Leave the quote desk and discard unsaved internal notes? Choose Cancel to return and save them first.");
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);
  const stageParam = params.get("stage");
  useEffect(() => {
    setFilters(previous => ({ ...previous, stage: stageParam && quoteStages.includes(stageParam as QuoteStage) ? stageParam as QuoteStage : "All" }));
    setPage(1);
  }, [stageParam]);
  const returnFocus = useRef<HTMLElement | null>(null);
  const selected = requests.find(request => request.id === selectedId);
  const hasFilters = filters.query !== "" || filters.stage !== "All" || filters.source !== "All" || filters.archive !== "active" || filters.sort !== "newest";

  useEffect(() => {
    try { importExistingQuoteRequests(orders, products, messages); }
    catch (error) { setFeedback({ error: true, message: error instanceof Error ? error.message : "Existing requests could not be loaded into this workspace." }); }
  }, [orders, products, messages]);
  const filtered = useMemo(() => {
    const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return requests.filter(request => {
      if (filters.archive === "active" && request.archived || filters.archive === "archived" && !request.archived) return false;
      if (filters.stage !== "All" && request.stage !== filters.stage || filters.source !== "All" && request.source !== filters.source) return false;
      const text = [request.id, request.name, request.email, request.phone, request.venue, request.occasion, request.vision, request.internalNotes, ...request.items.map(item => item.name)].join(" ").toLowerCase();
      return terms.every(term => text.includes(term));
    }).sort((a, b) => {
      if (filters.sort === "event") return (a.date || "9999").localeCompare(b.date || "9999") || b.created.localeCompare(a.created);
      if (filters.sort === "name") return a.name.localeCompare(b.name) || b.created.localeCompare(a.created);
      if (filters.sort === "oldest") return a.created.localeCompare(b.created);
      return b.created.localeCompare(a.created);
    });
  }, [requests, filters]);
  const changeFilters = (patch: Partial<QuoteFilters>) => {
    setFilters(previous => ({ ...previous, ...patch })); setPage(1);
    if (patch.stage !== undefined) setParams(previous => { const next = new URLSearchParams(previous); if (patch.stage === "All") next.delete("stage"); else next.set("stage", patch.stage!); return next; }, { replace: true, preventScrollReset: true });
  };
  const select = async (id: string) => {
    if (id === selectedId) { document.getElementById("quote-detail-title")?.focus(); return; }
    if (dirty && !(await confirmAction({ title: "Discard unsaved notes?", message: "Discard unsaved internal notes and open this request?", confirmLabel: "Open request", cancelLabel: "Keep editing", destructive: true }))) return;
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setDirty(false); setRequestParam(id);
    window.requestAnimationFrame(() => {
      const heading = document.getElementById("quote-detail-title");
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "nearest", behavior: "auto" });
    });
  };
  const close = async () => {
    if (dirty && !(await confirmAction({ title: "Discard unsaved notes?", message: "Discard unsaved internal notes and close this request?", confirmLabel: "Close request", cancelLabel: "Keep editing", destructive: true }))) return;
    setRequestParam(""); setDirty(false);
    const trigger = returnFocus.current;
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus({ preventScroll: true });
        trigger.scrollIntoView({ block: "nearest", behavior: "auto" });
      } else document.getElementById("quote-request-search")?.focus();
    });
  };
  const update = async (patch: Partial<Pick<QuoteRequest, "stage" | "internalNotes" | "archived">>) => {
    if (!selected) return false;
    if (patch.archived !== undefined) {
      const prompt = patch.archived ? "Archive this request? Its details and history will be kept. This will not cancel a booking or notify the client." : "Restore this request to the active inbox?";
      if (!(await confirmAction({ title: patch.archived ? "Archive request?" : "Restore request?", message: `${prompt}${dirty ? " Unsaved internal notes will be discarded." : ""}`, confirmLabel: patch.archived ? "Archive request" : "Restore request", destructive: patch.archived }))) return false;
    }
    try {
      updateQuoteRequest(selected.id, patch, selected.updated);
      if (studio.user && studio.cloud) {
        void studio.syncQuoteToCloud({ ...selected, ...patch, updated: new Date().toISOString() }).catch(() => {
          /* Local quote update succeeded; user can retry cloud sync in Data & access. */
        });
      }
      setFeedback({ error: false, message: patch.internalNotes !== undefined ? `Internal notes saved for ${selected.id}.` : patch.archived !== undefined ? `${selected.id} ${patch.archived ? "archived" : "restored"}.` : `Studio status updated for ${selected.id}. No email has been sent.` });
      if (patch.archived !== undefined) { setRequestParam(""); setDirty(false); returnFocus.current?.focus({ preventScroll: true }); }
      return true;
    } catch (error) { setFeedback({ error: true, message: error instanceof Error ? error.message : "Your changes could not be saved." }); return false; }
  };
  const exportRequests = () => {
    try {
      downloadCsv(`gardenia-quote-requests-${dateAfter(0)}.csv`, [
        ["Gardenia — Device-local quote requests"], ["Source", "This browser only. Prepared requests do not verify submission or delivery."], [],
        ["Reference", "Received", "Client", "Email", "Phone", "Type", "Studio status", "Submission", "Archived", "Event date", "Venue", "Occasion", "Guests", "Budget", "Fulfillment", "Services", "Selected rentals", "Saved estimate total USD", "Creative brief", "Internal notes"],
        ...filtered.map(request => [request.id, request.created, request.name, request.email, request.phone, request.source, request.stage, request.delivery, request.archived ? "Yes" : "No", request.flexibleDate ? "Flexible" : request.date, request.venue, request.occasion, request.guests, request.budget, request.fulfillment, request.services.join("; "), request.items.map(item => `${item.quantity} × ${item.name} (${item.productId})`).join("; "), request.estimate ? request.estimate.total.toFixed(2) : request.savedTotal !== undefined ? request.savedTotal.toFixed(2) : "Not recorded", request.vision || request.message, request.internalNotes]),
      ]);
      setFeedback({ error: false, message: `${filtered.length} ${filtered.length === 1 ? "request" : "requests"} exported from the current filtered view. Internal notes are included; keep the file private.` });
    } catch { setFeedback({ error: true, message: "The export could not be prepared. Try again without closing this page." }); }
  };
  return <main id="owner-main" className="owner-page min-h-screen bg-muted/30 px-ds-md py-ds-xl font-body text-foreground sm:px-ds-lg lg:p-ds-2xl">
    <div className="flex w-full min-w-0 flex-col gap-ds-xl">
      <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg"><div><p className="type-caption mb-ds-md flex items-center gap-ds-sm text-muted-foreground"><Inbox size={15} aria-hidden="true" />DAILY OPERATIONS / QUOTE REQUESTS</p><h1 className="owner-page-title">Quote requests</h1><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Review event details, prepare a proposal, and track the next conversation. Requests remain quotes until you approve a booking.</p></div><div className="owner-actions flex flex-wrap gap-ds-sm"><Link to="/dashboard/orders" className="ds-button ds-button-secondary min-h-12 gap-ds-sm border-border bg-card">View bookings <ArrowUpRight size={16} aria-hidden="true" /></Link><button type="button" disabled={!filtered.length} onClick={exportRequests} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />Export requests</button></div></header>
      <QuoteRequestsOverview requests={requests} onNew={() => { changeFilters({ ...defaultQuoteFilters, stage: "New" }); document.getElementById("request-register-heading")?.scrollIntoView({ block: "center" }); }} />
      {feedback && <div role={feedback.error ? "alert" : "status"} data-error={feedback.error} className="flex items-start justify-between gap-ds-lg border border-border bg-success p-ds-lg text-success-foreground data-[error=true]:border-destructive/30 data-[error=true]:bg-destructive/5 data-[error=true]:text-destructive"><p className="type-body">{feedback.message}</p><button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss notification" className="flex size-11 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-ring"><X size={17} aria-hidden="true" /></button></div>}
      <div role="group" aria-label="Quote request view" className="flex flex-wrap gap-ds-sm">
        <button type="button" aria-pressed={!calendarView} onClick={() => changeView(false)} className="ds-button ds-button-secondary min-h-12 gap-ds-sm border-border bg-card text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"><List size={17} aria-hidden="true" />Inbox</button>
        <button type="button" aria-pressed={calendarView} onClick={() => changeView(true)} className="ds-button ds-button-secondary min-h-12 gap-ds-sm border-border bg-card text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"><CalendarDays size={17} aria-hidden="true" />Calendar</button>
      </div>
      <div data-layout={calendarView ? selectedId ? "calendar-detail" : "calendar" : "inbox"} className="owner-quotes-grid grid grid-cols-1 items-start gap-ds-xl 2xl:data-[layout=inbox]:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] 2xl:data-[layout=calendar-detail]:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]">
        <QuoteRequestsRegister records={filtered} total={requests.length} filters={filters} onFilters={changeFilters} selectedId={selectedId} onSelect={select} page={page} onPage={setPage} hasFilters={hasFilters} calendar={calendarView ? <QuoteRequestsCalendar records={filtered} total={requests.length} onSelect={select} /> : undefined} />
        {selected ? <QuoteRequestDetail key={selected.id} request={selected} onUpdate={update} onClose={close} onDirty={setDirty} hasBooking={orders.some(order => order.id === selected.orderId)} /> : (!calendarView || selectedId) ? <aside id="quote-request-detail" aria-label="Request review guidance" className="border border-border bg-card p-ds-lg lg:p-ds-xl"><FileText size={28} strokeWidth={1.2} aria-hidden="true" className="text-muted-foreground" /><h2 className="type-label mt-ds-xl">{selectedId ? "Request not found on this device" : "A thoughtful review starts here"}</h2><p className="type-body mt-ds-md text-muted-foreground">{selectedId ? "This reference is not in this browser’s saved records. Check the reference or return to the inbox." : "Select a request to see the event, contact details, rental quantities and delivery or pickup preference."}</p>{selectedId && <button type="button" onClick={close} className="ds-button ds-button-secondary mt-ds-lg min-h-11">Return to inbox</button>}<ol className="mt-ds-xl space-y-ds-lg border-t border-border pt-ds-xl"><li><p className="type-label">01 / Consider the details</p><p className="type-caption mt-ds-xs text-muted-foreground">Check dates, stock and logistics before preparing a proposal.</p></li><li><p className="type-label">02 / Keep the conversation moving</p><p className="type-caption mt-ds-xs text-muted-foreground">Reply through your email app and record your follow-up notes.</p></li><li><p className="type-label">03 / Make the next step explicit</p><p className="type-caption mt-ds-xs text-muted-foreground">Update the studio status. Confirmed bookings and payments stay in Bookings.</p></li></ol></aside> : null}
      </div>
    </div>
  </main>;
}
