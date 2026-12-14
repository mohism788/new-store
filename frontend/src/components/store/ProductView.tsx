"use client";

import { ChevronDown, Heart, Truck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { formatDate, formatMoney, percentOff } from "@/lib/format";
import type { ProductDetail, StoreInfo } from "@/lib/types";
import { useAddToCart } from "@/lib/useAddToCart";
import { useHydrated } from "@/stores/useHydrated";
import { useWishlist } from "@/stores/wishlist";
import { Button } from "../ui/Button";
import { Price } from "../ui/Price";
import { QuantityStepper } from "./CartDrawer";
import { ProductGallery } from "./ProductGallery";

export function ProductView({ product, info }: { product: ProductDetail; info: StoreInfo }) {
  const t = useTranslations("product");
  const locale = useLocale();
  const router = useRouter();
  const addToCart = useAddToCart();
  const imageRef = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const saved = useWishlist((s) => s.items.some((i) => i.slug === product.slug));
  const toggleSaved = useWishlist((s) => s.toggle);

  const colors = useMemo(
    () => Array.from(new Map(product.variants.map((v) => [v.colorHex, { hex: v.colorHex, name: v.colorName }])).values()),
    [product.variants],
  );
  const [color, setColor] = useState(colors[0]?.hex);
  const sizes = product.variants.filter((v) => v.colorHex === color);
  const firstAvailable = sizes.filter((v) => v.stock > 0);
  // With a single size (e.g. "One size") there is nothing to choose.
  const [variantId, setVariantId] = useState<number | null>(firstAvailable.length === 1 && sizes.length === 1 ? firstAvailable[0].id : null);
  const [quantity, setQuantity] = useState(1);
  const [hint, setHint] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId) ?? null;
  const soldOut = product.variants.every((v) => v.stock <= 0);

  const card = { ...product, colors, inStock: !soldOut, isNew: false };

  const add = (thenCheckout: boolean) => {
    if (!variant) {
      setHint(true);
      return;
    }
    // "Buy now" goes straight to checkout, so it skips the fly-to-bag animation and the confirmation.
    addToCart(product, variant, quantity, thenCheckout ? null : (imageRef.current ?? document.querySelector<HTMLElement>("[data-buybox]")), { quiet: thenCheckout });
    if (thenCheckout) router.push("/checkout");
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
      <ProductGallery images={product.images} name={product.name} imageRef={imageRef} />

      <div className="lg:sticky lg:top-28 lg:self-start" data-buybox>
        <h1 className="display text-[2.4rem] md:text-[3rem]">{product.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Price price={product.price} salePrice={product.salePrice} locale={locale} size="lg" />
          {product.salePrice && (
            <span className="num rounded-md bg-sale-soft px-2 py-1 text-sm font-medium text-sale">−{percentOff(product.price, product.salePrice)}%</span>
          )}
        </div>
        {product.saleEndsAtUtc && <p className="num mt-2 text-sm text-sale">{t("saleEnds", { date: formatDate(product.saleEndsAtUtc, locale) })}</p>}

        {colors.length > 0 && (
          <div className="mt-8">
            <p className="mb-3 text-[0.95rem]">
              {t("color")}: <span className="text-ink-2">{colors.find((c) => c.hex === color)?.name}</span>
            </p>
            <div className="flex gap-3">
              {colors.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    setColor(c.hex);
                    setVariantId(null);
                  }}
                  aria-label={c.name}
                  aria-pressed={c.hex === color}
                  className={cn(
                    "size-10 rounded-full ring-1 ring-line-strong ring-offset-2 ring-offset-page transition-shadow duration-150",
                    c.hex === color && "ring-2 ring-accent",
                  )}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="mt-7">
          <p className={cn("mb-3 text-[0.95rem] transition-colors duration-200", hint && !variant && "text-sale")}>
            {hint && !variant ? t("pickSizeFirst") : t("chooseSize")}
          </p>
          <div className={cn("flex flex-wrap gap-2", hint && !variant && "animate-nudge")} key={hint ? "hint" : "idle"}>
            {sizes.map((v) => {
              const on = v.id === variantId;
              const out = v.stock <= 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={out}
                  onClick={() => {
                    setVariantId(v.id);
                    setQuantity(1);
                    setHint(false);
                  }}
                  aria-pressed={on}
                  className={cn(
                    "num h-12 min-w-14 rounded-control border px-4 text-[0.98rem] transition-[background-color,border-color,color,transform] duration-150 ease-soft active:scale-95",
                    on ? "border-accent bg-accent text-white" : "border-line-strong bg-card text-ink hover:border-accent",
                    out && "border-line text-ink-3 line-through",
                  )}
                >
                  {v.size}
                </button>
              );
            })}
          </div>
          <p className="num mt-3 h-5 text-sm text-ink-2" aria-live="polite">
            {variant ? (variant.stock <= 3 ? t("onlyLeft", { count: variant.stock }) : t("inStock")) : soldOut ? t("soldOut") : ""}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <QuantityStepper value={quantity} max={Math.max(1, Math.min(20, variant?.stock ?? 20))} onChange={setQuantity} />
          <button
            type="button"
            onClick={() => toggleSaved(card)}
            aria-pressed={hydrated && saved}
            className="flex h-12 items-center gap-2 rounded-control px-4 text-ink-2 transition-colors duration-150 hover:bg-raised hover:text-ink"
          >
            <Heart size={18} strokeWidth={1.5} className={cn(hydrated && saved && "fill-sale text-sale")} />
            {hydrated && saved ? t("saved") : t("save")}
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Button size="lg" onClick={() => add(false)} disabled={soldOut}>
            {soldOut ? t("soldOut") : t("addToCart")}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => add(true)} disabled={soldOut}>
            {t("buyNow")}
          </Button>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-panel bg-raised/70 p-4 text-[0.95rem] text-ink-2">
          <Truck size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent" />
          <p className="num">{t("deliveryText", { amount: formatMoney(info.freeShippingThreshold ?? 0, locale) })}</p>
        </div>

        <div className="mt-8 divide-y divide-line border-y border-line">
          <Disclosure title={t("details")} defaultOpen>
            <div className="space-y-3 whitespace-pre-line text-ink-2">{product.description}</div>
          </Disclosure>
          <Disclosure title={t("delivery")}>
            <p className="num text-ink-2">{t("deliveryText", { amount: formatMoney(info.freeShippingThreshold ?? 0, locale) })}</p>
          </Disclosure>
        </div>
      </div>
    </div>
  );
}

function Disclosure({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-14 w-full items-center justify-between text-start text-[1rem]">
        {title}
        <ChevronDown size={18} strokeWidth={1.5} className={cn("text-ink-3 transition-transform duration-300 ease-soft", open && "rotate-180")} />
      </button>
      <div className={cn("grid transition-[grid-template-rows] duration-300 ease-soft", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden">
          <div className="pb-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
