import type { Metadata } from "next";

import { AppHeader } from "@/components/AppHeader";

import { PlanClient } from "./PlanClient";

export const metadata: Metadata = { title: "My plan" };

export default function PlanPage() {
  return (
    <div>
      <AppHeader title="My plan" subtitle="Pick a goal to see your daily calories and macros." />
      <PlanClient />
    </div>
  );
}
