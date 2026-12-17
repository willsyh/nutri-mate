"use client";

import { Droplets, Footprints, Flame, Minus, Pencil, Plus, Scale, Trash2, Beef } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ChoiceChips } from "@/components/ChoiceChips";
import { GoalCard } from "@/components/GoalCard";
import { NumberField } from "@/components/NumberField";
import { ProgressChart } from "@/components/ProgressChart";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTodayNutrition } from "@/hooks/useTodayNutrition";
import { GOAL_LABELS, GOALS } from "@/lib/nutrition";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Goal, GoalSettings } from "@/types/user";
import { addDays, formatShortDate, todayKey } from "@/utils/dates";
import { formatNumber } from "@/utils/format";

export function ProgressClient() {
  const state = useAppState();
  const [editing, setEditing] = useState(false);
  if (!state.hydrated) return <Skeleton className="h-96 rounded-3xl" />;

  const currentKg = state.weights.at(-1)?.weightKg ?? state.profile?.weightKg ?? null;

  if (!state.goal || editing) {
    return (
      <GoalForm
        initial={state.goal}
        currentKg={currentKg}
        defaultGoal={state.profile?.goal ?? "maintain"}
        onDone={() => setEditing(false)}
        onCancel={state.goal ? () => setEditing(false) : undefined}
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-start">
      <div className="space-y-4">
        <GoalCard goal={state.goal} currentKg={currentKg ?? state.goal.startWeightKg} />
        <GoalTimeline goal={state.goal} />
        <Button variant="outline" onClick={() => setEditing(true)}>
          <Pencil aria-hidden /> Edit goal
        </Button>
        <DailyTargets />
      </div>
      <WeightLog targetKg={state.goal.targetWeightKg} />
    </div>
  );
}

function GoalTimeline({ goal }: { goal: GoalSettings }) {
  const end = addDays(goal.startDate, goal.targetWeeks * 7);
  const perWeek = (goal.targetWeightKg - goal.startWeightKg) / goal.targetWeeks;
  const pctPerWeek = Math.abs(perWeek) / goal.startWeightKg;
  return (
    <p className="rounded-2xl bg-card p-4 text-sm ring-1 ring-border">
      Started {formatShortDate(goal.startDate)}, target date {formatShortDate(end)}.{" "}
      {Math.abs(perWeek) < 0.01 ? (
        "Aim to keep your weight steady."
      ) : (
        <>
          That&apos;s about{" "}
          <span className="font-semibold tabular">
            {perWeek > 0 ? "+" : "−"}
            {formatNumber(Math.abs(perWeek), 2)} kg
          </span>{" "}
          per week.
          {pctPerWeek > 0.01 && " That's faster than the 0.5–1% of body weight per week often suggested; consider a longer timeline."}
        </>
      )}
    </p>
  );
}

function GoalForm({
  initial,
  currentKg,
  defaultGoal,
  onDone,
  onCancel,
}: {
  initial: GoalSettings | null;
  currentKg: number | null;
  defaultGoal: Goal;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const [goal, setGoal] = useState<Goal>(initial?.goal ?? defaultGoal);
  const [start, setStart] = useState(String(initial?.startWeightKg ?? currentKg ?? ""));
  const [target, setTarget] = useState(String(initial?.targetWeightKg ?? ""));
  const [weeks, setWeeks] = useState(String(initial?.targetWeeks ?? 12));
  const [errors, setErrors] = useState<{ start?: string; target?: string; weeks?: string }>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const s = Number(start);
    const t = Number(target);
    const w = Number(weeks);
    const next: typeof errors = {};
    if (!start.trim() || !Number.isFinite(s) || s < 30 || s > 300) next.start = "Enter a weight between 30 and 300 kg.";
    if (!target.trim() || !Number.isFinite(t) || t < 30 || t > 300) next.target = "Enter a weight between 30 and 300 kg.";
    if (!Number.isInteger(w) || w < 1 || w > 104) next.weeks = "Enter 1 to 104 weeks.";
    if (!next.start && !next.target) {
      if (goal === "lose" && t >= s) next.target = "For weight loss, the target should be below your current weight.";
      if ((goal === "bulk" || goal === "lean_bulk") && t <= s) next.target = "For a bulk, the target should be above your current weight.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    actions.saveGoal({
      goal,
      startWeightKg: s,
      targetWeightKg: t,
      targetWeeks: w,
      startDate: initial?.startDate ?? todayKey(),
    });
    if (!initial) actions.logWeight(s);
    toast.success("Goal saved");
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-xl space-y-5 rounded-3xl bg-card p-5 ring-1 ring-border">
      <div>
        <h2 className="text-lg font-semibold">{initial ? "Edit your goal" : "Set a weight goal"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Track your weight against a target and timeline.</p>
      </div>
      <ChoiceChips
        name="goal-type"
        legend="Goal"
        value={goal}
        onChange={setGoal}
        choices={GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g] }))}
      />
      <div className="grid grid-cols-2 gap-3">
        <NumberField id="goal-start" label={initial ? "Start weight" : "Current weight"} unit="kg" value={start} onChange={setStart} error={errors.start} />
        <NumberField id="goal-target" label="Target weight" unit="kg" value={target} onChange={setTarget} error={errors.target} />
        <NumberField id="goal-weeks" label="Timeline" unit="weeks" value={weeks} onChange={setWeeks} error={errors.weeks} />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="lg">
          Save goal
        </Button>
        {onCancel && (
          <Button type="button" size="lg" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

function TargetRow({
  icon: Icon,
  label,
  value,
  target,
  unit,
  children,
}: {
  icon: typeof Flame;
  label: string;
  value: number;
  target: number;
  unit: string;
  children?: React.ReactNode;
}) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium">{label}</span>
            <span className="text-sm tabular">
              <span className="font-semibold">{formatNumber(value, 0)}</span>
              <span className="text-muted-foreground"> / {formatNumber(target, 0)} {unit}</span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      {children && <div className="mt-2 flex items-center gap-2 pl-12">{children}</div>}
    </li>
  );
}

function DailyTargets() {
  const today = useTodayNutrition();
  const [steps, setSteps] = useState(today.log.steps ? String(today.log.steps) : "");
  const water = today.log.waterMl;

  function saveSteps(e: FormEvent) {
    e.preventDefault();
    const n = Number(steps);
    if (!Number.isInteger(n) || n < 0 || n > 100_000) {
      toast.error("Enter a whole number of steps between 0 and 100,000.");
      return;
    }
    actions.updateDailyLog(today.date, { steps: n });
    toast.success("Steps saved");
  }

  return (
    <section aria-labelledby="daily-targets" className="rounded-3xl bg-card p-5 ring-1 ring-border">
      <h2 id="daily-targets" className="mb-4 text-base font-semibold">
        Daily targets
      </h2>
      <ul className="divide-y divide-border">
        <TargetRow icon={Flame} label="Calories" value={today.totals.calories} target={today.targets.calories} unit="kcal" />
        <TargetRow icon={Beef} label="Protein" value={today.totals.protein} target={today.targets.protein} unit="g" />
        <TargetRow icon={Droplets} label="Water" value={water} target={today.targets.waterMl} unit="ml">
          <Button
            variant="outline"
            size="sm"
            aria-label="Remove a glass of water"
            disabled={water <= 0}
            onClick={() => actions.updateDailyLog(today.date, { waterMl: Math.max(0, water - 250) })}
          >
            <Minus aria-hidden />
          </Button>
          <Button variant="outline" size="sm" onClick={() => actions.updateDailyLog(today.date, { waterMl: water + 250 })}>
            <Plus aria-hidden /> Glass (250 ml)
          </Button>
        </TargetRow>
        <TargetRow icon={Footprints} label="Steps" value={today.log.steps} target={today.targets.steps} unit="">
          <form onSubmit={saveSteps} className="flex items-center gap-2">
            <label htmlFor="steps-input" className="sr-only">
              Steps today
            </label>
            <input
              id="steps-input"
              inputMode="numeric"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder="Steps today"
              className="h-8 w-28 rounded-lg border border-input bg-background px-2.5 text-sm tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
            />
            <Button type="submit" variant="outline" size="sm">
              Save
            </Button>
          </form>
        </TargetRow>
      </ul>
    </section>
  );
}

function WeightLog({ targetKg }: { targetKg: number }) {
  const { weights } = useAppState();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | undefined>();

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = Number(value);
    if (!value.trim() || !Number.isFinite(n) || n < 30 || n > 300) {
      setError("Enter a weight between 30 and 300 kg.");
      return;
    }
    setError(undefined);
    actions.logWeight(Math.round(n * 10) / 10);
    setValue("");
    toast.success("Weight logged");
  }

  return (
    <section aria-labelledby="weight-progress" className="space-y-4 rounded-3xl bg-card p-5 ring-1 ring-border">
      <h2 id="weight-progress" className="text-base font-semibold">
        Weight progress
      </h2>
      {weights.length === 0 ? (
        <EmptyState icon={Scale} title="No weigh-ins yet" description="Log your weight to start your chart." />
      ) : (
        <ProgressChart entries={weights} targetKg={targetKg} />
      )}

      <form onSubmit={submit} noValidate className="flex items-end gap-2">
        <div className="flex-1">
          <NumberField id="weight-today" label="Today's weight" unit="kg" value={value} onChange={setValue} error={error} />
        </div>
        <Button type="submit" size="lg" className={cn(error && "mb-7")}>
          Log
        </Button>
      </form>

      {weights.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-medium">All weigh-ins ({weights.length})</summary>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1.5 font-medium">Date</th>
                <th className="py-1.5 text-right font-medium">Weight</th>
                <th className="w-10">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...weights].reverse().map((w) => (
                <tr key={w.date}>
                  <td className="py-1.5">{formatShortDate(w.date)}</td>
                  <td className="py-1.5 text-right tabular">{formatNumber(w.weightKg)} kg</td>
                  <td className="text-right">
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete weigh-in from ${formatShortDate(w.date)}`} onClick={() => actions.removeWeight(w.date)}>
                      <Trash2 />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}
