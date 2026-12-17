import type { NutritionData, Product } from "@/types/product";
import type {
  ActivityLevel,
  BodyAnalysisResult,
  DailyTargets,
  Goal,
  MealEntry,
  MealNutrition,
  MealType,
  UserProfile,
} from "@/types/user";
import { round } from "@/utils/format";

/* ------------------------------------------------------------------ */
/* Labels                                                              */
/* ------------------------------------------------------------------ */

export const GOAL_LABELS: Record<Goal, string> = {
  lose: "Lose weight",
  maintain: "Maintain",
  gain_muscle: "Gain muscle",
  lean_bulk: "Lean bulk",
  bulk: "Bulk",
};

export const GOAL_DESCRIPTIONS: Record<Goal, string> = {
  lose: "A moderate calorie deficit with high protein to keep muscle.",
  maintain: "Eat around your estimated daily energy use.",
  gain_muscle: "A small surplus with high protein, for slow, lean gains.",
  lean_bulk: "A modest surplus to build muscle while limiting fat gain.",
  bulk: "A larger surplus for faster weight gain.",
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { label: string; hint: string }> = {
  sedentary: { label: "Sedentary", hint: "Desk job, little exercise" },
  light: { label: "Light", hint: "Exercise 1–3 days a week" },
  moderate: { label: "Moderate", hint: "Exercise 3–5 days a week" },
  active: { label: "Active", hint: "Hard exercise 6–7 days a week" },
  very_active: { label: "Very active", hint: "Physical job plus training" },
};

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
export const GOALS: Goal[] = ["lose", "maintain", "gain_muscle", "lean_bulk", "bulk"];

/* ------------------------------------------------------------------ */
/* Body analysis                                                       */
/* ------------------------------------------------------------------ */

const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** kcal added to (or removed from) TDEE per goal */
function calorieAdjustment(goal: Goal, tdee: number): number {
  switch (goal) {
    case "lose":
      return -Math.min(tdee * 0.2, 750);
    case "maintain":
      return 0;
    case "gain_muscle":
      return 200;
    case "lean_bulk":
      return 300;
    case "bulk":
      return 500;
  }
}

/** grams of protein per kg of body weight */
const PROTEIN_PER_KG: Record<Goal, number> = {
  lose: 2.0,
  maintain: 1.6,
  gain_muscle: 2.0,
  lean_bulk: 1.8,
  bulk: 1.8,
};

/** share of calories from fat */
const FAT_SHARE: Record<Goal, number> = {
  lose: 0.25,
  maintain: 0.28,
  gain_muscle: 0.25,
  lean_bulk: 0.25,
  bulk: 0.27,
};

export function calculateBMI(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** WHO adult BMI categories */
export function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Healthy range";
  if (bmi < 30) return "Overweight";
  return "Obesity range";
}

export interface BodyInputs {
  age: number;
  gender: UserProfile["gender"];
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  bodyFatPct?: number | null;
  waistCm?: number | null;
}

/**
 * BMR: Katch-McArdle when body fat % is known (uses lean mass), otherwise
 * Mifflin-St Jeor. For "other" gender we average the male/female constants.
 */
export function calculateBMR(input: BodyInputs): { bmr: number; formula: BodyAnalysisResult["bmrFormula"] } {
  if (input.bodyFatPct && input.bodyFatPct > 2 && input.bodyFatPct < 70) {
    const leanMass = input.weightKg * (1 - input.bodyFatPct / 100);
    return { bmr: 370 + 21.6 * leanMass, formula: "Katch-McArdle" };
  }
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  const genderConstant = input.gender === "male" ? 5 : input.gender === "female" ? -161 : -78;
  return { bmr: base + genderConstant, formula: "Mifflin-St Jeor" };
}

export function calculateTargets(input: BodyInputs, bmr: number, tdee: number): DailyTargets {
  // Never suggest eating below estimated BMR, nor below a common floor.
  const floor = Math.max(bmr, input.gender === "male" ? 1500 : 1200);
  const calories = Math.max(floor, tdee + calorieAdjustment(input.goal, tdee));
  const protein = input.weightKg * PROTEIN_PER_KG[input.goal];
  const fat = (calories * FAT_SHARE[input.goal]) / 9;
  const carbs = Math.max(0, (calories - protein * 4 - fat * 9) / 4);

  return {
    calories: Math.round(calories / 10) * 10,
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
    waterMl: Math.round((input.weightKg * 35) / 50) * 50,
    steps: input.goal === "lose" ? 10_000 : 8_000,
  };
}

export function analyzeBody(input: BodyInputs): BodyAnalysisResult {
  const bmi = calculateBMI(input.weightKg, input.heightCm);
  const { bmr, formula } = calculateBMR(input);
  const tdee = bmr * ACTIVITY_FACTORS[input.activityLevel];
  return {
    bmi: round(bmi, 1),
    bmiCategory: bmiCategory(bmi),
    bmr: Math.round(bmr),
    bmrFormula: formula,
    tdee: Math.round(tdee),
    targets: calculateTargets(input, bmr, tdee),
    waistToHeight: input.waistCm ? round(input.waistCm / input.heightCm, 2) : null,
  };
}

export function profileToInputs(profile: UserProfile | null): BodyInputs | null {
  if (!profile || !profile.age || !profile.heightCm || !profile.weightKg) return null;
  return {
    age: profile.age,
    gender: profile.gender,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    activityLevel: profile.activityLevel,
    goal: profile.goal,
    bodyFatPct: profile.bodyFatPct,
    waistCm: profile.waistCm,
  };
}

/** Used until the user completes Body Analysis. */
export const DEFAULT_TARGETS: DailyTargets = {
  calories: 2000,
  protein: 100,
  carbs: 250,
  fat: 65,
  waterMl: 2000,
  steps: 8000,
};

export function targetsForProfile(profile: UserProfile | null): { targets: DailyTargets; personalized: boolean } {
  const inputs = profileToInputs(profile);
  if (!inputs) return { targets: DEFAULT_TARGETS, personalized: false };
  return { targets: analyzeBody(inputs).targets, personalized: true };
}

/* ------------------------------------------------------------------ */
/* Meals                                                               */
/* ------------------------------------------------------------------ */

export const EMPTY_TOTALS: MealNutrition = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  sugar: 0,
  fiber: 0,
  sodiumMg: 0,
};

export function sumNutrition(meals: MealEntry[]): MealNutrition {
  return meals.reduce<MealNutrition>(
    (acc, m) => ({
      calories: acc.calories + m.nutrition.calories,
      protein: acc.protein + m.nutrition.protein,
      carbs: acc.carbs + m.nutrition.carbs,
      fat: acc.fat + m.nutrition.fat,
      sugar: (acc.sugar ?? 0) + (m.nutrition.sugar ?? 0),
      fiber: (acc.fiber ?? 0) + (m.nutrition.fiber ?? 0),
      sodiumMg: (acc.sodiumMg ?? 0) + (m.nutrition.sodiumMg ?? 0),
    }),
    { ...EMPTY_TOTALS },
  );
}

export type PortionMode = "serving" | "grams";

export interface Portion {
  mode: PortionMode;
  /** number of servings, or grams/ml */
  amount: number;
}

/** Which portion modes a product supports, given the data Open Food Facts has. */
export function availablePortionModes(product: Product): PortionMode[] {
  const modes: PortionMode[] = [];
  if (product.nutritionPerServing || (product.servingQuantity && hasNutrition(product.nutritionPer100g))) {
    modes.push("serving");
  }
  if (hasNutrition(product.nutritionPer100g)) modes.push("grams");
  return modes;
}

export function hasNutrition(n: NutritionData | null | undefined): n is NutritionData {
  return !!n && (n.energyKcal !== null || n.proteins !== null || n.carbohydrates !== null || n.fat !== null);
}

/** Scales nutrition for a portion. Missing values stay null so the UI can say so. */
export function scaleNutrition(product: Product, portion: Portion): NutritionData {
  let base: NutritionData;
  let factor: number;
  if (portion.mode === "serving") {
    if (product.servingQuantity && hasNutrition(product.nutritionPer100g)) {
      base = product.nutritionPer100g;
      factor = (product.servingQuantity / 100) * portion.amount;
    } else {
      base = product.nutritionPerServing ?? product.nutritionPer100g;
      factor = portion.amount;
    }
  } else {
    base = product.nutritionPer100g;
    factor = portion.amount / 100;
  }
  const scale = (v: number | null) => (v === null ? null : v * factor);
  return {
    energyKcal: scale(base.energyKcal),
    proteins: scale(base.proteins),
    carbohydrates: scale(base.carbohydrates),
    sugars: scale(base.sugars),
    fat: scale(base.fat),
    saturatedFat: scale(base.saturatedFat),
    fiber: scale(base.fiber),
    salt: scale(base.salt),
    sodium: scale(base.sodium),
  };
}

export function toMealNutrition(n: NutritionData): MealNutrition {
  return {
    calories: round(n.energyKcal ?? 0, 0),
    protein: round(n.proteins ?? 0, 1),
    carbs: round(n.carbohydrates ?? 0, 1),
    fat: round(n.fat ?? 0, 1),
    sugar: n.sugars === null ? null : round(n.sugars, 1),
    fiber: n.fiber === null ? null : round(n.fiber, 1),
    sodiumMg: n.sodium === null ? null : round(n.sodium * 1000, 0),
  };
}

export function portionLabel(product: Product, portion: Portion): string {
  const unit = product.isBeverage ? "ml" : "g";
  if (portion.mode === "grams") return `${round(portion.amount, 1)} ${unit}`;
  const count = round(portion.amount, 2);
  const servingText = product.servingSize ?? (product.servingQuantity ? `${product.servingQuantity} ${unit}` : null);
  return `${count} ${count === 1 ? "serving" : "servings"}${servingText ? ` (${servingText})` : ""}`;
}
