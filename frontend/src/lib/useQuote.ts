"use client";

import { useEffect, useState } from "react";
import { useCart, type CartLine } from "@/stores/cart";
import { storeApi } from "./api";
import type { CartQuote } from "./types";

export type CartNotice = { variantId: number; kind: "unavailable" | "lowStock"; name: string; count?: number };

/**
 * Asks the API for current prices, stock and delivery for the bag,
 * then corrects the saved bag (removes sold-out items, lowers quantities, updates prices).
 */
export function useQuote(locale: string, enabled = true) {
  const lines = useCart((s) => s.lines);
  const replace = useCart((s) => s.replace);
  const [result, setResult] = useState<{ key: string; quote: CartQuote | null } | null>(null);
  const [notices, setNotices] = useState<CartNotice[]>([]);
  const key = lines.map((l) => `${l.variantId}:${l.quantity}`).join(",");

  useEffect(() => {
    if (!enabled || lines.length === 0) return;
    let cancelled = false;
    storeApi
      .quote(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), locale)
      .then((q) => {
        if (cancelled) return;
        const found = new Map(q.lines.map((l) => [l.variantId, l]));
        const next: CartLine[] = [];
        const newNotices: CartNotice[] = [];
        let changed = false;
        for (const l of lines) {
          const fresh = found.get(l.variantId);
          if (!fresh || fresh.available <= 0) {
            newNotices.push({ variantId: l.variantId, kind: "unavailable", name: l.name });
            changed = true;
            continue;
          }
          const quantity = Math.min(l.quantity, fresh.available);
          if (quantity < l.quantity) newNotices.push({ variantId: l.variantId, kind: "lowStock", name: l.name, count: fresh.available });
          const updated: CartLine = {
            ...l,
            name: fresh.name,
            colorName: fresh.colorName,
            image: fresh.imageUrl,
            price: fresh.unitPrice,
            originalPrice: fresh.originalPrice,
            maxQuantity: fresh.available,
            quantity,
          };
          if (JSON.stringify(updated) !== JSON.stringify(l)) changed = true;
          next.push(updated);
        }
        if (newNotices.length) setNotices((n) => [...n, ...newNotices]);
        if (changed) replace(next);
        else setResult({ key, quote: q });
      })
      .catch(() => {
        if (!cancelled) setResult({ key, quote: null });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, locale, enabled]);

  const empty = lines.length === 0;
  const quote = !empty && result?.key === key ? result.quote : null;
  const loading = !empty && result?.key !== key;
  return { quote, notices, loading, lines };
}
