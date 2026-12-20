import { type ReactNode } from "react";

// Keep the existing composition API, but use one stable frame on every device.
// No post-mount image replacement, spring lag, or scroll-driven crop changes.
export function ParallaxImage({ children }: { children: ReactNode; depth?: number }) {
  return <div className="pointer-events-none absolute inset-0 overflow-hidden">{children}</div>;
}
