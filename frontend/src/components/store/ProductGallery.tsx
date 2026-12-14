"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Product photos.
 * Desktop: big photo with thumbnails; moving the mouse over the photo gently magnifies that spot.
 * Phone: swipe between photos, with dots underneath.
 */
export function ProductGallery({ images, name, imageRef }: { images: string[]; name: string; imageRef?: React.RefObject<HTMLDivElement | null> }) {
  const t = useTranslations("product");
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const track = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    if (i !== active) setActive(i);
  };

  return (
    <div className="lg:grid lg:grid-cols-[76px_1fr] lg:gap-4">
      {/* Thumbnails (desktop) */}
      <div className="hidden flex-col gap-3 lg:flex">
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setActive(i)}
            aria-label={t("image", { n: i + 1, total: images.length })}
            aria-current={i === active}
            className={cn(
              "overflow-hidden rounded-lg ring-offset-2 ring-offset-page transition-[box-shadow,opacity] duration-200",
              i === active ? "ring-2 ring-accent" : "opacity-70 hover:opacity-100",
            )}
          >
            <img src={src} alt="" className="aspect-[4/5] w-full bg-raised object-cover" />
          </button>
        ))}
      </div>

      {/* Main photo (desktop) */}
      <div
        ref={imageRef}
        className="relative hidden aspect-[4/5] cursor-zoom-in overflow-hidden rounded-image bg-raised lg:block"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <AnimatePresence initial={false}>
          <motion.img
            key={images[active]}
            src={images[active]}
            alt={name}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-soft"
            style={{
              transform: zoom ? "scale(1.6)" : "scale(1)",
              transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : "50% 50%",
            }}
          />
        </AnimatePresence>
      </div>

      {/* Swipe gallery (phone and tablet) */}
      <div className="lg:hidden">
        <div ref={track} onScroll={onScroll} className="no-scrollbar -mx-4 flex snap-x snap-mandatory overflow-x-auto px-4">
          {images.map((src, i) => (
            <div key={src} className="w-full shrink-0 snap-center px-0.5">
              <img src={src} alt={i === 0 ? name : ""} className="aspect-[4/5] w-full rounded-image bg-raised object-cover" />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
            {images.map((src, i) => (
              <span key={src} className={cn("h-1.5 rounded-full transition-[width,background-color] duration-300", i === active ? "w-5 bg-ink" : "w-1.5 bg-line-strong")} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
