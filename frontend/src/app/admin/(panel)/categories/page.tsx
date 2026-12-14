"use client";

import { Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { errorText, Field, inputClass, Modal, PageHeader, Panel, Spinner, Toggle, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi } from "@/lib/admin/api";
import type { AdminCategory } from "@/lib/admin/types";
import { cn } from "@/lib/cn";

const blank: Partial<AdminCategory> = { nameEn: "", nameAr: "", slug: "", descriptionEn: "", descriptionAr: "", sortOrder: 0, isActive: true, imageUrl: null };

export default function CategoriesPage() {
  const notice = useNotice();
  const [rows, setRows] = useState<AdminCategory[] | null>(null);
  const [editing, setEditing] = useState<Partial<AdminCategory> | null>(null);
  const load = () => adminApi.categories().then(setRows);
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing) return;
    try {
      await adminApi.saveCategory(editing.id ?? null, { ...editing, slug: editing.slug || undefined });
      notice("Category saved");
      setEditing(null);
      load();
    } catch (e) {
      notice(errorText(e), "error");
    }
  };

  const remove = async () => {
    if (!editing?.id || !confirm("Delete this category?")) return;
    try {
      await adminApi.deleteCategory(editing.id);
      notice("Category deleted");
      setEditing(null);
      load();
    } catch (e) {
      notice(errorText(e), "error");
    }
  };

  const set = (patch: Partial<AdminCategory>) => setEditing((c) => ({ ...c, ...patch }));

  return (
    <>
      <PageHeader title="Categories" text="The groups shown in the store menu, in this order." action={<Button onClick={() => setEditing({ ...blank, sortOrder: (rows?.length ?? 0) + 1 })}><Plus size={18} strokeWidth={1.5} /> New category</Button>} />
      <Panel>
        {!rows ? <Spinner /> : (
          <ul className="-my-2 divide-y divide-line">
            {rows.map((c) => (
              <li key={c.id} className="flex items-center gap-4 py-3">
                {c.imageUrl ? <img src={c.imageUrl} alt="" className="size-12 rounded-lg bg-raised object-cover" /> : <span className="size-12 rounded-lg bg-raised" />}
                <div className="min-w-0 flex-1">
                  <p>{c.nameEn} <span className="text-ink-3" lang="ar">· {c.nameAr}</span></p>
                  <p className="num text-sm text-ink-3">{c.productCount} products{!c.isActive && " · Hidden"}</p>
                </div>
                <button type="button" onClick={() => setEditing(c)} className="flex h-10 items-center gap-2 rounded-control px-3 text-ink-2 hover:bg-raised hover:text-ink">
                  <Pencil size={16} strokeWidth={1.5} /> Edit
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Modal open={!!editing} title={editing?.id ? "Edit category" : "New category"} onClose={() => setEditing(null)}>
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Name in English"><input value={editing.nameEn ?? ""} onChange={(e) => set({ nameEn: e.target.value })} className={inputClass} /></Field>
              <Field label="Name in Arabic"><input dir="rtl" value={editing.nameAr ?? ""} onChange={(e) => set({ nameAr: e.target.value })} className={inputClass} /></Field>
            </div>
            <Field label="Short description in English"><input value={editing.descriptionEn ?? ""} onChange={(e) => set({ descriptionEn: e.target.value })} className={inputClass} /></Field>
            <Field label="Short description in Arabic"><input dir="rtl" value={editing.descriptionAr ?? ""} onChange={(e) => set({ descriptionAr: e.target.value })} className={inputClass} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Link name" hint="Empty = from the English name"><input value={editing.slug ?? ""} onChange={(e) => set({ slug: e.target.value.toLowerCase() })} className={inputClass} /></Field>
              <Field label="Position in menu"><input type="number" value={editing.sortOrder ?? 0} onChange={(e) => set({ sortOrder: Number(e.target.value) })} className={cn(inputClass, "num")} /></Field>
            </div>
            <Field label="Cover image address" hint="Copy a product photo address, e.g. /uploads/products/…"><input value={editing.imageUrl ?? ""} onChange={(e) => set({ imageUrl: e.target.value || null })} className={inputClass} /></Field>
            <Toggle checked={editing.isActive ?? true} onChange={(v) => set({ isActive: v })} label="Show in the store" />
            <div className="flex items-center justify-between pt-2">
              {editing.id ? <button type="button" onClick={remove} className="h-11 rounded-control px-3 text-sale hover:bg-sale-soft">Delete</button> : <span />}
              <Button onClick={save}>Save</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
