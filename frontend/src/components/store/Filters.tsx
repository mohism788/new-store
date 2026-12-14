"use client";

import { Check, SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Facets } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Filter sidebar (desktop) / sheet (mobile) and the sort menu.
 * Every change is written to the URL, so filtered pages can be shared and the back button works.
 */
export function Filters({ facets, total, children }: { facets: Facets; total: number; children: React.ReactNode }) {
  const t = useTranslations("listing");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);
  const rtl = useLocale() === "ar";

  const sizes = params.getAll("sizes");
  const colors = params.getAll("colors");
  const inStock = params.get("instock") === "1";
  const sort = params.get("sort") ?? "new";
  const activeCount = sizes.length + colors.length + (inStock ? 1 : 0) + (params.get("min") || params.get("max") ? 1 : 0);

  const update = (mutate: (sp: URLSearchParams) => void) => {
    const sp = new URLSearchParams(params.toString());
    mutate(sp);
    sp.delete("page");
    const s = sp.toString();
    startTransition(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
  };

  const toggle = (key: string, value: string) =>
    update((sp) => {
      const all = sp.getAll(key);
      sp.delete(key);
      (all.includes(value) ? all.filter((v) => v !== value) : [...all, value]).forEach((v) => sp.append(key, v));
    });

  const clear = () => update((sp) => ["sizes", "colors", "instock", "min", "max"].forEach((k) => sp.delete(k)));

  const panel = (
    <div className="space-y-8">
      {facets.sizes.length > 0 && (
        <FilterGroup title={t("size")}>
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => {
              const on = sizes.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle("sizes", s)}
                  className={cn(
                    "num h-10 min-w-12 rounded-control border px-3 text-[0.92rem] transition-[background-color,border-color,color] duration-150 ease-soft",
                    on ? "border-accent bg-accent text-white" : "border-line-strong bg-card text-ink hover:border-accent",
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </FilterGroup>
      )}

      {facets.colors.length > 0 && (
        <FilterGroup title={t("color")}>
          <ul className="space-y-1">
            {facets.colors.map((c) => {
              const on = colors.includes(c.hex);
              return (
                <li key={c.hex}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle("colors", c.hex)}
                    className="flex h-10 w-full items-center gap-3 rounded-control px-2 text-start hover:bg-raised"
                  >
                    <span className={cn("grid size-6 place-items-center rounded-full ring-1 ring-line-strong transition-shadow duration-150", on && "ring-2 ring-accent ring-offset-2 ring-offset-page")} style={{ background: c.hex }}>
                      {on && <Check size={14} strokeWidth={2} className="text-white mix-blend-difference" />}
                    </span>
                    <span className={on ? "text-ink" : "text-ink-2"}>{c.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </FilterGroup>
      )}

      <FilterGroup title={t("price")}>
        <PriceRange
          key={`${params.get("min")}-${params.get("max")}`}
          min={facets.minPrice}
          max={facets.maxPrice}
          valueMin={params.get("min") ?? ""}
          valueMax={params.get("max") ?? ""}
          onApply={(a, b) =>
            update((sp) => {
              if (a) sp.set("min", a);
              else sp.delete("min");
              if (b) sp.set("max", b);
              else sp.delete("max");
            })
          }
        />
      </FilterGroup>

      <label className="flex h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={inStock}
          onChange={() => update((sp) => (inStock ? sp.delete("instock") : sp.set("instock", "1")))}
          className="size-5 accent-[var(--color-accent)]"
        />
        {t("inStockOnly")}
      </label>

      {activeCount > 0 && (
        <button type="button" onClick={clear} className="text-[0.95rem] text-accent underline-offset-4 hover:underline">
          {t("clear")}
        </button>
      )}
    </div>
  );

  useEffect(() => {
    document.body.style.overflow = sheetOpen ? "hidden" : "";
  }, [sheetOpen]);

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
      <aside className="hidden lg:block" aria-label={t("filters")}>
        <div className="sticky top-28">{panel}</div>
      </aside>

      <div>
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-line pb-4">
          <p className="num text-ink-2" aria-live="polite">{t("count", { count: total })}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="flex h-11 items-center gap-2 rounded-control border border-line-strong bg-card px-4 lg:hidden"
            >
              <SlidersHorizontal size={18} strokeWidth={1.5} />
              {t("filter")}
              {activeCount > 0 && <span className="num grid size-5 place-items-center rounded-full bg-accent text-xs text-white">{activeCount}</span>}
            </button>
            <label className="sr-only" htmlFor="sort">{t("sort")}</label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => update((sp) => (e.target.value === "new" ? sp.delete("sort") : sp.set("sort", e.target.value)))}
              className="h-11 rounded-control border border-line-strong bg-card px-3 pe-8 text-[0.95rem] text-ink"
            >
              <option value="new">{t("sortNew")}</option>
              <option value="price-asc">{t("sortPriceAsc")}</option>
              <option value="price-desc">{t("sortPriceDesc")}</option>
              <option value="name">{t("sortName")}</option>
            </select>
          </div>
        </div>

        <div className={cn("transition-opacity duration-300", pending && "opacity-50")}>{children}</div>
      </div>

      <AnimatePresence>
        {sheetOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheetOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t("filters")}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.4, ease }}
              className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-[20px] bg-page"
              dir={rtl ? "rtl" : "ltr"}
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <h2 className="text-lg font-medium">{t("filters")}</h2>
                <button type="button" onClick={() => setSheetOpen(false)} className="grid size-11 place-items-center rounded-control hover:bg-raised" aria-label="Close">
                  <X size={22} strokeWidth={1.5} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-6">{panel}</div>
              <div className="border-t border-line p-4">
                <button type="button" onClick={() => setSheetOpen(false)} className="num h-13 w-full rounded-control bg-accent font-medium text-white">
                  {t("apply", { count: total })}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-[0.95rem] font-medium">{title}</legend>
      {children}
    </fieldset>
  );
}

function PriceRange({ min, max, valueMin, valueMax, onApply }: { min: number; max: number; valueMin: string; valueMax: string; onApply: (a: string, b: string) => void }) {
  const t = useTranslations("listing");
  // The parent remounts this (via key) when the URL changes, so local state starts fresh.
  const [a, setA] = useState(valueMin);
  const [b, setB] = useState(valueMax);
  const commit = () => (a !== valueMin || b !== valueMax) && onApply(a, b);

  const field = (label: string, value: string, set: (v: string) => void, placeholder: number) => (
    <label className="flex-1">
      <span className="mb-1 block text-sm text-ink-3">{label}</span>
      <input
        inputMode="numeric"
        value={value}
        placeholder={String(Math.round(placeholder))}
        onChange={(e) => set(e.target.value.replace(/[^\d]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="num h-11 w-full rounded-control border border-line-strong bg-card px-3 text-ink placeholder:text-ink-3"
      />
    </label>
  );

  return (
    <div className="flex gap-3">
      {field(t("min"), a, setA, min)}
      {field(t("max"), b, setB, max)}
    </div>
  );
}
