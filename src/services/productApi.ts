"use client";

import { ERROR_MESSAGES } from "@/lib/apiErrors";
import * as off from "@/services/openFoodFacts";
import type { ProductErrorCode, ProductResult, SearchResult } from "@/types/product";
import { validateBarcode } from "@/utils/barcode";

/**
 * What components use to get products (usually through hooks). Wraps the
 * Open Food Facts service with input validation, an in-memory cache, a
 * localStorage cache for products, de-duplication of identical in-flight
 * requests and user-facing error codes. Raw upstream errors never escape.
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

/** Runs an Open Food Facts call and turns any failure into a ProductLookupError. */
async function lookup<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    if (err instanceof off.OpenFoodFactsError) throw new ProductLookupError(err.code);
    throw new ProductLookupError("UNKNOWN");
  }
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

export async function getProductByBarcode(input: string): Promise<ProductResult> {
  const check = validateBarcode(input);
  if (!check.valid) throw new ProductLookupError("INVALID_BARCODE");
  const barcode = check.code;

  const hit = peekProduct(barcode);
  if (hit) return hit;
  return dedupe(`p:${barcode}`, async () => {
    const result = await lookup(() => off.getProductByBarcode(barcode));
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
  const term = query.trim().toLowerCase();
  const key = categoryId ? `s:c:${categoryId}:${page}` : `s:q:${term}:${page}`;

  const mem = memory.get(key) as Stamped<SearchResult> | undefined;
  if (mem && Date.now() - mem.at < SEARCH_TTL) return mem.value;

  // Not deduped across callers because each caller may abort its own request.
  const result = await lookup(() =>
    off.searchProducts(categoryId ? { categoryId, page } : { query: term, page }, signal),
  );
  // Open Food Facts allows 10 searches a minute, so the cache matters here.
  if (result.source !== "mock") memory.set(key, { at: Date.now(), value: result });
  return result;
}
