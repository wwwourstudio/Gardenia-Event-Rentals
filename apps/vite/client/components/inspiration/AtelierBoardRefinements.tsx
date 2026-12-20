import type { AtelierBoard } from "../../lib/atelier-boards";

export function AtelierBoardRefinements({ board, onChange }: { board: AtelierBoard; onChange: (update: Partial<AtelierBoard>) => void }) {
  return <details className="mb-ds-xl border border-border bg-secondary px-ds-lg">
    <summary className="type-label min-h-12 cursor-pointer py-ds-md">Refine the mood, palette & floral notes</summary>
    <p className="type-body mb-ds-lg max-w-prose text-muted-foreground">Make this draft your own. Changes return the saved design to awaiting review; they never change product records or rental quantities.</p>
    <div className="grid gap-ds-lg pb-ds-lg lg:grid-cols-2">
      <div className="ds-field"><label htmlFor="atelier-refine-mood" className="ds-field-label">Mood & atmosphere</label><textarea id="atelier-refine-mood" rows={5} maxLength={1500} value={board.moodText} onChange={event => onChange({ moodText: event.target.value })} className="ds-input type-body w-full p-ds-md" /></div>
      <div className="ds-field"><label htmlFor="atelier-refine-floral" className="ds-field-label">Floral direction</label><textarea id="atelier-refine-floral" rows={5} maxLength={2000} value={board.floral} onChange={event => onChange({ floral: event.target.value })} className="ds-input type-body w-full p-ds-md" /></div>
      <div className="ds-field"><label htmlFor="atelier-refine-materials" className="ds-field-label">Materials & texture</label><textarea id="atelier-refine-materials" rows={4} maxLength={1000} value={board.materials} onChange={event => onChange({ materials: event.target.value })} className="ds-input type-body w-full p-ds-md" /></div>
      <div className="ds-field"><label htmlFor="atelier-refine-palette" className="ds-field-label">Palette preferences & substitutions</label><textarea id="atelier-refine-palette" rows={4} maxLength={1000} value={board.paletteNote} onChange={event => onChange({ paletteNote: event.target.value })} className="ds-input type-body w-full p-ds-md" /><p className="type-caption text-muted-foreground">Describe preferred colors here, or upload a reference above and generate a fresh sampled palette.</p></div>
    </div>
  </details>;
}
