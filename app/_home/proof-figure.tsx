"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useDarkMode } from "../dashboard/_components/theme";

/** The card surface in each theme (bg-white, flipped to oklch(14.5% 0 0) in .home dark mode), as the figure's plate. */
const PLATE = "ffffff,0a0a0a";
/** The mascot's body colour in each theme (--mascot-body in globals.css): light blue by day, deep blue at night. */
const BLUE = { light: "#7cc6fa", dark: "#1d5ef7" } as const;

/**
 * One headline result's figure: a Linejig line drawing served from public/figures (see public/figures/shared.js).
 * The frame loads with the page and opens already built (intro=none), so it is there when scrolled to. It follows the
 * dark-mode toggle (its colour is the mascot's: light blue by day, deep blue at night), and a click on it that misses the figure's hero part opens the card's page, as the card would.
 */
export function ProofFigure({ id, href, title, className }: { id: string; href: string; title: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const ready = useRef(false);
  const near = useRef(false);
  const [src, setSrc] = useState<string | null>(null);
  const dark = useDarkMode();
  const theme = dark ? "dark" : "light";
  const router = useRouter();

  useEffect(() => {
    // Read from the page itself: during hydration useDarkMode still says light.
    const now = document.documentElement.classList.contains("dark") ? "dark" : "light";
    const q = new URLSearchParams({ f: id, embed: "1", intro: "none", theme: now, plate: PLATE, brand: BLUE[now].slice(1) });
    setSrc(`/figures/index.html?${q}`);
  }, [id]);

  useEffect(() => {
    const paint = () => {
      const send = (m: object) => frame.current?.contentWindow?.postMessage(m, location.origin);
      send({ type: "theme", value: theme });
      send({ type: "brand", value: BLUE[theme] });
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "ready") {
        ready.current = true;
        paint();
      }
      // Drawn once while off screen: stop there until the card comes near.
      if (e.data?.type === "drawn" && !near.current) frame.current?.contentWindow?.postMessage({ type: "pause" }, location.origin);
      if (e.data?.type === "tessera:open") router.push(href);
    };
    addEventListener("message", onMessage);
    if (ready.current) paint();
    return () => removeEventListener("message", onMessage);
  }, [href, router, theme]);

  // The figures idle in a loop, so each one stops drawing while its card is off screen.
  useEffect(() => {
    const el = box.current;
    if (!el || !src) return;
    const shown = new IntersectionObserver(
      ([entry]) => {
        near.current = entry.isIntersecting;
        frame.current?.contentWindow?.postMessage({ type: entry.isIntersecting ? "resume" : "pause" }, location.origin);
      },
      { rootMargin: "200px" },
    );
    shown.observe(el);
    return () => shown.disconnect();
  }, [src]);

  return (
    <div ref={box} className={className}>
      {src && <iframe ref={frame} src={src} title={title} tabIndex={-1} className="block size-full border-0 bg-transparent" />}
    </div>
  );
}
