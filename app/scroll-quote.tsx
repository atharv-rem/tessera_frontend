"use client";

import { useEffect, useRef } from "react";

/* The words light up while the quote climbs the screen: from when the top of
   its section is START of the way down until it has risen SPAN screens more. */
const START = 0.85;
const SPAN = 0.5;

/**
 * A quote that highlights one word at a time as the reader scrolls past it.
 * Scroll position is written to a single CSS variable, so scrolling never
 * re-renders React.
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
      className="w-full border-b border-neutral-200 bg-white px-6 py-20 sm:py-28"
    >
      <div className="flex justify-center">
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
