import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../../lib/website-photography";

export function JournalInvitation({ article = false }: { article?: boolean }) {
  return <section aria-labelledby="journal-invitation-title" className="journal-invitation border-y border-border bg-secondary py-ds-2xl">
    <div className="journal-shell editorial-shell grid items-center gap-ds-xl md:grid-cols-12 md:gap-ds-2xl">
      <figure className="md:col-span-5"><div className="aspect-[2/1] overflow-hidden bg-background"><WebsitePhoto slot="services.detail" loading="lazy" className="h-full w-full object-cover" /></div></figure>
      <div className="md:col-span-7"><p className="type-caption text-muted-foreground">FROM INSPIRATION TO OCCASION</p><h2 id="journal-invitation-title" className="journal-feature-title type-heading mt-ds-sm">Make it <em>yours.</em></h2>
      <p className="type-body mt-ds-md max-w-prose text-muted-foreground">Find your direction, then explore the pieces that bring it together.</p>
      <div className="journal-action-row mt-ds-lg flex flex-wrap items-center gap-x-ds-xl gap-y-ds-md">
        {article ? <Link to="/contact#inquiry" className="type-label inline-flex min-h-12 items-center gap-ds-md underline underline-offset-4">Talk to the studio<ArrowUpRight size={17} aria-hidden="true" /></Link> : <Link to="/inspiration" className="type-label inline-flex min-h-12 items-center gap-ds-md underline underline-offset-4">Explore inspiration<ArrowUpRight size={17} aria-hidden="true" /></Link>}
        <Link to="/rentals" className="ds-button ds-button-secondary">Browse rentals</Link>
      </div>
      </div>
    </div>
  </section>;
}
