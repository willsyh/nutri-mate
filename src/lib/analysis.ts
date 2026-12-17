import type { NutritionData, Product } from "@/types/product";
import type { DailyTargets, Goal, MealNutrition } from "@/types/user";
import { formatNumber } from "@/utils/format";

import { GOAL_LABELS, hasNutrition, scaleNutrition } from "./nutrition";

/**
 * Turns Open Food Facts data into plain-language observations.
 * Language rules: relative terms only ("relatively high", "consider",
 * "may be suitable"); no medical claims, no "safe"/"dangerous".
 *
 * Levels follow the UK FSA front-of-pack traffic light thresholds
 * (per 100 g for foods, halved for drinks per 100 ml).
 */

export type Level = "low" | "medium" | "high";

interface Thresholds {
  low: number;
  high: number;
}

const FOOD: Record<"fat" | "saturatedFat" | "sugars" | "salt", Thresholds> = {
  fat: { low: 3, high: 17.5 },
  saturatedFat: { low: 1.5, high: 5 },
  sugars: { low: 5, high: 22.5 },
  salt: { low: 0.3, high: 1.5 },
};

const DRINK: typeof FOOD = {
  fat: { low: 1.5, high: 8.75 },
  saturatedFat: { low: 0.75, high: 2.5 },
  sugars: { low: 2.5, high: 11.25 },
  salt: { low: 0.3, high: 0.75 },
};

function level(value: number | null, t: Thresholds): Level | null {
  if (value === null) return null;
  if (value <= t.low) return "low";
  if (value > t.high) return "high";
  return "medium";
}

export interface NutrientLevels {
  fat: Level | null;
  saturatedFat: Level | null;
  sugars: Level | null;
  salt: Level | null;
}

/**
 * Per-portion "high" thresholds (30% of the adult reference intake), which the
 * FSA scheme applies to portions over 100 g/ml. Catches e.g. a 330 ml soda.
 */
const PORTION_HIGH: Record<keyof NutrientLevels, number> = {
  fat: 21,
  saturatedFat: 6,
  sugars: 27,
  salt: 1.8,
};

export function nutrientLevels(product: Product): NutrientLevels {
  const n = product.nutritionPer100g;
  const t = product.isBeverage ? DRINK : FOOD;
  const levels: NutrientLevels = {
    fat: level(n.fat, t.fat),
    saturatedFat: level(n.saturatedFat, t.saturatedFat),
    sugars: level(n.sugars, t.sugars),
    salt: level(n.salt, t.salt),
  };
  if (product.servingQuantity && product.servingQuantity > 100) {
    const factor = product.servingQuantity / 100;
    (Object.keys(PORTION_HIGH) as (keyof NutrientLevels)[]).forEach((k) => {
      const per100 = n[k];
      if (per100 !== null && per100 * factor > PORTION_HIGH[k]) levels[k] = "high";
    });
  }
  return levels;
}

export interface ProductAnalysis {
  /** one or two sentences, the headline observation */
  summary: string;
  goodFor: string[];
  watchOut: string[];
  /** goal-aware notes */
  personal: string[];
  levels: NutrientLevels;
  /** "per serving" or "per 100 g" — what the numbers in the text refer to */
  basisLabel: string;
  hasData: boolean;
}

interface AnalysisContext {
  goal: Goal;
  targets: DailyTargets;
  /** today's totals so far, for "what's left" notes */
  today?: MealNutrition;
}

function g(v: number | null): string {
  return `${formatNumber(v, 1)} g`;
}

export function analyzeProduct(product: Product, ctx: AnalysisContext): ProductAnalysis {
  const per100 = product.nutritionPer100g;
  const levels = nutrientLevels(product);
  const unit = product.isBeverage ? "ml" : "g";

  if (!hasNutrition(per100) && !hasNutrition(product.nutritionPerServing)) {
    return {
      summary:
        "Open Food Facts doesn't have nutrition data for this product yet, so NutriMate can't analyze it. Check the label on the pack.",
      goodFor: [],
      watchOut: product.ingredients.allergens.length
        ? [`Contains: ${product.ingredients.allergens.join(", ")}`]
        : [],
      personal: [],
      levels,
      basisLabel: "",
      hasData: false,
    };
  }

  const hasServing =
    !!product.nutritionPerServing || (!!product.servingQuantity && hasNutrition(per100));
  const serving: NutritionData = hasServing
    ? scaleNutrition(product, { mode: "serving", amount: 1 })
    : per100;
  const basisLabel = hasServing ? "per serving" : `per 100 ${unit}`;

  const kcal100 = per100.energyKcal;
  const proteinEnergyShare =
    per100.proteins !== null && kcal100 ? (per100.proteins * 4) / kcal100 : null;
  const highProtein = (per100.proteins ?? 0) >= 10 && (proteinEnergyShare ?? 0) >= 0.2;
  const sourceOfProtein = !highProtein && (proteinEnergyShare ?? 0) >= 0.12 && (per100.proteins ?? 0) >= 5;
  const highFiber = (per100.fiber ?? 0) >= 6;
  const sourceOfFiber = !highFiber && (per100.fiber ?? 0) >= 3;
  const energyDense = kcal100 !== null && kcal100 >= (product.isBeverage ? 70 : 400);
  const lowEnergy = kcal100 !== null && kcal100 <= (product.isBeverage ? 20 : 100);
  const fastCarbs = (per100.carbohydrates ?? 0) >= 40 || levels.sugars === "high";

  const goodFor: string[] = [];
  const watchOut: string[] = [];

  if (highProtein) goodFor.push("Relatively high in protein");
  else if (sourceOfProtein) goodFor.push("A source of protein");
  if (highFiber) goodFor.push("High in fiber");
  else if (sourceOfFiber) goodFor.push("A source of fiber");
  if (lowEnergy) goodFor.push(product.isBeverage ? "Low-calorie drink" : "Low in calories for its weight");
  if (fastCarbs && !lowEnergy) goodFor.push("Quick energy");
  if (hasServing && serving.energyKcal !== null && serving.energyKcal <= 250 && !product.isBeverage) {
    goodFor.push("Easy portion to snack on");
  }
  if (product.novaGroup === 1) goodFor.push("Unprocessed or minimally processed");
  if (levels.sugars === "low" && levels.salt === "low" && levels.saturatedFat === "low") {
    goodFor.push("Low in sugar, salt and saturated fat");
  }

  if (levels.sugars === "high") watchOut.push("Relatively high sugar");
  if (levels.salt === "high") watchOut.push("Relatively high salt");
  if (levels.saturatedFat === "high") watchOut.push("Relatively high saturated fat");
  else if (levels.fat === "high") watchOut.push("Relatively high fat");
  if (energyDense) watchOut.push("Energy-dense: calories add up quickly");
  if (product.novaGroup === 4) watchOut.push("Ultra-processed (NOVA 4)");
  if (product.ingredients.allergens.length) {
    watchOut.push(`Contains: ${product.ingredients.allergens.join(", ")}`);
  }

  // Headline: the most notable fact, in plain language.
  let summary: string;
  if (levels.sugars === "high" && serving.sugars !== null) {
    summary = `This product contains ${g(serving.sugars)} of sugar ${basisLabel}. If you're trying to reduce your daily sugar intake, consider keeping your portion moderate.`;
  } else if (levels.salt === "high" && serving.salt !== null) {
    summary = `This product has ${g(serving.salt)} of salt ${basisLabel}, which is relatively high. Consider balancing it with lower-salt foods through the day.`;
  } else if (highProtein && serving.proteins !== null) {
    summary = `With ${g(serving.proteins)} of protein ${basisLabel}, this product can make a useful contribution to your daily protein intake.`;
  } else if (energyDense && serving.energyKcal !== null) {
    summary = `At ${formatNumber(serving.energyKcal, 0)} kcal ${basisLabel}, this is an energy-dense choice. Portion size matters more than usual here.`;
  } else if (lowEnergy) {
    summary = `This is a relatively light option at ${formatNumber(kcal100, 0)} kcal per 100 ${unit}, so it may be suitable when you want volume without many calories.`;
  } else {
    summary = `Nothing stands out as particularly high or low here: ${formatNumber(serving.energyKcal, 0)} kcal ${basisLabel}. It may fit most plans in a sensible portion.`;
  }

  return {
    summary,
    goodFor: goodFor.slice(0, 4),
    watchOut,
    personal: personalNotes(product, serving, basisLabel, { highProtein, energyDense, lowEnergy, levels }, ctx),
    levels,
    basisLabel,
    hasData: true,
  };
}

function personalNotes(
  product: Product,
  serving: NutritionData,
  basisLabel: string,
  flags: { highProtein: boolean; energyDense: boolean; lowEnergy: boolean; levels: NutrientLevels },
  { goal, targets, today }: AnalysisContext,
): string[] {
  const notes: string[] = [];
  const kcal = serving.energyKcal;
  const share = kcal !== null ? kcal / targets.calories : null;
  const proteinShare = serving.proteins !== null ? serving.proteins / targets.protein : null;
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const goalName = GOAL_LABELS[goal].toLowerCase();

  if (kcal !== null && share !== null) {
    if (goal === "lose") {
      if (share >= 0.25) {
        notes.push(
          `At ${formatNumber(kcal, 0)} kcal ${basisLabel}, this product may take a significant portion (${pct(share)}) of your daily calorie target.`,
        );
      } else if ((flags.lowEnergy || share <= 0.08) && flags.levels.sugars !== "high") {
        notes.push(`At ${formatNumber(kcal, 0)} kcal ${basisLabel}, this fits comfortably within your calorie target.`);
      } else {
        notes.push(`${formatNumber(kcal, 0)} kcal ${basisLabel} is about ${pct(share)} of your daily calorie target.`);
      }
      if (flags.highProtein) {
        notes.push("Higher-protein foods may help you feel full while you're in a calorie deficit.");
      }
      if (flags.levels.sugars === "high") {
        notes.push("Sugary foods can use up a deficit quickly without keeping you full. Consider a smaller portion.");
      }
    } else if (goal === "maintain") {
      notes.push(`${formatNumber(kcal, 0)} kcal ${basisLabel} is about ${pct(share)} of your daily target.`);
    } else {
      // gain_muscle, lean_bulk, bulk
      if (flags.highProtein && serving.proteins !== null && proteinShare !== null) {
        notes.push(
          `This product can help contribute to your daily protein target: ${g(serving.proteins)} is about ${pct(proteinShare)} of your ${targets.protein} g goal.`,
        );
      }
      if (goal === "bulk" && flags.energyDense) {
        notes.push("Energy-dense foods like this can make a calorie surplus easier to reach.");
      }
      if (goal === "lean_bulk" && flags.levels.sugars === "high") {
        notes.push("For a lean bulk, consider pairing this with a protein source rather than relying on it for surplus calories.");
      }
      if (!flags.highProtein && serving.proteins !== null && proteinShare !== null && proteinShare < 0.05) {
        notes.push(`It's low in protein for a ${goalName} goal, so consider pairing it with a protein source.`);
      }
      if (notes.length === 0) {
        notes.push(`${formatNumber(kcal, 0)} kcal ${basisLabel} is about ${pct(share)} of your ${goalName} calorie target.`);
      }
    }

    if (today) {
      const remaining = targets.calories - today.calories;
      if (remaining > 0 && kcal > remaining) {
        const portion = basisLabel === "per serving" ? "One serving" : `100 ${product.isBeverage ? "ml" : "g"}`;
        notes.push(`${portion} would take you about ${formatNumber(kcal - remaining, 0)} kcal past what's left for today.`);
      }
    }
  }

  return notes;
}
