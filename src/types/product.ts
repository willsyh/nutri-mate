/**
 * Raw Open Food Facts shapes. Only the fields NutriMate requests are typed,
 * and every one of them is optional: products are crowd-sourced and any
 * field can be missing.
 */
export type OpenFoodFactsNutriments = Partial<Record<string, number | string>>;

export interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  generic_name?: string;
  brands?: string | string[];
  image_url?: string;
  image_front_url?: string;
  image_front_small_url?: string;
  categories?: string | string[];
  categories_tags?: string[];
  ingredients_text?: string;
  ingredients_text_en?: string;
  allergens?: string;
  allergens_tags?: string[];
  traces_tags?: string[];
  serving_size?: string;
  serving_quantity?: number | string;
  quantity?: string;
  nutriments?: OpenFoodFactsNutriments;
  nutriscore_grade?: string;
  nova_group?: number | string;
}

/** Response of GET /api/v2/product/{barcode}.json */
export interface OpenFoodFactsResponse {
  code?: string;
  status?: number;
  status_verbose?: string;
  product?: OpenFoodFactsProduct;
}

/** Response of the Search-a-licious endpoint (search.openfoodfacts.org/search) */
export interface OpenFoodFactsSearchResponse {
  hits?: OpenFoodFactsProduct[];
  page?: number;
  page_size?: number;
  page_count?: number;
  count?: number;
  errors?: { title?: string; description?: string }[];
}

/* ------------------------------------------------------------------ */
/* Normalized shapes: the UI only ever sees these.                     */
/* ------------------------------------------------------------------ */

/** Nutrient amounts. `null` means "not reported", never zero. Grams unless noted. */
export interface NutritionData {
  energyKcal: number | null;
  proteins: number | null;
  carbohydrates: number | null;
  sugars: number | null;
  fat: number | null;
  saturatedFat: number | null;
  fiber: number | null;
  salt: number | null;
  /** grams, as reported by Open Food Facts; shown to users in mg */
  sodium: number | null;
}

export interface IngredientData {
  text: string | null;
  allergens: string[];
  traces: string[];
}

export type NutriScoreGrade = "a" | "b" | "c" | "d" | "e";
export type NovaGroup = 1 | 2 | 3 | 4;

export interface Product {
  barcode: string;
  name: string | null;
  brand: string | null;
  imageUrl: string | null;
  quantity: string | null;
  servingSize: string | null;
  /** serving weight/volume in g or ml when Open Food Facts knows it */
  servingQuantity: number | null;
  categories: string[];
  nutritionPer100g: NutritionData;
  nutritionPerServing: NutritionData | null;
  ingredients: IngredientData;
  nutriScore: NutriScoreGrade | null;
  novaGroup: NovaGroup | null;
  isBeverage: boolean;
}

/** Lightweight shape for search results and recent lists. */
export interface ProductSummary {
  barcode: string;
  name: string | null;
  brand: string | null;
  imageUrl: string | null;
  category: string | null;
  quantity: string | null;
  caloriesPer100g: number | null;
  nutriScore: NutriScoreGrade | null;
}

export type DataSource = "openfoodfacts" | "mock";

export interface ProductResult {
  product: Product;
  source: DataSource;
}

export interface SearchResult {
  products: ProductSummary[];
  page: number;
  pageCount: number;
  count: number;
  source: DataSource;
}

export type ProductErrorCode =
  | "INVALID_BARCODE"
  | "NOT_FOUND"
  | "INVALID_QUERY"
  | "API_UNAVAILABLE"
  | "NETWORK"
  | "UNKNOWN";

export interface ApiErrorBody {
  error: { code: ProductErrorCode; message: string };
}
