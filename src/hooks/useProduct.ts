"use client";

import { useCallback, useEffect, useState } from "react";

import { getProductByBarcode, ProductLookupError } from "@/services/productApi";
import type { ProductErrorCode, ProductResult } from "@/types/product";

type ProductState =
  | { status: "loading"; data: null; error: null }
  | { status: "success"; data: ProductResult; error: null }
  | { status: "error"; data: null; error: ProductErrorCode };

export function useProduct(barcode: string) {
  const [state, setState] = useState<ProductState>({ status: "loading", data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getProductByBarcode(barcode)
      .then((data) => active && setState({ status: "success", data, error: null }))
      .catch((err) => {
        if (!active) return;
        const code = err instanceof ProductLookupError ? err.code : "UNKNOWN";
        setState({ status: "error", data: null, error: code });
      });
    return () => {
      active = false;
    };
  }, [barcode, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading", data: null, error: null });
    setAttempt((a) => a + 1);
  }, []);

  return { ...state, retry };
}
