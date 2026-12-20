import { useId } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { dateAfter, useRentals } from "../lib/rental-store";

export function DateSearch() {
  const { eventDate, setEventDate, address, setAddress } = useRentals();
  const navigate = useNavigate();
  const id = useId();
  return <section aria-label="Find rentals for your event" className="bg-secondary">
    <form onSubmit={e => { e.preventDefault(); navigate("/rentals?available=true"); }} className="mx-auto grid max-w-[1600px] items-center gap-ds-lg px-ds-lg py-ds-xl md:grid-cols-2 lg:grid-cols-[1.05fr_0.85fr_1fr_auto] lg:px-ds-2xl">
      <div><h2 className="type-heading">Let’s set the date.</h2><p className="type-caption mt-ds-xs text-muted-foreground">Your vision, our collection. Find your perfect pieces.</p></div>
      <div className="ds-field border-b border-border lg:border-b-0 lg:border-l lg:pl-ds-xl"><label htmlFor={`${id}-date`} className="type-caption flex items-center gap-ds-sm text-muted-foreground"><CalendarDays size={15} strokeWidth={1.5} /> YOUR EVENT DATE</label><input id={`${id}-date`} type="date" min={dateAfter(0)} required value={eventDate} onChange={e => setEventDate(e.target.value)} className="ds-input border-0 bg-transparent px-ds-md" /></div>
      <div className="ds-field border-b border-border lg:border-b-0 lg:border-l lg:pl-ds-xl"><label htmlFor={`${id}-location`} className="type-caption flex items-center gap-ds-sm text-muted-foreground"><MapPin size={15} strokeWidth={1.5} /> WHERE WE’RE CELEBRATING</label><input id={`${id}-location`} placeholder="Event address or ZIP code" value={address} onChange={e => setAddress(e.target.value)} className="ds-input w-full border-0 bg-transparent px-ds-md" /></div>
      <button className="ds-button ds-button-primary gap-ds-xl px-ds-lg py-ds-md" type="submit">Find my rentals <ArrowRight size={17} /></button>
    </form>
  </section>;
}
