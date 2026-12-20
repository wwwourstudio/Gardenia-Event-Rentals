import { useRef, useState } from "react";
import { Check, Copy, Mail } from "lucide-react";

export function JournalShare({ title }: { title: string }) {
  const [state, setState] = useState<"idle" | "copying" | "copied" | "manual">("idle");
  const copying = useRef(false);
  const link = new URL(window.location.href);
  link.hash = "";
  link.search = "";
  const url = link.href;
  const encodedUrl = encodeURIComponent(url);
  const shareText = `${title}\n${url}`;

  const copy = async () => {
    if (copying.current) return;
    copying.current = true;
    setState("copying");
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("manual");
    } finally {
      copying.current = false;
    }
  };

  return <div role="group" aria-label="Share this story" className="mt-ds-lg border-t border-border pt-ds-md">
    <p className="type-label mb-ds-sm">Share this story</p>
    <div className="grid grid-cols-2 gap-ds-sm sm:flex sm:flex-wrap">
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Share this story on Facebook (opens in a new tab)" className="ds-button ds-button-secondary min-h-12 px-ds-md">Facebook</a>
      <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" aria-label="Share this story on WhatsApp (opens in a new tab)" className="ds-button ds-button-secondary min-h-12 px-ds-md">WhatsApp</a>
      <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(shareText)}`} aria-label="Share this story by email" className="ds-button ds-button-secondary min-h-12 gap-ds-sm px-ds-md"><Mail size={16} aria-hidden="true" />Email</a>
      <button type="button" onClick={copy} disabled={state === "copying"} aria-busy={state === "copying"} className="ds-button ds-button-secondary min-h-12 gap-ds-sm px-ds-md disabled:cursor-wait">
        {state === "copied" ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        <span>{state === "copying" ? "Copying…" : state === "copied" ? "Copied" : "Copy link"}</span>
      </button>
    </div>
    <p role="status" aria-atomic="true" className="type-caption mt-ds-sm text-muted-foreground">{state === "copied" ? "Story link copied. Ready to share." : state === "manual" ? "Copying wasn’t available. Select and copy the link below." : ""}</p>
    {state === "manual" && <div className="ds-field mt-ds-sm">
      <label htmlFor="journal-share-url" className="ds-field-label">Story link</label>
      <input id="journal-share-url" type="url" readOnly value={url} onFocus={event => event.currentTarget.select()} onClick={event => event.currentTarget.select()} className="ds-input min-h-12 w-full min-w-0" />
    </div>}
  </div>;
}
