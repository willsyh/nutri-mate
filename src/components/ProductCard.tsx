import Link from "next/link";

import type { ProductSummary } from "@/types/product";
import { formatNumber } from "@/utils/format";
import { productHref } from "@/utils/routes";

import { NutriScorePill } from "./NutriScoreBadge";
import { ProductImage } from "./ProductImage";

/** Search result / product list row. */
export function ProductCard({ product, priority }: { product: ProductSummary; priority?: boolean }) {
  const name = product.name ?? "Unnamed product";
  return (
    <Link
      href={productHref(product.barcode)}
      className="group flex gap-3 rounded-2xl bg-card p-3 ring-1 ring-border transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ProductImage src={product.imageUrl} alt={name} size={72} className="rounded-xl ring-1 ring-border" priority={priority} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-medium leading-snug group-hover:underline">{name}</p>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {[product.brand, product.quantity].filter(Boolean).join(", ") || "Brand unavailable"}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="tabular">
            {product.caloriesPer100g !== null ? (
              <>
                <span className="font-semibold">{formatNumber(product.caloriesPer100g, 0)}</span>
                <span className="text-muted-foreground"> kcal/100 g</span>
              </>
            ) : (
              <span className="text-muted-foreground">Calories N/A</span>
            )}
          </span>
          <NutriScorePill grade={product.nutriScore} />
          {product.category && (
            <span className="truncate text-xs text-muted-foreground">{product.category}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
