"use client";

import { cn } from "@/lib/utils";

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

/** Single-select chips backed by native radio inputs (keyboard and screen-reader friendly). */
export function ChoiceChips<T extends string>({
  name,
  legend,
  choices,
  value,
  onChange,
  columns,
}: {
  name: string;
  legend: string;
  choices: Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: 2 | 3;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div
        className={cn(
          "gap-2",
          columns ? `grid ${columns === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}` : "flex flex-wrap",
        )}
      >
        {choices.map((c) => {
          const checked = value === c.value;
          return (
            <label
              key={c.value}
              className={cn(
                "relative flex cursor-pointer flex-col rounded-2xl border px-3.5 py-2.5 text-sm transition-colors",
                "has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
                checked
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-card hover:border-input",
              )}
            >
              <input
                type="radio"
                name={name}
                value={c.value}
                checked={checked}
                onChange={() => onChange(c.value)}
                className="sr-only"
              />
              <span className="font-medium">{c.label}</span>
              {c.hint && <span className="text-xs text-muted-foreground">{c.hint}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
