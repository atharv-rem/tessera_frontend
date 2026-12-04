"use client";

import { useEffect, useRef, useState } from "react";
import type { RunResults } from "./run-results";
import { EndCard, PhaseTag, StepCard } from "./step-card";
import { END_STATES, PHASES, STEPS } from "./steps";
import TypeOnView from "./type-on-view";

/* How far down the screen the tip of the blue line sits while scrolling. */
const TIP = 0.6;

const BLUE = "#0070f3";
/* Centre of the rail, from the left edge of the timeline's content. */
const RAIL_X = 6;
const FORK_H = 120;
/* Each branch splits off by SPLIT_Y, is above its card by TURN_Y and runs
   straight down from there; its label sits on that straight part. */
const SPLIT_Y = 12;
const TURN_Y = 52;
const LABEL_Y = 86;
/* Matches the gap-3 between the two end cards. */
const CARD_GAP = 12;

/**
 * Where the rail splits after the last check, as on the wide canvas: a solid
 * branch to Accepted and a dashed branch to Rejected. The timeline sets --p
 * (0 to 1) as the blue line reaches it, and both branches draw to that point.
 */
function BranchFork() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const column = (width - CARD_GAP) / 2;
  const branches = [
    { id: "pass", x: column / 2, label: "Passes every check", dashed: false },
    { id: "fail", x: column + CARD_GAP + column / 2, label: "Fails a check", dashed: true },
  ];
  const pathTo = (x: number) =>
    `M ${RAIL_X} 0 V ${SPLIT_Y} C ${RAIL_X} ${TURN_Y - 8}, ${x} ${SPLIT_Y + 8}, ${x} ${TURN_Y} V ${FORK_H}`;
  const drawn = { strokeDashoffset: "calc(1 - var(--p, 0))" };

  return (
    <div ref={ref} data-fork aria-hidden className="relative" style={{ height: FORK_H }}>
      {width > 0 && (
        <>
          <svg className="absolute inset-0 overflow-visible" width={width} height={FORK_H}>
            {branches.map(({ id, x, dashed }) => {
              const d = pathTo(x);
              const dash = dashed ? "6 5" : undefined;
              return (
                <g key={id}>
                  <path d={d} fill="none" style={{ stroke: "var(--color-neutral-200)" }} strokeWidth={2} strokeDasharray={dash} />
                  <mask id={`fork-${id}`} maskUnits="userSpaceOnUse" x={-20} y={-20} width={width + 40} height={FORK_H + 40}>
                    <path d={d} fill="none" stroke="#fff" strokeWidth={8} pathLength={1} strokeDasharray="1 1" style={drawn} />
                  </mask>
                  <path
                    d={d}
                    fill="none"
                    stroke={BLUE}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeDasharray={dash}
                    mask={`url(#fork-${id})`}
                  />
                </g>
              );
            })}
          </svg>
          {branches.map(({ id, x, label }) => (
            <span
              key={id}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-neutral-900 ring-1 ring-neutral-300"
              style={{ left: x, top: LABEL_Y, opacity: "clamp(0, (var(--p, 0) - 0.6) * 4, 1)" }}
            >
              {label}
            </span>
          ))}
          {/* Connector dots on top of each card: filled passes, hollow fails. */}
          {branches.map(({ id, x }) => (
            <span
              key={id}
              data-dot
              className={`absolute bottom-0 z-10 size-3 translate-y-1/2 -translate-x-1/2 rounded-full border-2 border-neutral-300 bg-white transition-colors duration-200 data-[on=true]:border-[#0070f3] ${id === "pass" ? "data-[on=true]:bg-[#0070f3]" : ""}`}
              style={{ left: x }}
            />
          ))}
        </>
      )}
    </div>
  );
}

/**
 * The same pipeline as a vertical timeline, for narrow screens. As the page
 * scrolls, a blue line draws down each phase's rail and lights each step's
 * dot as it reaches it, like the connectors on the wide canvas.
 */
export default function PipelineTimeline({ results }: { results: RunResults }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fills = [...root.querySelectorAll<HTMLElement>("[data-rail-fill]")];
    const dots = [...root.querySelectorAll<HTMLElement>("[data-dot]")];
    const forks = [...root.querySelectorAll<HTMLElement>("[data-fork]")];
    let raf = 0;

    const update = () => {
      raf = 0;
      /* Near the end of the page the tip slides down to the bottom of the
         screen, so the fork and the last dots finish drawing even though
         the page can't scroll them up to the usual tip height. */
      const vh = window.innerHeight;
      const remaining = document.documentElement.scrollHeight - (window.scrollY + vh);
      const ending = Math.min(1, Math.max(0, 1 - remaining / (vh * 0.4)));
      const tip = still.matches ? Infinity : vh * (TIP + (1 - TIP) * ending);
      /* Every measurement first, then every write: interleaved, each write
         would force the browser to lay the page out again for the next read. */
      const rails = fills.map((fill) => fill.parentElement!.getBoundingClientRect());
      const dotTops = dots.map((dot) => dot.getBoundingClientRect().top);
      const forkBoxes = forks.map((fork) => fork.getBoundingClientRect());
      fills.forEach((fill, i) => {
        const rail = rails[i];
        const drawn = Math.min(rail.height, Math.max(0, tip - rail.top));
        fill.style.transform = `scaleY(${rail.height ? drawn / rail.height : 0})`;
      });
      dots.forEach((dot, i) => {
        const on = String(dotTops[i] + 6 < tip);
        if (dot.dataset.on !== on) dot.dataset.on = on;
      });
      forks.forEach((fork, i) => {
        const box = forkBoxes[i];
        const drawn = box.height ? (tip - box.top) / box.height : 0;
        fork.style.setProperty("--p", String(Math.min(1, Math.max(0, drawn))));
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    // Listens only while the timeline is on (or near) the screen.
    let listening = false;
    const listen = (on: boolean) => {
      if (on === listening) return;
      listening = on;
      const method = on ? "addEventListener" : "removeEventListener";
      window[method]("scroll", schedule, { passive: true });
      window[method]("resize", schedule);
    };
    const view = new IntersectionObserver(
      ([entry]) => {
        listen(entry.isIntersecting);
        schedule();
      },
      { rootMargin: "50% 0px" },
    );

    update();
    view.observe(root);
    return () => {
      cancelAnimationFrame(raf);
      view.disconnect();
      listen(false);
    };
  }, []);

  return (
    <div ref={rootRef} className="flex flex-col gap-10 bg-(--band) px-5 pt-16 pb-20">
      <h2 className="font-sans text-[3.5rem] leading-none font-semibold tracking-[-0.04em] text-neutral-900">
        <TypeOnView text="Pipeline" />
      </h2>

      {PHASES.map((phase, index) => (
        <section key={phase.id} aria-labelledby={`timeline-${phase.id}`}>
          <div className="mb-4 flex flex-col gap-2">
            <div className="flex items-center gap-2.5">
              <PhaseTag index={index} />
              <h3
                id={`timeline-${phase.id}`}
                className="font-display text-2xl leading-none text-neutral-900"
              >
                {phase.name}
              </h3>
            </div>
            {phase.note && <p className="text-[13px] text-neutral-500">{phase.note}</p>}
          </div>

          <div className="relative pl-6">
            {/* Grey rail, with the blue line drawing down it. */}
            <span
              aria-hidden
              className="absolute top-0 bottom-0 left-[5px] w-0.5 rounded-full bg-neutral-200"
            >
              <span
                data-rail-fill
                className="absolute inset-0 origin-top [transform:scaleY(0)] rounded-full bg-[#0070f3]"
              />
            </span>
            <ol className="flex flex-col gap-3">
              {STEPS.filter((s) => s.phase === phase.id).map((step) => (
                <li key={step.id} className="relative">
                  {/* Level with the card's title row. */}
                  <span
                    aria-hidden
                    data-dot
                    className="absolute top-5 -left-6 size-3 rounded-full border-2 border-neutral-300 bg-white transition-colors duration-200 data-[on=true]:border-[#0070f3] data-[on=true]:bg-[#0070f3]"
                  />
                  <StepCard step={step} stops={results.stops[step.id]} />
                </li>
              ))}
            </ol>
          </div>
        </section>
      ))}

      {/* Pulled up over the gap so the fork joins the end of the last rail. */}
      <section aria-label="End states" className="-mt-10">
        <BranchFork />
        <div className="grid grid-cols-2 gap-3">
          <EndCard kind="accepted" stacked count={results.accepted} {...END_STATES.accepted} />
          <EndCard kind="rejected" stacked count={results.rejected} {...END_STATES.rejected} />
        </div>
      </section>
    </div>
  );
}
