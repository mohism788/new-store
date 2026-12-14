"use client";

import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { errorText, Panel, Spinner, StatusBadge, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi, dateTime, money } from "@/lib/admin/api";
import type { AdminOrder } from "@/lib/admin/types";
import type { OrderStatus } from "@/lib/types";

/** What the team can do next with an order, in the order it normally happens. */
const nextSteps: Record<OrderStatus, { to: OrderStatus; label: string; variant: "primary" | "secondary" }[]> = {
  New: [{ to: "Confirmed", label: "Mark as confirmed", variant: "primary" }, { to: "Cancelled", label: "Cancel order", variant: "secondary" }],
  Confirmed: [{ to: "Shipped", label: "Mark as shipped", variant: "primary" }, { to: "Cancelled", label: "Cancel order", variant: "secondary" }],
  Shipped: [{ to: "Delivered", label: "Mark as delivered", variant: "primary" }, { to: "Cancelled", label: "Cancel order", variant: "secondary" }],
  Delivered: [],
  Cancelled: [],
};

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const notice = useNotice();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminApi.order(Number(id)).then(setOrder), [id]);
  useEffect(() => { load(); }, [load]);

  if (!order) return <Spinner />;
  const o = order.summary;
  const intlPhone = o.phone.replace(/^0/, "20");

  const move = async (to: OrderStatus) => {
    if (to === "Cancelled" && !confirm("Cancel this order? The items go back into stock.")) return;
    setBusy(true);
    try {
      await adminApi.setOrderStatus(order.id, to);
      notice(`Order ${o.number} is now ${to}`);
      await load();
    } catch (e) {
      notice(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-2 text-ink-2 hover:text-ink">
        <ArrowLeft size={18} strokeWidth={1.5} /> Orders
      </Link>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="num flex items-center gap-3 text-[1.7rem] font-medium">{o.number} <StatusBadge status={o.status} /></h1>
          <p className="num mt-1 text-ink-2">Placed {dateTime(o.createdAtUtc)} · Cash on delivery · {order.paymentStatus === "Paid" ? "Paid" : "Not paid yet"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {nextSteps[o.status].map((s) => (
            <Button key={s.to} variant={s.variant} disabled={busy} onClick={() => move(s.to)}>{s.label}</Button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title={`Items (${o.items.reduce((n, i) => n + i.quantity, 0)})`}>
          <ul className="divide-y divide-line">
            {o.items.map((i, n) => (
              <li key={n} className="flex items-center gap-4 py-3">
                {i.imageUrl && <img src={i.imageUrl} alt="" className="h-16 w-12 rounded-lg bg-raised object-cover" />}
                <div className="min-w-0 flex-1">
                  <p>{i.name}</p>
                  <p className="num text-sm text-ink-3">Size {i.size} · {i.colorName} · {money(i.unitPrice)} × {i.quantity}</p>
                </div>
                <span className="num">{money(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="num mt-4 space-y-2 border-t border-line pt-4">
            <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">Delivery</dt><dd>{o.shippingFee === 0 ? "Free" : money(o.shippingFee)}</dd></div>
            <div className="flex justify-between text-lg font-medium"><dt>To collect in cash</dt><dd>{money(o.total)}</dd></div>
          </dl>
        </Panel>

        <div className="space-y-6">
          <Panel title="Customer">
            <p>{o.customerName}</p>
            <p className="num text-ink-2">{o.phone}</p>
            {order.email && <p className="text-ink-2">{order.email}</p>}
            <div className="mt-4 flex gap-2">
              <a href={`tel:${o.phone}`} className="flex h-10 items-center gap-2 rounded-control border border-line-strong px-3 text-[0.95rem] hover:bg-raised"><Phone size={16} strokeWidth={1.5} /> Call</a>
              <a href={`https://wa.me/${intlPhone}`} target="_blank" rel="noreferrer" className="flex h-10 items-center gap-2 rounded-control border border-line-strong px-3 text-[0.95rem] hover:bg-raised"><MessageCircle size={16} strokeWidth={1.5} /> WhatsApp</a>
            </div>
            <p className="mt-3 text-sm text-ink-3">Prefers {order.locale === "ar" ? "Arabic" : "English"}</p>
          </Panel>
          <Panel title="Delivery address">
            <p>{o.addressLine}</p>
            <p className="text-ink-2">{o.city}, {o.governorate}</p>
            {order.notes && <p className="mt-3 rounded-control bg-raised px-3 py-2 text-[0.95rem] text-ink-2">{order.notes}</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
