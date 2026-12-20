import { Eye, EyeOff, HardDrive, Star } from "lucide-react";
import type { Product } from "../../lib/rental-store";
import { productReadiness } from "../../lib/product-readiness";

export function ProductPublishing({ draft, onChange }: { draft: Product; onChange: (value: Product) => void }) {
  const ready = productReadiness(draft);
  return <div className="space-y-ds-lg">
    <section aria-labelledby="product-visibility-title" className="border border-border bg-card p-ds-lg lg:p-ds-xl">
      <div className="flex flex-wrap items-start justify-between gap-ds-md">
        <div><h3 id="product-visibility-title" className="type-label text-xl">Listing visibility</h3><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Choose how this piece appears in your saved Rentals preview.</p></div>
        <span data-active={draft.active} className="type-label bg-muted px-ds-md py-ds-sm text-muted-foreground data-[active=true]:bg-accent data-[active=true]:text-accent-foreground">{draft.active ? "Active on save" : "Archived on save"}</span>
      </div>
      <label className="mt-ds-lg flex cursor-pointer items-start gap-ds-md border border-input p-ds-lg">
        <input type="checkbox" checked={draft.active} onChange={event => onChange({ ...draft, active: event.target.checked })} className="mt-ds-xs size-5 shrink-0 accent-primary" />
        <span><span className="type-label flex items-center gap-ds-sm">{draft.active ? <Eye size={17} aria-hidden="true" /> : <EyeOff size={17} aria-hidden="true" />}Show in Rentals</span><span className="type-body mt-ds-xs block text-muted-foreground">Archive to hide the listing. Existing bookings and history remain intact.</span></span>
      </label>
      <label className="mt-ds-md flex cursor-pointer items-start gap-ds-md border border-border p-ds-lg">
        <input type="checkbox" checked={!!draft.featured} onChange={event => onChange({ ...draft, featured: event.target.checked })} className="mt-ds-xs size-5 shrink-0 accent-primary" />
        <span><span className="type-label flex items-center gap-ds-sm"><Star size={17} aria-hidden="true" />Studio favorite</span><span className="type-body mt-ds-xs block text-muted-foreground">Include in the Favorites filter without changing its category.</span></span>
      </label>
    </section>
    <section aria-labelledby="publishing-behavior-title" className="border border-border bg-card p-ds-lg lg:p-ds-xl">
      <h3 id="publishing-behavior-title" className="type-label text-xl">What clients will see</h3>
      <dl className="mt-ds-lg divide-y divide-border">
        <div className="flex flex-wrap justify-between gap-ds-sm py-ds-md"><dt className="type-body text-muted-foreground">Listing details</dt><dd className="type-label">{ready.essentials ? "Name, category & description supplied" : "Missing required details"}</dd></div>
        <div className="flex flex-wrap justify-between gap-ds-sm py-ds-md"><dt className="type-body text-muted-foreground">Quote action</dt><dd className="type-label">{ready.inquiry ? "Inquiry · Studio confirmation" : "Select dates & request a quote"}</dd></div>
        <div className="flex flex-wrap justify-between gap-ds-sm py-ds-md"><dt className="type-body text-muted-foreground">Photography</dt><dd className="type-label">{ready.photos.length ? `${ready.photos.length} supplied · Check accuracy & rights` : "Photo-pending label"}</dd></div>
      </dl>
      <p className="type-body mt-ds-md max-w-prose text-muted-foreground">An active listing is not a confirmed booking. Unknown pricing, stock or allocation keeps the inquiry-only action.</p>
    </section>
    <aside className="border border-border bg-secondary p-ds-lg">
      <h3 className="type-label flex items-center gap-ds-sm"><HardDrive size={17} aria-hidden="true" />Save locally, release separately</h3>
      <p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Saving updates this browser only. Other visitors see changes after a deployed website release; no live publish or sync is connected here.</p>
      <p className="type-caption mt-ds-md text-muted-foreground">After saving, open Studio → Website to prepare a public release.</p>
    </aside>
  </div>;
}
