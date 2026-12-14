"use client";

import { AlertCircle, ShoppingBag } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { CartLineRow, FreeShippingMeter } from "@/components/store/CartDrawer";
import { Totals } from "@/components/store/OrderSummary";
import { buttonClass } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { cartCount, cartSubtotal } from "@/stores/cart";
import { useHydrated } from "@/stores/useHydrated";
import { useQuote } from "@/lib/useQuote";

export default function CartPage() {
  const t = useTranslations("cart");
  const locale = useLocale();
  const hydrated = useHydrated();
  const { quote, notices, lines } = useQuote(locale, hydrated);

  if (!hydrated) return <div className="min-h-[50vh]" />;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8 md:pt-12">
      <h1 className="display text-[2.8rem] md:text-[4rem]">{t("title")}</h1>

      {lines.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-3 rounded-panel border border-dashed border-line-strong px-6 py-20 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-raised text-ink-3">
            <ShoppingBag size={26} strokeWidth={1.5} />
          </span>
          <p className="text-lg">{t("empty")}</p>
          <p className="text-ink-2">{t("emptyText")}</p>
          <Link href="/shop" className={buttonClass("primary", "lg", "mt-4")}>{t("continue")}</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            {notices.map((n) => (
              <p key={`${n.variantId}-${n.kind}`} className="num mb-3 flex items-center gap-2 rounded-control bg-sale-soft px-4 py-3 text-[0.95rem] text-sale">
                <AlertCircle size={18} strokeWidth={1.5} />
                {n.name}: {n.kind === "unavailable" ? t("unavailable") : t("lowStock", { count: n.count ?? 0 })}
              </p>
            ))}
            <p className="num text-ink-2">{t("items", { count: cartCount(lines) })}</p>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              <AnimatePresence initial={false}>
                {lines.map((l) => (
                  <CartLineRow key={l.variantId} line={l} />
                ))}
              </AnimatePresence>
            </ul>
            <Link href="/shop" className="mt-6 inline-block text-accent underline-offset-4 hover:underline">{t("continue")}</Link>
          </div>

          <aside className="h-fit overflow-hidden rounded-panel border border-line bg-card lg:sticky lg:top-28">
            <FreeShippingMeter subtotal={quote?.subtotal ?? cartSubtotal(lines)} threshold={quote?.freeShippingThreshold ?? null} />
            <div className="p-5">
              <Totals quote={quote} lines={lines} />
              <Link href="/checkout" className={buttonClass("primary", "lg", "mt-6 w-full")}>{t("checkout")}</Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
