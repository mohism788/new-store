"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { inputClass, justAddedClass, PageHeader, Panel, Spinner, useJustAdded } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/Button";
import { adminApi, money } from "@/lib/admin/api";
import type { AdminCategory, AdminProductRow, Paged } from "@/lib/admin/types";
import { cn } from "@/lib/cn";

export default function ProductsPage() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [data, setData] = useState<Paged<AdminProductRow> | null>(null);
  const router = useRouter();
  const [justAdded, markAdded] = useJustAdded<number>();
  // The editor sends ?created=<id> after creating a product; highlight that row once the list has loaded.
  const created = useRef<number | null>(
    typeof window === "undefined" ? null : Number(new URLSearchParams(window.location.search).get("created")) || null,
  );

  useEffect(() => {
    // Drop ?created from the address so a refresh doesn't highlight it again.
    if (created.current) router.replace("/admin/products", { scroll: false });
  }, [router]);
  useEffect(() => { adminApi.categories().then(setCategories); }, []);
  useEffect(() => {
    adminApi.products({ q: search, categoryId, page }).then((d) => {
      setData(d);
      if (created.current) {
        markAdded(created.current);
        created.current = null;
      }
    });
  }, [search, categoryId, page, markAdded]);

  return (
    <>
      <PageHeader
        title="Products"
        text="Add products with their sizes, colours, stock and photos."
        action={<Link href="/admin/products/new" className={buttonClass("primary")}><Plus size={18} strokeWidth={1.5} /> New product</Link>}
      />
      <div className="mb-5 flex flex-wrap gap-3">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(q); }} className="relative w-full max-w-xs">
          <Search size={18} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className={cn(inputClass, "pl-10")} />
        </form>
        <select value={categoryId} onChange={(e) => { setPage(1); setCategoryId(e.target.value ? Number(e.target.value) : ""); }} className={cn(inputClass, "w-auto")}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
        </select>
      </div>

      <Panel>
        {!data ? <Spinner /> : data.items.length === 0 ? <p className="text-ink-2">No products found.</p> : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[720px] text-[0.95rem]">
              <thead>
                <tr className="text-left text-sm text-ink-3">
                  <th className="px-5 pb-3 font-normal">Product</th>
                  <th className="pb-3 font-normal">Category</th>
                  <th className="pb-3 text-right font-normal">Price</th>
                  <th className="pb-3 text-right font-normal">In stock</th>
                  <th className="px-5 pb-3 font-normal">Shown in store</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-t border-line">
                {data.items.map((p) => (
                  <tr key={p.id} data-just-added={justAdded === p.id || undefined} className={cn(justAddedClass(justAdded === p.id), "hover:bg-raised/50")}>
                    <td className="px-5 py-3">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:text-accent">
                        {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-14 w-11 rounded-md bg-raised object-cover" /> : <span className="h-14 w-11 rounded-md bg-raised" />}
                        <span>
                          {p.nameEn}
                          {p.isFeatured && <span className="ml-2 text-sm text-ink-3">Featured</span>}
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 text-ink-2">{p.categoryName}</td>
                    <td className="num py-3 text-right">
                      {p.salePrice ? <><span className="text-sale">{money(p.salePrice)}</span> <s className="text-sm text-ink-3">{money(p.price)}</s></> : money(p.price)}
                    </td>
                    <td className={cn("num py-3 text-right", p.totalStock === 0 && "text-sale")}>{p.totalStock}</td>
                    <td className="px-5 py-3">{p.isActive ? <span className="text-ink-2">Yes</span> : <span className="text-ink-3">Hidden</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.pages > 1 && (
          <div className="mt-5 flex items-center justify-between">
            <span className="num text-ink-3">Page {data.page} of {data.pages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="h-10 rounded-control border border-line-strong px-4 disabled:opacity-40">Previous</button>
              <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="h-10 rounded-control border border-line-strong px-4 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
