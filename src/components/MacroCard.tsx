import { cn } from "@/lib/utils";
import { formatNumber } from "@/utils/format";

export type Macro = "protein" | "carbs" | "fat";

export const MACRO_META: Record<Macro, { label: string; bar: string; dot: string }> = {
  protein: { label: "Protein", bar: "bg-protein", dot: "bg-protein" },
  carbs: { label: "Carbs", bar: "bg-carbs", dot: "bg-carbs" },
  fat: { label: "Fat", bar: "bg-fat", dot: "bg-fat" },
};

/** One macro: eaten / target with a bar. Text always carries the numbers; color is identity only. */
export function MacroCard({
  macro,
  eaten,
  target,
  className,
}: {
  macro: Macro;
  eaten: number;
  target: number;
  className?: string;
}) {
  const meta = MACRO_META[macro];
  const pct = target > 0 ? Math.min(100, (eaten / target) * 100) : 0;
  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <span className={cn("size-2 rounded-full", meta.dot)} aria-hidden />
          {meta.label}
        </span>
      </div>
      <p className="mt-1 tabular">
        <span className="font-heading text-xl font-bold">{formatNumber(eaten, 0)}</span>
        <span className="text-sm text-muted-foreground"> / {formatNumber(target, 0)} g</span>
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`${meta.label} progress`}
        aria-valuemin={0}
        aria-valuemax={Math.round(target)}
        aria-valuenow={Math.round(Math.min(eaten, target))}
      >
        <div className={cn("h-full rounded-full transition-[width] duration-500", meta.bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
