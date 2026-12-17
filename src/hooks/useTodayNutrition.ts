"use client";

import { useMemo } from "react";

import { sumNutrition, targetsForProfile } from "@/lib/nutrition";
import { useAppState } from "@/lib/store";
import { todayKey } from "@/utils/dates";

/** Today's meals, totals, targets and what's left. Totals are always derived from meals. */
export function useTodayNutrition() {
  const state = useAppState();
  // The clock is only read in the browser (after hydration), never during prerender.
  const date = state.hydrated ? todayKey() : "";

  return useMemo(() => {
    const meals = state.meals.filter((m) => m.date === date);
    const totals = sumNutrition(meals);
    const { targets, personalized } = targetsForProfile(state.profile);
    const log = state.dailyLogs[date] ?? { waterMl: 0, steps: 0 };
    return {
      hydrated: state.hydrated,
      date,
      meals,
      totals,
      targets,
      personalized,
      log,
      profile: state.profile,
      remaining: {
        calories: targets.calories - totals.calories,
        protein: targets.protein - totals.protein,
        carbs: targets.carbs - totals.carbs,
        fat: targets.fat - totals.fat,
      },
    };
  }, [state, date]);
}
