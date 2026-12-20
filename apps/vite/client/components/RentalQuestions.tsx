import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";

export function RentalQuestions() {
  return <section id="rental-questions" aria-labelledby="rental-questions-title" className="bg-background">
    <div className="editorial-shell grid items-start gap-ds-xl py-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="lg:col-span-4">
        <h2 id="rental-questions-title" className="type-heading">Good to <em>know.</em></h2>
        <Link to="/contact?service=rentals#inquiry" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-md underline underline-offset-4">Ask Gardenia <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="min-w-0 lg:col-span-7 lg:col-start-6">
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Can I browse without a date?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-lg text-muted-foreground">Yes. Add a current or future date when you’re ready to select quantities. You can review everything before requesting a quote, with no payment due.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">When are pieces reserved?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-lg text-muted-foreground">Only after Gardenia confirms availability, you agree to the terms and the required payment is made. A quote request is not a hold.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Do you deliver?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-lg text-muted-foreground">Delivery is subject to eligibility within 25 miles of Gardenia’s confirmed dispatch location. Share your venue address so the studio can confirm access, timing and fees.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Can I collect and return rentals?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-lg text-muted-foreground">Request pickup in your event details. Confirm eligible pieces, collection location, return times and suitable transport with Gardenia before traveling.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Are setup and collection included?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-lg text-muted-foreground">Not automatically. Setup, installation and post-event collection are agreed and quoted separately.</p>
        </details>
        <details className="group border-y border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Are flowers and styling included?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-lg text-muted-foreground">Only what the listing specifies is included. Event photos are inspiration; flowers and styling are quoted separately.</p>
        </details>
      </div>
    </div>
  </section>;
}
