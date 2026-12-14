"use client";

import { Heart, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { percentOff } from "@/lib/format";
import type { ProductCard as Product } from "@/lib/types";
import { useAddToCart } from "@/lib/useAddToCart";
import { useWishlist } from "@/stores/wishlist";
import { useHydrated } from "@/stores/useHydrated";
import { Price } from "../ui/Price";

/**
 * Product card.
 * Hover (mouse): the second image wipes in over the first, a small "View" disc follows the pointer,
 * and a size picker slides up for a quick add.
 * Touch: the + button opens the same size picker.
 */
export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const t = useTranslations("product");
  const locale = useLocale();
  const imageRef = useRef<HTMLDivElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [justAdded, setJustAdded] = useState<number | null>(null);
  const addToCart = useAddToCart();
  const hydrated = useHydrated();
  const saved = useWishlist((s) => s.items.some((i) => i.slug === product.slug));
  const toggleSaved = useWishlist((s) => s.toggle);

  const [main, hover] = product.images;
  // "View" disc that trails the mouse over the photo; hidden over the quick-add panel and the buttons.
  const [cursor, setCursor] = useState(false);
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const sx = useSpring(cx, { stiffness: 380, damping: 32, mass: 0.5 });
  const sy = useSpring(cy, { stiffness: 380, damping: 32, mass: 0.5 });
  const track = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !imageRef.current) return;
    const r = imageRef.current.getBoundingClientRect();
    cx.set(e.clientX - r.left);
    cy.set(e.clientY - r.top);
  };
  const onSale = product.salePrice !== null;
  // One entry per size; a size counts as available if any colour has stock.
  const sizes = Array.from(new Map(product.variants.map((v) => [v.size, v])).values()).map((v) => ({
    ...v,
    stock: product.variants.filter((x) => x.size === v.size).reduce((n, x) => n + x.stock, 0),
    variant: product.variants.find((x) => x.size === v.size && x.stock > 0) ?? v,
  }));

  const add = (variantIndex: number) => {
    const s = sizes[variantIndex];
    if (!s || s.stock <= 0) return;
    addToCart(product, s.variant, 1, imageRef.current);
    setJustAdded(s.variant.id);
    setTimeout(() => setJustAdded(null), 1400);
    setPickerOpen(false);
  };

  return (
    <article className="group relative">
      <div
        ref={imageRef}
        className="relative aspect-[4/5] overflow-hidden rounded-image bg-raised"
        onMouseLeave={() => {
          setPickerOpen(false);
          setCursor(false);
        }}
        onPointerMove={track}
      >
        <Link
          href={`/p/${product.slug}`}
          className="absolute inset-0 block [@media(hover:hover)]:cursor-none"
          aria-label={product.name}
          onPointerEnter={(e) => e.pointerType === "mouse" && setCursor(true)}
          onPointerLeave={() => setCursor(false)}
        >
          {main && (
            <img
              src={main}
              alt=""
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.06]"
            />
          )}
          {hover && (
            <img
              src={hover}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full scale-[1.08] object-cover transition-[clip-path,transform] duration-[800ms] ease-soft [clip-path:inset(0_0_0_100%)] group-hover:scale-100 group-hover:[clip-path:inset(0)] rtl:[clip-path:inset(0_100%_0_0)] rtl:group-hover:[clip-path:inset(0)]"
            />
          )}
        </Link>

        <AnimatePresence>
          {cursor && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 z-10 grid size-[72px] place-items-center rounded-full bg-ink text-[0.85rem] text-white"
              style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              {t("view")}
            </motion.span>
          )}
        </AnimatePresence>

        {/* Labels */}
        <div className="pointer-events-none absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {onSale && (
            <span className="num rounded-[4px] bg-sale px-2 py-1 text-xs font-medium text-white">
              −{percentOff(product.price, product.salePrice!)}%
            </span>
          )}
          {!onSale && product.isNew && (
            <span className="rounded-[4px] bg-card px-2 py-1 text-xs font-medium text-ink">{t("new")}</span>
          )}
          {!product.inStock && (
            <span className="rounded-[4px] bg-ink px-2 py-1 text-xs font-medium text-white">{t("soldOut")}</span>
          )}
        </div>

        {/* Save */}
        <button
          type="button"
          onClick={() => toggleSaved(product)}
          aria-pressed={hydrated && saved}
          aria-label={hydrated && saved ? t("saved") : t("save")}
          className="absolute end-3 top-3 grid size-10 place-items-center rounded-full bg-card/85 text-ink-2 backdrop-blur-sm transition-[background-color,color,transform] duration-150 ease-soft hover:bg-card hover:text-ink active:scale-90"
        >
          <Heart
            size={18}
            strokeWidth={1.5}
            className={cn("transition-[fill,color] duration-200", hydrated && saved && "fill-sale text-sale")}
          />
        </button>

        {/* Quick add */}
        {product.inStock && (
          <>
            <button
              type="button"
              onClick={() => setPickerOpen((o) => !o)}
              aria-label={t("quickAdd")}
              aria-expanded={pickerOpen}
              className={cn(
                "absolute bottom-3 end-3 grid size-10 place-items-center rounded-full bg-card/90 text-ink shadow-soft transition-[opacity,transform] duration-200 ease-soft",
                "[@media(hover:hover)]:hidden",
                pickerOpen && "rotate-45",
              )}
            >
              <Plus size={18} strokeWidth={1.5} />
            </button>
            <div
              className={cn(
                "absolute inset-x-3 bottom-3 rounded-[10px] bg-card/95 p-3 shadow-float backdrop-blur-sm",
                "transition-[opacity,transform] duration-300 ease-soft",
                pickerOpen
                  ? "translate-y-0 opacity-100"
                  : "pointer-events-none translate-y-3 opacity-0 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100",
              )}
            >
              <p className="mb-2 text-xs text-ink-3">{t("quickAdd")}</p>
              <div className="flex flex-wrap gap-1.5">
                {sizes.map((s, i) => {
                  const added = justAdded === s.variant.id;
                  return (
                    <button
                      key={s.size}
                      type="button"
                      disabled={s.stock <= 0}
                      onClick={() => add(i)}
                      className={cn(
                        "num h-9 min-w-11 rounded-lg border px-2.5 text-sm transition-[background-color,border-color,color,transform] duration-150 ease-soft active:scale-95",
                        added
                          ? "border-accent bg-accent text-white"
                          : "border-line-strong bg-card text-ink hover:border-ink hover:bg-ink hover:text-white",
                        "disabled:border-line disabled:text-ink-3 disabled:line-through",
                      )}
                    >
                      {added ? t("added") : s.size}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      <Link href={`/p/${product.slug}`} className="mt-4 block px-0.5">
        <h3 className="text-[0.98rem] leading-snug text-ink underline-offset-4 group-hover:underline">{product.name}</h3>
        <div className="mt-1 flex items-center justify-between gap-3">
          <Price price={product.price} salePrice={product.salePrice} locale={locale} />
          {product.colors.length > 0 && (
            <span className="flex -space-x-1 rtl:space-x-reverse" aria-label={product.colors.map((c) => c.name).join(", ")}>
              {product.colors.slice(0, 4).map((c) => (
                <span key={c.hex} className="size-3.5 rounded-full border border-card ring-1 ring-line-strong" style={{ background: c.hex }} />
              ))}
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}
