import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CalendarDays, Check, CircleAlert, Eye, ImageIcon, Minus, Plus } from "lucide-react";
import { useRentals, type Product } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { rentalCategoryShortLabel } from "../lib/rental-categories";
import { RentalQuickView } from "./RentalQuickView";
import { hasRentalPrice, needsRentalInquiry, rentalInquiryPath, rentalPriceLabel } from "../lib/rental-pricing";
import deployment from "../lib/deployment-config.json";
import { usePublicWebsite } from "../lib/public-website";
import { catalogDemoLabels, isCatalogDemo } from "../lib/inventory-source-review";

export function CatalogGrid({ products, onChooseDate }: { products: Product[]; onChooseDate: () => void }) {
  const { products: inventory, available, cart, eventDate, addToCart, updateQuantity, rate } = useRentals();
  const location = useLocation();
  const { useLocalContent } = usePublicWebsite();
  const demo = isCatalogDemo(deployment, location.search, useLocalContent);
  const browseState = { rentalReturnTo: `${location.pathname}${location.search}#rental-collection` };
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [choosingDate, setChoosingDate] = useState(false);
  const [feedback, setFeedback] = useState("");
  const validDate = isEventDate(eventDate);
  const preview = inventory.find(product => product.id === previewId && product.active);
  useEffect(() => { setQuantities({}); setMessages({}); setFeedback(""); }, [eventDate]);
  return <>
    <p role="status" aria-atomic="true" className="sr-only">{feedback}</p>
    {demo && <p role="status" className="type-caption mb-ds-md text-muted-foreground">Demo catalog preview only. Example labels are not rental rates or stock. Nothing is added to a quote from these cards.</p>}
    <div data-no-depth className="rental-catalog grid grid-cols-1 gap-x-ds-lg gap-y-ds-2xl">
      {products.map((product, index) => {
        const inquiryOnly = needsRentalInquiry(product);
        const demoLabels = demo ? catalogDemoLabels(product) : null;
        const selected = cart.find(line => line.productId === product.id)?.quantity ?? 0;
        const stock = available(product.id);
        const raw = quantities[product.id] ?? String(selected || 1);
        const quantity = Number(raw);
        const validQuantity = /^\d+$/.test(raw) && Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= stock;
        const state = inquiryOnly ? "review" : !validDate ? "undated" : selected > stock ? "error" : stock === 0 ? "unavailable" : stock <= 3 ? "limited" : "available";
        const availability = inquiryOnly ? "Studio quote required" : !validDate ? "Select dates for availability" : selected > stock ? "Quantity needs review" : stock === 0 ? "Unavailable in date snapshot" : stock <= 3 ? `Limited · ${stock} in date snapshot` : `${stock} in date snapshot`;
        const id = `rental-quantity-${product.id}`;
        const help = messages[product.id] || (raw && !validQuantity && validDate && stock > 0 ? `Choose a whole quantity from 1 to ${stock}.` : "");
        const draft = (value: string) => { setQuantities(previous => ({ ...previous, [product.id]: value })); setMessages(previous => ({ ...previous, [product.id]: "" })); };
        const save = () => {
          if (demo) return;
          if (!validDate) { onChooseDate(); return; }
          if (!validQuantity) { setMessages(previous => ({ ...previous, [product.id]: `Choose a whole quantity from 1 to ${stock}.` })); return; }
          const saved = selected ? updateQuantity(product.id, quantity) : addToCart(product.id, quantity);
          if (!saved) { setMessages(previous => ({ ...previous, [product.id]: "Your change was not saved. Check availability and browser storage, then try again. Your previous quote is kept." })); return; }
          setFeedback(`${product.name}: ${quantity} in your quote.`);
          setMessages(previous => ({ ...previous, [product.id]: "" }));
          setQuantities(previous => { const next = { ...previous }; delete next[product.id]; return next; });
        };
        const adjust = (value: number) => {
          const next = Math.max(1, Math.min(stock, value));
          draft(String(next));
        };
        return <article key={product.id} data-product-order={index} data-selected={selected > 0} className={`rental-product flex min-w-0 flex-col bg-card ${product.className ?? ""}`}>
          <div data-selected={selected > 0} className="rental-product-photo relative aspect-[4/3] overflow-hidden bg-muted ring-inset data-[selected=true]:ring-2 data-[selected=true]:ring-primary">
            <Link to={`/rentals/${product.id}`} state={browseState} aria-label={`View ${product.name}`} className="relative block h-full w-full focus-visible:outline-offset-[-4px]">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-ds-sm p-ds-lg text-center"><ImageIcon size={26} strokeWidth={1} className="text-muted-foreground" /><span className="type-caption text-muted-foreground">Photo coming soon</span></span>
              {product.image && <img src={product.image} alt={product.name} width={640} height={480} loading={index < 3 ? "eager" : "lazy"} decoding="async" className="relative h-full w-full object-contain" onError={event => { event.currentTarget.hidden = true; }} />}
            </Link>
            {selected > 0 && <span className="rental-card-badge type-label pointer-events-none absolute left-ds-md top-ds-md inline-flex items-center gap-ds-sm bg-background px-ds-sm py-ds-sm text-success-foreground"><Check size={14} className="shrink-0" aria-hidden="true" /><span>{`${selected} in your quote`}</span></span>}
            {!selected && product.featured && <span className="rental-card-badge type-caption pointer-events-none absolute left-ds-md top-ds-md bg-background px-ds-sm py-ds-sm">Studio favorite</span>}
            {!demo && <button type="button" onClick={() => { setChoosingDate(false); setPreviewId(product.id); }} aria-label={`Quick view of ${product.name}`} title="Quick view" className="absolute right-ds-sm top-ds-sm inline-flex size-12 items-center justify-center border border-border bg-background hover:bg-secondary"><Eye size={18} strokeWidth={1.3} aria-hidden="true" /></button>}
          </div>
          <div className="flex flex-1 flex-col pt-ds-md">
          <span className="type-caption text-muted-foreground">{rentalCategoryShortLabel(product.category)}</span>
          <h3 id={`${id}-name`} className="public-card-title type-heading mt-ds-xs"><Link to={`/rentals/${product.id}`} state={browseState} className="hover:underline hover:underline-offset-4">{product.name}</Link></h3>
          <div className="mt-ds-sm flex flex-wrap items-baseline gap-x-ds-sm gap-y-ds-xs">
            <p id={`${id}-price`} className="type-body font-semibold tabular-nums">{demoLabels?.exampleRate ?? rentalPriceLabel(product, rate(product))}</p>
            {hasRentalPrice(product) && <span className="type-body text-muted-foreground">{`/ ${product.unitLabel || "piece"} / day`}</span>}
          </div>
          <div className="mt-auto pt-ds-lg">
            {demo ? <><p className="type-caption text-muted-foreground">{demoLabels?.exampleQuantity ?? `${product.stock} listed units · not live availability`}</p><button type="button" disabled className="ds-button ds-button-secondary mt-ds-sm min-h-12 w-full">Preview only</button></> : <>
            <p id={`${id}-availability`} data-availability={inquiryOnly ? "review" : state} className="type-caption flex items-start gap-ds-sm text-muted-foreground data-[availability=undated]:sr-only data-[availability=limited]:text-warning-foreground data-[availability=unavailable]:text-destructive data-[availability=error]:text-destructive data-[availability=available]:text-success-foreground">
              {inquiryOnly ? <CircleAlert size={15} className="shrink-0" aria-hidden="true" /> : !validDate ? <CalendarDays size={15} className="shrink-0" aria-hidden="true" /> : state === "available" ? <Check size={15} className="shrink-0" aria-hidden="true" /> : <CircleAlert size={15} className="shrink-0" aria-hidden="true" />}<span>{availability}</span>
            </p>
            {inquiryOnly ? <Link to={rentalInquiryPath(product)} className="ds-button ds-button-secondary mt-ds-sm min-h-12 w-full">Ask about this piece</Link> : !validDate ? <button type="button" onClick={() => { setChoosingDate(true); setPreviewId(product.id); }} aria-label={`Select dates and add ${product.name} to your quote`} className="ds-button ds-button-secondary mt-ds-sm min-h-12 w-full gap-ds-sm"><CalendarDays size={16} aria-hidden="true" />Select dates</button> : stock > 0 ? <form className="mt-ds-sm" noValidate onSubmit={event => { event.preventDefault(); save(); }}>
              <label htmlFor={id} className="type-caption mb-ds-sm block text-muted-foreground">{selected ? "Quantity in your quote" : "Quantity"}</label>
              <div className="rental-card-actions grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-ds-sm">
                <div data-invalid={!!help} className="rental-quantity-control flex items-center border border-input data-[invalid=true]:border-destructive">
                  <button type="button" disabled={quantity <= 1 || !raw} onClick={() => adjust((quantity || 1) - 1)} aria-label={`Decrease ${product.name} quantity`} className="flex size-11 items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"><Minus size={14} aria-hidden="true" /></button>
                  <input id={id} type="number" inputMode="numeric" min={1} max={stock} step={1} value={raw} onFocus={event => event.currentTarget.select()} onChange={event => draft(event.target.value)} aria-label={`Quantity of ${product.name}`} aria-invalid={!!help} aria-describedby={`${id}-availability${help ? ` ${id}-error` : ""}`} className="type-body min-h-12 w-16 min-w-0 bg-background px-ds-md text-center tabular-nums" />
                  <button type="button" disabled={quantity >= stock} onClick={() => adjust((quantity || 0) + 1)} aria-label={`Increase ${product.name} quantity`} className="flex size-11 items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"><Plus size={14} aria-hidden="true" /></button>
                </div>
                <button type="submit" data-selected={selected > 0 && quantity === selected} disabled={selected > 0 && quantity === selected} className="ds-button ds-button-primary min-h-12 min-w-0 gap-ds-xs whitespace-normal px-ds-sm data-[selected=true]:border-border data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground disabled:cursor-default disabled:opacity-100">{selected > 0 && quantity === selected ? <Check size={15} className="shrink-0" aria-hidden="true" /> : <Plus size={15} className="shrink-0" aria-hidden="true" />}<span>{selected ? quantity === selected ? "Added" : "Update quote" : "Add to quote"}</span></button>
              </div>
              {help && <p id={`${id}-error`} role="alert" className="type-caption mt-ds-sm flex items-start gap-ds-sm text-destructive"><CircleAlert size={15} aria-hidden="true" className="mt-ds-xs shrink-0" /><span>{help}</span></p>}
            </form> : <button type="button" onClick={() => { setChoosingDate(true); setPreviewId(product.id); }} className="ds-button ds-button-secondary mt-ds-md min-h-12 w-full">Try another date</button>}
            </>}
          </div>
          </div>
        </article>;
      })}
    </div>
    {!demo && preview && <RentalQuickView key={preview.id} product={preview} initialFocusDate={choosingDate} onClose={() => setPreviewId(null)} />}
  </>;
}
