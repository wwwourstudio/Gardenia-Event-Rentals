import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useAtelierActivity } from "../../lib/atelier-boards";

export function AtelierActivityMetrics({ showLink = true }: { showLink?: boolean }) {
  const { boards, briefs, error } = useAtelierActivity();
  const submitted = briefs.filter(brief => brief.status === "accepted");
  const categories = new Map<string, number>();
  submitted.forEach(brief => new Set(brief.board.picks.filter(pick => pick.selected).map(pick => pick.category)).forEach(category => categories.set(category, (categories.get(category) || 0) + 1)));
  const top = [...categories].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const approved = boards.filter(board => board.review === "approved").length;
  const pending = boards.filter(board => board.review === "pending").length;
  const changes = boards.filter(board => board.review === "changes").length;
  return <section aria-labelledby="atelier-activity-title" className="border border-border bg-card">
    <header className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border p-ds-lg">
      <div><p className="type-caption text-muted-foreground">ATELIER / ALL RECORDED ACTIVITY</p><h2 id="atelier-activity-title" className="workspace-section-title mt-ds-sm">From inspiration to inquiry</h2></div>
      {showLink && <Link to="/dashboard/atelier" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Review ATELIER<ArrowUpRight size={15} aria-hidden="true" /></Link>}
    </header>
    {error ? <p role="alert" className="type-body p-ds-lg text-destructive">{error}</p> : <dl className="grid divide-y divide-border sm:grid-cols-2 xl:grid-cols-4 xl:divide-y-0">
      <div className="p-ds-lg"><dt className="type-label text-muted-foreground">Saved boards</dt><dd className="owner-metric mt-ds-md tabular-nums">{boards.length}</dd><dd className="type-caption mt-ds-sm text-muted-foreground">Unique saved boards · not visits</dd></div>
      <div className="p-ds-lg"><dt className="type-label text-muted-foreground">Submitted briefs</dt><dd className="owner-metric mt-ds-md tabular-nums">{submitted.length}</dd><dd className="type-caption mt-ds-sm text-muted-foreground">Hosted form service accepted</dd></div>
      <div className="min-w-0 p-ds-lg"><dt className="type-label text-muted-foreground">Top requested category</dt><dd className="type-label mt-ds-md break-words">{top?.[0] || "No submitted requests yet"}</dd><dd className="type-caption mt-ds-sm text-muted-foreground">{top ? `${top[1]} submitted ${top[1] === 1 ? "brief" : "briefs"} · one count per category per brief` : "Selected references in accepted briefs only"}</dd></div>
      <div className="p-ds-lg"><dt className="type-label text-muted-foreground">JEPA design approval</dt><dd className="owner-metric mt-ds-md tabular-nums">{`${approved} / ${boards.length}`}</dd><dd className="type-caption mt-ds-sm text-muted-foreground">{`${pending} awaiting review · ${changes} need refinement`}</dd></div>
    </dl>}
    <p className="type-caption border-t border-border bg-secondary px-ds-lg py-ds-md text-muted-foreground">Device-local prototype · visitor-wide analytics not connected. Counts cover this browser only. Email drafts and unconfirmed sends are excluded from submissions; no bookings or model validation are implied.</p>
  </section>;
}
