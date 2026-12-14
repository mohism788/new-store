"use client";

import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useUi, type Flight } from "@/stores/ui";

/**
 * Draws the little product image that arcs from the page into the bag icon,
 * and the short "Added" confirmation at the bottom of the screen.
 */
export function FlyLayer() {
  const flights = useUi((s) => s.flights);
  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-[60]" aria-hidden>
        {flights.map((f) => (
          <FlyingImage key={f.id} flight={f} />
        ))}
      </div>
      <AddedToast />
    </>
  );
}

function FlyingImage({ flight }: { flight: Flight }) {
  const land = useUi((s) => s.land);
  const target = typeof document !== "undefined" ? document.querySelector("[data-bag-target]")?.getBoundingClientRect() : null;

  const size = 72;
  const startX = flight.from.left + flight.from.width / 2 - size / 2;
  const startY = flight.from.top + flight.from.height / 2 - size / 2;
  const endX = target ? target.left + target.width / 2 - size / 2 : startX;
  const endY = target ? target.top + target.height / 2 - size / 2 : startY - 200;
  // The path bows upward, like something tossed gently into a basket.
  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - 120;

  return (
    <motion.img
      src={flight.src}
      alt=""
      className="absolute left-0 top-0 rounded-[10px] object-cover shadow-float"
      style={{ width: size, height: size * 1.25 }}
      initial={{ x: startX, y: startY, scale: 1.4, opacity: 0, rotate: 0 }}
      animate={{
        x: [startX, midX, endX],
        y: [startY, midY, endY],
        scale: [1.4, 0.9, 0.25],
        opacity: [0, 1, 0.6],
        rotate: [0, -8, 0],
      }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], times: [0, 0.45, 1] }}
      onAnimationComplete={() => land(flight.id)}
    />
  );
}

function AddedToast() {
  const t = useTranslations("product");
  const tc = useTranslations("cart");
  const toast = useUi((s) => s.toast);
  const hide = useUi((s) => s.hideToast);
  const openCart = useUi((s) => s.setCartOpen);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(hide, 3800);
    return () => clearTimeout(id);
  }, [toast, hide]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[55] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-panel border border-line bg-card p-3 shadow-float"
          >
            {toast.image && <img src={toast.image} alt="" className="h-14 w-11 rounded-md bg-raised object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm text-accent">
                <Check size={16} strokeWidth={1.75} /> {t("added")}
              </p>
              <p className="truncate text-[0.95rem]">{toast.name}</p>
              <p className="num truncate text-sm text-ink-3">{toast.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                hide();
                openCart(true);
              }}
              className="h-11 shrink-0 rounded-control px-4 text-[0.95rem] font-medium text-accent hover:bg-accent-soft"
            >
              {tc("viewBag")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
