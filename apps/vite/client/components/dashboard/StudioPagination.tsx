import { useId } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  label: string;
  noun: string;
  total: number;
  page: number;
  pageSize: number;
  sizes?: number[];
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  focusTarget?: string;
};

export function StudioPagination({ label, noun, total, page, pageSize, sizes = [12, 24, 48], onPage, onPageSize, focusTarget }: Props) {
  const id = useId();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.max(1, Math.min(page, pages));
  const move = (next: number) => {
    onPage(Math.max(1, Math.min(next, pages)));
    if (focusTarget) requestAnimationFrame(() => {
      const target = document.getElementById(focusTarget);
      target?.scrollIntoView({ block: "start", behavior: "auto" });
      target?.focus({ preventScroll: true });
    });
  };
  return <div className="owner-library-pagination flex flex-wrap items-center justify-between gap-ds-md bg-card px-ds-lg py-ds-md">
    <p role="status" aria-atomic="true" className="type-caption text-muted-foreground">{total ? `${(current - 1) * pageSize + 1}–${Math.min(current * pageSize, total)} of ${total} ${noun}` : `0 ${noun} in this view`}</p>
    <div className="ds-field flex-row items-center gap-ds-sm">
      <label htmlFor={id} className="ds-field-label whitespace-nowrap">Per page</label>
      <select id={id} value={pageSize} onChange={event => { onPageSize(Number(event.target.value)); onPage(1); }} className="ds-input min-h-12 w-auto">
        {sizes.map((size, index) => <option key={size} value={size}>{size}</option>)}
      </select>
    </div>
    <nav aria-label={label} className="owner-pagination flex items-center gap-ds-sm">
      <button type="button" disabled={current === 1} onClick={() => move(current - 1)} aria-label={`Previous page · ${label}`} className="ds-button ds-button-secondary gap-ds-xs"><ChevronLeft size={16} aria-hidden="true" />Previous</button>
      <span aria-label={`Page ${current} of ${pages}`} className="type-caption whitespace-nowrap tabular-nums">{`${current} / ${pages}`}</span>
      <button type="button" disabled={current === pages} onClick={() => move(current + 1)} aria-label={`Next page · ${label}`} className="ds-button ds-button-secondary gap-ds-xs">Next<ChevronRight size={16} aria-hidden="true" /></button>
    </nav>
  </div>;
}
