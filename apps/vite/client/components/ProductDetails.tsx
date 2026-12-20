import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Info, X } from "lucide-react";
import { dateAfter, displayDate, money, useRentals, type Product } from "../lib/rental-store";

export function ProductDetails({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { available, eventDate, setEventDate, addToCart, cart, setBagOpen } = useRentals();
  const [quantity, setQuantity] = useState(1);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (product) { setQuantity(1); if (!ref.current?.open) ref.current?.showModal(); } else ref.current?.close(); }, [product]);
  const remaining = product ? Math.max(0, available(product.id) - (cart.find(line => line.productId === product.id)?.quantity ?? 0)) : 0;
  return <dialog ref={ref} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }} aria-labelledby="product-title" className="fixed inset-0 m-auto max-h-[92dvh] w-[94%] max-w-5xl overflow-y-auto border border-border bg-background p-0 font-body text-foreground backdrop:bg-primary/60">
    {product && <div className="relative grid md:grid-cols-[0.9fr_1.1fr]">
      <div className="flex justify-end border-b border-border px-ds-sm py-ds-xs md:col-span-2"><button aria-label="Close product details" onClick={onClose} className="flex size-11 items-center justify-center bg-background"><X size={22} strokeWidth={1.2} /></button></div>
      <figure className="gardenia-photo aspect-square md:sticky md:top-0 md:aspect-auto md:min-h-full"><img src={product.image} alt={`${product.name} styling inspiration`} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></figure>
      <div className="p-ds-lg pt-ds-2xl md:p-ds-xl md:pt-ds-2xl">
        <p className="type-caption mb-ds-lg uppercase text-muted-foreground">{product.category}</p>
        <h2 id="product-title" className="type-heading">{product.name}</h2>
        <div className="mt-ds-lg flex items-baseline gap-ds-sm"><p className="type-body font-bold">{money(product.price)}</p><span className="type-body text-muted-foreground">/ event day</span></div>
        <p className="type-body my-ds-lg text-muted-foreground">{product.description}</p>
        <dl className="border-y border-border py-ds-lg"><dt className="type-label">The details</dt><dd className="type-body mt-ds-sm text-muted-foreground">{product.dimensions}</dd></dl>
        <form onSubmit={event => { event.preventDefault(); if (addToCart(product.id, quantity)) { onClose(); setBagOpen(true); } }} className="mt-ds-xl">
          <div className="ds-field"><label htmlFor="detail-date" className="ds-field-label">Your event date</label><input id="detail-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} className="ds-input mt-ds-sm min-h-11 w-full rounded-none" /></div>
          <p aria-live="polite" className="type-body mt-ds-md flex items-start gap-ds-sm text-muted-foreground">{eventDate && remaining > 0 ? <Check size={18} className="mt-ds-xs shrink-0" /> : <Info size={18} className="mt-ds-xs shrink-0" />}<span>{eventDate ? remaining > 0 ? `${remaining} available to add for ${displayDate(eventDate)}` : "Unavailable in this quantity for your date." : "Select dates to preview availability."}</span></p>
          <div className="mt-ds-lg flex items-end gap-ds-md"><div className="ds-field"><label htmlFor="detail-qty" className="ds-field-label">Quantity</label><input id="detail-qty" type="number" min="1" max={remaining || 1} required value={quantity} onChange={event => setQuantity(Math.max(1, Number(event.target.value)))} className="ds-input min-h-12 w-20 rounded-none" /></div><button type="submit" disabled={remaining === 0 || quantity > remaining} className="ds-button ds-button-primary min-h-12 flex-1 gap-ds-md"><span>{remaining === 0 ? "Unavailable" : "Add to rental bag"}</span><ArrowRight size={16} /></button></div>
        </form>
        <p className="type-caption mt-ds-lg text-muted-foreground">Preview inventory and pricing. Photos show styling inspiration; only the listed rental is included. Nothing is reserved until confirmed by Gardenia.</p>
      </div>
    </div>}
  </dialog>;
}
