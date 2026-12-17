import type { Metadata } from "next";
import { Suspense } from "react";

import { AppHeader } from "@/components/AppHeader";
import { ResultsSkeleton } from "@/components/SearchFood";

import { NutritionClient } from "./NutritionClient";

export const metadata: Metadata = { title: "Nutrition" };

export default function NutritionPage() {
  return (
    <div>
      <AppHeader title="Nutrition" subtitle="Browse foods by what they bring to your plate." />
      <Suspense fallback={<ResultsSkeleton />}>
        <NutritionClient />
      </Suspense>
    </div>
  );
}
