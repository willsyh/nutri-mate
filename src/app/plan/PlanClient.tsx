"use client";

import { Activity, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MEAL_SUGGESTIONS } from "@/data/mealSuggestions";
import { analyzeBody, GOAL_DESCRIPTIONS, GOAL_LABELS, GOALS, MEAL_TYPE_LABELS, profileToInputs } from "@/lib/nutrition";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Goal, UserProfile } from "@/types/user";
import { formatNumber } from "@/utils/format";

export function PlanClient() {
  const { hydrated, profile } = useAppState();
  if (!hydrated) return <Skeleton className="h-96 rounded-3xl" />;
  const inputs = profileToInputs(profile);
  if (!profile || !inputs) {
    return (
      <EmptyState
        icon={Activity}
        title="Start with your body analysis"
        description="Your plan is built from your age, height, weight and activity. It takes about a minute."
        action={
          <Link href="/body" className={buttonVariants({ size: "lg" })}>
            Start body analysis
          </Link>
        }
        className="rounded-3xl bg-card ring-1 ring-border"
      />
    );
  }
  return <Plan profile={profile} />;
}

function Plan({ profile }: { profile: UserProfile }) {
  const [selected, setSelected] = useState<Goal>(profile.goal);
  const inputs = profileToInputs({ ...profile, goal: selected })!;
  const { targets, tdee } = analyzeBody(inputs);
  const isCurrent = selected === profile.goal;
  const diff = targets.calories - tdee;

  function apply() {
    actions.saveProfile({ ...profile, goal: selected });
    toast.success(`Plan set to ${GOAL_LABELS[selected]}`);
  }

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Choose your goal</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {GOALS.map((g) => {
            const active = g === selected;
            return (
              <label
                key={g}
                className={cn(
                  "relative cursor-pointer rounded-2xl border p-4 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
                  active ? "border-primary bg-accent" : "border-border bg-card hover:border-input",
                )}
              >
                <input type="radio" name="goal" value={g} checked={active} onChange={() => setSelected(g)} className="sr-only" />
                <span className="flex items-center justify-between font-semibold">
                  {GOAL_LABELS[g]}
                  {g === profile.goal && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                      Current
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{GOAL_DESCRIPTIONS[g]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <section aria-labelledby="plan-targets" className="rounded-[28px] bg-ink p-6 text-white">
        <h2 id="plan-targets" className="text-sm font-medium text-white/70">
          Daily targets for {GOAL_LABELS[selected].toLowerCase()}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-5 tabular sm:grid-cols-4">
          <div>
            <p className="text-xs text-white/70">Calories</p>
            <p className="font-heading text-4xl font-bold">{formatNumber(targets.calories, 0)}</p>
            <p className="text-xs text-white/70">
              {diff === 0 ? "Same as your TDEE" : `${diff > 0 ? "+" : "−"}${formatNumber(Math.abs(diff), 0)} vs your TDEE`}
            </p>
          </div>
          {(
            [
              ["Protein", targets.protein, "bg-protein"],
              ["Carbs", targets.carbs, "bg-carbs"],
              ["Fat", targets.fat, "bg-fat"],
            ] as const
          ).map(([label, v, dot]) => (
            <div key={label}>
              <p className="flex items-center gap-1.5 text-xs text-white/70">
                <span className={cn("size-2 rounded-full", dot)} aria-hidden />
                {label}
              </p>
              <p className="font-heading text-4xl font-bold">
                {v}
                <span className="ml-0.5 text-base font-normal text-white/70">g</span>
              </p>
            </div>
          ))}
        </div>
        {!isCurrent && (
          <Button size="lg" onClick={apply} className="mt-6 bg-[#8fe0ad] text-ink hover:bg-[#8fe0ad]/85">
            <Check aria-hidden /> Use this plan
          </Button>
        )}
      </section>

      <section aria-labelledby="suggested-meals">
        <h2 id="suggested-meals" className="text-lg font-semibold">
          Suggested meals
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ideas that fit a {GOAL_LABELS[selected].toLowerCase()} day. Values are approximate.
        </p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {MEAL_SUGGESTIONS[selected].map((m) => (
            <li key={m.name} className="rounded-2xl bg-card p-4 ring-1 ring-border">
              <p className="text-xs font-medium text-muted-foreground">{MEAL_TYPE_LABELS[m.mealType]}</p>
              <p className="mt-0.5 font-semibold">{m.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{m.description}</p>
              <p className="mt-2 text-sm tabular">
                <span className="font-semibold">{m.calories} kcal</span>
                <span className="text-muted-foreground">, {m.protein} g protein</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted-foreground tabular">
          Together: about {MEAL_SUGGESTIONS[selected].reduce((s, m) => s + m.calories, 0)} kcal and{" "}
          {MEAL_SUGGESTIONS[selected].reduce((s, m) => s + m.protein, 0)} g protein. Adjust portions to match your{" "}
          {formatNumber(targets.calories, 0)} kcal target.
        </p>
      </section>
    </div>
  );
}
