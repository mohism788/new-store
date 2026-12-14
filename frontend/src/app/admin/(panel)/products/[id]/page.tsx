"use client";

import { ArrowLeft, ArrowRight, ImagePlus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { errorText, Field, FieldError, FormAlert, inputClass, invalid, Panel, Spinner, Toggle, useFormErrors, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi } from "@/lib/admin/api";
import type { AdminCategory, AdminImage, AdminProduct, AdminVariant } from "@/lib/admin/types";
import { cn } from "@/lib/cn";
import type { FieldErrors } from "@/lib/fieldErrors";

const ADULT = ["S", "M", "L", "XL"];
const KIDS = ["2-3Y", "4-5Y", "6-7Y", "8-10Y"];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The same rules the server applies, checked before sending so most mistakes show at once. */
function validate(p: AdminProduct): FieldErrors {
  const e: FieldErrors = {};
  if (!p.nameEn.trim()) e.nameEn = "Enter the English name";
  if (!p.nameAr.trim()) e.nameAr = "Enter the Arabic name";
  if (p.slug && !SLUG.test(p.slug)) e.slug = "Use lowercase letters, numbers and dashes, e.g. cloud-plaid-set";
  if (!(Number(p.price) > 0)) e.price = "Enter a price above 0";
  if (p.salePrice !== null) {
    if (!(Number(p.salePrice) > 0)) e.salePrice = "Enter a sale price above 0, or leave it empty";
    else if (Number(p.price) > 0 && Number(p.salePrice) >= Number(p.price)) e.salePrice = "Must be lower than the price";
  }
  if (!p.categoryId) e.categoryId = "Choose a category";
  if (p.variants.length === 0) e.variants = "Add at least one size";
  const seen = new Set<string>();
  p.variants.forEach((v, i) => {
    if (!v.size.trim()) e[`variants[${i}].size`] = "Required";
    if (!v.colorNameEn.trim()) e[`variants[${i}].colorNameEn`] = "Required";
    if (!v.colorNameAr.trim()) e[`variants[${i}].colorNameAr`] = "Required";
    if (!Number.isInteger(Number(v.stock)) || Number(v.stock) < 0) e[`variants[${i}].stock`] = "0 or more";
    const key = `${v.size.trim().toUpperCase()}|${v.colorHex.toUpperCase()}`;
    if (v.size.trim() && seen.has(key)) e[`variants[${i}].size`] = "Listed twice";
    seen.add(key);
  });
  return e;
}

const blank: AdminProduct = {
  id: 0, slug: "", nameEn: "", nameAr: "", descriptionEn: "", descriptionAr: "", price: 0, salePrice: null, saleEndsAtUtc: null,
  categoryId: 0, isActive: true, isFeatured: false, images: [], variants: [],
};

export default function ProductEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const isNew = id === "new";
  const router = useRouter();
  const notice = useNotice();
  const [p, setP] = useState<AdminProduct | null>(isNew ? blank : null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [saving, setSaving] = useState(false);
  // On a new product, photos are picked first and uploaded right after the product is created.
  const [queued, setQueued] = useState<File[]>([]);
  const form = useFormErrors();
  const err = form.errors;

  useEffect(() => {
    adminApi.categories().then((c) => {
      setCategories(c);
      if (isNew) setP((x) => (x && !x.categoryId && c[0] ? { ...x, categoryId: c[0].id } : x));
    });
    if (!isNew) adminApi.product(Number(id)).then(setP);
  }, [id, isNew]);

  if (!p) return <Spinner />;
  const set = <K extends keyof AdminProduct>(k: K, v: AdminProduct[K]) => {
    setP({ ...p, [k]: v });
    form.clear(k, ...(k === "price" ? ["salePrice"] : []), ...(k === "variants" ? ["variants"] : []));
  };
  const setVariant = (i: number, patch: Partial<AdminVariant>) => {
    setP({ ...p, variants: p.variants.map((v, n) => (n === i ? { ...v, ...patch } : v)) });
    form.clear(...Object.keys(patch).map((k) => `variants[${i}].${k}`));
  };
  // Removing a row shifts the rows after it, so their messages would point at the wrong row: start fresh.
  const removeVariant = (i: number) => {
    setP({ ...p, variants: p.variants.filter((_, n) => n !== i) });
    if (Object.keys(err).some((k) => k.startsWith("variants["))) form.reset();
  };
  const cellError = (i: number, k: keyof AdminVariant) => err[`variants[${i}].${k}`];
  const cell = (i: number, k: keyof AdminVariant, input: React.ReactElement) => {
    const message = cellError(i, k);
    const id = `variant-${i}-${k}-error`;
    return (
      <>
        {message ? invalid(input, id) : input}
        {message && <FieldError id={id}>{message}</FieldError>}
      </>
    );
  };

  const addSizes = (sizes: string[]) => {
    const base = p.variants.at(-1) ?? { colorNameEn: "", colorNameAr: "", colorHex: "#C9B9A6" };
    const existing = new Set(p.variants.map((v) => `${v.size}|${v.colorHex}`));
    const rows = sizes
      .filter((s) => !existing.has(`${s}|${base.colorHex}`))
      .map((size) => ({ id: null, size, colorNameEn: base.colorNameEn, colorNameAr: base.colorNameAr, colorHex: base.colorHex, sku: null, stock: 0 }));
    set("variants", [...p.variants, ...rows]);
  };

  const save = async () => {
    if (!form.check(validate(p))) return;
    setSaving(true);
    try {
      const body = {
        nameEn: p.nameEn, nameAr: p.nameAr, slug: p.slug || null, descriptionEn: p.descriptionEn, descriptionAr: p.descriptionAr,
        price: Number(p.price), salePrice: p.salePrice ? Number(p.salePrice) : null,
        saleEndsAtUtc: p.salePrice && p.saleEndsAtUtc ? new Date(p.saleEndsAtUtc).toISOString() : null,
        categoryId: p.categoryId, isActive: p.isActive, isFeatured: p.isFeatured,
        variants: p.variants.map((v) => ({ ...v, stock: Number(v.stock) || 0 })),
      };
      const { id: savedId } = await adminApi.saveProduct(isNew ? null : p.id, body);
      form.reset();
      if (!isNew) {
        setP(await adminApi.product(savedId));
        notice(`Changes to ${p.nameEn} saved`);
        setSaving(false);
        return;
      }

      // New product: upload the chosen photos, then go back to the list and point at the new row.
      if (queued.length) {
        try {
          await adminApi.uploadImages(savedId, queued);
        } catch (e) {
          // The product exists; send them to its page so they can add the photos again.
          notice(`${p.nameEn} was created, but the photos did not upload: ${errorText(e)}`, "error");
          router.push(`/admin/products/${savedId}`);
          return;
        }
      }
      const created = await adminApi.product(savedId);
      notice(`Product created: ${created.nameEn}`, "ok", {
        actions: [
          { label: "Open", href: `/admin/products/${savedId}` },
          { label: "View in store", href: `/en/p/${created.slug}`, external: true },
        ],
      });
      router.push(`/admin/products?created=${savedId}`);
      // Leave the button disabled while the page changes, so a second click can't create a copy.
    } catch (e) {
      form.fromError(e);
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm("Delete this product? If it was ever ordered it will be hidden instead.")) return;
    try {
      const { deleted } = await adminApi.deleteProduct(p.id);
      notice(deleted ? "Product deleted" : "Product hidden, because it appears in past orders");
      router.replace("/admin/products");
    } catch (e) {
      notice(errorText(e), "error");
    }
  };

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-2 text-ink-2 hover:text-ink">
        <ArrowLeft size={18} strokeWidth={1.5} /> Products
      </Link>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[1.7rem] font-medium">{isNew ? "New product" : p.nameEn || "Product"}</h1>
        <div className="flex gap-2">
          {!isNew && <a href={`/en/p/${p.slug}`} target="_blank" className="flex h-11 items-center rounded-control px-4 text-ink-2 hover:bg-raised">View in store</a>}
          <Button onClick={save} disabled={saving}>{saving ? "Saving" : "Save"}</Button>
        </div>
      </div>
      {form.alert && <div className="-mt-4 mb-6"><FormAlert>{form.alert}</FormAlert></div>}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Panel title="Name and description">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name in English" error={err.nameEn}><input value={p.nameEn} onChange={(e) => set("nameEn", e.target.value)} className={inputClass} /></Field>
              <Field label="Name in Arabic" error={err.nameAr}><input dir="rtl" lang="ar" value={p.nameAr} onChange={(e) => set("nameAr", e.target.value)} className={inputClass} /></Field>
              <Field label="Description in English"><textarea rows={6} value={p.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} className={cn(inputClass, "h-auto py-2.5")} /></Field>
              <Field label="Description in Arabic"><textarea dir="rtl" lang="ar" rows={6} value={p.descriptionAr} onChange={(e) => set("descriptionAr", e.target.value)} className={cn(inputClass, "h-auto py-2.5")} /></Field>
            </div>
            <Field className="mt-4" label="Link name" error={err.slug} hint="Part of the page address, e.g. cloud-plaid-set. Leave empty to make one from the English name.">
              <input value={p.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} className={inputClass} />
            </Field>
          </Panel>

          <Panel
            title="Sizes, colours and stock"
            action={
              <div className="flex gap-2 text-sm">
                <button type="button" onClick={() => addSizes(ADULT)} className="h-9 rounded-lg border border-line-strong px-3 hover:bg-raised">+ S to XL</button>
                <button type="button" onClick={() => addSizes(KIDS)} className="h-9 rounded-lg border border-line-strong px-3 hover:bg-raised">+ Kids sizes</button>
                <button type="button" onClick={() => addSizes(["One size"])} className="h-9 rounded-lg border border-line-strong px-3 hover:bg-raised">+ One size</button>
              </div>
            }
          >
            {err.variants && <div className="mb-3"><FieldError>{err.variants}</FieldError></div>}
            {p.variants.length === 0 ? (
              <p className="text-ink-2">No sizes yet. Use the buttons above to add a set of sizes, then set the colour and stock.</p>
            ) : (
              <div className="-mx-5 overflow-x-auto">
                <table className="w-full min-w-[720px] text-[0.95rem]">
                  <thead>
                    <tr className="text-left text-sm text-ink-3">
                      <th className="px-5 pb-2 font-normal">Size</th>
                      <th className="pb-2 font-normal">Colour</th>
                      <th className="pb-2 font-normal">Colour (English)</th>
                      <th className="pb-2 font-normal">Colour (Arabic)</th>
                      <th className="pb-2 font-normal">In stock</th>
                      <th className="px-5 pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {p.variants.map((v, i) => (
                      <tr key={v.id ?? `new-${i}`}>
                        <td className="py-1.5 pl-5 pr-2 align-top">{cell(i, "size", <input aria-label="Size" value={v.size} onChange={(e) => setVariant(i, { size: e.target.value })} className={cn(inputClass, "w-24")} />)}</td>
                        <td className="px-2 py-1.5 align-top"><input type="color" aria-label="Colour" value={v.colorHex} onChange={(e) => setVariant(i, { colorHex: e.target.value.toUpperCase() })} className="h-11 w-14 cursor-pointer rounded-control border border-line-strong bg-card p-1" /></td>
                        <td className="px-2 py-1.5 align-top">{cell(i, "colorNameEn", <input aria-label="Colour in English" value={v.colorNameEn} onChange={(e) => setVariant(i, { colorNameEn: e.target.value })} className={inputClass} />)}</td>
                        <td className="px-2 py-1.5 align-top">{cell(i, "colorNameAr", <input aria-label="Colour in Arabic" dir="rtl" value={v.colorNameAr} onChange={(e) => setVariant(i, { colorNameAr: e.target.value })} className={inputClass} />)}</td>
                        <td className="px-2 py-1.5 align-top">{cell(i, "stock", <input aria-label="In stock" type="number" min={0} step={1} value={v.stock} onChange={(e) => setVariant(i, { stock: Number(e.target.value) })} className={cn(inputClass, "num w-24")} />)}</td>
                        <td className="py-1.5 pl-2 pr-5 align-top">
                          <button type="button" onClick={() => removeVariant(i)} className="grid size-10 place-items-center rounded-control text-ink-3 hover:bg-raised hover:text-sale" aria-label="Remove size">
                            <Trash2 size={17} strokeWidth={1.5} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <button type="button" onClick={() => set("variants", [...p.variants, { id: null, size: "", colorNameEn: p.variants.at(-1)?.colorNameEn ?? "", colorNameAr: p.variants.at(-1)?.colorNameAr ?? "", colorHex: p.variants.at(-1)?.colorHex ?? "#C9B9A6", sku: null, stock: 0 }])} className="mt-3 flex h-10 items-center gap-2 rounded-control px-3 text-accent hover:bg-accent-soft">
              <Plus size={18} strokeWidth={1.5} /> Add a row
            </button>
          </Panel>

          {isNew ? (
            <NewPhotos files={queued} onChange={setQueued} />
          ) : (
            <Photos productId={p.id} images={p.images} onChange={(images) => set("images", images)} />
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Price">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Price (EGP)" error={err.price}><input type="number" min={0} value={p.price || ""} onChange={(e) => set("price", Number(e.target.value))} className={cn(inputClass, "num")} /></Field>
              <Field label="Sale price" error={err.salePrice} hint="Leave empty for no sale"><input type="number" min={0} value={p.salePrice ?? ""} onChange={(e) => set("salePrice", e.target.value ? Number(e.target.value) : null)} className={cn(inputClass, "num")} /></Field>
            </div>
            {p.salePrice ? (
              <Field className="mt-4" label="Sale ends (optional)" error={err.saleEndsAtUtc}>
                <input type="date" value={p.saleEndsAtUtc ? p.saleEndsAtUtc.slice(0, 10) : ""} onChange={(e) => set("saleEndsAtUtc", e.target.value || null)} className={inputClass} />
              </Field>
            ) : null}
          </Panel>

          <Panel title="Where it shows">
            <Field label="Category" error={err.categoryId}>
              <select value={p.categoryId || ""} onChange={(e) => set("categoryId", Number(e.target.value))} className={inputClass}>
                {!p.categoryId && <option value="">Choose a category</option>}
                {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
              </select>
            </Field>
            <div className="mt-3">
              <Toggle checked={p.isActive} onChange={(v) => set("isActive", v)} label="Show in the store" />
              <Toggle checked={p.isFeatured} onChange={(v) => set("isFeatured", v)} label="Feature on the home page" />
            </div>
          </Panel>

          {!isNew && (
            <button type="button" onClick={remove} className="flex h-11 items-center gap-2 rounded-control px-3 text-sale hover:bg-sale-soft">
              <Trash2 size={18} strokeWidth={1.5} /> Delete product
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/** Photo picker for a product that doesn't exist yet: shows previews, uploads after the product is created. */
function NewPhotos({ files, onChange }: { files: File[]; onChange: (f: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  // Preview addresses for the chosen files (made once per file, freed when a photo is removed).
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const [shownFiles, setShownFiles] = useState<File[]>([]);
  if (files !== shownFiles) {
    setShownFiles(files);
    setPreviews(files.map((file) => previews.find((x) => x.file === file) ?? { file, url: URL.createObjectURL(file) }));
  }

  return (
    <Panel title="Photos">
      <p className="mb-4 text-sm text-ink-3">The first photo is the main one; the second shows when a customer points at the product. They upload when you save.</p>
      <div className="grid grid-cols-3 gap-4 md:grid-cols-4">
        {previews.map(({ file, url }, i) => (
          <div key={url}>
            <div className="relative overflow-hidden rounded-image bg-raised">
              <img src={url} alt="" className="aspect-[4/5] w-full object-cover" />
              {i < 2 && <span className="absolute left-2 top-2 rounded-md bg-card/90 px-2 py-0.5 text-xs text-ink-2">{i === 0 ? "Main" : "On hover"}</span>}
            </div>
            <div className="mt-2 flex justify-end">
              <button type="button" onClick={() => { URL.revokeObjectURL(url); onChange(files.filter((f) => f !== file)); }} className="grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-raised hover:text-sale" aria-label="Remove photo">
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-image border-2 border-dashed border-line-strong text-ink-3 transition-colors hover:border-accent hover:text-accent"
        >
          <ImagePlus size={24} strokeWidth={1.5} />
          <span className="text-sm">Add photos</span>
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) onChange([...files, ...Array.from(e.target.files)]);
          e.target.value = "";
        }}
      />
    </Panel>
  );
}

function Photos({ productId, images, onChange }: { productId: number; images: AdminImage[]; onChange: (i: AdminImage[]) => void }) {
  const notice = useNotice();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const added: AdminImage[] = await adminApi.uploadImages(productId, Array.from(files));
      onChange([...images, ...added]);
      notice(`${added.length} photo${added.length > 1 ? "s" : ""} added`);
    } catch (e) {
      notice(errorText(e), "error");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  };

  const move = async (from: number, to: number) => {
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
    await adminApi.reorderImages(productId, next.map((i) => i.id));
  };

  const remove = async (img: AdminImage) => {
    await adminApi.deleteImage(productId, img.id);
    onChange(images.filter((i) => i.id !== img.id));
  };

  return (
    <Panel title="Photos">
      <p className="mb-4 text-sm text-ink-3">The first photo is the main one. The second shows when a customer points at the product. Portrait photos (4:5) look best.</p>
      <div className="grid grid-cols-3 gap-4 md:grid-cols-4">
        {images.map((img, i) => (
          <div key={img.id} className="group">
            <div className="relative overflow-hidden rounded-image bg-raised">
              <img src={img.url} alt="" className="aspect-[4/5] w-full object-cover" />
              {i < 2 && <span className="absolute left-2 top-2 rounded-md bg-card/90 px-2 py-0.5 text-xs text-ink-2">{i === 0 ? "Main" : "On hover"}</span>}
            </div>
            <div className="mt-2 flex justify-between">
              <div className="flex">
                <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} className="grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-raised disabled:opacity-30" aria-label="Move earlier"><ArrowLeft size={16} strokeWidth={1.5} /></button>
                <button type="button" disabled={i === images.length - 1} onClick={() => move(i, i + 1)} className="grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-raised disabled:opacity-30" aria-label="Move later"><ArrowRight size={16} strokeWidth={1.5} /></button>
              </div>
              <button type="button" onClick={() => remove(img)} className="grid size-9 place-items-center rounded-lg text-ink-3 hover:bg-raised hover:text-sale" aria-label="Delete photo"><Trash2 size={16} strokeWidth={1.5} /></button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          className="flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-image border-2 border-dashed border-line-strong text-ink-3 transition-colors hover:border-accent hover:text-accent"
        >
          <ImagePlus size={24} strokeWidth={1.5} />
          <span className="text-sm">{uploading ? "Uploading" : "Add photos"}</span>
        </button>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => upload(e.target.files)} />
    </Panel>
  );
}
