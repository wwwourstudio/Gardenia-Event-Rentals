import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CircleAlert, Plus } from "lucide-react";
import { DeliveryPickupHelp } from "./DeliveryPickupHelp";
import { dateAfter, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";

export function HomeEventSearch() {
  const { eventDate, setEventDate, address, setAddress, eventPlan, setEventPlan } = useRentals();
  const [search, setSearch] = useState("");
  const [dateAttempted, setDateAttempted] = useState(false);
  const dateInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const invalidDate = (!!eventDate && !isEventDate(eventDate)) || dateAttempted;

  return <section id="home-rental-finder" data-no-depth aria-labelledby="home-finder-heading" className="home-finder-section border-y border-border bg-secondary py-ds-2xl">
    <div className="editorial-shell home-finder-layout grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-4">
        <p className="type-caption mb-ds-sm text-muted-foreground">A PLACE TO BEGIN</p>
        <h2 id="home-finder-heading" className="type-heading">Make room<br /><em>for your occasion.</em></h2>
        <p className="type-body mt-ds-md max-w-md text-muted-foreground">Have a date in mind? Find your pieces, or simply explore.</p>
        <Link to="/services" className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground">Explore flowers & styling <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <form role="search" aria-label="Find rental pieces" noValidate className="home-rental-finder min-w-0 lg:col-span-7 lg:col-start-6" onSubmit={event => {
        event.preventDefault();
        if ((eventDate && !isEventDate(eventDate)) || !dateInput.current?.validity.valid) {
          setDateAttempted(true);
          dateInput.current?.focus();
          return;
        }
        setDateAttempted(false);
        const params = new URLSearchParams({ from: "home" });
        if (search.trim()) params.set("search", search.trim());
        navigate(`/rentals?${params.toString()}#rental-collection`);
      }}>
        <div className="home-finder-fields grid items-start gap-ds-md sm:grid-cols-2">
          <div className="ds-field min-w-0">
            <label htmlFor="home-event-date" className="ds-field-label">Event date <span className="type-caption text-muted-foreground">(optional)</span></label>
            <input ref={dateInput} id="home-event-date" name="date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => { setEventDate(event.target.value); setDateAttempted(false); }} aria-invalid={invalidDate} aria-describedby={invalidDate ? "home-event-date-error" : "home-date-note"} className="ds-input min-h-12 w-full" />
            {invalidDate && <p id="home-event-date-error" role="alert" className="type-caption mt-ds-xs flex items-start gap-ds-xs text-destructive"><CircleAlert size={16} aria-hidden="true" className="mt-ds-xs shrink-0" /><span>Event date: choose today or later.</span></p>}
          </div>
          <div className="ds-field min-w-0">
            <label htmlFor="home-rental-search" className="ds-field-label">Find a piece</label>
            <input id="home-rental-search" name="search" type="search" enterKeyHint="search" maxLength={200} value={search} onChange={event => setSearch(event.target.value)} placeholder="Try candlelight or arches" className="ds-input min-h-12 w-full" />
          </div>
        </div>
        <div className="home-finder-actions mt-ds-lg flex flex-wrap items-center gap-x-ds-lg gap-y-ds-sm">
          <button type="submit" className="ds-button ds-button-primary min-h-12 gap-ds-lg">Explore rentals <ArrowRight size={18} strokeWidth={1.2} aria-hidden="true" /></button>
          {eventDate && <button type="button" className="type-label inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground" onClick={() => { setEventDate(""); setDateAttempted(false); dateInput.current?.focus(); }}>Clear date</button>}
        </div>
        <p id="home-date-note" className="type-caption mt-ds-md text-muted-foreground">Browse without a date. Quotes don’t reserve stock.</p>
        <details className="home-event-options group mt-ds-lg border-t border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm"><span>Add venue & delivery details</span><Plus size={17} strokeWidth={1.2} aria-hidden="true" className="shrink-0 group-open:rotate-45" /></summary>
          <p className="type-caption mb-ds-md text-muted-foreground">Optional. These details stay with your quote in this browser.</p>
          <div className="grid items-start gap-ds-lg md:grid-cols-2">
            <div className="ds-field min-w-0">
              <label htmlFor="home-event-address" className="ds-field-label">Venue or address</label>
              <input id="home-event-address" name="address" autoComplete="street-address" maxLength={250} value={address} onChange={event => setAddress(event.target.value)} placeholder="Venue or street address" className="ds-input min-h-12 w-full" />
            </div>
            <fieldset className="ds-radio-group min-w-0">
              <legend className="type-label mb-ds-sm">Delivery or pickup</legend>
              <div className="grid grid-cols-2 border border-input bg-background">
                <label data-selected={eventPlan.fulfillment === "delivery"} className="ds-radio min-h-12 justify-center gap-ds-sm px-ds-sm data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring"><input type="radio" name="home-fulfillment" checked={eventPlan.fulfillment === "delivery"} onChange={() => setEventPlan(plan => ({ ...plan, fulfillment: "delivery" }))} className="sr-only" /><span>Delivery</span></label>
                <label data-selected={eventPlan.fulfillment === "pickup"} className="ds-radio min-h-12 justify-center gap-ds-sm px-ds-sm data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring"><input type="radio" name="home-fulfillment" checked={eventPlan.fulfillment === "pickup"} onChange={() => setEventPlan(plan => ({ ...plan, fulfillment: "pickup" }))} className="sr-only" /><span>Pickup</span></label>
              </div>
            </fieldset>
          </div>
          <DeliveryPickupHelp compact />
        </details>
      </form>
    </div>
  </section>;
}
