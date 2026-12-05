"use client";

import { useState, type PointerEvent, type ReactNode } from "react";

/**
 * Makes a metric drawing answer the pointer. Every part of the drawing that
 * stands for something carries a `data-tip`; hovering one lifts it, dims the
 * rest (see .probe in globals.css) and names it in the read-out underneath.
 * The drawing itself stays a server-rendered SVG.
 */
export function FigureProbe({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<string | null>(null);

  const over = (e: PointerEvent<HTMLDivElement>) => {
    const part = (e.target as Element).closest?.("[data-tip]");
    const box = e.currentTarget;
    box.querySelectorAll(".is-on").forEach((el) => el !== part && el.classList.remove("is-on"));
    if (part && box.contains(part)) {
      part.classList.add("is-on");
      setTip(part.getAttribute("data-tip"));
    } else {
      setTip(null);
    }
  };

  const leave = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.querySelectorAll(".is-on").forEach((el) => el.classList.remove("is-on"));
    setTip(null);
  };

  return (
    // The drawing takes the whole frame; the read-out appears at its foot only while a part is hovered.
    <div className="probe relative size-full" onPointerOver={over} onPointerLeave={leave}>
      <div className="relative size-full">{children}</div>
      <p
        aria-live="polite"
        className={`pointer-events-none absolute inset-x-0 bottom-0 truncate px-3 text-center font-mono text-[11px] leading-5 text-neutral-500 transition-opacity duration-200 ${tip ? "opacity-100" : "opacity-0"}`}
      >
        {tip ?? ""}
      </p>
    </div>
  );
}
