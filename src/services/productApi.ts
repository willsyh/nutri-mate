"use client";

import { ERROR_MESSAGES } from "@/lib/apiErrors";
import type { ApiErrorBody, ProductErrorCode, ProductResult, SearchResult } from "@/types/product";

/**
 * Client-side access to products. Components call these functions (usually
 * through hooks) and never talk to Open Food Facts directly: requests go to
 * our /api/products routes, which proxy, normalize and cache upstream.
 *
 * Adds a browser-side layer on top: in-memory cache, localStorage cache for
 * products and de-duplication of identical in-flight requests.
 */

export class ProductLookupError extends Error {
  constructor(public code: ProductErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "ProductLookupError";
  }
}

const PRODUCT_CACHE_KEY = "nutrimate:v1:productCache";
const PRODUCT_CACHE_TTL = 24 * 60 * 60 * 1000;
const PRODUCT_CACHE_MAX = 40;
const SEARCH_TTL = 10 * 60 * 1000;

type Stamped<T> = { at: number; value: T };

const memory = new Map<string, Stamped<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

function readProductCache(): Record<string, Stamped<ProductResult>> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(PRODUCT_CACHE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeProductCache(barcode: string, value: ProductResult) {
  if (typeof window === "undefined" || value.source === "mock") return;
  try {
    const all = readProductCache();
    all[barcode] = { at: Date.now(), value };
    const trimmed = Object.entries(all)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, PRODUCT_CACHE_MAX);
    window.localStorage.setItem(PRODUCT_CACHE_KEY, JSON.stringify(Object.fromEntries(trimmed)));
  } catch {
    // Storage full or blocked: caching is optional.
  }
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ProductLookupError(
      typeof navigator !== "undefined" && !navigator.onLine ? "NETWORK" : "API_UNAVAILABLE",
    );
  }
  if (!res.ok) {
    let code: ProductErrorCode = res.status >= 500 ? "API_UNAVAILABLE" : "UNKNOWN";
    try {
      const body = (await res.json()) as ApiErrorBody;
      if (body?.error?.code) code = body.error.code;
    } catch {
      // keep default
    }
    throw new ProductLookupError(code);
  }
  return (await res.json()) as T;
}

function dedupe<T>(key: string, load: () => Promise<T>): Promise<T> {
  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;
  const promise = load().finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

/** Returns a cached product synchronously when we already have it (used for instant renders). */
export function peekProduct(barcode: string): ProductResult | null {
  const mem = memory.get(`p:${barcode}`) as Stamped<ProductResult> | undefined;
  if (mem && Date.now() - mem.at < PRODUCT_CACHE_TTL) return mem.value;
  const stored = readProductCache()[barcode];
  if (stored && Date.now() - stored.at < PRODUCT_CACHE_TTL) {
    memory.set(`p:${barcode}`, stored);
    return stored.value;
  }
  return null;
}

export async function getProductByBarcode(barcode: string): Promise<ProductResult> {
  const hit = peekProduct(barcode);
  if (hit) return hit;
  return dedupe(`p:${barcode}`, async () => {
    const result = await requestJson<ProductResult>(`/api/products/${encodeURIComponent(barcode)}`);
    memory.set(`p:${barcode}`, { at: Date.now(), value: result });
    writeProductCache(barcode, result);
    return result;
  });
}

export interface SearchParams {
  query?: string;
  categoryId?: string;
  page?: number;
}

export async function searchProducts(
  { query = "", categoryId, page = 1 }: SearchParams,
  signal?: AbortSignal,
): Promise<SearchResult> {
  const params = new URLSearchParams();
  if (categoryId) params.set("category", categoryId);
  else params.set("q", query.trim().toLowerCase());
  if (page > 1) params.set("page", String(page));
  const key = `s:${params}`;

  const mem = memory.get(key) as Stamped<SearchResult> | undefined;
  if (mem && Date.now() - mem.at < SEARCH_TTL) return mem.value;

  // Not deduped across callers because each caller may abort its own request.
  const result = await requestJson<SearchResult>(`/api/products/search?${params}`, signal);
  memory.set(key, { at: Date.now(), value: result });
  return result;
}
