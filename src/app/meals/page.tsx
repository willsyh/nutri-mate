import type { Metadata } from "next";

import { AppHeader } from "@/components/AppHeader";

import { MealsClient } from "./MealsClient";

export const metadata: Metadata = { title: "Today's meals" };

export default function MealsPage() {
  return (
    <div>
      <AppHeader title="Today's meals" subtitle="Everything you've logged today." />
      <MealsClient />
    </div>
  );
}
