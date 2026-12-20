import { RequestQuoteQuestions } from "./RequestQuoteQuestions";
import { WebsitePhoto } from "../../lib/website-photography";

export function RequestQuoteNextSteps() {
  return <>
    <section aria-labelledby="request-next-title" className="bg-primary py-ds-2xl text-primary-foreground">
      <div className="editorial-shell grid gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
        <div className="lg:col-span-4"><p className="type-caption mb-ds-md text-primary-foreground/75">AFTER YOUR INQUIRY ARRIVES</p><h2 id="request-next-title" className="type-heading">What’s <em>next.</em></h2><figure className="mt-ds-lg"><div className="aspect-[3/2] overflow-hidden bg-secondary"><WebsitePhoto slot="inquiry.table" loading="lazy" className="h-full w-full object-cover" /></div></figure></div>
        <ol className="grid gap-ds-lg sm:grid-cols-3 lg:col-span-8">
          <li className="border-t border-primary-foreground/30 pt-ds-md"><p aria-hidden="true" className="type-caption mb-ds-lg text-primary-foreground/75">01</p><h3 className="type-label">A personal review</h3><p className="type-body mt-ds-sm text-primary-foreground/85">The studio considers your occasion, priorities, and design direction.</p></li>
          <li className="border-t border-primary-foreground/30 pt-ds-md"><p aria-hidden="true" className="type-caption mb-ds-lg text-primary-foreground/75">02</p><h3 className="type-label">A considered proposal</h3><p className="type-body mt-ds-sm text-primary-foreground/85">Discuss the scope, pieces, pricing, and practical arrangements together.</p></li>
          <li className="border-t border-primary-foreground/30 pt-ds-md"><p aria-hidden="true" className="type-caption mb-ds-lg text-primary-foreground/75">03</p><h3 className="type-label">Your confirmation</h3><p className="type-body mt-ds-sm text-primary-foreground/85">Booking follows studio approval, agreed terms, and required payment.</p></li>
        </ol>
      </div>
    </section>
    <RequestQuoteQuestions />
  </>;
}
