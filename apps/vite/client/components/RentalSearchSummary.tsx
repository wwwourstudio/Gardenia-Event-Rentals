import { useRef, type RefObject } from "react";
import { CalendarDays, Check, ChevronDown, CircleAlert } from "lucide-react";
import { dateAfter, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";

type Props = { editing: boolean; onToggle: () => void; inputRef: RefObject<HTMLInputElement>; hasInventory?: boolean };

export function RentalSearchSummary({ editing, onToggle, inputRef, hasInventory = true }: Props) {
  const { eventDate, setEventDate, address, setAddress, eventPlan, setEventPlan } = useRentals();
  const detailsToggle = useRef<HTMLButtonElement>(null);
  const validDate = isEventDate(eventDate);
  const invalidDate = !!eventDate && !validDate;
  return <section aria-label="Your event details" className="rental-event-preferences border border-border bg-secondary p-ds-lg">
    <div className="rental-event-summary grid items-center gap-ds-md md:gap-ds-lg">
      <div className="rental-event-date ds-field min-w-0">
        <label htmlFor="collection-date" data-invalid={invalidDate} className="ds-field-label inline-flex items-center gap-ds-sm data-[invalid=true]:text-destructive"><CalendarDays size={15} strokeWidth={1.3} aria-hidden="true" />Event date</label>
        <input ref={inputRef} id="collection-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={invalidDate} aria-describedby="collection-date-help" className="ds-input min-h-12 w-full border-input bg-background px-ds-md" />
      </div>
      <p id="collection-date-help" aria-live="polite" data-invalid={invalidDate} className="rental-event-hint type-body flex max-w-xl items-start gap-ds-sm text-muted-foreground data-[invalid=true]:text-destructive">{invalidDate && <CircleAlert size={18} aria-hidden="true" className="mt-ds-xs shrink-0" />}<span>{invalidDate ? "Event date: choose today or later." : !hasInventory ? "Share a date, or leave it open for now." : validDate ? "Stock is a snapshot. Gardenia confirms availability before booking." : "Browse freely. Add a date to select quantities for your quote."}</span></p>
      <button ref={detailsToggle} type="button" onClick={onToggle} aria-expanded={editing} aria-controls="rental-search-editor" className="rental-event-toggle type-label inline-flex min-h-12 w-fit items-center gap-ds-sm underline underline-offset-4">
        <span>{editing ? "Hide event details" : address.trim() ? "Edit event details" : "Add event details"}</span><ChevronDown size={15} aria-hidden="true" data-open={editing} className="shrink-0 data-[open=true]:rotate-180" />
      </button>
    </div>
    <div id="rental-search-editor" hidden={!editing} className="mt-ds-lg border-t border-border pt-ds-lg">
      <div className="rental-event-editor grid items-end gap-ds-lg">
        <div className="ds-field">
          <label htmlFor="collection-fulfillment" className="ds-field-label">Delivery or pickup</label>
          <select id="collection-fulfillment" value={eventPlan.fulfillment} onChange={event => setEventPlan(plan => ({ ...plan, fulfillment: event.target.value === "pickup" ? "pickup" : "delivery" }))} className="ds-input min-h-12 w-full bg-background px-ds-md">
            <option value="delivery">Request delivery</option><option value="pickup">Request pickup</option>
          </select>
        </div>
        <div className="ds-field">
          <label htmlFor="collection-address" className="ds-field-label">Venue or address (optional)</label>
          <input id="collection-address" autoComplete="street-address" maxLength={250} value={address} onChange={event => setAddress(event.target.value)} placeholder="Venue or street address" aria-describedby="collection-address-help" className="ds-input min-h-12 w-full bg-background px-ds-md" />
        </div>
        <button type="button" onClick={() => { onToggle(); detailsToggle.current?.focus({ preventScroll: true }); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Check size={15} aria-hidden="true" />Done</button>
      </div>
      <p id="collection-address-help" className="type-caption mt-ds-sm text-muted-foreground">Gardenia confirms delivery eligibility, pickup arrangements and fees.</p>
    </div>
  </section>;
}
