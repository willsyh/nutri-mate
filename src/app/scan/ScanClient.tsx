"use client";

import { CheckCircle2, Keyboard, Loader2, PackageSearch, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { BarcodeScanner } from "@/components/BarcodeScanner";
import { ErrorState } from "@/components/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { ERROR_MESSAGES } from "@/lib/apiErrors";
import { cn } from "@/lib/utils";
import { getProductByBarcode, ProductLookupError } from "@/services/productApi";
import type { ProductErrorCode } from "@/types/product";
import { validateBarcode } from "@/utils/barcode";
import { productHref } from "@/utils/routes";

type Lookup =
  | { status: "idle" }
  | { status: "finding"; code: string }
  | { status: "found"; code: string; name: string | null }
  | { status: "not_found"; code: string }
  | { status: "error"; code: string; error: ProductErrorCode };

export function ScanClient() {
  const router = useRouter();
  const [lookup, setLookup] = useState<Lookup>({ status: "idle" });
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [scannerKey, setScannerKey] = useState(0);
  const manualRef = useRef<HTMLInputElement>(null);

  async function find(code: string) {
    setLookup({ status: "finding", code });
    try {
      const { product } = await getProductByBarcode(code);
      setLookup({ status: "found", code, name: product.name });
      setTimeout(() => router.push(productHref(code)), 700);
    } catch (err) {
      const error = err instanceof ProductLookupError ? err.code : "UNKNOWN";
      if (error === "NOT_FOUND") setLookup({ status: "not_found", code });
      else setLookup({ status: "error", code, error });
    }
  }

  function onManualSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateBarcode(manual);
    if (!check.valid) {
      setManualError(check.reason);
      manualRef.current?.focus();
      return;
    }
    setManualError(null);
    void find(check.code);
  }

  function scanAgain() {
    setLookup({ status: "idle" });
    setManual("");
    setScannerKey((k) => k + 1);
  }

  if (lookup.status !== "idle") {
    return (
      <div className="mx-auto max-w-md rounded-[28px] bg-card p-6 ring-1 ring-border" aria-live="polite">
        {lookup.status === "finding" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Loader2 className="size-10 animate-spin text-primary" aria-hidden />
            <p className="font-heading text-xl font-semibold">Finding your product…</p>
            <p className="text-sm text-muted-foreground tabular">Barcode {lookup.code}</p>
          </div>
        )}
        {lookup.status === "found" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <CheckCircle2 className="size-12 text-primary" aria-hidden />
            <p className="font-heading text-xl font-semibold">Product found ✓</p>
            {lookup.name && <p className="text-muted-foreground">{lookup.name}</p>}
          </div>
        )}
        {lookup.status === "not_found" && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-warn-soft text-warn">
              <PackageSearch className="size-7" aria-hidden />
            </div>
            <p className="font-heading text-xl font-semibold">Product not found</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Barcode <span className="tabular">{lookup.code}</span> isn&apos;t in Open Food Facts yet. Try searching by
              name instead.
            </p>
            <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row">
              <Link href="/search" className={cn(buttonVariants({ size: "lg" }), "flex-1")}>
                <Search aria-hidden /> Search manually
              </Link>
              <Button size="lg" variant="outline" className="flex-1" onClick={scanAgain}>
                <RotateCcw aria-hidden /> Scan again
              </Button>
            </div>
          </div>
        )}
        {lookup.status === "error" && (
          <ErrorState title="Couldn't look that up" message={ERROR_MESSAGES[lookup.error]} onRetry={() => find(lookup.code)}>
            <Button variant="ghost" onClick={scanAgain}>
              Scan again
            </Button>
          </ErrorState>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <BarcodeScanner key={scannerKey} onDetected={find} />

      <section aria-labelledby="manual-title" className="rounded-3xl bg-card p-5 ring-1 ring-border">
        <h2 id="manual-title" className="flex items-center gap-2 text-base font-semibold">
          <Keyboard className="size-4 text-muted-foreground" aria-hidden />
          Enter barcode manually
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Type the digits printed under the barcode.</p>
        <form onSubmit={onManualSubmit} noValidate className="mt-4 space-y-3">
          <label htmlFor="manual-barcode" className="sr-only">
            Barcode number
          </label>
          <input
            ref={manualRef}
            id="manual-barcode"
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 5449000000996"
            value={manual}
            onChange={(e) => {
              setManual(e.target.value);
              if (manualError) setManualError(null);
            }}
            aria-invalid={!!manualError}
            aria-describedby={manualError ? "manual-error" : undefined}
            className="h-12 w-full rounded-xl border border-input bg-background px-4 text-lg tracking-wider tabular outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive"
          />
          {manualError && (
            <p id="manual-error" className="text-sm text-destructive">
              {manualError}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full">
            Find product
          </Button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">
          No barcode?{" "}
          <Link href="/search" className="font-medium text-primary underline underline-offset-4">
            Search by name
          </Link>
        </p>
      </section>
    </div>
  );
}
