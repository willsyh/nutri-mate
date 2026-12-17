import { cn } from "@/lib/utils";
import { formatNumber } from "@/utils/format";

/**
 * The home "fuel ring": eaten vs target, with what's left as the big number.
 * Goes amber past 100% rather than red: going over is information, not failure.
 */
export function CalorieProgress({
  eaten,
  target,
  size = 208,
  className,
}: {
  eaten: number;
  target: number;
  size?: number;
  className?: string;
}) {
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = target > 0 ? eaten / target : 0;
  const shown = Math.min(1, Math.max(0, ratio));
  const over = eaten > target;
  const left = Math.round(target - eaten);

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={`${formatNumber(eaten, 0)} of ${formatNumber(target, 0)} kcal eaten today`}
      >
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-white/15" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown)}
          className={cn("transition-[stroke-dashoffset] duration-700 ease-out", over ? "stroke-[#f5b54a]" : "stroke-[#8fe0ad]")}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-heading text-5xl font-bold leading-none tabular">{formatNumber(Math.abs(left), 0)}</span>
        <span className="mt-1.5 text-sm text-white/75">{over ? "kcal over" : "kcal left"}</span>
      </div>
    </div>
  );
}
