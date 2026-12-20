import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Bookmark, Check } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods, moodFromText } from "../../lib/gardenia-matching";
import { journalMetadata } from "../../lib/journal-metadata";
import type { PostContent } from "../../lib/journal-types";

export function JournalStoryActions({ story }: { story: PostContent }) {
  const { ideas, keep, forget, chooseMood, connectIdeas, notebookNotice } = useGardeniaEdit();
  const [notice, setNotice] = useState("");
  const [touched, setTouched] = useState(false);
  const saved = ideas.some(idea => idea.kind === "story" && idea.id === story.slug);
  const idea = { id: story.slug, kind: "story" as const, title: story.title, text: journalMetadata(story).slice(0, 1600) };
  const adopt = () => {
    setTouched(true); setNotice("");
    if (!keep(idea)) return;
    const nextMood = moodFromText(idea.text);
    chooseMood(nextMood);
    connectIdeas(saved ? ideas : [...ideas, idea]);
    setNotice(`${editMoods[nextMood].title} is now your inspiration direction. This story is in your event brief for this tab; rental selections and quantities are unchanged.`);
  };
  return <div className="mt-ds-xl border-y border-border py-ds-md">
    <div className="journal-action-row flex flex-wrap items-center gap-ds-md">
      <button type="button" aria-pressed={saved} onClick={() => { setTouched(true); setNotice(""); if (saved) forget("story", story.slug); else keep(idea); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm aria-pressed:bg-accent aria-pressed:text-accent-foreground">{saved ? <Check size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}<span>{saved ? "Saved to notebook" : "Save this story"}</span></button>
      <button type="button" onClick={adopt} className="type-label inline-flex min-h-12 items-center gap-ds-sm text-left underline underline-offset-4">Use this as my inspiration <ArrowUpRight size={16} aria-hidden="true" /></button>
      <Link to="/planner" className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 lg:ml-auto">Open planning desk <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <p className="type-caption mt-ds-sm text-muted-foreground">Keep a text reference in this tab, without repeating the photograph or adding anything to your quote.</p>
    {touched && <p role="status" aria-atomic="true" className="type-body mt-ds-md max-w-prose text-muted-foreground">{`${notebookNotice}${notice ? ` ${notice}` : ""}`}</p>}
  </div>;
}
