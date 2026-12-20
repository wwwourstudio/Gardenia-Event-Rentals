import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

type ServiceChoice = "floral" | "design" | "rentals" | "custom";
const recommendations: Record<ServiceChoice, { label: string; title: string; description: string; preparation: string; note: string; href: string; action: string }> = {
  floral: {
    label: "FLORAL DESIGN",
    title: "Begin with blooms.",
    description: "Bouquets, ceremony flowers and centerpieces in your palette.",
    preparation: "Your date, venue, guest count and favorite colors.",
    note: "Floral design can be requested on its own.",
    href: "/contact?service=floral#inquiry",
    action: "Start a floral inquiry",
  },
  design: {
    label: "EVENT DESIGN & STYLING",
    title: "The full picture.",
    description: "Flowers, décor and styling for a setting that feels connected.",
    preparation: "Your date, venue, guest count and budget range.",
    note: "Your proposal defines the scope and logistics.",
    href: "/contact?service=design#inquiry",
    action: "Start a styling inquiry",
  },
  rentals: {
    label: "CURATED RENTALS",
    title: "Find your pieces.",
    description: "Statement pieces and finishing touches for your own design.",
    preparation: "Event dates, quantities and venue address.",
    note: "A quote doesn’t reserve items or hold your date.",
    href: "/rentals",
    action: "Browse rentals",
  },
  custom: {
    label: "CUSTOM CREATIONS",
    title: "Make it your own.",
    description: "A backdrop, arch or installation considered for your space.",
    preparation: "Your date, venue, budget, dimensions and inspiration.",
    note: "Feasibility and pricing require studio review.",
    href: "/custom-pieces",
    action: "Explore custom pieces",
  },
};

export function ServiceStartingPoint() {
  const [choice, setChoice] = useState<ServiceChoice>("design");
  const recommendation = recommendations[choice];
  return <section id="find-your-fit" tabIndex={-1} aria-labelledby="starting-point-title" className="services-starting-point services-anchor editorial-shell pb-ds-2xl lg:pb-ds-3xl">
    <div className="services-starting-layout grid items-center gap-ds-2xl border-t border-border pt-ds-2xl lg:grid-cols-12 lg:pt-ds-3xl">
      <div className="lg:col-span-5">
        <p className="type-label mb-ds-lg text-muted-foreground">FIND YOUR STARTING POINT</p>
        <h2 id="starting-point-title" className="type-heading">A little direction.<br /><em>A clearer next step.</em></h2>
        <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Choose what you have in mind. We’ll help with the rest.</p>
        <fieldset className="services-choices ds-radio-group mt-ds-xl">
          <legend className="type-label mb-ds-md">Where would you like help?</legend>
          <label className="ds-radio gap-ds-md border-t border-border px-ds-md py-ds-md hover:bg-secondary has-[:checked]:bg-secondary has-[:checked]:text-foreground">
            <input type="radio" name="service-start" value="floral" checked={choice === "floral"} onChange={() => setChoice("floral")} aria-controls="service-recommendation" />
            <span className="type-label">Floral design</span>
          </label>
          <label className="ds-radio gap-ds-md border-t border-border px-ds-md py-ds-md hover:bg-secondary has-[:checked]:bg-secondary has-[:checked]:text-foreground">
            <input type="radio" name="service-start" value="design" checked={choice === "design"} onChange={() => setChoice("design")} aria-controls="service-recommendation" />
            <span className="type-label">Event design & styling</span>
          </label>
          <label className="ds-radio gap-ds-md border-t border-border px-ds-md py-ds-md hover:bg-secondary has-[:checked]:bg-secondary has-[:checked]:text-foreground">
            <input type="radio" name="service-start" value="rentals" checked={choice === "rentals"} onChange={() => setChoice("rentals")} aria-controls="service-recommendation" />
            <span className="type-label">Curated rentals</span>
          </label>
          <label className="ds-radio gap-ds-md border-y border-border px-ds-md py-ds-md hover:bg-secondary has-[:checked]:bg-secondary has-[:checked]:text-foreground">
            <input type="radio" name="service-start" value="custom" checked={choice === "custom"} onChange={() => setChoice("custom")} aria-controls="service-recommendation" />
            <span className="type-label">Custom creations</span>
          </label>
        </fieldset>
        <p role="status" aria-atomic="true" className="sr-only">{`${recommendation.label} selected. ${recommendation.description} Your next step: ${recommendation.action}.`}</p>
      </div>
      <aside id="service-recommendation" tabIndex={-1} aria-labelledby="service-recommendation-title" className="services-recommendation bg-secondary p-ds-lg md:p-ds-xl lg:col-span-6 lg:col-start-7 lg:p-ds-2xl">
        <p className="type-label text-muted-foreground">{recommendation.label}</p>
        <h3 id="service-recommendation-title" className="public-card-title type-heading mt-ds-lg">{recommendation.title}</h3>
        <p className="type-body mt-ds-md text-muted-foreground">{recommendation.description}</p>
        <p className="type-label mt-ds-xl border-t border-border pt-ds-lg">Helpful to have</p>
        <p className="type-body mt-ds-sm text-muted-foreground">{recommendation.preparation}</p>
        <p className="type-body mt-ds-md text-muted-foreground">{recommendation.note}</p>
        <Link to={recommendation.href} className="ds-button ds-button-primary luxury-action mt-ds-xl w-full justify-between whitespace-normal text-left"><span>{recommendation.action}</span><ArrowUpRight size={18} strokeWidth={1.2} className="shrink-0" aria-hidden="true" /></Link>
        <Link to="/contact#inquiry" className="type-label mt-ds-md inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground">Still deciding? Ask the studio.</Link>
      </aside>
    </div>
  </section>;
}

export function CelebrationProcess() {
  return <section id="our-process" tabIndex={-1} aria-labelledby="process-title" className="services-section services-anchor bg-secondary py-ds-2xl lg:py-ds-3xl">
    <div className="editorial-shell">
      <div className="grid items-end gap-ds-lg lg:grid-cols-12">
        <div className="lg:col-span-6"><p className="type-label mb-ds-lg text-muted-foreground">HOW WE WORK TOGETHER</p><h2 id="process-title" className="type-heading">From your first idea<br /><em>to a clear plan.</em></h2></div>
        <p className="type-body max-w-lg text-muted-foreground lg:col-span-5 lg:col-start-8">No finished mood board needed. Start with what you know.</p>
      </div>
      <ol className="services-process-list mt-ds-2xl grid gap-ds-xl lg:grid-cols-3 lg:gap-ds-2xl">
        <li className="border-t border-border pt-ds-lg"><span className="type-caption text-muted-foreground" aria-hidden="true">01</span><h3 className="public-card-title type-heading mt-ds-md">Share your plans.</h3><p className="type-body mt-ds-md max-w-md text-pretty text-muted-foreground">Tell us your date, venue, priorities and inspiration.</p></li>
        <li className="border-t border-border pt-ds-lg"><span className="type-caption text-muted-foreground" aria-hidden="true">02</span><h3 className="public-card-title type-heading mt-ds-md">Refine the details.</h3><p className="type-body mt-ds-md max-w-md text-pretty text-muted-foreground">Review a proposal with scope, pricing and logistics.</p></li>
        <li className="border-t border-border pt-ds-lg"><span className="type-caption text-muted-foreground" aria-hidden="true">03</span><h3 className="public-card-title type-heading mt-ds-md">Confirm together.</h3><p className="type-body mt-ds-md max-w-md text-pretty text-muted-foreground">Agree on terms and any required payment before studio confirmation.</p></li>
      </ol>
      <p className="type-body mt-ds-xl border-t border-border pt-ds-lg text-muted-foreground">Inquiries and quotes do not reserve dates or inventory.</p>
    </div>
  </section>;
}

export function ServiceQuestions() {
  return <section id="service-questions" tabIndex={-1} aria-labelledby="services-questions-title" className="services-section services-anchor editorial-shell py-ds-2xl lg:py-ds-3xl">
    <div className="grid items-start gap-ds-2xl lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="type-label mb-ds-lg text-muted-foreground">THE PRACTICAL DETAILS</p>
        <h2 id="services-questions-title" className="type-heading">Before we<br /><em>begin.</em></h2>
        <Link to="/contact" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-md border-b border-foreground hover:text-muted-foreground">Ask the studio <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
      </div>
      <div className="services-faq-list lg:col-span-7 lg:col-start-6">
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Can I choose just one service?<Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-xl text-pretty text-muted-foreground">Yes. Choose flowers, rental pieces or a custom element on its own. Full event styling is optional.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">What if I’m still deciding?<Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-xl text-pretty text-muted-foreground">Share what you know. A venue, guest count and budget range help us explore a direction; estimates are welcome.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">How does delivery work?<Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-md text-pretty text-muted-foreground">Rental delivery requires eligibility within 25 miles of the owner-confirmed dispatch location.</p>
          <p className="type-body max-w-2xl pb-ds-xl text-muted-foreground">The studio separately confirms access, timing, fees, setup and pickup.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Does an inquiry hold my date?<Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-xl text-pretty text-muted-foreground">No. Inquiries and quotes reserve nothing. Bookings require studio confirmation, agreed terms and any required payment.</p>
        </details>
        <details className="group border-y border-border">
          <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Can you make something bespoke?<Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="type-body max-w-2xl pb-ds-md text-pretty text-muted-foreground">Share your idea, venue and date. We’ll review feasibility and pricing before confirming a build.</p>
          <Link to="/custom-pieces" className="type-label mb-ds-lg inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">Explore custom pieces <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
        </details>
      </div>
    </div>
  </section>;
}

export function ServicesInvitation() {
  return <section aria-labelledby="services-invitation-title" className="services-section bg-secondary py-ds-2xl lg:py-ds-3xl">
    <div className="editorial-shell grid items-center gap-ds-2xl lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="type-label mb-ds-lg text-muted-foreground">LET’S BEGIN</p>
        <h2 id="services-invitation-title" className="type-heading">Your occasion.<br /><em>Thoughtfully together.</em></h2>
        <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Share your date and what you’re imagining. We’ll take it from there.</p>
        <div className="services-invitation-actions mt-ds-xl flex flex-wrap items-center gap-ds-xl">
          <Link to="/request-quote#quote-request" className="ds-button ds-button-primary luxury-action w-full whitespace-normal sm:w-auto">Start an inquiry <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" className="shrink-0" /></Link>
          <Link to="/gallery" className="type-label inline-flex min-h-12 items-center gap-ds-md border-b border-foreground hover:text-muted-foreground">View the gallery <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
        </div>
        <p className="type-body mt-ds-lg max-w-lg text-muted-foreground">The studio confirms dates and services; an inquiry is not a booking.</p>
      </div>
      <figure className="services-invitation-figure lg:col-span-4 lg:col-start-9">
        <div className="aspect-[5/4] overflow-hidden bg-muted lg:aspect-[4/5]">
          <WebsitePhoto slot="services.planning" width={600} height={750} sizes="(min-width: 1536px) 450px, (min-width: 1024px) 32vw, (min-width: 640px) 65vw, 100vw" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </div>
      </figure>
    </div>
  </section>;
}
