"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { use, useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { storeApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { governorates } from "@/lib/governorates";
import type { OrderStatus, OrderSummary } from "@/lib/types";

const steps: OrderStatus[] = ["New", "Confirmed", "Shipped", "Delivered"];

export default function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = use(params);
  const t = useTranslations("order");
  const tc = useTranslations("cart");
  const tp = useTranslations("product");
  const locale = useLocale();
  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    // The phone number was saved on this device when the order was placed.
    const phone = sessionStorage.getItem(`order:${number}`) ?? "";
    const request = phone ? storeApi.order(number, phone, locale) : Promise.reject(new Error("missing"));
    request.then(setOrder).catch(() => setMissing(true));
  }, [number, locale]);

  if (missing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-lg">{t("notFound")}</p>
        <Link href="/shop" className={buttonClass("primary", "lg", "mt-6")}>{t("keepShopping")}</Link>
      </div>
    );
  }
  if (!order) return <div className="min-h-[60vh]" />;

  const current = order.status === "Cancelled" ? -1 : steps.indexOf(order.status);
  const label: Record<OrderStatus, string> = {
    New: t("statusNew"),
    Confirmed: t("statusConfirmed"),
    Shipped: t("statusShipped"),
    Delivered: t("statusDelivered"),
    Cancelled: t("statusCancelled"),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 md:px-8 md:pt-16">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
        className="grid size-16 place-items-center rounded-full bg-accent text-white"
      >
        <Check size={30} strokeWidth={1.75} />
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}>
        <h1 className="display mt-6 text-[2.6rem] md:text-[3.4rem]">{t("thanks", { name: order.customerName.split(" ")[0] })}</h1>
        <p className="num mt-2 text-lg text-ink-2">{t("placed", { number: order.number })}</p>
        <p className="num mt-4 max-w-xl text-ink-2">
          {t("next", { phone: order.phone, total: formatMoney(order.total, locale) })}
        </p>
      </motion.div>

      {/* Status steps joined by a thin line */}
      {current >= 0 && (
        <ol className="mt-10 grid grid-cols-4" aria-label={t("status")}>
          {steps.map((s, i) => (
            <li key={s} className="relative flex flex-col items-center text-center">
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn("absolute end-1/2 top-4 h-px w-full", i <= current ? "bg-ink" : "bg-line-strong")}
                  style={{ marginInlineEnd: 20, width: "calc(100% - 40px)" }}
                />
              )}
              <span className={cn("relative grid size-8 place-items-center rounded-full text-sm", i <= current ? "bg-accent text-white" : "border border-line-strong bg-card text-ink-3")}>
                {i < current ? <Check size={16} strokeWidth={2} /> : <span className="num">{i + 1}</span>}
              </span>
              <span className={cn("mt-2 text-sm", i <= current ? "text-ink" : "text-ink-3")}>{label[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-[1fr_260px]">
        <section className="rounded-panel border border-line bg-card p-5">
          <h2 className="mb-4 font-medium">{t("items")}</h2>
          <ul className="space-y-4">
            {order.items.map((i, n) => (
              <li key={n} className="flex gap-3">
                {i.imageUrl && <img src={i.imageUrl} alt="" className="h-[72px] w-14 rounded-lg bg-raised object-cover" />}
                <span className="min-w-0 flex-1">
                  <span className="block">{i.name}</span>
                  <span className="num block text-sm text-ink-3">{tp("size")} <bdi>{i.size}</bdi> · {tp("qty", { count: i.quantity })}</span>
                </span>
                <span className="num">{formatMoney(i.lineTotal, locale)}</span>
              </li>
            ))}
          </ul>
          <dl className="num mt-5 space-y-2 border-t border-line pt-4">
            <div className="flex justify-between"><dt className="text-ink-2">{tc("subtotal")}</dt><dd>{formatMoney(order.subtotal, locale)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">{tc("shipping")}</dt><dd>{order.shippingFee === 0 ? tc("free") : formatMoney(order.shippingFee, locale)}</dd></div>
            <div className="flex justify-between text-lg font-medium"><dt>{tc("total")}</dt><dd>{formatMoney(order.total, locale)}</dd></div>
          </dl>
        </section>
        <section className="h-fit rounded-panel border border-line bg-card p-5">
          <h2 className="mb-3 font-medium">{t("deliverTo")}</h2>
          <p className="text-ink-2">{order.customerName}</p>
          <p className="num text-ink-2" dir="ltr">{order.phone}</p>
          <p className="mt-2 text-ink-2">{order.addressLine}<br />{order.city}{locale === "ar" ? "، " : ", "}{locale === "ar" ? (governorates.find((g) => g.en === order.governorate)?.ar ?? order.governorate) : order.governorate}</p>
        </section>
      </div>

      <Link href="/shop" className={buttonClass("secondary", "lg", "mt-8")}>{t("keepShopping")}</Link>
    </div>
  );
}
