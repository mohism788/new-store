"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/format";
import type { StoreInfo } from "@/lib/types";
import { cartSubtotal, useCart, type CartLine } from "@/stores/cart";
import { useUi } from "@/stores/ui";
import { buttonClass } from "../ui/Button";

const ease = [0.22, 1, 0.36, 1] as const;

/** The bag, sliding in from the side. */
export function CartDrawer({ info }: { info: StoreInfo }) {
  const t = useTranslations("cart");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const open = useUi((s) => s.cartOpen);
  const setOpen = useUi((s) => s.setCartOpen);
  const lines = useCart((s) => s.lines);
  const subtotal = cartSubtotal(lines);
  const rtl = locale === "ar";

  const hideToast = useUi((s) => s.hideToast);

  useEffect(() => {
    if (!open) return;
    hideToast();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen, hideToast]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-ink/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t("title")}
            initial={{ x: rtl ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: rtl ? "-100%" : "100%" }}
            transition={{ duration: 0.45, ease }}
            className="absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-page shadow-float"
          >
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <h2 className="text-lg font-medium">{t("title")}</h2>
              <button type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-control hover:bg-raised" aria-label={tn("close")}>
                <X size={22} strokeWidth={1.5} />
              </button>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
                <span className="grid size-16 place-items-center rounded-full bg-raised text-ink-3">
                  <ShoppingBag size={26} strokeWidth={1.5} />
                </span>
                <p className="text-lg">{t("empty")}</p>
                <p className="text-ink-2">{t("emptyText")}</p>
                <Link href="/shop" onClick={() => setOpen(false)} className={buttonClass("secondary", "md", "mt-3")}>
                  {t("continue")}
                </Link>
              </div>
            ) : (
              <>
                <FreeShippingMeter subtotal={subtotal} threshold={info.freeShippingThreshold} />
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <CartLineRow key={l.variantId} line={l} onNavigate={() => setOpen(false)} />
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="border-t border-line px-5 pb-5 pt-4">
                  <div className="mb-4 flex items-baseline justify-between">
                    <span className="text-ink-2">{t("subtotal")}</span>
                    <span className="num text-lg font-medium">{formatMoney(subtotal, locale)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/cart" onClick={() => setOpen(false)} className={buttonClass("secondary", "lg", "px-4")}>
                      {t("viewBag")}
                    </Link>
                    <Link href="/checkout" onClick={() => setOpen(false)} className={buttonClass("primary", "lg", "px-4")}>
                      {t("checkout")}
                    </Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/** A thin bar that fills up as the bag gets closer to free delivery. */
export function FreeShippingMeter({ subtotal, threshold }: { subtotal: number; threshold: number | null }) {
  const t = useTranslations("cart");
  const locale = useLocale();
  if (!threshold) return null;
  const progress = Math.min(1, subtotal / threshold);
  const done = progress >= 1;
  return (
    <div className="border-b border-line px-5 py-4">
      <p className="num mb-2 text-[0.9rem] text-ink-2">
        {done ? t("gotFree") : t("toFree", { amount: formatMoney(threshold - subtotal, locale) })}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-sunk">
        <motion.div
          className="h-full origin-[var(--o)] rounded-full bg-accent"
          style={{ ["--o" as string]: locale === "ar" ? "right" : "left" }}
          initial={false}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.7, ease }}
        />
      </div>
    </div>
  );
}

export function CartLineRow({ line, onNavigate }: { line: CartLine; onNavigate?: () => void }) {
  const t = useTranslations("cart");
  const tp = useTranslations("product");
  const locale = useLocale();
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease }}
      className="overflow-hidden"
    >
      <div className="flex gap-4 py-4">
        <Link href={`/p/${line.slug}`} onClick={onNavigate} className="shrink-0">
          {line.image ? (
            <img src={line.image} alt="" className="h-24 w-[76px] rounded-lg bg-raised object-cover" />
          ) : (
            <span className="block h-24 w-[76px] rounded-lg bg-raised" />
          )}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <Link href={`/p/${line.slug}`} onClick={onNavigate} className="leading-snug hover:text-accent">
              {line.name}
            </Link>
            <span className="num shrink-0 font-medium">{formatMoney(line.price * line.quantity, locale)}</span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-2">
            <span className="size-3 rounded-full ring-1 ring-line-strong" style={{ background: line.colorHex }} />
            {line.colorName} · {tp("size")} <span className="num">{line.size}</span>
          </p>
          <div className="mt-auto flex items-center justify-between pt-2">
            <QuantityStepper
              value={line.quantity}
              max={Math.min(20, line.maxQuantity)}
              onChange={(q) => setQuantity(line.variantId, q)}
              size="sm"
            />
            <button
              type="button"
              onClick={() => remove(line.variantId)}
              className="flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-ink-3 hover:bg-raised hover:text-ink"
            >
              <Trash2 size={16} strokeWidth={1.5} />
              {t("remove")}
            </button>
          </div>
        </div>
      </div>
    </motion.li>
  );
}

export function QuantityStepper({
  value,
  max,
  onChange,
  size = "md",
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
  size?: "sm" | "md";
}) {
  const t = useTranslations("product");
  const box = size === "sm" ? "size-9" : "size-12";
  return (
    <div className="inline-flex items-center rounded-control border border-line-strong bg-card">
      <button type="button" className={`${box} grid place-items-center rounded-s-control text-ink-2 hover:bg-raised disabled:opacity-40`} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={t("decrease")}>
        <Minus size={16} strokeWidth={1.5} />
      </button>
      <span className={`num ${size === "sm" ? "w-8" : "w-10"} text-center`} aria-live="polite">
        {value}
      </span>
      <button type="button" className={`${box} grid place-items-center rounded-e-control text-ink-2 hover:bg-raised disabled:opacity-40`} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t("increase")}>
        <Plus size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}
