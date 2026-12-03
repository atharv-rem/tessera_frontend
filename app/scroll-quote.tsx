"use client";

import { useEffect, useRef } from "react";

/* The words light up from when the section's top is START of the way down
   the screen until it has scrolled SPAN screens further. The section is only
   120svh tall, so most of the highlighting happens while it scrolls into
   view, and the finished quote stays pinned briefly before moving on. */
const START = 0.6;
const SPAN = 0.75;

/**
 * A quote that stays pinned while the reader scrolls through its section,
 * highlighting one word at a time. Scroll position is written to a single
 * CSS variable, so scrolling never re-renders React.
 */
export default function ScrollQuote({ text }: { text: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = (START * vh - rect.top) / (SPAN * vh);
      section.style.setProperty(
        "--progress",
        String(Math.min(1, Math.max(0, progress))),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="page-column relative mx-auto h-[120svh] w-full max-w-[1340px] bg-white"
    >
      <div className="sticky top-0 flex h-svh items-center justify-center px-6">
        <blockquote className="max-w-5xl text-center font-display text-[clamp(1.75rem,4.2vw,3.75rem)] leading-[1.08] tracking-[-0.01em] text-neutral-700">
          <p>
            {words.map((word, index) => (
              <span key={index}>
                {/* Fades from faint to full as --progress passes this word. */}
                <span
                  className="transition-opacity duration-100 ease-linear motion-reduce:opacity-100!"
                  style={{
                    opacity: `clamp(0.15, calc(var(--progress, 0) * ${words.length} - ${index}), 1)`,
                  }}
                >
                  {index === 0 ? "“" : ""}
                  {word}
                  {index === words.length - 1 ? "”" : ""}
                </span>{" "}
              </span>
            ))}
          </p>
        </blockquote>
      </div>
    </section>
  );
}
