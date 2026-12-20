import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CircleAlert, Cpu, Download, Play, ShieldCheck, Square } from "lucide-react";
import { useRentals } from "../../lib/rental-store";
import { useGallery } from "../../lib/gallery-store";
import { useOperations } from "../../lib/operations-context";
import { useLocalTask } from "../../lib/use-local-task";
import { auditLocalSources, type HelperId, type LocalAuditInput } from "../../lib/local-agent-audit";
import { downloadArtifact } from "../../lib/gardenia-intelligence";

const makeWorker = () => new Worker(new URL("../../lib/local-agent-audit.worker.ts", import.meta.url), { type: "module" });

export function LocalAgentDesk() {
  const rentals = useRentals();
  const gallery = useGallery();
  const ops = useOperations();
  const [tasks, setTasks] = useState<HelperId[]>(["catalog", "gallery", "contracts"]);
  const [filter, setFilter] = useState<"all" | HelperId>("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const metadata = useMemo(() => {
    const imageKeys = new Map<string, number>();
    return {
      products: rentals.products.filter(product => product.active).map(product => ({ id: product.id, name: product.name, category: product.category, description: product.description, dimensions: product.dimensions, price: product.price, stock: product.stock, hasImage: !!product.image.trim() })),
      categories: rentals.categories,
      albums: gallery.albums.filter(album => album.published).map(album => ({ id: album.id, title: album.title, description: album.description, coverId: album.coverId })),
      photos: gallery.entries.filter(photo => photo.published).map(photo => {
        if (!imageKeys.has(photo.image)) imageKeys.set(photo.image, imageKeys.size);
        return { id: photo.id, galleryId: photo.galleryId || "", title: photo.title, alt: photo.alt, note: photo.note, hasImage: !!photo.image.trim(), imageKey: imageKeys.get(photo.image)! };
      }),
    };
  }, [rentals.products, rentals.categories, gallery.albums, gallery.entries]);
  const input: LocalAuditInput = { ...metadata, tasks, services: ops.services };
  const revision = JSON.stringify(input);
  const job = useLocalTask(makeWorker, auditLocalSources, revision);
  const report = job.result?.value;
  const galleryBlocked = tasks.includes("gallery") && (gallery.loading || !!gallery.error);
  const toggle = (id: HelperId) => { setTasks(value => value.includes(id) ? value.filter(task => task !== id) : [...value, id]); setNotice(""); };
  const findings = report?.findings.filter(item => (filter === "all" || item.helper === filter) && `${item.title} ${item.notes.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase())) || [];
  const exportReport = () => {
    if (!job.result || job.stale || job.busy) return;
    downloadArtifact("gardenia-local-helper-audit.json", JSON.stringify({ ...report, executedAt: job.result.at, durationMs: job.result.duration, transport: job.result.transport, scope: "Selected public metadata and local contract fixtures only. No network probing, model training, or source edits." }, null, 2));
    setNotice("Local audit report downloaded. No customer records, image bytes, credentials, or endpoint URLs are included.");
  };

  return <div className="space-y-ds-xl">
    <section aria-labelledby="local-helper-title" className="border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-ds-lg border-b border-border p-ds-lg lg:p-ds-xl">
        <div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Cpu size={17} aria-hidden="true" />JEPA PROTOTYPE / LOCAL HELPERS</p><h2 id="local-helper-title" className="workspace-section-title mt-ds-md">Better sources. More useful guidance.</h2><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Run the groundwork in one bounded local job, inspect the evidence, then fix the source. These are deterministic helpers—not trained AI agents or an automatic training pipeline.</p></div>
        <span className="type-label inline-flex items-center gap-ds-sm border border-border bg-secondary px-ds-md py-ds-sm"><ShieldCheck size={16} aria-hidden="true" />Read-only · no paid calls</span>
      </header>
      <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <fieldset disabled={job.busy} className="min-w-0 p-ds-lg lg:p-ds-xl">
          <legend className="type-label float-left mb-ds-md w-full">1. Choose the groundwork</legend>
          <div className="clear-both divide-y divide-border border-y border-border">
            <label className="flex min-h-12 cursor-pointer items-start gap-ds-md py-ds-lg"><input type="checkbox" checked={tasks.includes("catalog")} onChange={() => toggle("catalog")} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span><span className="type-label block">Catalog grounding</span><span className="type-body mt-ds-xs block text-muted-foreground">Rates, owned quantities, dimensions, images and category links.</span></span><span className="type-caption ml-auto shrink-0 tabular-nums">{`${metadata.products.length} pieces`}</span></label>
            <label className="flex min-h-12 cursor-pointer items-start gap-ds-md py-ds-lg"><input type="checkbox" checked={tasks.includes("gallery")} onChange={() => toggle("gallery")} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span><span className="type-label block">Gallery & editorial readiness</span><span className="type-body mt-ds-xs block text-muted-foreground">Captions, alt text, published covers and repeated image references.</span></span><span className="type-caption ml-auto shrink-0 tabular-nums">{`${metadata.albums.length} albums`}</span></label>
            <label className="flex min-h-12 cursor-pointer items-start gap-ds-md py-ds-lg"><input type="checkbox" checked={tasks.includes("contracts")} onChange={() => toggle("contracts")} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span><span className="type-label block">Adapter & workflow safety</span><span className="type-body mt-ds-xs block text-muted-foreground">Request privacy, response validation and registered dependencies. No remote probes.</span></span></label>
          </div>
        </fieldset>
        <aside className="border-t border-border bg-secondary/50 p-ds-lg lg:border-l lg:border-t-0 lg:p-ds-xl" aria-labelledby="helper-review-title">
          <h3 id="helper-review-title" className="type-label">2. Review → repair → rerun</h3>
          <p className="type-body mt-ds-md text-muted-foreground">A catalog correction improves discovery and scenario grounding. Gallery metadata supports accessible pages and factual article drafts. Nothing is silently rewritten.</p>
          <div className="mt-ds-lg flex flex-wrap gap-ds-sm">{job.busy ? <button type="button" onClick={() => job.cancel()} className="ds-button ds-button-secondary gap-ds-sm"><Square size={15} aria-hidden="true" />Stop run</button> : <button type="button" onClick={() => { setNotice(""); job.run(input); }} disabled={!tasks.length || galleryBlocked || ops.accessBlocked} className="ds-button ds-button-primary gap-ds-sm"><Play size={15} aria-hidden="true" />{report || job.state === "failed" || job.state === "cancelled" ? "Run checks again" : "Run selected helpers"}</button>}<button type="button" disabled={!report || job.stale || job.busy} onClick={exportReport} className="ds-button ds-button-secondary gap-ds-sm"><Download size={15} aria-hidden="true" />Export report</button></div>
          <p className="type-caption mt-ds-md text-muted-foreground">One job at a time · 15-second worker limit · session-only results</p>
          <Link to="/dashboard/journal#editorial-assistants" className="type-label mt-ds-lg inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Prepare caption-led article drafts<ArrowUpRight size={15} aria-hidden="true" /></Link>
        </aside>
      </div>
      <div aria-live="polite" className="border-t border-border px-ds-lg py-ds-md"><p className="type-body text-muted-foreground">{job.busy ? "Checking the selected public metadata and local fixtures…" : notice || job.notice || (gallery.loading && tasks.includes("gallery") ? "Waiting for the gallery library to load." : "Ready when you are. No checks have run in this desk yet.")}</p></div>
      {job.error && <p role="alert" className="type-body border-t border-border p-ds-lg text-destructive">{job.error}</p>}
      {gallery.error && tasks.includes("gallery") && <p role="alert" className="type-body border-t border-border p-ds-lg text-destructive">{gallery.error}</p>}
    </section>
    {job.stale && <p role="status" className="type-body border border-border bg-warning p-ds-lg text-warning-foreground">Sources or task selection changed. This report is out of date; rerun before exporting or treating it as current.</p>}
    {report && <section aria-labelledby="helper-results-title" className="border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-ds-lg border-b border-border p-ds-lg"><div><h2 id="helper-results-title" className="workspace-section-title">Review the evidence.</h2><p className="type-caption mt-ds-sm text-muted-foreground">{`${new Date(job.result!.at).toLocaleString()} · ${job.result!.duration} ms · ${job.result!.transport === "worker" ? "background worker" : "browser fallback"}${job.stale ? " · OUT OF DATE" : ""}`}</p></div><p className="type-label tabular-nums">{`${report.findingCount} source records to review`}</p></header>
      <div className="flex flex-wrap gap-ds-md border-b border-border p-ds-lg"><div className="ds-field min-w-0 flex-1"><label htmlFor="helper-search" className="ds-field-label">Search findings</label><input id="helper-search" type="search" value={query} onChange={event => setQuery(event.target.value)} className="ds-input w-full" placeholder="Product, gallery, or missing detail" /></div><div className="ds-field"><label htmlFor="helper-filter" className="ds-field-label">Source</label><select id="helper-filter" value={filter} onChange={event => setFilter(event.target.value as typeof filter)} className="ds-input w-full"><option value="all">All source findings</option><option value="catalog">Catalog</option><option value="gallery">Gallery</option></select></div></div>
      {!findings.length && <p className="type-body p-ds-lg text-muted-foreground">{report.findingCount ? "No findings match this search and filter." : report.tasks.some(task => task !== "contracts") ? "No metadata gaps found in the selected sources. This does not verify photo rights, actual stock, or factual accuracy." : "Only adapter checks were selected. Inspect the fixtures and service boundaries below."}</p>}
      <ul className="divide-y divide-border">{findings.map((finding, index) => <li key={finding.id} data-source={finding.helper} className={`grid items-start gap-ds-lg p-ds-lg lg:grid-cols-[minmax(0,1fr)_auto] ${finding.className}`}><div><p className="type-caption text-muted-foreground">{finding.helper === "catalog" ? "CATALOG GROUNDING" : "GALLERY METADATA"}</p><h3 className="type-label mt-ds-sm">{finding.title}</h3><ul className="mt-ds-sm list-inside list-disc space-y-ds-xs">{finding.notes.map((note, noteIndex) => <li key={noteIndex} className="type-body text-muted-foreground">{note}</li>)}</ul></div><Link to={finding.to} className="ds-button ds-button-secondary gap-ds-sm">{finding.action}<ArrowUpRight size={15} aria-hidden="true" /></Link></li>)}</ul>
      {report.truncated && <p className="type-body border-t border-border p-ds-lg text-warning-foreground">Showing the first 500 affected source records. Resolve these and rerun to review the remaining records.</p>}
      {report.tests.length > 0 && <details open className="border-t border-border p-ds-lg"><summary className="type-label min-h-11 cursor-pointer">{`${report.tests.filter(test => test.passed).length} / ${report.tests.length} local contract checks passed`}</summary><p className="type-body my-ds-md text-muted-foreground">Synthetic fixtures exercise the actual adapter guards. They do not test remote uptime, CORS, model quality, or live service permissions.</p><ul className="grid gap-x-ds-xl lg:grid-cols-2">{report.tests.map((test, index) => <li key={test.id} className={`flex items-start gap-ds-sm border-t border-border py-ds-md ${test.className}`}>{test.passed ? <Check size={17} className="mt-ds-xs shrink-0 text-success-foreground" aria-hidden="true" /> : <CircleAlert size={17} className="mt-ds-xs shrink-0 text-destructive" aria-hidden="true" />}<span className="type-caption">{`${test.passed ? "Pass" : "Fail"} · ${test.label}`}</span></li>)}</ul></details>}
    </section>}
    <section aria-labelledby="helper-connections-title" className="border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-ds-md border-b border-border p-ds-lg"><div><h2 id="helper-connections-title" className="workspace-section-title">What is actually connected?</h2><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">Current configuration from the shared service registry. A missing integration is a setup dependency—not a successful connection or a tested endpoint.</p></div><Link to="/dashboard/connections#runtime-diagnostics" className="ds-button ds-button-secondary gap-ds-sm">Request diagnostics<ArrowUpRight size={15} aria-hidden="true" /></Link></header>
      <ul className="divide-y divide-border">{ops.services.filter(service => service.id === "model" || service.state === "required" || service.state === "error").map((service, index) => <li key={service.id} className={`grid items-start gap-ds-md p-ds-lg md:grid-cols-[minmax(0,1fr)_auto] ${service.className}`}><div><h3 className="type-label">{service.label}</h3><p className="type-caption mt-ds-xs text-muted-foreground">{`${service.detail} · ${service.transport}`}</p><p className="type-body mt-ds-sm text-muted-foreground">{service.boundary}</p></div><Link to={service.to} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review setup<ArrowUpRight size={15} aria-hidden="true" /></Link></li>)}</ul>
      <p className="type-body border-t border-border bg-secondary/50 p-ds-lg text-muted-foreground">These source-checking helpers use deterministic rules. Inspiration’s separate browser JEPA can train weights and run metadata inference locally; hosted JEPA and cross-device model sync remain not connected. Helper feedback and exports never trigger training or autonomous changes.</p>
      <Link to="/dashboard/connections#jepa-runtime-workflow" className="type-label mx-ds-lg my-ds-md inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Audit browser training & inference<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </section>
  </div>;
}
