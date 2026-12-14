"use client";

import { useEffect, useState } from "react";
import { Field, FormAlert, inputClass, PageHeader, Panel, Spinner, useFormErrors, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi } from "@/lib/admin/api";
import type { Settings } from "@/lib/admin/types";
import { cn } from "@/lib/cn";
import type { FieldErrors } from "@/lib/fieldErrors";

function validate(s: Settings): FieldErrors {
  const e: FieldErrors = {};
  if (!Number.isFinite(s.shippingFee) || s.shippingFee < 0) e.shippingFee = "Enter 0 or more";
  if (s.freeShippingThreshold !== null && (!Number.isFinite(s.freeShippingThreshold) || s.freeShippingThreshold < 0)) e.freeShippingThreshold = "Enter 0 or more, or leave it empty";
  return e;
}

export default function SettingsPage() {
  const notice = useNotice();
  const [s, setS] = useState<Settings | null>(null);
  const form = useFormErrors();
  const err = form.errors;
  useEffect(() => { adminApi.settings().then(setS); }, []);
  if (!s) return <Spinner />;

  const edit = (patch: Partial<Settings>) => {
    setS({ ...s, ...patch });
    form.clear(...Object.keys(patch));
  };

  const save = async () => {
    if (!form.check(validate(s))) return;
    try {
      await adminApi.saveSettings(s);
      form.reset();
      notice("Delivery settings saved");
    } catch (e) {
      form.fromError(e);
    }
  };

  return (
    <>
      <PageHeader title="Delivery" text="What customers pay for delivery. It is added to every order at checkout." />
      <Panel className="max-w-xl">
        {form.alert && <div className="mb-4"><FormAlert>{form.alert}</FormAlert></div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Delivery fee (EGP)" error={err.shippingFee}>
            <input type="number" min={0} value={s.shippingFee} onChange={(e) => edit({ shippingFee: Number(e.target.value) })} className={cn(inputClass, "num")} />
          </Field>
          <Field label="Free delivery from (EGP)" error={err.freeShippingThreshold} hint="Empty or 0 means delivery is never free">
            <input type="number" min={0} value={s.freeShippingThreshold ?? ""} onChange={(e) => edit({ freeShippingThreshold: e.target.value ? Number(e.target.value) : null })} className={cn(inputClass, "num")} />
          </Field>
        </div>
        <Button className="mt-6" onClick={save}>Save</Button>
      </Panel>
    </>
  );
}
