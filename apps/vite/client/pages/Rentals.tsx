import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { RentalCollection } from "../components/RentalCollection";
import { RentalAssistant } from "../components/RentalAssistant";
import { RentalsHero } from "../components/RentalsHero";
import { RentalQuestions } from "../components/RentalQuestions";
import { RentalQuoteDock } from "../components/RentalQuoteDock";
import { RentalHowItWorks } from "../components/RentalHowItWorks";
import { useRentals } from "../lib/rental-store";
import "../components/rentals-editorial.css";

export default function Rentals() {
  const { cart } = useRentals();
  const { hash } = useLocation();
  const guidance = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const revealGuidance = () => {
      if (window.location.hash !== "#rental-assistant" || !guidance.current) return;
      guidance.current.open = true;
      requestAnimationFrame(() => document.getElementById("rental-assistant")?.scrollIntoView({ block: "start" }));
    };
    revealGuidance();
    window.addEventListener("hashchange", revealGuidance);
    return () => window.removeEventListener("hashchange", revealGuidance);
  }, [hash]);
  return <main data-has-quote={cart.length > 0} className="rentals-editorial min-h-screen bg-background text-foreground">
    <RentalsHero />
    <RentalCollection />
    <RentalHowItWorks />
    <RentalQuestions />
    <section aria-label="Optional rental planning tools" className="border-t border-border bg-background">
      <details ref={guidance} className="group">
        <summary className="editorial-shell type-label flex cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">
          <span>Need help choosing pieces?</span>
          <Plus size={18} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" />
        </summary>
        <nav aria-label="Rental planning tools" className="editorial-shell flex flex-wrap gap-x-ds-xl gap-y-ds-sm pb-ds-md">
          <Link to="/inspiration" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Explore inspiration <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <Link to="/planner" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Table calculator & event brief <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <Link to="/custom-pieces" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Custom pieces <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </nav>
        <RentalAssistant />
      </details>
    </section>
    <RentalQuoteDock />
  </main>;
}
