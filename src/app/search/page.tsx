import type { Metadata } from "next";
import { Suspense } from "react";

import { AppHeader } from "@/components/AppHeader";
import { ResultsSkeleton, SearchFood } from "@/components/SearchFood";

export const metadata: Metadata = { title: "Search food" };

export default function SearchPage() {
  return (
    <div>
      <AppHeader title="Search food" subtitle="Millions of products from Open Food Facts." />
      <Suspense fallback={<ResultsSkeleton />}>
        <SearchFood />
      </Suspense>
    </div>
  );
}
