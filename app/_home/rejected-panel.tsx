"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { SolidLink } from "./solid-link";

export type Rejection = {
  short: string;
  title: string;
  /** The check that stopped it, in a word, and by name. */
  tag: string;
  gate: string;
  /** Repairs tried before it was dropped. */
  repairs: number;
  /** Lines quoted from run.log, with their line numbers; extra ones only fill out a wide screen. */
  log: { n: number; text: string; extra: boolean }[];
};

const line = "border-[#e4e4e7] dark:border-[#27272a]";
const muted = "text-[#52525b] dark:text-[#a1a1aa]";

/** How long each task stays up while the panel steps through them by itself. */
const STEP_MS = 5000;
/** And how long one that was clicked stays before the stepping carries on. */
const RESUME_MS = 10000;

/*
 * How the pipeline colours its own console output (factory/): failures in red,
 * repairs and solver attempts in yellow, check names in bold.
 */
const INK: [pattern: RegExp, className: string][] = [
  [/^\s*✗ (?:Task \S+ REJECTED at [^:]+:|\S+ failed)/, "text-[#cf222e] dark:text-[#f47067]"],
  [/^\s*Executing repair #\d+/, "text-[#8a5a00] dark:text-[#dcbd6a]"],
  [/^\s*G7 (?:attempt \d+: edit synthesis failed|inconclusive).*/, "text-[#8a5a00] dark:text-[#dcbd6a]"],
  [/^\s*✓/, "text-[#1a7f37] dark:text-[#57ab5a]"],
  [/^(?:G\d|Harbor Official Validation|── Candidate)/, "font-bold text-[#18181b] dark:text-[#f0f0f0]"],
];

function coloured(text: string) {
  for (const [pattern, className] of INK) {
    const head = pattern.exec(text)?.[0];
    if (head)
      return (
        <>
          <span className={className}>{head}</span>
          {text.slice(head.length)}
        </>
      );
  }
  return text;
}

/**
 * The run log as the console showed it: its own spacing, and its colours shaded
 * for the theme. Lines never wrap; long ones run on under the window's right
 * fade. The line that rejected the task is marked out in red.
 */
function Terminal({ log }: { log: Rejection["log"] }) {
  return (
    <ol className="font-mono text-[12px] leading-[22px] text-[#3f3f46] dark:text-[#c8c8cc]">
      {log.map((l) => {
        const verdict = /REJECTED at/.test(l.text);
        return (
          <li
            key={l.n}
            className={`grid-cols-[56px_minmax(0,1fr)] ${l.extra ? "hidden xl:grid" : "grid"} ${verdict ? "bg-[#e5484d]/[0.06] dark:bg-[#e5484d]/[0.09]" : ""}`}
          >
            <span
              className={`border-r pr-3 text-right tabular-nums select-none ${line} ${
                verdict ? "border-r-[#e5484d] text-[#e5484d]" : "text-[#b4b4bb] dark:text-[#4e4e55]"
              }`}
            >
              {l.n}
            </span>
            <span className="overflow-hidden pl-4 whitespace-pre">{coloured(l.text)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** The ruler's fixed ticks down each row (top %, width px); the row's own dash sits at 50%. */
const TICKS: [number, number][] = [
  [0, 16],
  [12.5, 11],
  [25, 13],
  [37.5, 11],
  [62.5, 11],
  [75, 13],
  [87.5, 11],
];

/* CSS transitions in place of springs: an ease-out with no overshoot, so the
   page needs no animation library. Reduced motion turns them off. */
const ease = "ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/**
 * The rejected tasks as a ruled sidebar on the left (after unlumen's sidebar-001:
 * tick dashes down the edge, a red bar that slides to the chosen task and fills
 * while it waits its turn, a soft highlight that follows the pointer) and, on the
 * right, the chosen task's terminal running off the edge of the page.
 * While in view it steps through the tasks by itself; a click picks one, which
 * stays a little longer before the stepping carries on. It waits while the
 * pointer is on the terminal or the keyboard is on the panel.
 */
export function RejectedPanel({ items, intro }: { items: Rejection[]; intro: ReactNode }) {
  const [chosen, setChosen] = useState(0);
  /** How long the current task has before the next; a new object restarts the clock. */
  const [wait, setWait] = useState({ ms: STEP_MS, n: 0 });
  /** Waiting while someone is reading the terminal or using the keyboard. */
  const [reading, setReading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [glow, setGlow] = useState<{ top: number; height: number } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const held = reading || focused || !inView;

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = window.setTimeout(() => {
      setChosen((i) => (i + 1) % items.length);
      setWait((w) => ({ ms: STEP_MS, n: w.n + 1 }));
    }, wait.ms);
    return () => window.clearTimeout(next);
  }, [held, wait, items.length]);

  const pick = (i: number) => {
    setChosen(i);
    setWait((w) => ({ ms: RESUME_MS, n: w.n + 1 }));
  };

  const onKey = (e: KeyboardEvent) => {
    const to: Record<string, number> = {
      ArrowUp: chosen - 1,
      ArrowDown: chosen + 1,
      Home: 0,
      End: items.length - 1,
    };
    if (!(e.key in to)) return;
    e.preventDefault();
    const next = (to[e.key] + items.length) % items.length;
    pick(next);
    tabs.current[next]?.focus();
  };

  const enter = (i: number) => {
    const el = tabs.current[i];
    setHovered(i);
    if (el) setGlow({ top: el.offsetTop + 2, height: el.offsetHeight - 4 });
  };

  return (
    <div
      ref={panel}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(340px,5fr)_minmax(0,8fr)] lg:gap-14"
    >
      <div className="flex min-w-0 flex-col">
        {intro}
        <div
          ref={list}
          role="tablist"
          aria-label="Rejected tasks"
          aria-orientation="vertical"
          onKeyDown={onKey}
          onPointerLeave={() => setHovered(null)}
          className="relative mt-10 flex min-w-0 flex-col lg:mt-12"
        >
          {/* One highlight for the whole list; it glides to whichever task the pointer is on. */}
          <div
            aria-hidden
            className={`pointer-events-none absolute top-0 right-0 left-[34px] z-0 rounded-lg bg-black/[0.035] transition-[translate,height,opacity] duration-300 dark:bg-white/[0.04] ${ease}`}
            /* It keeps its place when the pointer leaves, so it fades out where it was. */
            style={glow ? { translate: `0 ${glow.top}px`, height: glow.height, opacity: hovered === null ? 0 : 1 } : { opacity: 0 }}
          />
          {items.map((item, i) => {
            const on = i === chosen;
            const over = hovered === i;
            return (
              <button
                key={item.short}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`rejected-tab-${item.short}`}
                aria-controls={`rejected-card-${item.short}`}
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(i)}
                onPointerEnter={() => enter(i)}
                className="relative z-1 flex w-full cursor-pointer items-center py-4 pr-4 pl-12 text-left select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900"
              >
                {/* The ruler: three fixed ticks and one that reaches out on hover and gives way to the bar. */}
                <span aria-hidden className="absolute inset-y-0 left-0 w-8">
                  {TICKS.map(([top, w]) => (
                    <span key={top} className="absolute left-0 h-px bg-neutral-900/25" style={{ top: `${top}%`, width: w }} />
                  ))}
                  <span
                    className={`absolute top-1/2 left-0 h-px bg-neutral-900/50 transition-[width] duration-200 ${ease}`}
                    style={{ width: on ? 0 : over ? 26 : 18 }}
                  />
                </span>
                {/* The chosen task's bar grows in from the left as the tick gives way. */}
                <span
                  aria-hidden
                  className={`absolute top-[calc(50%-1px)] left-1 h-[2px] w-[26px] origin-left overflow-hidden rounded-full bg-[#1f8fe0]/30 transition-[scale,opacity] duration-300 dark:bg-[#5b8dff]/30 ${ease}`}
                  style={{ scale: on ? "1 1" : "0 1", opacity: on ? 1 : 0 }}
                >
                  {/* Fills while this task waits its turn; restarts with each new wait. */}
                  {on && (
                    <span
                      key={wait.n}
                      className="reject-fill absolute inset-0 origin-left bg-[#1f8fe0] dark:bg-[#5b8dff]"
                      style={{ animationDuration: `${wait.ms}ms`, animationPlayState: held ? "paused" : "running" }}
                    />
                  )}
                </span>
                <span
                  className={`min-w-0 flex-1 transition-[opacity,translate] duration-250 ${ease}`}
                  style={{ opacity: on || over ? 1 : hovered !== null ? 0.35 : 0.55, translate: `${on ? 8 : over ? 6 : 0}px 0` }}
                >
                  <span className="block text-[15px] leading-snug font-medium text-neutral-900">{item.title}</span>
                  <span className={`mt-1 block font-mono text-[12px] ${muted}`}>
                    {item.short} · {item.tag}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <SolidLink href={`/dashboard/tasks/${items[chosen].short}`} className="mt-8 self-start">
          Open {items[chosen].short} &amp; evidence
        </SolidLink>
      </div>

      {/* All tasks share one cell and cross-fade, so the height holds still. */}
      <div
        onPointerEnter={(e) => e.pointerType === "mouse" && setReading(true)}
        onPointerLeave={() => setReading(false)}
        className="-mr-5 grid min-w-0 grid-cols-1 sm:-mr-10 lg:mr-0 lg:min-h-[520px]"
      >
        {items.map((item, i) => (
          <div
            key={item.short}
            role="tabpanel"
            id={`rejected-card-${item.short}`}
            aria-labelledby={`rejected-tab-${item.short}`}
            className={`flex min-w-0 flex-col transition-[opacity,visibility] [grid-area:1/1] motion-reduce:transition-none ${
              i === chosen ? "visible opacity-100 delay-200 duration-500" : "invisible opacity-0 duration-200"
            }`}
          >
            {/* The terminal dissolves into the page below its last line and off the right edge of the page.
                The fade sits on a padded wrapper, so it does not clip the window's shadow. */}
            <div className="reject-term -mt-8 -ml-8 flex flex-1 flex-col pt-8 pl-8">
            <div
              className={`flex flex-1 flex-col rounded-t-[14px] border bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.015),0_1px_2px_rgb(0_0_0/0.04),0_4px_10px_-2px_rgb(0_0_0/0.04),0_18px_36px_-14px_rgb(0_0_0/0.10),0_40px_80px_-30px_rgb(0_0_0/0.12)] rounded-tr-none border-r-0 dark:bg-[#141416] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_2px_4px_rgb(0_0_0/0.35),0_24px_60px_-20px_rgb(0_0_0/0.8)] ${line}`}
            >
              {/* Window chrome: the file it quotes. */}
              <div className={`flex h-11 shrink-0 items-center gap-5 border-b px-4 ${line}`}>
                <p className="min-w-0 truncate font-mono text-[12px] text-[#a1a1aa] dark:text-[#6e6e76]">
                  evidence/runs/batch3/<span className="text-[#52525b] dark:text-[#b4b4bb]">run.log</span>
                </p>
              </div>
              {/* What was being built, and the verdict, as the opening lines of the session. */}
              <div className="px-5 pt-5 pb-4">
                <p className="text-[15px] leading-snug font-medium tracking-[-0.005em] text-neutral-900">{item.title}</p>
                <p className="mt-1.5 font-mono text-[12px] text-[#71717a] dark:text-[#8b8b93]">
                  <span className="text-[#cf222e] dark:text-[#f47067]">✗ rejected at {item.gate}</span>
                  <span className="px-2 text-[#d4d4d8] dark:text-[#3f3f46]">/</span>
                  {item.repairs} {item.repairs === 1 ? "repair" : "repairs"} tried
                  <span className="px-2 text-[#d4d4d8] dark:text-[#3f3f46]">/</span>
                  {item.short}
                </p>
              </div>
              <div className={`flex-1 border-t pt-3 pb-20 ${line}`}>
                <Terminal log={item.log} />
              </div>
            </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
