import {
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  CoinsIcon,
  FileTextIcon,
  FilterIcon,
  GaugeIcon,
  GridIcon,
  ListIcon,
  ScanSearchIcon,
  ShieldCheckIcon,
  SquareTerminalIcon,
  TerminalIcon,
  type LucideIcon,
} from "lucide-react";

export type NavKey =
  | "overview"
  | "candidates"
  | "accepted"
  | "rejected"
  | "gates"
  | "variety"
  | "timeline"
  | "claims"
  | "mutations"
  | "log"
  | "cost"
  | "reproduce"
  | "terminal";

export type NavItem = {
  key: NavKey;
  label: string;
  href: string;
  icon: LucideIcon;
};

export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Start here",
    items: [
      { key: "overview", label: "Overview", href: "/dashboard", icon: GaugeIcon },
      { key: "terminal", label: "Terminal", href: "/dashboard/terminal", icon: SquareTerminalIcon },
    ],
  },
  {
    label: "Results",
    items: [
      { key: "candidates", label: "Candidates", href: "/dashboard/candidates", icon: ListIcon },
      { key: "accepted", label: "Accepted", href: "/dashboard/accepted", icon: CircleCheckIcon },
      { key: "rejected", label: "Rejected", href: "/dashboard/rejected", icon: CircleXIcon },
    ],
  },
  {
    label: "How it works",
    items: [
      { key: "gates", label: "Checks", href: "/dashboard/gates", icon: FilterIcon },
      { key: "variety", label: "Variety", href: "/dashboard/variety", icon: GridIcon },
      { key: "timeline", label: "Run timeline", href: "/dashboard/timeline", icon: ClockIcon },
    ],
  },
  {
    label: "Proof",
    items: [
      { key: "claims", label: "Claims audit", href: "/dashboard/claims", icon: ShieldCheckIcon },
      { key: "mutations", label: "Planted bugs", href: "/dashboard/mutations", icon: ScanSearchIcon },
      { key: "log", label: "Run log", href: "/dashboard/log", icon: FileTextIcon },
      { key: "cost", label: "Cost & models", href: "/dashboard/cost", icon: CoinsIcon },
      { key: "reproduce", label: "Reproduce", href: "/dashboard/reproduce", icon: TerminalIcon },
    ],
  },
];

const ITEMS = NAV.flatMap((g) => g.items);

/**
 * The sidebar item a path belongs to. A task page (/dashboard/tasks/task_002)
 * highlights Accepted or Rejected, whichever list the task is in.
 */
export function navItemFor(
  pathname: string,
  taskSections: Record<string, NavKey> = {}
): NavItem | undefined {
  const task = /^\/dashboard\/tasks\/([^/]+)/.exec(pathname)?.[1];
  if (task) return ITEMS.find((i) => i.key === taskSections[decodeURIComponent(task)]);
  return ITEMS.filter(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/")
  ).sort((a, b) => b.href.length - a.href.length)[0];
}
