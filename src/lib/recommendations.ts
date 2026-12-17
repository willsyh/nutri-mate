import type { DailyTargets, Goal, MealEntry, MealNutrition } from "@/types/user";

import { formatNumber } from "@/utils/format";

import { GOAL_LABELS } from "./nutrition";

export interface Recommendation {
  text: string;
  action?: { label: string; href: string };
}

/** One clear, data-based suggestion for the home screen. */
export function dailyRecommendation({
  totals,
  targets,
  goal,
  meals,
  personalized,
  hour = new Date().getHours(),
}: {
  totals: MealNutrition;
  targets: DailyTargets;
  goal: Goal;
  meals: MealEntry[];
  personalized: boolean;
  hour?: number;
}): Recommendation {
  const left = Math.round(targets.calories - totals.calories);
  const proteinLeft = Math.round(targets.protein - totals.protein);
  const proteinRatio = targets.protein > 0 ? totals.protein / targets.protein : 1;
  const calorieRatio = targets.calories > 0 ? totals.calories / targets.calories : 0;

  if (!personalized) {
    return {
      text: "These targets are general defaults. Complete Body Analysis so NutriMate can set calorie and protein targets for you.",
      action: { label: "Start body analysis", href: "/body" },
    };
  }

  if (meals.length === 0) {
    return {
      text:
        hour < 11
          ? `Your target today is ${formatNumber(targets.calories, 0)} kcal with ${formatNumber(targets.protein, 0)} g protein. A breakfast with 25–35 g of protein is a strong start.`
          : `Nothing logged yet today. Scan or search what you've eaten so your totals stay accurate.`,
      action: { label: "Scan a product", href: "/scan" },
    };
  }

  if (left < -150) {
    return {
      text:
        goal === "bulk" || goal === "lean_bulk"
          ? `You're ${formatNumber(Math.abs(left), 0)} kcal past today's target. Occasional overshoots are normal on a ${GOAL_LABELS[goal].toLowerCase()}.`
          : `You're ${formatNumber(Math.abs(left), 0)} kcal over today's target. Consider lighter, protein-forward choices for the rest of the day; one day doesn't undo progress.`,
    };
  }

  if (left <= 150) {
    return proteinLeft > 15
      ? { text: `You're close to your calorie target, with ${formatNumber(proteinLeft, 0)} g of protein still to go. A lean option like Greek yogurt or a protein shake could close the gap.` }
      : { text: "You've hit your calorie and protein targets for today. Nicely balanced." };
  }

  if (proteinRatio < calorieRatio - 0.2 && proteinLeft > 20) {
    return {
      text: `You have ${formatNumber(left, 0)} kcal left and still need ${formatNumber(proteinLeft, 0)} g of protein. Consider a high-protein ${hour >= 16 ? "dinner" : "next meal"} to catch up.`,
      action: { label: "Find high-protein foods", href: "/nutrition?category=high-protein" },
    };
  }

  const meal = hour < 11 ? "lunch" : hour < 16 ? "an afternoon snack and dinner" : "dinner";
  return {
    text: `You still have ${formatNumber(left, 0)} kcal remaining today. Consider ${meal} with a good protein source to help reach your ${GOAL_LABELS[goal].toLowerCase()} goal.`,
  };
}
