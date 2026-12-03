/* Homepage sections below the hero. Server components: every number comes from home-data.ts. */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { CheckStacksFigure } from "./check-stacks-figure";
import { claimsBand, closing, featuredTask, metricsBoard, rejectedCards, selfRepair, verifiedTasks } from "./home-data";
import { ProofArt } from "./proof-art";
import { Mascot } from "./mascot";
import { OrbitLight } from "./orbit-light";
import { ProofReveal } from "./proof-reveal";
import { SolidLink } from "./solid-link";
import { RejectedPanel } from "./rejected-panel";
import { TaskExplorer } from "./task-explorer";
import { ChecksView, DiffView, InstructionView, TestsView } from "./task-views";

/** Arc components read their tokens from .arc; keep the site's typefaces inside them. */
const arcFonts = {
  "--font-display": "var(--font-cal-sans), sans-serif",
  "--font-body": "var(--font-figtree), sans-serif",
} as CSSProperties;

const column = "w-full";
const pad = "px-5 sm:px-10 lg:px-16";

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-3 font-mono text-[12px] font-medium tracking-[0.08em] text-neutral-500 uppercase">{children}</p>;
}

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.02] tracking-[-0.01em] text-neutral-900">
      {children}
    </h2>
  );
}

const button =
  "inline-flex h-11 items-center justify-center rounded-xl px-5 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";

/* ---------------------------------------------------------- proof */

const cell =
  "group flex h-full bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900";

/** Where each result sits around the mascot on wide screens: two on its left, two on its right. */
const seat: Record<string, string> = {
  accepted: "lg:col-start-1 lg:row-start-1",
  mutants: "lg:col-start-3 lg:row-start-1",
  harbor: "lg:col-start-1 lg:row-start-2",
  blind: "lg:col-start-3 lg:row-start-2",
};

/*
 * The mascot's arms, in its own blocky style. Each leaves an ear (top) or a
 * foot (bottom), turns once, and runs to the middle of a card, where a
 * three-finger hand holds the card's edge. Positions are relative to the
 * middle column, which spans both rows of cards.
 */
const arms = [
  {
    key: "top-left",
    bend: "left-0 w-[14%] top-[calc(25%-5px)] bottom-[calc(50%+19px)] border-t-[10px] border-r-[10px]",
    root: "left-[14%] right-1/2 top-[calc(50%-29px)]",
    hand: "left-0 top-[25%] -translate-x-1/2",
  },
  {
    key: "top-right",
    bend: "right-0 w-[14%] top-[calc(25%-5px)] bottom-[calc(50%+19px)] border-t-[10px] border-l-[10px]",
    root: "right-[14%] left-1/2 top-[calc(50%-29px)]",
    hand: "right-0 top-[25%] translate-x-1/2",
  },
  {
    key: "bottom-left",
    bend: "left-0 w-[14%] top-[calc(50%+28px)] bottom-[calc(25%-5px)] border-b-[10px] border-r-[10px]",
    root: "left-[14%] right-1/2 top-[calc(50%+28px)]",
    hand: "left-0 top-[75%] -translate-x-1/2",
  },
  {
    key: "bottom-right",
    bend: "right-0 w-[14%] top-[calc(50%+28px)] bottom-[calc(25%-5px)] border-b-[10px] border-l-[10px]",
    root: "right-[14%] left-1/2 top-[calc(50%+28px)]",
    hand: "right-0 top-[75%] translate-x-1/2",
  },
];

function Arms() {
  return (
    <div aria-hidden className="keeper-arms pointer-events-none absolute inset-0 hidden lg:block">
      {arms.map((arm) => (
        <div key={arm.key}>
          <span className={`absolute border-(--mascot-body) ${arm.bend}`} />
          <span className={`absolute h-[10px] bg-(--mascot-body) ${arm.root}`} />
          <span className={`absolute flex -translate-y-1/2 flex-col gap-[3px] ${arm.hand}`}>
            {[0, 1, 2].map((finger) => (
              <span key={finger} className="block h-[9px] w-[22px] bg-(--mascot-body)" />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ProofNumbers() {
  const { headline, supporting } = metricsBoard();
  return (
    <section aria-label="Run results" className={`${column} relative z-10 border-b border-neutral-200 bg-white`}>
      <div
        data-arc-root
        // The theme script sets data-theme on it before hydration.
        suppressHydrationWarning
        className={`arc ${pad} grid grid-cols-1 gap-4 pt-12 pb-4 sm:grid-cols-2 sm:pt-16 lg:pb-8 lg:auto-rows-fr lg:grid-cols-[minmax(0,1fr)_260px_minmax(0,1fr)] lg:gap-x-0 lg:gap-y-8 xl:grid-cols-[minmax(0,1fr)_340px_minmax(0,1fr)]`}
        data-accent="neutral"
        style={arcFonts}
      >
        {/* Greets once, when scrolled to (see .proof-keeper in globals.css). */}
        <ProofReveal as="div" className="proof-keeper relative z-10 flex items-center justify-center sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Arms />
          <Mascot held className="keeper-body relative w-[120px] focus-visible:outline-neutral-900! lg:w-[160px]" />
        </ProofReveal>

        <ul className="contents">
          {headline.map((h) => (
            <li key={h.key} className={seat[h.key]}>
              <Link
                href={h.href}
                aria-label={`${h.value} of ${h.of} ${h.label}`}
                className="group flex h-full flex-col gap-5 rounded-[18px] bg-white p-5 ring-1 ring-neutral-200 ring-inset transition-shadow hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.25)] hover:ring-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 sm:p-7 2xl:flex-row 2xl:items-center 2xl:gap-7"
              >
                <ProofReveal className="relative block h-[150px] shrink-0 2xl:h-[170px] 2xl:w-[45%]">
                  <ProofArt id={h.key} tiles={h.tiles} className="absolute inset-0 size-full" />
                </ProofReveal>
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-baseline gap-2 font-display leading-none text-neutral-900">
                    <span className="text-[clamp(2.75rem,4vw,3.75rem)] [&_*]:[font-size:inherit]">
                      <AnimatedCounter value={h.value} animateOnView />
                    </span>
                    <span className="text-[clamp(1.25rem,2vw,1.75rem)] text-neutral-400">/ {h.of}</span>
                  </span>
                  <span className="mt-4 font-mono text-[11.5px] font-medium tracking-[0.08em] text-neutral-500 uppercase transition-colors group-hover:text-neutral-900">
                    {h.eyebrow}
                  </span>
                  <span className="mt-2 max-w-[34ch] text-[14px] leading-snug text-neutral-600">{h.label}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* The same side margins as the cards above, so their outer edges line up. */}
      <div className={`${pad} pb-12 sm:pb-16`}>
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[18px] border border-neutral-200 bg-neutral-200 lg:grid-cols-4">
          {supporting.map((s) => (
            <li key={s.href}>
              <Link href={s.href} className={`${cell} flex-col gap-1 px-5 py-5 transition-colors hover:bg-neutral-50 sm:flex-row sm:items-baseline sm:gap-3 sm:px-7`}>
                <span className="font-mono text-[17px] font-medium whitespace-nowrap tabular-nums text-neutral-900">{s.value}</span>
                <span className="text-[13px] leading-snug text-neutral-500 group-hover:text-neutral-700">{s.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- self-repair */

export function SelfRepair() {
  const { repaired, accepted, tasks } = selfRepair();
  return (
    <section aria-labelledby="repair-title" className={`${column} ${pad} border-b border-neutral-200 bg-white py-16 sm:py-20`}>
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <Heading id="repair-title">It fixes its own mistakes</Heading>
          <p className="mt-8">
            <span className="block font-display text-[clamp(3.5rem,8vw,6rem)] leading-none text-neutral-900">
              {repaired} <span className="text-neutral-400">of {accepted}</span>
            </span>{" "}
            <span className="mt-3 block max-w-[40ch] text-[17px] leading-snug text-neutral-900">
              accepted tasks were repaired automatically before acceptance.
            </span>
          </p>
          <SolidLink href="/dashboard/log?filter=repairs" className="mt-6">
            See every repair in the run log
          </SolidLink>
        </div>
        <CheckStacksFigure tasks={tasks} idle={`hover a task · ${repaired} of ${accepted} repaired`} />
      </div>
    </section>
  );
}

/* -------------------------------------------------------- rejected */

export function ThrownAway() {
  const cards = rejectedCards();
  return (
    <section aria-labelledby="rejected-title" className={`${column} ${pad} border-b border-neutral-200 bg-(--band) py-20 sm:py-24`}>
      <Heading id="rejected-title">What we threw away</Heading>
      <p className="mt-5 max-w-[60ch] text-[17px] leading-snug text-neutral-700">A filter that never rejects anything proves nothing.</p>
      <RejectedPanel
        items={cards.map(({ reason, ...c }) => ({ ...c, tag: reason.tag, gate: reason.gate }))}
      />
    </section>
  );
}

/* --------------------------------------------------- inside one task */

export function InsideOneTask() {
  const tasks = verifiedTasks().map((t) => ({
    short: t.short,
    title: t.title,
    added: t.added,
    passed: t.passed,
    total: t.total,
    files: {
      instruction: "instruction.md",
      tests: t.tests.map((f) => f.name).join(", "),
      diff: "solution/reference.patch",
      checks: "validation_report.json",
    },
    views: {
      instruction: <InstructionView source={t.instruction} />,
      tests: <TestsView files={t.tests} />,
      diff: <DiffView patch={t.patch} />,
      checks: <ChecksView groups={t.groups} />,
    },
  }));
  return (
    <section aria-labelledby="inside-title" className={`${column} ${pad} bg-white py-20 sm:py-24`}>
      <Heading id="inside-title">Inside one verified task.</Heading>
      <p className="mt-5 max-w-[62ch] text-[17px] leading-snug text-neutral-700">
        What the agent sees, how its work is graded, and the proof it ships with.
      </p>
      <TaskExplorer tasks={tasks} first={featuredTask} />
    </section>
  );
}

/* ---------------------------------------------------------- claims */

/** A figure as written ("35 / 36"), with each number rolling up from zero when it scrolls into view. */
function RollingFigure({ value }: { value: string }) {
  return value.split(/([\d,]+)/).map((part, i) => {
    if (!part) return null;
    const number = Number(part.replace(/,/g, ""));
    return /\d/.test(part) ? <AnimatedCounter key={i} value={number} animateOnView /> : <span key={i}>{part}</span>;
  });
}

export function ClaimsBand() {
  const { total, matched, allOk, rows } = claimsBand();
  const muted = "text-[#52525b] dark:text-[#a1a1aa]";
  const cells = [{ id: "all", label: "Verified on build", value: `${matched} / ${total}`, ok: allOk }].concat(
    rows.map((row) => ({
      id: row.id,
      label: row.label,
      value: row.ok ? row.found : `stated ${row.stated}, found ${row.found}`,
      ok: row.ok,
    })),
  );
  return (
    <section aria-labelledby="claims-title" className={`${column} ${pad} border-b border-neutral-200 bg-white py-16 sm:py-24`}>
      {/* The whole argument in one box: the claim, its figures, then the way to check them. */}
      <ProofReveal as="div" className="claims-box rounded-[28px] bg-[#f1f1f3] px-4 py-12 text-center sm:px-10 sm:py-16 lg:px-14 dark:bg-[#161618]">
        <OrbitLight />
        <Heading id="claims-title">
          <span className="block text-balance">Computed from evidence, not written by hand</span>
        </Heading>
        {/* The gaps between cells let the box show through, as dividers. */}
        <ul className="arc mt-10 grid grid-cols-2 gap-0.5 overflow-hidden rounded-[20px] sm:mt-12 lg:grid-cols-4" data-accent="neutral" style={arcFonts}>
          {cells.map((cell) => (
            <li key={cell.id} className="flex flex-col items-center justify-center gap-2 bg-[#fbfbfc] px-3 py-7 sm:py-9 dark:bg-[#1f1f23]">
              <span className="font-display text-[clamp(1.125rem,2.4vw,2.5rem)] leading-none whitespace-nowrap text-neutral-900 tabular-nums [&_*]:[font-size:inherit]! [&_*]:[color:inherit]!">
                <RollingFigure value={cell.value} />
              </span>
              <span className={`text-[14px] leading-snug ${cell.ok ? muted : "text-red-700 dark:text-red-300"}`}>
                {cell.label}
                {!cell.ok && " (mismatch)"}
              </span>
            </li>
          ))}
        </ul>
        <SolidLink href="/dashboard/claims" className="mt-8 sm:mt-10">
          View all {total} checks
        </SolidLink>
      </ProofReveal>
    </section>
  );
}

/* --------------------------------------------------- closing + footer */

export function Closing() {
  const { command, repo, license, event } = closing();
  return (
    <>
      <section aria-labelledby="closing-title" className={`${column} ${pad} bg-white py-20 sm:py-28`}>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Eyebrow>Run it yourself</Eyebrow>
            <Heading id="closing-title">Every task, every check, every file</Heading>
            <p className="mt-6 max-w-[46ch] text-[17px] leading-snug text-neutral-700">
              The dashboard has all of it: each candidate, the check that stopped it, the mutants, the model calls and
              the full log. Or check the accepted tasks on your own machine with one command.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link href="/dashboard" className={`${button} bg-neutral-900 text-white hover:bg-neutral-700 focus-visible:outline-neutral-900`}>
                Explore the full run
              </Link>
              {repo && (
                <a
                  href={repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${button} border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100 focus-visible:outline-neutral-900`}
                >
                  Tessera on GitHub<span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
          {command && (
            <figure className="keep-palette arc min-w-0 self-start overflow-hidden rounded-[18px] bg-[#111] ring-1 ring-black/10" data-accent="neutral" data-theme="dark" style={arcFonts}>
              <figcaption className="flex items-center justify-between gap-3 border-b border-white/10 py-2 pr-2 pl-4 text-[12px] text-neutral-400">
                <span>
                  One-command check · from the{" "}
                  <Link href="/dashboard/reproduce" className="text-neutral-200 underline decoration-white/30 underline-offset-[3px] hover:decoration-white">
                    Reproduce page
                  </Link>
                </span>
                <CopyButton value={command} label="Copy command" variant="plain" />
              </figcaption>
              <pre className="overflow-x-auto p-4 font-mono whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-neutral-200">
                <code>{command}</code>
              </pre>
            </figure>
          )}
        </div>
      </section>
      <footer className={`${column} ${pad} flex flex-col gap-3 border-t border-neutral-200 bg-white py-8 text-[13px] text-neutral-500 sm:flex-row sm:items-center sm:justify-between`}>
        <p>{event ?? "Tessera"}</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          {repo && (
            <a href={repo} target="_blank" rel="noopener noreferrer" className="underline decoration-neutral-300 underline-offset-[3px] hover:text-neutral-900">
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {license && <span>{license} licence</span>}
          <Link href="/dashboard" className="underline decoration-neutral-300 underline-offset-[3px] hover:text-neutral-900">
            Dashboard
          </Link>
        </p>
      </footer>
    </>
  );
}
