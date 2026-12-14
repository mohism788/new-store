"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, inputClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { adminApi } from "@/lib/admin/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      <form onSubmit={submit} className="w-full max-w-sm rounded-panel border border-line bg-card p-8 shadow-float">
        <Logo />
        <h1 className="mt-6 text-xl font-medium">Sign in to the admin panel</h1>
        <p className="mt-1 text-ink-2">For the store team only.</p>
        <div className="mt-6 space-y-4">
          <Field label="Email">
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Password">
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          </Field>
        </div>
        {error && <p className="mt-4 rounded-control bg-sale-soft px-3 py-2.5 text-[0.95rem] text-sale" role="alert">{error}</p>}
        <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
