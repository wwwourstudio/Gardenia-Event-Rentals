import { editMoods } from "../../lib/gardenia-matching";
import { atelierReviewLabels, type AtelierBoard } from "../../lib/atelier-boards";

export function AtelierBoardContents({ board, studio = false }: { board: AtelierBoard; studio?: boolean }) {
  return <div className="space-y-ds-xl">
    <div className="grid gap-ds-xl lg:grid-cols-2">
      <section>
        <p className="type-label text-muted-foreground">THE MOOD</p>
        <h3 className={studio ? "workspace-section-title mt-ds-sm" : "type-heading atelier-panel-heading mt-ds-sm"}>{editMoods[board.mood].title}</h3>
        <p className="type-body mt-ds-md max-w-prose text-muted-foreground">{board.moodText}</p>
        <p className="type-label mt-ds-lg">Materials & texture</p>
        <p className="type-body mt-ds-sm text-muted-foreground">{board.materials}</p>
      </section>
      <section className="border border-border bg-secondary p-ds-lg">
        <h3 className={studio ? "workspace-section-title" : "type-heading atelier-card-heading"}>A considered palette.</h3>
        <ul aria-label="Board palette" className="mt-ds-lg grid grid-cols-3 gap-ds-md">
          {board.palette.map((tone, index) => <li key={`${tone.name}-${index}`} data-tone-index={index} className="min-w-0"><div aria-hidden="true" className="aspect-square border border-input" style={{ backgroundColor: tone.color }} /><p className="type-caption mt-ds-sm break-words">{tone.name}</p></li>)}
        </ul>
        <p className="type-caption mt-ds-md text-muted-foreground">{board.paletteNote}</p>
      </section>
    </div>
    <section className="border-y border-border py-ds-lg">
      <p className="type-label text-muted-foreground">FLORAL DIRECTION / PROPOSED, NOT INCLUDED</p>
      <h3 className={studio ? "workspace-section-title mt-ds-sm" : "type-heading atelier-card-heading mt-ds-sm"}>Flowers with intention.</h3>
      <p className="type-body mt-ds-md max-w-prose text-muted-foreground">{board.floral}</p>
    </section>
    <details className="border-b border-border pb-ds-md">
      <summary className="type-label min-h-12 cursor-pointer py-ds-md">Event notes & saved inspiration</summary>
      <dl className="space-y-ds-lg pb-ds-lg"><div><dt className="type-label">Planning budget</dt><dd className="type-body mt-ds-sm text-muted-foreground">{board.event.budget || "Guidance requested"}</dd></div><div><dt className="type-label">Event notes at generation</dt><dd className="type-body mt-ds-sm whitespace-pre-wrap text-muted-foreground">{board.event.notes || "No additional notes shared."}</dd></div></dl>
      {board.references.length > 0 ? <ul className="list-inside list-disc space-y-ds-sm pb-ds-lg">{board.references.map((idea, index) => <li key={`${idea.kind}-${idea.id}`} className="type-body text-muted-foreground">{idea.title}</li>)}</ul> : <p className="type-body pb-ds-lg text-muted-foreground">No gallery or Journal references attached to this snapshot.</p>}
    </details>
    <section>
      <h3 className={studio ? "workspace-section-title" : "type-heading atelier-card-heading"}>The next considered steps.</h3>
      <ol className="mt-ds-lg grid list-inside list-decimal gap-ds-lg lg:grid-cols-2">
        {board.nextSteps.map((step, index) => <li key={step} data-step-index={index} className="type-body border-t border-border pt-ds-md text-muted-foreground">{step}</li>)}
      </ol>
    </section>
    <p className="type-caption border-t border-border pt-ds-md text-muted-foreground">{`${atelierReviewLabels[board.review]}${board.reviewNote ? ` · ${board.reviewNote}` : ""}. Design approval does not confirm rental availability, pricing, delivery or a booking.`}</p>
  </div>;
}
