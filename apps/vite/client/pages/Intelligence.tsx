import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Download } from "lucide-react";
import { WorldModel } from "../components/intelligence/WorldModel";
import { AgentStudio } from "../components/intelligence/AgentStudio";
import { LearningLibrary } from "../components/intelligence/LearningLibrary";
import { BuildRoadmap } from "../components/intelligence/BuildRoadmap";
import { EvaluationBench } from "../components/intelligence/EvaluationBench";
import { SignalReview } from "../components/intelligence/SignalReview";
import { LocalAgentDesk } from "../components/intelligence/LocalAgentDesk";
import { JepaDiagnostics } from "../components/intelligence/JepaDiagnostics";
import { JepaReviewQueue } from "../components/intelligence/JepaReviewQueue";
import { downloadArtifact, intelligenceBlueprint, useLearningLibrary } from "../lib/gardenia-intelligence";
import { OperationsQueue } from "../components/dashboard/OperationsQueue";
import { ProductImport } from "../components/products/ProductImport";

type View = "operations" | "products" | "helpers" | "diagnostics" | "review" | "world" | "agent" | "learning" | "evaluate" | "roadmap" | "signals";
const advancedViews = ["helpers", "diagnostics", "world", "agent", "learning", "evaluate", "roadmap", "signals"];

export default function Intelligence() {
  const [params, setParams] = useSearchParams();
  const viewParam = params.get("view");
  const view: View = viewParam && (advancedViews.includes(viewParam) || viewParam === "review" || viewParam === "products") ? viewParam as View : "operations";
  const advanced = advancedViews.includes(view);
  const { records, error, add, remove } = useLearningLibrary();
  const content = useRef<HTMLDivElement>(null);
  const [importMessage, setImportMessage] = useState("");
  const switchView = (next: View) => {
    if (next === view) return;
    const proceed = () => {
      setParams(next === "operations" ? {} : { view: next }, { replace: true, preventScrollReset: true });
      requestAnimationFrame(() => content.current?.focus({ preventScroll: true }));
    };
    if (!window.dispatchEvent(new CustomEvent("gardenia:before-jepa-navigation", { cancelable: true, detail: { proceed } }))) return;
    proceed();
  };

  return <main id="owner-main" className="owner-page min-h-screen bg-background px-ds-md py-ds-xl text-foreground sm:px-ds-lg lg:p-ds-2xl">
    <div className="w-full min-w-0 space-y-ds-xl">
      <header className="owner-page-header flex flex-wrap items-center justify-between gap-ds-lg border-b border-border pb-ds-xl">
        <div className="min-w-0">
          <p className="type-caption text-muted-foreground">GARDENIA / JEPA</p>
          <h1 className="owner-page-title mt-ds-sm">JEPA Compass</h1>
          <p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Review rental imports, resolve missing details, and approve your next changes. Nothing reaches the catalog without your approval.</p>
        </div>
        <div className="flex flex-wrap gap-ds-sm"><Link to="/dashboard/products" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Rental catalog<ArrowUpRight size={16} aria-hidden="true" /></Link><Link to="/inspiration" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Open Inspiration<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      </header>

      <nav aria-label="JEPA workspace" className="flex flex-wrap items-center gap-ds-sm">
        <button type="button" onClick={() => switchView("operations")} aria-pressed={view === "operations"} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Overview</button>
        <button type="button" onClick={() => switchView("products")} aria-pressed={view === "products"} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Product imports</button>
        <button type="button" onClick={() => switchView("review")} aria-pressed={view === "review"} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Staff review</button>
        <button type="button" onClick={() => switchView("diagnostics")} aria-pressed={advanced} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Advanced tools</button>
      </nav>

      <div ref={content} tabIndex={-1} className="min-w-0 space-y-ds-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        {view === "operations" && <>
          <section aria-labelledby="compass-import-heading" className="flex flex-wrap items-center justify-between gap-ds-lg border border-border bg-secondary/40 p-ds-lg"><div><p className="type-caption text-muted-foreground">CATALOG REVIEW</p><h2 id="compass-import-heading" className="type-label mt-ds-sm text-xl">From source file to approved listings.</h2><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">One worklist for missing facts, category matches, exact-item photos and local listing readiness.</p></div><button type="button" onClick={() => switchView("products")} className="ds-button ds-button-primary gap-ds-sm">Review a product import<ArrowUpRight size={16} aria-hidden="true" /></button></section>
          <JepaDiagnostics showTechnicalDetails={false} />
          <details className="border border-border bg-card"><summary className="type-label min-h-12 cursor-pointer p-ds-lg">Operational suggestions & manual workflows</summary><div className="min-w-0 border-t border-border p-ds-md sm:p-ds-lg"><p className="type-body mb-ds-lg max-w-3xl text-muted-foreground">These dashboard checks use local rules, not the gallery JEPA model. Review a suggestion before making any changes.</p><OperationsQueue /></div></details>
        </>}

        {view === "review" && <section aria-label="Staff review queue"><JepaReviewQueue /></section>}

        {view === "products" && <section aria-label="Rental product import review" className="min-w-0 space-y-ds-lg">{importMessage && <p role="status" className="type-body border border-border bg-accent p-ds-lg">{importMessage}</p>}<ProductImport expanded onApplied={setImportMessage} /></section>}

        {advanced && <section aria-labelledby="jepa-tools-heading" className="min-w-0 space-y-ds-xl">
          <div className="flex flex-wrap items-end justify-between gap-ds-lg border-b border-border pb-ds-lg">
            <div className="ds-field w-full max-w-md"><label id="jepa-tools-heading" htmlFor="jepa-tool" className="ds-field-label">Advanced tools · optional</label><select id="jepa-tool" value={view} onChange={event => switchView(event.target.value as View)} className="ds-input min-h-12 w-full">
              <option value="diagnostics">Diagnostics & runtime checks</option>
              <option value="helpers">Local helpers</option>
              <option value="signals">Local feedback</option>
              <option value="evaluate">Safety checks</option>
              <option value="world">World model</option>
              <option value="agent">Scenario rehearsal</option>
              <option value="learning">Learning library</option>
              <option value="roadmap">Connection roadmap</option>
            </select></div>
            <button type="button" onClick={() => downloadArtifact("gardenia-intelligence-blueprint.json", JSON.stringify(intelligenceBlueprint, null, 2))} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={15} aria-hidden="true" />Export blueprint</button>
          </div>
          {view === "diagnostics" && <JepaDiagnostics />}
          {view === "helpers" && <LocalAgentDesk />}
          {view === "signals" && <SignalReview />}
          {view === "evaluate" && <EvaluationBench />}
          {view === "world" && <WorldModel onTry={() => switchView("agent")} onRoadmap={() => switchView("roadmap")} />}
          {view === "agent" && <AgentStudio onCapture={add} onLibrary={() => switchView("learning")} />}
          {view === "learning" && <>{error && <p role="alert" className="type-body border border-border bg-warning p-ds-md text-warning-foreground">{error}</p>}<LearningLibrary records={records} onRemove={remove} onTry={() => switchView("agent")} /></>}
          {view === "roadmap" && <BuildRoadmap />}
        </section>}
      </div>
      <p className="type-caption border-t border-border pt-ds-lg text-muted-foreground">JEPA prototype guidance · Browser-local, not a visual foundation model. This local workspace is not an authentication boundary; use non-sensitive scenarios only.</p>
    </div>
  </main>;
}
