import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export function AboutPhilosophy() {
  return (
    <section id="studio-story" tabIndex={-1} aria-labelledby="studio-story-title" className="about-section bg-primary text-primary-foreground">
      <div className="editorial-shell grid items-center gap-ds-xl md:grid-cols-12 lg:gap-ds-2xl">
        <div className="md:col-span-6">
          <p className="type-caption text-primary-foreground/75">01 / OUR PHILOSOPHY</p>
          <h2 id="studio-story-title" className="type-heading mt-ds-lg text-primary-foreground">Beautiful by nature.<br /><em>Personal by design.</em></h2>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <p className="type-body max-w-lg text-pretty text-primary-foreground/85">It begins with you: your colors, your traditions, the atmosphere you want to create. We bring the flowers, textures and finishing touches into one thoughtful setting.</p>
          <Link to="/services" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-lg border-b border-primary-foreground/60 text-primary-foreground underline-offset-4 hover:underline">Explore our services <ArrowUpRight size={17} strokeWidth={1.3} className="shrink-0" aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
