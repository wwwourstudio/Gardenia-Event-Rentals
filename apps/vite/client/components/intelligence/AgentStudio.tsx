import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Clipboard, FileText, FlaskConical, Info, Play, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { editMoods, moodForStyle, type EditMood } from "../../lib/gardenia-matching";
import { dateAfter, money, useRentals } from "../../lib/rental-store";
import { downloadArtifact, initialScene, makeLearningRecord, simulateScene, validSceneDate, type LearningRecord, type Scene, type Simulation, type StudioGoal } from "../../lib/gardenia-intelligence";

export function AgentStudio({ onCapture, onLibrary }: { onCapture: (record: LearningRecord) => boolean; onLibrary: () => void }) {
  const { products, available, eventPlan, eventDate, cart } = useRentals();
  const [scene, setScene] = useState<Scene>(initialScene);
  const [result, setResult] = useState<Simulation | null>(null);
  const [sourceVersion, setSourceVersion] = useState("");
  const [verdict, setVerdict] = useState<LearningRecord["verdict"] | "">("");
  const [rights, setRights] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  const [issue, setIssue] = useState("");
  const resultTitle = useRef<HTMLHeadingElement>(null);
  const active = products.filter(product => product.active);
  const source = JSON.stringify([dateAfter(0), active.map(product => [product.id, product.name, product.category, product.description, product.dimensions, product.price, product.priceRules, product.stock, available(product.id, scene.date)])]);
  const dirty = !!result && (JSON.stringify(scene) !== JSON.stringify(result.scene) || sourceVersion !== source);
  function update<K extends keyof Scene>(key: K, value: Scene[K]) { setScene(previous => ({ ...previous, [key]: value })); setIssue(""); setMessage(""); }
  const run = (event: FormEvent) => {
    event.preventDefault(); setIssue(""); setMessage("");
    if (scene.date && !validSceneDate(scene.date)) { setIssue("Choose a valid current or future date, or leave it blank to test the missing-date response."); return; }
    if (scene.guests && (!/^\d+$/.test(scene.guests) || Number(scene.guests) < 1 || Number(scene.guests) > 100000)) { setIssue("Use a whole guest count between 1 and 100,000, or leave it blank."); return; }
    if (scene.goal === "alternative" && !active.some(product => product.id === scene.selected)) { setIssue("Choose a published piece to compare alternatives in its category."); return; }
    setResult(simulateScene(scene, products, available)); setSourceVersion(source); setVerdict(""); setRights(false); setSaved(false);
    requestAnimationFrame(() => resultTitle.current?.focus({ preventScroll: true }));
  };
  const importBrief = () => {
    const setting = eventPlan.setting.toLowerCase();
    setScene({ mood: moodForStyle(eventPlan.style), setting: /mixed|both/.test(setting) || (setting.includes("indoor") && setting.includes("outdoor")) ? "Mixed" : /outdoor|open.air|garden/.test(setting) ? "Outdoor" : "Indoor", guests: /^\d+$/.test(eventPlan.guests) ? eventPlan.guests : "", date: validSceneDate(eventDate) ? eventDate : "", selected: cart.find(line => active.some(product => product.id === line.productId))?.productId || "", goal: "curate" });
    setMessage("Imported mood, setting, guest count, date, and the first selected piece only. No identity, address, or notes were copied.");
  };
  const capture = () => {
    if (!result || dirty || !verdict || !rights) return;
    if (onCapture(makeLearningRecord(result, verdict))) { setSaved(true); setMessage("Review saved to this browser’s learning library. No model was trained and nothing was sent to a client."); }
  };
  const copy = async () => {
    if (!result || dirty) return;
    try { await navigator.clipboard.writeText(result.draft); setMessage("Draft copied for manual review. Nothing was sent."); }
    catch { setMessage("Clipboard is unavailable. Use Download draft to save the text instead."); }
  };
  return <div className="space-y-ds-lg">
    <div className="flex items-start gap-ds-sm border border-border bg-secondary/50 p-ds-md"><Info size={18} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><p className="type-body text-muted-foreground">Local, rule-based rehearsal—not a live AI agent. Test directions and label the result without changing a customer’s quote.</p></div>
    <div className="grid items-start gap-ds-xl xl:grid-cols-[380px_minmax(0,1fr)] 2xl:grid-cols-[420px_minmax(0,1fr)]">
      <section className="border border-border bg-background p-ds-lg lg:p-ds-xl" aria-labelledby="scenario-title">
        <div className="flex items-center justify-between gap-ds-md"><h2 id="scenario-title" className="type-body font-semibold text-foreground">Compose a scenario</h2><FlaskConical size={20} strokeWidth={1.4} aria-hidden="true" className="text-muted-foreground" /></div>
        <button type="button" onClick={importBrief} className="type-label my-ds-md inline-flex min-h-11 items-center gap-ds-sm text-foreground underline underline-offset-4">Use the current quote’s brief<ArrowUpRight size={15} aria-hidden="true" /></button>
        <form onSubmit={run} className="space-y-ds-lg">
          <div className="ds-field"><label className="ds-field-label" htmlFor="agent-goal">Assistant’s task</label><select id="agent-goal" className="ds-input w-full" value={scene.goal} onChange={event => update("goal", event.target.value as StudioGoal)}><option value="curate">Curate a rental direction</option><option value="alternative">Find an alternative piece</option><option value="followup">Prepare a thoughtful follow-up</option></select></div>
          <div className="ds-field"><label className="ds-field-label" htmlFor="agent-mood">Design direction</label><select id="agent-mood" className="ds-input w-full" value={scene.mood} onChange={event => update("mood", event.target.value as EditMood)}><option value="romantic">Timeless romance</option><option value="garden">Garden poetry</option><option value="sculptural">Sculpted simplicity</option><option value="candlelit">After the last light</option></select></div>
          <div className="grid gap-ds-md sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <div className="ds-field"><label className="ds-field-label" htmlFor="agent-setting">Setting</label><select id="agent-setting" className="ds-input w-full" value={scene.setting} onChange={event => update("setting", event.target.value as Scene["setting"])}><option>Indoor</option><option>Outdoor</option><option>Mixed</option></select></div>
            <div className="ds-field"><label className="ds-field-label" htmlFor="agent-guests">Guests <span className="type-caption text-muted-foreground">(optional)</span></label><input id="agent-guests" className="ds-input w-full" inputMode="numeric" type="number" min="1" max="100000" step="1" value={scene.guests} onChange={event => update("guests", event.target.value)} placeholder="Not yet known" /></div>
          </div>
          <div className="ds-field"><label className="ds-field-label" htmlFor="agent-date">Event date <span className="type-caption text-muted-foreground">(optional)</span></label><input id="agent-date" type="date" min={dateAfter(0)} className="ds-input w-full" value={scene.date} onChange={event => update("date", event.target.value)} aria-describedby="agent-date-help" /><p id="agent-date-help" className="type-caption text-muted-foreground">Leave blank to test how the assistant handles uncertainty.</p></div>
          <div className="ds-field"><label className="ds-field-label" htmlFor="agent-selected">{scene.goal === "alternative" ? "Piece to replace" : "A starting piece (optional)"}</label><select id="agent-selected" className="ds-input w-full" value={scene.selected} onChange={event => update("selected", event.target.value)} required={scene.goal === "alternative"}><option value="">Choose from published inventory</option>{active.map((product, index) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></div>
          {issue && <p role="alert" className="type-body text-destructive">{issue}</p>}
          <button type="submit" className="ds-button ds-button-primary min-h-12 w-full gap-ds-sm"><Play size={16} aria-hidden="true" />Run local scenario</button>
          <p className="type-caption text-muted-foreground">No email, reservation, payment, or quote changes. Exact dates are omitted from learning exports.</p>
        </form>
      </section>
      <div className="min-w-0 space-y-ds-lg">
        {!result ? <section className="flex min-h-96 flex-col items-start justify-center border border-border bg-background p-ds-xl lg:p-ds-2xl"><span className="flex size-16 items-center justify-center border border-border bg-secondary text-muted-foreground"><FlaskConical size={28} strokeWidth={1} aria-hidden="true" /></span><h2 className="type-body mt-ds-xl font-semibold text-foreground">An occasion. A possibility. A considered next step.</h2><p className="type-body mt-ds-md max-w-xl text-muted-foreground">Start with a mood and a setting. See which catalog pieces surface, why they were chosen, and where the assistant should ask rather than assume.</p><ul className="mt-ds-xl space-y-ds-md"><li className="type-label flex items-center gap-ds-sm text-muted-foreground"><Check size={16} aria-hidden="true" />Real catalog references</li><li className="type-label flex items-center gap-ds-sm text-muted-foreground"><Check size={16} aria-hidden="true" />Visible reasoning and unknowns</li><li className="type-label flex items-center gap-ds-sm text-muted-foreground"><Check size={16} aria-hidden="true" />Human judgment at every step</li></ul></section> : <>
          <section className="border border-border bg-background" aria-labelledby="agent-result-title">
            <div className="flex flex-wrap items-start justify-between gap-ds-md border-b border-border p-ds-lg"><div><span className="type-caption text-muted-foreground">PROPOSAL ONLY / RULES V1</span><h2 id="agent-result-title" ref={resultTitle} tabIndex={-1} className="type-body mt-ds-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-ring">{editMoods[result.scene.mood].title}</h2></div><span className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs text-muted-foreground">Human review required</span></div>
            {dirty && <p role="status" className="type-body border-b border-border bg-warning p-ds-md text-warning-foreground">The brief or catalog changed. Run the scenario again before saving a review.</p>}
            <div className="p-ds-lg">
              <h3 className="type-label mb-ds-md text-foreground">A rental direction</h3>
              {result.directions.length ? <ol className="divide-y divide-border">{result.directions.map((direction, index) => <li key={direction.productId} className={`grid gap-ds-md py-ds-lg md:grid-cols-[minmax(0,1fr)_auto] ${direction.className}`}><div><span className="type-caption text-muted-foreground">{direction.category}</span><h4 className="type-label mt-ds-xs text-foreground"><Link to={`/rentals/${direction.productId}`} className="underline underline-offset-4">{direction.name}</Link></h4><p className="type-body mt-ds-sm text-muted-foreground">{direction.reasons.join(" ")}</p></div><div className="md:text-right"><p className="type-label text-foreground">{`${money(direction.rate)} / unit`}</p><p className="type-caption mt-ds-xs text-muted-foreground">{direction.remaining === null ? "Base rate · select dates" : `${direction.remaining} remaining · local calendar`}</p></div></li>)}</ol> : <div className="border border-border bg-secondary/50 p-ds-lg"><p className="type-body text-muted-foreground">{!active.length ? "No rental pieces are published in this browser. Add real inventory to test catalog recommendations." : "No suitable alternative is currently published or available in the local calendar. The assistant should ask the studio—not invent a substitute."}</p><Link to="/dashboard/products" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm text-foreground underline underline-offset-4">Manage the collection<ArrowRight size={15} aria-hidden="true" /></Link></div>}
              <div className="mt-ds-lg border-t border-border pt-ds-lg"><h3 className="type-label text-foreground">Questions before a commitment</h3><ul className="mt-ds-md list-disc space-y-ds-sm pl-ds-lg">{result.questions.map((question, index) => <li key={question} className="type-body text-muted-foreground">{question}</li>)}</ul></div>
            </div>
          </section>
          <section className="border border-border bg-background p-ds-lg" aria-labelledby="reply-title"><div className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-sm"><h3 id="reply-title" className="type-label flex items-center gap-ds-sm text-foreground"><FileText size={17} aria-hidden="true" />Suggested reply · not sent</h3><div className="flex flex-wrap gap-ds-md"><button onClick={copy} type="button" disabled={dirty} className="type-label inline-flex min-h-11 items-center gap-ds-sm text-foreground underline underline-offset-4 disabled:opacity-50"><Clipboard size={15} aria-hidden="true" />Copy</button><button type="button" disabled={dirty} onClick={() => { if (!dirty) downloadArtifact("gardenia-draft.txt", result.draft, "text/plain"); }} className="type-label min-h-11 text-foreground underline underline-offset-4 disabled:opacity-50">Download draft</button></div></div><p className="type-body whitespace-pre-line border-l border-border pl-ds-lg text-muted-foreground">{result.draft}</p></section>
          <section className="border border-border bg-secondary/40 p-ds-lg" aria-labelledby="review-title"><h3 id="review-title" className="type-label text-foreground">Teach the direction—not the customer’s identity.</h3><p className="type-body mt-ds-sm text-muted-foreground">Review this hypothetical proposal. Approval adds a training candidate; it is not a sale or a model update.</p><div className="my-ds-lg flex flex-wrap gap-ds-sm"><button type="button" aria-pressed={verdict === "approved"} onClick={() => setVerdict("approved")} disabled={saved || dirty} className="type-label inline-flex min-h-11 items-center gap-ds-sm border border-border bg-background px-ds-md text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50"><ThumbsUp size={16} aria-hidden="true" />Keep this direction</button><button type="button" aria-pressed={verdict === "revise"} onClick={() => setVerdict("revise")} disabled={saved || dirty} className="type-label inline-flex min-h-11 items-center gap-ds-sm border border-border bg-background px-ds-md text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50"><ThumbsDown size={16} aria-hidden="true" />Needs refinement</button></div><label className="type-label flex min-h-11 cursor-pointer items-start gap-ds-md text-muted-foreground"><input type="checkbox" checked={rights} disabled={saved || dirty} onChange={event => setRights(event.target.checked)} className="mt-ds-xs size-4 shrink-0 accent-primary" /><span>I have rights to use this catalog text for training, and this scenario contains no client or confidential information.</span></label><div className="mt-ds-lg flex flex-wrap items-center gap-ds-lg"><button type="button" onClick={capture} disabled={!rights || !verdict || saved || dirty} className="ds-button ds-button-primary min-h-11 gap-ds-sm"><ShieldCheck size={16} aria-hidden="true" />{saved ? "Review saved" : "Save reviewed example"}</button><button type="button" onClick={onLibrary} className="type-label inline-flex min-h-11 items-center gap-ds-sm text-foreground underline underline-offset-4">Learning library<ArrowRight size={15} aria-hidden="true" /></button></div></section>
        </>}
      </div>
    </div>
    {message && <p role="status" className="type-body border border-border bg-accent p-ds-lg text-accent-foreground">{message}</p>}
  </div>;
}
