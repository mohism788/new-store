"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/** One line in the bag. Name and price are a snapshot for quick display; the API re-checks them at checkout. */
export type CartLine = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  size: string;
  colorName: string;
  colorHex: string;
  image: string | null;
  price: number;
  originalPrice: number | null;
  quantity: number;
  maxQuantity: number;
};

type CartState = {
  lines: CartLine[];
  add: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (variantId: number, quantity: number) => void;
  remove: (variantId: number) => void;
  replace: (lines: CartLine[]) => void;
  clear: () => void;
};

const MAX_PER_LINE = 20;

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, quantity = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.variantId === line.variantId);
          const cap = Math.min(MAX_PER_LINE, line.maxQuantity);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.variantId === line.variantId ? { ...l, ...line, quantity: Math.min(cap, l.quantity + quantity) } : l,
              ),
            };
          }
          return { lines: [...s.lines, { ...line, quantity: Math.min(cap, quantity) }] };
        }),
      setQuantity: (variantId, quantity) =>
        set((s) => ({
          lines: s.lines.map((l) =>
            l.variantId === variantId ? { ...l, quantity: Math.max(1, Math.min(quantity, MAX_PER_LINE, l.maxQuantity)) } : l,
          ),
        })),
      remove: (variantId) => set((s) => ({ lines: s.lines.filter((l) => l.variantId !== variantId) })),
      replace: (lines) => set({ lines }),
      clear: () => set({ lines: [] }),
    }),
    { name: "store-cart", version: 1 },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.price * l.quantity, 0);
