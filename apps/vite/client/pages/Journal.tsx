import { JournalHero } from "../components/journal/JournalHero";
import { JournalPosts } from "../components/journal/JournalPosts";
import { JournalInvitation } from "../components/journal/JournalInvitation";
import "../components/journal/journal.css";
import "../components/journal/journal-public.css";
import "../components/journal/journal-index.css";

export default function Journal() {
  return <main className="journal-index journal-redesign min-h-screen bg-background text-foreground"><JournalHero /><JournalPosts /><JournalInvitation /></main>;
}
