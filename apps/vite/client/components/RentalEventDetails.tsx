import type { RefObject } from "react";
import { CalendarDays, Check, MapPin, Truck } from "lucide-react";
import { dateAfter, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { DeliveryPickupHelp } from "./DeliveryPickupHelp";

export function RentalEventDetails({ inputRef, surface = "default" }: { inputRef: RefObject<HTMLInputElement>; surface?: "default" | "home" }) {
  const { eventDate, setEventDate, address, setAddress, eventPlan, setEventPlan } = useRentals();
  const validDate = isEventDate(eventDate);
  return <div id="rental-event-details" data-surface={surface} className="scroll-mt-ds-xl border border-border bg-secondary/60 p-ds-lg data-[surface=home]:bg-background lg:p-ds-xl">
    {surface !== "home" && <div className="mb-ds-xl flex flex-wrap items-center justify-between gap-ds-sm">
      <h3 className="type-label inline-flex items-center gap-ds-sm"><CalendarDays size={18} strokeWidth={1.2} />Your event details</h3>
      <p className="type-caption text-pretty text-muted-foreground">Kept with your quote in this browser.</p>
    </div>}
    <div className="grid items-start gap-ds-xl md:grid-cols-2 xl:grid-cols-[1fr_1.4fr_1fr]">
      <div className="ds-field">
        <label htmlFor="collection-date" className="ds-field-label">Event date</label>
        <input ref={inputRef} id="collection-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={!!eventDate && !validDate} aria-describedby={surface === "home" && !eventDate ? "home-date-note" : "collection-date-help"} className="ds-input min-h-12 w-full min-w-0 border-border" />
        {(surface !== "home" || !!eventDate) && <p id="collection-date-help" aria-live="polite" data-invalid={!!eventDate && !validDate} className="type-caption mt-ds-xs flex items-center gap-ds-xs text-muted-foreground data-[invalid=true]:text-destructive">{validDate && <Check size={13} aria-hidden="true" />}<span>{eventDate && !validDate ? "Choose today or a future date." : validDate ? "Date added. Availability needs studio confirmation." : "No date yet? You’re welcome to browse."}</span></p>}
      </div>
      <div className="ds-field">
        <label htmlFor="collection-address" className="ds-field-label inline-flex items-center gap-ds-sm"><MapPin size={14} strokeWidth={1.4} />Venue or address <span className="type-caption text-muted-foreground">(optional)</span></label>
        <input id="collection-address" autoComplete="street-address" maxLength={250} value={address} onChange={event => setAddress(event.target.value)} placeholder="Venue or street address" aria-describedby={surface === "home" ? undefined : "collection-address-help"} className="ds-input min-h-12 w-full border-border" />
        {surface !== "home" && <p id="collection-address-help" className="type-caption mt-ds-xs text-muted-foreground">Delivery eligibility is checked before booking.</p>}
      </div>
      <fieldset className="ds-radio-group md:col-span-2 xl:col-span-1">
        <legend className="type-label mb-ds-xs">Delivery or pickup</legend>
        <div className="grid grid-cols-2 border border-border bg-background">
          <label data-selected={eventPlan.fulfillment === "delivery"} className="ds-radio min-h-12 justify-center gap-ds-sm px-ds-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground">
            <input type="radio" name="collection-fulfillment" className="sr-only" checked={eventPlan.fulfillment === "delivery"} onChange={() => setEventPlan(plan => ({ ...plan, fulfillment: "delivery" }))} /><Truck size={16} strokeWidth={1.2} aria-hidden="true" /><span>Delivery</span>
          </label>
          <label data-selected={eventPlan.fulfillment === "pickup"} className="ds-radio min-h-12 justify-center gap-ds-sm px-ds-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground">
            <input type="radio" name="collection-fulfillment" className="sr-only" checked={eventPlan.fulfillment === "pickup"} onChange={() => setEventPlan(plan => ({ ...plan, fulfillment: "pickup" }))} /><span>Pickup</span>
          </label>
        </div>
        {surface !== "home" && <p className="type-caption mt-ds-xs text-muted-foreground">Arrangements are confirmed with Gardenia.</p>}
      </fieldset>
    </div>
    {surface !== "home" && <DeliveryPickupHelp />}
  </div>;
}
