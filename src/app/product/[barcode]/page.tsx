import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import { ProductDetailClient } from "./ProductDetailClient";

export const metadata: Metadata = { title: "Product" };

async function ProductLoader({ params }: { params: PageProps<"/product/[barcode]">["params"] }) {
  const { barcode } = await params;
  return <ProductDetailClient key={barcode} barcode={decodeURIComponent(barcode)} />;
}

export default function ProductPage({ params }: PageProps<"/product/[barcode]">) {
  return (
    <Suspense fallback={<Skeleton className="mt-16 h-72 rounded-[28px]" />}>
      <ProductLoader params={params} />
    </Suspense>
  );
}
