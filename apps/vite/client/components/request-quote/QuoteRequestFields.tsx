import { dateAfter } from "../../lib/rental-store";
import { InspirationBrief } from "../inspiration/InspirationBrief";
import { QuoteRequestReview } from "./QuoteRequestReview";
import { InquiryInspirationBoard } from "./InquiryInspirationBoard";
import type { QuoteRequestController, QuoteRequestDraft } from "./useQuoteRequest";

const occasions = ["Wedding", "Engagement celebration", "Private dinner", "Corporate event", "Birthday", "Baby or bridal shower", "Another beautiful occasion"];
const budgets = ["Under $2,500", "$2,500–$5,000", "$5,000–$10,000", "$10,000–$20,000", "$20,000+"];

export function QuoteRequestFields({ controller }: { controller: QuoteRequestController }) {
  const { draft, update, toggleService, step, issues } = controller;
  const feedback = (key: keyof QuoteRequestDraft, hint?: string) => ({ "aria-invalid": Boolean(issues[key]), "aria-describedby": [hint, issues[key] ? `rq-${key}-error` : ""].filter(Boolean).join(" ") || undefined });

  if (step === 0) return <div className="grid gap-ds-lg sm:grid-cols-2">
    <div className="ds-field sm:col-span-2">
      <label htmlFor="rq-occasion" className="ds-field-label">Occasion *</label>
      <select id="rq-occasion" name="occasion" required value={draft.occasion} onChange={event => update("occasion", event.target.value)} {...feedback("occasion")} className="ds-input type-body min-h-12 w-full px-ds-md">
        <option value="">Choose your occasion</option>
        {draft.occasion && !occasions.includes(draft.occasion) && <option value={draft.occasion}>{draft.occasion}</option>}
        <option>Wedding</option><option>Engagement celebration</option><option>Private dinner</option><option>Corporate event</option><option>Birthday</option><option>Baby or bridal shower</option><option>Another beautiful occasion</option>
      </select>
      {issues.occasion && <p id="rq-occasion-error" className="type-caption text-destructive">{issues.occasion}</p>}
    </div>
    <div className="ds-field">
      <label htmlFor="rq-date" className="ds-field-label">Event date *</label>
      <input id="rq-date" name="date" type="date" min={dateAfter(0)} required={!draft.flexibleDate} disabled={draft.flexibleDate} value={draft.date} onChange={event => update("date", event.target.value)} {...feedback("date")} className="ds-input type-body min-h-12 w-full min-w-0 px-ds-md disabled:opacity-50" />
      <label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm text-muted-foreground"><input type="checkbox" checked={draft.flexibleDate} onChange={event => update("flexibleDate", event.target.checked)} className="size-4 shrink-0 accent-primary" /><span>Flexible or still deciding</span></label>
      {issues.date && <p id="rq-date-error" className="type-caption text-destructive">{issues.date}</p>}
    </div>
    <div className="ds-field">
      <label htmlFor="rq-guests" className="ds-field-label">Estimated guests <span className="type-caption text-muted-foreground">(optional)</span></label>
      <input id="rq-guests" name="guests" type="number" inputMode="numeric" min="1" max="100000" step="1" value={draft.guests} onChange={event => update("guests", event.target.value)} placeholder="e.g. 100" {...feedback("guests")} className="ds-input type-body min-h-12 w-full px-ds-md" />
      {issues.guests && <p id="rq-guests-error" className="type-caption text-destructive">{issues.guests}</p>}
    </div>
    <div className="ds-field sm:col-span-2">
      <label htmlFor="rq-venue" className="ds-field-label">Venue or city <span className="type-caption text-muted-foreground">(optional)</span></label>
      <input id="rq-venue" name="venue" type="text" maxLength={200} value={draft.venue} onChange={event => update("venue", event.target.value)} placeholder="Venue name or general area" {...feedback("venue")} className="ds-input type-body min-h-12 w-full px-ds-md" />
      {issues.venue && <p id="rq-venue-error" className="type-caption text-destructive">{issues.venue}</p>}
    </div>
  </div>;

  if (step === 1) return <div className="space-y-ds-lg">
    <fieldset aria-describedby={issues.services ? "rq-services-error" : undefined}>
      <legend className="ds-field-label mb-ds-sm">What would you like help with? *</legend>
      <div className="grid gap-ds-sm sm:grid-cols-2">
        <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input px-ds-md py-ds-sm has-[:checked]:border-primary has-[:checked]:bg-secondary"><input id="rq-services" type="checkbox" checked={draft.services.includes("Floral design")} onChange={() => toggleService("Floral design")} {...feedback("services")} className="size-4 shrink-0 accent-primary" /><span>Floral design</span></label>
        <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input px-ds-md py-ds-sm has-[:checked]:border-primary has-[:checked]:bg-secondary"><input type="checkbox" checked={draft.services.includes("Event styling")} onChange={() => toggleService("Event styling")} className="size-4 shrink-0 accent-primary" /><span>Event styling</span></label>
        <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input px-ds-md py-ds-sm has-[:checked]:border-primary has-[:checked]:bg-secondary"><input type="checkbox" checked={draft.services.includes("Curated rentals")} onChange={() => toggleService("Curated rentals")} className="size-4 shrink-0 accent-primary" /><span>Curated rentals</span></label>
        <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input px-ds-md py-ds-sm has-[:checked]:border-primary has-[:checked]:bg-secondary"><input type="checkbox" checked={draft.services.includes("Custom installations")} onChange={() => toggleService("Custom installations")} className="size-4 shrink-0 accent-primary" /><span>Custom pieces</span></label>
      </div>
      <label className="type-caption mt-ds-xs flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={draft.services.includes("Help me decide")} onChange={() => toggleService("Help me decide")} className="size-4 shrink-0 accent-primary" /><span>Still exploring — help me decide</span></label>
      {issues.services && <p id="rq-services-error" className="type-caption text-destructive">{issues.services}</p>}
    </fieldset>
    <div className="grid gap-ds-lg sm:grid-cols-2">
      <div className="ds-field"><label htmlFor="rq-budget" className="ds-field-label">Planning budget <span className="type-caption text-muted-foreground">(optional)</span></label><select id="rq-budget" value={draft.budget} onChange={event => update("budget", event.target.value)} className="ds-input type-body min-h-12 w-full px-ds-md"><option value="">I’d like guidance</option>{draft.budget && !budgets.includes(draft.budget) && <option value={draft.budget}>{draft.budget}</option>}<option>Under $2,500</option><option>$2,500–$5,000</option><option>$5,000–$10,000</option><option>$10,000–$20,000</option><option>$20,000+</option></select></div>
      <div className="ds-field"><label htmlFor="rq-fulfillment" className="ds-field-label">Delivery & setup</label><select id="rq-fulfillment" value={draft.fulfillment} onChange={event => update("fulfillment", event.target.value)} className="ds-input type-body min-h-12 w-full px-ds-md"><option>Not sure yet</option><option>Delivery & setup</option><option>Pickup (rentals only)</option></select></div>
    </div>
    <p className="type-caption text-muted-foreground">Budget is a planning guide, not a price or minimum. Delivery and pickup require studio approval.</p>
    <div className="ds-field"><label htmlFor="rq-vision" className="ds-field-label">A few words about your vision <span className="type-caption text-muted-foreground">(optional)</span></label><textarea id="rq-vision" rows={3} maxLength={5000} value={draft.vision} onChange={event => update("vision", event.target.value)} placeholder="Colors, mood, or the details you love…" {...feedback("vision")} className="ds-input type-body w-full resize-y p-ds-md" />{issues.vision && <p id="rq-vision-error" className="type-caption text-destructive">{issues.vision}</p>}</div>
    <details open={controller.board.photos.length > 0 || Boolean(controller.atelierBoard) || Boolean(issues.inspiration) || Boolean(draft.inspiration) || undefined} className="group border-t border-border pt-ds-sm">
      <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden"><span>Add inspiration photos <span className="type-caption text-muted-foreground">(optional)</span></span><span aria-hidden="true" className="type-heading leading-none text-muted-foreground group-open:rotate-45 motion-safe:transition-transform">+</span></summary>
      <div className="space-y-ds-lg pt-ds-md">
        <InquiryInspirationBoard controller={controller} />
        {!controller.atelierBoard && <InspirationBrief disabled={controller.sending} />}
      </div>
    </details>
  </div>;

  if (step === 2) return <div className="grid gap-ds-lg sm:grid-cols-2">
    <div className="ds-field sm:col-span-2"><label htmlFor="rq-name" className="ds-field-label">Full name *</label><input id="rq-name" name="name" type="text" autoComplete="name" required maxLength={150} value={draft.name} onChange={event => update("name", event.target.value)} placeholder="First and last name" {...feedback("name")} className="ds-input type-body min-h-12 w-full px-ds-md" />{issues.name && <p id="rq-name-error" className="type-caption text-destructive">{issues.name}</p>}</div>
    <div className="ds-field"><label htmlFor="rq-email" className="ds-field-label">Email address *</label><input id="rq-email" name="email" type="email" autoComplete="email" required maxLength={254} value={draft.email} onChange={event => update("email", event.target.value)} placeholder="you@example.com" {...feedback("email")} className="ds-input type-body min-h-12 w-full px-ds-md" />{issues.email && <p id="rq-email-error" className="type-caption text-destructive">{issues.email}</p>}</div>
    <div className="ds-field"><label htmlFor="rq-phone" className="ds-field-label">Phone number <span className="type-caption text-muted-foreground">(optional)</span></label><input id="rq-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} value={draft.phone} onChange={event => update("phone", event.target.value)} placeholder="Your preferred number" {...feedback("phone")} className="ds-input type-body min-h-12 w-full px-ds-md" />{issues.phone && <p id="rq-phone-error" className="type-caption text-destructive">{issues.phone}</p>}</div>
    <div className="border-t border-border pt-ds-md sm:col-span-2"><label className="type-body flex min-h-11 cursor-pointer items-start gap-ds-sm"><input id="rq-consent" type="checkbox" required checked={draft.consent} onChange={event => update("consent", event.target.checked)} {...feedback("consent", "rq-consent-help")} className="mt-ds-xs size-4 shrink-0 accent-primary" /><span>Gardenia may contact me about this inquiry.</span></label><p id="rq-consent-help" className="type-caption text-muted-foreground">For your event conversation only, not marketing.</p>{issues.consent && <p id="rq-consent-error" className="type-caption mt-ds-sm text-destructive">{issues.consent}</p>}</div>
  </div>;

  return <QuoteRequestReview controller={controller} />;
}
