"use client";

import { ArrowLeft, MessageCircle, Phone, Undo2 } from "lucide-react";
import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { errorText, Field, inputClass, Modal, Panel, Spinner, StatusBadge, useNotice } from "@/components/admin/ui";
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

/** One step back, for a status marked by mistake. */
const undoStep: Record<OrderStatus, { to: OrderStatus; label: string } | null> = {
  New: null,
  Confirmed: { to: "New", label: "Undo confirmation" },
  Shipped: { to: "Confirmed", label: "Undo shipping" },
  Delivered: { to: "Shipped", label: "Undo delivery" },
  Cancelled: { to: "New", label: "Reopen order" },
};

/** A status change waiting for the admin to type their password. */
type Pending = { to: OrderStatus; label: string; title: string; note?: string; isUndo: boolean };

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const notice = useNotice();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const closeDialog = useCallback(() => setPending(null), []);

  const load = useCallback(() => adminApi.order(Number(id)).then(setOrder), [id]);
  useEffect(() => { load(); }, [load]);

  if (!order) return <Spinner />;
  const o = order.summary;
  const intlPhone = o.phone.replace(/^0/, "20");

  // Every status change asks for the admin's password first (see PasswordDialog below).
  const ask = (to: OrderStatus, label: string, isUndo: boolean) => {
    const cancelling = to === "Cancelled";
    const reopening = isUndo && o.status === "Cancelled";
    setPending({
      to,
      label,
      isUndo,
      title: cancelling ? "Cancel order?" : reopening ? "Reopen order?" : `${label}?`,
      note: cancelling ? "The items go back into stock." : reopening ? "Its items will be taken from stock again." : undefined,
    });
  };

  /** Sends the change. Throws on a wrong password so the dialog can show it and stay open. */
  const apply = async (p: Pending, password: string) => {
    setBusy(true);
    try {
      await adminApi.setOrderStatus(order.id, p.to, password);
      setPending(null);
      notice(p.isUndo ? `Order ${o.number} is back to ${p.to}` : `Order ${o.number} is now ${p.to}`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PasswordDialog pending={pending} busy={busy} onClose={closeDialog} onConfirm={apply} />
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
            <Button key={s.to} variant={s.variant} disabled={busy} onClick={() => ask(s.to, s.label, false)}>{s.label}</Button>
          ))}
          {undoStep[o.status] && (
            <Button variant="ghost" disabled={busy} onClick={() => ask(undoStep[o.status]!.to, undoStep[o.status]!.label, true)}>
              <Undo2 size={16} strokeWidth={1.5} /> {undoStep[o.status]!.label}
            </Button>
          )}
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

/** Asks the signed-in admin for their password before a status change goes through. */
function PasswordDialog({ pending, busy, onClose, onConfirm }: {
  pending: Pending | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: (p: Pending, password: string) => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Start clean each time it opens (reset while rendering, React's pattern for "state follows a prop")...
  const [shown, setShown] = useState(pending);
  if (pending !== shown) {
    setShown(pending);
    if (pending) {
      setPassword("");
      setError(null);
    }
  }
  // ...with the cursor in the password field.
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [pending]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending || busy) return;
    setError(null);
    try {
      await onConfirm(pending, password);
    } catch (err) {
      setError(errorText(err));
      setPassword("");
      inputRef.current?.focus();
    }
  };

  return (
    <Modal open={pending !== null} title={pending?.title ?? ""} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {pending?.note && <p className="text-ink-2">{pending.note}</p>}
        <Field label="Your password" error={error ?? undefined}>
          <input
            ref={inputRef}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || password === ""}>{pending?.label}</Button>
        </div>
      </form>
    </Modal>
  );
}
