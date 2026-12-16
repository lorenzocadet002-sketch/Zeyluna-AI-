/* Zeyluna AI contributors, 2026. Additive motion layer (Motion, MIT).
   Nothing here replaces existing interface code: it only wraps and
   animates surfaces that already exist. Reduced-motion is respected. */
import { MotionConfig, motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

export function ZeylunaMotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 320, damping: 30 }}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ height: "100%" }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

/** Slide-in wrapper for panels such as the visible computer. */
export function PanelSlide({
  children,
  from = "right",
  style,
  className,
}: {
  children: ReactNode;
  from?: "right" | "left" | "bottom";
  style?: CSSProperties;
  className?: string;
}) {
  const offset = from === "right" ? { x: 48 } : from === "left" ? { x: -48 } : { y: 48 };
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, ...offset }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, ...offset }}
    >
      {children}
    </motion.div>
  );
}

/** Gentle reveal for chat messages and cards. */
export function Reveal({
  children,
  delay = 0,
  animate = true,
  style,
  className,
}: {
  children: ReactNode;
  delay?: number;
  /** False renders in place with no entrance (history, pagination). */
  animate?: boolean;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={animate ? { opacity: 0, y: 10, scale: 0.99 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
}
