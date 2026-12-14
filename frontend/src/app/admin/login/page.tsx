"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, FormAlert, inputClass } from "@/components/admin/ui";
import type { FieldErrors } from "@/lib/fieldErrors";
import { focusFirstInvalid } from "@/lib/fieldErrors";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { adminApi } from "@/lib/admin/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: FieldErrors = {};
    if (!email.trim()) found.email = "Enter your email or username";
    if (!password) found.password = "Enter your password";
    setFields(found);
    if (Object.keys(found).length) {
      setError(null);
      focusFirstInvalid();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminApi.login(email, password);
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} noValidate className="w-full max-w-sm rounded-panel border border-line bg-card p-8 shadow-float">
        <Logo />
        <h1 className="mt-6 text-xl font-medium">Sign in to the admin panel</h1>
        <p className="mt-1 text-ink-2">For the store team only.</p>
        <div className="mt-6 space-y-4">
          <Field label="Email or username" error={fields.email}>
            <input type="text" autoComplete="username" required value={email} onChange={(e) => { setEmail(e.target.value); setFields((f) => ({ ...f, email: "" })); }} className={inputClass} />
          </Field>
          <Field label="Password" error={fields.password}>
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => { setPassword(e.target.value); setFields((f) => ({ ...f, password: "" })); }} className={inputClass} />
          </Field>
        </div>
        {error && <div className="mt-4"><FormAlert>{error}</FormAlert></div>}
        <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
