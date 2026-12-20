import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Check, Image, Pencil, X } from "lucide-react";
import { displayDate, money, useRentals, type Product } from "../../lib/rental-store";
import { rentalPriceLabel } from "../../lib/rental-pricing";
import { inventoryUsage } from "../../lib/inventory-calendar";
import { ProductStockStatus } from "./ProductStockStatus";
import { productReadiness } from "../../lib/product-readiness";
import "./product-editor.css";

type Props = { product: Product | null; date: string; onClose: () => void; onEdit: (product: Product) => void };

export function ProductQuickView({ product, date, onClose, onEdit }: Props) {
  const { orders, blocks } = useRentals();
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  useEffect(() => {
    setPhoto(0);
    if (product) { if (!dialog.current?.open) dialog.current?.showModal(); }
    else dialog.current?.close();
  }, [product?.id]);
  useEffect(() => {
    if (!product) return;
    const releaseScroll = lockPageScroll();
    return releaseScroll;
  }, [product?.id]);
  const photos = product ? Array.from(new Set([product.image, ...(product.images ?? [])].filter(Boolean))) : [];
  const usage = product ? inventoryUsage(product, date, orders, blocks) : null;
  const readiness = productReadiness(product ?? undefined);
  return <dialog ref={dialog} aria-labelledby="product-quick-view-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left) onClose(); }} className="product-inspector fixed inset-y-0 left-auto right-0 m-0 ml-auto h-dvh max-h-none w-full max-w-xl overflow-hidden border-l border-border bg-card p-0 font-body text-foreground backdrop:bg-primary/50">
    {product && <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-start justify-between gap-ds-lg border-b border-border p-ds-lg"><div><p className="type-caption text-muted-foreground">PRODUCT DETAILS</p><h2 id="product-quick-view-title" className="type-label mt-ds-sm text-2xl">{product.name}</h2><p className="type-caption mt-ds-sm text-muted-foreground">{product.id}</p></div><button type="button" onClick={onClose} aria-label="Close product preview" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><X size={20} aria-hidden="true" /></button></header>
      <div className="min-h-0 flex-1 overflow-y-auto p-ds-lg">
        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-secondary text-muted-foreground"><Image size={40} strokeWidth={1} aria-hidden="true" />{photos[photo] && <img key={photos[photo]} src={photos[photo]} alt={product.name} className="absolute inset-0 size-full object-contain" onError={event => { event.currentTarget.hidden = true; }} />}{!photos.length && <span className="type-caption absolute bottom-0 mb-ds-lg">No product photography added</span>}</div>
        {photos.length > 1 && <div role="group" aria-label="Product photographs" className="mt-ds-sm flex flex-wrap gap-ds-sm">{photos.map((image, index) => <button key={image} type="button" aria-label={`View photo ${index + 1}`} aria-pressed={photo === index} onClick={() => setPhoto(index)} className="relative flex size-16 items-center justify-center overflow-hidden border border-border bg-secondary text-muted-foreground aria-pressed:border-primary aria-pressed:outline-2 aria-pressed:outline-ring"><Image size={16} aria-hidden="true" /><img src={image} alt="" className="absolute inset-0 size-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></button>)}</div>}
        <div className="mt-ds-lg flex flex-wrap items-center justify-between gap-ds-sm"><p className="type-caption text-muted-foreground">{product.category}</p><span data-active={product.active} className="type-caption inline-flex items-center gap-ds-xs bg-muted px-ds-sm py-ds-xs text-muted-foreground data-[active=true]:bg-accent data-[active=true]:text-accent-foreground">{product.active && <Check size={12} aria-hidden="true" />}<span>{product.active ? "Active in local preview" : "Archived · Hidden"}</span></span></div>
        <section aria-labelledby="inspector-pricing-title" className="mt-ds-lg border border-border p-ds-lg"><h3 id="inspector-pricing-title" className="type-label">Rental pricing</h3><p className="type-label mt-ds-md text-2xl tabular-nums">{rentalPriceLabel(product)}</p><p className="type-body mt-ds-sm text-muted-foreground">{readiness.rate ? `Per ${product.unitLabel || "unit"} / day · Date-based rules may apply` : "Rate needs studio confirmation. Not included in calculated quote totals."}</p></section>
        <section className="mt-ds-lg border border-border bg-muted/30 p-ds-lg" aria-labelledby="quick-view-stock-title"><div className="flex items-center gap-ds-sm"><CalendarDays size={17} strokeWidth={1.5} aria-hidden="true" /><h3 id="quick-view-stock-title" className="type-label">{`Inventory · ${displayDate(date)}`}</h3></div><div className="mt-ds-md">{usage && <ProductStockStatus product={product} usage={usage} />}</div><p className="type-caption mt-ds-md text-muted-foreground">Device-local snapshot, not a live stock check.</p><Link to="/dashboard/calendar" className="type-caption mt-ds-sm flex min-h-11 items-center gap-ds-xs underline underline-offset-4">Open inventory calendar <ArrowUpRight size={14} aria-hidden="true" /></Link></section>
        <section className="mt-ds-xl" aria-labelledby="quick-view-description"><h3 id="quick-view-description" className="type-label">Description & inclusions</h3><p className="type-body mt-ds-sm whitespace-pre-line text-muted-foreground">{product.description || "No description added yet. Edit the product to explain the piece and what is included."}</p></section>
        <dl className="mt-ds-xl border-t border-border"><div className="py-ds-md"><dt className="type-label">Dimensions & details</dt><dd className="type-body mt-ds-sm text-muted-foreground">{product.dimensions || "Not added"}</dd></div><div className="border-t border-border py-ds-md"><dt className="type-label">Minimum payment rule</dt><dd className="type-body mt-ds-sm text-muted-foreground">{product.paymentRule ? product.paymentRule.type === "percent" ? `${product.paymentRule.value}% product override` : `${money(product.paymentRule.value)} product override` : "Uses category or default payment settings."}</dd></div></dl>
        {!!product.priceRules?.length && <section className="mt-ds-md"><h3 className="type-label">Date-based rates</h3><ul className="mt-ds-sm">{product.priceRules.map((rule, index) => <li key={rule.id} className="border-b border-border py-ds-md"><div className="flex items-center justify-between gap-ds-md"><p className="type-label">{rule.label}</p><p className="type-label tabular-nums">{money(rule.price)}</p></div><p className="type-caption mt-ds-xs text-muted-foreground">{`${displayDate(rule.start)} – ${displayDate(rule.end)}`}</p></li>)}</ul></section>}
        <section aria-labelledby="inspector-publishing-title" className="mt-ds-lg border border-border bg-secondary p-ds-lg"><h3 id="inspector-publishing-title" className="type-label">Publishing & quote behavior</h3><p className="type-body mt-ds-sm">{readiness.inquiry ? "Inquiry only · Pricing, stock or allocation requires studio confirmation." : "Date selection & quote request · Not a booking or live stock guarantee."}</p><p className="type-caption mt-ds-sm text-muted-foreground">Local preview only. Public changes require a deployed website release.</p></section>
      </div>
      <footer className="flex shrink-0 flex-wrap gap-ds-sm border-t border-border bg-card p-ds-lg"><button type="button" onClick={() => { dialog.current?.close(); onEdit(product); }} className="ds-button ds-button-primary min-h-12 flex-1 gap-ds-sm"><Pencil size={16} aria-hidden="true" />Edit product</button>{product.active && <Link to={`/rentals/${product.id}?studioPreview=1`} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Preview listing <ArrowUpRight size={16} aria-hidden="true" /></Link>}</footer>
    </div>}
  </dialog>;
}
