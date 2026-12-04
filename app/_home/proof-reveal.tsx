"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Holds a drawing's solids back until it scrolls into view, then lets them drop
 * into place (see .proof-art in globals.css). Without script they simply show.
 */
export function ProofReveal({ children, className, as: Tag = "span" }: { children: ReactNode; className?: string; as?: "span" | "div" }) {
  const box = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.wait = "";
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        delete el.dataset.wait;
        seen.disconnect();
      },
      { threshold: 0.4 },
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
