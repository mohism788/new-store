"use client";

import type { ReactNode } from "react";
import { RevealLines, splitLines } from "./RevealLines";

/** Section heading: large serif lines that rise into view, an optional index number and a link on the other side. */
export function SectionTitle({ title, text, action, index }: { title: string; text?: string; action?: ReactNode; index?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-12">
      <div className="max-w-2xl">
        {index && <p className="num mb-3 text-sm text-ink-3">{index}</p>}
        <RevealLines lines={splitLines(title, 28)} className="display text-[2.4rem] md:text-[3.4rem]" />
        {text && <p className="mt-4 max-w-lg text-[1.02rem] text-ink-2">{text}</p>}
      </div>
      {action}
    </div>
  );
}
