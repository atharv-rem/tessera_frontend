"use client";

// Adapted from devl.dev "Stats Band": compact dashboard sizing, Arc tokens, container-width columns, no ruler.

import { animate, motion, MotionConfig, useInView, useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

function useReducedMotionSafe() {
  const prefers = useReducedMotion();
  // False on the server and during hydration, so both render the same text.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return mounted && Boolean(prefers);
}

export interface Stat {
  value: number;
  suffix?: string;
  /** Decimal places to show; whole numbers by default. */
  decimals?: number;
  /** Shown in place of the number, when there is none to show. */
  text?: string;
  label: string;
  caption?: string;
}

export interface StatsBandProps {
  stats: Stat[];
  /** Accessible name for the band. */
  label: string;
  duration?: number;
  className?: string;
}

const UNITS = new Set(["¢", "s", "%"]);
const ease = [0.23, 1, 0.32, 1] as const;
const format = (value: number, decimals = 0) =>
  value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

function CountUp({ value, decimals, start, delay, duration }: { value: number; decimals?: number; start: boolean; delay: number; duration: number }) {
  const reduce = useReducedMotionSafe();
  const ref = useRef<HTMLSpanElement>(null);
  const final = format(value, decimals);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = final;
      return;
    }
    if (!start) {
      el.textContent = format(0, decimals);
      return;
    }
    // Write straight to the node so a running count never re-renders React.
    const controls = animate(0, value, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        el.textContent = format(v, decimals);
      },
    });
    return () => controls.stop();
  }, [start, reduce, value, decimals, final, delay, duration]);

  return (
    <span className="relative inline-grid">
      <span aria-hidden className="invisible col-start-1 row-start-1">
        {final}
      </span>
      <span aria-hidden className="col-start-1 row-start-1 text-right" ref={ref}>
        {reduce ? final : format(0, decimals)}
      </span>
    </span>
  );
}

export function StatsBand({ stats, label, duration = 1.4, className }: StatsBandProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const odd = stats.length % 2 === 1;

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label={label}
        className={cn(
          "@container w-full overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)]",
          className,
        )}
        ref={ref}
      >
        <dl
          className="m-0 grid grid-cols-2 @3xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
          style={{ "--cols": stats.length } as CSSProperties}
        >
          {stats.map((stat, i) => (
            <div
              className={cn(
                "flex min-w-0 flex-col border-[var(--border)]",
                i % 2 === 1 && "border-l",
                i % 2 === 0 && i > 0 && "@3xl:border-l",
                i >= 2 && "border-t @3xl:border-t-0",
                odd && i === stats.length - 1 && "col-span-2 @3xl:col-span-1",
              )}
              key={stat.label}
            >
              <motion.div
                animate={inView ? { opacity: 1, y: 0 } : undefined}
                className="flex flex-col p-4"
                initial={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.6, ease, delay: 0.15 + i * 0.08 }}
              >
                <dt className="order-2 mt-1 text-sm font-medium leading-tight text-[var(--foreground)]">{stat.label}</dt>
                <dd className="order-1 m-0 flex items-baseline font-[family-name:var(--font-display)] text-3xl font-normal leading-none @5xl:text-4xl text-[var(--foreground)]">
                  <span className="sr-only">
                    {stat.text ?? format(stat.value, stat.decimals)} {stat.suffix}
                  </span>
                  {stat.text !== undefined ? (
                    <span aria-hidden>{stat.text}</span>
                  ) : (
                    <CountUp decimals={stat.decimals} delay={0.15 + i * 0.12} duration={duration} start={inView} value={stat.value} />
                  )}
                  {stat.suffix && (
                    <span
                      aria-hidden
                      className={cn(
                        "font-normal text-[var(--foreground)]",
                        // Units read as part of the number; "of 9" stays smaller.
                        UNITS.has(stat.suffix) ? "text-[0.85em]" : "text-[0.55em]",
                        /^[a-z]/i.test(stat.suffix) ? "ms-1.5" : "ms-0.5",
                      )}
                    >
                      {stat.suffix}
                    </span>
                  )}
                </dd>
                {stat.caption && (
                  <dd className="order-3 m-0 mt-0.5 text-xs leading-snug text-pretty text-[var(--text-muted)]">{stat.caption}</dd>
                )}
              </motion.div>
            </div>
          ))}
        </dl>
      </section>
    </MotionConfig>
  );
}
