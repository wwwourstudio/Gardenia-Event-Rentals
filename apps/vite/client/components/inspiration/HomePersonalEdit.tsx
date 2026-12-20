import { Link } from "react-router-dom";
import { ArrowUpRight, Flower2 } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { gardeniaBrand } from "../../lib/gardenia-brand";

export function HomePersonalEdit() {
  const { mood, explored } = useGardeniaEdit();
  return <section aria-labelledby="home-personal-edit-heading" className="border-y border-border bg-secondary py-ds-2xl lg:py-ds-3xl">
    <div className="editorial-shell grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="relative grid grid-cols-12 items-end gap-ds-md lg:col-span-6">
        <figure className="col-span-8"><img key={editMoods[mood].image} src={editMoods[mood].image} alt={editMoods[mood].alt} loading="lazy" width={800} height={1000} className="aspect-[4/5] w-full bg-muted object-cover" onError={event => { event.currentTarget.hidden = true; }} /><figcaption className="type-caption mt-ds-md text-muted-foreground">A MOOD, BEFORE A SINGLE PIECE.</figcaption></figure>
        <figure className="col-span-4 pb-ds-2xl"><img src={gardeniaBrand.tablescape} alt="Considered flowers, glassware and linens on a Gardenia table" loading="lazy" width={500} height={650} className="aspect-[3/4] w-full bg-muted object-cover" onError={event => { event.currentTarget.hidden = true; }} /></figure>
      </div>
      <div className="lg:col-span-5 lg:col-start-8">
        <span className="type-caption mb-ds-xl inline-flex items-center gap-ds-sm text-muted-foreground"><Flower2 size={20} strokeWidth={1} aria-hidden="true" />INSPIRATION / YOUR PERSONAL STYLING STUDIO</span>
        <h2 id="home-personal-edit-heading" className="type-heading text-balance">A feeling,<br /><em>beautifully translated.</em></h2>
        <p className="type-body mt-ds-xl max-w-md text-pretty text-muted-foreground">Perhaps you have a photograph. Perhaps just a feeling. Find the pieces, palettes, and Gardenia stories that speak your language.</p>
        <ol className="mt-ds-xl border-t border-border">
          <li className="type-caption flex items-center gap-ds-lg border-b border-border py-ds-md"><span className="text-muted-foreground">01</span>Choose a mood or bring an image</li>
          <li className="type-caption flex items-center gap-ds-lg border-b border-border py-ds-md"><span className="text-muted-foreground">02</span>Make it personal to your setting</li>
          <li className="type-caption flex items-center gap-ds-lg border-b border-border py-ds-md"><span className="text-muted-foreground">03</span>Gather your favorites into a quote</li>
        </ol>
        <Link to="/inspiration" className="ds-button ds-button-primary mt-ds-xl min-h-14 gap-ds-lg">{explored ? "Return to Inspiration" : "Explore Inspiration"}<ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
        {explored && <p className="type-caption mt-ds-md text-muted-foreground">{`Your current direction: ${editMoods[mood].title}`}</p>}
      </div>
    </div>
  </section>;
}
