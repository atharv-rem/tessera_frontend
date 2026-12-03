"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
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

/** The run log as the console showed it: its own spacing, and its colours shaded for the theme. */
function Terminal({ log }: { log: Rejection["log"] }) {
  return (
    <ol className="px-5 py-5 font-mono text-[12.5px] leading-[2.15] text-[#3f3f46] dark:text-[#cccccc]">
      {log.map((l) => (
        <li key={l.n} className={`grid-cols-[3ch_minmax(0,1fr)] gap-4 ${l.extra ? "hidden xl:grid" : "grid"}`}>
          <span className="text-right text-[#a1a1aa] tabular-nums select-none dark:text-[#6e6e6e]">{l.n}</span>
          <span className="break-words whitespace-pre-wrap">{coloured(l.text)}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * The rejected tasks on the left and, on the right, the chosen task's terminal
 * (where it stopped and what the run log recorded), lit from behind in red.
 * While in view it steps through them by itself; a click picks one, which stays
 * a little longer before the stepping carries on. It waits while the pointer is
 * on the terminal or the keyboard is on the panel.
 */
export function RejectedPanel({ items }: { items: Rejection[] }) {
  const [chosen, setChosen] = useState(0);
  /** How long the current task has before the next; a new object restarts the clock. */
  const [wait, setWait] = useState({ ms: STEP_MS });
  /** Waiting while someone is reading the terminal or using the keyboard. */
  const [reading, setReading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (reading || focused || !inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = window.setTimeout(() => {
      setChosen((i) => (i + 1) % items.length);
      setWait({ ms: STEP_MS });
    }, wait.ms);
    return () => window.clearTimeout(next);
  }, [reading, focused, inView, wait, items.length]);

  const pick = (i: number) => {
    setChosen(i);
    setWait({ ms: RESUME_MS });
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

  return (
    <div
      ref={panel}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      <div role="tablist" aria-label="Rejected tasks" aria-orientation="vertical" onKeyDown={onKey} className="flex min-w-0 flex-col gap-1">
        {items.map((item, i) => (
          <button
            key={item.short}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`rejected-tab-${item.short}`}
            aria-controls={`rejected-card-${item.short}`}
            aria-selected={i === chosen}
            tabIndex={i === chosen ? 0 : -1}
            onClick={() => pick(i)}
            className={`flex min-h-14 flex-1 cursor-pointer items-center gap-3 rounded-lg px-4 py-2 text-left transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900 ${
              i === chosen ? "bg-[#efeff1] dark:bg-[#1c1c1f]" : "hover:bg-black/[0.025] dark:hover:bg-[#ffffff08]"
            }`}
          >
            <span className={`shrink-0 font-mono text-[12.5px] ${muted}`}>{item.short}</span>
            <span className="min-w-0 flex-1 text-[15px] leading-snug font-medium text-neutral-900">{item.title}</span>
            <span className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11.5px] ${line} ${muted}`}>{item.tag}</span>
          </button>
        ))}
      </div>

      {/* All tasks share one cell and cross-fade, so the height holds still. */}
      <div
        onPointerEnter={(e) => e.pointerType === "mouse" && setReading(true)}
        onPointerLeave={() => setReading(false)}
        className="grid min-w-0 grid-cols-1 lg:min-h-[420px]"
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
            <div className="relative isolate flex flex-1 flex-col">
              {/* Behind the upper half only; it swells in each time this task comes up. */}
              <span
                aria-hidden
                className={`term-glow transition-[opacity,scale] ease-out motion-reduce:transition-none ${
                  i === chosen ? "scale-100 opacity-100 delay-300 duration-[1400ms]" : "scale-90 opacity-0 duration-200"
                }`}
              />
              {/* The terminal dissolves into the page below its last line; its surface follows the theme so the blend stays clean. */}
              <div className={`flex flex-1 flex-col rounded-t-xl border bg-[#ffffff] [mask-image:linear-gradient(to_bottom,#000_calc(100%-72px),transparent)] dark:bg-[#19191c] ${line}`}>
                <div className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b px-5 py-3 ${line}`}>
                  <p className={`text-[13px] ${muted}`}>
                    <span className="font-mono font-medium text-neutral-900">{item.short}</span> · Stopped at {item.gate} · {item.repairs}{" "}
                    {item.repairs === 1 ? "repair" : "repairs"} tried
                  </p>
                  <p className="ml-auto font-mono text-[12px] text-[#71717a] dark:text-[#8b8b8b]">evidence/runs/batch3/run.log</p>
                </div>
                <div className="flex-1 pb-14">
                  <Terminal log={item.log} />
                </div>
              </div>
            </div>
            <SolidLink href={`/dashboard/tasks/${item.short}`} className="self-start">
              Open {item.short} &amp; evidence
            </SolidLink>
          </div>
        ))}
      </div>
    </div>
  );
}
