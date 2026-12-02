import { Suspense } from "react";
import "@/components/arc/foundation.scoped.css";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { DashboardSidebar } from "./_components/dashboard-sidebar";
import type { NavKey } from "./_components/nav";
import { allClaimsMatch } from "./_lib/claims";
import { candidates, runMeta } from "./_lib/tessera";
import styles from "./dashboard.module.css";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted").length;
  const meta = runMeta();
  const taskSections = Object.fromEntries(
    all.map((c) => [c.short, c.status satisfies NavKey])
  ) as Record<string, NavKey>;

  return (
    <SidebarProvider>
      {/* usePathname can suspend on task pages that weren't prerendered. */}
      <Suspense>
        <DashboardSidebar
          counts={{ candidates: all.length, accepted, rejected: all.length - accepted }}
          meta={{ runId: meta.runId, target: `${meta.repo} ${meta.tag}`, commit: meta.commit }}
          claimsOk={allClaimsMatch()}
          taskSections={taskSections}
        />
      </Suspense>
      <SidebarInset>
        {/* Arc's tokens apply only inside .arc, so they never touch the landing page. */}
        <div className={`arc ${styles.arcRoot}`} data-accent="neutral">
          {/* On phones the sidebar is a drawer, and this is the only way to open it. */}
          <SidebarTrigger className="m-3 mb-0 md:hidden" />
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
