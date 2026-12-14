"use client";

import { useSyncExternalStore } from "react";

/** True after the first client render. Saved cart/wishlist data only exists in the browser, so wait for this before showing counts. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
