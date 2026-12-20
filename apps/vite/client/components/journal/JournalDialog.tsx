import { useEffect, useId, useRef, type ReactNode } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { X } from "lucide-react";

export function JournalDialog({ title, onClose, children, actions, wide = false }: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.showModal(); const releaseScroll = lockPageScroll();
    return () => { releaseScroll(); if (previous?.isConnected && navigator.userActivation?.hasBeenActive !== false) previous.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} data-modal-layout="stack" aria-labelledby={headingId} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose(); } }} data-wide={wide} className="journal-dialog m-auto w-[95vw] max-w-3xl border border-border bg-background p-0 text-foreground backdrop:bg-primary/60 data-[wide=true]:max-w-6xl">
    <header className="flex items-center justify-between gap-ds-md border-b border-border bg-background px-ds-lg py-ds-md"><h2 id={headingId} className="type-label">{title}</h2><button type="button" onClick={onClose} className="ds-button ds-button-secondary size-11 shrink-0 p-ds-sm" aria-label="Close dialog"><X size={18} aria-hidden="true" /></button></header>
    <div data-modal-body>{children}</div>
    {actions && <footer className="modal-actions flex flex-wrap items-center justify-end gap-ds-sm border-t border-border bg-background p-ds-lg">{actions}</footer>}
  </dialog>;
}
