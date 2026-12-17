"use client";

import { Loader2, SearchX } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { ProductCard } from "@/components/ProductCard";
import { Chip, ResultsSkeleton } from "@/components/SearchFood";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { NUTRITION_CATEGORIES } from "@/data/nutritionCategories";
import { useProductSearch } from "@/hooks/useProductSearch";
import { ERROR_MESSAGES } from "@/lib/apiErrors";

export function NutritionClient() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = params.get("category");
  const category = NUTRITION_CATEGORIES.find((c) => c.id === requested) ?? NUTRITION_CATEGORIES[0];
  const search = useProductSearch({ categoryId: category.id });

  function select(id: string) {
    router.replace(`${pathname}?category=${id}`, { scroll: false });
  }

  return (
    <div className="space-y-5">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Categories">
        {NUTRITION_CATEGORIES.map((c) => (
          <Chip key={c.id} active={c.id === category.id} onClick={() => select(c.id)}>
            <span className="whitespace-nowrap">{c.name}</span>
          </Chip>
        ))}
      </div>

      <section aria-labelledby="category-title" className="rounded-3xl bg-accent p-5">
        <h2 id="category-title" className="text-xl font-bold">
          {category.name}
        </h2>
        <p className="mt-1 max-w-prose text-[15px] leading-relaxed">{category.blurb}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          Think: {category.examples.join(", ")}.{" "}
          <Link href={`/search?q=${encodeURIComponent(category.examples[0])}`} className="font-medium text-primary underline underline-offset-4">
            Search for {category.examples[0].toLowerCase()}
          </Link>
        </p>
      </section>

      <section aria-labelledby="category-products" aria-busy={search.status === "loading"}>
        <h2 id="category-products" className="mb-3 text-base font-semibold">
          Popular products on Open Food Facts
        </h2>
        {search.status === "loading" && <ResultsSkeleton />}
        {search.status === "error" && (
          <ErrorState title="Couldn't load products" message={ERROR_MESSAGES[search.error ?? "UNKNOWN"]} onRetry={search.retry} />
        )}
        {search.status === "success" &&
          (search.products.length === 0 ? (
            <EmptyState icon={SearchX} title="No products in this category yet" />
          ) : (
            <>
              {search.isSample && (
                <p className="mb-2 text-sm text-muted-foreground">Sample data: Open Food Facts is unreachable.</p>
              )}
              <div className="grid gap-2.5 md:grid-cols-2">
                {search.products.map((p, i) => (
                  <ProductCard key={p.barcode} product={p} priority={i < 4} />
                ))}
              </div>
              {search.hasMore && (
                <div className="flex justify-center pt-4">
                  <Button variant="outline" onClick={search.loadMore} disabled={search.loadingMore}>
                    {search.loadingMore && <Loader2 className="animate-spin" aria-hidden />}
                    {search.loadingMore ? "Loading…" : "Show more"}
                  </Button>
                </div>
              )}
            </>
          ))}
      </section>
    </div>
  );
}
