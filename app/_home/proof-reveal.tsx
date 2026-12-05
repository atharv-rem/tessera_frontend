"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Marks a block with data-wait until it scrolls into view, so its CSS can hold
 * an entrance back until then (see .proof-keeper and .b-reveal in
 * globals.css). Without script it simply shows.
 */
export function ProofReveal({ children, className, as: Tag = "span" }: { children: ReactNode; className?: string; as?: "span" | "div" }) {
  const box = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.wait = "";
    const seen = new IntersectionObserver(
      ([entry]) => {
        // Mostly in view, or, for a block taller than the screen, filling a good part of it.
        const enough = entry.intersectionRatio >= 0.4 || entry.intersectionRect.height >= window.innerHeight * 0.4;
        if (!entry.isIntersecting || !enough) return;
        delete el.dataset.wait;
        seen.disconnect();
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4] },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  return (
    <Tag
      ref={(el: HTMLElement | null) => {
        box.current = el;
      }}
      className={`proof-art ${className ?? ""}`}
    >
      {children}
    </Tag>
  );
}
