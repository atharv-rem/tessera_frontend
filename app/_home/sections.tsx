/* Homepage sections below the hero. Server components: every number comes from home-data.ts. */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { featuredTask, metricsBoard, rejectedCards, verifiedTasks } from "./home-data";
import { FigureProbe } from "./figure-probe";
import { HeadlineFigure } from "./headline-figures";
import { Mascot } from "./mascot";
import { ProofReveal } from "./proof-reveal";
import { RejectedPanel } from "./rejected-panel";
import { SolidLink } from "./solid-link";
import { TaskExplorer } from "./task-explorer";
import { InstructionView } from "./task-views";

/** Arc components read their tokens from .arc; keep the site's typefaces inside them. */
const arcFonts = {
  "--font-display": "var(--font-cal-sans), sans-serif",
  "--font-body": "var(--font-figtree), sans-serif",
} as CSSProperties;

const column = "w-full";
const pad = "px-5 sm:px-10 lg:px-16";

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.02] tracking-[-0.01em] text-neutral-900">
      {children}
    </h2>
  );
}

/* ---------------------------------------------------------- proof */

/** Where each result sits around the mascot on wide screens: two on its left, two on its right. */
const seat: Record<string, string> = {
  accepted: "lg:col-start-1 lg:row-start-1",
  mutants: "lg:col-start-3 lg:row-start-1",
  harbor: "lg:col-start-1 lg:row-start-2",
  blind: "lg:col-start-3 lg:row-start-2",
};

/** What each headline drawing shows (app/_home/headline-figures.tsx), for screen readers. */
const figureTitle: Record<string, string> = {
  accepted: "A sorting gate: accepted tasks on a tray, rejected ones in a bin",
  mutants: "A specimen case, one well per planted bug, one escaped",
  harbor: "A gauge with two needles, at 0.0 and 1.0",
  blind: "A row of padlocks opened by a paper key",
};

/*
 * The mascot's arms, in its own blocky style. Each leaves an ear (top) or a
 * foot (bottom), turns once, and runs to the middle of a card, where a
 * three-finger hand holds the card's edge. Positions are relative to the
 * middle column, which spans both rows of cards. As the mascot dances it sets
 * --dance-x and --dance-y (mascot.tsx): the inner end of each arm moves with
 * it, and the hands stay on their cards.
 */
const arms = [
  {
    key: "top-left",
    bend: "left-0 w-[calc(14%+var(--dance-x,0px))] top-[calc(25%-5px)] bottom-[calc(50%+19px-var(--dance-y,0px))] border-t-[10px] border-r-[10px]",
    root: "left-[calc(14%+var(--dance-x,0px))] right-[calc(50%-var(--dance-x,0px))] top-[calc(50%-29px+var(--dance-y,0px))]",
    hand: "left-0 top-[25%] -translate-x-1/2",
  },
  {
    key: "top-right",
    bend: "right-0 w-[calc(14%-var(--dance-x,0px))] top-[calc(25%-5px)] bottom-[calc(50%+19px-var(--dance-y,0px))] border-t-[10px] border-l-[10px]",
    root: "right-[calc(14%-var(--dance-x,0px))] left-[calc(50%+var(--dance-x,0px))] top-[calc(50%-29px+var(--dance-y,0px))]",
    hand: "right-0 top-[25%] translate-x-1/2",
  },
  {
    key: "bottom-left",
    bend: "left-0 w-[calc(14%+var(--dance-x,0px))] top-[calc(50%+28px+var(--dance-y,0px))] bottom-[calc(25%-5px)] border-b-[10px] border-r-[10px]",
    root: "left-[calc(14%+var(--dance-x,0px))] right-[calc(50%-var(--dance-x,0px))] top-[calc(50%+28px+var(--dance-y,0px))]",
    hand: "left-0 top-[75%] -translate-x-1/2",
  },
  {
    key: "bottom-right",
    bend: "right-0 w-[calc(14%-var(--dance-x,0px))] top-[calc(50%+28px+var(--dance-y,0px))] bottom-[calc(25%-5px)] border-b-[10px] border-l-[10px]",
    root: "right-[calc(14%-var(--dance-x,0px))] left-[calc(50%+var(--dance-x,0px))] top-[calc(50%+28px+var(--dance-y,0px))]",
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
          <span className={`absolute flex -translate-y-1/2 flex-col gap-[var(--dance-claw,3px)] ${arm.hand}`}>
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
  const { headline } = metricsBoard();
  return (
    // On wide screens the whole board is exactly one screen, like the quote above it. Very short screens keep a
    // readable minimum. The supporting figures follow in the evidence bento (evidence-bento.tsx).
    <section aria-label="Run results" className={`${column} relative z-10 border-b border-neutral-200 bg-white lg:flex lg:h-svh lg:min-h-[640px] lg:flex-col`}>
      <div
        data-arc-root
        // The theme script sets data-theme on it before hydration.
        suppressHydrationWarning
        className={`arc ${pad} grid grid-cols-1 gap-4 pt-12 pb-12 sm:grid-cols-2 sm:pt-16 sm:pb-16 lg:min-h-0 lg:flex-1 lg:grid-rows-[repeat(2,minmax(0,1fr))] lg:pt-8 lg:pb-8 lg:grid-cols-[minmax(0,1fr)_260px_minmax(0,1fr)] lg:gap-x-0 lg:gap-y-8 xl:grid-cols-[minmax(0,1fr)_340px_minmax(0,1fr)]`}
        data-accent="neutral"
        style={arcFonts}
      >
        {/* Its arms reach out to the cards once, when scrolled to (see .proof-keeper in globals.css), and it dances. */}
        <ProofReveal as="div" className="proof-keeper relative z-10 hidden items-center sm:flex justify-center sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Arms />
          <Mascot held className="keeper-body relative w-[120px] focus-visible:outline-neutral-900! lg:w-[160px]" />
        </ProofReveal>

        <ul className="contents">
          {headline.map((h) => (
            <li key={h.key} className={`min-h-0 ${seat[h.key]}`}>
              {/* The drawing is line art in the evidence bento's style and answers the pointer (FigureProbe);
                  ProofReveal holds its entrance until the card is scrolled to. The button opens its dashboard page. */}
              <div className="group relative flex h-full flex-col gap-5 rounded-[18px] bg-white p-5 ring-1 ring-neutral-200 ring-inset [&_a:focus-visible>span]:outline-2 [&_a:focus-visible>span]:outline-offset-2 [&_a:focus-visible>span]:outline-neutral-900 sm:p-7 lg:gap-3 lg:p-6 2xl:flex-row 2xl:items-center 2xl:gap-7">
                <ProofReveal
                  as="div"
                  className="b-reveal bento-box bento-art relative h-[230px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1 2xl:w-[45%] 2xl:flex-none 2xl:self-stretch"
                >
                  <FigureProbe>
                    <HeadlineFigure id={h.key} tiles={h.tiles} title={figureTitle[h.key]} />
                  </FigureProbe>
                </ProofReveal>
                <div className="flex min-w-0 flex-col">
                  {/* The dashboard's stat style (components/stats-band.tsx): the number with its total in smaller type,
                      then the name, then a muted caption. */}
                  <span className="flex items-baseline font-sans tracking-[-0.035em] text-[clamp(2.5rem,3.6vw,3.25rem)] leading-none text-neutral-900">
                    <span className="font-semibold">{h.value}</span>
                    <span className="ms-2 text-[0.55em]">of {h.of}</span>
                  </span>
                  <span className="mt-2 text-[15px] leading-tight font-medium text-neutral-900">{h.eyebrow}</span>
                  <span className="mt-1 max-w-[40ch] text-[13px] leading-snug text-pretty text-neutral-500">
                    {h.label.charAt(0).toUpperCase() + h.label.slice(1)}
                  </span>
                  <Link href={h.href} className="mt-4 w-fit outline-none lg:mt-3">
                    <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 text-[13px] font-medium text-neutral-900 transition-colors hover:border-neutral-400 hover:bg-neutral-50">
                      {h.action}
                      <span aria-hidden>→</span>
                    </span>
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

    </section>
  );
}

/* -------------------------------------------------------- rejected */

export function ThrownAway() {
  const cards = rejectedCards();
  return (
    // No right padding on a wide screen: the terminal runs to the page's edge and fades there.
    <section aria-labelledby="rejected-title" className={`${column} below-fold [--below-fold-h:1400px] overflow-hidden border-b border-neutral-200 bg-(--band) px-5 py-20 sm:px-10 sm:py-24 lg:pr-0 lg:pl-16`}>
      <RejectedPanel
        intro={
          <>
            <Heading id="rejected-title">
              <span className="block">What we</span> <span className="block">threw away</span>
            </Heading>
            <p className="mt-5 max-w-[60ch] text-[17px] leading-snug text-neutral-700">A filter that never rejects anything proves nothing.</p>
          </>
        }
        items={cards.map(({ reason, ...c }) => ({ ...c, tag: reason.tag, gate: reason.gate }))}
      />
    </section>
  );
}

/* --------------------------------------------------- inside one task */

export function InsideOneTask() {
  // Only the featured task is shown, so only its files go to the browser.
  const tasks = verifiedTasks().filter((t) => t.short === featuredTask).map((t) => ({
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
    instruction: <InstructionView source={t.instruction} />,
    tests: t.tests.map(({ name, contents }) => ({ name, contents })),
    patch: t.patch,
    groups: t.groups,
  }));
  return (
    <section aria-labelledby="inside-title" className={`${column} below-fold [--below-fold-h:1100px] overflow-hidden bg-white pt-20 pb-12 sm:pt-24 lg:pb-0`}>
      <div className={pad}>
        <Heading id="inside-title">Inside one verified task.</Heading>
        <div className="mt-5">
          <p className="max-w-[62ch] text-[17px] leading-snug text-neutral-700">
            What the agent sees, how its work is graded, and the proof it ships with. Four files, side by side, for every accepted task.
          </p>
          <SolidLink href={`/dashboard/tasks/${featuredTask}`} className="mt-6">
            Inspect full files in the dashboard
          </SolidLink>
        </div>
      </div>
      <TaskExplorer tasks={tasks} first={featuredTask} />
    </section>
  );
}
