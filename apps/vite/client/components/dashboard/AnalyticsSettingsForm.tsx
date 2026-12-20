import { useState, type FormEvent } from "react";
import { configureAnalytics, siteConfigKey, type SiteConfig } from "../../lib/site-analytics";
import { useDashboardForm } from "../../lib/use-dashboard-form";
import { DashboardFieldError, DashboardFormFeedback } from "./DashboardFormFeedback";

export function AnalyticsSettingsForm({ settings, onSaved }: { settings: SiteConfig; onSaved: (value: SiteConfig) => void }) {
  const [draft, setDraft] = useState(settings);
  const form = useDashboardForm();
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (form.pending) return;
    let siteUrl = ""; let urlError = "";
    if (draft.siteUrl.trim()) {
      try { const url = new URL(draft.siteUrl.trim()); if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) throw new Error(); siteUrl = url.href.replace(/\/$/, ""); }
      catch { urlError = "Enter a public HTTPS production URL without query strings, fragments or credentials."; }
    }
    const measurementId = draft.measurementId.trim().toUpperCase();
    if (!form.validate({ "ga-id": measurementId && !/^G-[A-Z0-9]+$/.test(measurementId) ? "Enter a GA4 measurement ID beginning with G-, or leave it blank to disconnect." : "", "site-url": urlError })) return;
    const next = { measurementId, siteUrl };
    await form.run(() => { localStorage.setItem(siteConfigKey, JSON.stringify(next)); configureAnalytics(); setDraft(next); onSaved(next); }, "Browser test settings saved. Tracking still requires visitor consent; production-wide settings must be included in the deployed app.");
  };
  return <form noValidate onSubmit={save} onChangeCapture={form.editing} aria-busy={form.pending} className="mt-ds-xl space-y-ds-lg">
    <DashboardFormFeedback form={form} />
    <fieldset disabled={form.pending} className="space-y-ds-lg"><legend className="sr-only">Analytics and production URL settings</legend>
      <div className="ds-field"><label className="ds-field-label" htmlFor="ga-id">GA4 measurement ID (optional)</label><input id="ga-id" placeholder="G-XXXXXXXXXX" autoComplete="off" spellCheck={false} className="ds-input min-h-12" value={draft.measurementId} onChange={event => setDraft({ ...draft, measurementId: event.target.value.toUpperCase() })} {...form.field("ga-id", "ga-id-help")} /><p id="ga-id-help" className="type-caption text-muted-foreground">Leave blank to disconnect Google Analytics on this browser.</p><DashboardFieldError id="ga-id" errors={form.errors} /></div>
      <div className="ds-field"><label className="ds-field-label" htmlFor="site-url">Confirmed production site URL (optional)</label><input id="site-url" type="url" placeholder="https://your-published-domain.com" className="ds-input min-h-12" value={draft.siteUrl} onChange={event => setDraft({ ...draft, siteUrl: event.target.value })} {...form.field("site-url", "site-url-help")} /><p id="site-url-help" className="type-caption text-muted-foreground">Save this URL before downloading the sitemap.</p><DashboardFieldError id="site-url" errors={form.errors} /></div>
    </fieldset>
    <div className="flex flex-wrap gap-ds-sm"><button disabled={!dirty || form.pending} className="ds-button ds-button-primary min-h-12">{form.pending ? "Saving settings…" : "Save browser test settings"}</button><button type="button" disabled={!dirty || form.pending} onClick={() => { setDraft(settings); form.reset(); }} className="ds-button ds-button-secondary min-h-12">Discard changes</button></div>
    <p role="status" className="type-caption text-muted-foreground">{dirty ? "Unsaved changes · sitemap uses the last saved URL" : "No unsaved changes"}</p>
  </form>;
}
