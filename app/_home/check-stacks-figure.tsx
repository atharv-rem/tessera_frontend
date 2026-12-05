"use client";

import { useEffect, useRef, useState } from "react";
import figure from "./hairline/check-stacks";
import HL from "./hairline/kernel";

/** How often the idle demo plays while the figure is on screen and untouched. */
const DEMO_FIRST_MS = 500;
const DEMO_EVERY_MS = 7500;

/**
 * The self-repair figure (in the evidence bento's "Repaired themselves" card): mounts the Hairline drawing (./hairline) into a bare
 * stage, with its read-out below. It has no box of its own; the plates are
 * filled with the section's background (see .check-stacks in globals.css).
 */
export function CheckStacksFigure({ tasks, className = "mx-auto w-full max-w-[680px]" }: { tasks: [id: string, plate: number][]; className?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState("rest");

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    HL.inject(document);
    el.setAttribute("data-hairline", figure.name);
    const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, el);
    let text = "rest";
    const handle = figure.mount(
      {
        stage: el,
        svg,
        read: {
          get textContent() {
            return text;
          },
          set textContent(value: string) {
            text = value;
            setRead(value);
          },
        },
      },
      figure.stagger,
      tasks,
    );

    // Figures never play themselves; the page asks, only while this one is in view.
    let first = 0;
    let every = 0;
    const stop = () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
    const seen = new IntersectionObserver(
      ([entry]) => {
        stop();
        if (!entry.isIntersecting) return;
        const play = () => {
          if (!el.matches(":hover")) handle.demo();
        };
        first = window.setTimeout(play, DEMO_FIRST_MS);
        every = window.setInterval(play, DEMO_EVERY_MS);
      },
      { threshold: 0.35 },
    );
    seen.observe(el);

    return () => {
      stop();
      seen.disconnect();
      handle.destroy();
      svg.remove();
    };
  }, [tasks]);

  return (
    <figure className={`check-stacks ${className}`}>
      {/* The drawing sits in the middle of its frame: trim the empty bands above and below. */}
      <div ref={stage} role="img" aria-label={figure.means} className="-mt-[7%] -mb-[17%]" />
      <figcaption aria-live="polite" className={`relative h-5 text-center font-mono text-[13px] leading-5 text-neutral-500 transition-opacity duration-200 ${read === "rest" ? "opacity-0" : "opacity-100"}`}>
        {read === "rest" ? "" : read}
      </figcaption>
    </figure>
  );
}
