import { Suspense, type ReactNode } from "react";

import { AIChat } from "./AIChat";
import { BottomNavigation, BottomNavigationView } from "./BottomNavigation";
import { Logo, SideNavigation, SideNavigationView } from "./SideNavigation";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Suspense fallback={<SideNavigationView pathname="" />}>
        <SideNavigation />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center px-4 md:hidden">
          <Logo />
        </div>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-2 md:px-8 md:pb-16 md:pt-8">
          {children}
        </main>
      </div>
      <AIChat />
      <Suspense fallback={<BottomNavigationView pathname="" />}>
        <BottomNavigation />
      </Suspense>
    </div>
  );
}
