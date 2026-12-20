import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { EventPlanDetails } from "../components/planning/EventPlanDetails";
import { EventPlanTools } from "../components/planning/EventPlanTools";
import { WebsitePhoto } from "../lib/website-photography";

export default function EventPlanner() {
  return <main className="min-h-screen bg-background text-foreground">
    <header className="public-hero editorial-shell grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-7"><p className="type-caption mb-ds-lg text-muted-foreground">THE PLANNING DESK</p><h1 className="public-hero-title type-display">A little clarity.<br /><em>A lovely start.</em></h1><p className="type-body mt-ds-lg max-w-lg text-muted-foreground">Your event details, table count and ideas. All in one place.</p><div className="public-hero-actions mt-ds-xl"><a href="#planning-desk" className="ds-button ds-button-primary luxury-action">Start your brief <ArrowDown size={17} aria-hidden="true" /></a><Link to="/inspiration" className="type-label inline-flex min-h-12 items-center gap-ds-sm border-b border-border hover:border-foreground">Find your mood <ArrowUpRight size={16} aria-hidden="true" /></Link></div></div>
      <figure className="lg:col-span-5"><div className="planner-hero-photo aspect-[4/5] overflow-hidden bg-secondary"><WebsitePhoto slot="about.table" loading="eager" fetchPriority="high" className="h-full w-full object-cover" /></div><figcaption className="type-caption mt-ds-sm text-muted-foreground">A place for every detail.</figcaption></figure>
    </header>
    <section id="planning-desk" aria-label="Event planning workspace" className="border-t border-border bg-secondary/40 py-ds-2xl">
      <div className="editorial-shell grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
        <div className="min-w-0 lg:col-span-7"><EventPlanDetails /><aside className="mt-ds-xl border-l-2 border-border pl-ds-lg"><h2 className="type-heading">A little help?</h2><p className="type-body mt-ds-sm max-w-xl text-muted-foreground">Bring your ideas to the studio.</p><Link to="/contact#inquiry" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Talk with Gardenia <ArrowUpRight size={16} aria-hidden="true" /></Link></aside></div>
        <div className="min-w-0 lg:col-span-5"><EventPlanTools /></div>
      </div>
    </section>
  </main>;
}
