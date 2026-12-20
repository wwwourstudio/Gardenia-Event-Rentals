import type { ImgHTMLAttributes } from "react";
import { photographSource } from "../../lib/photograph-key";
import { useWebsitePhotography } from "../../lib/website-photography";

// Report a failed rendition to the shared allocator so it can choose a different
// unused photo. Merely hiding an <img> used to leave a large empty image frame.
export function JournalImage({ src = "", onError, fetchPriority, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const { reportUnavailable } = useWebsitePhotography();
  const resolved = photographSource(src);
  if (!resolved) return null;
  const priorityAttr = fetchPriority ? ({ fetchpriority: fetchPriority } as Record<string, string>) : undefined;
  return <img {...props} {...priorityAttr} key={resolved} src={resolved} onError={event => {
    event.currentTarget.hidden = true;
    reportUnavailable(resolved);
    onError?.(event);
  }} />;
}
