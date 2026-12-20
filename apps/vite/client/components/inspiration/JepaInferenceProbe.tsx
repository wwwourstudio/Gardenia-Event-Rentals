import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { useGallery } from "../../lib/gallery-store";
import { useJournal } from "../../lib/journal-store";
import { metadataTokens } from "../../lib/browser-jepa-model";
import { inferJepaCheckpoint } from "../../lib/jepa-worker-client";

export function JepaInferenceProbe() {
  const instance = useId();
  const titleId = `${instance}-title`;
  const queryId = `${instance}-query`;
  const helpId = `${instance}-help`;
  const model = useBrowserJepa();
  const { entries } = useGallery();
  const { publicPosts } = useJournal();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ version: string; query: string; at: string; durationMs: number; scores: { id: string; score: number }[] } | null>(null);
  const request = useRef<AbortController | null>(null);
  const version = `${model.corpus.key}:${model.checkpoint?.trainedAt || ""}:${model.usable}`;
  const currentVersion = useRef(version); currentVersion.current = version;
  useEffect(() => {
    request.current?.abort(); request.current = null; setPending(false);
    return () => { request.current?.abort(); request.current = null; };
  }, [version]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (request.current || !model.checkpoint || !model.usable) return;
    setError("");
    if (!metadataTokens(query).length) { setError("Describe a style or setting using a few words, then try again."); return; }
    const controller = new AbortController(); request.current = controller;
    const sentVersion = version; const sentQuery = query.trim(); const started = performance.now();
    setPending(true);
    try {
      const scores = await inferJepaCheckpoint(model.checkpoint, sentQuery, model.corpus.documents.map(doc => ({ id: doc.id, text: doc.tokens.join(" ") })), controller.signal);
      if (controller.signal.aborted || currentVersion.current !== sentVersion) return;
      setResult({ version: sentVersion, query: sentQuery, at: new Date().toISOString(), durationMs: Math.round(performance.now() - started), scores: [...scores].sort((a, b) => b.score - a.score).slice(0, 5) });
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Inference failed. Your query is retained; try again.");
    } finally { if (request.current === controller) { request.current = null; setPending(false); } }
  };
  const shown = result?.version === version && result.query === query.trim() ? result : null;
  return <section aria-labelledby={titleId} aria-busy={pending} className="min-w-0 border border-border bg-card p-ds-lg">
    <h3 id={titleId} className="type-label">Try your trained weights</h3>
    <p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">Run a real inference pass in the browser worker against the sampled published descriptions. Scores are raw text-metadata cosine similarity, not confidence, image recognition, availability or a quote.</p>
    <form onSubmit={event => void submit(event)} className="mt-ds-lg grid items-end gap-ds-md lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="ds-field"><label htmlFor={queryId} className="ds-field-label">Describe your inspiration</label><input id={queryId} value={query} onChange={event => { request.current?.abort(); request.current = null; setPending(false); setQuery(event.target.value); setError(""); }} maxLength={1000} placeholder="For example: ivory flowers and candlelit tables" className="ds-input w-full" aria-describedby={helpId} aria-invalid={!!error} /></div>
      <button type="submit" disabled={pending || !model.usable || !query.trim()} className="ds-button ds-button-primary disabled:opacity-50">{pending ? "Running inference…" : "Run local inference"}</button>
    </form>
    <p id={helpId} className="type-caption mt-ds-sm text-muted-foreground">Inference never enables learned ordering or changes a preference. No network request is made.</p>
    {!model.usable && <p className="type-body mt-ds-md text-muted-foreground">Train and review a current, healthy checkpoint first. Resolve any gallery errors before trying inference.</p>}
    {error && <p role="alert" className="type-body mt-ds-md text-destructive">{error}</p>}
    {pending && <button type="button" onClick={() => { request.current?.abort(); request.current = null; setPending(false); }} className="ds-button ds-button-secondary mt-ds-md">Cancel inference</button>}
    {result && !shown && <p role="status" className="type-body mt-ds-md text-muted-foreground">The query, model or published descriptions changed. Run your query again for current results.</p>}
    {shown && <div className="mt-ds-lg border-t border-border pt-ds-lg"><p role="status" className="type-body">{`Inference completed in ${shown.durationMs} ms for “${shown.query}”.`}</p><ol className="mt-ds-md divide-y divide-border">{shown.scores.map((item, index) => {
      const story = item.id.startsWith("journal:") ? publicPosts.find(post => `journal:${post.id}` === item.id)?.published : undefined;
      const photo = story ? undefined : entries.find(entry => entry.id === item.id);
      const title = story?.title || photo?.title || "Published description";
      return <li key={item.id} data-inference-id={item.id} className="flex min-w-0 flex-wrap items-start justify-between gap-ds-md py-ds-md"><div className="min-w-0"><h4 className="type-label break-words">{story ? <Link to={`/journal/${story.slug}`} className="underline underline-offset-4">{title}</Link> : title}</h4><p className="type-caption mt-ds-xs text-muted-foreground">{`${story ? "Journal" : "Gallery"} · ${story?.category || photo?.category || "Public metadata"}`}</p></div><output className="type-body tabular-nums" aria-label={`Cosine similarity for ${title}`}>{item.score.toFixed(4)}</output></li>;
    })}</ol><p className="type-caption mt-ds-sm text-muted-foreground">Negative scores indicate opposing directions in this experimental embedding space. No relevance threshold or quality guarantee has been established.</p></div>}
    <Link to="/inspiration#atelier-model-review" className="type-label mt-ds-md inline-flex min-h-12 items-center underline underline-offset-4">Review checkpoint and ordering consent</Link>
  </section>;
}
