import { Link } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useJournalGuidance } from "../../lib/use-journal-guidance";
import { JournalModelNote } from "./JournalModelNote";

export function JournalReadingDesk({ onDirectionChange }: { onDirectionChange: () => void }) {
  const { mood, chooseMood, ideas } = useGardeniaEdit();
  const { status } = useJournalGuidance();
  return <section aria-labelledby="journal-reading-desk-title" className="mb-ds-xl grid items-start gap-ds-lg border-t border-foreground pt-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
    <div className="min-w-0 lg:col-span-4">
      <p className="type-caption mb-ds-sm text-muted-foreground">YOUR READING DIRECTION</p>
      <h3 id="journal-reading-desk-title" className="journal-card-title type-heading">Follow what draws you in.</h3>
      <p className="type-body mt-ds-md max-w-prose text-muted-foreground">Choose a starting point for the featured edit. Your direction carries through to Inspiration; your quote stays unchanged.</p>
      <Link to="/planner" className="type-label mt-ds-md inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><span>{`Open your planning desk · ${ideas.filter(idea => idea.kind === "story").length} saved reads`}</span><ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <div className="min-w-0 lg:col-span-7 lg:col-start-6">
      <div role="group" aria-label="Reading direction" className="grid gap-ds-sm sm:grid-cols-2">
        <button type="button" aria-pressed={mood === "romantic"} onClick={() => { chooseMood("romantic"); onDirectionChange(); }} className="ds-button ds-button-secondary min-h-12 justify-between gap-ds-sm whitespace-normal text-left aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Timeless romance{mood === "romantic" && <Check size={16} aria-hidden="true" className="shrink-0" />}</button>
        <button type="button" aria-pressed={mood === "garden"} onClick={() => { chooseMood("garden"); onDirectionChange(); }} className="ds-button ds-button-secondary min-h-12 justify-between gap-ds-sm whitespace-normal text-left aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Garden poetry{mood === "garden" && <Check size={16} aria-hidden="true" className="shrink-0" />}</button>
        <button type="button" aria-pressed={mood === "sculptural"} onClick={() => { chooseMood("sculptural"); onDirectionChange(); }} className="ds-button ds-button-secondary min-h-12 justify-between gap-ds-sm whitespace-normal text-left aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Sculpted simplicity{mood === "sculptural" && <Check size={16} aria-hidden="true" className="shrink-0" />}</button>
        <button type="button" aria-pressed={mood === "candlelit"} onClick={() => { chooseMood("candlelit"); onDirectionChange(); }} className="ds-button ds-button-secondary min-h-12 justify-between gap-ds-sm whitespace-normal text-left aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">After the last light{mood === "candlelit" && <Check size={16} aria-hidden="true" className="shrink-0" />}</button>
      </div>
      <p role="status" className="type-caption my-ds-md text-muted-foreground">{status}</p>
      <JournalModelNote />
    </div>
  </section>;
}
