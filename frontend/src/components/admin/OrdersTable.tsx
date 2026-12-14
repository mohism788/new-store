"use client";

import { ChevronRight } from "lucide-react";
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
            <th className="pb-3 ps-5 text-right font-normal">Total</th>
            <th className="w-10 pb-3" aria-hidden />
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-t border-line">
          {rows.map((o) => (
            // The whole row opens the order: the number link stretches over it (after:absolute inset-0),
            // so it stays a real link for the keyboard, middle-click and "open in new tab".
            <tr
              key={o.id}
              className="group relative cursor-pointer transition-colors duration-200 hover:bg-raised focus-within:bg-raised"
            >
              <td className="px-5 py-3">
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="num font-medium underline-offset-4 after:absolute after:inset-0 after:content-[''] group-hover:underline"
                >
                  {o.number}
                </Link>
              </td>
              <td className="py-3">
                <span className="block">{o.customerName}</span>
                <span className="num block text-sm text-ink-3">{o.phone} · {o.governorate}</span>
              </td>
              <td className="num py-3 text-ink-2">{dateTime(o.createdAtUtc)}</td>
              <td className="py-3"><StatusBadge status={o.status} /></td>
              <td className="num py-3 ps-5 text-right">{money(o.total)}</td>
              <td className="w-10 py-3 pe-4">
                <ChevronRight
                  size={18}
                  strokeWidth={1.5}
                  aria-hidden
                  className="-translate-x-1 text-ink-3 opacity-40 transition duration-200 group-hover:translate-x-0 group-hover:text-ink group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
