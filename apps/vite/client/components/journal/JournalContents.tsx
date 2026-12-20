import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

type StorySection = { id: string; title: string; level: number };

export function JournalContents({ sections }: { sections: StorySection[] }) {
  const [active, setActive] = useState(sections[0]?.id || "");
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: "-15% 0px -60% 0px", threshold: 0 });
    sections.forEach(section => { const heading = document.getElementById(section.id); if (heading) observer.observe(heading); });
    return () => observer.disconnect();
  }, [sections]);
  if (!sections.length) return null;

  return <details className="mb-ds-xl border-y border-border">
    <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm"><span>In this article</span><ChevronDown size={16} aria-hidden="true" className="journal-disclosure-icon shrink-0" /></summary>
    <nav aria-label="In this article" className="pb-ds-md">
      <ol className="space-y-ds-xs">
        {sections.map((section, index) => <li key={section.id} data-level={section.level} className="data-[level=3]:pl-ds-md">
          <a href={`#${section.id}`} aria-current={active === section.id ? "location" : undefined} onClick={() => setActive(section.id)} className="type-caption inline-flex min-h-11 items-center py-ds-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline aria-[current=location]:text-foreground aria-[current=location]:underline">{section.title}</a>
        </li>)}
      </ol>
    </nav>
  </details>;
}
