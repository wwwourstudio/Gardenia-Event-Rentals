import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine, ArrowRight, Check, ChevronDown, CircleAlert, FileSpreadsheet, LoaderCircle, RefreshCw, ShieldCheck, Sparkles, Upload, X } from "lucide-react";
import { dateAfter, useRentals, type Product } from "../../lib/rental-store";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { downloadCsv } from "../../lib/download";
import { useSharedBrowserState } from "../../lib/use-shared-browser-state";
import { useUnsavedWork } from "../../lib/use-unsaved-work";
import { useWebsitePhotography } from "../../lib/website-photography";
import { fetchSheetCsv, googleSheetCsvUrl, IMPORT_LIMIT, importFields, matchColumns, parseProductCsv, reviewProductImport, type ColumnMapping, type CsvDocument, type ImportField } from "../../lib/rental-import";
import { ProductImportReview } from "./ProductImportReview";
import { ProductImportCompletion } from "./ProductImportCompletion";
import { completeProductDocument, preparedHeaders, productCsvCells, type CompletionSummary } from "../../lib/product-completion";
import { inventorySheet, inventorySourceName } from "../../data/inventory-sheet";
import { needsRentalInquiry } from "../../lib/rental-pricing";
import { importReadiness, type ImportReviewFilter } from "../../lib/product-import-review";
import { confirmAction } from "../ConfirmDialog";
import "./product-import-review.css";

type SheetSource = { url: string; checkedAt: string; appliedAt?: string };
type Session = { document: CsvDocument; name: string; sourceUrl?: string; baseline: Product[] };
const template = () => downloadCsv("gardenia-products-template.csv", [["sku", "name", "category", "price", "stock", "description", "dimensions", "image_url", "active", "featured"]]);
const sourceTime = (value?: string) => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "Never";

export function ProductImport({ onApplied, expanded = false }: { onApplied: (message: string) => void; expanded?: boolean }) {
  const { products, setProducts, categories, orders, blocks } = useRentals();
  const jepa = useBrowserJepa();
  const { locationFor } = useWebsitePhotography();
  const [source, setSource] = useSharedBrowserState<SheetSource | null>("gardenia-product-sheet-v1", null);
  const [open, setOpen] = useState(products.length === 0);
  useEffect(() => { if (expanded) setOpen(true); }, [expanded]);
  const [sheetUrl, setSheetUrl] = useState(source?.url ?? "");
  const [session, setSession] = useState<Session | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [reviewFilter, setReviewFilter] = useState<ImportReviewFilter>("all");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [completion, setCompletion] = useState<CompletionSummary | null>(null);
  const [photoBusyRows, setPhotoBusyRows] = useState<Set<number>>(new Set());
  const photoBusyRef = useRef(new Set<number>());
  const input = useRef<HTMLInputElement>(null);
  const sheetField = useRef<HTMLInputElement>(null);
  const section = useRef<HTMLElement>(null);
  const request = useRef<AbortController | null>(null);
  const applyingRef = useRef(false);
  const initializeSelection = useRef(true);
  const productsRef = useRef(products);
  productsRef.current = products;
  const pending = !!session && !result;
  const preparingPhotos = photoBusyRows.size > 0;
  const today = dateAfter(0);
  const rows = useMemo(() => session && mapping ? reviewProductImport(session.document, mapping, session.baseline, overrides, locationFor, { orders, blocks, today }) : [], [session, mapping, overrides, locationFor, orders, blocks, today]);
  const ready = rows.filter(row => !row.errors.length && row.action !== "Unchanged");
  const invalid = rows.filter(row => row.errors.length).length;
  const createCount = rows.filter((row, index) => selected.has(index) && row.action === "Create").length;
  const updateCount = rows.filter((row, index) => selected.has(index) && row.action === "Update").length;
  const selectedActive = rows.filter((row, index) => selected.has(index) && row.product?.active).length;
  const selectedInquiry = rows.filter((row, index) => selected.has(index) && row.product && needsRentalInquiry(row.product)).length;
  const selectedMissingPhotos = rows.filter((row, index) => selected.has(index) && !row.product?.image).length;
  const selectedCategoryReview = rows.filter((row, index) => selected.has(index) && importReadiness(row, categories).categoryReview).length;
  const stale = !!session && JSON.stringify(products) !== JSON.stringify(session.baseline);
  const requiredSku = !!mapping && mapping.id >= 0;
  const mappedCount = mapping ? Object.values(mapping).filter(value => value >= 0).length : 0;
  const selectionHasErrors = rows.some((row, index) => selected.has(index) && (row.errors.length > 0 || row.action === "Unchanged"));
  const stockRisk = rows.some((row, index) => selected.has(index) && row.previous && row.product && row.product.stock < row.previous.stock && (orders.some(order => order.status !== "Cancelled" && order.status !== "Completed" && order.lines.some(line => line.productId === row.previous!.id)) || blocks.some(block => block.productId === row.previous!.id)));
  const suggestions = useMemo(() => {
    const found: Record<number, string> = {};
    if (!session || !mapping) return found;
    const metadataByCategory = categories.map(category => ({ category, metadata: `${category} ${products.filter(product => product.category === category).slice(0, 8).map(product => `${product.name} ${product.description}`).join(" ")}` }));
    rows.forEach((row, index) => {
      if (!row.product?.name || !importReadiness(row, categories).categoryReview || Object.prototype.hasOwnProperty.call(overrides, index)) return;
      const query = `${row.product.name} ${row.product.description} ${row.product.dimensions}`;
      const words = new Set(query.toLowerCase().match(/[a-z]{3,}/g) ?? []);
      const scored = metadataByCategory.map(({ category, metadata }) => {
        const learned = jepa.active ? jepa.scoreMetadata(query, metadata) : null;
        const overlap = (category.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(word => words.has(word)).length;
        return { category, score: learned ?? overlap, learned: learned !== null };
      }).sort((a, b) => b.score - a.score);
      if (scored[0] && scored[0].category !== row.product.category && scored[0].score > (scored[0].learned ? 0.2 : 0) && scored[0].score - (scored[1]?.score ?? 0) > (scored[0].learned ? 0.04 : 0)) found[index] = scored[0].category;
    });
    return found;
  }, [rows, categories.join("|"), products, session, mapping, overrides, jepa.active, jepa.scoreMetadata]);

  useEffect(() => {
    const eligible = new Set(rows.flatMap((row, index) => !row.errors.length && row.action !== "Unchanged" ? [index] : []));
    const initialize = initializeSelection.current;
    initializeSelection.current = false;
    setSelected(previous => initialize ? eligible : new Set([...previous].filter(index => eligible.has(index))));
    setConfirmed(false);
  }, [rows]);
  useEffect(() => () => request.current?.abort(), []);
  useUnsavedWork(pending, "Leave this product import? Your review has not been applied. Stay here to finish or download your issues first.");
  useEffect(() => {
    if (!pending) return;
    const protectWorkspace = (event: Event) => {
      if (event.defaultPrevented) return;
      if (photoBusyRef.current.size || applyingRef.current) { event.preventDefault(); return; }
      event.preventDefault();
      const proceed = (event as CustomEvent<{ proceed?: () => void }>).detail?.proceed;
      void confirmAction({ title: "Leave import review?", message: "Leave this import review? Unsaved selections and edits will be discarded. Cancel to keep reviewing or export your prepared CSV first.", confirmLabel: "Leave review", cancelLabel: "Keep reviewing", destructive: true }).then((ok) => {
        if (ok) proceed?.();
      });
    };
    window.addEventListener("gardenia:before-jepa-navigation", protectWorkspace);
    return () => window.removeEventListener("gardenia:before-jepa-navigation", protectWorkspace);
  }, [pending]);

  const focusReview = (filter: ImportReviewFilter) => {
    setReviewFilter(filter);
    requestAnimationFrame(() => {
      const review = section.current?.querySelector<HTMLElement>("#import-row-review");
      review?.scrollIntoView({ block: "start", behavior: "auto" });
      review?.querySelector<HTMLElement>("#import-review-title")?.focus({ preventScroll: true });
    });
  };
  const selectRows = (indices: number[], select: boolean, replace = false) => {
    if (preparingPhotos || applying || stale) return;
    setSelected(previous => {
      const next = replace ? new Set<number>() : new Set(previous);
      indices.forEach(index => { if (!select) next.delete(index); else if (rows[index] && importReadiness(rows[index], categories).eligible) next.add(index); });
      return next;
    });
    setConfirmed(false);
  };
  const matchCategories = (matches: Record<number, string>) => {
    if (preparingPhotos || applying || stale) return;
    const accepted = Object.fromEntries(Object.entries(matches).filter(([index, value]) => rows[Number(index)] && categories.includes(value)));
    setOverrides(previous => ({ ...previous, ...accepted }));
    setConfirmed(false);
  };

  const load = (text: string, name: string, sourceUrl?: string) => {
    loadDocument(parseProductCsv(text), name, sourceUrl);
  };
  const loadDocument = (original: CsvDocument, name: string, sourceUrl?: string) => {
    let document = original;
    let summary: CompletionSummary | null = null;
    let preparationNotice = "";
    const matched = matchColumns(original.headers);
    if (matched.name >= 0) {
      try {
        const prepared = completeProductDocument(original, matched, productsRef.current, categories, name, jepa.active ? jepa.scoreMetadata : undefined);
        document = prepared.document; summary = prepared.summary;
      } catch (failure) { preparationNotice = failure instanceof Error ? failure.message : "Match your columns and retry completion. Your source is kept."; }
    }
    initializeSelection.current = true;
    setMapping(matchColumns(document.headers)); setOverrides({}); setSelected(new Set());
    setSession({ document, name, sourceUrl, baseline: productsRef.current });
    setCompletion(summary); setReviewFilter("all"); setError(""); setResult(""); setNotice(preparationNotice); setConfirmed(false); setOpen(true);
  };
  const upload = async (file?: File) => {
    if (!file || busy || pending) return;
    setError(""); setResult(""); setBusy(true);
    try {
      if (!/\.csv$/i.test(file.name)) throw new Error("Choose a .csv file. In Excel or Google Sheets, export the product worksheet as CSV first.");
      if (file.size > IMPORT_LIMIT) throw new Error("Choose a CSV smaller than 5 MB, with up to 2,000 product rows.");
      load(await file.text(), file.name);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The CSV could not be read. Your catalog is unchanged."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  const sync = async (url: string) => {
    if (busy || pending || applyingRef.current) return;
    setOpen(true); setError(""); setNotice(""); setResult("");
    let resolved: string;
    try { resolved = googleSheetCsvUrl(url); } catch (failure) { setError((failure as Error).message); sheetField.current?.focus(); return; }
    const controller = new AbortController(); request.current = controller; setBusy(true);
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      const text = await fetchSheetCsv(resolved, controller.signal);
      if (controller.signal.aborted) return;
      load(text, "Google Sheets · product worksheet", resolved);
      try { setSource({ url: resolved, checkedAt: new Date().toISOString(), appliedAt: source?.url === resolved ? source.appliedAt : undefined }); setSheetUrl(resolved); }
      catch { setNotice("The sheet was read, but its connection could not be remembered. Review is available; paste the link again for your next sync."); }
    } catch (failure) {
      setError(controller.signal.aborted ? "Sheet read cancelled or timed out. No products were changed; retry or upload a CSV." : failure instanceof Error && !failure.message.includes("Failed to fetch") ? failure.message : "Google Sheets could not be reached. Check that only your product worksheet is published as CSV, or download and upload it instead. No products were changed.");
    } finally { window.clearTimeout(timeout); request.current = null; setBusy(false); }
  };
  const discard = () => { if (photoBusyRef.current.size) return; setSession(null); setMapping(null); setOverrides({}); setSelected(new Set()); setConfirmed(false); setConfirmDiscard(false); setCompletion(null); setError(""); setNotice(""); };
  const apply = () => {
    if (!session || !mapping || !requiredSku || !confirmed || stale || selectionHasErrors || !selected.size || applyingRef.current || photoBusyRef.current.size) return;
    applyingRef.current = true; setApplying(true); setError("");
    try {
      const reviewed = reviewProductImport(session.document, mapping, session.baseline, overrides, locationFor, { orders, blocks, today });
      const changes = reviewed.filter((row, index) => selected.has(index));
      if (changes.some(row => row.errors.length || !row.product)) throw new Error("Some selected rows need correction. Review the file before applying.");
      setProducts(latest => {
        if (JSON.stringify(latest) !== JSON.stringify(session.baseline)) throw new Error("The catalog changed in another window. Refresh the comparison below; no import was applied.");
        const updates = new Map(changes.map(row => [row.product!.id, row.product!]));
        const existing = new Set(latest.map(product => product.id));
        return [...latest.map(product => updates.get(product.id) ?? product), ...changes.filter(row => !existing.has(row.product!.id)).map(row => row.product!)];
      });
      const listed = changes.filter(row => row.product?.active).length;
      const message = `${createCount} created · ${updateCount} updated · ${listed} selected listings saved to this browser's Rentals preview. Existing bookings, date blocks and pricing rules were kept. A deployed website release is needed to update other visitors.`;
      setResult(message); setConfirmed(false); onApplied(message);
      if (session.sourceUrl) {
        try { setSource({ url: session.sourceUrl, checkedAt: source?.checkedAt ?? new Date().toISOString(), appliedAt: new Date().toISOString() }); }
        catch { setNotice("Products were saved, but the last-sync timestamp could not be saved. Do not apply this import again."); }
      }
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Products could not be saved. Keep this review open and retry."); }
    finally { applyingRef.current = false; setApplying(false); }
  };
  const changeMapping = (key: ImportField, column: number) => { initializeSelection.current = true; setMapping(previous => previous ? { ...previous, [key]: column } : previous); setOverrides({}); setConfirmed(false); };
  const complete = () => {
    if (!session || !mapping || photoBusyRef.current.size || applyingRef.current) return;
    try {
      // Preserve explicit category decisions when preparing again.
      const document = { ...session.document, rows: session.document.rows.map((row, index) => { const next = [...row]; if (mapping.category >= 0 && Object.prototype.hasOwnProperty.call(overrides, index)) next[mapping.category] = overrides[index]; return next; }) };
      const prepared = completeProductDocument(document, mapping, session.baseline, categories, session.name, jepa.active ? jepa.scoreMetadata : undefined);
      setSession(previous => previous ? { ...previous, document: prepared.document } : previous);
      setMapping(matchColumns(prepared.document.headers)); setOverrides({}); setCompletion(prepared.summary); setConfirmed(false); setError("");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Completion could not finish. Your source and catalog are unchanged."); }
  };
  const editField = (index: number, field: ImportField, value: string) => {
    if (!session || !mapping || photoBusyRef.current.size || applyingRef.current) return;
    const headers = [...session.document.headers];
    const nextMapping = { ...mapping };
    const row = [...session.document.rows[index]];
    const put = (key: ImportField, text: string) => { if (nextMapping[key] < 0) { nextMapping[key] = headers.length; headers.push(key); } row[nextMapping[key]] = text; };
    put(field, value);
    if (!rows[index]?.previous && field === "price") put("priceOnRequest", Number(value) > 0 ? "false" : "true");
    if (!rows[index]?.previous && field === "stock") put("stockUnconfirmed", value.trim() ? "false" : "true");
    const photoIndex = (["image", "imageLeft", "imageRight", "imageBack"] as string[]).indexOf(field);
    const photos = [...new Set([rows[index]?.product?.image, ...(rows[index]?.product?.images ?? [])].filter((image): image is string => !!image))];
    if (photoIndex >= 0) photos[photoIndex] = value;
    setSession(previous => previous ? { ...previous, document: { ...previous.document, headers, rows: previous.document.rows.map((cells, rowIndex) => rowIndex === index ? row : cells), photoEdits: photoIndex >= 0 ? { ...previous.document.photoEdits, [index]: photos.filter(Boolean) } : previous.document.photoEdits } } : previous);
    setMapping(nextMapping); setConfirmed(false); setError("");
    setSelected(previous => new Set(previous).add(index));
  };
  const editPhotos = (index: number, images: string[]) => {
    setSession(previous => previous ? { ...previous, document: { ...previous.document, photoEdits: { ...previous.document.photoEdits, [index]: images } } } : previous);
    setConfirmed(false); setSelected(previous => new Set(previous).add(index));
  };
  const photoBusy = (index: number, value: boolean) => {
    if (value) photoBusyRef.current.add(index); else photoBusyRef.current.delete(index);
    setPhotoBusyRows(new Set(photoBusyRef.current)); setConfirmed(false);
  };
  const fieldValue = (index: number, field: ImportField) => {
    const photoIndex = (["image", "imageLeft", "imageRight", "imageBack"] as string[]).indexOf(field);
    const edited = session?.document.photoEdits?.[index];
    if (edited && photoIndex >= 0) return edited[photoIndex] ?? "";
    return session && mapping ? session.document.rows[index]?.[mapping[field]] ?? "" : "";
  };
  const downloadCompleted = () => {
    if (!session || photoBusyRef.current.size) return;
    try { downloadCsv("gardenia-completed-products.csv", [[...preparedHeaders], ...rows.filter(row => row.product).map(row => productCsvCells(row.product!))]); setError(""); }
    catch { setError("The completed CSV could not be downloaded. Your review is kept; retry before leaving."); }
  };
  const exportIssues = () => {
    if (!session) return;
    try { downloadCsv("gardenia-product-import-issues.csv", [[...session.document.headers, "Import errors", "Import notes"], ...rows.flatMap((row, index) => row.errors.length || row.warnings.length ? [[...session.document.rows[index], row.errors.join("; "), row.warnings.join("; ")]] : [])]); }
    catch { setError("The issue report could not be downloaded. Your source and review are unchanged."); }
  };

  return <section ref={section} id="product-import" aria-labelledby="product-import-title" className="min-w-0 scroll-mt-ds-xl border border-border bg-card">
    <header className="flex flex-wrap items-center justify-between gap-ds-lg border-b border-border p-ds-lg lg:p-ds-xl">
      <div className="flex min-w-0 items-start gap-ds-md"><span className="flex size-12 shrink-0 items-center justify-center bg-primary text-primary-foreground"><FileSpreadsheet size={22} strokeWidth={1.4} aria-hidden="true" /></span><div><p className="type-caption text-muted-foreground">CATALOG TOOLS / JEPA PROTOTYPE</p><h2 id="product-import-title" className="type-label mt-ds-xs text-xl">Import & review</h2><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">One source. Clear changes. Nothing saved without approval.</p></div></div>
      <div className="flex flex-wrap gap-ds-sm"><button type="button" disabled={busy || pending} onClick={() => loadDocument(inventorySheet, inventorySourceName)} className="ds-button ds-button-secondary gap-ds-sm"><Sparkles size={16} aria-hidden="true" />Use attached inventory</button><button type="button" disabled={busy || pending} onClick={() => { if (source?.url) void sync(source.url); else { setOpen(true); requestAnimationFrame(() => sheetField.current?.focus()); } }} className="ds-button ds-button-secondary gap-ds-sm"><RefreshCw size={16} aria-hidden="true" />Read Google Sheet</button><button type="button" disabled={preparingPhotos || applying} aria-expanded={open} aria-controls="product-import-content" onClick={() => setOpen(previous => !previous)} className="ds-button ds-button-primary gap-ds-sm"><span>{open ? "Collapse import" : pending ? "Continue review" : "Import products"}</span><ChevronDown size={16} data-open={open} className="data-[open=true]:rotate-180" aria-hidden="true" /></button></div>
    </header>
    {!open && <p className="type-caption px-ds-lg py-ds-md text-muted-foreground">{pending ? "A product review is waiting. Expand to continue; nothing has been applied." : source ? `Public CSV source saved · Last applied: ${sourceTime(source.appliedAt)}` : "Google Sheets: Not connected · CSV upload ready · Products saved on this device"}</p>}
    <div id="product-import-content" hidden={!open}>
      <ol aria-label="Import workflow" className="grid gap-ds-md border-b border-border bg-muted/20 p-ds-lg sm:grid-cols-3 lg:px-ds-xl">
        <li aria-current={!session && !result ? "step" : undefined} className="type-label flex items-center gap-ds-md border-b-2 border-border pb-ds-md text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground"><span className="type-label flex size-8 items-center justify-center border border-border">{session || result ? <Check size={16} aria-label="Source read" /> : "01"}</span><span>Choose source</span></li>
        <li aria-current={session && !confirmed && !result ? "step" : undefined} className="type-label flex items-center gap-ds-md border-b-2 border-border pb-ds-md text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground"><span className="type-label flex size-8 items-center justify-center border border-border">02</span><span>Review listings</span></li>
        <li aria-current={confirmed || result ? "step" : undefined} className="type-label flex items-center gap-ds-md border-b-2 border-border pb-ds-md text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground"><span className="type-label flex size-8 items-center justify-center border border-border">03</span><span>{result ? "Saved on this device" : "Approve & save"}</span></li>
      </ol>
      <div className="space-y-ds-lg p-ds-lg lg:p-ds-xl">
        {result ? <div className="border border-border bg-accent p-ds-xl"><Check size={24} aria-hidden="true" /><h3 className="type-label mt-ds-md text-xl">Your product updates are applied.</h3><p role="status" className="type-body mt-ds-sm">{result}</p><p className="type-body mt-ds-sm text-muted-foreground">Listings marked active now appear in your local Rentals preview. Unknown facts retain inquiry safeguards; missing photos are not generated or replaced with lookalikes.</p><div className="mt-ds-lg flex flex-wrap gap-ds-sm"><button type="button" onClick={() => { discard(); setResult(""); }} className="ds-button ds-button-secondary">Import another file</button><Link to="/rentals?studioPreview=1#rental-collection" className="ds-button ds-button-primary gap-ds-sm">Preview saved rentals <ArrowRight size={16} /></Link><Link to="/dashboard/website" className="ds-button ds-button-secondary">Prepare public release</Link></div></div> : !session && <div className="grid items-stretch gap-ds-lg xl:grid-cols-2">
          <div data-dragging={dragging} onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); if (event.dataTransfer.files.length > 1) { setError("Drop one CSV at a time."); return; } void upload(event.dataTransfer.files[0]); }} className="flex min-w-0 flex-col items-start justify-between border border-dashed border-input bg-muted/20 p-ds-lg data-[dragging=true]:border-primary data-[dragging=true]:bg-accent lg:p-ds-xl">
            <div><Upload size={25} strokeWidth={1.3} aria-hidden="true" /><h3 className="type-label mt-ds-lg text-lg">Drop your product CSV here</h3><p className="type-body mt-ds-sm max-w-lg text-muted-foreground">One file for names, prices, quantities, categories, details and image links. We’ll match familiar column names for you.</p><p className="type-caption mt-ds-md text-muted-foreground">.csv · UTF-8 · Up to 5 MB / 2,000 products</p></div>
            <div className="mt-ds-lg flex flex-wrap gap-ds-md"><input ref={input} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-label="Choose a product CSV" onChange={event => { void upload(event.target.files?.[0]); }} /><button type="button" onClick={() => input.current?.click()} disabled={busy} className="ds-button ds-button-primary gap-ds-sm"><FileSpreadsheet size={17} aria-hidden="true" />Choose CSV file</button><button type="button" onClick={template} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><ArrowDownToLine size={15} aria-hidden="true" />Blank template</button></div>
          </div>
          <form onSubmit={event => { event.preventDefault(); void sync(sheetUrl); }} className="min-w-0 border border-border p-ds-lg lg:p-ds-xl">
            <div className="flex flex-wrap items-center justify-between gap-ds-sm"><FileSpreadsheet size={25} strokeWidth={1.3} aria-hidden="true" /><span className="type-caption bg-secondary px-ds-sm py-ds-xs text-secondary-foreground">{source ? "Public CSV source saved" : "Not connected"}</span></div>
            <h3 className="type-label mt-ds-lg text-lg">Keep Google Sheets as your source</h3><p className="type-body mt-ds-sm text-muted-foreground">Save the public product worksheet once. Next time, Google sync reads its latest rows in one click and opens your review.</p>
            <div className="ds-field mt-ds-lg"><label htmlFor="product-sheet-url" className="ds-field-label">Google Sheets link</label><input ref={sheetField} id="product-sheet-url" type="url" required value={sheetUrl} disabled={busy} onChange={event => setSheetUrl(event.target.value)} placeholder="https://docs.google.com/spreadsheets/…" aria-describedby="product-sheet-hint" className="ds-input w-full min-w-0" /><p id="product-sheet-hint" className="type-caption text-muted-foreground">Public/published product worksheet only. No Google sign-in or private-sheet access is connected. Never publish client or payment data.</p></div>
            <div className="mt-ds-md flex flex-wrap items-center gap-ds-md"><button type="submit" disabled={busy || !sheetUrl.trim()} className="ds-button ds-button-secondary gap-ds-sm"><RefreshCw size={16} aria-hidden="true" />Read sheet & review</button>{source && <button type="button" disabled={busy} onClick={() => { try { setSource(null); setSheetUrl(""); setNotice("Sheet source forgotten on this device. Your products are unchanged."); } catch (failure) { setError((failure as Error).message); } }} className="type-label min-h-12 underline underline-offset-4">Forget source</button>}</div>
            <details className="mt-ds-md"><summary className="type-label min-h-11 cursor-pointer py-ds-sm underline underline-offset-4">Sheet setup & privacy</summary><ol className="type-body list-inside list-decimal space-y-ds-sm text-muted-foreground"><li>Use the template headers in a product-only worksheet, with one stable SKU per row.</li><li>In Google Sheets, choose File → Share → Publish to web. Select only that worksheet and CSV.</li><li>Paste its link here. If you prefer to keep the sheet private, download CSV and upload it instead.</li></ol><p className="type-body mt-ds-md text-muted-foreground">Read-only, manual sync. This app never writes to Google Sheets, deletes missing products, or runs background synchronization. Google may take time to refresh a published CSV.</p></details>
            {source && <p className="type-caption mt-ds-md text-muted-foreground">{`Last read: ${sourceTime(source.checkedAt)} · Last applied: ${sourceTime(source.appliedAt)}`}</p>}
          </form>
        </div>}
        {busy && <div role="status" className="flex flex-wrap items-center gap-ds-md border border-border p-ds-lg"><LoaderCircle size={20} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /><p className="type-body flex-1">Reading product data. Your catalog has not changed.</p>{request.current && <button type="button" onClick={() => request.current?.abort()} className="ds-button ds-button-secondary">Cancel</button>}</div>}
        {error && <p role="alert" className="type-body flex items-start gap-ds-sm border border-destructive p-ds-md text-destructive"><CircleAlert size={19} className="mt-ds-xs shrink-0" aria-hidden="true" />{error}</p>}
        {notice && <p role="status" className="type-body border border-border bg-secondary p-ds-md">{notice}</p>}
        {session && mapping && !result && <>
          <div className="flex flex-wrap items-start justify-between gap-ds-md"><div><p className="type-caption text-muted-foreground">SOURCE READY · NO CHANGES APPLIED</p><h3 className="type-label mt-ds-sm break-all text-lg">{session.name}</h3><p className="type-body mt-ds-sm text-muted-foreground">{`${session.document.rows.length} prepared rows · ${mappedCount} fields matched · ${invalid} rows need correction`}</p></div><div className="flex flex-wrap gap-ds-sm">{rows.some(row => row.errors.length || row.warnings.length) && <button type="button" onClick={exportIssues} className="ds-button ds-button-secondary gap-ds-sm"><ArrowDownToLine size={15} aria-hidden="true" />Download issues</button>}<button type="button" disabled={preparingPhotos || applying} onClick={() => setConfirmDiscard(true)} className="ds-button ds-button-secondary gap-ds-sm"><X size={15} aria-hidden="true" />Discard review</button></div></div>
          <ProductImportCompletion rows={rows} categories={categories} summary={completion} filter={reviewFilter} onFilter={focusReview} disabled={preparingPhotos || applying || stale} onComplete={complete} onDownload={downloadCompleted} />
          {confirmDiscard && <div role="alert" className="border border-border bg-secondary p-ds-lg"><p className="type-body">Discard this review? No products have been changed. You’ll need to read the source again.</p><div className="mt-ds-md flex flex-wrap gap-ds-sm"><button type="button" onClick={discard} className="ds-button ds-button-primary">Discard review</button><button type="button" onClick={() => setConfirmDiscard(false)} className="ds-button ds-button-secondary">Keep reviewing</button></div></div>}
          <details open={!requiredSku} className="border border-border p-ds-lg"><summary className="type-label min-h-11 cursor-pointer py-ds-sm">Match your columns</summary><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">A name is needed to prepare a listing. Missing SKUs can be assigned automatically; only explicit SKUs or the exact attached source identify existing products. Missing rates and stock become inquiry-only. Completion proposes active listings unless the source explicitly archives them; review each status before approval.</p><div className="mt-ds-lg grid gap-ds-md sm:grid-cols-2 2xl:grid-cols-5">{importFields.map((field, index) => <label key={field.key} className="ds-field min-w-0"><span className="ds-field-label">{field.label}</span><select disabled={preparingPhotos || applying} value={mapping[field.key]} onChange={event => changeMapping(field.key, Number(event.target.value))} className="ds-input w-full min-w-0"><option value={-1}>Not imported</option>{session.document.headers.map((header, headerIndex) => <option key={headerIndex} value={headerIndex} disabled={Object.entries(mapping).some(([key, value]) => key !== field.key && value === headerIndex)}>{`${headerIndex + 1}. ${header || "Untitled column"}`}</option>)}</select></label>)}</div></details>
          {!requiredSku && <p role="alert" className="type-body text-destructive">Match the product-name column, then choose Prepare missing details to assign SKUs. Existing products are never overwritten by name alone.</p>}
          <p className="type-caption flex items-start gap-ds-sm text-muted-foreground"><Sparkles size={17} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>{jepa.active ? "Category assistance: active local metadata model + source rules. Suggestions still need owner review." : "Category assistance: source rules. Learned metadata model not active; no live AI or image generation."}</span></p>
          {requiredSku && <ProductImportReview rows={rows} selected={selected} categories={categories} suggestions={suggestions} filter={reviewFilter} onFilter={setReviewFilter} disabled={preparingPhotos || applying || stale} valueFor={fieldValue} onField={editField} onPhotos={editPhotos} onPhotoBusy={photoBusy} onCategories={matchCategories} onSelectRows={selectRows} onCategory={(index, value) => { setOverrides(previous => ({ ...previous, [index]: value })); setConfirmed(false); }} onToggle={index => selectRows([index], !selected.has(index))} />}
          {stale && <div role="alert" className="border border-border bg-warning p-ds-lg text-warning-foreground"><p className="type-body">Your catalog changed after this review began. Refresh the comparison before applying; your source data is kept.</p><button type="button" disabled={preparingPhotos || applying} onClick={() => { setSession(previous => previous ? { ...previous, baseline: products } : previous); setConfirmed(false); setError(""); setNotice("Comparison refreshed. Eligible selections and source edits were kept; review the updated changes before approving."); }} className="ds-button ds-button-secondary mt-ds-md">Refresh comparison</button></div>}
          {stockRisk && <p role="status" className="type-body border border-border bg-warning p-ds-lg text-warning-foreground">Stock reductions are checked against upcoming confirmed bookings and holds. Rows below those commitments cannot be applied. Existing reservations and blocks are preserved.</p>}
          <div id="import-approval" className="scroll-mt-ds-xl border border-border bg-secondary p-ds-lg">
            <p className="type-caption text-muted-foreground">03 / FINAL APPROVAL · LOCAL CATALOG ONLY</p>
            <h3 className="type-label mt-ds-sm text-xl">Approve selected changes</h3>
            <p className="type-body mt-ds-sm">{`${createCount} new products · ${updateCount} updates · ${rows.length - selected.size} rows excluded`}</p>
            <dl className="mt-ds-lg grid grid-cols-2 gap-ds-lg border-y border-border py-ds-lg lg:grid-cols-4"><div><dt className="type-caption text-muted-foreground">Active in local preview</dt><dd className="type-label mt-ds-xs text-2xl tabular-nums">{selectedActive}</dd></div><div><dt className="type-caption text-muted-foreground">Inquiry-only safeguards</dt><dd className="type-label mt-ds-xs text-2xl tabular-nums">{selectedInquiry}</dd></div><div><dt className="type-caption text-muted-foreground">Photo-pending listings</dt><dd className="type-label mt-ds-xs text-2xl tabular-nums">{selectedMissingPhotos}</dd></div><div><dt className="type-caption text-muted-foreground">New / fallback categories</dt><dd className="type-label mt-ds-xs text-2xl tabular-nums">{selectedCategoryReview}</dd></div></dl>
            <p className="type-body mt-ds-lg max-w-3xl text-muted-foreground">Selected rows only. Existing SKUs update in place; bookings, holds and pricing rules stay intact. Active rows appear in this browser’s Rentals preview, not on the live website.</p>
            {(selectedInquiry > 0 || selectedMissingPhotos > 0 || selectedCategoryReview > 0) && <div className="mt-ds-md border-l-2 border-input pl-ds-md"><p className="type-body">Some selected listings still need review or retain safeguards. You can save them intentionally, or narrow your selection first.</p><div className="mt-ds-sm flex flex-wrap gap-ds-lg"><button type="button" disabled={preparingPhotos || applying} onClick={() => focusReview("selected")} className="type-label min-h-11 underline underline-offset-4">Review selected rows</button><button type="button" disabled={preparingPhotos || applying || stale} onClick={() => selectRows(rows.flatMap((row, index) => selected.has(index) && importReadiness(row, categories).complete ? [index] : []), true, true)} className="type-label min-h-11 underline underline-offset-4">Keep complete selections only</button></div></div>}
            <label className="type-body mt-ds-lg flex cursor-pointer items-start gap-ds-md"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} disabled={!selected.size || stale || !requiredSku || applying || preparingPhotos} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>I reviewed the copy, selected products, confirmed facts and listing status, and have permission to use their photos.</span></label>
            {preparingPhotos && <p role="status" className="type-body mt-ds-md text-muted-foreground">Preparing product photos. Wait for uploads to finish before saving.</p>}
            <div className="mt-ds-lg flex flex-wrap items-center gap-ds-lg"><button type="button" onClick={apply} disabled={!confirmed || !selected.size || !requiredSku || stale || selectionHasErrors || applying || preparingPhotos} className="ds-button ds-button-primary gap-ds-sm"><Check size={17} aria-hidden="true" /><span>{applying ? "Saving listings…" : `Save ${selected.size} selected changes`}</span></button><p className="type-caption text-muted-foreground">{!ready.length ? "No eligible changes. Edit a row to add details or photos." : !selected.size ? "Select at least one eligible row above." : !confirmed ? "Confirm the review checkbox to enable saving." : "Selected rows are ready for local save."}</p></div>
          </div>
        </>}
        {!session && !result && <div className="flex flex-wrap items-start justify-between gap-ds-lg border-t border-border pt-ds-lg"><p className="type-caption flex max-w-3xl items-start gap-ds-sm text-muted-foreground"><ShieldCheck size={18} className="shrink-0" aria-hidden="true" />Nothing is published or overwritten without your approval. CSV content stays in this browser and is not used to train the JEPA model. A stable SKU keeps repeat imports from creating duplicates.</p><Link to="/dashboard/intelligence" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">JEPA workspace <ArrowRight size={15} /></Link></div>}
      </div>
    </div>
  </section>;
}
