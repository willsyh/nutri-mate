import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductDetailClient, ProductSkeleton } from "./ProductDetailClient";

export const metadata: Metadata = { title: "Product" };

/** One static page for every product: the barcode comes from ?barcode=. */
export default function ProductPage() {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetailClient />
    </Suspense>
  );
}
