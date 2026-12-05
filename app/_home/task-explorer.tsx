"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { CheckGroup } from "./home-data";
import { SolidLink } from "./solid-link";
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
  /** Raw files: their sheets are built here, only when shown. */
  tests: { name: string; contents: string }[];
  patch: string;
  groups: CheckGroup[];
};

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

const STEPS: Step[] = ["instruction", "tests", "diff", "checks"];

const line = "border-[#e4e4e7] dark:border-[#27272a]";
const muted = "text-[#52525b] dark:text-[#a1a1aa]";

/** How long the line takes to fill a step, and so how long each step stays up. */
const STEP_MS = 5000;

function describe(step: Step, task: ExplorerTask): { title: string; note: string } {
  switch (step) {
    case "instruction":
      return { title: "Instruction", note: "The only file the AI agent sees (instruction.md)" };
    case "tests":
      return { title: "Feature tests", note: "Hidden AC-tagged tests graded in Docker" };
    case "diff":
      return { title: "Reference diff", note: `Working src/ patch (+${task.added} lines) proving solvability` };
    case "checks":
      return { title: `Gate checks (${task.passed}/${task.total})`, note: "Static, mutation, Harbor 0→1, novelty & blind solve" };
  }
}

/**
 * Four steps down the left; on the right, the chosen one's file for the chosen
 * task, on a sheet framed by the hero's sky. While in view it moves through the
 * steps by itself, until someone clicks.
 */
export function TaskExplorer({ tasks, first }: { tasks: ExplorerTask[]; first: string }) {
  const [short, setShort] = useState(first);
  const [step, setStep] = useState<Step>("instruction");
  /** Off for good once someone clicks. */
  const [auto, setAuto] = useState(true);
  /** Waiting while the pointer is on the sheet, so it can be read. */
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const task = tasks.find((t) => t.short === short) ?? tasks[0];

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const advance = () => {
    if (auto) setStep((now) => STEPS[(STEPS.indexOf(now) + 1) % STEPS.length]);
  };

  const onKey = (e: KeyboardEvent) => {
    const at = STEPS.indexOf(step);
    const to: Record<string, number> = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: STEPS.length - 1 };
    if (!(e.key in to)) return;
    e.preventDefault();
    const next = (to[e.key] + STEPS.length) % STEPS.length;
    setAuto(false);
    setStep(STEPS[next]);
    tabs.current[next]?.focus();
  };

  return (
    // Any click inside, on a step, a task or the sheet itself, ends the automatic moves.
    <div ref={root} onClick={() => setAuto(false)} className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] lg:gap-10">
      <div role="tablist" aria-label="Parts of the task" aria-orientation="vertical" onKeyDown={onKey} className="flex flex-col self-start">
        {STEPS.map((s, i) => {
          const { title, note } = describe(s, task);
          const on = s === step;
          return (
            <button
              key={s}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`task-step-${s}`}
              aria-controls="task-sheet"
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setStep(s)}
              className={`relative cursor-pointer border-l-2 py-4 pr-3 pl-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-neutral-900 ${line} ${on ? "" : "hover:border-neutral-400"}`}
            >
              {/* The blue line flows down the step; while moving by itself, its end calls the next one. */}
              {on && (
                <span
                  aria-hidden
                  key={auto ? "timed" : "picked"}
                  onAnimationEnd={advance}
                  className="step-flow absolute top-0 -left-0.5 h-full w-0.5 bg-[#2b8fd0] dark:bg-[#1d5ef7]"
                  style={{ "--flow": auto ? `${STEP_MS}ms` : "350ms", animationPlayState: auto && (held || !inView) ? "paused" : "running" } as CSSProperties}
                />
              )}
              <span className={`block text-[17px] font-semibold tracking-[-0.01em] ${on ? "text-neutral-900" : muted}`}>{title}</span>
              <span className={`mt-1 block text-[13.5px] leading-snug ${muted}`}>{note}</span>
            </button>
          );
        })}
      </div>

      <div className="min-w-0">
        <div onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} className="sky-frame rounded-[18px] p-3 sm:p-7">
          <div className={`flex h-[480px] flex-col overflow-hidden rounded-xl border bg-[#ffffff] sm:h-[600px] dark:bg-[#0b0b0d] ${line}`}>
            <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2.5 sm:px-4 ${line}`}>
              <div role="group" aria-label="Accepted task" className="flex flex-wrap gap-1">
                {tasks.map((t) => (
                  <button
                    key={t.short}
                    type="button"
                    aria-pressed={t.short === task.short}
                    aria-label={`${t.short}: ${t.title}`}
                    onClick={() => setShort(t.short)}
                    className={`h-7 cursor-pointer rounded-full border px-2.5 font-mono text-[12px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-neutral-900 ${
                      t.short === task.short ? "border-transparent bg-neutral-900 text-white" : `${line} ${muted} hover:text-neutral-900`
                    }`}
                  >
                    {t.short.replace("task_", "")}
                  </button>
                ))}
              </div>
              <span key={step} className={`sheet-fade ml-auto truncate font-mono text-[12px] ${muted}`}>{task.files[step]}</span>
            </div>
            <p key={task.short} className={`sheet-fade truncate border-b px-4 py-2.5 text-[13.5px] font-medium text-neutral-900 sm:px-6 ${line}`}>{task.title}</p>
            {/* Keyed so each file fades in and opens at its top. */}
            <div
              key={`${task.short}-${step}`}
              role="tabpanel"
              id="task-sheet"
              aria-labelledby={`task-step-${step}`}
              tabIndex={0}
              className="sheet-fade min-h-0 flex-1 overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900"
            >
              <Sheet task={task} step={step} />
            </div>
          </div>
        </div>
        <SolidLink href={`/dashboard/tasks/${task.short}`} className="mt-4">
          Inspect full files in Dashboard
        </SolidLink>
      </div>
    </div>
  );
}
