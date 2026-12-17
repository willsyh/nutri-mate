"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { MEAL_TYPE_LABELS } from "@/lib/nutrition";
import { actions } from "@/lib/store";
import type { MealEntry, MealType } from "@/types/user";
import { formatNumber } from "@/utils/format";
import { productHref } from "@/utils/routes";

import { ProductImage } from "./ProductImage";

/** One meal slot (e.g. Lunch) with its entries and subtotal. */
export function MealCard({
  mealType,
  entries,
  editable = true,
}: {
  mealType: MealType;
  entries: MealEntry[];
  editable?: boolean;
}) {
  const kcal = entries.reduce((s, e) => s + e.nutrition.calories, 0);
  return (
    <section className="rounded-3xl bg-card p-4 ring-1 ring-border" aria-labelledby={`meal-${mealType}`}>
      <div className="flex items-baseline justify-between">
        <h3 id={`meal-${mealType}`} className="text-base font-semibold">
          {MEAL_TYPE_LABELS[mealType]}
        </h3>
        <span className="text-sm text-muted-foreground tabular">{formatNumber(kcal, 0)} kcal</span>
      </div>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nothing logged yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <ProductImage src={e.imageUrl} alt={e.name} size={44} className="rounded-lg ring-1 ring-border" />
              <div className="min-w-0 flex-1">
                {e.barcode ? (
                  <Link href={productHref(e.barcode)} className="line-clamp-1 text-sm font-medium hover:underline">
                    {e.name}
                  </Link>
                ) : (
                  <p className="line-clamp-1 text-sm font-medium">{e.name}</p>
                )}
                <p className="truncate text-xs text-muted-foreground tabular">
                  {e.serving}: P {formatNumber(e.nutrition.protein, 0)} g, C {formatNumber(e.nutrition.carbs, 0)} g, F{" "}
                  {formatNumber(e.nutrition.fat, 0)} g
                </p>
              </div>
              <span className="text-sm font-semibold tabular">{formatNumber(e.nutrition.calories, 0)}</span>
              {editable && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${e.name}`}
                  onClick={() => actions.removeMeal(e.id)}
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
