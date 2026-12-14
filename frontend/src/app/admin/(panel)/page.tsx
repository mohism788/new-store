"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { Panel, PageHeader, Spinner } from "@/components/admin/ui";
import { useMe } from "@/components/admin/AdminShell";
import { adminApi, money } from "@/lib/admin/api";
import type { Dashboard } from "@/lib/admin/types";
import { cn } from "@/lib/cn";

export default function OverviewPage() {
  const me = useMe();
  const [data, setData] = useState<Dashboard | null>(null);
  useEffect(() => {
    adminApi.dashboard().then(setData);
  }, []);

  if (!data) return <Spinner />;
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const stats = [
    { label: "New orders to confirm", value: String(data.newOrders), href: "/admin/orders?status=New", accent: data.newOrders > 0 },
    { label: "Sales today", value: money(data.salesToday), sub: `${data.ordersToday} orders` },
    { label: "Sales, last 30 days", value: money(data.salesLast30Days), sub: `${data.ordersLast30Days} orders, not counting cancelled` },
  ];

  return (
    <>
      <PageHeader title={today} text={me ? `Signed in as ${me.fullName}` : undefined} />

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((s) => {
          const body = (
            <>
              <p className="text-[0.92rem] text-ink-2">{s.label}</p>
              <p className={cn("num mt-2 text-[1.9rem] font-medium leading-none", s.accent && "text-accent")}>{s.value}</p>
              {s.sub && <p className="num mt-2 text-sm text-ink-3">{s.sub}</p>}
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="rounded-panel border border-line bg-card p-5 transition-colors hover:border-line-strong">{body}</Link>
          ) : (
            <div key={s.label} className="rounded-panel border border-line bg-card p-5">{body}</div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Sales, last 14 days">
          <SalesChart days={data.last14Days} />
        </Panel>
        <Panel title="Running low">
          {data.lowStock.length === 0 ? (
            <p className="text-ink-2">Every size has more than 3 in stock.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.lowStock.map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/admin/products/${l.productId}`} className="min-w-0 hover:text-accent">
                    <span className="block truncate">{l.name}</span>
                    <span className="block text-sm text-ink-3">{l.size} · {l.color}</span>
                  </Link>
                  <span className={cn("num shrink-0 text-sm", l.stock === 0 ? "text-sale" : "text-ink-2")}>{l.stock === 0 ? "Sold out" : `${l.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Latest orders" className="mt-6" action={<Link href="/admin/orders" className="text-[0.95rem] text-accent hover:underline">All orders</Link>}>
        <OrdersTable rows={data.latestOrders} />
      </Panel>
    </>
  );
}

/** Bar chart of daily sales. Today is the accent colour, other days are quiet. */
function SalesChart({ days }: { days: Dashboard["last14Days"] }) {
  const max = Math.max(1, ...days.map((d) => d.sales));
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? days.length - 1;
  const fmt = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(d));

  return (
    <div>
      <p className="num text-sm text-ink-3">{fmt(days[shown].day)}</p>
      <p className="num mt-1 text-xl font-medium">{money(days[shown].sales)} <span className="text-base font-normal text-ink-3">· {days[shown].orders} orders</span></p>
      <div className="mt-5 flex h-48 items-end gap-1.5" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)}>
            <div
              className={cn("min-h-[3px] rounded-t-[4px] transition-colors duration-150", i === days.length - 1 ? "bg-accent" : i === hover ? "bg-ink-3" : "bg-sunk")}
              style={{ height: `${(d.sales / max) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div className="num mt-2 flex justify-between text-xs text-ink-3">
        <span>{fmt(days[0].day)}</span>
        <span>Today</span>
      </div>
    </div>
  );
}
