"use client";

import { MotionConfig } from "motion/react";

/** Respects the visitor's "reduce motion" setting for every animation in the store. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
