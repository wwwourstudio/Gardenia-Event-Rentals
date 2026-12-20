import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Plus } from "lucide-react";
import "./mobile-disclosure.css";

/** Complete page sections reflow naturally at every width. Only genuinely
 * optional inline/footer material is collapsed; deep links reveal it first. */
export function MobileDisclosure({ label, children, variant = "section" }: {
  label: string;
  children: ReactNode;
  variant?: "section" | "inline" | "footer";
}) {
  const panel = useRef<HTMLDetailsElement>(null);
  const { pathname, hash } = useLocation();
  const [compact, setCompact] = useState(() => variant !== "section" && window.matchMedia("(max-width: 767px)").matches);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (variant === "section") return;
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setCompact(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [variant]);

  useEffect(() => {
    if (variant === "section") return;
    let frame = 0;
    const reveal = (fragment: string) => {
      let id: string;
      try { id = decodeURIComponent(fragment.slice(1)); } catch { return; }
      const target = id ? document.getElementById(id) : null;
      if (!target || !panel.current?.contains(target)) return;
      setExpanded(true);
      frame = requestAnimationFrame(() => target.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior }));
    };
    const followLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      try {
        const url = new URL(link.href, window.location.href);
        if (url.origin === window.location.origin && url.pathname === window.location.pathname) reveal(url.hash);
      } catch { /* An invalid external content link must not break navigation. */ }
    };
    reveal(hash);
    document.addEventListener("click", followLink);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("click", followLink); };
  }, [pathname, hash, variant]);

  if (variant === "section") return <div className="public-section-group contents">{children}</div>;

  return <details ref={panel} data-layout={variant} open={!compact || expanded}
    onToggle={event => { if (compact) setExpanded(event.currentTarget.open); }}
    className="mobile-disclosure">
    <summary className="mobile-disclosure-summary type-label">
      <span>{label}</span><Plus size={18} strokeWidth={1.3} aria-hidden="true" className="shrink-0" />
    </summary>
    <div className="mobile-disclosure-content">{children}</div>
  </details>;
}
