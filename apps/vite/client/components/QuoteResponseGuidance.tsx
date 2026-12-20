import { ArrowUpRight, Clock3 } from "lucide-react";
import { contactEmail } from "../lib/gardenia-editorial";
import { displayDate } from "../lib/rental-store";

export function QuoteResponseGuidance({ reference, email, sent, eventDate }: { reference: string; email: string; sent: boolean; eventDate?: string }) {
  const followUpLink = `mailto:${contactEmail}?subject=${encodeURIComponent(`My Gardenia quote · ${reference}`)}&body=${encodeURIComponent(`Hello Gardenia,\n\nI’d love to follow up on my quote request ${reference}.\nEvent date: ${eventDate ? displayDate(eventDate) : "Still deciding"}\nReply email: ${email}\n\nMy question or update: \n\nThank you!`)}`;

  return <aside aria-label="Reply timing and support" className="mt-ds-xl border-l-2 border-border bg-secondary/60 p-ds-lg">
    <div className="flex items-start gap-ds-md">
      <Clock3 size={20} strokeWidth={1.2} aria-hidden="true" className="mt-ds-xs shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <h4 className="type-label text-foreground">What happens next</h4>
        <p className="type-body mt-ds-sm text-pretty text-muted-foreground">Once received, your request gives Gardenia a first glimpse of your celebration. We’ll review the details with care. Reply times vary; please call if your date is approaching.</p>
        <p className="type-body mt-ds-md break-words text-pretty text-muted-foreground">{sent ? `Look out for a personal reply at ${email}, and check your spam folder too.` : `One last step: press Send in your email app, then look out for a reply at ${email}.`}</p>
        <a href={followUpLink} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Follow up <ArrowUpRight size={16} aria-hidden="true" className="shrink-0" /></a>
        <p className="type-caption mt-ds-sm text-muted-foreground">Your reference is included. Review and send from your email app.</p>
      </div>
    </div>
  </aside>;
}
