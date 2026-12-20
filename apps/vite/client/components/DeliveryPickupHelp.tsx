import { Plus } from "lucide-react";

/** Optional, in-place guidance: never changes event details or quote state. */
export function DeliveryPickupHelp({ compact = false }: { compact?: boolean }) {
  return <details data-compact={compact} className="group mt-ds-lg border-t border-border data-[compact=true]:mt-ds-sm">
    <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-data-[compact=true]:py-ds-sm">
      <span>Delivery & pickup</span>
      <Plus size={17} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" />
    </summary>
    <dl className="grid gap-ds-lg pb-ds-md pt-ds-sm md:grid-cols-2">
      <div>
        <dt className="type-label">Can you deliver?</dt>
        <dd><p className="type-body mt-ds-sm text-pretty text-muted-foreground">Send your address and access needs for eligibility review.</p></dd>
      </div>
      <div>
        <dt className="type-label">How does pickup work?</dt>
        <dd><p className="type-body mt-ds-sm text-pretty text-muted-foreground">Confirm pieces, collection point, return times, and transport needs.</p></dd>
      </div>
      <div className="md:col-span-2">
        <dt className="type-label">Are service fees included?</dt>
        <dd><p className="type-body mt-ds-sm text-pretty text-muted-foreground">Services and fees are confirmed separately before booking. Unlisted fees aren’t waived.</p></dd>
      </div>
    </dl>
  </details>;
}
