import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Camera, Download, FileSpreadsheet } from "lucide-react";
import { inventoryAttachmentProducts, inventorySheet, inventorySourceName } from "../../data/inventory-sheet";
import { downloadCsv } from "../../lib/download";
import { hasConfirmedStock, needsRentalInquiry, rentalInquiryReasons, rentalPriceLabel } from "../../lib/rental-pricing";
import { useRentals, type Product } from "../../lib/rental-store";
import type { ProductEditorSection } from "../ProductEditor";
import { matchSourceProducts } from "../../lib/inventory-source-review";
import { usePublicWebsite } from "../../lib/public-website";
import deployment from "../../lib/deployment-config.json";

export function InventoryAttachmentReview({ onEdit }: { onEdit: (product: Product, section?: ProductEditorSection) => void }) {
  const { products } = useRentals();
  const { useLocalContent } = usePublicWebsite();
  const [error, setError] = useState("");
  const matches = matchSourceProducts(inventoryAttachmentProducts, products);
  const imported = matches.flatMap(row => row.installed ? [row.installed] : []);
  const missing = matches.filter(row => !row.installed);
  const visible = imported.filter(product => product.active);
  const review = imported.filter(product => needsRentalInquiry(product) || !product.active);
  const missingPhotos = imported.filter(product => product.active && !product.image);
  const downloadBrief = () => {
    try {
      downloadCsv("gardenia-product-photography-brief.csv", [
        ["SKU", "Product", "Category", "Verified description / reference facts", "Dimensions", "Required views", "Photography direction", "Reference status"],
        ...visible.map(product => [product.id, product.name, product.category, product.description, product.dimensions, "Front; left; right; back", "Photograph the actual item on a very light gray seamless background with soft studio lighting. Keep the entire item visible, with consistent scale and camera height. Preserve its exact shape, finish, proportions, upholstery and components. Do not invent concealed surfaces or included accessories.", "CSV image field is empty; the PDF has visual references that still need verified linking. Obtain actual-item photos before any edits."]),
      ]);
      setError("");
    } catch { setError("The photography brief could not be downloaded. Try again; no inventory has changed."); }
  };
  return <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="inventory-attachment-title">
    <div className="flex flex-wrap items-start justify-between gap-ds-lg">
      <div className="min-w-0">
        <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><FileSpreadsheet size={16} aria-hidden="true" />ATTACHED INVENTORY · CSV-DERIVED PREPARATION</p>
        <h2 id="inventory-attachment-title" className="type-body mt-ds-sm font-bold">Your inventory, with the source kept intact.</h2>
        <p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Clearer names, categorized listings and source-based descriptions. Missing facts remain flagged instead of being filled with invented prices, quantities or specifications.</p>
      </div>
      <div className="flex flex-wrap gap-ds-sm"><Link to="/rentals?studioPreview=1#rental-collection" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">View rentals <ArrowUpRight size={16} aria-hidden="true" /></Link>{deployment.firebase === null && useLocalContent && <Link to="/rentals?studioPreview=1&catalogDemo=1#rental-collection" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Demo preview <ArrowUpRight size={16} aria-hidden="true" /></Link>}</div>
    </div>
    <dl className="mt-ds-lg grid grid-cols-2 gap-ds-lg border-y border-border py-ds-lg lg:grid-cols-4">
      <div><dt className="type-caption text-muted-foreground">Source records</dt><dd className="type-body mt-ds-xs font-bold tabular-nums">{inventorySheet.rows.length}</dd></div>
      <div><dt className="type-caption text-muted-foreground">Listed rental variants</dt><dd className="type-body mt-ds-xs font-bold tabular-nums">{visible.length}</dd></div>
      <div><dt className="type-caption text-muted-foreground">Inquiry-only listings</dt><dd className="type-body mt-ds-xs font-bold tabular-nums">{visible.filter(needsRentalInquiry).length}</dd></div>
      <div><dt className="type-caption text-muted-foreground">Awaiting cover photos</dt><dd className="type-body mt-ds-xs font-bold tabular-nums">{missingPhotos.length}</dd></div>
    </dl>
    {missing.length > 0 && <details className="mt-ds-lg border-t border-border pt-ds-sm"><summary className="type-label min-h-12 cursor-pointer py-ds-md">{`${missing.length} source variants not uniquely present in this workspace`}</summary><p className="type-body mt-ds-sm text-muted-foreground">Prepared source values are retained for review below. These records were not restored or published; an absent SKU may have been intentionally removed. Existing product edits and archived listings are unchanged.</p><ul className="mt-ds-md divide-y divide-border">{missing.map(({ template, status }) => <li key={template.id} className="py-ds-md"><p className="type-label">{template.name} · {template.id}</p><p className="type-caption text-muted-foreground">{`${rentalPriceLabel(template)} · ${hasConfirmedStock(template) ? `${template.stock} listed units` : "Quantity unconfirmed"} · ${status === "ambiguous" ? "Duplicate SKU needs review" : "Not in current workspace"}`}</p><p className="type-body mt-ds-xs text-muted-foreground">{template.description}</p></li>)}</ul></details>}
    <div className="mt-ds-lg grid gap-ds-xl xl:grid-cols-2">
      <div>
        <h3 className="type-label">Important inventory decisions</h3>
        <ul className="mt-ds-md list-disc space-y-ds-sm pl-ds-lg">
          <li className="type-body text-muted-foreground">The four column sizes have separate rates and stock quantities.</li>
          <li className="type-body text-muted-foreground">Gold arches are a set of three; the number of available sets is not stated.</li>
          <li className="type-body text-muted-foreground">Chiavari chairs and blossom trees share stock across their finishes or colors.</li>
          <li className="type-body text-muted-foreground">Missing or $0 rates never become free rentals. Unknown quantities never become available units.</li>
          <li className="type-body text-muted-foreground">Shared finishes and complete packages need studio allocation before calculated quotes. Existing bookings, holds and unreturned goods still consume physical stock.</li>
          <li className="type-body text-muted-foreground">The empty second Stage Façade record is retained but archived as a possible duplicate.</li>
        </ul>
      </div>
      <div className="border border-border bg-muted p-ds-lg">
        <h3 className="type-label flex items-center gap-ds-sm"><Camera size={17} aria-hidden="true" />Four-view photography · Awaiting references</h3>
        <p className="type-body mt-ds-md text-muted-foreground">All CSV image fields are empty. The supplied PDF has image references that have not yet been verified and linked to the product records. Upload actual-item photos in the Photography tab; no other-angle image is inferred.</p>
        <p className="type-body mt-ds-sm text-muted-foreground">Requested finish: very light gray background, soft studio lighting, consistent framing. JEPA provides prototype guidance here; it is not a connected image generator.</p>
        <button type="button" onClick={downloadBrief} className="ds-button ds-button-secondary mt-ds-md min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />Download photography brief</button>
        {error && <p role="alert" className="type-body mt-ds-sm text-destructive">{error}</p>}
      </div>
    </div>
    <details className="mt-ds-lg border-t border-border pt-ds-sm">
      <summary className="type-label min-h-12 cursor-pointer py-ds-md">Pricing & availability review queue</summary>
      <p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Keep inquiry safeguards enabled until the studio verifies the rate, rentable-unit count and any finish or package allocation. Enter confirmed values in Pricing and Inventory, then review the safeguards in Details. No rates or stock have been estimated.</p>
      <p className="type-caption mt-ds-sm break-words text-muted-foreground">{`${inventorySourceName} · Source-preserving import · Existing owner edits are not overwritten`}</p>
      <ul className="mt-ds-md divide-y divide-border">
        {review.map((product, index) => <li key={product.id} data-source-record={product.source?.record} className="flex flex-wrap items-center justify-between gap-ds-md py-ds-md">
          <div className="min-w-0 max-w-prose"><p className="type-label">{product.name}</p><p className="type-body mt-ds-xs text-muted-foreground">{!product.active ? "Archived · Confirm whether this is a distinct item" : `${rentalPriceLabel(product)} · ${!hasConfirmedStock(product) ? "Rental-unit count unconfirmed" : `${product.stock} listed units · Not a live availability check`}`}</p>{product.active && <ul className="mt-ds-sm list-disc space-y-ds-xs pl-ds-lg">{rentalInquiryReasons(product).map((reason, reasonIndex) => <li key={reasonIndex} className="type-body text-muted-foreground">{reason}</li>)}</ul>}</div>
          <button type="button" onClick={() => onEdit(product, "details")} className="ds-button ds-button-secondary min-h-11">Review source & edit</button>
        </li>)}
      </ul>
    </details>
    <p className="type-caption mt-ds-md text-muted-foreground">The attached catalog ships with this app. Studio edits remain browser-local until included in a deployed public release; this is not a live inventory or Google Sheets connection.</p>
  </section>;
}
