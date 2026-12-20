import { Link } from "react-router-dom";
import { ArrowUpRight, Flower2 } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { useRentals } from "../../lib/rental-store";

export function RentalEditGuide() {
  const { mood, explored, matches } = useGardeniaEdit();
  const { cart } = useRentals();
  return <aside aria-label="Personal rental guidance" className="border-y border-border bg-secondary py-ds-lg">
    <div className="editorial-shell flex flex-wrap items-center justify-between gap-ds-lg">
      <div className="flex min-w-0 items-center gap-ds-md"><Flower2 size={24} strokeWidth={1} className="shrink-0" aria-hidden="true" /><div><p className="type-label">{explored || cart.length ? `Your direction: ${editMoods[mood].title}` : "A vision in mind? Begin with a feeling."}</p><p className="type-caption mt-ds-xs text-muted-foreground">{explored || cart.length ? `${matches.length} suggested ${matches.length === 1 ? "piece" : "pieces"} · Refined around your setting and selections` : "Find rental pieces and galleries through your style or inspiration image."}</p></div></div>
      <Link to="/inspiration" className="type-label inline-flex min-h-11 shrink-0 items-center gap-ds-md border-b border-foreground">{explored || cart.length ? "Return to Inspiration" : "Explore Inspiration"}<ArrowUpRight size={17} aria-hidden="true" /></Link>
    </div>
  </aside>;
}
