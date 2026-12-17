"use client";

import { useState } from "react";

import { nutrientLevels } from "@/lib/analysis";
import { hasNutrition, scaleNutrition } from "@/lib/nutrition";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";

import { NutritionCard } from "./NutritionCard";

type Basis = "serving" | "100g";

export function ProductNutrition({ product }: { product: Product }) {
  const per100 = product.nutritionPer100g;
  const canServing = !!product.nutritionPerServing || (!!product.servingQuantity && hasNutrition(per100));
  const [basis, setBasis] = useState<Basis>(canServing ? "serving" : "100g");
  const unit = product.isBeverage ? "ml" : "g";

  if (!hasNutrition(per100) && !hasNutrition(product.nutritionPerServing)) {
    return (
      <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
        Nutrition data unavailable. Open Food Facts doesn&apos;t have nutrition facts for this product yet.
      </p>
    );
  }

  const n = basis === "serving" ? scaleNutrition(product, { mode: "serving", amount: 1 }) : per100;
  const levels = nutrientLevels(product);
  const servingText = product.servingSize ?? (product.servingQuantity ? `${product.servingQuantity} ${unit}` : "serving");

  return (
    <div className="space-y-3">
      {canServing && (
        <div className="inline-flex rounded-full bg-muted p-1 text-sm" role="group" aria-label="Show nutrition">
          {(["serving", "100g"] as const).map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={basis === b}
              onClick={() => setBasis(b)}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                basis === b ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {b === "serving" ? `Per serving (${servingText})` : `Per 100 ${unit}`}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <NutritionCard label="Calories" value={n.energyKcal} unit="kcal" decimals={0} emphasis />
        <NutritionCard label="Protein" value={n.proteins} unit="g" accent="bg-protein" />
        <NutritionCard label="Carbohydrates" value={n.carbohydrates} unit="g" accent="bg-carbs" />
        <NutritionCard label="Fat" value={n.fat} unit="g" accent="bg-fat" level={levels.fat} />
        <NutritionCard label="Saturated fat" value={n.saturatedFat} unit="g" level={levels.saturatedFat} />
        <NutritionCard label="Sugar" value={n.sugars} unit="g" level={levels.sugars} />
        <NutritionCard label="Fiber" value={n.fiber} unit="g" />
        <NutritionCard label="Salt" value={n.salt} unit="g" decimals={2} level={levels.salt} />
        <NutritionCard label="Sodium" value={n.sodium === null ? null : n.sodium * 1000} unit="mg" decimals={0} />
      </div>
      <p className="text-xs text-muted-foreground">
        High/low labels follow UK front-of-pack guidelines (per 100 {unit}, or per portion for large portions).
      </p>
    </div>
  );
}
