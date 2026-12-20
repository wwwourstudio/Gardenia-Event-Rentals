import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export function ParallaxMoment() {
  return <section aria-labelledby="moment-heading" className="gardenia-parallax">
    <div className="pointer-events-none absolute inset-0 -z-10 bg-primary/50" />
    <div className="relative max-w-5xl px-ds-lg py-ds-3xl text-center">
      <p className="type-caption mb-ds-xl text-primary-foreground">MORE THAN BEAUTIFUL. MEANINGFUL.</p>
      <h2 id="moment-heading" className="type-display text-heading text-primary-foreground lg:text-display">Some days stay<br /><em>with you forever.</em></h2>
      <p className="type-body mx-auto mt-ds-xl max-w-lg text-primary-foreground/90">Let’s make yours one of them.</p>
      <Link to="/contact" className="type-caption mt-ds-xl inline-flex min-h-11 items-center gap-ds-2xl border-b border-primary-foreground pb-ds-sm text-primary-foreground">BEGIN YOUR CELEBRATION <ArrowUpRight size={18} strokeWidth={1} /></Link>
    </div>
  </section>;
}
