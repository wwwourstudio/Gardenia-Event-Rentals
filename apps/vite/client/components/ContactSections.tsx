import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { contactEmail } from "../lib/gardenia-editorial";
import { WebsitePhoto } from "../lib/website-photography";

export function ContactHero() {
  return (
    <section aria-labelledby="contact-title" className="contact-hero public-hero editorial-shell">
      <div className="contact-hero-layout grid items-center gap-ds-2xl md:grid-cols-12">
        <div className="min-w-0 md:col-span-7">
          <p className="type-caption mb-ds-lg text-muted-foreground">CONTACT GARDENIA / DALLAS, TEXAS</p>
          <h1 id="contact-title" className="public-hero-title type-display">Let’s bring<br /><em>it to life.</em></h1>
          <p className="type-body mt-ds-lg max-w-md text-pretty text-muted-foreground">Flowers, styling, or the perfect rental pieces. Tell us what you’re imagining—we’ll start there.</p>
          <div className="contact-hero-actions public-hero-actions mt-ds-xl">
            <a href="#inquiry" className="ds-button ds-button-primary luxury-action min-h-12 w-full whitespace-normal sm:w-auto">Begin your inquiry <ArrowDown size={17} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></a>
            <p className="type-caption text-muted-foreground">Early ideas are welcome.</p>
          </div>
        </div>
        <figure data-no-depth className="contact-hero-portrait w-full max-w-sm justify-self-center md:col-span-5 md:max-w-xl md:justify-self-end">
          <div className="contact-hero-photo relative aspect-[4/5] overflow-hidden bg-secondary">
            <WebsitePhoto slot="contact.portrait" width={406} height={586} sizes="(min-width: 1536px) 560px, (min-width: 768px) 40vw, (min-width: 448px) 384px, 100vw" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-top" />
          </div>
          <figcaption className="type-caption mt-ds-md text-muted-foreground">A personal beginning. A day in bloom.</figcaption>
        </figure>
      </div>
    </section>
  );
}

export function ContactChannels() {
  return (
    <section aria-label="Ways to reach Gardenia" className="border-y border-border bg-background">
      <div className="contact-channel-grid editorial-shell grid md:grid-cols-2 xl:grid-cols-3">
        <div className="contact-channel min-w-0 border-b border-border py-ds-md md:pr-ds-xl xl:border-b-0">
          <p className="type-caption text-muted-foreground">EMAIL THE STUDIO</p>
          <a href={`mailto:${contactEmail}`} className="type-body inline-flex min-h-12 max-w-full items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground"><span className="min-w-0 break-words">{contactEmail}</span><ArrowUpRight size={18} strokeWidth={1.2} className="shrink-0" aria-hidden="true" /></a>
        </div>
        <div className="contact-channel min-w-0 border-b border-border py-ds-md md:border-l md:px-ds-xl xl:border-b-0">
          <p className="type-caption text-muted-foreground">CALL GARDENIA</p>
          <a href="tel:+14699955226" className="type-body inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground"><span>(469) 995-5226</span><ArrowUpRight size={18} strokeWidth={1.2} className="shrink-0" aria-hidden="true" /></a>
        </div>
        <div className="contact-channel min-w-0 py-ds-md md:col-span-2 xl:col-span-1 xl:border-l xl:border-border xl:pl-ds-xl">
          <p className="type-caption text-muted-foreground">VISIT / PLEASE ARRANGE AHEAD</p>
          <a href="#studio-details" className="type-body inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground"><span>2474 Manana Dr., Dallas</span><ArrowDown size={17} strokeWidth={1.2} className="shrink-0" aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}

export function ContactDetails() {
  return (
    <section id="studio-details" aria-labelledby="studio-title" className="contact-visit public-inverse scroll-mt-ds-3xl bg-primary py-ds-2xl text-primary-foreground lg:py-ds-3xl">
      <div className="editorial-shell grid items-center gap-ds-2xl md:grid-cols-12">
        <figure className="md:col-span-5 lg:col-span-6 lg:pr-ds-xl">
          <div className="aspect-[4/3] overflow-hidden bg-secondary">
            <WebsitePhoto slot="contact.table" loading="lazy" className="h-full w-full object-cover" />
          </div>
          <figcaption className="type-caption mt-ds-md text-primary-foreground/70">A SETTING TO SHARE.</figcaption>
        </figure>
        <div className="md:col-span-7 lg:col-span-5 lg:col-start-8">
          <p className="type-caption mb-ds-xl text-primary-foreground/70">A PERSONAL CONNECTION</p>
          <h2 id="studio-title" className="type-heading">Visit<br /><em>Gardenia.</em></h2>
          <p className="type-body mt-ds-lg max-w-md text-pretty text-primary-foreground/85">Call or email to arrange your Dallas studio visit.</p>
          <div className="contact-visit-details mt-ds-xl grid gap-ds-xl border-y border-primary-foreground/25 py-ds-xl sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
            <div>
              <p className="type-caption mb-ds-md text-primary-foreground/70">OUR ADDRESS</p>
              <address className="type-body not-italic">2474 Manana Dr.<br />Dallas, TX 75220</address>
            </div>
            <div>
              <p className="type-caption mb-ds-md text-primary-foreground/70">BEFORE YOU VISIT</p>
              <p className="type-body">Please arrange your visit with the studio.</p>
            </div>
          </div>
          <a href="https://www.google.com/maps/search/?api=1&query=2474%20Manana%20Dr%2C%20Dallas%2C%20TX%2075220" target="_blank" rel="noopener noreferrer" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-lg border-b border-primary-foreground/60 hover:text-primary-foreground/70">Get directions <ArrowUpRight size={18} strokeWidth={1.3} aria-hidden="true" /><span className="sr-only">Opens Google Maps in a new tab</span></a>
          <p className="type-body mt-ds-xl max-w-md text-primary-foreground/85">For rental delivery, share your venue address. Service eligibility is confirmed separately.</p>
        </div>
      </div>
    </section>
  );
}

export function ContactInquiryAside() {
  return (
    <aside aria-labelledby="inquiry-intro-title" className="contact-inquiry-aside relative grid gap-x-ds-xl md:grid-cols-2 xl:col-span-4 xl:block xl:pr-ds-xl">
      <div>
        <p className="type-caption mb-ds-lg text-muted-foreground">LET’S BEGIN</p>
        <h2 id="inquiry-intro-title" className="type-heading">A few details.<br /><em>A lovely start.</em></h2>
      </div>
      <div>
        <p className="type-body mt-ds-lg max-w-md text-pretty text-muted-foreground md:mt-0 xl:mt-ds-lg">No finished plan required. Share what you know; dates, venue, and budget can come later.</p>
        <p className="type-body mt-ds-md max-w-md text-pretty text-muted-foreground">Have inspiration photos? Add them in your email after review.</p>
      </div>
      <div className="mt-ds-xl border-t border-border pt-ds-md md:col-span-2">
        <p className="type-label">Planning a rental order?</p>
        <Link to="/rentals" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground">Browse rental pieces <ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></Link>
        <Link to="/quote" className="type-label flex min-h-11 w-fit items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground">Review your quote <ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></Link>
      </div>
    </aside>
  );
}
