"use client";

import { Activity, ChevronRight, PlusCircle, ScanBarcode, Search, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { AssistantCard } from "@/components/AssistantCard";
import { CalorieProgress } from "@/components/CalorieProgress";
import { FoodCard } from "@/components/FoodCard";
import { MacroCard } from "@/components/MacroCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useTodayNutrition } from "@/hooks/useTodayNutrition";
import { MEAL_TYPE_LABELS, MEAL_TYPES } from "@/lib/nutrition";
import { dailyRecommendation } from "@/lib/recommendations";
import { useAppState } from "@/lib/store";
import { greetingFor } from "@/utils/dates";
import { formatNumber } from "@/utils/format";

const QUICK_ACTIONS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/scan", label: "Scan product", icon: ScanBarcode },
  { href: "/search", label: "Search food", icon: Search },
  { href: "/meals", label: "Add meal", icon: PlusCircle },
  { href: "/body", label: "Body analysis", icon: Activity },
];

export function HomeClient() {
  const today = useTodayNutrition();
  const { recentProducts } = useAppState();

  if (!today.hydrated) return <HomeSkeleton />;

  const name = today.profile?.name?.trim();
  const rec = dailyRecommendation({
    totals: today.totals,
    targets: today.targets,
    goal: today.profile?.goal ?? "maintain",
    meals: today.meals,
    personalized: today.personalized,
  });

  return (
    <div className="space-y-6">
      <header className="pt-2">
        <h1 className="text-3xl font-bold md:text-4xl">
          {greetingFor()}
          {name ? `, ${name}` : ""} <span aria-hidden>👋</span>
        </h1>
        <p className="mt-1 text-muted-foreground">Let&apos;s take care of your nutrition today.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <section
          aria-labelledby="today-calories"
          className="flex flex-col items-center gap-5 rounded-[28px] bg-ink p-6 text-white sm:flex-row sm:items-center sm:gap-8"
        >
          <CalorieProgress eaten={today.totals.calories} target={today.targets.calories} />
          <div className="text-center sm:text-left">
            <h2 id="today-calories" className="text-sm font-medium text-white/70">
              Today&apos;s calories
            </h2>
            <p className="mt-1 tabular">
              <span className="font-heading text-3xl font-bold">{formatNumber(today.totals.calories, 0)}</span>
              <span className="text-lg text-white/70"> / {formatNumber(today.targets.calories, 0)} kcal</span>
            </p>
            <p className="mt-2 text-sm text-white/70">
              {today.meals.length === 0
                ? "Nothing logged yet."
                : `${today.meals.length} ${today.meals.length === 1 ? "item" : "items"} logged today.`}
            </p>
            {!today.personalized && (
              <Link href="/body" className="mt-3 inline-block text-sm font-medium text-[#8fe0ad] underline underline-offset-4">
                Personalize your targets
              </Link>
            )}
          </div>
        </section>

        <section aria-labelledby="macros-title" className="rounded-3xl bg-card p-5 ring-1 ring-border">
          <h2 id="macros-title" className="text-base font-semibold">
            Macros
          </h2>
          <div className="mt-4 grid gap-5">
            <MacroCard macro="protein" eaten={today.totals.protein} target={today.targets.protein} />
            <MacroCard macro="carbs" eaten={today.totals.carbs} target={today.targets.carbs} />
            <MacroCard macro="fat" eaten={today.totals.fat} target={today.targets.fat} />
          </div>
        </section>
      </div>

      <section aria-labelledby="quick-actions">
        <h2 id="quick-actions" className="sr-only">
          Quick actions
        </h2>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {QUICK_ACTIONS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-2 rounded-2xl bg-card px-1 py-4 text-center text-xs font-medium ring-1 ring-border transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-sm"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </section>

      <AssistantCard recommendation={rec} />

      <section aria-labelledby="todays-meals" className="rounded-3xl bg-card p-5 ring-1 ring-border">
        <div className="flex items-center justify-between">
          <h2 id="todays-meals" className="text-base font-semibold">
            Today&apos;s meals
          </h2>
          <Link href="/meals" className="flex items-center text-sm font-medium text-primary hover:underline">
            See all <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-border">
          {MEAL_TYPES.map((m) => {
            const entries = today.meals.filter((e) => e.mealType === m);
            const kcal = entries.reduce((s, e) => s + e.nutrition.calories, 0);
            return (
              <li key={m} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-medium">{MEAL_TYPE_LABELS[m]}</span>
                <span className="min-w-0 truncate pl-4 text-right text-muted-foreground">
                  {entries.length === 0
                    ? "Not logged"
                    : `${entries.map((e) => e.name).slice(0, 2).join(", ")}${entries.length > 2 ? ` +${entries.length - 2}` : ""}`}
                  {entries.length > 0 && (
                    <span className="ml-2 font-semibold text-foreground tabular">{formatNumber(kcal, 0)} kcal</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {recentProducts.length > 0 && (
        <section aria-labelledby="recent-products">
          <h2 id="recent-products" className="mb-3 text-base font-semibold">
            Recently viewed
          </h2>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
            {recentProducts.map((p) => (
              <FoodCard key={p.barcode} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-6 pt-2" aria-busy="true" aria-label="Loading your day">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Skeleton className="h-64 rounded-[28px]" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
      <Skeleton className="h-24 rounded-2xl" />
    </div>
  );
}
