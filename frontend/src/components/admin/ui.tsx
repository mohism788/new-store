"use client";

import { Loader2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/cn";
import type { OrderStatus } from "@/lib/types";

// Small building blocks shared by the admin pages.

export function PageHeader({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[1.7rem] font-medium leading-tight">{title}</h1>
        {text && <p className="mt-1 text-ink-2">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-panel border border-line bg-card", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="font-medium">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export const inputClass =
  "h-11 w-full rounded-control border border-line-strong bg-card px-3.5 text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3 focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-soft)] focus:outline-none";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[0.92rem] text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-ink-3">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex h-11 items-center gap-3 text-start">
      <span className={cn("relative h-6 w-10 rounded-full transition-colors duration-200", checked ? "bg-accent" : "bg-sunk")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow-soft transition-transform duration-200 ease-soft", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
      {label}
    </button>
  );
}

const statusStyle: Record<OrderStatus, string> = {
  New: "bg-accent-soft text-accent",
  Confirmed: "bg-[#e8e4f4] text-[#4f4785]",
  Shipped: "bg-[#e1ebf4] text-[#2f5d84]",
  Delivered: "bg-raised text-ink-2",
  Cancelled: "bg-sale-soft text-sale",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cn("inline-flex h-7 items-center rounded-md px-2.5 text-sm", statusStyle[status])}>{status}</span>;
}

export function Spinner() {
  return (
    <div className="grid place-items-center py-16 text-ink-3">
      <Loader2 size={22} strokeWidth={1.5} className="animate-spin" />
    </div>
  );
}

export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <motion.div className="absolute inset-0 bg-ink/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-panel bg-card shadow-float"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h2 className="font-medium">{title}</h2>
              <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-control hover:bg-raised" aria-label="Close">
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ---------- Notices ("Saved", errors) ----------

type Notice = { id: number; text: string; tone: "ok" | "error" };
const NoticeContext = createContext<(text: string, tone?: Notice["tone"]) => void>(() => {});
export const useNotice = () => useContext(NoticeContext);

export function NoticeProvider({ children }: { children: React.ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const push = useCallback((text: string, tone: Notice["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setNotices((n) => [...n, { id, text, tone }]);
    setTimeout(() => setNotices((n) => n.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <NoticeContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-2" aria-live="polite">
        <AnimatePresence>
          {notices.map((n) => (
            <motion.p
              key={n.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className={cn("rounded-control px-4 py-3 text-[0.95rem] shadow-float", n.tone === "ok" ? "bg-ink text-page" : "bg-sale text-white")}
            >
              {n.text}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </NoticeContext.Provider>
  );
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
