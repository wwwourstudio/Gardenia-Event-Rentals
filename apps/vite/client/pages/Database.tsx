import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Check, Cloud, Copy, Database as DatabaseIcon, ExternalLink, LockKeyhole, LogOut } from "lucide-react";
import { useStudio } from "../lib/studio-store";
import { emptyCloudConfig } from "../lib/studio-data";
import { useDashboardForm } from "../lib/use-dashboard-form";
import { DashboardFieldError, DashboardFormFeedback } from "../components/dashboard/DashboardFormFeedback";
import { CustomerAccessSetup } from "../components/dashboard/CustomerAccessSetup";
import { useUnsavedWork } from "../lib/use-unsaved-work";

export default function Database() {
  const studio = useStudio();
  const [draft, setDraft] = useState(studio.config ?? emptyCloudConfig);
  const [editing, setEditing] = useState(!studio.config);
  const form = useDashboardForm();
  const connection = useDashboardForm();
  const dirty = JSON.stringify(draft) !== JSON.stringify(studio.config ?? emptyCloudConfig);
  const busy = form.pending || connection.pending;
  const rules = `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /owners/{ownerId}/{collectionName}/{recordId} {\n      allow read, write: if request.auth != null\n        && request.auth.uid == '${studio.user?.uid ?? "REPLACE_WITH_OWNER_UID_AFTER_SIGN_IN"}'\n        && ownerId == request.auth.uid\n        && request.auth.token.email_verified == true\n        && collectionName in ['clients', 'messages'];\n    }\n  }\n}`;
  useUnsavedWork(dirty, "Leave Data & access and discard the unsaved public configuration? Choose Cancel to return and save it first.");
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (busy) return;
    const next = { apiKey: draft.apiKey.trim(), authDomain: draft.authDomain.trim(), projectId: draft.projectId.trim(), appId: draft.appId.trim() };
    if (!form.validate({
      "firebase-project": !/^[a-z][a-z0-9-]{3,28}[a-z0-9]$/.test(next.projectId) ? "Copy the 6–30 character Project ID from Firebase web app settings." : "",
      "firebase-key": !/^[A-Za-z0-9_-]{20,}$/.test(next.apiKey) ? "Enter the public Firebase web API key, not a private or service-account key." : "",
      "firebase-domain": !/^[a-z0-9-]+\.firebaseapp\.com$/.test(next.authDomain) ? "Enter the auth domain, such as your-project.firebaseapp.com, without https://." : "",
      "firebase-app": !/^1:\d+:web:[a-zA-Z0-9]+$/.test(next.appId) ? "Copy the web App ID in the format 1:…:web:… from Firebase." : "",
    })) return;
    await form.run(() => { studio.configure(next); setDraft(next); setEditing(false); }, "Public configuration saved on this browser. This does not verify database access. Sign in and publish the owner-only Firestore rules before adding real data.");
  };
  const discard = () => { if (busy || dirty && !window.confirm("Discard the unsaved Firebase configuration changes?")) return; setDraft(studio.config ?? emptyCloudConfig); setEditing(!studio.config); form.reset(); };
  const disconnect = async () => {
    if (busy || !window.confirm("Disconnect this browser? Cloud records stay in Firebase. Device-local mode is not private; do not use it for sensitive client data.")) return;
    await connection.run(async () => { await studio.logout(); studio.configure(null); setDraft(emptyCloudConfig); setEditing(true); form.reset(); }, "Disconnected on this browser. Cloud records have not been deleted.");
  };
  return <main className="owner-page owner-data-page min-h-screen bg-background p-ds-lg lg:p-ds-2xl">
    <p className="type-caption mb-ds-sm text-muted-foreground">STUDIO SETTINGS / STORAGE & SECURITY</p>
    <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg"><div><h1 className="owner-page-title">Data & access</h1><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">Connect a Google Firebase database for private client records and correspondence, protected by Firebase Authentication and owner-only access rules.</p></div><span className="type-caption flex items-center gap-ds-sm border border-border bg-secondary px-ds-lg py-ds-md"><Cloud size={17} aria-hidden="true" /><span>{studio.user && !studio.error ? "Signed in · check rules before real data" : studio.config ? "Configured · connection required" : "Not connected · device-local mode"}</span></span></header>
    <div className="mt-ds-xl space-y-ds-md"><DashboardFormFeedback form={form} /><DashboardFormFeedback form={connection} />{studio.error && <p role="alert" className="type-body border border-destructive p-ds-lg text-destructive">{studio.error}</p>}</div>
    <div className="owner-data-grid mt-ds-xl grid items-start gap-ds-xl xl:grid-cols-[1.15fr_1fr]">
      <div className="space-y-ds-xl">
        <section className="border border-border p-ds-xl"><h2 className="type-label flex items-center gap-ds-md"><DatabaseIcon size={19} aria-hidden="true" />01 / Public Firebase configuration</h2><p className="type-body mt-ds-md text-muted-foreground">In Firebase Console, register a web app and copy its four public config values. These identify the project; they are not administrator credentials. All four fields are required.</p>
          {editing ? <form noValidate onSubmit={save} onChangeCapture={form.editing} aria-busy={form.pending} className="mt-ds-xl space-y-ds-lg">
            <fieldset disabled={busy} className="grid gap-ds-lg"><legend className="sr-only">Public Firebase web app configuration</legend>
              <div className="ds-field"><label className="ds-field-label" htmlFor="firebase-project">Project ID *</label><input id="firebase-project" required maxLength={30} autoComplete="off" spellCheck={false} className="ds-input min-h-12" placeholder="your-firebase-project" value={draft.projectId} onChange={event => setDraft({ ...draft, projectId: event.target.value })} {...form.field("firebase-project")} /><DashboardFieldError id="firebase-project" errors={form.errors} /></div>
              <div className="ds-field"><label className="ds-field-label" htmlFor="firebase-key">Public web API key *</label><input id="firebase-key" required autoComplete="off" spellCheck={false} className="ds-input min-h-12" placeholder="Public Firebase web API key only" value={draft.apiKey} onChange={event => setDraft({ ...draft, apiKey: event.target.value })} {...form.field("firebase-key")} /><DashboardFieldError id="firebase-key" errors={form.errors} /></div>
              <div className="ds-field"><label className="ds-field-label" htmlFor="firebase-domain">Auth domain *</label><input id="firebase-domain" required autoComplete="off" spellCheck={false} className="ds-input min-h-12" placeholder="your-project.firebaseapp.com" value={draft.authDomain} onChange={event => setDraft({ ...draft, authDomain: event.target.value })} {...form.field("firebase-domain")} /><DashboardFieldError id="firebase-domain" errors={form.errors} /></div>
              <div className="ds-field"><label className="ds-field-label" htmlFor="firebase-app">App ID *</label><input id="firebase-app" required autoComplete="off" spellCheck={false} className="ds-input min-h-12" placeholder="1:…:web:…" value={draft.appId} onChange={event => setDraft({ ...draft, appId: event.target.value })} {...form.field("firebase-app")} /><DashboardFieldError id="firebase-app" errors={form.errors} /></div>
            </fieldset>
            <div className="flex flex-wrap gap-ds-sm"><button disabled={busy || !dirty} className="ds-button ds-button-primary min-h-12">{form.pending ? "Saving configuration…" : "Save public configuration"}</button><button type="button" onClick={discard} disabled={busy || !dirty && !studio.config} className="ds-button ds-button-secondary min-h-12">Discard changes</button></div><p className="type-caption text-muted-foreground" role="status">{dirty ? "Unsaved configuration changes" : "No unsaved changes"}</p>
          </form> : <div className="mt-ds-xl border border-border bg-secondary p-ds-lg"><p className="type-label">{studio.config?.projectId}</p><p className="type-caption mt-ds-sm text-muted-foreground">{studio.config?.authDomain}</p><button disabled={busy} className="ds-button ds-button-secondary mt-ds-lg min-h-11" onClick={() => { setDraft(studio.config ?? emptyCloudConfig); setEditing(true); form.reset(); }}>Edit configuration</button></div>}
        </section>
        <section className="border border-border p-ds-xl"><h2 className="type-label flex items-center gap-ds-md"><LockKeyhole size={19} aria-hidden="true" />02 / Sign in as the studio owner</h2><p className="type-body mt-ds-md text-muted-foreground">Enable Google in Firebase Authentication. Add this app’s domain to Authentication → Settings → Authorized domains:</p><code className="type-body mt-ds-md block break-all border border-border bg-secondary p-ds-md">{window.location.hostname}</code>
          {studio.user ? <div className="mt-ds-xl"><p className="type-label">{studio.user.email}</p><p className="type-caption mt-ds-sm break-all text-muted-foreground">{studio.user.uid}</p><Link to="/dashboard/connections" className="ds-button ds-button-secondary mt-ds-md min-h-12">Manage connected account</Link></div> : <Link to="/dashboard/connections" onClick={event => { if (dirty) { event.preventDefault(); form.validate({ "firebase-project": "Save or discard your configuration draft before opening Connections." }); } }} className="ds-button ds-button-primary mt-ds-xl min-h-12">Open Google connection</Link>}
          <p className="type-caption mt-ds-lg text-muted-foreground">{dirty ? "Save or discard the configuration draft before signing in." : !studio.config ? "Save the public configuration to enable sign-in." : "This authenticates your Firebase workspace. It does not grant Gmail or Google Sheets access."}</p>
        </section>
      </div>
      <div className="space-y-ds-xl">
        <CustomerAccessSetup />
        <section className="border border-border p-ds-xl"><h2 className="type-label">03 / Lock down the database</h2><p className="type-body mt-ds-md text-muted-foreground">Create Cloud Firestore in production mode. After signing in above, publish these rules in Firestore → Rules. Only your account can access its client and message collections; all other access is denied.</p><pre className="mt-ds-lg overflow-x-auto border border-border bg-secondary p-ds-lg"><code className="type-caption">{rules}</code></pre><button className="ds-button ds-button-secondary mt-ds-md min-h-11 gap-ds-sm" disabled={!studio.user || busy} onClick={() => void connection.run(async () => { if (!navigator.clipboard) throw new Error("Copy is unavailable. Select the rules above manually."); await navigator.clipboard.writeText(rules); }, "Owner-only rules copied. Publish them in Firestore, then return here.")}><Copy size={16} aria-hidden="true" />Copy owner-specific rules</button><p className="type-caption mt-ds-md text-destructive">Never disable access rules or use test mode to fix a permission error. Do not enter real client information until the rules are published and tested.</p></section>
        <section className="border border-border bg-secondary p-ds-xl"><h2 className="type-label flex items-center gap-ds-sm"><Check size={18} aria-hidden="true" />What syncs — and what doesn’t</h2><ul className="type-body mt-ds-lg space-y-ds-md text-muted-foreground"><li>Clients and email drafts sync across browsers signed in to this Firebase project and owner account.</li><li>Local example data is never automatically uploaded. Import real reservation contacts from the client book.</li><li>Public inquiries use the configured hosted form service, not your private database.</li><li>Rental products, reservations and payment settings remain device-local. This is not a live booking backend.</li><li>Email sending happens in Gmail or your email app, not in Firestore.</li></ul><div className="mt-ds-xl flex flex-wrap gap-ds-md"><Link className="ds-button ds-button-primary min-h-12" to="/dashboard/clients">Open client book</Link><a className="ds-button ds-button-secondary min-h-12 gap-ds-sm" href="https://console.firebase.google.com/" target="_blank" rel="noreferrer">Firebase Console <ExternalLink size={15} aria-hidden="true" /></a></div></section>
        {studio.config && <button disabled={busy || dirty} className="type-caption min-h-11 underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => void disconnect()}>Disconnect this browser and return to local mode</button>}
      </div>
    </div>
  </main>;
}
