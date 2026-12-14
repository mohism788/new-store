"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { OrdersTable } from "@/components/admin/OrdersTable";
import { inputClass, PageHeader, Panel, Spinner } from "@/components/admin/ui";
import { adminApi } from "@/lib/admin/api";
import type { AdminOrderRow, Paged } from "@/lib/admin/types";
import { cn } from "@/lib/cn";
import type { OrderStatus } from "@/lib/types";

const tabs: { value: OrderStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "New", label: "New" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Shipped", label: "Shipped" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
];

export default function OrdersPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const params = useSearchParams();
  const router = useRouter();
  const status = (params.get("status") ?? "") as OrderStatus | "";
  const page = Number(params.get("page") ?? 1);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [data, setData] = useState<Paged<AdminOrderRow> | null>(null);
  const [loadedFor, setLoadedFor] = useState("");
  const key = params.toString();

  useEffect(() => {
    adminApi.orders({ status, q: params.get("q") ?? "", page }).then((d) => {
      setData(d);
      setLoadedFor(key);
    });
  }, [status, page, params, key]);

  const go = (next: Record<string, string>) => {
    const sp = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => (v ? sp.set(k, v) : sp.delete(k)));
    if (!("page" in next)) sp.delete("page");
    router.replace(`/admin/orders?${sp}`);
  };

  return (
    <>
      <PageHeader title="Orders" text="Confirm new orders by phone, then move them along as they ship." />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-control bg-raised p-1">
          {tabs.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => go({ status: t.value })}
              className={cn("h-9 rounded-lg px-3.5 text-[0.92rem] transition-colors", status === t.value ? "bg-card text-ink shadow-soft" : "text-ink-2 hover:text-ink")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); go({ q }); }} className="relative w-full max-w-xs">
          <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, phone or name" className={cn(inputClass, "pl-10")} />
        </form>
      </div>
      <Panel className={cn("transition-opacity duration-200", loadedFor !== key && data && "opacity-60")}>
        {data ? <OrdersTable rows={data.items} /> : <Spinner />}
        {data && data.pages > 1 && (
          <div className="mt-5 flex items-center justify-between text-[0.95rem]">
            <span className="num text-ink-3">Page {data.page} of {data.pages} · {data.total} orders</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => go({ page: String(page - 1) })} className="h-10 rounded-control border border-line-strong px-4 disabled:opacity-40">Previous</button>
              <button disabled={page >= data.pages} onClick={() => go({ page: String(page + 1) })} className="h-10 rounded-control border border-line-strong px-4 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
