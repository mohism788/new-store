"use client";

import { useEffect, useMemo, useState } from "react";
import { errorText, Field, inputClass, PageHeader, Panel, Spinner, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi, money } from "@/lib/admin/api";
import type { AdminProductRow } from "@/lib/admin/types";
import { cn } from "@/lib/cn";

/** Put several products on sale at once, or end their sale. */
export default function SalesPage() {
  const notice = useNotice();
  const [rows, setRows] = useState<AdminProductRow[] | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [percent, setPercent] = useState(20);
  const [endsAt, setEndsAt] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => adminApi.products({ pageSize: 100 }).then((p) => setRows(p.items));
  useEffect(() => { load(); }, []);

  const onSale = useMemo(() => rows?.filter((r) => r.salePrice) ?? [], [rows]);
  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const run = async (kind: "apply" | "clear") => {
    if (selected.size === 0) return;
    setBusy(true);
    try {
      const ids = [...selected];
      const r = kind === "apply"
        ? await adminApi.applySale(ids, percent, endsAt ? new Date(`${endsAt}T23:59:59`).toISOString() : null)
        : await adminApi.clearSale(ids);
      notice(kind === "apply" ? `${r.updated} products are now ${percent}% off` : `Sale ended for ${r.updated} products`);
      setSelected(new Set());
      load();
    } catch (e) {
      notice(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Sales" text={`Choose products, then set a discount. ${onSale.length} products are on sale now and appear on the store's Sale page.`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Panel title="Products" action={<span className="num text-sm text-ink-3">{selected.size} selected</span>}>
          {!rows ? <Spinner /> : (
            <ul className="-my-2 divide-y divide-line">
              {rows.map((r) => (
                <li key={r.id}>
                  <label className="flex cursor-pointer items-center gap-4 py-2.5">
                    <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} className="size-5 accent-[var(--color-accent)]" />
                    {r.imageUrl && <img src={r.imageUrl} alt="" className="h-12 w-10 rounded-md bg-raised object-cover" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{r.nameEn}</span>
                      <span className="block text-sm text-ink-3">{r.categoryName}</span>
                    </span>
                    <span className="num text-right">
                      {r.salePrice ? <><span className="text-sale">{money(r.salePrice)}</span><s className="block text-sm text-ink-3">{money(r.price)}</s></> : money(r.price)}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="space-y-6 xl:sticky xl:top-8 xl:self-start">
          <Panel title="Discount">
            <Field label="Percent off">
              <div className="flex flex-wrap gap-2">
                {[10, 15, 20, 25, 30, 40, 50].map((n) => (
                  <button key={n} type="button" onClick={() => setPercent(n)} className={cn("num h-10 rounded-control border px-3", percent === n ? "border-accent bg-accent text-white" : "border-line-strong hover:border-accent")}>{n}%</button>
                ))}
              </div>
            </Field>
            <Field className="mt-4" label="Ends on (optional)" hint="Leave empty to keep the sale until you end it">
              <input type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputClass} />
            </Field>
            <Button className="mt-5 w-full" disabled={busy || selected.size === 0} onClick={() => run("apply")}>Put {selected.size || ""} on sale</Button>
            <Button variant="secondary" className="mt-2 w-full" disabled={busy || selected.size === 0} onClick={() => run("clear")}>End sale for selected</Button>
          </Panel>
        </div>
      </div>
    </>
  );
}
