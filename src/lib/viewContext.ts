"use client";

import { useSyncExternalStore } from "react";

import type { AssistantContext } from "@/services/assistant/types";

/** The product currently on screen, shared with the assistant. In memory only. */
type ViewedProduct = NonNullable<AssistantContext["product"]>;

let current: ViewedProduct | null = null;
const listeners = new Set<() => void>();

export function setViewedProduct(product: ViewedProduct | null) {
  current = product;
  listeners.forEach((l) => l());
}

export function useViewedProduct(): ViewedProduct | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
}
