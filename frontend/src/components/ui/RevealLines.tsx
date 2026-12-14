"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Headline whose lines slide up from behind a mask, one after another.
 * Plays on load (`onView={false}`) or the first time it scrolls into view.
 */
export function RevealLines({
  lines,
  as: Tag = "h2",
  className,
  delay = 0,
  onView = true,
}: {
  lines: string[];
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  delay?: number;
  onView?: boolean;
}) {
  const play = onView
    ? { initial: "hidden", whileInView: "shown", viewport: { once: true, margin: "0px 0px -80px 0px" } }
    : { initial: "hidden", animate: "shown" };
  return (
    <Tag className={className}>
      <motion.span className="block" {...play} transition={{ staggerChildren: 0.09, delayChildren: delay }}>
        {lines.map((line, i) => (
          <span key={i} className="block overflow-hidden pb-[0.08em]">
            <motion.span
              className="block"
              variants={{ hidden: { y: "105%" }, shown: { y: 0 } }}
              transition={{ duration: 0.9, ease }}
            >
              {line}
            </motion.span>
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}

/** Splits a headline into roughly balanced lines of at most `max` characters. */
export function splitLines(text: string, max = 22) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max && line) {
      lines.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) lines.push(line);
  return lines;
}

export function Rule({ className }: { className?: string }) {
  return (
    <motion.span
      aria-hidden
      className={cn("rule block", className)}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1, ease }}
    />
  );
}
