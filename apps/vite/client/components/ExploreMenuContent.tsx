import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, Check, Compass, UserRound } from "lucide-react";
import { dateAfter, displayDate, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { useCustomerAuth } from "../lib/customer-auth";
import type { AccountMode } from "./account/AccountLightbox";

type Props = {
  onNavigate: () => void;
  onOpenAccount: (mode: AccountMode) => void;
  onCompass: () => void;
};

export function ExploreMenuContent({ onNavigate, onOpenAccount, onCompass }: Props) {
  const { eventDate, setEventDate, cart } = useRentals();
  const { account, initializing, ready, connectionError } = useCustomerAuth();
  const [draftDate, setDraftDate] = useState(eventDate);
  const [dateError, setDateError] = useState("");
  const [dateFeedback, setDateFeedback] = useState("");
  const dateInput = useRef<HTMLInputElement>(null);
  useEffect(() => { setDraftDate(eventDate); }, [eventDate]);
  const linkClass = "type-body flex min-h-12 items-center justify-between gap-ds-sm border-b border-border py-ds-sm text-foreground hover:bg-secondary aria-[current=page]:underline aria-[current=page]:underline-offset-4";
  const applyDate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draftDate && !isEventDate(draftDate)) {
      setDateError("Choose today or a future date.");
      setDateFeedback("");
      dateInput.current?.focus();
      return;
    }
    setEventDate(draftDate);
    setDateError("");
    setDateFeedback(draftDate ? `Quote date: ${displayDate(draftDate)}. Availability still needs confirmation.` : "Event date cleared. You can keep exploring.");
  };
  return <>
    <div className="explore-columns grid gap-ds-lg p-ds-lg">
      <section aria-labelledby="explore-discover-title" className="min-w-0">
        <h3 id="explore-discover-title" className="type-heading mb-ds-sm">Discover</h3>
        <nav aria-label="Discover Gardenia" className="explore-links flex flex-col">
          <NavLink end to="/" onClick={onNavigate} className={linkClass}>Home<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <NavLink to="/about" onClick={onNavigate} className={linkClass}>About<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <NavLink to="/services" onClick={onNavigate} className={linkClass}>Services<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <NavLink to="/gallery" onClick={onNavigate} className={linkClass}>Galleries<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <NavLink to="/journal" onClick={onNavigate} className={linkClass}>Journal<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
        </nav>
      </section>
      <section aria-labelledby="explore-create-title" className="min-w-0">
        <h3 id="explore-create-title" className="type-heading mb-ds-sm">Create</h3>
        <nav aria-label="Plan your celebration" className="explore-links flex flex-col">
          <NavLink to="/rentals" onClick={onNavigate} className={linkClass}>Rentals<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <NavLink to="/inspiration" onClick={onNavigate} className={linkClass}>Atelier<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <NavLink to="/custom-pieces" onClick={onNavigate} className={linkClass}>Custom pieces<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <NavLink to="/planner" onClick={onNavigate} className={linkClass}>Planning desk<ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></NavLink>
          <button type="button" onClick={onCompass} className="type-body flex min-h-12 items-center justify-between gap-ds-sm border-b border-border py-ds-sm text-left text-foreground hover:bg-secondary">Compass guide<Compass size={17} strokeWidth={1.3} aria-hidden="true" /></button>
        </nav>
      </section>
      <section aria-labelledby="explore-event-title" className="explore-event min-w-0 border border-border bg-secondary p-ds-md">
        <h3 id="explore-event-title" className="type-heading mb-ds-sm">Your event</h3>
        <div className="explore-event-grid grid gap-ds-sm">
        <form noValidate onSubmit={applyDate} className="ds-field min-w-0">
          <label htmlFor="explore-event-date" className="ds-field-label inline-flex items-center gap-ds-sm"><CalendarDays size={16} strokeWidth={1.4} aria-hidden="true" />Event date</label>
          <div className="explore-date-controls grid grid-cols-[minmax(0,1fr)_auto] gap-ds-sm">
            <input ref={dateInput} id="explore-event-date" type="date" min={dateAfter(0)} value={draftDate} onChange={event => { setDraftDate(event.target.value); setDateError(""); setDateFeedback(""); }} aria-invalid={Boolean(dateError)} aria-describedby={dateError ? "explore-date-hint explore-date-error" : "explore-date-hint"} className="ds-input type-body min-h-12 w-full min-w-0 bg-background" />
            <button type="submit" className="ds-button ds-button-secondary min-h-12 px-ds-md" aria-label="Apply event date">Apply</button>
          </div>
          <p id="explore-date-hint" className="type-caption text-muted-foreground">Optional. Added to your rental quote, not a reservation.</p>
          {dateError && <p id="explore-date-error" role="alert" className="type-caption text-destructive">{dateError}</p>}
          <p role="status" aria-atomic="true" className="type-caption flex items-start gap-ds-xs text-accent-foreground empty:hidden">{dateFeedback && <><Check size={16} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>{dateFeedback}</span></>}</p>
        </form>
        <nav aria-label="Event planning actions" className="flex min-w-0 flex-col">
          <Link to="/rentals#collection-date" onClick={onNavigate} className="type-label flex min-h-12 items-center justify-between gap-ds-sm text-foreground underline underline-offset-4">Date & delivery details<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></Link>
          <Link to="/request-quote" onClick={onNavigate} className="ds-button ds-button-primary min-h-12 w-full justify-between gap-ds-sm">Plan with the studio<ArrowRight size={17} className="shrink-0" aria-hidden="true" /></Link>
          <Link to="/contact" onClick={onNavigate} className="type-label mt-ds-xs flex min-h-11 items-center justify-between gap-ds-sm text-foreground hover:underline hover:underline-offset-4">Contact Gardenia<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></Link>
        </nav>
        </div>
      </section>
    </div>
    <footer className="explore-footer flex flex-wrap items-center justify-between gap-x-ds-lg gap-y-ds-sm border-t border-border px-ds-lg py-ds-md">
      <div className="explore-account-summary flex min-w-0 items-center gap-ds-sm">
        <UserRound size={19} strokeWidth={1.3} className="shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="type-label break-words">{account ? account.name || "Your Gardenia account" : "Your Gardenia account"}</p>
          <p className="type-caption text-muted-foreground">{initializing ? "Checking account…" : connectionError ? "Account status unavailable. View status to retry." : !ready ? "Not connected · no account needed to explore." : account ? "Profile, settings & sign out" : "Browse freely. Sign in when you need to."}</p>
        </div>
      </div>
      <div className="explore-account-actions flex flex-wrap items-center gap-x-ds-md gap-y-ds-xs">
        <button type="button" onClick={() => onOpenAccount("login")} className="type-label inline-flex min-h-12 items-center text-foreground underline underline-offset-4">{initializing || connectionError || !ready ? "Account status" : account ? "Profile & settings" : "Log in"}</button>
        {ready && !initializing && !connectionError && !account && <button type="button" onClick={() => onOpenAccount("signup")} className="type-label inline-flex min-h-12 items-center text-foreground underline underline-offset-4">Sign up</button>}
        <Link to="/quote" onClick={onNavigate} className="type-label inline-flex min-h-12 items-center gap-ds-sm text-foreground hover:underline hover:underline-offset-4"><span>{cart.length ? `My rental quote (${cart.reduce((sum, line) => sum + line.quantity, 0)})` : "My rental quote"}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
        <Link to="/dashboard" onClick={onNavigate} className="type-caption inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground hover:underline hover:underline-offset-4">Team dashboard<ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
    </footer>
  </>;
}
