import { type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import "./motion.css";

export function MotionExperience({ children }: { children: ReactNode }) {
  // Content stays visible in its authored position. Motion is reserved for
  // explicit interactions rather than replayed by viewport/mutation observers.
  return <MotionConfig reducedMotion="user">
    <div className="min-h-screen">{children}</div>
  </MotionConfig>;
}
