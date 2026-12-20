import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { dateAfter, displayDate, useRentals } from "../../lib/rental-store";

export function DashboardSchedule({ onSelect }: { onSelect: (id: string) => void }) {
  const { orders } = useRentals();
  const today = dateAfter(0);
  const monday = -((new Date(`${today}T12:00:00`).getDay() + 6) % 7);
  const [offset, setOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState("");
  const start = dateAfter(monday + offset);
  const end = dateAfter(monday + offset + 6);
  const confirmed = orders.filter(order => !order.sample && order.status === "Confirmed");
  const events = confirmed.filter(order => selectedDate ? order.date === selectedDate : order.date >= start && order.date <= end).sort((a, b) => a.date.localeCompare(b.date) || a.customer.localeCompare(b.customer));
  const nextEvent = confirmed.filter(order => order.date > end && order.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const dates = Array.from({ length: 7 }, (_, index) => ({ value: dateAfter(monday + offset + index), className: `schedule-day-${index}` }));
  const move = (delta: number) => { setOffset(value => value + delta); setSelectedDate(""); };
  const revealNext = () => {
    if (!nextEvent) return;
    const nextDate = new Date(`${nextEvent.date}T12:00:00`);
    const nextMonday = new Date(nextDate); nextMonday.setDate(nextDate.getDate() - ((nextDate.getDay() + 6) % 7));
    setOffset(Math.round((nextMonday.getTime() - new Date(`${dateAfter(monday)}T12:00:00`).getTime()) / 86400000));
    setSelectedDate(nextEvent.date);
  };

  return <section aria-labelledby="schedule-title" className="min-w-0 border border-border bg-card">
    <div className="flex items-center justify-between gap-ds-md border-b border-border p-ds-lg lg:px-ds-xl"><div><h2 id="schedule-title" className="type-body font-bold">Your week, in view</h2><p className="type-caption mt-ds-xs text-muted-foreground">Confirmed events & upcoming occasions.</p></div><Link to="/dashboard/calendar" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring" aria-label="Open full inventory calendar"><ArrowUpRight size={17} strokeWidth={1.5} /></Link></div>
    <div className="p-ds-lg lg:p-ds-xl">
      <div className="flex flex-wrap items-center justify-between gap-ds-sm">
        <p className="type-label">{`${new Date(`${start}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(`${end}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`}</p>
        <div className="flex items-center gap-ds-xs"><button type="button" onClick={() => { setOffset(0); setSelectedDate(""); }} className="ds-button ds-button-secondary min-h-11 border-border">Today</button><button type="button" onClick={() => move(-7)} className="flex size-11 items-center justify-center hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring" aria-label="Previous week"><ChevronLeft size={16} /></button><button type="button" onClick={() => move(7)} className="flex size-11 items-center justify-center hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring" aria-label="Next week"><ChevronRight size={16} /></button></div>
      </div>
      <div className="schedule-date-scroll mt-ds-lg overflow-x-auto pb-ds-xs" role="region" aria-label="Week dates; scroll to view every day" tabIndex={0}><div className="grid min-w-[332px] grid-cols-7 gap-ds-xs" role="group" aria-label="Filter confirmed events by date">
        {dates.map((day, index) => <button key={day.value} type="button" aria-pressed={selectedDate === day.value} aria-current={day.value === today ? "date" : undefined} aria-label={`${displayDate(day.value)}${day.value === today ? ", today" : ""}, ${confirmed.filter(order => order.date === day.value).length} confirmed events`} onClick={() => setSelectedDate(value => value === day.value ? "" : day.value)} className={`flex min-h-24 flex-col items-center justify-center gap-ds-sm border border-transparent py-ds-sm text-muted-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring aria-[current=date]:border-border aria-[current=date]:text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground ${day.className}`}><span className="type-caption">{new Date(`${day.value}T12:00:00`).toLocaleDateString("en-US", { weekday: "narrow" })}</span><span className="type-body font-bold tabular-nums">{new Date(`${day.value}T12:00:00`).getDate()}</span><span aria-hidden="true" data-event={confirmed.some(order => order.date === day.value)} className="size-1 rounded-full bg-transparent data-[event=true]:bg-current" /></button>)}
      </div></div>
      <div className="mt-ds-lg flex items-center justify-between gap-ds-sm border-t border-border pt-ds-lg"><h3 className="type-label">{selectedDate ? displayDate(selectedDate) : "This week’s events"}</h3><span className="type-caption text-muted-foreground" aria-live="polite">{`${events.length} ${events.length === 1 ? "event" : "events"}`}</span></div>
      {events.length > 0 ? <ul className="mt-ds-sm divide-y divide-border">{events.slice(0, 3).map((order, index) => <li key={order.id} className={`weekly-event-${index} py-ds-md`}><button type="button" onClick={() => onSelect(order.id)} className="group flex min-h-14 w-full items-start gap-ds-md text-left focus-visible:outline-2 focus-visible:outline-ring"><span className="flex size-12 shrink-0 flex-col items-center justify-center border border-border bg-secondary"><span className="type-caption uppercase text-muted-foreground">{new Date(`${order.date}T12:00:00`).toLocaleDateString("en-US", { month: "short" })}</span><span className="type-label tabular-nums">{new Date(`${order.date}T12:00:00`).getDate()}</span></span><div className="min-w-0 flex-1"><span className="type-label block group-hover:underline">{order.customer}</span><span className="type-caption mt-ds-xs block text-muted-foreground">{order.eventDetails?.fulfillment === "pickup" ? "Pickup" : "Delivery"}</span>{order.address && <span className="type-caption mt-ds-xs flex items-start gap-ds-xs text-muted-foreground"><MapPin size={12} className="mt-ds-xs shrink-0" aria-hidden="true" />{order.address}</span>}</div><ArrowUpRight size={15} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /></button></li>)}</ul> : <div className="mt-ds-md flex min-h-48 flex-col items-center justify-center bg-secondary/40 p-ds-lg text-center"><CalendarDays size={25} strokeWidth={1.2} className="text-muted-foreground" aria-hidden="true" /><h3 className="type-label mt-ds-md">{selectedDate ? "A clear day on the calendar" : "A little room on the calendar"}</h3><p className="type-caption mt-ds-sm max-w-xs text-muted-foreground">{selectedDate ? "No confirmed events for this date. Select the date again to see the full week." : "No confirmed events this week. New confirmations will appear here."}</p>{nextEvent && <button type="button" onClick={revealNext} className="type-caption mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><span>{`Next event · ${displayDate(nextEvent.date)}`}</span><ArrowRight size={14} aria-hidden="true" /></button>}</div>}
    </div>
    <Link to="/dashboard/calendar" className="type-label flex min-h-14 items-center justify-between gap-ds-sm border-t border-border px-ds-lg py-ds-md hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring lg:px-ds-xl"><span>{events.length > 3 ? `View all ${events.length} events` : "Manage calendar & availability"}</span><ArrowRight size={16} aria-hidden="true" /></Link>
  </section>;
}
