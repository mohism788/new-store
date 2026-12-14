"use client";

import { KeyRound, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useMe } from "@/components/admin/AdminShell";
import { errorText, Field, inputClass, Modal, PageHeader, Panel, Spinner, useNotice } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { adminApi } from "@/lib/admin/api";
import type { Partner } from "@/lib/admin/types";

export default function PartnersPage() {
  const me = useMe();
  const notice = useNotice();
  const [rows, setRows] = useState<Partner[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "Partner" });
  const load = () => adminApi.partners().then(setRows);
  useEffect(() => { load(); }, []);

  if (me && !me.roles.includes("Owner")) return <p className="text-ink-2">Only owners can manage partners.</p>;

  const add = async () => {
    try {
      await adminApi.addPartner(form);
      notice(`${form.fullName} can now sign in`);
      setAdding(false);
      setForm({ fullName: "", email: "", password: "", role: "Partner" });
      load();
    } catch (e) {
      notice(errorText(e), "error");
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
      <PageHeader title="Partners" text="People who can sign in to this admin panel. Owners can also add and remove partners." action={<Button onClick={() => setAdding(true)}><Plus size={18} strokeWidth={1.5} /> Add partner</Button>} />
      <Panel>
        {!rows ? <Spinner /> : (
          <ul className="-my-2 divide-y divide-line">
            {rows.map((p) => (
              <li key={p.id} className="flex items-center gap-4 py-3">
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
          <Field label="Full name"><input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputClass} /></Field>
          <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} /></Field>
          <Field label="Password" hint="At least 8 characters, with a number. Share it with them privately."><input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClass} /></Field>
          <Field label="Role">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputClass}>
              <option value="Partner">Partner: products, orders, sales</option>
              <option value="Owner">Owner: everything, including partners</option>
            </select>
          </Field>
          <div className="flex justify-end pt-2"><Button onClick={add}>Add partner</Button></div>
        </div>
      </Modal>
    </>
  );
}
