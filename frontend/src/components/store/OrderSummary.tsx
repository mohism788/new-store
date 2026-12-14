"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatMoney } from "@/lib/format";
import type { CartQuote } from "@/lib/types";
import { cartSubtotal, type CartLine } from "@/stores/cart";

/** Subtotal, delivery and total. Uses the API quote when ready, and the saved bag until then. */
export function Totals({ quote, lines, fallbackShipping }: { quote: CartQuote | null; lines: CartLine[]; fallbackShipping?: number }) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const subtotal = quote?.subtotal ?? cartSubtotal(lines);
  const shipping = quote?.shippingFee ?? fallbackShipping;
  const total = quote?.total ?? subtotal + (shipping ?? 0);

  return (
    <dl className="num space-y-3 text-[0.98rem]">
      <div className="flex justify-between">
        <dt className="text-ink-2">{t("subtotal")}</dt>
        <dd>{formatMoney(subtotal, locale)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-ink-2">{t("shipping")}</dt>
        <dd className={shipping === 0 ? "text-accent" : undefined}>{shipping === undefined ? "…" : shipping === 0 ? t("free") : formatMoney(shipping, locale)}</dd>
      </div>
      <div className="flex justify-between border-t border-line pt-3 text-lg font-medium">
        <dt>{t("total")}</dt>
        <dd>{formatMoney(total, locale)}</dd>
      </div>
    </dl>
  );
}
