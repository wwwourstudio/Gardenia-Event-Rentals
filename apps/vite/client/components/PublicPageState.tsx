import type { ReactNode } from "react";
import { Flower2 } from "lucide-react";

type Props = {
  eyebrow: string;
  title: string;
  description: string;
  loading?: boolean;
  children?: ReactNode;
};

export function PublicPageState({ eyebrow, title, description, loading = false, children }: Props) {
  return <section className="public-hero editorial-shell">
    <Flower2 size={28} strokeWidth={1} aria-hidden="true" className="mb-ds-xl text-muted-foreground" />
    <div className="grid items-end gap-ds-xl border-t border-border pt-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-7">
        <p className="type-caption mb-ds-lg text-muted-foreground">{eyebrow}</p>
        <h1 className="type-heading">{title}</h1>
      </div>
      <div className="min-w-0 lg:col-span-4 lg:col-start-9">
        <p role={loading ? "status" : undefined} className="type-body max-w-lg text-muted-foreground">{description}</p>
        {children && <div className="mobile-action-group mt-ds-xl flex flex-wrap items-center gap-ds-md">{children}</div>}
      </div>
    </div>
    {loading && <div aria-hidden="true" className="mt-ds-2xl grid grid-cols-12 items-start gap-ds-lg">
      <div className="col-span-7 aspect-[2/1] border border-border bg-secondary" />
      <div className="col-span-5 mt-ds-xl aspect-[3/2] border border-border bg-muted" />
    </div>}
  </section>;
}
