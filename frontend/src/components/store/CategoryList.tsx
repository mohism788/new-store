"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/lib/types";
import { Rule } from "../ui/RevealLines";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Categories as a numbered list of large names. With a mouse, a photo of the hovered category
 * follows the pointer; on touch each row shows a small photo instead.
 */
export function CategoryList({ categories }: { categories: Category[] }) {
  const t = useTranslations("home");
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Category | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 28, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 220, damping: 28, mass: 0.6 });

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !box.current) return;
    const r = box.current.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  return (
    <div ref={box} className="relative" onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
      <Rule />
      <ul>
        {categories.map((c, i) => (
          <li key={c.id}>
            <Link
              href={`/c/${c.slug}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(c)}
              onFocus={() => setActive(null)}
              className="group relative flex items-center gap-4 py-5 md:gap-8 md:py-7"
            >
              <span className="num w-8 shrink-0 text-sm text-ink-3">{String(i + 1).padStart(2, "0")}</span>
              {c.imageUrl && (
                <img src={c.imageUrl} alt="" loading="lazy" className="size-14 shrink-0 rounded-lg bg-raised object-cover [@media(hover:hover)]:hidden" />
              )}
              <span className="display flex-1 text-[2rem] transition-[color,transform] duration-500 ease-soft group-hover:translate-x-3 md:text-[3.6rem] rtl:group-hover:-translate-x-3 [@media(hover:hover)]:group-hover:text-ink">
                {c.name}
              </span>
              <span className="num shrink-0 text-sm text-ink-3">{t("items", { count: c.productCount })}</span>
            </Link>
            <Rule />
          </li>
        ))}
      </ul>

      {/* Floating preview, mouse only */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-10 hidden [@media(hover:hover)]:block"
        style={{ x: sx, y: sy }}
      >
        <AnimatePresence>
          {active?.imageUrl && (
            <motion.img
              key={active.id}
              src={active.imageUrl}
              alt=""
              className="absolute -top-36 left-0 aspect-[4/5] w-56 rounded-image object-cover shadow-float"
              style={{ x: "-50%" }}
              initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.45, ease }}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
