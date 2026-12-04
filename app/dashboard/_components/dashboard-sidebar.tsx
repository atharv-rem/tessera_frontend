"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CommandIcon, HouseIcon, KeyboardIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, SearchIcon, XIcon } from "lucide-react";
import { openPalette, openShortcuts, warmUpPalette } from "./command-palette";
import { ThemeToggle } from "./theme";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV, navItemFor, type NavKey } from "./nav";

const ICON_BUTTON =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 outline-hidden ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&_svg]:size-4";
/* Shortcuts and theme don't fit beside the logo once the sidebar collapses to icons. */
const HIDE_COLLAPSED = "group-data-[collapsible=icon]:hidden";

type Props = {
  counts: { candidates: number; accepted: number; rejected: number };
  claimsOk: boolean;
  /** Which sidebar item each task page belongs under. */
  taskSections: Record<string, NavKey>;
};

export function DashboardSidebar({ counts, claimsOk, taskSections }: Props) {
  const pathname = usePathname();
  const active = navItemFor(pathname, taskSections)?.key;
  const { isMobile, setOpenMobile, state, toggleSidebar } = useSidebar();
  const collapsed = !isMobile && state === "collapsed";
  // On phones the sidebar is a drawer: close it once a page is picked.
  const closeDrawer = () => isMobile && setOpenMobile(false);

  const badges: Partial<Record<NavKey, React.ReactNode>> = {
    candidates: counts.candidates,
    accepted: counts.accepted,
    rejected: counts.rejected,
    // Only a failure is flagged; a matching audit needs no mark.
    claims: claimsOk ? undefined : <XIcon className="size-3.5 text-red-600" aria-label="A claim does not match" />,
  };

  return (
    // The right border is translucent in dark mode: it needs the sidebar colour behind it, not the white page.
    <Sidebar collapsible="icon" className="bg-sidebar">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-0.5 group-data-[collapsible=icon]:flex-col">
            <SidebarMenuButton
              className="h-10 min-w-0 flex-1 group-data-[collapsible=icon]:flex-none"
              size="lg"
              tooltip="tessera"
              render={<Link href="/dashboard" onClick={closeDrawer} />}
            >
              {/* Same proportions as the homepage wordmark, sized in em. */}
              <span className="flex items-center gap-[0.28em] px-1 text-xl group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:px-0">
                {/* logo.svg is near-white; brightness-0 renders it black, except in dark mode. */}
                <Image
                  src="/logo.svg"
                  loading="eager"
                  alt=""
                  width={34}
                  height={37}
                  className="h-auto w-[0.69em] shrink-0 brightness-0 dark:brightness-100"
                />
                <span className="font-sans font-semibold leading-none tracking-[-0.01em] group-data-[collapsible=icon]:hidden">
                  tessera
                </span>
              </span>
            </SidebarMenuButton>
            {/* ? still opens the shortcuts when these are hidden. */}
            <button
              type="button"
              className={`${ICON_BUTTON} ${HIDE_COLLAPSED}`}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              onClick={() => { closeDrawer(); openShortcuts(); }}
            >
              <KeyboardIcon />
            </button>
            <ThemeToggle className={`${ICON_BUTTON} ${HIDE_COLLAPSED}`} />
            {/* Stays visible when collapsed (under the logo), so the sidebar can be reopened. */}
            <button
              type="button"
              className={ICON_BUTTON}
              aria-label={collapsed ? "Open sidebar" : "Close sidebar"}
              title={collapsed ? "Open sidebar (Ctrl+B)" : "Close sidebar (Ctrl+B)"}
              onClick={toggleSidebar}
            >
              {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
            </button>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-3">
        <SidebarGroup className="py-1">
          <SidebarMenu className="gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Search (⌘K)" onPointerEnter={warmUpPalette} onFocus={warmUpPalette} onClick={() => { closeDrawer(); openPalette(); }}>
                <SearchIcon />
                <span>Search</span>
                {/* The ⌘ is drawn as an icon: the font glyph differs in size and baseline from the K. */}
                <kbd className="ml-auto inline-flex h-5 items-center gap-0.5 rounded border border-sidebar-border px-1.5 font-sans text-[11px] leading-none font-medium text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
                  <CommandIcon className="!size-2.5" strokeWidth={2.25} aria-label="Command" />
                  <span>K</span>
                </kbd>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Home" render={<Link href="/" />}>
                <HouseIcon />
                <span>Home</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        {NAV.map((group) => (
          <SidebarGroup key={group.label} className="py-1">
            <SidebarGroupLabel className="h-6 uppercase tracking-wide group-data-[collapsible=icon]:-mt-6">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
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

      <SidebarRail />
    </Sidebar>
  );
}
