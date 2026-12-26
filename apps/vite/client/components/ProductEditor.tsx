import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { ArrowLeft, ArrowRight, CalendarDays, CircleAlert, Eye, HardDrive, ImageIcon, LoaderCircle, Package, Save, SlidersHorizontal, Tag, Trash2, X } from "lucide-react";
import { dateAfter, displayDate, useRentals, type Product } from "../lib/rental-store";
import { photographKey, useWebsitePhotography } from "../lib/website-photography";
import { useMobileViewport } from "../lib/use-mobile-viewport";
import { ProductRules } from "./ProductRules";
import { ProductDetailsFields } from "./products/ProductDetailsFields";
import { ProductEditorPreview } from "./products/ProductEditorPreview";
import { ProductPhotography } from "./products/ProductPhotography";
import { ProductInventory } from "./products/ProductInventory";
import { peakCommitment } from "../lib/product-workflow";
import { productPricingError } from "../lib/rental-pricing";
import { ProductPublishing } from "./products/ProductPublishing";
import { ProductPriceConfirmation, ProductStockConfirmation } from "./products/ProductFactControls";
import "./products/product-editor.css";

export type ProductEditorSection = "details" | "images" | "pricing" | "inventory" | "publishing";
type Section = ProductEditorSection;
const sections: Section[] = ["details", "images", "pricing", "inventory", "publishing"];
const sectionCopy = {
  details: { title: "Overview", description: "Name, category and the details included in your listing." },
  images: { title: "Images", description: "Review your cover and actual-item photography." },
  pricing: { title: "Pricing & rental terms", description: "Confirm rates, payment rules and quote calculations." },
  inventory: { title: "Inventory & availability", description: "Manage rentable units, commitments and date holds." },
  publishing: { title: "Publishing", description: "Review visibility and inquiry safeguards before saving." },
};
const blank: Product = { id: "", name: "", category: "", price: 0, stock: 0, priceOnRequest: true, stockUnconfirmed: true, image: "", description: "", dimensions: "", active: true };

export function ProductEditor({ product, open, onClose, onSaved, initialSection = "details", inventoryDate, initialCategory }: { product: Product | null; open: boolean; onClose: () => void; onSaved?: (product: Product) => void; initialSection?: ProductEditorSection; inventoryDate?: string; initialCategory?: string }) {
  const { products, setProducts, orders, blocks, categories } = useRentals();
  const { locationFor } = useWebsitePhotography();
  const [draft, setDraft] = useState<Product>(blank);
  const [tab, setTab] = useState<Section>("details");
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState("");
  const [discarding, setDiscarding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [initial, setInitial] = useState(JSON.stringify(blank));
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const { keyboardOpen, height: viewportHeight } = useMobileViewport(open);
  const dirty = JSON.stringify(draft) !== initial;
  const hasHistory = !!product && (orders.some(order => order.lines.some(line => line.productId === product.id)) || blocks.some(block => block.productId === product.id));
  const step = sections.indexOf(tab);

  useEffect(() => {
    if (open) {
      const next = product ? { ...product } : { ...blank, category: initialCategory && categories.includes(initialCategory) ? initialCategory : categories[0] ?? "" };
      setDraft(next); setInitial(JSON.stringify(next)); setError(""); setInvalid(""); setTab(initialSection);
      setDiscarding(false); setDeleting(false); setMobilePreview(false); setUploading(false);
      if (!dialog.current?.open) { opener.current = document.activeElement as HTMLElement | null; dialog.current?.showModal(); }
      if (scroll.current) scroll.current.scrollTop = 0;
    } else dialog.current?.close();
  }, [product, open, initialSection]);
  useEffect(() => {
    if (!open) return;
    const releaseScroll = lockPageScroll();
    return () => { releaseScroll(); if (opener.current?.isConnected) opener.current.focus({ preventScroll: true }); };
  }, [open]);
  useEffect(() => {
    if (!open || (!dirty && !uploading)) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [open, dirty, uploading]);

  const change = (next: Product) => { setDraft(next); setError(""); setInvalid(""); setDiscarding(false); setDeleting(false); };
  const go = (section: Section) => {
    setTab(section); setMobilePreview(false);
    if (scroll.current) scroll.current.scrollTop = 0;
  };
  const requestClose = () => {
    if (uploading) return;
    if (dirty) { setDiscarding(true); setDeleting(false); }
    else onClose();
  };
  const tabKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === "Home" ? 0 : event.key === "End" ? sections.length - 1 : (step + (["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : sections.length - 1)) % sections.length;
    go(sections[index]); dialog.current?.querySelector<HTMLButtonElement>(`#editor-${sections[index]}-tab`)?.focus();
  };
  const fail = (message: string, section: Section, field = "") => {
    setError(message); setInvalid(field); go(section);
    requestAnimationFrame(() => (field ? dialog.current?.querySelector<HTMLElement>(`#${field}`) : dialog.current?.querySelector<HTMLElement>("#product-editor-error"))?.focus());
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (uploading) return;
    setError(""); setInvalid(""); setDiscarding(false); setDeleting(false);
    if (product && JSON.stringify(products.find(item => item.id === product.id)) !== initial) { fail("This product changed or was removed while you were editing. Your draft is kept here; copy your changes before reopening the latest product.", tab); return; }
    if (!draft.name.trim()) { fail("Give this product a name before saving.", "details", "edit-product-name"); return; }
    if (draft.name.trim().length > 180) { fail("Keep the product name within 180 characters.", "details", "edit-product-name"); return; }
    if (!categories.includes(draft.category)) { fail("Select an existing rental category before saving. If none exist, create one in Manage categories.", "details", "edit-category"); return; }
    if (!draft.description.trim()) { fail("Add a description explaining the piece and what is included.", "details", "edit-description"); return; }
    if (!Number.isSafeInteger(Math.round(draft.price * 100)) || draft.price < 0) { fail("Enter a valid rental rate of $0 or more within the supported currency range.", "pricing", "edit-price"); return; }
    if (!Number.isInteger(draft.stock) || draft.stock < 0 || draft.stock > 1000000) { fail("Inventory must be a whole number between 0 and 1,000,000.", "inventory", "edit-stock"); return; }
    const images = Array.from(new Set([draft.image, ...(draft.images ?? [])].filter(Boolean)));
    if (images.some(image => {
      if (image.startsWith("data:image/jpeg;base64,")) return false;
      if (image.startsWith(import.meta.env.BASE_URL) && !image.startsWith("//")) return false;
      try { const url = new URL(image); return url.protocol !== "https:" || !!url.username || !!url.password; } catch { return true; }
    })) { fail("Use a public HTTPS image URL without credentials, or upload a JPG, PNG, or WebP photo.", "images"); return; }
    const originalPhotos = new Set([product?.image, ...(product?.images ?? [])].filter((image): image is string => !!image).map(photographKey));
    if (images.some(image => (!originalPhotos.has(photographKey(image)) && locationFor(image)) || products.some(item => item.id !== product?.id && [item.image, ...(item.images ?? [])].some(photo => photo && photographKey(photo) === photographKey(image))))) { fail("This photograph already belongs to another page or rental. Choose unique authorized photography.", "images"); return; }
    const payment = draft.paymentRule;
    if (payment && (!Number.isFinite(payment.value) || payment.value <= 0 || (payment.type === "percent" && payment.value > 100))) { fail("Enter a positive payment minimum. Percentage deposits cannot exceed 100%.", "pricing", "product-payment-value"); return; }
    const pricingIssue = productPricingError(draft);
    if (pricingIssue) { fail(pricingIssue, "pricing", "edit-price"); return; }
    const rules = draft.priceRules ?? [];
    const badRule = rules.find((rule, index) => !rule.label.trim() || !rule.start || !rule.end || displayDate(rule.start) === "Date needs review" || displayDate(rule.end) === "Date needs review" || rule.end < rule.start || !Number.isSafeInteger(Math.round(rule.price * 100)) || rule.price < 0 || rules.some((other, otherIndex) => index !== otherIndex && rule.start <= other.end && rule.end >= other.start));
    if (badRule) { fail("Each date rate needs a name, valid non-overlapping dates, and a non-negative rate.", "pricing", `${badRule.id}-label`); return; }
    const peak = peakCommitment({ ...draft, stockUnconfirmed: false }, orders, blocks, dateAfter(0));
    if (peak.needsReview) { fail("Saved reservations or holds need review before inventory can be changed. Your draft is kept.", "inventory", "edit-stock"); return; }
    if (draft.stock < peak.quantity) { fail(`At least ${peak.quantity} units are committed, unreturned or held on ${displayDate(peak.date)}. Resolve commitments before reducing stock.`, "inventory", "edit-stock"); return; }
    const value: Product = { ...draft, name: draft.name.trim(), description: draft.description.trim(), dimensions: draft.dimensions.trim(), price: Math.round(draft.price * 100) / 100, image: images[0] ?? "", images, id: product?.id ?? `GD-${crypto.randomUUID().slice(0, 8).toUpperCase()}` };
    try {
      setProducts(latest => {
        if (product && JSON.stringify(latest.find(item => item.id === product.id)) !== initial) throw new Error("This product changed in another window. Your draft is kept; reopen the latest product before saving.");
        return product ? latest.map(item => item.id === product.id ? value : item) : [...latest, value];
      });
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Nothing was saved. Keep this editor open and retry."); return; }
    setInitial(JSON.stringify(value)); onSaved?.(value); onClose();
  };
  const remove = () => {
    if (!product || hasHistory || uploading) return;
    try {
      setProducts(latest => {
        if (JSON.stringify(latest.find(item => item.id === product.id)) !== initial) throw new Error("This product changed in another window. Reopen it before deleting; nothing was removed.");
        return latest.filter(item => item.id !== product.id);
      });
    } catch (failure) { setError(failure instanceof Error ? failure.message : "This product could not be deleted. Keep the editor open and retry."); return; }
    onClose();
  };

  return <dialog ref={dialog} data-keyboard-open={keyboardOpen} style={keyboardOpen ? { height: viewportHeight, maxHeight: viewportHeight, top: 0, bottom: "auto" } : undefined} aria-labelledby="product-editor-title" aria-describedby="product-editor-description" onCancel={event => { event.preventDefault(); requestClose(); }} onClick={event => { const bounds = event.currentTarget.getBoundingClientRect(); if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) requestClose(); }} className="mobile-product-editor fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none overflow-hidden border border-border bg-background p-0 font-body text-foreground backdrop:bg-primary/60 md:h-[94dvh] md:w-[96vw] md:max-w-[1600px] md:rounded-lg">
    {open && <div className="flex h-full min-h-0 flex-col">
      <header className="mobile-product-editor-header shrink-0 border-b border-border bg-background px-ds-lg py-ds-lg lg:px-ds-xl">
        <div className="flex items-start justify-between gap-ds-lg">
          <div className="min-w-0"><p className="type-caption mb-ds-sm flex items-center gap-ds-sm text-muted-foreground"><Package size={14} aria-hidden="true" /><span>Products</span><span aria-hidden="true">/</span><span>{product ? product.id : "New product"}</span></p><h2 id="product-editor-title" className="type-label break-words text-2xl lg:text-3xl">{product ? draft.name || "Edit product" : "Add rental product"}</h2><p id="product-editor-description" className="mobile-product-editor-intro type-caption mt-ds-sm text-muted-foreground">Product editor · Changes stay in your draft until saved.</p></div>
          <div className="flex shrink-0 items-center gap-ds-sm"><span data-dirty={dirty} className="type-caption hidden items-center gap-ds-sm border border-border px-ds-md py-ds-sm text-muted-foreground data-[dirty=true]:bg-secondary sm:inline-flex"><span data-dirty={dirty} className="size-2 rounded-full bg-border data-[dirty=true]:bg-warning-foreground" aria-hidden="true" />{uploading ? "Preparing photos…" : dirty ? "Unsaved changes" : product ? "No changes" : "Not saved yet"}</span><button type="button" disabled={uploading} onClick={requestClose} aria-label="Close product editor" className="flex size-11 items-center justify-center border border-border text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40"><X size={20} aria-hidden="true" /></button></div>
        </div>
      </header>
      <form ref={form} onSubmit={submit} noValidate onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); form.current?.requestSubmit(); } }} className="flex min-h-0 flex-1 flex-col">
        <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="grid min-h-full items-start lg:grid-cols-[224px_minmax(0,1fr)]">
            <aside className="min-w-0 border-b border-border bg-card p-ds-md lg:sticky lg:top-0 lg:border-b-0 lg:p-ds-lg" aria-label="Product setup">
              <p className="type-caption mb-ds-lg hidden uppercase text-muted-foreground lg:block">Product setup</p>
              <div className="ds-tabs"><div className="mobile-product-editor-tabs ds-tab-list flex gap-ds-sm overflow-x-auto border-0 lg:flex-col lg:overflow-visible" role="tablist" aria-label="Product editing sections" onKeyDown={tabKeys}>
                <button type="button" id="editor-details-tab" role="tab" aria-selected={tab === "details"} tabIndex={tab === "details" ? 0 : -1} aria-controls="editor-details-panel" onClick={() => go("details")} className="ds-tab flex min-h-12 shrink-0 items-center gap-ds-sm border-b-0 bg-background px-ds-md py-ds-md text-left aria-selected:bg-primary aria-selected:text-primary-foreground lg:w-full"><SlidersHorizontal size={18} className="shrink-0" aria-hidden="true" /><span><span className="type-label block">Overview</span><span className="type-caption mt-ds-xs hidden opacity-70 lg:block">Name, category & details</span></span></button>
                <button type="button" id="editor-images-tab" role="tab" aria-selected={tab === "images"} tabIndex={tab === "images" ? 0 : -1} aria-controls="editor-images-panel" onClick={() => go("images")} className="ds-tab flex min-h-12 shrink-0 items-center gap-ds-sm border-b-0 bg-background px-ds-md py-ds-md text-left aria-selected:bg-primary aria-selected:text-primary-foreground lg:w-full"><ImageIcon size={18} className="shrink-0" aria-hidden="true" /><span><span className="type-label block">Images</span><span className="type-caption mt-ds-xs hidden opacity-70 lg:block">Cover & four-view brief</span></span></button>
                <button type="button" id="editor-pricing-tab" role="tab" aria-selected={tab === "pricing"} tabIndex={tab === "pricing" ? 0 : -1} aria-controls="editor-pricing-panel" onClick={() => go("pricing")} className="ds-tab flex min-h-12 shrink-0 items-center gap-ds-sm border-b-0 bg-background px-ds-md py-ds-md text-left aria-selected:bg-primary aria-selected:text-primary-foreground lg:w-full"><Tag size={18} className="shrink-0" aria-hidden="true" /><span><span className="type-label block">Pricing</span><span className="type-caption mt-ds-xs hidden opacity-70 lg:block">Rates & reservation rules</span></span></button>
                <button type="button" id="editor-inventory-tab" role="tab" aria-selected={tab === "inventory"} tabIndex={tab === "inventory" ? 0 : -1} aria-controls="editor-inventory-panel" onClick={() => go("inventory")} className="ds-tab flex min-h-12 shrink-0 items-center gap-ds-sm border-b-0 bg-background px-ds-md py-ds-md text-left aria-selected:bg-primary aria-selected:text-primary-foreground lg:w-full"><CalendarDays size={18} className="shrink-0" aria-hidden="true" /><span><span className="type-label block">Inventory</span><span className="type-caption mt-ds-xs hidden opacity-70 lg:block">Quantity & availability</span></span></button>
                <button type="button" id="editor-publishing-tab" role="tab" aria-selected={tab === "publishing"} tabIndex={tab === "publishing" ? 0 : -1} aria-controls="editor-publishing-panel" onClick={() => go("publishing")} className="ds-tab flex min-h-12 shrink-0 items-center gap-ds-sm border-b-0 bg-background px-ds-md py-ds-md text-left aria-selected:bg-primary aria-selected:text-primary-foreground lg:w-full"><Eye size={18} className="shrink-0" aria-hidden="true" /><span><span className="type-label block">Publishing</span><span className="type-caption mt-ds-xs hidden opacity-70 lg:block">Visibility & readiness</span></span></button>
              </div></div>
              <div className="mt-ds-xl hidden border-t border-border pt-ds-lg lg:block"><HardDrive size={18} strokeWidth={1.5} className="mb-ds-sm text-muted-foreground" aria-hidden="true" /><p className="type-label text-foreground">This device only</p><p className="type-caption mt-ds-sm text-muted-foreground">Product changes and photos are saved in this browser. They do not sync to other devices.</p></div>
              {product && <div className="mt-ds-xl hidden border-t border-border pt-ds-lg lg:block"><button type="button" onClick={() => { setDeleting(true); setDiscarding(false); }} disabled={hasHistory || uploading} className="type-caption flex min-h-11 items-center gap-ds-sm text-destructive hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"><Trash2 size={15} aria-hidden="true" />Delete product</button>{hasHistory && <p className="type-caption mt-ds-xs text-muted-foreground">Order history or holds retained. Archive under Publishing instead.</p>}</div>}
            </aside>
            <div className="mobile-product-editor-body min-w-0 border-border bg-muted/30 p-ds-lg lg:border-l lg:p-ds-xl">
              <div className="mb-ds-lg flex flex-wrap items-start justify-between gap-ds-md"><div><p className="type-caption mb-ds-sm text-muted-foreground">{`PRODUCT EDITOR / 0${step + 1}`}</p><h3 className="type-label text-2xl">{sectionCopy[tab].title}</h3><p className="type-body mt-ds-xs max-w-2xl text-muted-foreground">{sectionCopy[tab].description}</p></div><button type="button" aria-expanded={mobilePreview} onClick={() => { const next = !mobilePreview; setMobilePreview(next); if (next) requestAnimationFrame(() => preview.current?.scrollIntoView({ block: "start" })); }} className="ds-button ds-button-secondary min-h-11 gap-ds-sm xl:hidden"><Eye size={16} aria-hidden="true" />{mobilePreview ? "Hide preview" : "Preview"}</button></div>
              <div className="grid items-start gap-ds-xl xl:grid-cols-[minmax(0,1fr)_304px]">
                <div className="min-w-0">
                  <div id="editor-details-panel" role="tabpanel" aria-labelledby="editor-details-tab" hidden={tab !== "details"} className="ds-tab-panel"><ProductDetailsFields draft={draft} onChange={change} invalid={invalid} /></div>
                  <div id="editor-images-panel" role="tabpanel" aria-labelledby="editor-images-tab" hidden={tab !== "images"} className="ds-tab-panel"><ProductPhotography key={product?.id ?? "new-product"} draft={draft} onBusyChange={busy => { setUploading(busy); if (busy) { setDiscarding(false); setDeleting(false); } }} onChange={images => { setDraft(previous => ({ ...previous, image: images[0] ?? "", images })); setError(""); setInvalid(""); }} /></div>
                  <div id="editor-pricing-panel" role="tabpanel" aria-labelledby="editor-pricing-tab" hidden={tab !== "pricing"} className="ds-tab-panel"><ProductPriceConfirmation draft={draft} onChange={change} /><ProductRules draft={draft} onChange={change} invalid={invalid} /></div>
                  <div id="editor-inventory-panel" role="tabpanel" aria-labelledby="editor-inventory-tab" hidden={tab !== "inventory"} className="ds-tab-panel"><ProductStockConfirmation draft={draft} onChange={change} /><ProductInventory draft={draft} saved={product} onChange={change} invalid={invalid} initialDate={inventoryDate} /></div>
                  <div id="editor-publishing-panel" role="tabpanel" aria-labelledby="editor-publishing-tab" hidden={tab !== "publishing"} className="ds-tab-panel"><ProductPublishing draft={draft} onChange={change} /></div>
                  {product && <button type="button" disabled={hasHistory || uploading} onClick={() => { setDeleting(true); setDiscarding(false); }} className="type-caption mt-ds-lg flex min-h-11 items-center gap-ds-sm text-destructive disabled:text-muted-foreground lg:hidden"><Trash2 size={15} aria-hidden="true" />{hasHistory ? "History retained · archive under Publishing" : "Delete product"}</button>}
                </div>
                <div ref={preview} data-preview={mobilePreview} className="hidden min-w-0 data-[preview=true]:block xl:sticky xl:top-ds-xl xl:block"><ProductEditorPreview draft={draft} onSection={go} /></div>
              </div>
            </div>
          </div>
        </div>
        <footer className="mobile-product-editor-footer shrink-0 border-t border-border bg-background px-ds-lg py-ds-md lg:px-ds-xl">
          {!discarding && !deleting && step < sections.length - 1 && <button type="button" disabled={uploading} onClick={() => go(sections[step + 1])} className="ds-button ds-button-secondary mb-ds-sm min-h-12 w-full justify-between gap-ds-md md:hidden"><span>{`Next: ${sectionCopy[sections[step + 1]].title}`}</span><ArrowRight size={16} aria-hidden="true" /></button>}
          {error && <p id="product-editor-error" tabIndex={-1} role="alert" className="type-caption mb-ds-md flex items-start gap-ds-sm border border-destructive/30 bg-destructive/5 p-ds-md text-destructive"><CircleAlert size={16} className="shrink-0" aria-hidden="true" />{error}</p>}
          {(discarding || deleting) ? <div className="flex flex-wrap items-center justify-between gap-ds-md" role="alert">
            <div><p className="type-label">{deleting ? "Permanently delete this product?" : "Discard unsaved changes?"}</p><p className="type-body mt-ds-xs text-muted-foreground">{deleting ? "The listing will be removed from this browser. This cannot be undone." : "Product edits will be lost. Calendar holds already saved will remain."}</p></div>
            <div className="flex flex-wrap gap-ds-sm"><button type="button" onClick={() => { setDeleting(false); setDiscarding(false); }} className="ds-button ds-button-secondary">Keep editing</button><button type="button" onClick={deleting ? remove : onClose} className="ds-button bg-destructive text-destructive-foreground hover:bg-destructive/90">{deleting ? "Delete product" : "Discard changes"}</button></div>
          </div> : <div className="flex flex-wrap items-center justify-between gap-ds-md">
            <div className="hidden items-center gap-ds-md sm:flex">{step > 0 && <button type="button" onClick={() => go(sections[step - 1])} className="type-label flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16} aria-hidden="true" />Back</button>}<p className="type-caption text-muted-foreground">{`${step + 1} of ${sections.length} · Saved on this device only`}</p></div>
            <div className="flex w-full flex-wrap items-center justify-end gap-ds-sm sm:w-auto"><button type="button" disabled={uploading} onClick={requestClose} className="ds-button ds-button-secondary">Cancel</button>{step < sections.length - 1 && <button type="button" onClick={() => go(sections[step + 1])} className="ds-button ds-button-secondary hidden gap-ds-sm md:inline-flex"><span>{`Next: ${sectionCopy[sections[step + 1]].title}`}</span><ArrowRight size={16} aria-hidden="true" /></button>}<button type="submit" disabled={uploading || (!!product && !dirty)} className="ds-button ds-button-primary flex-1 gap-ds-sm sm:flex-none">{uploading ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}<span>{uploading ? "Preparing photos…" : product ? "Save changes" : "Create product"}</span></button></div>
          </div>}
        </footer>
      </form>
    </div>}
  </dialog>;
}
