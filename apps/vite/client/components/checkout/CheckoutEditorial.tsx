import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleHelp, Mail, ShoppingBag } from "lucide-react";

export function CheckoutIntro() {
  return <header className="checkout-intro border-b border-border pb-ds-md md:pb-ds-2xl">
    <div className="grid items-end gap-ds-xl lg:grid-cols-[1.5fr_1fr] lg:gap-ds-2xl">
      <div><p className="type-caption mb-ds-sm text-muted-foreground md:mb-ds-lg">YOUR RENTAL REQUEST / THE FINAL DETAILS</p><h1 className="type-heading">Make it <em>yours.</em></h1></div>
      <div className="lg:justify-self-end"><p className="type-body max-w-sm text-pretty text-muted-foreground">Review your plans before sharing them with Gardenia.</p><p className="type-caption mt-ds-lg flex items-center gap-ds-sm"><Check size={15} strokeWidth={1.3} aria-hidden="true" />No payment at this step</p></div>
    </div>
  </header>;
}

export function CheckoutEmptyState() {
  return <section aria-labelledby="checkout-empty-heading" className="my-ds-2xl grid gap-ds-xl lg:grid-cols-[1.5fr_1fr] lg:gap-ds-2xl">
    <div className="flex flex-col items-start justify-center border border-border p-ds-xl md:p-ds-2xl">
      <ShoppingBag size={38} strokeWidth={0.9} className="mb-ds-xl text-muted-foreground" aria-hidden="true" />
      <p className="type-caption mb-ds-md text-muted-foreground">NO RENTALS SELECTED</p>
      <h2 id="checkout-empty-heading" className="type-heading max-w-lg">Start a quote.</h2>
      <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Add your first rental. Your event details stay saved.</p>
      <Link to="/rentals#rental-collection" className="ds-button ds-button-primary mt-ds-xl min-h-14 gap-ds-xl">Browse rentals <ArrowRight size={17} aria-hidden="true" /></Link>
      <Link to="/request-quote?service=rentals&from=rental-search" className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Help me choose <ArrowUpRight size={14} aria-hidden="true" /></Link>
    </div>
    <aside className="bg-primary p-ds-xl text-primary-foreground md:p-ds-2xl" aria-labelledby="checkout-process-heading">
      <p className="type-caption mb-ds-lg text-primary-foreground/70">HOW IT WORKS</p><h2 id="checkout-process-heading" className="type-heading">A clear path<br /><em>to your day.</em></h2>
      <ol className="mt-ds-xl divide-y divide-primary-foreground/20">
        <li className="flex gap-ds-lg py-ds-lg"><span className="type-caption text-primary-foreground/60">01</span><div><h3 className="type-label">Curate your collection</h3><p className="type-caption mt-ds-sm text-primary-foreground/70">Choose rental pieces and quantities for your occasion.</p></div></li>
        <li className="flex gap-ds-lg py-ds-lg"><span className="type-caption text-primary-foreground/60">02</span><div><h3 className="type-label">Share your plans</h3><p className="type-caption mt-ds-sm text-primary-foreground/70">Prepare your event details and send your request to the studio.</p></div></li>
        <li className="flex gap-ds-lg py-ds-lg"><span className="type-caption text-primary-foreground/60">03</span><div><h3 className="type-label">Make it official</h3><p className="type-caption mt-ds-sm text-primary-foreground/70">After approval, pay your studio-issued invoice to reserve.</p></div></li>
      </ol>
    </aside>
  </section>;
}

export function CheckoutHelp() {
  return <section aria-labelledby="checkout-help-heading" className="mt-ds-2xl grid gap-ds-xl border-t border-border py-ds-2xl lg:grid-cols-[1fr_1.5fr] lg:gap-ds-3xl">
    <div><CircleHelp size={22} strokeWidth={1.1} className="mb-ds-lg text-muted-foreground" aria-hidden="true" /><p className="type-caption mb-ds-md text-muted-foreground">A LITTLE REASSURANCE</p><h2 id="checkout-help-heading" className="type-heading">Here for the details.</h2><p className="type-body mt-ds-lg max-w-sm text-muted-foreground">A venue question, a special request, a little guidance? There’s a real studio behind your celebration.</p><Link to="/contact" className="type-label mt-ds-lg inline-flex min-h-11 items-center gap-ds-lg underline underline-offset-4">Talk to Gardenia <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
    <div className="divide-y divide-border border-y border-border">
      <details className="group py-ds-md"><summary className="type-label min-h-12 cursor-pointer content-center">When is my date reserved?</summary><p className="type-body pb-ds-lg pt-ds-sm text-pretty text-muted-foreground">After Gardenia confirms stock, logistics, pricing, and required payment.</p></details>
      <details className="group py-ds-md"><summary className="type-label min-h-12 cursor-pointer content-center">How is the minimum calculated?</summary><p className="type-body pb-ds-lg pt-ds-sm text-pretty text-muted-foreground">Owner-set rules appear in your summary. The approved invoice sets the final amount.</p></details>
      <details className="group py-ds-md"><summary className="type-label min-h-12 cursor-pointer content-center">Can I change my plans?</summary><p className="type-body pb-ds-lg pt-ds-sm text-pretty text-muted-foreground">Edit pieces and details before sending. Afterward, contact Gardenia for changes.</p></details>
      <p className="type-caption flex items-start gap-ds-sm py-ds-lg text-muted-foreground"><Mail size={16} className="shrink-0" strokeWidth={1.2} aria-hidden="true" />You’ll choose how to send your request in the next step. Preparing it here doesn’t send an email automatically.</p>
    </div>
  </section>;
}
