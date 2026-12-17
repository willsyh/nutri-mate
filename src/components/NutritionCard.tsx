import type { Level } from "@/lib/analysis";
import { cn } from "@/lib/utils";
import { NA, formatNumber } from "@/utils/format";

const LEVEL_STYLE: Record<Level, string> = {
  low: "bg-good-soft text-primary",
  medium: "bg-muted text-muted-foreground",
  high: "bg-warn-soft text-warn",
};

/** One nutrient value. Missing values read "N/A", never 0 or NaN. */
export function NutritionCard({
  label,
  value,
  unit,
  decimals = 1,
  level,
  accent,
  emphasis = false,
}: {
  label: string;
  value: number | null;
  unit: string;
  decimals?: number;
  level?: Level | null;
  /** tailwind bg class for a macro identity dot */
  accent?: string;
  emphasis?: boolean;
}) {
  const missing = value === null;
  return (
    <div className={cn("rounded-2xl bg-card p-3.5 ring-1 ring-border", emphasis && "col-span-2 sm:col-span-1")}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {accent && <span className={cn("size-2 rounded-full", accent)} aria-hidden />}
          {label}
        </span>
        {level && (
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", LEVEL_STYLE[level])}>
            {level === "high" ? "High" : level === "low" ? "Low" : "Medium"}
          </span>
        )}
      </div>
      <p className="mt-1.5 tabular">
        {missing ? (
          <span className="font-heading text-lg font-semibold text-muted-foreground">{NA}</span>
        ) : (
          <>
            <span className={cn("font-heading font-bold", emphasis ? "text-3xl" : "text-2xl")}>
              {formatNumber(value, decimals)}
            </span>
            <span className="ml-1 text-sm text-muted-foreground">{unit}</span>
          </>
        )}
      </p>
    </div>
  );
}
