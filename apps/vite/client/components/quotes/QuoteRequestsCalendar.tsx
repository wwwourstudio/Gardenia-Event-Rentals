import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import type { QuoteRequest } from "../../lib/quote-requests";
import { calendarDateKey, quoteEventDate } from "../../lib/quote-calendar";
import { QuoteCalendarPreview } from "./QuoteCalendarPreview";

export function QuoteRequestsCalendar({ records, total, onSelect }: { records: QuoteRequest[]; total: number; onSelect: (id: string) => void }) {
  const today = calendarDateKey(new Date());
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [previewId, setPreviewId] = useState("");
  const [expandedDays, setExpandedDays] = useState<string[]>([]);
  const preview = records.find(request => request.id === previewId);
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(year, monthNumber - 1, 1, 12);
  const monthTitle = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const { byDay, undated, dated } = useMemo(() => {
    const byDay = new Map<string, QuoteRequest[]>();
    const undated: QuoteRequest[] = [];
    const dated: QuoteRequest[] = [];
    for (const request of records) {
      if (!quoteEventDate(request)) { undated.push(request); continue; }
      dated.push(request);
      const group = byDay.get(request.date) ?? [];
      group.push(request);
      byDay.set(request.date, group);
    }
    dated.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
    byDay.forEach(group => group.sort((a, b) => a.name.localeCompare(b.name)));
    return { byDay, undated, dated };
  }, [records]);
  const monthRequests = dated.filter(request => request.date.startsWith(month));
  const nextRequest = dated.find(request => request.date >= today) ?? dated[0];
  const cells = Array.from({ length: Math.ceil((first.getDay() + new Date(year, monthNumber, 0).getDate()) / 7) * 7 }, (_, index) => new Date(year, monthNumber - 1, index - first.getDay() + 1, 12));
  const moveMonth = (offset: number) => {
    const next = new Date(year, monthNumber - 1 + offset, 1, 12);
    if (next.getFullYear() >= 1900 && next.getFullYear() <= 9999) { setMonth(calendarDateKey(next).slice(0, 7)); setExpandedDays([]); }
  };

  return <section aria-labelledby="quote-calendar-month" className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-ds-lg border-b border-border p-ds-lg">
      <div>
        <h3 id="quote-calendar-month" aria-live="polite" className="type-body font-semibold">{monthTitle}</h3>
        <p aria-live="polite" className="type-caption mt-ds-xs text-muted-foreground">{`${monthRequests.length} ${monthRequests.length === 1 ? "request" : "requests"} · ${new Set(monthRequests.map(request => request.date)).size} event dates`}</p>
      </div>
      <div className="flex flex-wrap items-end gap-ds-sm">
        <div className="ds-field"><label htmlFor="quote-calendar-jump" className="ds-field-label">Jump to month</label><input id="quote-calendar-jump" type="month" min="1900-01" max="9999-12" value={month} onChange={event => { const value = event.target.value; if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= "1900-01" && value <= "9999-12") { setMonth(value); setExpandedDays([]); } }} className="ds-input min-h-11" /></div>
        <button type="button" onClick={() => { setMonth(today.slice(0, 7)); setExpandedDays([]); }} className="ds-button ds-button-secondary min-h-11 border-border">Today</button>
        <div role="group" aria-label="Month navigation" className="flex gap-ds-xs">
          <button type="button" aria-label="Previous month" disabled={month === "1900-01"} onClick={() => moveMonth(-1)} className="ds-button ds-button-secondary size-11 border-border p-0"><ChevronLeft size={17} aria-hidden="true" /></button>
          <button type="button" aria-label="Next month" disabled={month === "9999-12"} onClick={() => moveMonth(1)} className="ds-button ds-button-secondary size-11 border-border p-0"><ChevronRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-ds-md border-b border-border px-ds-lg py-ds-md" aria-label="Request status legend">
      <span className="type-caption text-muted-foreground">Studio status</span>
      <span className="type-caption border border-warning-foreground/20 bg-warning px-ds-sm py-ds-xs text-warning-foreground">New</span>
      <span className="type-caption border border-primary bg-primary px-ds-sm py-ds-xs text-primary-foreground">Reviewing</span>
      <span className="type-caption border border-success-foreground/20 bg-success px-ds-sm py-ds-xs text-success-foreground">Quoted</span>
      <span className="type-caption border border-border bg-muted px-ds-sm py-ds-xs text-muted-foreground">Closed</span>
      <p className="type-caption text-muted-foreground">Select a request for a quick preview.</p>
    </div>
    {!monthRequests.length && <div role="status" className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border bg-secondary/40 p-ds-lg">
      <div className="flex items-start gap-ds-md"><CalendarDays size={22} aria-hidden="true" className="shrink-0 text-muted-foreground" /><div><h4 className="type-label">{!records.length && total ? "No requests match your filters" : "No dated requests this month"}</h4><p className="type-body mt-ds-xs text-muted-foreground">{records.length ? "Browse another month or review requests awaiting an event date below. Search and filters apply to this calendar." : total ? "Reset the search and filters above, or include archived requests to see more event dates." : "Requests with an event date will appear here. No sample events have been added."}</p></div></div>
      {nextRequest && <button type="button" onClick={() => setMonth(nextRequest.date.slice(0, 7))} className="ds-button ds-button-secondary min-h-11 shrink-0 border-border">Go to a request month</button>}
    </div>}
    <div className="hidden md:block">
      <div className="grid grid-cols-7 border-b border-border bg-muted/40" aria-hidden="true">
        <span className="type-caption px-ds-sm py-ds-md text-center text-muted-foreground">Sun</span>
        <span className="type-caption px-ds-sm py-ds-md text-center text-muted-foreground">Mon</span>
        <span className="type-caption px-ds-sm py-ds-md text-center text-muted-foreground">Tue</span>
        <span className="type-caption px-ds-sm py-ds-md text-center text-muted-foreground">Wed</span>
        <span className="type-caption px-ds-sm py-ds-md text-center text-muted-foreground">Thu</span>
        <span className="type-caption px-ds-sm py-ds-md text-center text-muted-foreground">Fri</span>
        <span className="type-caption px-ds-sm py-ds-md text-center text-muted-foreground">Sat</span>
      </div>
      <div className="grid grid-cols-7" aria-label={`${monthTitle} event dates`}>
        {cells.map((date, index) => {
          const key = calendarDateKey(date);
          const inMonth = date.getMonth() === monthNumber - 1;
          const requests = inMonth ? byDay.get(key) ?? [] : [];
          const expanded = expandedDays.includes(key);
          return <section key={key} aria-label={date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} data-outside={!inMonth} className="min-h-36 min-w-0 border-b border-r border-border p-ds-sm data-[outside=true]:bg-muted/40">
            <time dateTime={key} aria-current={key === today ? "date" : undefined} data-today={key === today} data-outside={!inMonth} className="type-caption inline-flex size-8 items-center justify-center rounded-full text-muted-foreground data-[outside=true]:opacity-40 data-[today=true]:bg-primary data-[today=true]:font-bold data-[today=true]:text-primary-foreground">{date.getDate()}</time>
            <ul className="mt-ds-xs space-y-ds-xs">{requests.slice(0, expanded ? undefined : 3).map((request, requestIndex) => <li key={request.id} className="min-w-0">
              <button type="button" onClick={() => setPreviewId(request.id)} aria-label={`${request.name}, ${request.stage}, ${request.source}, ${key}. Preview request.`} aria-haspopup="dialog" data-stage={request.stage}
                className="w-full min-w-0 border border-border bg-muted p-ds-sm text-left text-muted-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[stage=New]:border-warning-foreground/20 data-[stage=New]:bg-warning data-[stage=New]:text-warning-foreground data-[stage=Reviewing]:border-primary data-[stage=Reviewing]:bg-primary data-[stage=Reviewing]:text-primary-foreground data-[stage=Quoted]:border-success-foreground/20 data-[stage=Quoted]:bg-success data-[stage=Quoted]:text-success-foreground">
                <span className="type-label block truncate">{request.name}</span>
                <span className="type-caption mt-ds-xs block truncate">{`${request.stage}${request.archived ? " · Archived" : ""}`}</span>
              </button>
            </li>)}</ul>
            {requests.length > 3 && <button type="button" aria-expanded={expanded} onClick={() => setExpandedDays(previous => expanded ? previous.filter(day => day !== key) : [...previous, key])} className="type-caption mt-ds-xs min-h-11 w-full text-left underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">{expanded ? "Show fewer" : `+${requests.length - 3} more requests`}</button>}
          </section>;
        })}
      </div>
    </div>
    <ul aria-label={`${monthTitle} request agenda`} className="divide-y divide-border md:hidden">
      {monthRequests.map((request, index) => <li key={request.id}>
        <button type="button" onClick={() => setPreviewId(request.id)} aria-haspopup="dialog" data-stage={request.stage} className="flex min-h-16 w-full items-center justify-between gap-ds-md border-l-4 border-border p-ds-lg text-left hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring data-[stage=New]:border-warning-foreground data-[stage=Reviewing]:border-primary data-[stage=Quoted]:border-success-foreground">
          <span className="min-w-0"><time dateTime={request.date} className="type-caption block text-muted-foreground">{quoteEventDate(request)?.toLocaleDateString("en-US", { month: "short", day: "numeric", weekday: "short" })}</time><span className="type-label mt-ds-xs block break-words">{request.name}</span><span className="type-caption block text-muted-foreground">{request.stage}</span></span><ChevronRight size={16} aria-hidden="true" className="shrink-0" />
        </button>
      </li>)}
    </ul>
    <details className="border-b border-border px-ds-lg" open={undated.length > 0 ? true : undefined}>
      <summary className="type-label min-h-12 cursor-pointer py-ds-md focus-visible:outline-2 focus-visible:outline-ring">{`Awaiting an event date (${undated.length})`}</summary>
      <p className="type-body mb-ds-md text-muted-foreground">Flexible, missing or invalid dates stay here rather than being placed on the calendar.</p>
      <ul className="grid gap-ds-sm pb-ds-lg sm:grid-cols-2 lg:grid-cols-3">{undated.map((request, index) => <li key={request.id} className="min-w-0">
        <button type="button" onClick={() => setPreviewId(request.id)} aria-haspopup="dialog" className="min-h-12 w-full border border-border p-ds-md text-left hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring"><span className="type-label block truncate">{request.name}</span><span className="type-caption mt-ds-xs block text-muted-foreground">{`${request.stage} · ${request.flexibleDate ? "Flexible date" : "Date to confirm"}${request.archived ? " · Archived" : ""}`}</span></button>
      </li>)}</ul>
    </details>
    <p className="type-caption px-ds-lg py-ds-md text-muted-foreground">Event dates, not submission dates. Status colors track studio review, not booking confirmation or availability. This calendar uses device-local requests.</p>
    {preview && <QuoteCalendarPreview key={preview.id} request={preview} onClose={() => setPreviewId("")} onOpen={onSelect} />}
  </section>;
}
