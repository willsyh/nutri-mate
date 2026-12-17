"use client";

import { AlertTriangle, CheckCircle2, ExternalLink, Plus, ScanBarcode, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AddToMealSheet } from "@/components/AddToMealSheet";
import { AppHeader } from "@/components/AppHeader";
import { NovaScale, NutriScoreScale } from "@/components/NutriScoreBadge";
import { ProductImage } from "@/components/ProductImage";
import { ProductNutrition } from "@/components/ProductNutrition";
import { ErrorState } from "@/components/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProduct } from "@/hooks/useProduct";
import { useTodayNutrition } from "@/hooks/useTodayNutrition";
import { analyzeProduct } from "@/lib/analysis";
import { ERROR_MESSAGES } from "@/lib/apiErrors";
import { GOAL_LABELS, scaleNutrition } from "@/lib/nutrition";
import { actions } from "@/lib/store";
import { cn } from "@/lib/utils";
import { setViewedProduct } from "@/lib/viewContext";
import type { DataSource, Product } from "@/types/product";

export function ProductDetailClient() {
  const barcode = useSearchParams().get("barcode") ?? "";
  return <ProductDetail key={barcode} barcode={barcode} />;
}

function ProductDetail({ barcode }: { barcode: string }) {
  const result = useProduct(barcode);

  if (result.status === "loading") return <ProductSkeleton />;

  if (result.status === "error") {
    const notFound = result.error === "NOT_FOUND" || result.error === "INVALID_BARCODE";
    return (
      <div>
        <AppHeader title="Product" back />
        <ErrorState
          title={notFound ? "Product not found" : "Couldn't load this product"}
          message={ERROR_MESSAGES[result.error]}
          onRetry={notFound ? undefined : result.retry}
        >
          <Link href="/search" className={buttonVariants({ variant: notFound ? "default" : "ghost" })}>
            <Search aria-hidden /> Search by name
          </Link>
          <Link href="/scan" className={buttonVariants({ variant: "ghost" })}>
            <ScanBarcode aria-hidden /> Scan again
          </Link>
        </ErrorState>
      </div>
    );
  }

  return <ProductView product={result.data.product} source={result.data.source} />;
}

function Section({ id, title, children, className }: { id: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("rounded-3xl bg-card p-5 ring-1 ring-border", className)}>
      <h2 id={id} className="mb-4 text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function ProductView({ product, source }: { product: Product; source: DataSource }) {
  const today = useTodayNutrition();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const goal = today.profile?.goal ?? "maintain";
  const analysis = analyzeProduct(product, { goal, targets: today.targets, today: today.totals });
  const name = product.name ?? "Unnamed product";

  useEffect(() => {
    actions.rememberProduct({
      barcode: product.barcode,
      name: product.name,
      brand: product.brand,
      imageUrl: product.imageUrl,
      category: product.categories.at(-1) ?? null,
      quantity: product.quantity,
      caloriesPer100g: product.nutritionPer100g.energyKcal,
      nutriScore: product.nutriScore,
    });
  }, [product]);

  useEffect(() => {
    const serving = analysis.basisLabel === "per serving";
    const n = serving ? scaleNutrition(product, { mode: "serving", amount: 1 }) : product.nutritionPer100g;
    setViewedProduct({
      name: product.name ?? "This product",
      calories: n.energyKcal,
      protein: n.proteins,
      sugar: n.sugars,
      basis: analysis.basisLabel || "per 100 g",
      nutriScore: product.nutriScore,
    });
    return () => setViewedProduct(null);
  }, [product, analysis.basisLabel]);

  const addButton = (
    <Button size="lg" className="w-full" onClick={() => setSheetOpen(true)}>
      <Plus aria-hidden /> Add to today&apos;s meals
    </Button>
  );

  return (
    <div className="pb-20 md:pb-0">
      <AppHeader title="Product" back />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        {/* Left column: identity + scores */}
        <div className="space-y-4 lg:sticky lg:top-8">
          <section className="rounded-[28px] bg-card p-5 ring-1 ring-border" aria-labelledby="product-name">
            <div className="flex gap-4 lg:flex-col">
              <ProductImage
                src={product.imageUrl}
                alt={name}
                size={112}
                priority
                className="rounded-2xl ring-1 ring-border lg:!h-56 lg:!w-full"
              />
              <div className="min-w-0 flex-1">
                <h1 id="product-name" className="text-xl font-bold leading-tight md:text-2xl">
                  {name}
                </h1>
                <p className="mt-1 text-muted-foreground">{product.brand ?? "Brand unavailable"}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Quantity</dt>
              <dd className="font-medium">{product.quantity ?? "N/A"}</dd>
              <dt className="text-muted-foreground">Serving size</dt>
              <dd className="font-medium">{product.servingSize ?? "N/A"}</dd>
              <dt className="text-muted-foreground">Barcode</dt>
              <dd className="font-medium tabular">{product.barcode}</dd>
            </dl>
            {source === "mock" && (
              <p className="mt-4 rounded-xl bg-warn-soft px-3 py-2 text-xs text-warn">
                Sample data shown because Open Food Facts is unreachable (development mode only).
              </p>
            )}
            <div className="mt-4 hidden md:block">
              {added ? (
                <p className="flex items-center justify-center gap-2 rounded-2xl bg-good-soft py-3 font-medium text-primary" role="status">
                  <CheckCircle2 className="size-5" aria-hidden /> Added to your meals ✓
                </p>
              ) : (
                addButton
              )}
            </div>
          </section>

          <div className="hidden space-y-4 lg:block">
            <Scores product={product} idPrefix="lg" />
          </div>
        </div>

        {/* Right column: nutrition + analysis + ingredients */}
        <div className="space-y-4">
          <Section id="nutrition-facts" title="Nutrition facts">
            <ProductNutrition product={product} />
          </Section>

          <section aria-labelledby="analysis" className="rounded-3xl bg-accent p-5">
            <h2 id="analysis" className="flex items-center gap-2 text-lg font-semibold text-accent-foreground">
              <Sparkles className="size-5" aria-hidden /> NutriMate says
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed">{analysis.summary}</p>

            {(analysis.goodFor.length > 0 || analysis.watchOut.length > 0) && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {analysis.goodFor.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold">Good for</h3>
                    <ul className="mt-2 space-y-1.5">
                      {analysis.goodFor.map((g) => (
                        <li key={g} className="flex gap-2 text-sm">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysis.watchOut.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold">Watch out for</h3>
                    <ul className="mt-2 space-y-1.5">
                      {analysis.watchOut.map((w) => (
                        <li key={w} className="flex gap-2 text-sm">
                          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
                          {w}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {analysis.personal.length > 0 && (
              <div className="mt-4 rounded-2xl bg-card/70 p-4">
                <h3 className="text-sm font-semibold">
                  For your goal: {GOAL_LABELS[goal]}
                  {!today.personalized && <span className="font-normal text-muted-foreground"> (default targets)</span>}
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
                  {analysis.personal.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {!today.personalized && (
                  <Link href="/body" className="mt-2 inline-block text-sm font-medium text-primary underline underline-offset-4">
                    Set your goal in Body analysis
                  </Link>
                )}
              </div>
            )}
            <p className="mt-4 text-xs text-muted-foreground">General information, not medical or dietary advice.</p>
          </section>

          <div className="space-y-4 lg:hidden">
            <Scores product={product} idPrefix="sm" />
          </div>

          <Section id="ingredients" title="Ingredients">
            {product.ingredients.text ? (
              <p className="text-sm leading-relaxed">{product.ingredients.text}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Ingredient information unavailable.</p>
            )}
          </Section>

          <Section id="allergens" title="Allergens">
            {product.ingredients.allergens.length > 0 ? (
              <div>
                <p className="text-sm text-muted-foreground">Contains:</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {product.ingredients.allergens.map((a) => (
                    <li key={a} className="rounded-full bg-warn-soft px-3 py-1 text-sm font-medium text-warn">
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No allergens listed on Open Food Facts. Always check the package if you have an allergy.
              </p>
            )}
            {product.ingredients.traces.length > 0 && (
              <p className="mt-3 text-sm">
                <span className="text-muted-foreground">May contain traces of: </span>
                {product.ingredients.traces.join(", ")}
              </p>
            )}
          </Section>

          <p className="px-1 text-xs text-muted-foreground">
            Product data from Open Food Facts, a collaborative database that may contain errors.{" "}
            <a
              href={`https://world.openfoodfacts.org/product/${product.barcode}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 underline"
            >
              View on Open Food Facts <ExternalLink className="size-3" aria-hidden />
            </a>
          </p>
        </div>
      </div>

      {/* Mobile sticky action */}
      <div data-sticky-action className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur md:hidden">
        {added ? (
          <div className="flex items-center gap-2">
            <p className="flex flex-1 items-center gap-2 font-medium text-primary" role="status">
              <CheckCircle2 className="size-5" aria-hidden /> Added to your meals ✓
            </p>
            <Button variant="outline" onClick={() => setSheetOpen(true)}>
              Add again
            </Button>
          </div>
        ) : (
          addButton
        )}
      </div>

      <AddToMealSheet product={product} open={sheetOpen} onOpenChange={setSheetOpen} onAdded={() => setAdded(true)} />
    </div>
  );
}

function Scores({ product, idPrefix }: { product: Product; idPrefix: string }) {
  return (
    <>
      <Section id={`${idPrefix}-nutriscore`} title="Nutri-Score">
        {product.nutriScore ? (
          <NutriScoreScale grade={product.nutriScore} />
        ) : (
          <p className="text-sm text-muted-foreground">Nutri-Score unavailable for this product.</p>
        )}
      </Section>
      <Section id={`${idPrefix}-nova`} title="Processing level">
        {product.novaGroup ? (
          <NovaScale group={product.novaGroup} />
        ) : (
          <p className="text-sm text-muted-foreground">Processing level (NOVA) unavailable for this product.</p>
        )}
      </Section>
    </>
  );
}

export function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading product">
      <AppHeader title="Product" back />
      <p className="sr-only" role="status">
        Finding your product…
      </p>
      <div className="grid gap-4 lg:grid-cols-[5fr_7fr]">
        <Skeleton className="h-64 rounded-[28px]" />
        <div className="space-y-4">
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-40 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
