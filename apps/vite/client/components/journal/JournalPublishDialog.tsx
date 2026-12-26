import { useState } from "react";
import { CalendarDays, Check, CircleAlert } from "lucide-react";
import { type JournalPost, wordCount } from "../../lib/journal-types";
import { needsEditorialApproval, editorialApprovalSignature, canPublishPreparedArticle } from "../../lib/editorial-review";
import { JournalDialog } from "./JournalDialog";

function localDate(value: string) {
  const stamp = Date.parse(value);
  if (!Number.isFinite(stamp)) return "";
  return new Date(stamp - new Date(stamp).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function JournalPublishDialog({ post, errors, saveError, onClose, onPublish }: { post: JournalPost; errors: string[]; saveError?: string; onClose: () => void; onPublish: (date: string) => void }) {
  const [when, setWhen] = useState(post.status === "scheduled" ? "later" : "now"); const [date, setDate] = useState(localDate(post.scheduledAt)); const [issue, setIssue] = useState("");
  const editorial = needsEditorialApproval(post);
  const signature = editorialApprovalSignature(post);
  const [reviewedSignature, setReviewedSignature] = useState<string | null>(null);
  const reviewed = editorial && canPublishPreparedArticle(post, reviewedSignature);
  return <JournalDialog title="One last look" onClose={onClose} actions={<>
    <button type="button" onClick={onClose} className="ds-button ds-button-secondary min-h-12">Back to writing</button>
    <button type="button" disabled={errors.length > 0 || (editorial && !reviewed)} onClick={() => { if (!canPublishPreparedArticle(post, reviewedSignature)) return; if (when === "later" && (!Number.isFinite(Date.parse(date)) || Date.parse(date) <= Date.now())) { setIssue("Choose a valid future date and time."); document.getElementById("journal-publish-date")?.focus(); return; } onPublish(when === "later" ? new Date(date).toISOString() : ""); }} className="ds-button ds-button-primary min-h-12">{when === "later" ? "Schedule locally" : post.published ? "Publish update locally" : "Publish locally"}</button>
  </>}><div className="space-y-ds-lg p-ds-lg sm:p-ds-xl"><div><span className="type-caption text-muted-foreground">READY FOR THE JOURNAL</span><h3 className="type-body mt-ds-md font-semibold">{post.title || "Untitled story"}</h3><p className="type-body mt-ds-sm text-muted-foreground">Publishing updates the Journal in this browser only. It does not deploy this story for other visitors.</p></div>
    <ul className="space-y-ds-md border-y border-border py-ds-lg"><li className="type-label flex items-center gap-ds-sm"><Check size={16} aria-hidden="true" /><span>{`${wordCount(post.content)} words · ${post.category}`}</span></li><li className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Check size={16} aria-hidden="true" /><span>{post.cover ? "Featured image included" : "No featured image — optional"}</span></li><li className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Check size={16} aria-hidden="true" /><span>{post.excerpt ? "Excerpt ready" : "Consider adding an excerpt for your story card"}</span></li></ul>
    {editorial && <label className="type-body flex items-start gap-ds-sm border border-border p-ds-md"><input type="checkbox" className="mt-ds-xs size-5 shrink-0 accent-primary" checked={reviewed} onChange={event => setReviewedSignature(event.target.checked ? signature : null)} /><span>I reviewed this exact article, its factual claims, source image permissions and alternative text. I approve the version for local publishing.</span></label>}
    <fieldset className="ds-radio-group"><legend className="type-label mb-ds-md">Publish timing</legend><label className="ds-radio min-h-11"><input type="radio" name="journal-timing" checked={when === "now"} onChange={() => setWhen("now")} />Publish now in this browser</label><label className="ds-radio min-h-11"><input type="radio" name="journal-timing" checked={when === "later"} onChange={() => setWhen("later")} />Schedule for later</label></fieldset>
    {when === "later" && <label className="ds-field"><span className="ds-field-label inline-flex items-center gap-ds-sm"><CalendarDays size={16} aria-hidden="true" />Date and time (your local time)</span><input id="journal-publish-date" type="datetime-local" aria-invalid={!!issue} aria-describedby="journal-schedule-hint" className="ds-input min-h-12 w-full min-w-0" value={date} onChange={event => { setDate(event.target.value); setIssue(""); }} /><span id="journal-schedule-hint" className="type-caption text-muted-foreground">This schedules the version you review now. Later draft edits stay private until you reschedule. The app must be open after the chosen time; no background publishing service is connected.</span></label>}
    {(errors.length > 0 || issue || saveError) && <div role="alert" className="border border-destructive/40 bg-background p-ds-md"><h4 className="type-label mb-ds-sm flex items-center gap-ds-sm text-destructive"><CircleAlert size={16} />A few details need attention</h4><ul className="list-disc space-y-ds-xs pl-ds-lg">{errors.map((error, index) => <li key={error} className="type-caption text-destructive">{error}</li>)}{issue && <li className="type-caption text-destructive">{issue}</li>}{saveError && <li className="type-caption text-destructive">{saveError}</li>}</ul></div>}
  </div></JournalDialog>;
}
