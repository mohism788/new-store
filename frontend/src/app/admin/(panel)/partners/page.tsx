"use client";

import { KeyRound, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useMe } from "@/components/admin/AdminShell";
import { errorText, Field, FormAlert, inputClass, justAddedClass, Modal, PageHeader, Panel, Spinner, useFormErrors, useJustAdded, useNotice } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { adminApi } from "@/lib/admin/api";
import type { Partner } from "@/lib/admin/types";
import type { FieldErrors } from "@/lib/fieldErrors";

type NewPartner = { fullName: string; email: string; password: string; role: string };

function validate(f: NewPartner): FieldErrors {
  const e: FieldErrors = {};
  if (!f.fullName.trim()) e.fullName = "Enter their name";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address";
  if (f.password.length < 8) e.password = "Use at least 8 characters";
  else if (!/\d/.test(f.password)) e.password = "Add at least one number";
  return e;
}

export default function PartnersPage() {
  const me = useMe();
  const notice = useNotice();
  const [rows, setRows] = useState<Partner[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<NewPartner>({ fullName: "", email: "", password: "", role: "Partner" });
  const errs = useFormErrors();
  const [saving, setSaving] = useState(false);
  const [justAdded, markAdded] = useJustAdded<string>();
  const err = errs.errors;
  const edit = (patch: Partial<NewPartner>) => {
    setForm({ ...form, ...patch });
    errs.clear(...Object.keys(patch));
  };
  const load = () => adminApi.partners().then(setRows);
  useEffect(() => { load(); }, []);

  if (me && !me.roles.includes("Owner")) return <p className="text-ink-2">Only owners can manage partners.</p>;

  const add = async () => {
    if (saving || !errs.check(validate(form))) return;
    setSaving(true);
    try {
      const email = form.email.trim();
      await adminApi.addPartner({ ...form, fullName: form.fullName.trim(), email });
      notice(`Partner added: ${form.fullName.trim()} can now sign in`);
      setAdding(false);
      setForm({ fullName: "", email: "", password: "", role: "Partner" });
      await load();
      markAdded(email.toLowerCase());
    } catch (e) {
      errs.fromError(e);
    } finally {
      setSaving(false);
    }
  };

  const reset = async (p: Partner) => {
    const password = prompt(`New password for ${p.fullName} (at least 8 characters)`);
    if (!password) return;
    try {
      await adminApi.resetPassword(p.id, password);
      notice("Password changed");
    } catch (e) {
      notice(errorText(e), "error");
    }
  };

  const remove = async (p: Partner) => {
    if (!confirm(`Remove ${p.fullName}? They will no longer be able to sign in.`)) return;
    try {
      await adminApi.removePartner(p.id);
      notice(`${p.fullName} removed`);
      load();
    } catch (e) {
      notice(errorText(e), "error");
    }
  };

  return (
    <>
      <PageHeader title="Partners" text="People who can sign in to this admin panel. Owners can also add and remove partners." action={<Button onClick={() => { errs.reset(); setAdding(true); }}><Plus size={18} strokeWidth={1.5} /> Add partner</Button>} />
      <Panel>
        {!rows ? <Spinner /> : (
          <ul className="-my-2 divide-y divide-line">
            {rows.map((p) => (
              <li key={p.id} data-just-added={justAdded === p.email.toLowerCase() || undefined} className={cn("-mx-5 flex items-center gap-4 px-5 py-3", justAddedClass(justAdded === p.email.toLowerCase()))}>
                <span className="grid size-10 place-items-center rounded-full bg-raised text-ink-2">{p.fullName.slice(0, 1).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p>{p.fullName} {p.id === me?.id && <span className="text-ink-3">(you)</span>}</p>
                  <p className="text-sm text-ink-3">{p.email} · {p.role}</p>
                </div>
                <button type="button" onClick={() => reset(p)} className="flex h-10 items-center gap-2 rounded-control px-3 text-ink-2 hover:bg-raised"><KeyRound size={16} strokeWidth={1.5} /> Password</button>
                {p.id !== me?.id && (
                  <button type="button" onClick={() => remove(p)} className="grid size-10 place-items-center rounded-control text-ink-3 hover:bg-raised hover:text-sale" aria-label="Remove"><Trash2 size={16} strokeWidth={1.5} /></button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Modal open={adding} title="Add partner" onClose={() => setAdding(false)}>
        <div className="space-y-4">
          <FormAlert>{errs.alert}</FormAlert>
          <Field label="Full name" error={err.fullName}><input value={form.fullName} onChange={(e) => edit({ fullName: e.target.value })} className={inputClass} /></Field>
          <Field label="Email" error={err.email}><input type="email" value={form.email} onChange={(e) => edit({ email: e.target.value })} className={inputClass} /></Field>
          <Field label="Password" error={err.password} hint="At least 8 characters, with a number. Share it with them privately."><input type="text" value={form.password} onChange={(e) => edit({ password: e.target.value })} className={inputClass} /></Field>
          <Field label="Role" error={err.role}>
            <select value={form.role} onChange={(e) => edit({ role: e.target.value })} className={inputClass}>
              <option value="Partner">Partner: products, orders, sales</option>
              <option value="Owner">Owner: everything, including partners</option>
            </select>
          </Field>
          <div className="flex justify-end pt-2"><Button onClick={add} disabled={saving}>{saving ? "Adding" : "Add partner"}</Button></div>
        </div>
      </Modal>
    </>
  );
}
