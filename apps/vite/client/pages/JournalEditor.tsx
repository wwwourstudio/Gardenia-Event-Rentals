import { useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { useJournal } from "../lib/journal-store";
import { JournalWriter } from "../components/journal/JournalWriter";
import { AutomaticDraftNotice } from "../components/journal/AutomaticDraftNotice";
import "../components/journal/journal.css";

export default function JournalEditor() {
  const { postId } = useParams(); const { posts } = useJournal(); const post = posts.find(item => item.id === postId);
  // Keep an open writer mounted if another tab trashes/deletes the record, so
  // its conflict notice and export action can protect any unsaved writing.
  const opened = useRef({ id: postId, post });
  if (opened.current.id !== postId) opened.current = { id: postId, post };
  const initialPost = opened.current.post;
  return <main className="owner-editor-page min-h-screen bg-background">{initialPost && initialPost.status !== "trash" ? <><AutomaticDraftNotice post={initialPost} /><JournalWriter key={initialPost.id} initialPost={initialPost} /></> : <div className="p-ds-2xl"><h1 className="owner-page-title">{initialPost ? "This story is in trash." : "This draft isn’t available."}</h1><p className="type-body mt-ds-md text-muted-foreground">{initialPost ? "Restore it from the Trash tab in your story library before editing. Your writing and revisions are still there." : "It may have been removed from this browser. Return to the library to find another story."}</p><Link to="/dashboard/journal" className="ds-button ds-button-primary mt-ds-lg min-h-12">Return to stories</Link></div>}</main>;
}
