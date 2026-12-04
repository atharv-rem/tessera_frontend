/* Building blocks for the dashboard's loading.tsx files. They reuse the pages' own
   layout classes, so each skeleton keeps the shape of the page that replaces it. */

import type { CSSProperties } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import styles from "../dashboard.module.css";

/** One grey block. The default grey is too faint on cards, so it uses Arc's border colour. */
export function Bone({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <Skeleton
      aria-hidden="true"
      className={cn("h-3 bg-[color-mix(in_oklab,var(--border-strong)_38%,var(--surface))] motion-reduce:animate-none", className)}
      style={style}
    />
  );
}

/** A line of text: the bone sits inside a box as tall as the real line, so nothing shifts when text arrives. */
function Line({ className, box = "h-5", style }: { className?: string; box?: string; style?: CSSProperties }) {
  return (
    <div className={cn("flex min-w-0 items-center", box)}>
      <Bone className={cn("max-w-full", className)} style={style} />
    </div>
  );
}

const LINE_WIDTHS = ["96%", "88%", "93%", "71%", "84%", "90%", "64%"];

export function LinesSkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("grid min-w-0", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Line key={i} className="h-3" style={{ width: LINE_WIDTHS[i % LINE_WIDTHS.length] }} />
      ))}
    </div>
  );
}

export function PageSkeleton({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  return (
    <main className={cn(styles.page, className)} aria-busy="true">
      <span role="status" className={styles.srOnly}>
        {label}
      </span>
      {children}
    </main>
  );
}

/** The page titles are fixed text, so they show at once; only what comes from the run's files is a placeholder. */
export function HeaderSkeleton({ title, lines = 1, action, meta }: { title: string; lines?: number; action?: React.ReactNode; meta?: boolean }) {
  const lede = (
    // w-full: on phones the header row stacks, and an empty box would otherwise shrink to nothing.
    <div className="grid w-full min-w-0 flex-1">
      {Array.from({ length: lines }, (_, i) => (
        <Line key={i} box="h-6" className="h-3.5" style={{ width: i === lines - 1 ? "min(100%, 480px)" : "100%" }} />
      ))}
    </div>
  );
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {meta ? (
        <LinesSkeleton lines={2} />
      ) : action ? (
        <div className={styles.ledeRow}>
          {lede}
          <div className={styles.ledeAction}>{action}</div>
        </div>
      ) : (
        lede
      )}
    </header>
  );
}

export function SectionTitleSkeleton({ title }: { title?: string }) {
  return title ? <h2 className={styles.sectionTitle}>{title}</h2> : <Line box="h-7 mb-3" className="h-4 w-40" />;
}

export function CardSkeleton({ title, children, className, label }: { title?: string; children: React.ReactNode; className?: string; label?: string }) {
  return (
    <section className={cn(styles.card, className)} aria-label={label ?? title}>
      <SectionTitleSkeleton title={title} />
      {children}
    </section>
  );
}

/** Matches StatsBand: two columns on narrow screens, one row on wide ones. */
export function StatsSkeleton({ count }: { count: number }) {
  const odd = count % 2 === 1;
  return (
    <div className="@container w-full overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)]">
      <div
        className="grid grid-cols-2 @3xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
        style={{ "--cols": count } as CSSProperties}
      >
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className={cn(
              "flex min-w-0 flex-col border-[var(--border)] p-4",
              i % 2 === 1 && "border-l",
              i % 2 === 0 && i > 0 && "@3xl:border-l",
              i >= 2 && "border-t @3xl:border-t-0",
              odd && i === count - 1 && "col-span-2 @3xl:col-span-1",
            )}
          >
            <Line box="h-[30px] @5xl:h-9" className="h-6 w-16" />
            <Line box="h-[18px] mt-1" className="h-3 w-24" />
            <Line box="h-4 mt-0.5" className="h-2.5 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}

const BAR_HEIGHTS = [88, 74, 66, 52, 58, 40, 70, 34, 62, 46, 80, 38];

export function BarsSkeleton({ bars = 6 }: { bars?: number }) {
  return (
    // Percentage gaps would add up to more than the whole width once there are many bars.
    <div className={cn(styles.ditherBars, "flex items-end", bars > 12 ? "gap-[3px]" : "gap-[3%]")}>
      {Array.from({ length: bars }, (_, i) => (
        <Bone key={i} className="min-w-0 flex-1 rounded-b-none" style={{ height: `${BAR_HEIGHTS[i % BAR_HEIGHTS.length]}%` }} />
      ))}
    </div>
  );
}

export function DonutSkeleton() {
  return (
    <div className={styles.ditherDonut}>
      {/* A ring: a circle with the middle masked out. */}
      <Bone className="size-full rounded-full [mask-image:radial-gradient(closest-side,transparent_64%,#000_65%)]" />
    </div>
  );
}

export function FilterBarSkeleton() {
  return <Bone className="h-8 w-28 rounded-[var(--radius-control)]" />;
}

/** Matches Arc's sortable table: a 44px head, 52px rows and a 44px footer. */
export function TableSkeleton({ rows, columns = 5, footer = true }: { rows: number; columns?: number; footer?: boolean }) {
  const grid: CSSProperties = { gridTemplateColumns: `minmax(0,1fr) minmax(0,2fr) repeat(${Math.max(columns - 2, 0)}, minmax(0,1fr))` };
  const row = "grid items-center gap-4 px-4";
  return (
    <div className="min-w-0 overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)]">
      <div className={cn(row, "h-11 border-b border-[var(--border)]")} style={grid}>
        {Array.from({ length: columns }, (_, i) => (
          <Bone key={i} className="h-2.5 w-3/5" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className={cn(row, "h-[52px] border-b border-[var(--border-subtle)] last:border-b-0")} style={grid}>
          {Array.from({ length: columns }, (_, i) => (
            <Bone key={i} style={{ width: LINE_WIDTHS[(r + i * 2) % LINE_WIDTHS.length] }} />
          ))}
        </div>
      ))}
      {footer ? (
        <div className="flex h-11 items-center border-t border-[var(--border)] px-4">
          <Bone className="w-20" />
        </div>
      ) : null}
    </div>
  );
}

/** Matches TaskListCard on the Overview page. */
export function TaskListSkeleton({ title, rows }: { title: string; rows: number }) {
  return (
    <section className={styles.taskCard} aria-label={title}>
      <header className={styles.taskCardHead}>
        <h2 className={styles.taskCardTitle}>{title}</h2>
        <Bone className="w-16" />
      </header>
      <ul className={styles.taskRows}>
        {Array.from({ length: rows }, (_, i) => (
          <li key={i}>
            <div className={styles.taskRow}>
              <Bone className="size-[34px] rounded-[var(--radius-control)]" />
              <div className="grid min-w-0">
                <Line className="h-3" style={{ width: LINE_WIDTHS[i % LINE_WIDTHS.length] }} />
                <Line box="h-4 mt-0.5" className="h-2.5" style={{ width: LINE_WIDTHS[(i + 3) % LINE_WIDTHS.length] }} />
              </div>
              <Bone className="h-5 w-14" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
