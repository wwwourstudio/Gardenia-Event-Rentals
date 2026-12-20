import { useEffect, useRef, useState } from "react";
import { LoaderCircle, MapPin } from "lucide-react";
import { checkDeliveryDistance } from "../../lib/delivery";
import { useRentals, type Settings } from "../../lib/rental-store";

export function DeliveryConnectionTest({ draft }: { draft: Settings }) {
  const { settings } = useRentals();
  const [address, setAddress] = useState("");
  const [result, setResult] = useState<{ miles: number; label: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const originSaved = !!settings.originConfirmed && !!settings.deliveryOrigin?.trim() && settings.deliveryOrigin === draft.deliveryOrigin && !!draft.originConfirmed;
  useEffect(() => {
    controller.current?.abort(); setBusy(false); setResult(null); setError("");
    return () => controller.current?.abort();
  }, [address, settings.deliveryOrigin, settings.originConfirmed, draft.deliveryOrigin, draft.originConfirmed]);
  const check = async () => {
    if (busy || !originSaved || address.trim().length < 12) return;
    const request = new AbortController(); controller.current = request;
    setBusy(true); setError(""); setResult(null);
    try {
      const next = await checkDeliveryDistance(address.trim(), request.signal, settings.deliveryOrigin!);
      if (!request.signal.aborted) setResult(next);
    } catch (failure) {
      if (!request.signal.aborted) setError(failure instanceof Error ? failure.message : "The address service is unavailable. Please retry later.");
    } finally { if (!request.signal.aborted) setBusy(false); }
  };
  return <section className="border border-border bg-card p-ds-lg" aria-labelledby="delivery-test-title">
    <MapPin size={21} className="text-muted-foreground" aria-hidden="true" />
    <h3 id="delivery-test-title" className="type-label mt-ds-md">Check a delivery address</h3>
    <p className="type-caption mt-ds-sm text-muted-foreground">Test the same distance lookup used at checkout with your saved dispatch origin.</p>
    <div className="ds-field mt-ds-lg"><label htmlFor="delivery-test-address" className="ds-field-label">Destination street address</label><input id="delivery-test-address" value={address} maxLength={250} onChange={event => setAddress(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); void check(); } }} className="ds-input min-h-12 w-full" placeholder="Street, city, state and ZIP" autoComplete="off" aria-describedby="delivery-test-help" /></div>
    <p id="delivery-test-help" className="type-caption mt-ds-sm text-muted-foreground">{originSaved ? "The dispatch and destination addresses are sent to OpenStreetMap’s address service. This test does not reserve delivery." : "Save an owner-confirmed dispatch origin first."}</p>
    <button type="button" onClick={() => void check()} disabled={busy || !originSaved || address.trim().length < 12} className="ds-button ds-button-secondary mt-ds-lg min-h-12 w-full gap-ds-sm">{busy && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{busy ? "Checking address…" : "Check distance"}</span></button>
    {result && <div role="status" className="mt-ds-lg border border-border bg-accent p-ds-md"><p className="type-label">{`${result.miles.toFixed(1)} miles · ${result.miles <= 25 ? "Within 25-mile radius" : "Outside standard radius"}`}</p><p className="type-caption mt-ds-sm break-words text-muted-foreground">{result.label}</p><p className="type-caption mt-ds-sm text-muted-foreground">Straight-line estimate, not driving distance. Final service eligibility requires studio review.</p></div>}
    {error && <p role="alert" className="type-caption mt-ds-md text-destructive">{error}</p>}
  </section>;
}
