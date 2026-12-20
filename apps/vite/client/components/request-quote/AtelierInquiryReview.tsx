import { Link } from "react-router-dom";
import { atelierBoardText } from "../../lib/atelier-boards";
import { editMoods } from "../../lib/gardenia-matching";
import type { QuoteRequestController } from "./useQuoteRequest";

export function AtelierInquiryReview({ controller }: { controller: QuoteRequestController }) {
  const board = controller.atelierBoard;
  if (!board) return null;
  const selected = board.picks.filter(pick => pick.selected);
  return <section aria-labelledby="rq-atelier-title" className="border border-border bg-secondary p-ds-lg">
    <p className="type-label text-muted-foreground">YOUR ATTACHED DESIGN SNAPSHOT</p>
    <h4 id="rq-atelier-title" className="type-heading mt-ds-sm">{board.title}</h4>
    <p className="type-label mt-ds-lg">{editMoods[board.mood].title}</p>
    <p className="type-body mt-ds-sm text-muted-foreground">{board.moodText}</p>
    <dl className="mt-ds-lg space-y-ds-lg">
      <div><dt className="type-label">Palette</dt><dd className="type-body mt-ds-sm">{board.palette.map(tone => tone.name).join(" · ")}</dd></div>
      <div><dt className="type-label">Floral direction</dt><dd className="type-body mt-ds-sm text-muted-foreground">{board.floral}</dd></div>
      <div><dt className="type-label">Rental references · no quantities or charges</dt><dd className="mt-ds-sm">{selected.length ? <ul className="list-inside list-disc space-y-ds-sm">{selected.map((pick, index) => <li key={pick.id} className="type-body">{`${pick.name} · ${pick.category}`}</li>)}</ul> : <p className="type-body text-muted-foreground">No rental references selected. Ask the studio for recommendations.</p>}</dd></div>
    </dl>
    <details className="mt-ds-lg border-y border-border"><summary className="type-label min-h-12 cursor-pointer py-ds-md">Review all board details & next steps</summary><p className="type-body whitespace-pre-wrap break-words pb-ds-lg text-muted-foreground">{atelierBoardText(board)}</p></details>
    <p className="type-caption mt-ds-md text-muted-foreground">The event details and notes in this inquiry take precedence over the earlier board snapshot. JEPA Prototype guidance is not a booking or an availability check.</p>
    <div className="mt-ds-md flex flex-wrap items-center gap-ds-lg"><Link to="/inspiration#atelier-design-board" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Return to saved boards</Link><button type="button" disabled={controller.sending || !!controller.result} onClick={controller.detachAtelierBoard} className="type-label min-h-11 underline underline-offset-4 disabled:opacity-50">Remove board from inquiry</button></div>
  </section>;
}
