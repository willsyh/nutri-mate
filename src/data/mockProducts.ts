import type { OpenFoodFactsProduct } from "@/types/product";

/**
 * DEVELOPMENT FALLBACK ONLY.
 *
 * These raw Open Food Facts-shaped records are served only when
 * NODE_ENV === "development" AND the real Open Food Facts API cannot be
 * reached (offline, outage). They go through the same normalizer as live
 * data and the UI labels them as sample data. Production always uses
 * Open Food Facts and never falls back to these.
 */
export const MOCK_OFF_PRODUCTS: OpenFoodFactsProduct[] = [
  {
    code: "5449000000996",
    product_name: "Coca-Cola Original Taste",
    brands: "Coca-Cola",
    quantity: "330 ml",
    serving_size: "330 ml",
    serving_quantity: 330,
    categories_tags: ["en:beverages", "en:sodas", "en:colas"],
    ingredients_text:
      "Carbonated water, sugar, colour (caramel E150d), acid (phosphoric acid), natural flavourings including caffeine.",
    allergens_tags: [],
    nutriscore_grade: "e",
    nova_group: 4,
    nutriments: {
      "energy-kcal_100g": 42,
      fat_100g: 0,
      "saturated-fat_100g": 0,
      carbohydrates_100g: 10.6,
      sugars_100g: 10.6,
      proteins_100g: 0,
      salt_100g: 0,
      sodium_100g: 0,
    },
  },
  {
    code: "089686170726",
    product_name: "Mi Goreng Instant Fried Noodles",
    brands: "Indomie",
    quantity: "85 g",
    serving_size: "85 g",
    serving_quantity: 85,
    categories_tags: ["en:instant-noodles"],
    ingredients_text:
      "Noodles (wheat flour, palm oil, tapioca starch, salt, emulsifier), seasoning (salt, sugar, flavour enhancer, garlic, onion), seasoning oil, sweet soy sauce, chili sauce, fried onion.",
    allergens_tags: ["en:gluten", "en:soybeans", "en:wheat"],
    nutriscore_grade: "d",
    nova_group: 4,
    nutriments: {
      "energy-kcal_100g": 459,
      fat_100g: 20,
      "saturated-fat_100g": 9.4,
      carbohydrates_100g: 60,
      sugars_100g: 8.2,
      fiber_100g: 2.4,
      proteins_100g: 9.4,
      salt_100g: 3.2,
      sodium_100g: 1.28,
    },
  },
  {
    code: "5060088706015",
    product_name: "Chocolate Peanut Protein Bar",
    brands: "Sample Brand",
    quantity: "60 g",
    serving_size: "1 bar (60 g)",
    serving_quantity: 60,
    categories_tags: ["en:protein-bars"],
    ingredients_text:
      "Milk protein blend, peanuts (18%), sweetener (maltitol), cocoa butter, soy crisps, emulsifier (soy lecithin).",
    allergens_tags: ["en:milk", "en:peanuts", "en:soybeans"],
    traces_tags: ["en:nuts"],
    nutriscore_grade: "c",
    nova_group: 4,
    nutriments: {
      "energy-kcal_100g": 360,
      fat_100g: 13,
      "saturated-fat_100g": 5.2,
      carbohydrates_100g: 32,
      sugars_100g: 3.1,
      fiber_100g: 6.5,
      proteins_100g: 33,
      salt_100g: 0.6,
      sodium_100g: 0.24,
    },
  },
  {
    code: "3033490004743",
    product_name: "Natural Plain Yogurt",
    brands: "Sample Dairy",
    quantity: "500 g",
    serving_size: "125 g",
    serving_quantity: 125,
    categories_tags: ["en:dairies", "en:yogurts"],
    ingredients_text: "Pasteurised milk, milk proteins, live yogurt cultures.",
    allergens_tags: ["en:milk"],
    nutriscore_grade: "a",
    nova_group: 1,
    nutriments: {
      "energy-kcal_100g": 61,
      fat_100g: 3.2,
      "saturated-fat_100g": 2.1,
      carbohydrates_100g: 4.7,
      sugars_100g: 4.7,
      proteins_100g: 3.5,
      salt_100g: 0.12,
      sodium_100g: 0.048,
    },
  },
];
