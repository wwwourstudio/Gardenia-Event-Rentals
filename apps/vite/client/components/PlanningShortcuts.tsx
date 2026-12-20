import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export function PlanningShortcuts() {
  return <nav id="home-start" aria-label="Find your starting point" className="home-planning-shortcuts border-y border-border bg-secondary">
    <div className="editorial-shell grid md:grid-cols-3">
      <a href="#home-rental-finder" className="home-path flex min-w-0 items-center justify-between gap-ds-lg border-b border-border py-ds-lg md:border-b-0 md:border-r md:pr-ds-xl md:py-ds-xl">
        <div><span className="type-label block">Find your pieces</span><span className="type-caption mt-ds-xs block text-muted-foreground">Start with your date.</span></div>
        <ArrowUpRight size={20} strokeWidth={1.2} className="shrink-0" aria-hidden="true" />
      </a>
      <Link to="/services" className="home-path flex min-w-0 items-center justify-between gap-ds-lg border-b border-border py-ds-lg md:border-b-0 md:border-r md:px-ds-xl md:py-ds-xl">
        <div><span className="type-label block">Shape the feeling</span><span className="type-caption mt-ds-xs block text-muted-foreground">Explore florals & styling.</span></div>
        <ArrowUpRight size={20} strokeWidth={1.2} className="shrink-0" aria-hidden="true" />
      </Link>
      <Link to="/planner" className="home-path flex min-w-0 items-center justify-between gap-ds-lg py-ds-lg md:pl-ds-xl md:py-ds-xl">
        <div><span className="type-label block">Bring your ideas together</span><span className="type-caption mt-ds-xs block text-muted-foreground">Open your event planner.</span></div>
        <ArrowUpRight size={20} strokeWidth={1.2} className="shrink-0" aria-hidden="true" />
      </Link>
    </div>
  </nav>;
}
