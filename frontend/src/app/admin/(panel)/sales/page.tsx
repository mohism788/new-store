"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Field, FormAlert, inputClass, invalid, FieldError, PageHeader, Panel, Spinner, useFormErrors, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi, money } from "@/lib/admin/api";
import type { AdminProductRow } from "@/lib/admin/types";
import { cn } from "@/lib/cn";

const PRESETS = [10, 15, 20, 25, 30, 40, 50];

/** A whole number from 1 to 90, or null. */
const parsePercent = (text: string) => {
  const n = Number(text);
  return text.trim() !== "" && Number.isInteger(n) && n >= 1 && n <= 90 ? n : null;
};

/** The sale price the server will set: rounded to whole pounds, halves up (same as the API). */
const salePrice = (price: number, percent: number) => Math.round((price * (100 - percent)) / 100);

/** Put several products on sale at once, or end their sale. */
export default function SalesPage() {
  const notice = useNotice();
  const [rows, setRows] = useState<AdminProductRow[] | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  // The discount as typed. Presets fill it in; "Custom" lets you type any whole number.
  const [percentText, setPercentText] = useState("20");
  const [custom, setCustom] = useState(false);
  const customInput = useRef<HTMLInputElement>(null);
  const percent = parsePercent(percentText);
  const [endsAt, setEndsAt] = useState("");
  const [busy, setBusy] = useState(false);
  const form = useFormErrors();

  const load = () => adminApi.products({ pageSize: 100 }).then((p) => setRows(p.items));
  useEffect(() => { load(); }, []);

  const preview = useMemo(() => rows?.filter((r) => selected.has(r.id)) ?? [], [rows, selected]);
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
    const today = new Date().toISOString().slice(0, 10);
    if (kind === "apply") {
      const problems: Record<string, string> = {};
      if (percent === null) problems.percentOff = "Enter a whole number from 1 to 90";
      if (endsAt && endsAt < today) problems.endsAtUtc = "Choose today or a later date";
      if (!form.check(problems)) return;
    }
    setBusy(true);
    try {
      const ids = [...selected];
      const r = kind === "apply"
        ? await adminApi.applySale(ids, percent!, endsAt ? new Date(`${endsAt}T23:59:59`).toISOString() : null)
        : await adminApi.clearSale(ids);
      notice(kind === "apply" ? `${r.updated} products are now ${percent}% off` : `Sale ended for ${r.updated} products`);
      setSelected(new Set());
      form.reset();
      load();
    } catch (e) {
      form.fromError(e);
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
            {form.alert && <div className="mb-4"><FormAlert>{form.alert}</FormAlert></div>}
            <div role="group" aria-labelledby="percent-label">
              <span id="percent-label" className="mb-1.5 block text-[0.92rem] text-ink-2">Percent off</span>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((n) => {
                  const on = !custom && percent === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={on}
                      onClick={() => { setCustom(false); setPercentText(String(n)); form.clear("percentOff"); }}
                      className={cn("num h-10 rounded-control border px-3", on ? "border-accent bg-accent text-white" : "border-line-strong hover:border-accent")}
                    >
                      {n}%
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={custom}
                  onClick={() => { setCustom(true); setTimeout(() => customInput.current?.select(), 0); }}
                  className={cn("h-10 rounded-control border px-3", custom ? "border-accent bg-accent text-white" : "border-line-strong hover:border-accent")}
                >
                  Custom
                </button>
              </div>
              {custom && (
                <label className="mt-3 block">
                  <span className="sr-only">Custom percent off</span>
                  <span className="relative block w-32">
                    {(() => {
                      const box = (
                        <input
                          ref={customInput}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={90}
                          step={1}
                          autoFocus
                          value={percentText}
                          onChange={(e) => { setPercentText(e.target.value); form.clear("percentOff"); }}
                          className={cn(inputClass, "num pr-9")}
                        />
                      );
                      return form.errors.percentOff ? invalid(box, "percent-error") : box;
                    })()}
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-3">%</span>
                  </span>
                </label>
              )}
              {form.errors.percentOff && <FieldError id="percent-error">{form.errors.percentOff}</FieldError>}
              {percent !== null && preview.length > 0 && (
                <ul className="num mt-3 space-y-1 text-sm text-ink-2" aria-label="New prices">
                  {preview.slice(0, 3).map((r) => (
                    <li key={r.id} className="flex justify-between gap-3">
                      <span className="truncate">{r.nameEn}</span>
                      <span className="shrink-0">{money(r.price)} → <span className="text-sale">{money(salePrice(r.price, percent))}</span></span>
                    </li>
                  ))}
                  {preview.length > 3 && <li className="text-ink-3">and {preview.length - 3} more</li>}
                </ul>
              )}
            </div>
            <Field className="mt-4" label="Ends on (optional)" error={form.errors.endsAtUtc} hint="Leave empty to keep the sale until you end it">
              <input type="date" value={endsAt} onChange={(e) => { setEndsAt(e.target.value); form.clear("endsAtUtc"); }} className={inputClass} />
            </Field>
            <Button className="mt-5 w-full" disabled={busy || selected.size === 0} onClick={() => run("apply")}>Put {selected.size || ""} on sale{percent !== null ? ` at ${percent}% off` : ""}</Button>
            <Button variant="secondary" className="mt-2 w-full" disabled={busy || selected.size === 0} onClick={() => run("clear")}>End sale for selected</Button>
          </Panel>
        </div>
      </div>
    </>
  );
}
