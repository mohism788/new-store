"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { ProductCard } from "@/lib/types";
import { buttonClass } from "../ui/Button";
import { ArrowLink } from "../ui/ArrowLink";
import { Price } from "../ui/Price";
import { RevealLines, splitLines } from "../ui/RevealLines";

const ease = [0.22, 1, 0.36, 1] as const;
const CYCLE_MS = 4800;

/**
 * Home page hero. Text on one side; on the other a tall photo that wipes to the next featured
 * product every few seconds while it slowly zooms, and a smaller photo that drifts on scroll.
 */
export function Hero({ products }: { products: ProductCard[] }) {
  const t = useTranslations("home");
  const locale = useLocale();
  const reduce = useReducedMotion();
  const shown = products.filter((p) => p.images[0]).slice(0, 5);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduce || paused || shown.length < 2) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % shown.length), CYCLE_MS);
    return () => clearTimeout(id);
  }, [index, paused, reduce, shown.length]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);
  const sink = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 60]);

  const current = shown[index];
  const second = shown[(index + 2) % Math.max(1, shown.length)];
  const rtl = locale === "ar";

  return (
    <section ref={ref} className="mx-auto grid max-w-[1440px] items-center gap-12 px-4 pb-16 pt-6 md:px-8 lg:min-h-[calc(100svh-112px)] lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pb-20 lg:pt-8">
      <div className="max-w-2xl">
        <motion.p
          className="mb-6 flex items-center gap-3 text-[0.95rem] text-ink-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease }}
        >
          <motion.span
            className="block h-px w-10 bg-ink"
            style={{ originX: rtl ? 1 : 0 }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.9, ease, delay: 0.1 }}
          />
          {t("heroKicker")}
        </motion.p>
        <RevealLines
          as="h1"
          onView={false}
          delay={0.15}
          lines={splitLines(t("heroTitle"), rtl ? 30 : 18)}
          className="display text-[3.1rem] md:text-[4.6rem] xl:text-[5.4rem]"
        />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease, delay: 0.55 }}
        >
          <p className="mt-8 max-w-md text-[1.1rem] leading-relaxed text-ink-2">{t("heroText")}</p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link href="/shop" className={buttonClass("primary", "lg")}>
              {t("heroCta")}
            </Link>
            <ArrowLink href="/sale">{t("heroSecondary")}</ArrowLink>
          </div>
        </motion.div>
      </div>

      {current && (
        <div className="relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <motion.div
            initial={{ clipPath: "inset(100% 0% 0% 0% round 12px)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0% round 12px)" }}
            transition={{ duration: 1.2, ease, delay: 0.2 }}
            style={{ y: sink }}
            className="relative ms-auto aspect-[4/5] w-full overflow-hidden rounded-image bg-raised lg:w-[82%]"
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={current.id}
                className="absolute inset-0"
                initial={{ clipPath: rtl ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)" }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                exit={{ opacity: 1, transition: { duration: 1.1 } }}
                transition={{ duration: 1.1, ease }}
              >
                <Link href={`/p/${current.slug}`} aria-label={current.name} className="absolute inset-0 block">
                  <motion.img
                    src={current.images[0]}
                    alt=""
                    className="h-full w-full object-cover"
                    initial={{ scale: 1.12 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: reduce ? 0 : 6, ease: "linear" }}
                  />
                </Link>
              </motion.div>
            </AnimatePresence>

            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 rounded-[10px] bg-card/92 px-4 py-3 backdrop-blur-sm md:inset-x-5 md:bottom-5">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease }}
                  className="min-w-0"
                >
                  <p className="text-xs text-ink-3">{t("heroNow")}</p>
                  <Link href={`/p/${current.slug}`} className="block truncate text-[0.98rem] text-ink hover:underline">
                    {current.name}
                  </Link>
                </motion.div>
              </AnimatePresence>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <Price price={current.price} salePrice={current.salePrice} locale={locale} />
                {shown.length > 1 && (
                  <div className="flex gap-1.5" role="tablist" aria-label={t("heroNow")}>
                    {shown.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={i === index}
                        aria-label={p.name}
                        onClick={() => setIndex(i)}
                        className="relative h-1 w-6 overflow-hidden rounded-full bg-ink/15"
                      >
                        {i === index && (
                          <motion.span
                            key={`${index}-${paused}`}
                            className="absolute inset-0 rounded-full bg-ink"
                            style={{ originX: rtl ? 1 : 0 }}
                            initial={{ scaleX: reduce || paused ? 1 : 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: reduce || paused ? 0 : CYCLE_MS / 1000, ease: "linear" }}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {second && second.id !== current.id && (
            <motion.div
              style={{ y: drift }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, ease, delay: 0.6 }}
              className="absolute start-0 top-[14%] hidden w-[30%] overflow-hidden rounded-image bg-raised shadow-float lg:block"
            >
              <AnimatePresence initial={false}>
                <motion.img
                  key={second.id}
                  src={second.images[1] ?? second.images[0]}
                  alt=""
                  className="aspect-[3/4] w-full object-cover"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, position: "absolute", inset: 0 }}
                  transition={{ duration: 0.9, ease }}
                />
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      )}
    </section>
  );
}
