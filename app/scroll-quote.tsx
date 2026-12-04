"use client";

import { type CSSProperties, useEffect, useRef } from "react";

/* The sentences light up from when the top of the section is START of the way
   down the screen until HOLD screens before the quote unpins, so the whole of it
   is read lit before the page moves on. */
const START = 0.35;
const HOLD = 0.25;

/**
 * A full-screen quote that stays pinned while the page scrolls and highlights
 * one sentence at a time. Scroll position is written to a single CSS variable,
 * so scrolling never re-renders React.
 */
export default function ScrollQuote({ text }: { text: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const sentences = text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()) ?? [text];

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      // The section is taller than the screen by the distance the quote stays pinned.
      const distance = START * vh + rect.height - vh - HOLD * vh;
      const progress = (START * vh - rect.top) / distance;
      section.style.setProperty(
        "--progress",
        String(Math.min(1, Math.max(0, progress))),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // Listens only while the quote is on (or near) the screen.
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
        schedule(); // settle on 0 or 1 when it leaves
      },
      { rootMargin: "50% 0px" },
    );

    update();
    view.observe(section);
    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
      listen(false);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      // One screen, plus 60% of a screen of scrolling for each sentence. z-10 covers the foot of the hero's window.
      className="relative z-10 h-[var(--height)] w-full border-b border-neutral-200 bg-white motion-reduce:h-auto"
      style={{ "--height": `${100 + sentences.length * 60}svh` } as CSSProperties}
    >
      <div className="sticky top-0 flex h-svh items-center justify-center px-6 motion-reduce:static">
        <blockquote className="max-w-5xl text-center font-display text-[clamp(1.75rem,4.2vw,3.75rem)] leading-[1.08] tracking-[-0.01em] text-neutral-700">
          <p>
            {sentences.map((sentence, index) => (
              <span key={index}>
                {/* Each sentence has an equal share of the scroll, and is fully lit halfway through it. */}
                <span
                  className="transition-opacity duration-150 ease-linear motion-reduce:opacity-100!"
                  style={{
                    opacity: `clamp(0.15, calc((var(--progress, 0) * ${sentences.length} - ${index}) * 2), 1)`,
                  }}
                >
                  {index === 0 ? "“" : ""}
                  {sentence}
                  {index === sentences.length - 1 ? "”" : ""}
                </span>{" "}
              </span>
            ))}
          </p>
        </blockquote>
      </div>
    </section>
  );
}
