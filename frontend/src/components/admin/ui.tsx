"use client";

import { CircleAlert, Loader2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useState } from "react";
import { ApiError } from "@/lib/api";
import { type FieldErrors, focusFirstInvalid } from "@/lib/fieldErrors";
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

/**
 * A labelled form field. Pass `error` to show a problem under it: the input inside gets
 * aria-invalid, a red border and aria-describedby pointing at the message, with no extra markup at the call site.
 */
export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[0.92rem] text-ink-2">{label}</span>
      {error ? invalid(children, `${id}-error`) : children}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : hint && <span className="mt-1 block text-sm text-ink-3">{hint}</span>}
    </label>
  );
}

/** The short red line under an invalid field. */
export function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <span id={id} className="mt-1.5 flex items-center gap-1.5 text-sm text-danger">
      <CircleAlert size={14} strokeWidth={1.75} aria-hidden className="shrink-0" /> {children}
    </span>
  );
}

/** Marks one input (or select/textarea) as invalid: red border, aria-invalid and a link to its message. */
export function invalid(child: React.ReactNode, describedBy?: string): React.ReactNode {
  if (!isValidElement<{ className?: string }>(child)) return child;
  return cloneElement(child as React.ReactElement<Record<string, unknown>>, {
    "aria-invalid": true,
    "aria-describedby": describedBy,
    // "!" wins over the normal border colour in inputClass (cn here does not merge Tailwind classes).
    className: cn(child.props.className, "border-danger! focus:border-danger! focus:shadow-[0_0_0_3px_rgb(180_35_24/0.12)]!"),
  });
}

/** The line at the top of a form when something needs fixing. */
export function FormAlert({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-center gap-2 rounded-control bg-danger/[0.07] px-3.5 py-2.5 text-[0.95rem] text-danger">
      <CircleAlert size={16} strokeWidth={1.75} aria-hidden className="shrink-0" /> {children}
    </p>
  );
}

export const FIX_FIELDS = "Please fix the highlighted fields";

/**
 * Error state for one admin form.
 * - `check(found)` shows client-side problems and returns true when the form is fine to send.
 * - `fromError(e)` shows the server's answer: field problems inline, anything else in the alert line.
 * - `clear(key)` removes one field's message as soon as it is edited.
 */
export function useFormErrors() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);

  const reset = useCallback(() => {
    setErrors({});
    setAlert(null);
  }, []);

  const check = useCallback((found: FieldErrors) => {
    setErrors(found);
    const ok = Object.keys(found).length === 0;
    setAlert(ok ? null : FIX_FIELDS);
    if (!ok) focusFirstInvalid();
    return ok;
  }, []);

  const fromError = useCallback((e: unknown) => {
    const fields = e instanceof ApiError ? e.fieldErrors : {};
    if (Object.keys(fields).length) {
      setErrors(fields);
      setAlert(FIX_FIELDS);
      focusFirstInvalid();
    } else {
      setErrors({});
      setAlert(errorText(e));
    }
  }, []);

  const clear = useCallback((...keys: string[]) => {
    setErrors((x) => {
      if (!keys.some((k) => k in x)) return x;
      const next = { ...x };
      keys.forEach((k) => delete next[k]);
      if (Object.keys(next).length === 0) setAlert(null);
      return next;
    });
  }, []);

  return { errors, alert, setAlert, check, fromError, clear, reset };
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
  // Esc closes the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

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
// The provider lives in AdminShell (the panel layout), so a notice shown right before router.push
// is still on screen on the next page.

/** A small link inside a notice, e.g. "Open" or "View in store". */
export type NoticeAction = { label: string; href: string; external?: boolean };
type Notice = { id: number; text: string; tone: "ok" | "error"; actions?: NoticeAction[] };
type NotifyFn = (text: string, tone?: Notice["tone"], options?: { actions?: NoticeAction[] }) => void;

const NoticeContext = createContext<NotifyFn>(() => {});
export const useNotice = () => useContext(NoticeContext);

const NOTICE_MS = 5000;

export function NoticeProvider({ children }: { children: React.ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const close = useCallback((id: number) => setNotices((n) => n.filter((x) => x.id !== id)), []);
  const push = useCallback<NotifyFn>((text, tone = "ok", options) => {
    const id = Date.now() + Math.random();
    setNotices((n) => [...n, { id, text, tone, actions: options?.actions }]);
    setTimeout(() => close(id), NOTICE_MS);
  }, [close]);
  return (
    <NoticeContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-2" aria-live="polite">
        <AnimatePresence>
          {notices.map((n) => (
            <motion.div
              key={n.id}
              role={n.tone === "error" ? "alert" : "status"}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "pointer-events-auto flex max-w-md items-center gap-3 rounded-control py-2 pl-4 pr-2 text-[0.95rem] shadow-float",
                n.tone === "ok" ? "bg-ink text-page" : "bg-danger text-white",
              )}
            >
              <span className="py-1">{n.text}</span>
              {n.actions?.map((a) => (
                <a
                  key={a.href}
                  href={a.href}
                  {...(a.external ? { target: "_blank", rel: "noreferrer" } : {})}
                  className="shrink-0 rounded-md px-2 py-1 font-medium underline underline-offset-4 hover:bg-white/10"
                >
                  {a.label}
                </a>
              ))}
              <button type="button" onClick={() => close(n.id)} className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-white/10" aria-label="Close">
                <X size={16} strokeWidth={1.5} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </NoticeContext.Provider>
  );
}

/** Briefly highlights a row that was just added. Pass the new item's id; it fades out after about 2 seconds. */
export function useJustAdded<T>() {
  const [id, setId] = useState<T | null>(null);
  const mark = useCallback((value: T) => {
    setId(value);
    setTimeout(() => setId((x) => (x === value ? null : x)), 2200);
    // Scroll it into view once it has rendered.
    setTimeout(() => document.querySelector("[data-just-added]")?.scrollIntoView({ block: "center", behavior: "smooth" }), 120);
  }, []);
  return [id, mark] as const;
}

/** Row classes for useJustAdded: a soft accent background that fades away. */
export const justAddedClass = (on: boolean) =>
  cn("transition-colors", on ? "bg-accent-soft duration-200" : "duration-[1500ms]");

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
