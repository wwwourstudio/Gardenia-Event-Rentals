import type { ReactNode } from "react";
import { Check } from "lucide-react";

export type BriefPdfData = {
  prepared: string;
  fields: { label: string; value: string }[];
  rentals: { name: string; category: string; quantity: string }[];
  subtotal: string;
  notes: string;
  ideas: { kind: string; title: string }[];
  venueNotes: { label: string; value: string }[];
  questions: string[];
  checklist: { label: string; checked: boolean }[];
};

export type BriefPdfBlock = { key: string; section: string; node: ReactNode; keepWithNext?: boolean };

// Keep even very long notes and unbroken pasted text in printable, measurable blocks.
function textParts(value: string, limit = 360): string[] {
  if (!value) return [];
  const parts: string[] = [];
  let rest = value;
  while (rest.length > limit || (rest.match(/\n/g)?.length || 0) > 5) {
    // A note made mostly of short lines must paginate just as safely as prose.
    let lineBoundary = -1;
    let searchFrom = 0;
    for (let line = 0; line < 6; line++) {
      lineBoundary = rest.indexOf("\n", searchFrom);
      if (lineBoundary === -1) break;
      searchFrom = lineBoundary + 1;
    }
    const boundary = rest.lastIndexOf(" ", limit);
    const cut = lineBoundary >= 0 && lineBoundary < limit ? lineBoundary + 1 : boundary > limit / 2 ? boundary + 1 : limit;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) parts.push(rest);
  return parts;
}

export function buildBriefPdfBlocks(data: BriefPdfData): BriefPdfBlock[] {
  const blocks: BriefPdfBlock[] = [];
  let sectionNumber = 0;
  const heading = (section: string, description?: string) => {
    sectionNumber++;
    blocks.push({ key: `heading-${sectionNumber}`, section, keepWithNext: true, node: <div className="pb-ds-sm pt-ds-lg">
      <h2 className="type-label border-b border-primary pb-ds-sm">{`${String(sectionNumber).padStart(2, "0")} / ${section}`}</h2>
      {description && <p className="type-caption mt-ds-sm text-muted-foreground">{description}</p>}
    </div> });
  };
  blocks.push({ key: "intro", section: "Your event brief", keepWithNext: true, node: <div className="pb-ds-md pt-ds-lg">
    <p className="type-caption text-muted-foreground">THOUGHTFULLY GATHERED. READY TO SHARE.</p>
    <h1 className="type-heading mt-ds-sm">Your event brief.</h1>
    <p className="type-body mt-ds-sm text-muted-foreground">The details, the direction, and the pieces you love.</p>
    <p className="type-label mt-ds-md inline-block bg-secondary px-ds-md py-ds-sm text-secondary-foreground">PLANNING DRAFT · NOT A BOOKING</p>
  </div> });

  heading("The occasion");
  data.fields.forEach((field, index) => {
    textParts(field.value || "To be confirmed").forEach((part, partIndex) => blocks.push({
      key: `field-${index}-${partIndex}`, section: "The occasion", node: <dl className="grid grid-cols-[0.32fr_1fr] gap-ds-lg border-b border-border py-ds-sm">
        <dt className="type-caption text-muted-foreground">{partIndex ? `${field.label} (continued)` : field.label}</dt>
        <dd className="type-body whitespace-pre-wrap [overflow-wrap:anywhere]">{part}</dd>
      </dl>,
    }));
  });

  heading("Your selected pieces", "Rental selections only. Inspiration references are listed separately; nothing is reserved.");
  if (!data.rentals.length) blocks.push({ key: "no-rentals", section: "Your selected pieces", node: <p className="type-body py-ds-md text-muted-foreground">No rentals selected yet. There’s room to find the right details.</p> });
  data.rentals.forEach((rental, index) => {
    textParts(rental.name).forEach((part, partIndex) => blocks.push({ key: `rental-${index}-${partIndex}`, section: "Your selected pieces", node: <ul className="list-none">
      <li className="flex items-start justify-between gap-ds-lg border-b border-border py-ds-md">
        <div className="min-w-0 flex-1"><p className="type-body whitespace-pre-wrap [overflow-wrap:anywhere]">{part}</p>{!partIndex && <p className="type-caption mt-ds-xs text-muted-foreground [overflow-wrap:anywhere]">{rental.category}</p>}</div>
        {!partIndex && <dl className="shrink-0 text-right"><dt className="type-caption text-muted-foreground">QUANTITY</dt><dd className="type-body tabular-nums">{rental.quantity}</dd></dl>}
      </li>
    </ul> }));
  });
  if (data.rentals.length) blocks.push({ key: "subtotal", section: "Your selected pieces", node: <div className="bg-secondary p-ds-md">
    <dl className="flex justify-between gap-ds-lg"><dt className="type-body">Rental subtotal only</dt><dd className="type-body tabular-nums">{data.subtotal}</dd></dl>
    <p className="type-caption mt-ds-sm text-muted-foreground">Device-local planning amount, not a final quote. Delivery, tax, fees, availability, and payment terms require studio review.</p>
  </div> });

  if (data.ideas.length) {
    heading("Your inspiration", "Ideas to discuss, not included rentals or a commitment to a design.");
    data.ideas.forEach((idea, index) => textParts(idea.title).forEach((part, partIndex) => blocks.push({ key: `idea-${index}-${partIndex}`, section: "Your inspiration", node: <div className="border-b border-border py-ds-sm"><p className="type-caption text-muted-foreground">{idea.kind}</p><p className="type-body [overflow-wrap:anywhere]">{part}</p></div> })));
  }

  heading("Notes & wishes");
  if (data.notes.trim()) textParts(data.notes).forEach((part, index) => blocks.push({ key: `notes-${index}`, section: "Notes & wishes", node: <p className="type-body whitespace-pre-wrap pb-ds-sm [overflow-wrap:anywhere]">{part}</p> }));
  else blocks.push({ key: "empty-notes", section: "Notes & wishes", node: <div><p className="type-body py-ds-sm text-muted-foreground">Space for a few more beautiful details.</p><div aria-hidden="true" className="h-8 border-b border-border" /><div aria-hidden="true" className="h-8 border-b border-border" /></div> });

  heading("Before you book", "Your venue checklist. Checked items reflect your own notes, not studio verification.");
  data.checklist.forEach((item, index) => blocks.push({ key: `check-${index}`, section: "Before you book", node: <ul className="list-none"><li className="flex items-center gap-ds-md border-b border-border py-ds-sm">
    <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center border border-input">{item.checked && <Check size={14} />}</span>
    <span className="type-body flex-1">{item.label}</span><span className="type-caption text-muted-foreground">{item.checked ? "Done" : "To do"}</span>
  </li></ul> }));
  if (data.venueNotes.length) {
    heading("Venue notes", "Customer-provided preferences. Confirm directly with your venue and the studio.");
    data.venueNotes.forEach((note, index) => blocks.push({ key: `venue-${index}`, section: "Venue notes", node: <dl className="grid grid-cols-2 gap-ds-md border-b border-border py-ds-sm"><dt className="type-caption text-muted-foreground">{note.label}</dt><dd className="type-body">{note.value}</dd></dl> }));
  }
  heading("Questions for the studio");
  data.questions.forEach((question, index) => textParts(question).forEach((part, partIndex) => blocks.push({ key: `question-${index}-${partIndex}`, section: "Questions for the studio", node: <ul className="list-none"><li className="flex gap-ds-md py-ds-sm"><span className="type-caption shrink-0 text-muted-foreground">{`${String(index + 1).padStart(2, "0")}.`}</span><p className="type-body [overflow-wrap:anywhere]">{part}</p></li></ul> })));
  blocks.push({ key: "handoff", section: "Your next step", node: <section className="mt-ds-lg border border-border bg-secondary p-ds-lg">
    <h2 className="type-heading">Let’s make it yours.</h2>
    <p className="type-body mt-ds-sm">Share this brief with your planner or Gardenia when you’re ready. Downloading does not send an inquiry, submit a quote, or reserve any pieces.</p>
    <p className="type-caption mt-ds-md text-muted-foreground">The studio must confirm stock, pricing, venue suitability, delivery eligibility, and all final terms.</p>
  </section> });
  return blocks;
}

export function BriefPdfDocument({ pages, prepared, logo }: { pages: BriefPdfBlock[][]; prepared: string; logo?: string }) {
  return <div className="font-body text-foreground">
    {pages.map((blocks, pageIndex) => <article key={pageIndex} data-brief-page className="brief-pdf-paper bg-background p-ds-lg text-foreground" style={{ width: 794, height: 1123, boxSizing: "border-box" }}>
      <div className="flex h-full flex-col border border-border p-ds-lg">
        <header className="flex shrink-0 items-center justify-between gap-ds-lg border-b border-border pb-ds-md">
          <div>{logo ? <img src={logo} alt="Gardenia Event Decor" width={120} height={66} className="h-auto w-28 object-contain" /> : <p className="type-heading">Gardenia</p>}<p className="type-caption mt-ds-xs text-muted-foreground">EVENT DECOR & CELEBRATIONS</p></div>
          <div className="text-right"><p className="type-label">YOUR PERSONAL PLANNING BRIEF</p><p className="type-caption mt-ds-xs text-muted-foreground">{`Prepared ${prepared}`}</p><p className="type-caption mt-ds-xs text-muted-foreground">{pageIndex ? `${blocks[0]?.section || "Your plan"} · continued` : "The Gardenia Compass"}</p></div>
        </header>
        <div data-brief-content className="min-h-0 flex-1 py-ds-sm">
          {blocks.map((block, index) => <div key={block.key} data-brief-block={index} className="flow-root">{block.node}</div>)}
        </div>
        <footer className="mt-ds-md shrink-0 border-t border-border pt-ds-md">
          <div className="flex items-center justify-between gap-ds-md"><p className="type-label">GARDENIA EVENT DECOR</p><p className="type-caption text-muted-foreground">{`${pageIndex + 1} / ${pages.length}`}</p></div>
          <p className="type-caption mt-ds-xs text-muted-foreground"><a href="mailto:gardeniaeventdecor@gmail.com">gardeniaeventdecor@gmail.com</a><span aria-hidden="true"> · </span><a href="tel:+14699955226">(469) 995-5226</a></p>
          <p className="type-caption text-muted-foreground">Planning draft only. Not sent, quoted, or reserved.</p>
        </footer>
      </div>
    </article>)}
  </div>;
}
