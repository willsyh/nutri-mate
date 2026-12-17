import type { Metadata } from "next";

import { AppHeader } from "@/components/AppHeader";

import { ProgressClient } from "./ProgressClient";

export const metadata: Metadata = { title: "My goals" };

export default function ProgressPage() {
  return (
    <div>
      <AppHeader title="My goals" subtitle="Your weight goal, daily targets and progress." />
      <ProgressClient />
    </div>
  );
}
