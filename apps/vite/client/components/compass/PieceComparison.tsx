import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BookmarkPlus, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { money, useRentals } from "../../lib/rental-store";
import { rentalRate } from "../../lib/quote";
import { useCompass } from "./CompassProvider";

export function PieceComparison() {
  const { products, available, eventDate, addToCart, cart } = useRentals();
  const { ideas, keep, forget, validDate } = useGardeniaEdit();
  const { setView } = useCompass();
  const [candidate, setCandidate] = useState("");
  const [message, setMessage] = useState("");
  const rate = (product: (typeof products)[number]) => rentalRate(product, validDate ? eventDate : "");
  const eligible = products.filter(product => product.active && Number.isFinite(rate(product)) && rate(product) >= 0 && Number.isSafeInteger(product.stock) && product.stock > 0);
  const saved = ideas.filter(idea => idea.kind === "product");
  const compared = saved.map(idea => eligible.find(product => product.id === idea.id)).filter((product): product is typeof products[number] => !!product).slice(0, 3);
  const addCandidate = () => {
    const product = eligible.find(product => product.id === candidate);
    if (!product) return;
    keep({ kind: "product", id: product.id, title: product.name, text: `${product.name} ${product.category} ${product.description}` });
    setCandidate("");
  };
  return <section aria-labelledby="compare-pieces-title" className="border border-border p-ds-lg lg:p-ds-xl">
    <span className="type-caption text-muted-foreground">THE CONSIDERED COMPARISON</span>
    <h4 id="compare-pieces-title" className="type-heading mt-ds-sm text-balance">Which piece belongs?</h4>
    <p className="type-body mt-ds-md text-muted-foreground">Compare up to three saved pieces, without committing them to your quote.</p>
    <div className="mt-ds-lg flex flex-col items-stretch gap-ds-sm sm:flex-row sm:items-end">
      <div className="ds-field min-w-0 flex-1"><label htmlFor="compare-candidate" className="ds-field-label">Published rental piece</label><select id="compare-candidate" value={candidate} onChange={event => setCandidate(event.target.value)} className="ds-input min-h-12 w-full" disabled={!eligible.length || compared.length >= 3}><option value="">{eligible.length ? "Choose a piece to compare" : "No published rental pieces yet"}</option>{eligible.filter(product => !saved.some(idea => idea.id === product.id)).map((product, index) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></div>
      <button type="button" onClick={addCandidate} disabled={!candidate || compared.length >= 3} className="ds-button ds-button-secondary min-h-12 gap-ds-sm disabled:cursor-not-allowed disabled:opacity-50"><BookmarkPlus size={16} aria-hidden="true" />Compare</button>
    </div>
    {!compared.length && <p className="type-body mt-ds-xl border-t border-border pt-ds-lg text-muted-foreground">{eligible.length ? "Choose your first piece above, or keep one from its product page." : "The studio has not published rental inventory in this browser. Ask for the current collection; no pieces or prices are invented here."}</p>}
    <div className="mt-ds-xl grid gap-ds-lg xl:grid-cols-3">
      {compared.map((product, index) => <article key={product.id} className={`min-w-0 border-t border-border pt-ds-md ${product.className || ""}`}>
        <div className="flex items-start justify-between gap-ds-sm"><h5 className="type-label pt-ds-sm">{product.name}</h5><button type="button" onClick={() => forget("product", product.id)} aria-label={`Remove ${product.name} from comparison`} className="flex size-11 shrink-0 items-center justify-center hover:bg-secondary"><X size={16} aria-hidden="true" /></button></div>
        <div className="mt-ds-sm aspect-[4/3] overflow-hidden bg-muted">{product.image && <img src={product.image} alt={product.name} className="h-full w-full object-cover" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}</div>
        <dl className="mt-ds-lg space-y-ds-md"><div><dt className="type-caption text-muted-foreground">{validDate ? "Date-specific unit rate" : "Base unit rate"}</dt><dd className="type-label mt-ds-xs">{money(rate(product))}</dd></div><div><dt className="type-caption text-muted-foreground">Catalog dimensions / terms</dt><dd className="type-label mt-ds-xs">{product.dimensions || "Ask the studio for dimensions"}</dd></div><div><dt className="type-caption text-muted-foreground">Local calendar</dt><dd className="type-label mt-ds-xs">{validDate ? `${available(product.id)} remaining · not reserved` : "Select dates to check"}</dd></div></dl>
        <div className="mt-ds-lg flex flex-col gap-ds-sm"><Link to={`/rentals/${encodeURIComponent(product.id)}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm">View full details<ArrowUpRight size={15} aria-hidden="true" /></Link>{!validDate ? <button type="button" onClick={() => setView("prepare")} className="ds-button ds-button-secondary min-h-12">Select dates</button> : <button type="button" onClick={() => { const success = addToCart(product.id); setMessage(success ? `${product.name} added to your quote.` : "That quantity is no longer available. Review the date or quantity."); }} disabled={available(product.id) <= (cart.find(line => line.productId === product.id)?.quantity || 0)} className="ds-button ds-button-primary min-h-12 disabled:cursor-not-allowed disabled:opacity-50">Add one to quote</button>}</div>
      </article>)}
    </div>
    {message && <p role="status" className="type-body mt-ds-lg text-muted-foreground">{message}</p>}
  </section>;
}
