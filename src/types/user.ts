export type Gender = "male" | "female" | "other";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export type Goal = "lose" | "maintain" | "gain_muscle" | "lean_bulk" | "bulk";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface UserProfile {
  name: string;
  age: number | null;
  gender: Gender | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevel;
  goal: Goal;
  bodyFatPct: number | null;
  waistCm: number | null;
}

export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DailyTargets extends MacroTargets {
  waterMl: number;
  steps: number;
}

export interface BodyAnalysisResult {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  bmrFormula: "Mifflin-St Jeor" | "Katch-McArdle";
  tdee: number;
  targets: DailyTargets;
  waistToHeight: number | null;
}

export interface MealNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar: number | null;
  fiber: number | null;
  sodiumMg: number | null;
}

export interface MealEntry {
  id: string;
  /** local calendar date, YYYY-MM-DD */
  date: string;
  mealType: MealType;
  createdAt: string;
  barcode: string | null;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  /** human readable portion, e.g. "1 serving (330 ml)" or "150 g" */
  serving: string;
  nutrition: MealNutrition;
}

export interface WeightEntry {
  date: string;
  weightKg: number;
}

export interface GoalSettings {
  goal: Goal;
  startWeightKg: number;
  targetWeightKg: number;
  targetWeeks: number;
  startDate: string;
}

export interface DailyLog {
  waterMl: number;
  steps: number;
}
