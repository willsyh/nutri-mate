"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ChoiceChips } from "@/components/ChoiceChips";
import { NumberField } from "@/components/NumberField";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ACTIVITY_LABELS,
  analyzeBody,
  GOAL_LABELS,
  GOALS,
  profileToInputs,
} from "@/lib/nutrition";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { ActivityLevel, BodyAnalysisResult, Gender, Goal, UserProfile } from "@/types/user";
import { formatNumber } from "@/utils/format";

const RANGES = {
  age: { min: 15, max: 100, label: "Age", unit: "years" },
  height: { min: 120, max: 230, label: "Height", unit: "cm" },
  weight: { min: 30, max: 300, label: "Weight", unit: "kg" },
  bodyFat: { min: 3, max: 60, label: "Body fat", unit: "%" },
  waist: { min: 40, max: 200, label: "Waist", unit: "cm" },
} as const;

type FieldKey = keyof typeof RANGES;

export const DISCLAIMER = "These estimates are for general informational purposes and are not medical advice.";

export function BodyAnalysisClient() {
  const { hydrated, profile } = useAppState();
  if (!hydrated) return <Skeleton className="h-96 rounded-3xl" />;
  return <BodyForm key={profile ? "saved" : "new"} profile={profile} />;
}

function str(v: number | null | undefined) {
  return v === null || v === undefined ? "" : String(v);
}

function BodyForm({ profile }: { profile: UserProfile | null }) {
  const [fields, setFields] = useState<Record<FieldKey, string>>({
    age: str(profile?.age),
    height: str(profile?.heightCm),
    weight: str(profile?.weightKg),
    bodyFat: str(profile?.bodyFatPct),
    waist: str(profile?.waistCm),
  });
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null);
  const [activity, setActivity] = useState<ActivityLevel>(profile?.activityLevel ?? "moderate");
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? "maintain");
  const [errors, setErrors] = useState<Partial<Record<FieldKey | "gender", string>>>({});

  const savedInputs = profileToInputs(profile);
  const [result, setResult] = useState<BodyAnalysisResult | null>(savedInputs ? analyzeBody(savedInputs) : null);

  const set = (k: FieldKey) => (v: string) => setFields((f) => ({ ...f, [k]: v }));

  function parse(k: FieldKey, optional: boolean): number | null | "error" {
    const raw = fields[k].trim();
    if (raw === "") return optional ? null : "error";
    const n = Number(raw);
    const r = RANGES[k];
    return Number.isFinite(n) && n >= r.min && n <= r.max ? n : "error";
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    const values = {} as Record<FieldKey, number | null>;
    (Object.keys(RANGES) as FieldKey[]).forEach((k) => {
      const optional = k === "bodyFat" || k === "waist";
      const v = parse(k, optional);
      if (v === "error") {
        const r = RANGES[k];
        next[k] = `Enter your ${r.label.toLowerCase()}, between ${r.min} and ${r.max} ${r.unit}.`;
      } else values[k] = v;
    });
    if (!gender) next.gender = "Choose an option.";
    setErrors(next);
    if (Object.keys(next).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    const updated: UserProfile = {
      name: profile?.name ?? "",
      age: values.age,
      gender,
      heightCm: values.height,
      weightKg: values.weight,
      activityLevel: activity,
      goal,
      bodyFatPct: values.bodyFat,
      waistCm: values.waist,
    };
    actions.saveProfile(updated);
    const inputs = profileToInputs(updated);
    if (inputs) setResult(analyzeBody(inputs));
    toast.success("Targets updated", { description: "Your daily targets now use these numbers." });
    requestAnimationFrame(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-start">
      <form onSubmit={submit} noValidate className="space-y-5 rounded-3xl bg-card p-5 ring-1 ring-border">
        <div className="grid grid-cols-2 gap-3">
          <NumberField id="age" label="Age" unit="yrs" value={fields.age} onChange={set("age")} error={errors.age} />
          <NumberField id="height" label="Height" unit="cm" value={fields.height} onChange={set("height")} error={errors.height} />
          <NumberField id="weight" label="Weight" unit="kg" value={fields.weight} onChange={set("weight")} error={errors.weight} />
        </div>

        <div>
          <ChoiceChips
            name="gender"
            legend="Sex used for the formula"
            value={gender}
            onChange={setGender}
            choices={[
              { value: "female", label: "Female" },
              { value: "male", label: "Male" },
              { value: "other", label: "Prefer not to say" },
            ]}
          />
          {errors.gender && <p className="mt-1 text-sm text-destructive">{errors.gender}</p>}
        </div>

        <ChoiceChips
          name="activity"
          legend="Activity level"
          value={activity}
          onChange={setActivity}
          columns={2}
          choices={(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((a) => ({
            value: a,
            label: ACTIVITY_LABELS[a].label,
            hint: ACTIVITY_LABELS[a].hint,
          }))}
        />

        <ChoiceChips
          name="goal"
          legend="Goal"
          value={goal}
          onChange={setGoal}
          choices={GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g] }))}
        />

        <details className="group rounded-2xl bg-muted/60 p-4" open={!!(profile?.bodyFatPct || profile?.waistCm)}>
          <summary className="cursor-pointer text-sm font-medium">More precise (optional)</summary>
          <p className="mt-1 text-xs text-muted-foreground">With body fat %, BMR uses your lean mass (Katch-McArdle).</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <NumberField id="bodyfat" label="Body fat" unit="%" optional value={fields.bodyFat} onChange={set("bodyFat")} error={errors.bodyFat} />
            <NumberField id="waist" label="Waist" unit="cm" optional value={fields.waist} onChange={set("waist")} error={errors.waist} />
          </div>
        </details>

        <Button type="submit" size="lg" className="w-full">
          {result ? "Recalculate" : "Calculate my targets"}
        </Button>
        <p className="text-xs text-muted-foreground">{DISCLAIMER}</p>
      </form>

      <div id="results" className="scroll-mt-6">
        {result ? (
          <Results result={result} goal={goal} />
        ) : (
          <div className="rounded-3xl border-2 border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Fill in your details to see your BMI, energy needs and daily targets.
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 tabular">
        <span className="font-heading text-2xl font-bold">{value}</span>
        {unit && <span className="ml-1 text-sm text-muted-foreground">{unit}</span>}
      </p>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function Results({ result, goal }: { result: BodyAnalysisResult; goal: Goal }) {
  const t = result.targets;
  return (
    <section aria-labelledby="results-title" className="space-y-4">
      <div className="rounded-[28px] bg-ink p-6 text-white">
        <h2 id="results-title" className="text-sm font-medium text-white/70">
          Daily calorie target, {GOAL_LABELS[goal].toLowerCase()}
        </h2>
        <p className="mt-1 tabular">
          <span className="font-heading text-5xl font-bold">{formatNumber(t.calories, 0)}</span>
          <span className="ml-2 text-lg text-white/70">kcal</span>
        </p>
        <dl className="mt-5 grid grid-cols-3 gap-3 tabular">
          {(
            [
              ["Protein", t.protein, "bg-protein"],
              ["Carbs", t.carbs, "bg-carbs"],
              ["Fat", t.fat, "bg-fat"],
            ] as const
          ).map(([label, v, dot]) => (
            <div key={label}>
              <dt className="flex items-center gap-1.5 text-xs text-white/70">
                <span className={cn("size-2 rounded-full", dot)} aria-hidden />
                {label}
              </dt>
              <dd className="font-heading text-2xl font-bold">
                {v}
                <span className="ml-0.5 text-sm font-normal text-white/70">g</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="BMI" value={formatNumber(result.bmi, 1)} note={`${result.bmiCategory} (WHO adult ranges)`} />
        <Stat label="BMR" value={formatNumber(result.bmr, 0)} unit="kcal" note={result.bmrFormula} />
        <Stat label="TDEE" value={formatNumber(result.tdee, 0)} unit="kcal" note="Energy used per day, with activity" />
        <Stat label="Water" value={formatNumber(t.waterMl / 1000, 1)} unit="L" note={`About 35 ml per kg. Steps: ${t.steps.toLocaleString("en-US")}`} />
      </div>

      {result.waistToHeight !== null && (
        <p className="rounded-2xl bg-card p-4 text-sm ring-1 ring-border">
          Waist-to-height ratio: <span className="font-semibold tabular">{formatNumber(result.waistToHeight, 2)}</span>.{" "}
          {result.waistToHeight < 0.5
            ? "That's below 0.5, a commonly used reference point."
            : "That's at or above 0.5, a commonly used reference point. A healthcare professional can help put it in context."}
        </p>
      )}

      <p className="flex gap-2 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          BMI doesn&apos;t distinguish muscle from fat, so it can read high for muscular people. {DISCLAIMER}
        </span>
      </p>

      <div className="flex flex-wrap gap-2">
        <Link href="/plan" className={buttonVariants({ size: "lg" })}>
          See my plan
        </Link>
        <Link href="/progress" className={buttonVariants({ size: "lg", variant: "outline" })}>
          Set a weight goal
        </Link>
      </div>
    </section>
  );
}
