import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { AtelierActivityMetrics } from "../components/dashboard/AtelierActivityMetrics";
import { AtelierBoardReview } from "../components/dashboard/AtelierBoardReview";
import { AtelierInquiryActivity } from "../components/dashboard/AtelierInquiryActivity";

export default function StudioAtelier() {
  return <main className="owner-page min-h-screen bg-background text-foreground">
    <div className="flex min-w-0 flex-col gap-ds-xl">
      <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg">
        <div><p className="type-label text-muted-foreground">ATELIER / ACTIVITY & DESIGN REVIEW</p><h1 className="owner-page-title mt-ds-md">A clearer picture of the brief</h1><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Review saved design boards, follow inquiry handoffs and see which rental categories clients are asking the studio to explore.</p></div>
        <Link to="/inspiration" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Open public ATELIER<ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>
      <AtelierActivityMetrics showLink={false} />
      <AtelierBoardReview />
      <AtelierInquiryActivity />
      <p className="type-caption border-t border-border pt-ds-lg text-muted-foreground">JEPA Prototype guidance · design approvals are local owner decisions, not model validation. This browser stores the boards; a shared client account, cross-device board sync and sitewide analytics are not connected.</p>
    </div>
  </main>;
}
