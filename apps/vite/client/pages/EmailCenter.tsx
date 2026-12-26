import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Archive, ArrowLeft, ArrowUpRight, Inbox, Mail, Plus, Search, Forward } from "lucide-react";
import { useStudio } from "../lib/studio-store";
import { useRentals } from "../lib/rental-store";
import { emailPreferences } from "../lib/email-settings";
import type { StudioMessage } from "../lib/studio-data";
import { EmailDraftEditor } from "../components/dashboard/EmailDraftEditor";
import { WorkflowEmpty, WorkflowNotice } from "../components/dashboard/WorkflowState";
import { confirmAction } from "../components/ConfirmDialog";
import deployment from "../lib/deployment-config.json";
import { inspectCorrespondenceDeployment, correspondenceStatusText, prepareLocalForward } from "../lib/gmail-correspondence-contract";

const blankMessage = (): StudioMessage => ({ id: crypto.randomUUID(), clientId: "", name: "", email: "", subject: "", body: "", date: new Date().toISOString(), folder: "Drafts", status: "Draft" });

export default function EmailCenter() {
  const studio = useStudio();
  const { connections } = useRentals();
  const preferences = emailPreferences(connections.email);
  const gmailProfile = inspectCorrespondenceDeployment(deployment);
  const [params, setParams] = useSearchParams();
  const [folder, setFolder] = useState("Inbox");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<StudioMessage | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackTone, setFeedbackTone] = useState<"info" | "success">("info");
  const linkedRecipient = params.get("to");
  const canLeave = () => busy ? Promise.resolve(false) : !dirty ? Promise.resolve(true) : confirmAction({ title: "Discard message changes?", message: "Discard your unsaved message changes? Choose Cancel to return and save your draft first.", confirmLabel: "Discard changes", cancelLabel: "Keep editing", destructive: true });
  const openLinkedRecipient = async () => {
    if (!linkedRecipient || !(await canLeave())) return;
    setDraft({ ...blankMessage(), email: linkedRecipient, name: params.get("name") ?? "" }); setSelected(null); setDirty(false); setFeedback("");
    setParams(previous => { const next = new URLSearchParams(previous); next.delete("to"); next.delete("name"); next.delete("draft"); return next; }, { replace: true });
  };
  useEffect(() => {
    const to = params.get("to");
    if (to && !dirty && !busy) {
      setDraft({ ...blankMessage(), email: to, name: params.get("name") ?? "" }); setSelected(null); setFeedback("");
      setParams(previous => { const next = new URLSearchParams(previous); next.delete("to"); next.delete("name"); next.delete("draft"); return next; }, { replace: true });
    }
  }, [params, setParams, dirty, busy]);
  useEffect(() => {
    const id = params.get("draft");
    if (!id || params.has("to") || studio.loading || dirty || busy) return;
    const savedDraft = studio.messages.find(item => item.id === id && item.folder === "Drafts");
    if (!savedDraft) {
      if (studio.error) return;
      setFeedbackTone("info"); setFeedback("The linked draft is not available in this workspace. It may be on another device, deleted, or already marked sent. Look in Drafts or start a new note.");
      const next = new URLSearchParams(params); next.delete("draft"); setParams(next, { replace: true }); return;
    }
    setFolder("Drafts"); setDraft(savedDraft); setSelected(null); setQuery(""); setDirty(false); setFeedback("");
    const next = new URLSearchParams(params); next.delete("draft"); setParams(next, { replace: true });
  }, [params, setParams, studio.messages, studio.loading, studio.error, dirty, busy]);
  useEffect(() => {
    if (!dirty && !busy) return;
    let bypassed = false;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const protect = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (bypassed || !anchor || event.defaultPrevented || event.ctrlKey || event.metaKey || anchor.target === "_blank") return;
      event.preventDefault(); event.stopPropagation();
      if (busy) return;
      const target = new URL(anchor.href, window.location.href);
      void confirmAction({ title: "Discard email changes?", message: "Discard your unsaved email changes and leave correspondence?", confirmLabel: "Leave page", cancelLabel: "Stay here", destructive: true }).then((ok) => {
        if (!ok) return;
        bypassed = true;
        if (target.origin === window.location.origin) {
          window.history.pushState({}, "", `${target.pathname}${target.search}${target.hash}`);
          window.dispatchEvent(new PopStateEvent("popstate"));
        } else {
          window.location.assign(target.href);
        }
        window.setTimeout(() => { bypassed = false; }, 0);
      });
    };
    document.addEventListener("click", protect, true);
    window.addEventListener("beforeunload", beforeUnload);
    return () => { document.removeEventListener("click", protect, true); window.removeEventListener("beforeunload", beforeUnload); };
  }, [dirty, busy]);
  const filtered = studio.messages.filter(message => message.folder === folder && `${message.name} ${message.email} ${message.subject} ${message.body}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => b.date.localeCompare(a.date));
  const message = studio.messages.find(item => item.id === selected);
  useEffect(() => {
    if (!draft && !selected) return;
    const frame = requestAnimationFrame(() => {
      const back = document.getElementById("correspondence-back");
      if (!back?.getClientRects().length) return;
      back.scrollIntoView({ block: "start" }); back.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [draft?.id, selected]);
  const close = async () => { if (!(await canLeave())) return; setDraft(null); setSelected(null); setDirty(false); requestAnimationFrame(() => document.getElementById("message-search")?.focus()); };
  const openFolder = async (value: string) => { if (!(await canLeave())) return; setFolder(value); setSelected(null); setDraft(null); setDirty(false); setFeedback(""); };
  const compose = async () => { if (!(await canLeave())) return; setDraft(blankMessage()); setSelected(null); setFeedback(""); setDirty(false); };
  const openMessage = async (item: StudioMessage) => { if (!(await canLeave())) return; setDirty(false); setFeedback(""); if (item.folder === "Drafts") { setDraft(item); setSelected(null); } else { setSelected(item.id); setDraft(null); } };
  const reply = async (item: StudioMessage) => { if (!(await canLeave())) return; setDraft({ ...blankMessage(), email: item.email, name: item.name, clientId: item.clientId, subject: item.subject.startsWith("Re:") ? item.subject : `Re: ${item.subject}`, body: `Hello ${item.name.split(" ")[0] || "there"},\n\n\n\nWith care,\n${preferences.senderName}\n\n— Original inquiry —\n${item.body}` }); setSelected(null); setFeedback(""); };
  const forward = async (item: StudioMessage) => {
    if (!(await canLeave())) return;
    try {
      setDraft(prepareLocalForward(item, crypto.randomUUID(), new Date().toISOString()));
      setSelected(null); setDirty(false); setFeedback("");
    } catch (failure) {
      setFeedbackTone("info"); setFeedback(failure instanceof Error ? failure.message : "The local forward draft could not be prepared. Your original record is unchanged.");
    }
  };
  return <main className="owner-page min-h-screen bg-background p-ds-lg lg:p-ds-2xl">
    <header className="owner-page-header mb-ds-xl flex flex-wrap items-end justify-between gap-ds-lg"><div><p className="type-caption mb-ds-sm text-muted-foreground">DAILY OPERATIONS / MESSAGES</p><h1 className="owner-page-title">Correspondence</h1><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">Review inquiries, prepare replies, and pick up saved drafts. Sending happens in your email app.</p></div><button type="button" disabled={busy} className="ds-button ds-button-primary min-h-12 gap-ds-sm" onClick={() => { void compose(); }}><Plus size={17} aria-hidden="true" />Compose a note</button></header>
    {feedback && <div className="mb-ds-lg"><WorkflowNotice tone={feedbackTone} title={feedbackTone === "success" ? "Correspondence record updated" : "Draft unavailable in this workspace"} detail={feedback}><button type="button" onClick={() => setFeedback("")} className="type-label min-h-11 underline underline-offset-4">Dismiss message</button></WorkflowNotice></div>}
    {linkedRecipient && (dirty || busy) && <section aria-label="Pending recipient" className="mb-ds-lg border border-border bg-warning p-ds-lg"><p role="status" className="type-body text-warning-foreground">A linked recipient is waiting. Your current message has not been replaced; save it first or review the link below.</p><button type="button" disabled={busy} onClick={() => { void openLinkedRecipient(); }} className="ds-button ds-button-secondary mt-ds-md">Review linked recipient</button></section>}
    <aside className="owner-mail-context mb-ds-xl flex flex-wrap items-start justify-between gap-ds-md border border-border bg-card p-ds-lg"><p className="type-label flex items-start gap-ds-sm"><Mail size={17} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>{studio.cloud ? "Firestore records · not a connected email inbox" : "Device-local records · not a connected email inbox"}</span></p><details className="max-w-2xl"><summary className="type-label cursor-pointer underline underline-offset-4">How correspondence works</summary><p className="type-body mt-ds-sm text-muted-foreground">Write and save replies here, then open Gmail or your email app to send them. Incoming email is not fetched. Locally prepared site inquiries appear only in this browser; cross-device intake needs a hosted form service.</p><p className="type-body mt-ds-sm text-muted-foreground">{correspondenceStatusText(gmailProfile)} Opening Gmail in the browser does not verify or choose the owner’s mailbox. Review the current sending account before sending.</p></details></aside>
    {(draft || selected) && <button id="correspondence-back" type="button" disabled={busy} onClick={() => { void close(); }} className="owner-mail-back type-label mb-ds-md flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><ArrowLeft size={16} aria-hidden="true" />Back to correspondence</button>}
    <div data-reading={Boolean(draft || selected)} className="owner-mail-workspace mobile-mail-workspace grid min-h-[560px] border border-border xl:grid-cols-[200px_340px_1fr]">
      <nav aria-label="Message folders" className="flex flex-wrap gap-ds-xs border-b border-border bg-secondary/40 p-ds-md xl:flex-col xl:border-b-0 xl:border-r">
        <button disabled={busy} aria-pressed={folder === "Inbox"} onClick={() => { void openFolder("Inbox"); }} className="type-label flex min-h-12 items-center gap-ds-sm px-ds-md text-left hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Inbox size={17} aria-hidden="true" />Inbox</button>
        <button disabled={busy} aria-pressed={folder === "Drafts"} onClick={() => { void openFolder("Drafts"); }} className="type-label flex min-h-12 items-center gap-ds-sm px-ds-md text-left hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Mail size={17} aria-hidden="true" />Drafts</button>
        <button disabled={busy} aria-pressed={folder === "Sent"} onClick={() => { void openFolder("Sent"); }} className="type-label flex min-h-12 items-center gap-ds-sm px-ds-md text-left hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Archive size={17} aria-hidden="true" />Marked sent</button>
        <p className="type-caption mt-ds-lg px-ds-md text-muted-foreground">Marked sent is a manual record, not verified delivery.</p>
      </nav>
      <section aria-label="Message list" aria-busy={studio.loading} className="min-w-0 border-r border-border">
        <div className="relative border-b border-border p-ds-md"><label htmlFor="message-search" className="sr-only">Search correspondence</label><Search size={17} className="pointer-events-none absolute left-ds-lg top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input id="message-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search correspondence…" className="ds-input min-h-12 w-full pl-ds-2xl" /></div>
        <ul className="divide-y divide-border">{filtered.map((item, index) => <li key={item.id} data-message-id={item.id}><button disabled={busy} onClick={() => { void openMessage(item); }} aria-pressed={selected === item.id || draft?.id === item.id} className="w-full p-ds-lg text-left hover:bg-secondary aria-pressed:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"><span className="type-label block truncate">{item.name || item.email || "Unaddressed draft"}</span><span className="type-body mt-ds-xs block truncate">{item.subject || "Untitled draft"}</span><span className="type-caption mt-ds-sm block truncate text-muted-foreground">{item.body || "Your next thoughtful note…"}</span><time className="type-caption mt-ds-md block text-muted-foreground" dateTime={item.date}>{new Date(item.date).toLocaleDateString()}</time></button></li>)}</ul>
        {!filtered.length && (studio.loading ? <p role="status" className="type-body p-ds-lg text-muted-foreground">Loading correspondence…</p> : studio.error ? <WorkflowEmpty title="Correspondence couldn’t be loaded" detail="Use Retry connection above. This does not mean your messages have been deleted." /> : <WorkflowEmpty title={query ? "No messages match your search" : folder === "Inbox" ? "No inquiries here yet" : folder === "Drafts" ? "No drafts saved yet" : "No messages marked sent"} detail={query ? "Search by name, email, subject or message text, or clear the search to see this folder." : folder === "Inbox" ? "This workspace is not a live Gmail inbox. Site inquiries appear here only when captured by the configured local workflow." : folder === "Drafts" ? "Start a note and save a draft to continue later. Saving does not send an email." : "Messages appear here after you manually mark them sent. This is not a delivery receipt."}>{query ? <button type="button" onClick={() => setQuery("")} className="ds-button ds-button-secondary min-h-12">Clear search</button> : <button type="button" disabled={busy} onClick={() => { void compose(); }} className="ds-button ds-button-secondary min-h-12">Compose a note</button>}</WorkflowEmpty>)}
      </section>
      <section aria-label="Message and reply" className="min-w-0 p-ds-lg lg:p-ds-xl">
        {draft ? <EmailDraftEditor key={draft.id} entry={draft} existing={studio.messages.some(item => item.id === draft.id)} clients={studio.clients} onSave={studio.saveMessage} onClose={() => { void close(); }} onDirtyChange={setDirty} onBusyChange={setBusy} onSent={() => { setDraft(null); setDirty(false); setFolder("Sent"); setFeedbackTone("success"); setFeedback("Marked as sent by you. Email delivery has not been verified."); }} /> : message ? <article>
          <p className="type-caption mb-ds-md text-muted-foreground">{message.status}</p>
          <h2 className="type-label break-words text-2xl">{message.subject || "Untitled message"}</h2>
          <p className="type-body mt-ds-lg break-words">{message.email}</p>
          <time className="type-caption mt-ds-xs block text-muted-foreground" dateTime={message.date}>{new Date(message.date).toLocaleString()}</time>
          <p className="type-body my-ds-xl max-w-3xl whitespace-pre-wrap break-words border-y border-border py-ds-xl">{message.body}</p>
          <div className="flex flex-wrap gap-ds-sm"><button type="button" disabled={busy} onClick={() => { void reply(message); }} className="ds-button ds-button-primary min-h-12 gap-ds-sm">Write a personal reply <ArrowUpRight size={17} aria-hidden="true" /></button><button type="button" disabled={busy} onClick={() => { void forward(message); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Forward size={17} aria-hidden="true" />Prepare forward draft</button></div><p className="type-caption mt-ds-sm text-muted-foreground">Forward preparation copies only this recorded text. Choose a recipient and review the complete draft; Gmail attachments and direct sending are not connected.</p>
        </article> : selected ? <WorkflowEmpty title="This message is no longer available" detail="It may have been removed or belong to another workspace. Return to the list to choose an available message."><button type="button" onClick={() => { void close(); }} className="ds-button ds-button-secondary">Back to correspondence</button></WorkflowEmpty> : <div className="flex h-full min-h-64 flex-col items-center justify-center text-center"><Mail size={36} strokeWidth={0.8} className="text-muted-foreground" aria-hidden="true" /><h2 className="type-label mt-ds-xl text-xl">Choose a conversation</h2><p className="type-body mt-ds-md max-w-sm text-muted-foreground">Select a message to read it, or compose a note. Your draft is not emailed until you send it using your email app.</p><button type="button" onClick={() => { void compose(); }} className="ds-button ds-button-secondary mt-ds-lg">Compose a note</button></div>}
      </section>
    </div>
  </main>;
}
