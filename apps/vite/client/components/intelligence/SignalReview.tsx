import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Download, Network, Trash2 } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useRentals } from "../../lib/rental-store";
import { pagePlaybooks, pathwayFor } from "../../lib/compass-pathway";
import { usePathway } from "../compass/usePathway";

export function SignalReview() {
  const { guidanceSignals, recommendationPreferences, clearGuidanceSignals, guidanceNotice } = useGardeniaEdit();
  const { products } = useRentals();
  const { state } = usePathway();
  const [selectedPage, setSelectedPage] = useState("/");
  const [confirmClear, setConfirmClear] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [notice, setNotice] = useState("");
  const recipe = pagePlaybooks.find(item => item.page === selectedPage) || pagePlaybooks[0];
  const proposal = pathwayFor(selectedPage, state);
  const publicRoute = selectedPage.includes(":") ? selectedPage.split("/:")[0] : selectedPage;
  const exportSignals = () => {
    if (!reviewed || !guidanceSignals.length) return;
    const bundle = { schema: "gardenia-explicit-feedback-v1", exportedAt: new Date().toISOString(), engine: "local-deterministic-rules", modelTrained: false, scope: "This browser tab only; not production analytics or observed conversion", reviewStatus: "Unreviewed candidates. Verify rights, remove unsuitable records, and obtain any required consent before training.", preferences: recommendationPreferences, signals: guidanceSignals, omittedFields: ["names", "emails", "phone numbers", "event dates", "addresses", "private notes", "uploaded images", "browsing history", "payment records"] };
    const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gardenia-explicit-feedback-review.json"; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Review bundle downloaded. No training was started and no data was sent to a service.");
  };
  const positives = guidanceSignals.filter(item => item.action === "more-like-this").length;
  const negatives = guidanceSignals.filter(item => item.action === "not-for-me").length;
  return <div className="space-y-ds-xl">
    <section className="grid gap-ds-xl border border-border bg-background p-ds-lg lg:p-ds-xl xl:grid-cols-12" aria-labelledby="signal-review-title">
      <div className="xl:col-span-7"><span className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Network size={17} aria-hidden="true" />THE EXPLICIT LEARNING LOOP</span><h2 id="signal-review-title" className="type-body mt-ds-lg font-semibold">Better guidance starts with a real choice.</h2><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Inspect the feedback actually given in this browser tab. A category preference changes ranking; a rejection hides that product. No silent browsing signals, fabricated conversions, or model-training claims.</p><Link to="/" className="type-label mt-ds-lg inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Try Compass → Your pathway<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      <aside className="border-l border-border pl-ds-lg xl:col-span-5"><h3 className="type-label">A review queue—not a dataset yet.</h3><p className="type-body mt-ds-md text-muted-foreground">These are local, unverified preference signals, not satisfaction scores or outcomes. A JEPA world model still needs licensed state sequences, held-out evaluation, training infrastructure, and hosted inference.</p><p className="type-caption mt-ds-md text-muted-foreground">No cross-customer analytics or protected workspace is implied. Use non-sensitive test scenarios here.</p></aside>
    </section>
    <dl className="grid gap-ds-lg border-y border-border bg-background p-ds-lg sm:grid-cols-3 lg:p-ds-xl">
      <div><dt className="type-caption text-muted-foreground">Explicit category approvals</dt><dd className="type-body mt-ds-sm font-semibold">{positives}</dd></div>
      <div><dt className="type-caption text-muted-foreground">Explicit piece rejections</dt><dd className="type-body mt-ds-sm font-semibold">{negatives}</dd></div>
      <div><dt className="type-caption text-muted-foreground">Preference updates</dt><dd className="type-body mt-ds-sm font-semibold">{guidanceSignals.filter(item => item.action === "preferences-updated").length}</dd></div>
    </dl>
    <section className="border border-border bg-background" aria-labelledby="feedback-ledger-title">
      <div className="flex flex-wrap items-center justify-between gap-ds-lg border-b border-border p-ds-lg"><div><h2 id="feedback-ledger-title" className="type-body font-semibold">The feedback ledger</h2><p className="type-caption mt-ds-sm text-muted-foreground">Last 80 explicit actions in this tab. Page families only; no private event fields.</p></div><button type="button" disabled={!guidanceSignals.length} onClick={() => setConfirmClear(true)} className="ds-button ds-button-secondary min-h-12 gap-ds-sm disabled:opacity-50"><Trash2 size={16} aria-hidden="true" />Clear history</button></div>
      {guidanceSignals.length === 0 ? <p className="type-body p-ds-xl text-muted-foreground">No feedback has been given in this tab. On any public page, open Your pathway and apply preferences or respond to a suggested rental. Nothing is fabricated to fill this ledger.</p> : <div className="overflow-x-auto"><table className="w-full text-left"><caption className="sr-only">Explicit recommendation feedback, newest first</caption><thead className="border-b border-border bg-secondary/40"><tr><th scope="col" className="type-label whitespace-nowrap p-ds-lg">When</th><th scope="col" className="type-label p-ds-lg">Choice</th><th scope="col" className="type-label p-ds-lg">Public reference</th><th scope="col" className="type-label p-ds-lg">Page family</th></tr></thead><tbody className="divide-y divide-border">{[...guidanceSignals].reverse().map((item, index) => <tr key={item.id} className="guidance-signal-row"><td className="type-caption whitespace-nowrap p-ds-lg text-muted-foreground"><time dateTime={item.at}>{new Date(item.at).toLocaleString()}</time></td><td className="type-label p-ds-lg">{item.action === "more-like-this" ? "More of this category" : item.action === "not-for-me" ? "Hide this suggestion" : "Preferences updated"}</td><td className="type-caption p-ds-lg text-muted-foreground">{item.productId ? products.find(product => product.id === item.productId)?.name || item.productId : "Explicit settings only"}</td><td className="type-caption whitespace-nowrap p-ds-lg text-muted-foreground">{item.page}</td></tr>)}</tbody></table></div>}
      {confirmClear && <div className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-secondary/40 p-ds-lg"><p className="type-body text-muted-foreground">Clear this history? Preferences, notebook, and selected rentals will stay intact.</p><div className="flex gap-ds-sm"><button type="button" onClick={() => { clearGuidanceSignals(); setConfirmClear(false); setNotice(""); }} className="ds-button ds-button-primary min-h-12">Clear feedback history</button><button type="button" onClick={() => setConfirmClear(false)} className="ds-button ds-button-secondary min-h-12">Keep history</button></div></div>}
      <div className="grid items-center gap-ds-lg border-t border-border p-ds-lg lg:grid-cols-[1fr_auto]"><label className="flex min-h-11 items-start gap-ds-md"><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span className="type-body text-muted-foreground">I understand this export is for review, not automatic training; rights and consent still need verification.</span></label><button type="button" disabled={!reviewed || !guidanceSignals.length} onClick={exportSignals} className="ds-button ds-button-secondary min-h-12 gap-ds-sm disabled:opacity-50"><Download size={16} aria-hidden="true" />Export review bundle</button></div>
    </section>
    <section aria-labelledby="page-playbooks-title" className="grid gap-ds-xl xl:grid-cols-12">
      <div className="xl:col-span-4"><h2 id="page-playbooks-title" className="type-body font-semibold">Intelligence, page by page.</h2><p className="type-body mt-ds-md text-muted-foreground">Inspect the same route-aware decision function used in Compass, evaluated against this tab’s current plan. Missing dates and quote conflicts take priority over styling.</p><div className="ds-field mt-ds-lg"><label htmlFor="playbook-page" className="ds-field-label">Inspect a public page</label><select id="playbook-page" value={selectedPage} onChange={event => setSelectedPage(event.target.value)} className="ds-input min-h-12 w-full bg-background">{pagePlaybooks.map((item, index) => <option key={item.page} value={item.page}>{item.name}</option>)}</select></div><Link to={publicRoute} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Visit this experience<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      <div className="border border-border bg-background p-ds-lg lg:p-ds-xl xl:col-span-8" aria-live="polite"><span className="type-caption text-muted-foreground">{recipe.name.toUpperCase()}</span><h3 className="type-body mt-ds-md font-semibold">{proposal.title}</h3><p className="type-body mt-ds-md text-muted-foreground">{proposal.detail}</p><dl className="mt-ds-lg space-y-ds-lg"><div className="border-t border-border pt-ds-md"><dt className="type-label">Connection</dt><dd className="type-body mt-ds-sm text-muted-foreground">{recipe.connection}</dd></div><div className="border-t border-border pt-ds-md"><dt className="type-label">Why this action</dt><dd className="type-body mt-ds-sm text-muted-foreground">{proposal.reason}</dd></div><div className="border-t border-border pt-ds-md"><dt className="type-label">Human boundary</dt><dd className="type-body mt-ds-sm text-muted-foreground">{recipe.boundary}</dd></div></dl></div>
    </section>
    <p role="status" className="type-body text-muted-foreground">{notice || guidanceNotice}</p>
  </div>;
}
