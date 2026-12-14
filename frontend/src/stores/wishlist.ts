"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProductCard } from "@/lib/types";

/** Saved products, kept on this device only. */
type WishlistState = {
  items: ProductCard[];
  toggle: (p: ProductCard) => void;
  has: (slug: string) => boolean;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (p) =>
        set((s) => ({
          items: s.items.some((i) => i.slug === p.slug) ? s.items.filter((i) => i.slug !== p.slug) : [p, ...s.items],
        })),
      has: (slug) => get().items.some((i) => i.slug === slug),
    }),
    { name: "store-wishlist", version: 1 },
  ),
);
