import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowDownToLine, ChevronLeft, ChevronRight, Mail, Plus, Search, Users, X } from "lucide-react";
import { displayDate, useRentals } from "../lib/rental-store";
import { useStudio } from "../lib/studio-store";
import type { ClientRecord } from "../lib/studio-data";
import { ClientDetailsForm } from "../components/dashboard/ClientDetailsForm";
import { WorkflowEmpty, WorkflowNotice } from "../components/dashboard/WorkflowState";
import { TableScrollRegion } from "../components/dashboard/TableScrollRegion";
import { StudioPagination } from "../components/dashboard/StudioPagination";
import { dashboardSaveError } from "../lib/use-dashboard-form";
import { mergeReservationContacts, reservationClientContacts } from "../lib/client-directory";

const newClient = (): ClientRecord => ({ id: crypto.randomUUID(), name: "", username: "", email: "", phone: "", venue: "", eventDate: "", notes: "", stage: "Inquiry", created: new Date().toISOString() });

export default function Clients() {
  const studio = useStudio();
  const { orders } = useRentals();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const setQuery = (value: string) => setParams(previous => { const next = new URLSearchParams(previous); if (value) next.set("q", value); else next.delete("q"); return next; }, { replace: true, preventScrollReset: true });
  const requestedStage = params.get("stage") || "All stages";
  const stage = ["Inquiry", "Planning", "Booked", "Past event"].includes(requestedStage) ? requestedStage : "All stages";
  const setStage = (value: string) => setParams(previous => { const next = new URLSearchParams(previous); if (value === "All stages") next.delete("stage"); else next.set("stage", value); return next; }, { replace: true, preventScrollReset: true });
  const [draft, setDraft] = useState<ClientRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error" | "info"; title: string; detail: string } | null>(null);
  const importLock = useRef(false);
  const directoryHeading = useRef<HTMLHeadingElement>(null);
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const hasFilters = !!query.trim() || stage !== "All stages";
  const resetFilters = () => setParams(previous => { const next = new URLSearchParams(previous); next.delete("q"); next.delete("stage"); return next; }, { replace: true });
  const reservationContacts = useMemo(() => reservationClientContacts(orders), [orders]);
  const allClients = studio.cloud ? studio.clients : mergeReservationContacts(studio.clients, reservationContacts);
  const realClients = allClients.filter(client => !client.sample);
  const exampleCount = allClients.length - realClients.length;
  const filtered = allClients.filter(client => `${client.name} ${client.username} ${client.phone} ${client.email} ${client.venue}`.toLowerCase().includes(query.trim().toLowerCase()) && (stage === "All stages" || client.stage === stage)).sort((a, b) => {
    if (sort === "newest") return b.created.localeCompare(a.created);
    if (sort === "event") return (a.eventDate || "9999").localeCompare(b.eventDate || "9999") || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleClients = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  useEffect(() => { setPage(1); }, [query, stage, sort, pageSize]);
  async function save(client: ClientRecord, expected: ClientRecord | null) {
    await studio.saveClient(client, expected);
    setDraft(null); setFeedback({ tone: "success", title: "Client details saved", detail: studio.cloud ? "Client saved to your private database. You can reopen their record or prepare a message." : "Client saved on this device. You can reopen their record or prepare a message; no email has been sent." });
  }
  async function importContacts() {
    if (importLock.current || studio.loading) return;
    importLock.current = true; setFeedback(null);
    const real = reservationContacts.filter(client => !studio.clients.some(item => item.email.trim().toLowerCase() === client.email.trim().toLowerCase()));
    setBusy(true); let saved = 0;
    try { for (const client of real) { await studio.saveClient(client, null); saved += 1; } setFeedback({ tone: saved ? "success" : "info", title: saved ? "Reservation contacts imported" : "No new contacts to import", detail: saved ? `${saved} contacts saved ${studio.cloud ? "to your private database" : "on this device"}. Existing contacts and examples were skipped.` : "All real reservation contacts are already in your client book, or there are no real reservations on this device. You can add a client manually." }); }
    catch (error) { setFeedback({ tone: "error", title: "Contact import stopped", detail: `${saved} of ${real.length} contacts were saved before the import stopped. ${dashboardSaveError(error)} Retry after recovery; already imported email addresses will be skipped.` }); }
    finally { importLock.current = false; setBusy(false); }
  }
  return <main className="owner-page mobile-client-workspace min-h-screen bg-background p-ds-lg lg:p-ds-2xl">
    <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg"><div><p className="type-caption mb-ds-sm text-muted-foreground">DAILY OPERATIONS / RELATIONSHIPS</p><h1 className="owner-page-title">Clients</h1><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">Keep contact details, event plans and follow-ups together. Open a client to review or update their record.</p></div><button type="button" disabled={busy || studio.loading} onClick={() => { setDraft(newClient()); setFeedback(null); }} className="ds-button ds-button-primary min-h-12"><Plus size={17} aria-hidden="true" />Add client</button></header>
    {feedback && <div className="mt-ds-lg"><WorkflowNotice {...feedback}><button type="button" onClick={() => setFeedback(null)} className="type-label min-h-11 underline underline-offset-4">Dismiss message</button></WorkflowNotice></div>}
    {busy && <div className="mt-ds-lg"><WorkflowNotice tone="loading" title="Importing reservation contacts…" detail="Please keep this page open. Each contact is saved separately; don’t start another import while this runs." /></div>}
    <div aria-busy={studio.loading} className="owner-client-summary my-ds-xl grid md:grid-cols-3">
      <section className="p-ds-lg"><h2 className="type-label flex items-center justify-between gap-ds-md text-muted-foreground">Client records<Users size={18} strokeWidth={1.5} aria-hidden="true" /></h2><p className="owner-metric my-ds-md tabular-nums">{studio.loading ? "—" : realClients.length}</p><p className="type-caption text-muted-foreground">{studio.loading ? "Loading saved records…" : exampleCount ? `${exampleCount} labeled examples excluded from this count` : "Saved clients · examples excluded"}</p></section>
      <section className="p-ds-lg"><h2 className="type-label text-muted-foreground">Active relationships</h2><p className="owner-metric my-ds-md tabular-nums">{studio.loading ? "—" : realClients.filter(client => client.stage === "Planning" || client.stage === "Booked").length}</p><p className="type-caption text-muted-foreground">Planning & booked · examples excluded</p></section>
      <section className="p-ds-lg"><h2 className="type-label">Keep the conversation going</h2><p className="type-body mt-ds-sm text-muted-foreground">Prepare a reply or continue a saved draft.</p><Link to="/dashboard/email" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open correspondence <Mail size={16} aria-hidden="true" /></Link></section>
    </div>
    <div className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-md"><p className="type-caption text-muted-foreground">{studio.cloud ? "Google Firestore · signed-in owner workspace" : "Device-local workspace · example reservation contacts are labeled · no shared database connected"}</p><button type="button" onClick={() => void importContacts()} disabled={busy || studio.loading} className="ds-button ds-button-secondary min-h-12"><ArrowDownToLine size={15} aria-hidden="true" /><span>{busy ? "Importing contacts…" : "Import real reservation contacts"}</span></button></div>
    <h2 id="client-directory-heading" ref={directoryHeading} tabIndex={-1} className="type-label mb-ds-md text-xl focus-visible:outline-2 focus-visible:outline-ring">Client directory</h2>
    <div className="flex flex-wrap items-end gap-ds-md border border-b-0 border-border bg-card p-ds-lg">
      <div className="ds-field min-w-0 flex-1 basis-64"><label className="ds-field-label" htmlFor="client-search">Find a client</label><div className="relative"><Search size={17} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" /><input id="client-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, phone or email…" className="ds-input min-h-12 w-full pl-ds-2xl" /></div></div>
      <div className="ds-field w-full sm:w-auto"><label htmlFor="client-stage" className="ds-field-label">Client stage</label><select id="client-stage" className="ds-input min-h-12" value={stage} onChange={e => setStage(e.target.value)}><option>All stages</option><option>Inquiry</option><option>Planning</option><option>Booked</option><option>Past event</option></select></div>
      <div className="ds-field w-full sm:w-auto"><label htmlFor="client-sort" className="ds-field-label">Sort by</label><select id="client-sort" value={sort} onChange={event => setSort(event.target.value)} className="ds-input min-h-12"><option value="name">Name A–Z</option><option value="event">Event date · earliest</option><option value="newest">Recently added</option></select></div>
      {hasFilters && <button type="button" onClick={resetFilters} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><X size={15} aria-hidden="true" />Clear filters</button>}
    </div>
    <section aria-label="Client directory table" aria-busy={studio.loading} className="owner-client-table hidden border border-border bg-card md:block">
      <p role="status" className="type-caption border-b border-border px-ds-lg py-ds-sm text-muted-foreground">{studio.loading ? "Updating client records…" : studio.error ? "Client connection needs attention" : `${filtered.length} ${filtered.length === 1 ? "client" : "clients"} in this view`}</p>
      <TableScrollRegion label="Client contact and event details" stickyColumn="first">
        <table className="studio-table min-w-[760px]">
          <caption className="sr-only">Client records. Open a name to edit details or use the message action to prepare a note.</caption>
          <thead><tr><th scope="col">Client</th><th scope="col">Contact details</th><th scope="col">Event</th><th scope="col">Stage</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{visibleClients.map((client, index) => <tr key={client.id} data-client-id={client.id} data-stage={client.stage}>
            <td><button type="button" onClick={() => setDraft(client)} className="type-label min-h-11 text-left underline-offset-4 hover:underline">{client.name}</button><p className="type-caption mt-ds-xs text-muted-foreground">{client.username || "No username added"}</p>{client.sample && <span className="type-caption text-warning-foreground">Example contact</span>}</td>
            <td><a href={`mailto:${encodeURIComponent(client.email.trim())}`} className="type-body hover:underline">{client.email}</a><p className="type-caption mt-ds-xs text-muted-foreground">{client.phone || "Phone not provided"}</p></td>
            <td><p className="type-body">{client.eventDate ? displayDate(client.eventDate) : "Date to be decided"}</p><p className="type-caption mt-ds-xs text-muted-foreground">{client.venue || "Venue to be decided"}</p></td>
            <td><span className="type-caption whitespace-nowrap border border-border px-ds-sm py-ds-xs">{client.stage}</span></td>
            <td><button type="button" onClick={() => navigate(`/dashboard/email?to=${encodeURIComponent(client.email)}&name=${encodeURIComponent(client.name)}`)} aria-label={`Write to ${client.name}`} className="ds-button ds-button-secondary size-11"><Mail size={17} aria-hidden="true" /></button></td>
          </tr>)}</tbody>
        </table>
      </TableScrollRegion>
      {!filtered.length && !studio.loading && (studio.error ? <WorkflowEmpty title="Client records aren’t available" detail="This is a connection problem, not an empty client book. Use Retry connection above to load your records." /> : <WorkflowEmpty title={hasFilters ? "No clients match this view" : "Start your client book"} detail={hasFilters ? "Try a different name, email or stage. Clearing filters does not change your saved records." : "Add your first client, or import real reservation contacts. Records stay on this device unless a private database is configured."}>{hasFilters ? <button type="button" onClick={resetFilters} className="ds-button ds-button-secondary">Clear search & filters</button> : <button type="button" disabled={busy} onClick={() => setDraft(newClient())} className="ds-button ds-button-primary">Add your first client</button>}</WorkflowEmpty>)}
    </section>
    <section aria-label="Client records" className="owner-client-cards border border-border bg-card md:hidden">
      <p role="status" className="type-caption border-b border-border bg-secondary px-ds-md py-ds-sm text-muted-foreground">{studio.loading ? "Updating client records…" : studio.error ? "Client connection needs attention" : `${filtered.length} ${filtered.length === 1 ? "client" : "clients"} in this view`}</p>
      <ul className="divide-y divide-border">
        {visibleClients.map((client, index) => <li key={client.id} data-client-id={client.id} data-stage={client.stage} className="mobile-client-record p-ds-md">
          <div className="flex items-start justify-between gap-ds-md">
            <div className="min-w-0">
              <h2 className="type-label"><button type="button" onClick={() => setDraft(client)} className="min-h-11 text-left underline underline-offset-4">{client.name}</button></h2>
              {client.username && <p className="type-caption text-muted-foreground">{client.username}</p>}
              {client.sample && <p className="type-caption mt-ds-xs text-warning-foreground">Example contact</p>}
            </div>
            <span data-stage={client.stage} className="type-caption shrink-0 border border-border px-ds-sm py-ds-xs data-[stage=Booked]:bg-success data-[stage=Booked]:text-success-foreground">{client.stage}</span>
          </div>
          <dl className="my-ds-md grid gap-ds-sm">
            <div><dt className="type-caption text-muted-foreground">Event date</dt><dd className="type-body">{client.eventDate ? displayDate(client.eventDate) : "Date to be decided"}</dd></div>
            <div><dt className="type-caption text-muted-foreground">Venue</dt><dd className="type-body">{client.venue || "Venue to be decided"}</dd></div>
          </dl>
          <a href={`mailto:${encodeURIComponent(client.email.trim())}`} className="type-body flex min-h-11 items-center break-all underline underline-offset-4">{client.email}</a>
          {client.phone && <a href={`tel:${client.phone.replace(/[^+\d]/g, "")}`} className="type-body flex min-h-11 items-center underline underline-offset-4">{client.phone}</a>}
          <div className="mt-ds-md grid grid-cols-2 gap-ds-sm">
            <button type="button" onClick={() => setDraft(client)} className="ds-button ds-button-secondary min-h-12">Edit details</button>
            <button type="button" onClick={() => navigate(`/dashboard/email?to=${encodeURIComponent(client.email)}&name=${encodeURIComponent(client.name)}`)} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Mail size={16} aria-hidden="true" />Write message</button>
          </div>
        </li>)}
      </ul>
      {!filtered.length && !studio.loading && (studio.error ? <WorkflowEmpty title="Client records aren’t available" detail="Use Retry connection above. This is not an empty client book." /> : <WorkflowEmpty title={hasFilters ? "No matching clients" : "Your first client starts here"} detail={hasFilters ? "Clear your search and stage filter to see all saved clients." : "Add a client manually or import contacts from real reservations."}><button type="button" disabled={busy} onClick={hasFilters ? resetFilters : () => setDraft(newClient())} className="ds-button ds-button-secondary">{hasFilters ? "Clear search & filters" : "Add a client"}</button></WorkflowEmpty>)}
    </section>
    {filtered.length > 0 && <footer className="border border-t-0 border-border"><StudioPagination label="Client directory pages" noun="clients" total={filtered.length} page={currentPage} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} focusTarget="client-directory-heading" /></footer>}
    {draft && <ClientDetailsForm key={draft.id} client={draft} clients={studio.clients} onSave={save} onClose={() => setDraft(null)} />}
  </main>;
}
