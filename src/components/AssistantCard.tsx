import { Sparkles } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { Recommendation } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

export function AssistantCard({ recommendation, className }: { recommendation: Recommendation; className?: string }) {
  return (
    <section className={cn("rounded-3xl bg-accent p-5", className)} aria-labelledby="nutrimate-says">
      <div className="flex items-center gap-2 text-accent-foreground">
        <Sparkles className="size-4" aria-hidden />
        <h2 id="nutrimate-says" className="text-base font-semibold">
          NutriMate says
        </h2>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-foreground">{recommendation.text}</p>
      {recommendation.action && (
        <Link href={recommendation.action.href} className={cn(buttonVariants({ variant: "default" }), "mt-4")}>
          {recommendation.action.label}
        </Link>
      )}
    </section>
  );
}
