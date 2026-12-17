"use client";

import { PenLine, ScanBarcode, Search } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ChoiceChips } from "@/components/ChoiceChips";
import { MacroCard } from "@/components/MacroCard";
import { MealCard } from "@/components/MealCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTodayNutrition } from "@/hooks/useTodayNutrition";
import { MEAL_TYPE_LABELS, MEAL_TYPES } from "@/lib/nutrition";
import { actions } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { MealType } from "@/types/user";
import { todayKey } from "@/utils/dates";
import { formatNumber } from "@/utils/format";

export function MealsClient() {
  const today = useTodayNutrition();

  if (!today.hydrated) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="space-y-4">
        <section aria-label="Today's totals" className="rounded-3xl bg-card p-5 ring-1 ring-border">
          <p className="tabular">
            <span className="font-heading text-3xl font-bold">{formatNumber(today.totals.calories, 0)}</span>
            <span className="text-muted-foreground"> / {formatNumber(today.targets.calories, 0)} kcal</span>
          </p>
          <p className="text-sm text-muted-foreground">
            {today.remaining.calories >= 0
              ? `${formatNumber(today.remaining.calories, 0)} kcal left today`
              : `${formatNumber(-today.remaining.calories, 0)} kcal over today's target`}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <MacroCard macro="protein" eaten={today.totals.protein} target={today.targets.protein} />
            <MacroCard macro="carbs" eaten={today.totals.carbs} target={today.targets.carbs} />
            <MacroCard macro="fat" eaten={today.totals.fat} target={today.targets.fat} />
          </div>
        </section>

        <div className="grid grid-cols-2 gap-2">
          <Link href="/scan" className={cn(buttonVariants({ size: "lg" }))}>
            <ScanBarcode aria-hidden /> Scan product
          </Link>
          <Link href="/search" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
            <Search aria-hidden /> Search food
          </Link>
        </div>

        {MEAL_TYPES.map((m) => (
          <MealCard key={m} mealType={m} entries={today.meals.filter((e) => e.mealType === m)} />
        ))}
      </div>

      <CustomFoodForm />
    </div>
  );
}

const FIELDS = [
  { key: "calories", label: "Calories", unit: "kcal", max: 5000 },
  { key: "protein", label: "Protein", unit: "g", max: 500 },
  { key: "carbs", label: "Carbs", unit: "g", max: 1000 },
  { key: "fat", label: "Fat", unit: "g", max: 500 },
] as const;

type FieldKey = (typeof FIELDS)[number]["key"];

function CustomFoodForm() {
  const [name, setName] = useState("");
  const [mealType, setMealType] = useState<MealType>("snack");
  const [values, setValues] = useState<Record<FieldKey, string>>({ calories: "", protein: "", carbs: "", fat: "" });
  const [errors, setErrors] = useState<Partial<Record<FieldKey | "name", string>>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Give this food a name.";
    const parsed = {} as Record<FieldKey, number>;
    for (const f of FIELDS) {
      const raw = values[f.key].trim();
      const n = raw === "" ? (f.key === "calories" ? NaN : 0) : Number(raw.replace(",", "."));
      if (!Number.isFinite(n) || n < 0 || n > f.max) {
        next[f.key] = f.key === "calories" && raw === "" ? "Enter the calories." : `Enter 0–${f.max} ${f.unit}.`;
      } else parsed[f.key] = n;
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    actions.addMeal({
      date: todayKey(),
      mealType,
      barcode: null,
      name: name.trim(),
      brand: null,
      imageUrl: null,
      serving: "1 portion",
      nutrition: {
        calories: Math.round(parsed.calories),
        protein: parsed.protein,
        carbs: parsed.carbs,
        fat: parsed.fat,
        sugar: null,
        fiber: null,
        sodiumMg: null,
      },
    });
    toast.success("Added to your meals ✓", { description: `${name.trim()}: ${MEAL_TYPE_LABELS[mealType]}` });
    setName("");
    setValues({ calories: "", protein: "", carbs: "", fat: "" });
  }

  return (
    <section aria-labelledby="custom-food" className="rounded-3xl bg-card p-5 ring-1 ring-border lg:sticky lg:top-8">
      <h2 id="custom-food" className="flex items-center gap-2 text-base font-semibold">
        <PenLine className="size-4 text-muted-foreground" aria-hidden /> Add a custom food
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">For home-cooked meals or anything without a barcode.</p>
      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor="cf-name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="cf-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="e.g. Chicken fried rice"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "cf-name-error" : undefined}
            className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive"
          />
          {errors.name && (
            <p id="cf-name-error" className="mt-1 text-sm text-destructive">
              {errors.name}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label htmlFor={`cf-${f.key}`} className="text-sm font-medium">
                {f.label} <span className="font-normal text-muted-foreground">({f.unit})</span>
              </label>
              <input
                id={`cf-${f.key}`}
                inputMode="decimal"
                value={values[f.key]}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                placeholder={f.key === "calories" ? "Required" : "0"}
                aria-invalid={!!errors[f.key]}
                aria-describedby={errors[f.key] ? `cf-${f.key}-error` : undefined}
                className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3.5 tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive"
              />
              {errors[f.key] && (
                <p id={`cf-${f.key}-error`} className="mt-1 text-xs text-destructive">
                  {errors[f.key]}
                </p>
              )}
            </div>
          ))}
        </div>
        <ChoiceChips
          name="cf-meal"
          legend="Meal"
          value={mealType}
          onChange={setMealType}
          choices={MEAL_TYPES.map((m) => ({ value: m, label: MEAL_TYPE_LABELS[m] }))}
        />
        <Button type="submit" size="lg" className="w-full">
          Add to {MEAL_TYPE_LABELS[mealType]}
        </Button>
      </form>
    </section>
  );
}
