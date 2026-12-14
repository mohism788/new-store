"use client";

import { create } from "zustand";

/** A product image flying from the page into the bag icon after "Add to bag". */
export type Flight = { id: number; src: string; from: DOMRect };

type UiState = {
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  flights: Flight[];
  fly: (src: string, from: DOMRect) => void;
  land: (id: number) => void;
  /** Increments every time something lands in the bag, so the icon can react. */
  bagPulse: number;
  /** Short confirmation shown after adding to the bag. */
  toast: { id: number; name: string; detail: string; image: string | null } | null;
  showToast: (t: { name: string; detail: string; image: string | null }) => void;
  hideToast: () => void;
};

let nextId = 1;

export const useUi = create<UiState>()((set) => ({
  cartOpen: false,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  flights: [],
  fly: (src, from) => set((s) => ({ flights: [...s.flights, { id: nextId++, src, from }] })),
  land: (id) => set((s) => ({ flights: s.flights.filter((f) => f.id !== id), bagPulse: s.bagPulse + 1 })),
  bagPulse: 0,
  toast: null,
  showToast: (t) => set({ toast: { ...t, id: nextId++ } }),
  hideToast: () => set({ toast: null }),
}));
