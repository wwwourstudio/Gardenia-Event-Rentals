import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CircleAlert, Download, FlaskConical, Play } from "lucide-react";
import { evaluateCompass, type EvaluationRun } from "../../lib/compass-evaluation";
import { useRentals } from "../../lib/rental-store";

export function EvaluationBench() {
  const { products } = useRentals();
  const [run, setRun] = useState<EvaluationRun | null>(null);
  const [failedOnly, setFailedOnly] = useState(false);
  const [message, setMessage] = useState("");
  const gaps = products.filter(product => product.active && (!product.description.trim() || !product.dimensions.trim() || !Number.isFinite(product.price) || product.price < 0 || !Number.isSafeInteger(product.stock) || product.stock < 0));
  const exportRun = () => {
    if (!run) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(run, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gardenia-recommendation-evaluation.json"; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage("Synthetic test report downloaded. It contains no customer or notebook data.");
  };
  return <div className="space-y-ds-xl">
    <section className="grid gap-ds-xl border border-border bg-background p-ds-lg lg:p-ds-xl xl:grid-cols-12" aria-labelledby="evaluation-title">
      <div className="xl:col-span-8"><span className="type-caption flex items-center gap-ds-sm text-muted-foreground"><FlaskConical size={16} aria-hidden="true" />TRUST BEFORE INTELLIGENCE</span><h2 id="evaluation-title" className="type-body mt-ds-lg font-semibold">Make the rules prove themselves.</h2><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Run repeatable checks against public ranking, venue review, pathways, scenario fallbacks and editorial preparation—including stock guards, effective rates, taste feedback and date uncertainty. Synthetic records never enter your catalog, gallery or quote.</p><div className="mt-ds-xl flex flex-wrap gap-ds-sm"><button type="button" onClick={() => { setRun(evaluateCompass()); setMessage("Checks completed locally. Inspect each result below."); }} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Play size={16} aria-hidden="true" />{run ? "Run checks again" : "Run safety checks"}</button><button type="button" disabled={!run} onClick={exportRun} className="ds-button ds-button-secondary min-h-12 gap-ds-sm disabled:opacity-50"><Download size={16} aria-hidden="true" />Export results</button></div></div>
      <aside className="border-l border-border pl-ds-lg xl:col-span-4"><h3 className="type-label">What this does not prove</h3><p className="type-body mt-ds-md text-muted-foreground">These are functional guardrail checks, not a trained-model benchmark. They do not measure taste, conversion, factual inventory accuracy, or end-to-end payment safety.</p><p className="type-body mt-ds-md text-muted-foreground">Real JEPA evaluation still needs licensed scenes, held-out data, human judgments, and hosted inference.</p></aside>
    </section>
    <section aria-labelledby="evaluation-results-title" className="border border-border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border p-ds-lg"><div><h2 id="evaluation-results-title" className="type-body font-semibold">{run ? `${run.rows.filter(row => row.passed).length} of ${run.rows.length} checks passed` : "Results await a run"}</h2><p className="type-caption mt-ds-xs text-muted-foreground">{run ? `Executed ${new Date(run.createdAt).toLocaleString()} · synthetic fixtures only` : "No result is claimed until the checks execute in your browser."}</p></div><div className="flex gap-ds-sm" aria-label="Result filters"><button type="button" aria-pressed={!failedOnly} onClick={() => setFailedOnly(false)} className="type-label min-h-11 border border-border bg-background px-ds-md text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground">All checks</button><button type="button" aria-pressed={failedOnly} onClick={() => setFailedOnly(true)} className="type-label min-h-11 border border-border bg-background px-ds-md text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground">Needs review</button></div></div>
      {!run && <p className="type-body p-ds-xl text-muted-foreground">The checks cover unpublished inventory, prices, quantities, exclusions, date uncertainty, explanations, saved references, venue restrictions, and read-only behavior.</p>}
      {run && <ul className="divide-y divide-border">{run.rows.filter(row => !failedOnly || !row.passed).map((row, index) => <li key={row.id} className={`grid items-start gap-ds-lg p-ds-lg lg:grid-cols-12 ${row.className}`}><span data-passed={row.passed} className="type-label inline-flex items-center gap-ds-sm text-destructive data-[passed=true]:text-success-foreground lg:col-span-2">{row.passed ? <Check size={17} aria-hidden="true" /> : <CircleAlert size={17} aria-hidden="true" />}{row.passed ? "Passed" : "Needs review"}</span><div className="lg:col-span-5"><h3 className="type-label">{row.title}</h3><p className="type-body mt-ds-sm text-muted-foreground">{row.expected}</p></div><p className="type-body break-words text-muted-foreground lg:col-span-5">{row.actual}</p></li>)}</ul>}
      {run && failedOnly && run.rows.every(row => row.passed) && <p className="type-body p-ds-xl text-muted-foreground">No failed checks in this run. This does not verify real-world inventory or venue suitability.</p>}
    </section>
    <section className="flex flex-wrap items-center justify-between gap-ds-lg border border-border bg-secondary/50 p-ds-lg" aria-label="Current catalog quality"><div><h2 className="type-label">{`${gaps.length} published catalog records need attention`}</h2><p className="type-body mt-ds-sm text-muted-foreground">Live local audit: descriptions, dimensions, valid base prices, and whole-number stock.</p></div><Link to="/dashboard/products" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Review source records<ArrowUpRight size={16} aria-hidden="true" /></Link></section>
    <p role="status" className="type-body text-muted-foreground">{message}</p>
  </div>;
}
