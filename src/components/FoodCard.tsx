import Link from "next/link";

import type { ProductSummary } from "@/types/product";
import { productHref } from "@/utils/routes";

import { NutriScorePill } from "./NutriScoreBadge";
import { ProductImage } from "./ProductImage";

/** Compact tile for horizontal "recently viewed" rails. */
export function FoodCard({ product }: { product: ProductSummary }) {
  const name = product.name ?? "Unnamed product";
  return (
    <Link
      href={productHref(product.barcode)}
      className="flex w-36 shrink-0 flex-col gap-2 rounded-2xl bg-card p-2.5 ring-1 ring-border transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ProductImage src={product.imageUrl} alt={name} size={116} className="w-full rounded-xl" />
      <p className="line-clamp-2 text-sm font-medium leading-snug">{name}</p>
      <div className="mt-auto flex items-center justify-between gap-1">
        <span className="truncate text-xs text-muted-foreground">{product.brand ?? ""}</span>
        <NutriScorePill grade={product.nutriScore} />
      </div>
    </Link>
  );
}
