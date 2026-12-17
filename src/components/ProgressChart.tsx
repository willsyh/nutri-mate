"use client";

import { useEffect, useId, useRef, useState } from "react";

import type { WeightEntry } from "@/types/user";
import { formatShortDate } from "@/utils/dates";
import { formatNumber } from "@/utils/format";

/**
 * Weight over time, single series, with the target weight as a labeled
 * reference line. Hover/focus a point for its exact value.
 */
export function ProgressChart({
  entries,
  targetKg,
  height = 220,
}: {
  entries: WeightEntry[];
  targetKg: number | null;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const titleId = useId();
  const figureRef = useRef<HTMLElement>(null);
  // Draw at the real pixel width so labels stay readable on phones.
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = figureRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pad = { top: 24, right: 52, bottom: 28, left: 34 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const values = entries.map((e) => e.weightKg);
  const all = targetKg !== null ? [...values, targetKg] : values;
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (max - min < 2) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  min -= span * 0.1;
  max += span * 0.1;

  const x = (i: number) => pad.left + (entries.length === 1 ? innerW / 2 : (i / (entries.length - 1)) * innerW);
  const y = (v: number) => pad.top + (1 - (v - min) / (max - min)) * innerH;

  // Round-number ticks (0.5, 1, 2, 5 or 10 kg apart), about 3–4 of them.
  const step = [0.5, 1, 2, 5, 10].find((st) => (max - min) / st <= 4) ?? 10;
  const ticks: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max; t += step) ticks.push(Math.round(t * 10) / 10);
  const path = entries.map((e, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(e.weightKg).toFixed(1)}`).join(" ");
  const last = entries.length - 1;
  const focus = active ?? last;

  return (
    <figure ref={figureRef} className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        className="block overflow-visible"
        role="img"
        aria-labelledby={titleId}
        onMouseLeave={() => setActive(null)}
      >
        <title id={titleId}>
          {`Weight from ${formatNumber(values[0])} kg to ${formatNumber(values[last])} kg over ${entries.length} entries${targetKg !== null ? `, target ${formatNumber(targetKg)} kg` : ""}`}
        </title>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeWidth={1} />
            <text x={pad.left - 8} y={y(t)} dy="0.35em" textAnchor="end" className="fill-muted-foreground text-xs tabular">
              {formatNumber(t, step < 1 ? 1 : 0)}
            </text>
          </g>
        ))}

        {targetKg !== null && (
          <g>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(targetKg)}
              y2={y(targetKg)}
              className="stroke-muted-foreground"
              strokeWidth={1.5}
              strokeDasharray="5 5"
            />
            <text x={width - pad.right + 6} y={y(targetKg)} dy="0.35em" className="fill-muted-foreground text-xs font-medium">
              Target
            </text>
          </g>
        )}

        <path d={path} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {entries.map((e, i) => (
          <g key={e.date}>
            <circle
              cx={x(i)}
              cy={y(e.weightKg)}
              r={i === focus ? 6 : 4}
              className="fill-primary stroke-card"
              strokeWidth={2}
            />
            {/* larger invisible hit target */}
            <circle
              cx={x(i)}
              cy={y(e.weightKg)}
              r={16}
              fill="transparent"
              tabIndex={0}
              aria-label={`${formatShortDate(e.date)}: ${formatNumber(e.weightKg)} kg`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="cursor-pointer outline-none"
            />
          </g>
        ))}

        {entries.length > 0 && (
          <g pointerEvents="none">
            <text
              x={x(focus)}
              y={y(entries[focus].weightKg) - 14}
              textAnchor={focus === 0 && entries.length > 1 ? "start" : focus === last && entries.length > 1 ? "end" : "middle"}
              className="fill-foreground text-sm font-semibold tabular"
            >
              {formatNumber(entries[focus].weightKg)} kg
            </text>
          </g>
        )}

        {entries.length > 0 && (
          <>
            <text x={x(0)} y={height - 6} textAnchor={entries.length > 1 ? "start" : "middle"} className="fill-muted-foreground text-xs">
              {formatShortDate(entries[0].date)}
            </text>
            {entries.length > 1 && (
              <text x={x(last)} y={height - 6} textAnchor="end" className="fill-muted-foreground text-xs">
                {formatShortDate(entries[last].date)}
              </text>
            )}
          </>
        )}
      </svg>
    </figure>
  );
}
