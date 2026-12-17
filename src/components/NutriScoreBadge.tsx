import type { NovaGroup, NutriScoreGrade } from "@/types/product";
import { cn } from "@/lib/utils";

const GRADES: NutriScoreGrade[] = ["a", "b", "c", "d", "e"];

const GRADE_STYLE: Record<NutriScoreGrade, string> = {
  a: "bg-[#038141] text-white",
  b: "bg-[#85bb2f] text-[#132a20]",
  c: "bg-[#fecb02] text-[#132a20]",
  d: "bg-[#ee8100] text-[#132a20]",
  e: "bg-[#e63e11] text-white",
};

export const NUTRISCORE_MEANING: Record<NutriScoreGrade, string> = {
  a: "Generally better nutritional profile",
  b: "Favourable nutritional profile",
  c: "Average nutritional profile",
  d: "Less favourable nutritional profile",
  e: "Consider limiting frequency or portion",
};

/** Compact grade pill for lists. */
export function NutriScorePill({ grade, className }: { grade: NutriScoreGrade | null; className?: string }) {
  if (!grade) return null;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-bold",
        GRADE_STYLE[grade],
        className,
      )}
      title={`Nutri-Score ${grade.toUpperCase()}: ${NUTRISCORE_MEANING[grade]}`}
    >
      <span className="sr-only">Nutri-Score </span>
      {grade.toUpperCase()}
    </span>
  );
}

/** Full A–E scale with the product's grade raised. */
export function NutriScoreScale({ grade }: { grade: NutriScoreGrade }) {
  return (
    <div>
      <div className="flex items-end gap-1" role="img" aria-label={`Nutri-Score ${grade.toUpperCase()} on a scale from A to E`}>
        {GRADES.map((g) => {
          const active = g === grade;
          return (
            <span
              key={g}
              className={cn(
                "grid flex-1 place-items-center rounded-lg font-heading font-bold transition-all",
                GRADE_STYLE[g],
                active ? "h-12 text-2xl shadow-md ring-2 ring-white ring-offset-2 ring-offset-ink/20" : "h-8 text-sm opacity-35",
              )}
            >
              {g.toUpperCase()}
            </span>
          );
        })}
      </div>
      <p className="mt-3 text-sm">
        <span className="font-semibold">{grade.toUpperCase()}</span>: {NUTRISCORE_MEANING[grade]}.
      </p>
    </div>
  );
}

export const NOVA_INFO: Record<NovaGroup, { title: string; text: string }> = {
  1: { title: "Unprocessed or minimally processed", text: "Foods close to their natural state, like fresh fruit, plain milk or eggs." },
  2: { title: "Processed culinary ingredients", text: "Ingredients such as oils, butter, sugar or salt, used to cook other foods." },
  3: { title: "Processed foods", text: "Foods made by adding salt, sugar or oil to natural foods, like cheese or canned vegetables." },
  4: { title: "Ultra-processed foods", text: "Industrial recipes with ingredients you wouldn't usually cook with, such as flavourings or emulsifiers." },
};

const NOVA_STYLE: Record<NovaGroup, string> = {
  1: "bg-[#00aa00] text-white",
  2: "bg-[#ffcc00] text-[#132a20]",
  3: "bg-[#ff6600] text-white",
  4: "bg-[#ff0000] text-white",
};

export function NovaScale({ group }: { group: NovaGroup }) {
  return (
    <div className="flex gap-3">
      <span
        className={cn("grid size-12 shrink-0 place-items-center rounded-xl font-heading text-2xl font-bold", NOVA_STYLE[group])}
        aria-hidden
      >
        {group}
      </span>
      <div>
        <p className="font-semibold">
          NOVA {group}: {NOVA_INFO[group].title}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">{NOVA_INFO[group].text}</p>
      </div>
    </div>
  );
}
