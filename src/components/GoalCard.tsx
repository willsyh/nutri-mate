import { Target } from "lucide-react";

import { GOAL_LABELS } from "@/lib/nutrition";
import type { GoalSettings } from "@/types/user";
import { formatNumber } from "@/utils/format";

export function goalProgress(goal: GoalSettings, currentKg: number): number {
  const total = goal.targetWeightKg - goal.startWeightKg;
  if (Math.abs(total) < 0.05) return 100;
  const done = (currentKg - goal.startWeightKg) / total;
  return Math.round(Math.min(1, Math.max(0, done)) * 100);
}

export function GoalCard({ goal, currentKg }: { goal: GoalSettings; currentKg: number }) {
  const pct = goalProgress(goal, currentKg);
  const toGo = Math.abs(goal.targetWeightKg - currentKg);
  return (
    <section className="rounded-3xl bg-ink p-5 text-white" aria-labelledby="goal-card-title">
      <div className="flex items-center gap-2 text-white/75">
        <Target className="size-4" aria-hidden />
        <h2 id="goal-card-title" className="text-sm font-medium">
          {GOAL_LABELS[goal.goal]}, {goal.targetWeeks} weeks
        </h2>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 tabular">
        <div>
          <p className="text-xs text-white/65">Start</p>
          <p className="font-heading text-xl font-bold">{formatNumber(goal.startWeightKg)} kg</p>
        </div>
        <div>
          <p className="text-xs text-white/65">Current</p>
          <p className="font-heading text-xl font-bold">{formatNumber(currentKg)} kg</p>
        </div>
        <div>
          <p className="text-xs text-white/65">Target</p>
          <p className="font-heading text-xl font-bold">{formatNumber(goal.targetWeightKg)} kg</p>
        </div>
      </div>
      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15"
        role="progressbar"
        aria-label="Goal progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="h-full rounded-full bg-[#8fe0ad] transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-3 text-[15px]">
        {pct >= 100 ? (
          "You've reached your target weight."
        ) : (
          <>
            You&apos;re <span className="font-semibold">{pct}%</span> of the way to your goal, with{" "}
            {formatNumber(toGo)} kg to go.
          </>
        )}
      </p>
    </section>
  );
}
