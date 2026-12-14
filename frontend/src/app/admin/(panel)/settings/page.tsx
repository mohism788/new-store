"use client";

import { useEffect, useState } from "react";
import { errorText, Field, inputClass, PageHeader, Panel, Spinner, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi } from "@/lib/admin/api";
import type { Settings } from "@/lib/admin/types";
import { cn } from "@/lib/cn";

export default function SettingsPage() {
  const notice = useNotice();
  const [s, setS] = useState<Settings | null>(null);
  useEffect(() => { adminApi.settings().then(setS); }, []);
  if (!s) return <Spinner />;

  const save = async () => {
    try {
      await adminApi.saveSettings(s);
      notice("Delivery settings saved");
    } catch (e) {
      notice(errorText(e), "error");
    }
  };

  return (
    <>
      <PageHeader title="Delivery" text="What customers pay for delivery. It is added to every order at checkout." />
      <Panel className="max-w-xl">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Delivery fee (EGP)">
            <input type="number" min={0} value={s.shippingFee} onChange={(e) => setS({ ...s, shippingFee: Number(e.target.value) })} className={cn(inputClass, "num")} />
          </Field>
          <Field label="Free delivery from (EGP)" hint="Empty or 0 means delivery is never free">
            <input type="number" min={0} value={s.freeShippingThreshold ?? ""} onChange={(e) => setS({ ...s, freeShippingThreshold: e.target.value ? Number(e.target.value) : null })} className={cn(inputClass, "num")} />
          </Field>
        </div>
        <Button className="mt-6" onClick={save}>Save</Button>
      </Panel>
    </>
  );
}
