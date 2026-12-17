import { MOCK_OFF_PRODUCTS } from "@/data/mockProducts";
import { NUTRITION_CATEGORIES } from "@/data/nutritionCategories";
import type {
  NovaGroup,
  NutriScoreGrade,
  NutritionData,
  OpenFoodFactsNutriments,
  OpenFoodFactsProduct,
  OpenFoodFactsResponse,
  OpenFoodFactsSearchResponse,
  Product,
  ProductErrorCode,
  ProductResult,
  ProductSummary,
  SearchResult,
} from "@/types/product";
import { humanizeTag } from "@/utils/format";

/**
 * Open Food Facts integration. Runs in the app itself: both public endpoints
 * allow cross-origin requests, so no server or API key is needed.
 * Responses are normalized here so the UI never depends on the raw format;
 * caching and user-facing errors live in productApi.ts.
 *
 * Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
 * Search: https://search.openfoodfacts.org/docs
 */

const PRODUCT_API = "https://world.openfoodfacts.org/api/v2/product";
const SEARCH_API = "https://search.openfoodfacts.org/search";
const TIMEOUT_MS = 10_000;
const PAGE_SIZE = 24;

const PRODUCT_FIELDS = [
  "code",
  "product_name",
  "product_name_en",
  "generic_name",
  "brands",
  "image_url",
  "image_front_url",
  "image_front_small_url",
  "categories",
  "categories_tags",
  "ingredients_text",
  "ingredients_text_en",
  "allergens",
  "allergens_tags",
  "traces_tags",
  "serving_size",
  "serving_quantity",
  "quantity",
  "nutriments",
  "nutriscore_grade",
  "nova_group",
].join(",");

const SEARCH_FIELDS = [
  "code",
  "product_name",
  "brands",
  "image_front_small_url",
  "image_front_url",
  "categories",
  "quantity",
  "nutriments",
  "nutriscore_grade",
].join(",");

export class OpenFoodFactsError extends Error {
  constructor(
    public code: ProductErrorCode,
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "OpenFoodFactsError";
  }
}

/* ------------------------------------------------------------------ */
/* Normalizers                                                         */
/* ------------------------------------------------------------------ */

function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function nonNegative(value: number | null): number | null {
  return value !== null && value >= 0 ? value : null;
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const t = value.trim();
  return t ? t : null;
}

/** Brands come as "A, B" on the product API and ["xx:A", "xx:B"] on search. */
export function normalizeBrand(brands: string | string[] | undefined): string | null {
  const list = Array.isArray(brands) ? brands : typeof brands === "string" ? brands.split(",") : [];
  const first = list
    .map((b) => b.replace(/^[a-z]{2}:/i, "").trim())
    .find((b) => b.length > 0);
  return first ?? null;
}

function categoryTags(p: OpenFoodFactsProduct): string[] {
  if (Array.isArray(p.categories_tags)) return p.categories_tags;
  if (Array.isArray(p.categories)) return p.categories;
  if (typeof p.categories === "string") {
    return p.categories
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
  }
  return [];
}

/** Keeps readable English category names, most specific last. */
function normalizeCategories(p: OpenFoodFactsProduct): string[] {
  const tags = categoryTags(p);
  const english = tags.filter((t) => /^en:[a-z0-9-]+$/.test(t));
  const source = english.length > 0 ? english : tags.filter((t) => !t.includes(":"));
  return Array.from(new Set(source.map(humanizeTag).filter(Boolean)));
}

function nutrient(n: OpenFoodFactsNutriments, key: string, basis: "100g" | "serving"): number | null {
  return nonNegative(toNumber(n[`${key}_${basis}`]));
}

function normalizeNutrition(
  n: OpenFoodFactsNutriments | undefined,
  basis: "100g" | "serving",
): NutritionData {
  const src = n ?? {};
  let energyKcal = nutrient(src, "energy-kcal", basis);
  if (energyKcal === null) {
    const kj = nutrient(src, "energy-kj", basis) ?? nutrient(src, "energy", basis);
    energyKcal = kj !== null ? kj / 4.184 : null;
  }
  const salt = nutrient(src, "salt", basis);
  let sodium = nutrient(src, "sodium", basis);
  if (sodium === null && salt !== null) sodium = salt / 2.5;

  return {
    energyKcal,
    proteins: nutrient(src, "proteins", basis),
    carbohydrates: nutrient(src, "carbohydrates", basis),
    sugars: nutrient(src, "sugars", basis),
    fat: nutrient(src, "fat", basis),
    saturatedFat: nutrient(src, "saturated-fat", basis),
    fiber: nutrient(src, "fiber", basis),
    salt,
    sodium,
  };
}

function hasAnyValue(n: NutritionData): boolean {
  return Object.values(n).some((v) => v !== null);
}

function normalizeNutriScore(grade: unknown): NutriScoreGrade | null {
  const g = typeof grade === "string" ? grade.toLowerCase() : "";
  return ["a", "b", "c", "d", "e"].includes(g) ? (g as NutriScoreGrade) : null;
}

function normalizeNova(value: unknown): NovaGroup | null {
  const n = toNumber(value);
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : null;
}

function normalizeTagList(tags: string[] | undefined): string[] {
  if (!Array.isArray(tags)) return [];
  return Array.from(new Set(tags.map(humanizeTag).filter(Boolean)));
}

function normalizeImage(url: unknown): string | null {
  const u = text(url);
  return u && /^https:\/\//.test(u) ? u : null;
}

export function normalizeProduct(raw: OpenFoodFactsProduct, barcode: string): Product {
  const categoriesTags = categoryTags(raw);
  const perServing = normalizeNutrition(raw.nutriments, "serving");

  return {
    barcode: text(raw.code) ?? barcode,
    name: text(raw.product_name) ?? text(raw.product_name_en) ?? text(raw.generic_name),
    brand: normalizeBrand(raw.brands),
    imageUrl:
      normalizeImage(raw.image_front_url) ??
      normalizeImage(raw.image_url) ??
      normalizeImage(raw.image_front_small_url),
    quantity: text(raw.quantity),
    servingSize: text(raw.serving_size),
    servingQuantity: nonNegative(toNumber(raw.serving_quantity)) || null,
    categories: normalizeCategories(raw),
    nutritionPer100g: normalizeNutrition(raw.nutriments, "100g"),
    nutritionPerServing: hasAnyValue(perServing) ? perServing : null,
    ingredients: {
      text: text(raw.ingredients_text_en) ?? text(raw.ingredients_text),
      allergens: normalizeTagList(raw.allergens_tags),
      traces: normalizeTagList(raw.traces_tags),
    },
    nutriScore: normalizeNutriScore(raw.nutriscore_grade),
    novaGroup: normalizeNova(raw.nova_group),
    isBeverage: categoriesTags.some((t) => /beverages|drinks/.test(t)),
  };
}

export function normalizeSearchHit(raw: OpenFoodFactsProduct): ProductSummary | null {
  const barcode = text(raw.code);
  if (!barcode) return null;
  const categories = normalizeCategories(raw);
  const n = normalizeNutrition(raw.nutriments, "100g");
  return {
    barcode,
    name: text(raw.product_name),
    brand: normalizeBrand(raw.brands),
    imageUrl: normalizeImage(raw.image_front_small_url) ?? normalizeImage(raw.image_front_url),
    category: categories.at(-1) ?? null,
    quantity: text(raw.quantity),
    caloriesPer100g: n.energyKcal,
    nutriScore: normalizeNutriScore(raw.nutriscore_grade),
  };
}

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

/**
 * Browsers don't let pages set User-Agent, so the app identifies itself
 * through the WebView user agent instead (see capacitor.config.ts).
 * Only CORS-safelisted headers are sent, so no preflight request is needed.
 */
async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<{ status: number; body: T | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  let res: Response;
  try {
    res = await fetch(url, { headers: { Accept: "application/json" }, signal: controller.signal });
  } catch (err) {
    if (signal?.aborted && isAbort(err)) throw err;
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    throw new OpenFoodFactsError(
      offline ? "NETWORK" : "API_UNAVAILABLE",
      "Open Food Facts could not be reached.",
      503,
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
  if (res.status === 429) {
    throw new OpenFoodFactsError("API_UNAVAILABLE", "Open Food Facts is rate limiting requests.", 503);
  }
  if (res.status >= 500) {
    throw new OpenFoodFactsError("API_UNAVAILABLE", "Open Food Facts is unavailable.", 503);
  }
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("json")) {
    if (res.status === 404) return { status: 404, body: null };
    throw new OpenFoodFactsError("API_UNAVAILABLE", "Unexpected response from Open Food Facts.", 503);
  }
  try {
    return { status: res.status, body: (await res.json()) as T };
  } catch (err) {
    if (signal?.aborted && isAbort(err)) throw err;
    throw new OpenFoodFactsError("API_UNAVAILABLE", "Unexpected response from Open Food Facts.", 503);
  }
}

/** Development only: sample products stand in when Open Food Facts can't be reached. */
const devFallbackEnabled = () => process.env.NODE_ENV === "development";
const isUnreachable = (err: OpenFoodFactsError) => err.code === "API_UNAVAILABLE" || err.code === "NETWORK";

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** Expects a barcode that already passed validateBarcode. */
export async function getProductByBarcode(barcode: string, signal?: AbortSignal): Promise<ProductResult> {
  try {
    const { status, body } = await fetchJson<OpenFoodFactsResponse>(
      `${PRODUCT_API}/${encodeURIComponent(barcode)}.json?fields=${PRODUCT_FIELDS}`,
      signal,
    );
    if (status === 404 || !body || body.status !== 1 || !body.product) {
      throw new OpenFoodFactsError("NOT_FOUND", "Product not found.", 404);
    }
    return { product: normalizeProduct(body.product, barcode), source: "openfoodfacts" };
  } catch (err) {
    if (err instanceof OpenFoodFactsError && isUnreachable(err) && devFallbackEnabled()) {
      const mock = MOCK_OFF_PRODUCTS.find((p) => p.code === barcode);
      if (mock) return { product: normalizeProduct(mock, barcode), source: "mock" };
    }
    throw err;
  }
}

/** Strips search-engine query syntax so user text is always a plain full-text search. */
export function sanitizeQuery(query: string): string {
  return query
    .replace(/[^\p{L}\p{N}\s'&.-]/gu, " ")
    .replace(/\b(AND|OR|NOT)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

interface SearchOptions {
  query?: string;
  categoryId?: string;
  page?: number;
}

export async function searchProducts(
  { query = "", categoryId, page = 1 }: SearchOptions,
  signal?: AbortSignal,
): Promise<SearchResult> {
  const category = categoryId ? NUTRITION_CATEGORIES.find((c) => c.id === categoryId) : undefined;
  if (categoryId && !category) {
    throw new OpenFoodFactsError("INVALID_QUERY", "Unknown category.", 400);
  }
  const clean = sanitizeQuery(query);
  if (!category && clean.length < 2) {
    throw new OpenFoodFactsError("INVALID_QUERY", "Search needs at least 2 characters.", 400);
  }
  const safePage = Math.min(Math.max(1, Math.floor(page)), 20);
  const q = category ? category.query : clean;

  try {
    const params = new URLSearchParams({
      q,
      page: String(safePage),
      page_size: String(PAGE_SIZE),
      fields: SEARCH_FIELDS,
    });
    if (category) params.set("sort_by", "-unique_scans_n");
    const { body } = await fetchJson<OpenFoodFactsSearchResponse>(`${SEARCH_API}?${params}`, signal);
    if (!body || body.errors?.length) {
      throw new OpenFoodFactsError("API_UNAVAILABLE", "Search failed.", 503);
    }
    const products = (body.hits ?? [])
      .map(normalizeSearchHit)
      .filter((p): p is ProductSummary => p !== null && p.name !== null);
    return {
      products,
      page: body.page ?? safePage,
      pageCount: body.page_count ?? 1,
      count: body.count ?? products.length,
      source: "openfoodfacts",
    };
  } catch (err) {
    if (err instanceof OpenFoodFactsError && isUnreachable(err) && devFallbackEnabled()) {
      const needle = clean.toLowerCase();
      const products = MOCK_OFF_PRODUCTS.map((p) => normalizeProduct(p, p.code ?? ""))
        .filter(
          (p) =>
            category ||
            `${p.name} ${p.brand} ${p.categories.join(" ")}`.toLowerCase().includes(needle),
        )
        .map(
          (p): ProductSummary => ({
            barcode: p.barcode,
            name: p.name,
            brand: p.brand,
            imageUrl: p.imageUrl,
            category: p.categories.at(-1) ?? null,
            quantity: p.quantity,
            caloriesPer100g: p.nutritionPer100g.energyKcal,
            nutriScore: p.nutriScore,
          }),
        );
      return { products, page: 1, pageCount: 1, count: products.length, source: "mock" };
    }
    throw err;
  }
}
