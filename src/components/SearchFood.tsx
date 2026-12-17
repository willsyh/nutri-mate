"use client";

import { History, Loader2, Search, SearchX, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useProductSearch } from "@/hooks/useProductSearch";
import { ERROR_MESSAGES } from "@/lib/apiErrors";
import { actions, useAppState } from "@/lib/store";

import { ProductCard } from "./ProductCard";
import { EmptyState, ErrorState } from "./states";
import { Skeleton } from "./ui/skeleton";

const EXAMPLES = ["Coca Cola", "Indomie", "Milk", "Protein bar"];

export function ResultsSkeleton() {
  return (
    <div className="grid gap-2.5 md:grid-cols-2" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-2xl bg-card p-3 ring-1 ring-border">
          <Skeleton className="size-[72px] rounded-xl" />
          <div className="flex-1 space-y-2 py-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SearchFood() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const { recentSearches } = useAppState();
  const search = useProductSearch({ query });

  // Keep the URL in sync so back/forward and shared links restore the search.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (search.term === current) return;
    const next = new URLSearchParams(params);
    if (search.term) next.set("q", search.term);
    else next.delete("q");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  }, [search.term, params, pathname, router]);

  useEffect(() => {
    if (search.status === "success" && search.products.length > 0) actions.rememberSearch(search.term);
  }, [search.status, search.products.length, search.term]);

  const typing = search.pending || search.status === "loading";

  return (
    <div className="space-y-5">
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
        <label htmlFor="food-search" className="sr-only">
          Search food
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="food-search"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a product or brand"
          className="h-14 w-full rounded-2xl border border-input bg-card pl-12 pr-12 text-base shadow-sm outline-none transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
        />
        {typing ? (
          <Loader2 className="absolute right-4 top-1/2 size-5 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Searching" />
        ) : (
          query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-muted-foreground hover:bg-muted"
              aria-label="Clear search"
            >
              <X className="size-5" />
            </button>
          )
        )}
      </form>

      {search.status === "idle" && (
        <div className="space-y-5">
          {recentSearches.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                  <History className="size-4" aria-hidden /> Recent searches
                </h2>
                <Button variant="ghost" size="sm" onClick={() => actions.clearRecentSearches()}>
                  Clear
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((s) => (
                  <Chip key={s} onClick={() => setQuery(s)}>
                    {s}
                  </Chip>
                ))}
              </div>
            </div>
          )}
          <div>
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">Try searching for</h2>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((s) => (
                <Chip key={s} onClick={() => setQuery(s)}>
                  {s}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      )}

      {search.status === "loading" && search.products.length === 0 && <ResultsSkeleton />}

      {search.status === "error" && (
        <ErrorState
          title="Search didn't work"
          message={ERROR_MESSAGES[search.error ?? "UNKNOWN"]}
          onRetry={search.retry}
        />
      )}

      {(search.status === "success" || (search.status === "loading" && search.products.length > 0)) && (
        <SearchResults search={search} />
      )}
    </div>
  );
}

function SearchResults({ search }: { search: ReturnType<typeof useProductSearch> }) {
  if (search.status === "success" && search.products.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title={`No products for “${search.term}”`}
        description="Check the spelling, try the brand name, or scan the barcode instead."
      />
    );
  }
  return (
    <div className="space-y-3" aria-busy={search.status === "loading"}>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {search.status === "success" && `${search.count.toLocaleString("en-US")} products on Open Food Facts`}
        {search.isSample && " (sample data: Open Food Facts is unreachable)"}
      </p>
      <div className="grid gap-2.5 md:grid-cols-2">
        {search.products.map((p, i) => (
          <ProductCard key={p.barcode} product={p} priority={i < 4} />
        ))}
      </div>
      {search.hasMore && (
        <div className="flex justify-center pt-2">
          <Button variant="outline" onClick={search.loadMore} disabled={search.loadingMore}>
            {search.loadingMore && <Loader2 className="animate-spin" aria-hidden />}
            {search.loadingMore ? "Loading…" : "Show more results"}
          </Button>
        </div>
      )}
    </div>
  );
}

export function Chip({ children, onClick, active }: { children: React.ReactNode; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        active
          ? "h-9 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          : "h-9 rounded-full bg-card px-4 text-sm font-medium ring-1 ring-border transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      }
    >
      {children}
    </button>
  );
}
