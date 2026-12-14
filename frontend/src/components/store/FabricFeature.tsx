"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { buttonClass } from "../ui/Button";
import { Link } from "@/i18n/navigation";
import { RevealLines, splitLines } from "../ui/RevealLines";

/**
 * Editorial block about the fabric: a large close-up whose photo moves a little slower than the page,
 * a smaller detail beside it, and a short story with one action.
 */
export function FabricFeature({
  kicker,
  title,
  text,
  cta,
  href,
  images,
}: {
  kicker: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  images: [string, string];
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const slow = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["-8%", "8%"]);
  const fast = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [40, -40]);

  return (
    <section ref={ref} className="mx-auto grid max-w-[1440px] items-center gap-12 px-4 py-20 md:px-8 md:py-28 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
      <div className="relative">
        <motion.div
          className="overflow-hidden rounded-image bg-raised"
          initial={{ clipPath: "inset(12% 12% 12% 12% round 12px)" }}
          whileInView={{ clipPath: "inset(0% 0% 0% 0% round 12px)" }}
          viewport={{ once: true, margin: "0px 0px -120px 0px" }}
          transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.img src={images[0]} alt="" loading="lazy" style={{ y: slow, scale: 1.18 }} className="aspect-[5/4] w-full object-cover" />
        </motion.div>
        <motion.div style={{ y: fast }} className="absolute -bottom-8 end-6 hidden w-[32%] overflow-hidden rounded-image border-4 border-page bg-raised md:block">
          <img src={images[1]} alt="" loading="lazy" className="aspect-square w-full object-cover" />
        </motion.div>
      </div>
      <div className="max-w-lg">
        <p className="mb-6 text-[0.95rem] text-ink-2">{kicker}</p>
        <RevealLines lines={splitLines(title, 24)} className="display text-[2.4rem] md:text-[3.4rem]" />
        <motion.p
          className="mt-6 text-[1.05rem] leading-relaxed text-ink-2"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        >
          {text}
        </motion.p>
        <Link href={href} className={buttonClass("secondary", "lg", "mt-10")}>
          {cta}
        </Link>
      </div>
    </section>
  );
}
