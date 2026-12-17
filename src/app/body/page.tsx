import type { Metadata } from "next";

import { AppHeader } from "@/components/AppHeader";

import { BodyAnalysisClient } from "./BodyAnalysisClient";

export const metadata: Metadata = { title: "Body analysis" };

export default function BodyPage() {
  return (
    <div>
      <AppHeader title="Body analysis" subtitle="Estimate your energy needs and set daily targets." />
      <BodyAnalysisClient />
    </div>
  );
}
