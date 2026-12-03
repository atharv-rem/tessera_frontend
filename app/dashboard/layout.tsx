import { Suspense } from "react";
import "@/components/arc/foundation.scoped.css";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { CommandPalette } from "./_components/command-palette";
import { DashboardSidebar } from "./_components/dashboard-sidebar";
import type { NavKey } from "./_components/nav";
import { allClaimsMatch } from "./_lib/claims";
import { candidates } from "./_lib/tessera";
import styles from "./dashboard.module.css";

/**
 * Every dashboard page is built from the evidence files at build time. This
 * makes the build fail if a page ever starts rendering per request, so page
 * loads and navigations keep coming straight from static output.
 */
export const ensureStatic = "navigation";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted").length;
  const taskSections = Object.fromEntries(
    all.map((c) => [c.short, c.status satisfies NavKey])
  ) as Record<string, NavKey>;

  return (
    <SidebarProvider>
      {/* usePathname can suspend on task pages that weren't prerendered. */}
      <Suspense>
        <DashboardSidebar
          counts={{ candidates: all.length, accepted, rejected: all.length - accepted }}
          claimsOk={allClaimsMatch()}
          taskSections={taskSections}
        />
        <CommandPalette taskOrder={all.map((c) => c.short)} />
      </Suspense>
      <SidebarInset>
        {/* Arc's tokens apply only inside .arc, so they never touch the landing page. */}
        {/* data-theme is set before first paint by THEME_SCRIPT (root layout) when dark mode is on. */}
        <div className={`arc ${styles.arcRoot}`} data-accent="neutral" data-arc-root suppressHydrationWarning>
          {/* On phones the sidebar is a drawer, and this is the only way to open it. */}
          <SidebarTrigger className="m-3 mb-0 md:hidden" />
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
