"use client";

import { useCallback, useEffect, useState } from "react";

import { ProductLookupError, searchProducts } from "@/services/productApi";
import type { ProductErrorCode, ProductSummary } from "@/types/product";

import { useDebounce } from "./useDebounce";

interface SearchState {
  status: "idle" | "loading" | "success" | "error";
  products: ProductSummary[];
  page: number;
  pageCount: number;
  count: number;
  error: ProductErrorCode | null;
  loadingMore: boolean;
  isSample: boolean;
}

const IDLE: SearchState = {
  status: "idle",
  products: [],
  page: 0,
  pageCount: 0,
  count: 0,
  error: null,
  loadingMore: false,
  isSample: false,
};

/**
 * Debounced product search. Pass either a free-text query or a category id.
 * Stale requests are aborted; results are cached by the product service.
 * Idle/loading are derived from the request key, so the effect only sets
 * state when a response arrives.
 */
export function useProductSearch({ query, categoryId }: { query?: string; categoryId?: string }) {
  const debouncedQuery = useDebounce((query ?? "").trim(), 450);
  const term = categoryId ? "" : debouncedQuery;
  const enabled = !!categoryId || term.length >= 2;
  const [attempt, setAttempt] = useState(0);
  const key = enabled ? `${categoryId ? `c:${categoryId}` : `q:${term.toLowerCase()}`}#${attempt}` : null;
  const [result, setResult] = useState<SearchState & { key: string | null }>({ ...IDLE, key: null });

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    searchProducts({ query: term, categoryId }, controller.signal)
      .then((res) =>
        setResult({
          key,
          status: "success",
          products: res.products,
          page: res.page,
          pageCount: res.pageCount,
          count: res.count,
          error: null,
          loadingMore: false,
          isSample: res.source === "mock",
        }),
      )
      .catch((err) => {
        if (controller.signal.aborted) return;
        setResult({
          ...IDLE,
          key,
          status: "error",
          error: err instanceof ProductLookupError ? err.code : "UNKNOWN",
        });
      });
    return () => controller.abort();
  }, [key, term, categoryId]);

  let state: SearchState;
  if (!key) state = IDLE;
  else if (result.key === key) state = result;
  // New request in flight: keep showing the previous results until the new ones land.
  else state = { ...IDLE, status: "loading", products: result.status === "success" ? result.products : [] };

  const loadMore = useCallback(async () => {
    if (result.key !== key || result.status !== "success" || result.loadingMore || result.page >= result.pageCount) return;
    setResult((s) => ({ ...s, loadingMore: true }));
    try {
      const res = await searchProducts({ query: term, categoryId, page: result.page + 1 });
      setResult((s) => {
        if (s.key !== key) return s;
        const seen = new Set(s.products.map((p) => p.barcode));
        return {
          ...s,
          products: [...s.products, ...res.products.filter((p) => !seen.has(p.barcode))],
          page: res.page,
          pageCount: res.pageCount,
          loadingMore: false,
        };
      });
    } catch {
      setResult((s) => ({ ...s, loadingMore: false }));
    }
  }, [result, key, term, categoryId]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return {
    ...state,
    /** true while the user is still typing (debounce pending) */
    pending: !categoryId && (query ?? "").trim() !== debouncedQuery,
    term,
    hasMore: state.status === "success" && state.page < state.pageCount,
    loadMore,
    retry,
  };
}
