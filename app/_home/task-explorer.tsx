"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { CheckGroup } from "./home-data";
import { ChecksView, DiffView, TestsView } from "./task-sheets";

type Step = "instruction" | "tests" | "diff" | "checks";

export type ExplorerTask = {
  short: string;
  title: string;
  /** Lines the reference diff adds. */
  added: number;
  passed: number;
  total: number;
  files: Record<Step, string>;
  /** Rendered on the server (it needs the markdown parser). */
  instruction: ReactNode;
  /** Raw files: their sheets are built here. */
  tests: { name: string; contents: string }[];
  patch: string;
  groups: CheckGroup[];
};

const STEPS: Step[] = ["instruction", "tests", "diff", "checks"];

/*
 * On wide screens the windows overlap like a desk: each one's place in the
 * stage (left, top, width, all as a share of the stage) and its depth, back to
 * front. The one in front is raised above them all.
 */
const DESK: Record<Step, { l: string; t: string; w: string; z: number }> = {
  instruction: { l: "0%", t: "11%", w: "45.5%", z: 1 },
  tests: { l: "18.2%", t: "0%", w: "45.5%", z: 2 },
  checks: { l: "54.5%", t: "4%", w: "45.5%", z: 3 },
  diff: { l: "36.4%", t: "15%", w: "45.5%", z: 4 },
};


/** The desk's own size: narrower screens show it scaled down from this. */
const DESK_WIDTH = 1280;
const DESK_HEIGHT = 740;
/** The smallest it gets: below this the files grow too small to read, so the desk runs off both sides instead. */
const MIN_SCALE = 0.72;

const line = "border-[#e4e4e7] dark:border-[#27272a]";
const muted = "text-[#52525b] dark:text-[#a1a1aa]";

function Sheet({ task, step }: { task: ExplorerTask; step: Step }) {
  switch (step) {
    case "instruction":
      return task.instruction;
    case "tests":
      return <TestsView files={task.tests} />;
    case "diff":
      return <DiffView patch={task.patch} />;
    case "checks":
      return <ChecksView groups={task.groups} />;
  }
}

/* Small line icons for each window's title bar. */
const glyph = "size-4 shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.5]";
const ICONS: Record<Step, ReactNode> = {
  instruction: (
    <svg viewBox="0 0 16 16" className={glyph} aria-hidden>
      <path d="M4 1.75h5.5L12.5 4.75v9.5h-8.5z M9.5 1.75v3h3 M6.5 8h4 M6.5 10.75h4" />
    </svg>
  ),
  tests: (
    <svg viewBox="0 0 16 16" className={glyph} aria-hidden>
      <path d="M6 1.75h4 M6.75 1.75v4.5L3 13a.9.9 0 0 0 .8 1.25h8.4A.9.9 0 0 0 13 13L9.25 6.25v-4.5 M4.75 10h6.5" />
    </svg>
  ),
  diff: (
    <svg viewBox="0 0 16 16" className={glyph} aria-hidden>
      <path d="M5 2v6 M2 5h6 M2 12.5h6 M10.5 10.5l3.5 0 M10 3.5l4 4 M14 3.5l-4 4" />
    </svg>
  ),
  checks: (
    <svg viewBox="0 0 16 16" className={glyph} aria-hidden>
      <path d="M8 1.5l5 2v4c0 3.2-2.2 5.6-5 7-2.8-1.4-5-3.8-5-7v-4z M5.75 8l1.6 1.6 3-3.2" />
    </svg>
  ),
};

function describe(step: Step, task: ExplorerTask): { title: string; badge?: string; note: string } {
  switch (step) {
    case "instruction":
      return { title: "Instruction", note: "The only file the AI agent sees. Everything below this card stays hidden from it." };
    case "tests":
      return {
        title: "Feature tests",
        badge: `${task.tests.length} ${task.tests.length === 1 ? "file" : "files"}`,
        note: "Hidden tests, tagged by requirement, that grade the agent's work in Docker.",
      };
    case "diff":
      return { title: "Reference diff", badge: `+${task.added}`, note: "A working patch to src/ that proves the task can be solved." };
    case "checks":
      return {
        title: "Gate checks",
        badge: `${task.passed}/${task.total}`,
        note: "Static checks, planted bugs, Harbor 0→1, novelty and a blind solve.",
      };
  }
}

/** One file of the task in a window: title bar, what the file is for, then the file itself. */
function Window({ task, step, front, raise }: { task: ExplorerTask; step: Step; front: boolean; raise: () => void }) {
  const { title, badge, note } = describe(step, task);
  const id = `task-window-${step}`;
  const desk = DESK[step];
  return (
    <section
      aria-labelledby={id}
      onPointerDown={raise}
      onFocus={raise}
      style={{ "--l": desk.l, "--t": desk.t, "--w": desk.w, "--z": front ? 10 : desk.z } as CSSProperties}
      // Frosted glass: the windows behind show through, blurred. Below md the
      // desk is scaled down and four stacked 40px blurs are too much for a
      // phone's GPU, so there the glass is nearly opaque and unblurred.
      className={`absolute top-(--t) left-(--l) z-(--z) flex h-[620px] w-(--w) flex-col overflow-hidden rounded-[14px] border bg-white/80 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_0_0_1px_rgb(0_0_0/0.02),0_1px_2px_rgb(0_0_0/0.04),0_4px_8px_-2px_rgb(0_0_0/0.04),0_16px_32px_-12px_rgb(0_0_0/0.10),0_40px_80px_-32px_rgb(0_0_0/0.14)] dark:shadow-[0_1px_0_rgb(255_255_255/0.04)_inset,0_2px_4px_rgb(0_0_0/0.4),0_24px_60px_-20px_rgb(0_0_0/0.85)] dark:bg-[#111113]/72 ${line} transition-shadow duration-300 ${front ? "shadow-[0_0_0_1px_rgb(0_0_0/0.02),0_1px_2px_rgb(0_0_0/0.05),0_6px_12px_-4px_rgb(0_0_0/0.06),0_24px_48px_-16px_rgb(0_0_0/0.16),0_56px_100px_-40px_rgb(0_0_0/0.22)]" : ""}`}
    >
      <header className="flex items-center gap-2.5 px-4 pt-4 pb-3">
        <span className="text-neutral-900">{ICONS[step]}</span>
        <h3 id={id} className="shrink-0 text-[15px] font-medium whitespace-nowrap text-neutral-900">
          {title}
        </h3>
        {badge && <span className={`shrink-0 rounded-md border px-1.5 whitespace-nowrap py-px font-mono text-[11.5px] tabular-nums ${line} ${muted}`}>{badge}</span>}
        <span className={`ml-auto min-w-0 truncate font-mono text-[11.5px] ${muted}`}>{task.files[step]}</span>
        <Link
          href={`/dashboard/tasks/${task.short}`}
          aria-label={`Open ${title.toLowerCase()} of ${task.short} in the dashboard`}
          className={`-mr-1 grid size-7 shrink-0 place-items-center rounded-md transition-colors hover:bg-black/[0.05] hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:hover:bg-[#ffffff10] ${muted}`}
        >
          <svg viewBox="0 0 16 16" className={glyph} aria-hidden>
            <path d="M9.5 2.5h4v4 M13.5 2.5L9 7 M6.5 13.5h-4v-4 M2.5 13.5L7 9" />
          </svg>
        </Link>
      </header>
      <p className="mx-4 mb-3 rounded-lg bg-black/[0.04] px-3.5 py-2.5 text-[13.5px] leading-snug text-neutral-700 dark:bg-white/[0.05]">{note}</p>
      {/* The file scrolls in place and dissolves into the window's foot. */}
      <div
        key={task.short}
        tabIndex={0}
        aria-label={`${title}, ${task.files[step]}`}
        className={`sheet-fade min-h-0 flex-1 overflow-y-auto border-t [mask-image:linear-gradient(to_bottom,#000_calc(100%-56px),transparent)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900 ${line}`}
      >
        <div className="pb-10">
          <Sheet task={task} step={step} />
        </div>
      </div>
    </section>
  );
}

/**
 * The four files of the featured task as windows overlapping on a desk (a click
 * brings one to the front). Narrower screens get the same desk, laid out at
 * DESK_WIDTH and scaled down, but never below MIN_SCALE: past that it stays
 * centred and runs off both sides.
 */
export function TaskExplorer({ tasks, first }: { tasks: ExplorerTask[]; first: string }) {
  const [front, setFront] = useState<Step>("diff");
  /** How far the desk is scaled down on a narrow screen (1 when it fits), and how far it is shifted to stay centred. */
  const [fit, setFit] = useState({ scale: 1, shift: 0 });
  const scale = fit.scale;
  const frame = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      if (width >= DESK_WIDTH) return setFit({ scale: 1, shift: 0 });
      const scale = Math.max(width / DESK_WIDTH, MIN_SCALE);
      setFit({ scale, shift: (width - DESK_WIDTH * scale) / 2 });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const task = tasks.find((t) => t.short === first) ?? tasks[0];

  return (
    <div className="mt-12 sm:mt-14 lg:mt-2">
      {/* The desk (DESK) across the full width, fading out at both sides and the bottom. Below
          DESK_WIDTH it keeps its wide-screen layout, scaled down as a whole and centred. */}
      <div
        className="overflow-hidden py-6 [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_9%,#000_91%,transparent),linear-gradient(to_bottom,#000_62%,transparent)] sm:py-8 lg:py-12"
      >
        <div ref={frame} style={{ height: DESK_HEIGHT * scale }}>
          <div
            className="relative origin-top-left"
            style={scale < 1 ? { width: DESK_WIDTH, height: DESK_HEIGHT, transform: `translateX(${fit.shift}px) scale(${scale})` } : { height: DESK_HEIGHT }}
          >
            {STEPS.map((s) => (
              <Window key={s} task={task} step={s} front={s === front} raise={() => setFront(s)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
