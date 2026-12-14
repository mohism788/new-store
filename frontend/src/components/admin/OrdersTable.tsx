"use client";

import Link from "next/link";
import { dateTime, money } from "@/lib/admin/api";
import type { AdminOrderRow } from "@/lib/admin/types";
import { StatusBadge } from "./ui";

export function OrdersTable({ rows }: { rows: AdminOrderRow[] }) {
  if (rows.length === 0) return <p className="text-ink-2">No orders yet.</p>;
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[640px] text-[0.95rem]">
        <thead>
          <tr className="text-left text-sm text-ink-3">
            <th className="px-5 pb-3 font-normal">Order</th>
            <th className="pb-3 font-normal">Customer</th>
            <th className="pb-3 font-normal">Placed</th>
            <th className="pb-3 font-normal">Status</th>
            <th className="px-5 pb-3 text-right font-normal">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-t border-line">
          {rows.map((o) => (
            <tr key={o.id} className="transition-colors hover:bg-raised/50">
              <td className="px-5 py-3"><Link href={`/admin/orders/${o.id}`} className="num font-medium hover:text-accent">{o.number}</Link></td>
              <td className="py-3">
                <span className="block">{o.customerName}</span>
                <span className="num block text-sm text-ink-3">{o.phone} · {o.governorate}</span>
              </td>
              <td className="num py-3 text-ink-2">{dateTime(o.createdAtUtc)}</td>
              <td className="py-3"><StatusBadge status={o.status} /></td>
              <td className="num px-5 py-3 text-right">{money(o.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
