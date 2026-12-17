"use client";

import { Leaf, ScanBarcode } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { isActive, SIDEBAR_NAV } from "./navigation";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Leaf className="size-5" aria-hidden />
      </span>
      <span className="font-heading text-xl font-bold tracking-tight">NutriMate</span>
    </Link>
  );
}

export function SideNavigation() {
  return <SideNavigationView pathname={usePathname()} />;
}

/** Rendered with pathname "" as the Suspense fallback during prerender. */
export function SideNavigationView({ pathname }: { pathname: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-sidebar-border bg-sidebar px-4 py-6 md:flex">
      <Logo className="px-2" />
      <Link href="/scan" className={cn(buttonVariants({ size: "lg" }), "w-full justify-start")}>
        <ScanBarcode aria-hidden />
        Scan product
      </Link>
      <nav aria-label="Main" className="flex flex-col gap-5">
        {SIDEBAR_NAV.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
                      )}
                    >
                      <Icon className="size-[18px]" aria-hidden />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <p className="mt-auto px-3 text-xs leading-relaxed text-muted-foreground">
        Product data from{" "}
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer" className="underline">
          Open Food Facts
        </a>
        , available under the Open Database License.
      </p>
    </aside>
  );
}
