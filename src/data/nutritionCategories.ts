export interface NutritionCategory {
  id: string;
  name: string;
  /** short plain-language note shown above the results */
  blurb: string;
  examples: string[];
  /** Search-a-licious query, built on the server only */
  query: string;
}

export const NUTRITION_CATEGORIES: NutritionCategory[] = [
  {
    id: "high-protein",
    name: "High protein",
    blurb: "Foods with at least 20 g of protein per 100 g. Useful when you're building toward a protein target.",
    examples: ["Greek yogurt", "Chicken breast", "Eggs", "Tofu", "Lentils"],
    query: "nutriments.proteins_100g:>=20",
  },
  {
    id: "low-calorie",
    name: "Low calorie",
    blurb: "Foods under 80 kcal per 100 g, which let you eat a filling portion for fewer calories.",
    examples: ["Leafy greens", "Berries", "Skyr", "Broth", "Cucumber"],
    query: "nutriments.energy-kcal_100g:<80 AND NOT categories:\"en:beverages\"",
  },
  {
    id: "healthy-carbs",
    name: "Healthy carbs",
    blurb: "Whole grains and cereals with a better Nutri-Score: carbs that bring fiber along.",
    examples: ["Oats", "Brown rice", "Whole-wheat bread", "Quinoa", "Sweet potato"],
    query: "categories:\"en:cereals-and-their-products\" AND (nutriscore_grade:a OR nutriscore_grade:b)",
  },
  {
    id: "healthy-fats",
    name: "Healthy fats",
    blurb: "Nuts, seeds and their butters. Energy-dense, so portions go a long way.",
    examples: ["Almonds", "Peanut butter", "Chia seeds", "Olive oil", "Avocado"],
    query: "categories:\"en:nuts-and-their-products\"",
  },
  {
    id: "fruits",
    name: "Fruits",
    blurb: "Fresh, frozen and dried fruit. Dried fruit packs more sugar per gram than fresh.",
    examples: ["Bananas", "Apples", "Berries", "Oranges", "Dates"],
    query: "categories:\"en:fruits\"",
  },
  {
    id: "vegetables",
    name: "Vegetables",
    blurb: "Vegetables in every form. Most are low in calories and high in fiber.",
    examples: ["Spinach", "Broccoli", "Carrots", "Peppers", "Tomatoes"],
    query: "categories:\"en:vegetables\"",
  },
  {
    id: "drinks",
    name: "Drinks",
    blurb: "Drinks under 20 kcal per 100 ml: water, unsweetened tea and coffee, zero-sugar options.",
    examples: ["Water", "Sparkling water", "Unsweetened tea", "Black coffee"],
    query: "categories:\"en:beverages\" AND nutriments.energy-kcal_100g:<20",
  },
];
