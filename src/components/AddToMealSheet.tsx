"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  availablePortionModes,
  MEAL_TYPE_LABELS,
  MEAL_TYPES,
  portionLabel,
  scaleNutrition,
  toMealNutrition,
  type PortionMode,
} from "@/lib/nutrition";
import { actions } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";
import type { MealType } from "@/types/user";
import { todayKey } from "@/utils/dates";
import { formatNumber, round } from "@/utils/format";

import { ChoiceChips } from "./ChoiceChips";

function defaultMealType(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 17) return "snack";
  return "dinner";
}

export function AddToMealSheet({
  product,
  open,
  onOpenChange,
  onAdded,
}: {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: () => void;
}) {
  const modes = availablePortionModes(product);
  const unit = product.isBeverage ? "ml" : "g";
  const [mealType, setMealType] = useState<MealType>(defaultMealType);
  const [mode, setMode] = useState<PortionMode>(modes[0] ?? "grams");
  const [servings, setServings] = useState(1);
  const [grams, setGrams] = useState(String(product.servingQuantity ?? 100));

  const gramsNum = Number(grams);
  const gramsValid = Number.isFinite(gramsNum) && gramsNum > 0 && gramsNum <= 5000;
  const amount = mode === "serving" ? servings : gramsNum;
  const valid = modes.length > 0 && (mode === "serving" ? servings > 0 : gramsValid);
  const nutrition = valid ? toMealNutrition(scaleNutrition(product, { mode, amount })) : null;

  function add() {
    if (!valid || !nutrition) return;
    actions.addMeal({
      date: todayKey(),
      mealType,
      barcode: product.barcode,
      name: product.name ?? "Unnamed product",
      brand: product.brand,
      imageUrl: product.imageUrl,
      serving: portionLabel(product, { mode, amount }),
      nutrition,
    });
    toast.success("Added to your meals ✓", {
      description: `${product.name ?? "Product"}: ${MEAL_TYPE_LABELS[mealType]}, ${formatNumber(nutrition.calories, 0)} kcal`,
    });
    onAdded();
    onOpenChange(false);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-xl overflow-y-auto rounded-t-[28px]">
        <SheetHeader>
          <SheetTitle className="font-heading text-xl font-bold">Add to today&apos;s meals</SheetTitle>
          <SheetDescription className="line-clamp-1">{product.name ?? "Unnamed product"}</SheetDescription>
        </SheetHeader>

        {modes.length === 0 ? (
          <p className="px-4 text-sm text-muted-foreground">
            This product has no nutrition data on Open Food Facts, so it can&apos;t be counted toward your totals.
            You can add it as a custom food from Today&apos;s meals.
          </p>
        ) : (
          <div className="space-y-5 px-4">
            <ChoiceChips
              name="meal-type"
              legend="Meal"
              value={mealType}
              onChange={setMealType}
              choices={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_TYPE_LABELS[m] }))}
            />

            <div className="space-y-3">
              <p className="text-sm font-medium">Amount</p>
              {modes.length > 1 && (
                <div className="inline-flex rounded-full bg-muted p-1 text-sm" role="group" aria-label="Portion unit">
                  {modes.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={mode === m}
                      onClick={() => setMode(m)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                        mode === m ? "bg-card shadow-sm" : "text-muted-foreground",
                      )}
                    >
                      {m === "serving" ? "Servings" : unit === "ml" ? "Millilitres" : "Grams"}
                    </button>
                  ))}
                </div>
              )}

              {mode === "serving" ? (
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Fewer servings"
                    onClick={() => setServings((s) => Math.max(0.5, round(s - 0.5, 1)))}
                    disabled={servings <= 0.5}
                  >
                    <Minus />
                  </Button>
                  <output className="min-w-16 text-center font-heading text-2xl font-bold tabular" aria-live="polite">
                    {formatNumber(servings, 1)}
                  </output>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="More servings"
                    onClick={() => setServings((s) => Math.min(20, round(s + 0.5, 1)))}
                  >
                    <Plus />
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {product.servingSize ? `× ${product.servingSize}` : "serving"}
                  </span>
                </div>
              ) : (
                <div>
                  <label htmlFor="portion-grams" className="sr-only">
                    Amount in {unit}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="portion-grams"
                      inputMode="decimal"
                      value={grams}
                      onChange={(e) => setGrams(e.target.value.replace(",", "."))}
                      aria-invalid={!gramsValid}
                      aria-describedby={!gramsValid ? "portion-error" : undefined}
                      className="h-12 w-32 rounded-xl border border-input bg-card px-3.5 text-lg font-semibold tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive"
                    />
                    <span className="text-muted-foreground">{unit}</span>
                  </div>
                  {!gramsValid && (
                    <p id="portion-error" className="mt-1.5 text-sm text-destructive">
                      Enter an amount between 1 and 5000 {unit}.
                    </p>
                  )}
                </div>
              )}
            </div>

            {nutrition && (
              <dl className="grid grid-cols-4 gap-2 rounded-2xl bg-muted p-3 text-center tabular">
                {(
                  [
                    ["Calories", nutrition.calories, "kcal", "bg-kcal"],
                    ["Protein", nutrition.protein, "g", "bg-protein"],
                    ["Carbs", nutrition.carbs, "g", "bg-carbs"],
                    ["Fat", nutrition.fat, "g", "bg-fat"],
                  ] as const
                ).map(([label, v, u, dot]) => (
                  <div key={label}>
                    <dt className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                      <span className={cn("size-1.5 rounded-full", dot)} aria-hidden />
                      {label}
                    </dt>
                    <dd className="font-heading text-lg font-bold">
                      {formatNumber(v, 0)}
                      <span className="ml-0.5 text-xs font-normal text-muted-foreground">{u}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}

        <SheetFooter>
          <Button size="lg" onClick={add} disabled={!valid}>
            <Check aria-hidden />
            Add to {MEAL_TYPE_LABELS[mealType]}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
