import { Link } from "react-router-dom";
import { ArrowUpRight, Globe2 } from "lucide-react";
import { usePublicWebsite } from "../../lib/public-website";

export function StudioWebsiteStatus() {
  const { release, loading, error } = usePublicWebsite();
  return <aside aria-label="Studio and website connection" className="owner-website-status flex flex-wrap items-center justify-between gap-x-ds-lg gap-y-ds-xs border-b border-border bg-secondary px-ds-md py-ds-xs lg:px-ds-xl">
    <p role={error ? "alert" : "status"} className="type-caption flex min-w-0 items-center gap-ds-sm text-secondary-foreground"><Globe2 size={16} className="shrink-0" aria-hidden="true" /><span>{loading ? "Website content: checking…" : error ? "Website content needs attention · preview available" : release ? `Release ${new Date(release.releasedAt).toLocaleDateString()} · new edits are preview-only` : "Browser preview only · shared release not deployed"}</span></p>
    <Link to="/dashboard/website" className="type-label inline-flex min-h-11 shrink-0 items-center gap-ds-sm underline underline-offset-4"><span className="md:hidden">Publishing</span><span className="hidden md:inline">Website & publishing</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
  </aside>;
}
