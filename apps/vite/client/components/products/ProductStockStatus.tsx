import { CheckCircle2, CircleAlert, Clock3, PackageX } from "lucide-react";
import type { Product } from "../../lib/rental-store";
import { stockCondition, type ProductUsage } from "../../lib/product-workflow";

export function ProductStockStatus({ product, usage, compact = false }: { product: Product; usage: ProductUsage; compact?: boolean }) {
  if (compact) {
    const state = stockCondition(product, usage);
    const conflict = usage.needsReview || usage.excess > 0;
    const needsConfirmation = product.stockUnconfirmed || product.availabilityOnRequest;
    const label = usage.needsReview ? "Records need review" : usage.excess > 0 ? "Inventory conflict" : product.stockUnconfirmed ? "Stock to confirm" : product.availabilityOnRequest ? "Allocation required" : state === "available" ? "Available" : state === "partial" ? "Limited" : state === "zero-stock" ? "No inventory set" : "Fully committed";
    return <span className="block text-left">
      <span data-stock={conflict ? "conflict" : needsConfirmation ? "confirm" : state} className="type-caption inline-flex items-center gap-ds-xs rounded-sm bg-muted px-ds-sm py-ds-xs font-bold text-muted-foreground data-[stock=available]:bg-success data-[stock=available]:text-success-foreground data-[stock=partial]:bg-warning data-[stock=partial]:text-warning-foreground data-[stock=confirm]:bg-warning data-[stock=confirm]:text-warning-foreground data-[stock=conflict]:bg-destructive/10 data-[stock=conflict]:text-destructive">
        {conflict || needsConfirmation ? <CircleAlert size={13} className="shrink-0" aria-hidden="true" /> : state === "available" ? <CheckCircle2 size={13} className="shrink-0" aria-hidden="true" /> : <Clock3 size={13} className="shrink-0" aria-hidden="true" />}<span>{label}</span>
      </span>
      <span className="type-caption mt-ds-xs block tabular-nums text-muted-foreground">{product.stockUnconfirmed ? "Inquiry only · quantity unknown" : usage.needsReview ? "Availability not verified" : `${usage.remaining} / ${product.stock} unallocated`}</span>
      {(usage.excess > 0 || usage.unreturned > 0) && <span className="type-caption mt-ds-xs block text-destructive">{usage.excess > 0 ? `${usage.excess} over capacity` : `${usage.unreturned} not returned`}</span>}
    </span>;
  }
  if (product.stockUnconfirmed) return <div><p className="type-label text-warning-foreground">Stock to confirm</p><p className="type-body mt-ds-sm text-muted-foreground">Rental-unit quantity not supplied. Inquiry only; no availability inferred.</p></div>;
  const state = stockCondition(product, usage);
  const label = usage.needsReview ? "Records need review" : state === "available" ? "Available" : state === "partial" ? "Limited" : state === "conflict" ? "Inventory conflict" : state === "zero-stock" ? "No inventory set" : "Fully committed";
  return <div>
    {product.availabilityOnRequest && <p className="type-label mb-ds-sm text-warning-foreground">Inquiry only · Studio allocation required</p>}
    <span data-stock={state} className="type-caption inline-flex items-center gap-ds-xs rounded-sm bg-muted px-ds-sm py-ds-xs font-bold text-muted-foreground data-[stock=available]:bg-success data-[stock=available]:text-success-foreground data-[stock=partial]:bg-warning data-[stock=partial]:text-warning-foreground data-[stock=conflict]:bg-destructive/10 data-[stock=conflict]:text-destructive">
      {state === "available" ? <CheckCircle2 size={13} aria-hidden="true" /> : state === "partial" ? <Clock3 size={13} aria-hidden="true" /> : state === "conflict" ? <CircleAlert size={13} aria-hidden="true" /> : <PackageX size={13} aria-hidden="true" />}
      <span>{label}</span>
    </span>
    <p className="type-label mt-ds-sm tabular-nums">{usage.needsReview ? "Availability not verified" : `${usage.remaining} available / ${product.stock} total`}</p>
    {usage.needsReview ? <p className="type-caption mt-ds-xs text-destructive">Recover invalid stock, booking or hold records before relying on availability.</p> : usage.excess > 0 ? <p className="type-caption mt-ds-xs text-destructive">{`${usage.excess} over capacity · review commitments`}</p> : <p className="type-caption mt-ds-xs text-muted-foreground">{`${usage.booked} allocated · ${usage.blocked} on hold`}</p>}
    {usage.unreturned > 0 && <p className="type-caption mt-ds-xs text-warning-foreground">{`${usage.unreturned} allocated units have no saved physical return`}</p>}
    {product.availabilityOnRequest && <p className="type-body mt-ds-sm text-muted-foreground">{product.availabilityNote || "Confirm the exact configuration before using this physical stock in a quote."}</p>}
  </div>;
}
