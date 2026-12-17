import type { Metadata } from "next";

import { AppHeader } from "@/components/AppHeader";

import { ScanClient } from "./ScanClient";

export const metadata: Metadata = { title: "Scan product" };

export default function ScanPage() {
  return (
    <div>
      <AppHeader title="Scan product" subtitle="Scan a barcode to see what's inside." />
      <ScanClient />
    </div>
  );
}
