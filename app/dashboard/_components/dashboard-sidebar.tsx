"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckIcon, HouseIcon, XIcon } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV, navItemFor, type NavKey } from "./nav";

type Props = {
  counts: { candidates: number; accepted: number; rejected: number };
  meta: { runId: string; target: string; commit: string };
  claimsOk: boolean;
  /** Which sidebar item each task page belongs under. */
  taskSections: Record<string, NavKey>;
};

export function DashboardSidebar({ counts, meta, claimsOk, taskSections }: Props) {
  const pathname = usePathname();
  const active = navItemFor(pathname, taskSections)?.key;
  const { isMobile, setOpenMobile } = useSidebar();
  // On phones the sidebar is a drawer: close it once a page is picked.
  const closeDrawer = () => isMobile && setOpenMobile(false);

  const badges: Partial<Record<NavKey, React.ReactNode>> = {
    candidates: counts.candidates,
    accepted: counts.accepted,
    rejected: counts.rejected,
    claims: claimsOk ? (
      <CheckIcon className="size-3.5 text-emerald-600" aria-label="All claims match" />
    ) : (
      <XIcon className="size-3.5 text-red-600" aria-label="A claim does not match" />
    ),
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="tessera"
              render={<Link href="/dashboard" onClick={closeDrawer} />}
            >
              {/* Same proportions as the homepage wordmark, sized in em. */}
              <span className="flex items-center gap-[0.28em] px-1 text-xl group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:px-0">
                {/* logo.svg is near-white; brightness-0 renders it black. */}
                <Image
                  src="/logo.svg"
                  alt=""
                  width={34}
                  height={37}
                  className="h-auto w-[0.69em] shrink-0 brightness-0"
                />
                <span className="font-sans font-medium leading-none tracking-[-0.01em] group-data-[collapsible=icon]:hidden">
                  tessera
                </span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="pb-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Home" render={<Link href="/" />}>
                <HouseIcon />
                <span>Home</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        {NAV.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="uppercase tracking-wide">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const badge = badges[item.key];
                  const failed = item.key === "claims" && !claimsOk;
                  const tooltip =
                    item.key === "claims"
                      ? `Claims audit: ${claimsOk ? "all match" : "a claim does not match"}`
                      : typeof badge === "number"
                        ? `${item.label} (${badge})`
                        : item.label;

                  return (
                    <SidebarMenuItem key={item.key}>
                      <SidebarMenuButton
                        isActive={active === item.key}
                        tooltip={tooltip}
                        render={<Link href={item.href} onClick={closeDrawer} />}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                      {badge !== undefined && <SidebarMenuBadge>{badge}</SidebarMenuBadge>}
                      {failed && (
                        // The badge is hidden when collapsed; keep a failure visible anyway.
                        <span
                          aria-hidden
                          className="pointer-events-none absolute top-1 right-1 hidden size-2 rounded-full bg-red-600 group-data-[collapsible=icon]:block"
                        />
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator className="mx-0" />
        <div className="px-2 py-1 text-xs leading-relaxed text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
          <div>
            Run <span className="font-mono text-sidebar-foreground">{meta.runId}</span>
          </div>
          <div>
            {meta.target} · <span className="font-mono">{meta.commit}</span>
          </div>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
