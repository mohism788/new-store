"use client";

import { ArrowLeft, Banknote, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Totals } from "@/components/store/OrderSummary";
import { Button, buttonClass } from "@/components/ui/Button";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError, storeApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { governorates } from "@/lib/governorates";
import { useQuote } from "@/lib/useQuote";
import { useCart } from "@/stores/cart";
import { useHydrated } from "@/stores/useHydrated";

type Form = { name: string; phone: string; email: string; governorate: string; city: string; address: string; notes: string };
type Errors = Partial<Record<keyof Form, string>>;

const empty: Form = { name: "", phone: "", email: "", governorate: "", city: "", address: "", notes: "" };

export default function CheckoutPage() {
  const t = useTranslations("checkout");
  const tp = useTranslations("product");
  const tc = useTranslations("cart");
  const locale = useLocale();
  const router = useRouter();
  const hydrated = useHydrated();
  const { quote, lines } = useQuote(locale, hydrated);
  const clear = useCart((s) => s.clear);
  const [form, setForm] = useState<Form>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (form.name.trim().length < 2) e.name = t("required");
    const phone = form.phone.replace(/[\s-]/g, "");
    if (!/^(\+?20|0)?1[0125]\d{8}$/.test(phone)) e.phone = t("invalidPhone");
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = t("invalidEmail");
    if (!form.governorate) e.governorate = t("required");
    if (!form.city.trim()) e.city = t("required");
    if (form.address.trim().length < 5) e.address = t("required");
    return e;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      document.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      const phone = form.phone.replace(/[\s-]/g, "");
      const result = await storeApi.placeOrder({
        customerName: form.name.trim(),
        phone,
        email: form.email.trim() || null,
        governorate: form.governorate,
        city: form.city.trim(),
        addressLine: form.address.trim(),
        notes: form.notes.trim() || null,
        paymentMethod: "CashOnDelivery",
        locale,
        items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      });
      // The confirmation page needs the phone to load the order; keep it on this device only.
      sessionStorage.setItem(`order:${result.number}`, phone);
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl; // online payment providers, later
        return;
      }
      clear();
      router.replace(`/order/${result.number}`);
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : t("error"));
      setSubmitting(false);
    }
  };

  if (!hydrated) return <div className="min-h-[50vh]" />;
  if (lines.length === 0 && !submitting) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-lg">{tc("empty")}</p>
        <Link href="/shop" className={buttonClass("primary", "lg", "mt-6")}>{tc("continue")}</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8 md:pt-12">
      <Link href="/cart" className="mb-6 inline-flex items-center gap-2 text-ink-2 hover:text-ink">
        <ArrowLeft size={18} strokeWidth={1.5} className="rtl:rotate-180" /> {t("back")}
      </Link>
      <h1 className="display text-[2.8rem] md:text-[4rem]">{t("title")}</h1>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-10">
          <Section n={1} title={t("contact")}>
            <Field label={t("name")} error={errors.name}>
              <input name="name" autoComplete="name" value={form.name} onChange={set("name")} className={input(errors.name)} />
            </Field>
            <Field label={t("phone")} hint={t("phoneHint")} error={errors.phone}>
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={form.phone} onChange={set("phone")} placeholder="01x xxxx xxxx" className={cn(input(errors.phone), "num text-end rtl:text-end ltr:text-start")} />
            </Field>
            <Field label={t("email")} error={errors.email}>
              <input name="email" type="email" autoComplete="email" dir="ltr" value={form.email} onChange={set("email")} className={cn(input(errors.email), "ltr:text-start rtl:text-end")} />
            </Field>
          </Section>

          <Section n={2} title={t("address")}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("governorate")} error={errors.governorate}>
                <select name="governorate" autoComplete="address-level1" value={form.governorate} onChange={set("governorate")} className={input(errors.governorate)}>
                  <option value="">{t("chooseGovernorate")}</option>
                  {governorates.map((g) => (
                    <option key={g.en} value={g.en}>{locale === "ar" ? g.ar : g.en}</option>
                  ))}
                </select>
              </Field>
              <Field label={t("city")} error={errors.city}>
                <input name="city" autoComplete="address-level2" value={form.city} onChange={set("city")} className={input(errors.city)} />
              </Field>
            </div>
            <Field label={t("addressLine")} error={errors.address}>
              <input name="address" autoComplete="street-address" value={form.address} onChange={set("address")} className={input(errors.address)} />
            </Field>
            <Field label={t("notes")}>
              <textarea name="notes" rows={3} value={form.notes} onChange={set("notes")} className={cn(input(), "h-auto py-3")} />
            </Field>
          </Section>

          <Section n={3} title={t("payment")}>
            <label className="flex cursor-pointer items-start gap-4 rounded-panel border-2 border-accent bg-accent-soft/50 p-5">
              <input type="radio" name="payment" defaultChecked className="mt-1 size-5 accent-[var(--color-accent)]" />
              <span className="flex-1">
                <span className="flex items-center gap-2 font-medium">
                  <Banknote size={20} strokeWidth={1.5} className="text-accent" /> {t("cod")}
                </span>
                <span className="mt-1 block text-ink-2">{t("codText")}</span>
              </span>
            </label>
            <p className="text-sm text-ink-3">{t("moreSoon")}</p>
          </Section>
        </div>

        <aside className="h-fit rounded-panel border border-line bg-card p-5 lg:sticky lg:top-28">
          <h2 className="mb-4 text-lg font-medium">{t("summary")}</h2>
          <ul className="mb-5 space-y-4">
            {lines.map((l) => (
              <li key={l.variantId} className="flex gap-3">
                <span className="relative shrink-0">
                  {l.image && <img src={l.image} alt="" className="h-[72px] w-14 rounded-lg bg-raised object-cover" />}
                  <span className="num absolute -end-2 -top-2 grid size-6 place-items-center rounded-full bg-ink text-xs text-page">{l.quantity}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug">{l.name}</span>
                  <span className="num block text-sm text-ink-3">{tp("size")} <bdi>{l.size}</bdi> · {l.colorName}</span>
                </span>
                <span className="num shrink-0">{formatMoney(l.price * l.quantity, locale)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-line pt-4">
            <Totals quote={quote} lines={lines} />
          </div>
          {serverError && <p className="mt-4 rounded-control bg-sale-soft px-4 py-3 text-[0.95rem] text-sale" role="alert">{serverError}</p>}
          <Button type="submit" size="lg" className="mt-5 w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={18} strokeWidth={1.5} className="animate-spin" /> {t("placing")}
              </>
            ) : (
              <span className="num">{t("place")}{quote ? ` · ${formatMoney(quote.total, locale)}` : ""}</span>
            )}
          </Button>
        </aside>
      </form>
    </div>
  );
}

const input = (error?: string) =>
  cn(
    "h-12 w-full rounded-control border bg-card px-4 text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3",
    "focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-soft)] focus:outline-none",
    error ? "border-sale" : "border-line-strong",
  );

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-5">
      <legend className="mb-5 flex items-center gap-3 text-xl font-medium">
        <span className="num grid size-8 place-items-center rounded-full bg-ink text-sm text-page">{n}</span>
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[0.95rem]">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-sm text-sale" role="alert">{error}</span> : hint ? <span className="mt-1.5 block text-sm text-ink-3">{hint}</span> : null}
    </label>
  );
}
