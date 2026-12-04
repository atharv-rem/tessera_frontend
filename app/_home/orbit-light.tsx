"use client";

import { useEffect, useRef } from "react";

const ARRIVE_MS = 3200; // the flow in when the box is reached
const LAP_MS = 11000; // one trip round the box while the pointer rests on it
const LAP_SCROLL = 2400; // one trip round the box per this many px scrolled
const FOLLOW_MS = 260; // how softly the light catches up while being moved
const SETTLE_MS = 650; // and while drifting back to its corner
const STILL_AFTER = 220; // no scrolling for this long counts as stopped
const TIGHT = 0.7; // the light's size while it flows in, so that it reads as travelling

/** Where a fraction of the way round the edge falls, clockwise from top left, in percent. */
function onEdge(lap: number, w: number, h: number): [number, number] {
  let d = (((lap % 1) + 1) % 1) * 2 * (w + h);
  if (d < w) return [(d / w) * 100, 0];
  d -= w;
  if (d < h) return [100, (d / h) * 100];
  d -= h;
  if (d < w) return [100 - (d / w) * 100, 100];
  return [0, 100 - ((d - w) / h) * 100];
}

const easeInOut = (p: number) => (1 - Math.cos(Math.PI * p)) / 2;

/**
 * Moves the two lights of its parent box (see .claims-box in globals.css), one
 * always opposite the other. On arrival each flows along the edges to its corner,
 * top left and bottom right; the pointer and scrolling push them round, and left
 * alone they carry on to the nearer pair of those corners and rest there.
 */
export function OrbitLight() {
  const mark = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = mark.current?.parentElement;
    if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A whole number of half laps is the resting pose: lights top left and bottom right.
    let lap = 0;
    let target = 0;
    let way = 1;
    let frame = 0;
    let last = 0;
    let arrived = 0; // when the flow in began, while it is running
    let waiting = true; // for the box to be reached
    let hover = false;
    let seen = false;
    let scrolledAt = -Infinity;
    let scrolled = window.scrollY;

    const spread = (n: number) => box.style.setProperty("--spread", n.toFixed(3));
    const paint = () => {
      const [x, y] = onEdge(lap, box.offsetWidth, box.offsetHeight);
      box.style.setProperty("--ax", `${x.toFixed(2)}%`);
      box.style.setProperty("--ay", `${y.toFixed(2)}%`);
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      let moving = true;
      if (arrived) {
        const p = Math.min(Math.max(now - arrived, 0) / ARRIVE_MS, 1);
        lap = target = -0.5 * (1 - easeInOut(p));
        // opens out to its full size as it reaches the corner
        spread(TIGHT + (1 - TIGHT) * easeInOut(Math.max(p - 0.6, 0) / 0.4));
        if (p === 1) arrived = 0;
      } else {
        if (hover) {
          target += dt / LAP_MS;
          way = 1;
        }
        moving = hover || now - scrolledAt < STILL_AFTER;
        if (!moving) target = (way > 0 ? Math.ceil(target * 2 - 0.04) : Math.floor(target * 2 + 0.04)) / 2;
        lap += (target - lap) * (1 - Math.exp(-dt / (moving ? FOLLOW_MS : SETTLE_MS)));
        if (!moving && Math.abs(target - lap) < 0.0005) lap = target;
      }
      paint();
      if (arrived || moving || lap !== target) frame = requestAnimationFrame(tick);
      else frame = last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hover = true;
      wake();
    };
    const leave = () => {
      hover = false;
    };
    const scroll = () => {
      const moved = window.scrollY - scrolled;
      scrolled = window.scrollY;
      if (!seen || waiting || arrived || !moved) return;
      target += moved / LAP_SCROLL;
      way = Math.sign(moved);
      scrolledAt = performance.now();
      wake();
    };

    // Flows in each time the box is reached, once it has been fully out of view.
    const view = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting;
        if (!seen) {
          cancelAnimationFrame(frame);
          frame = last = arrived = 0;
          waiting = true;
          lap = target = -0.5;
          spread(TIGHT);
          paint();
        } else if (waiting && entry.intersectionRatio >= 0.55) {
          waiting = false;
          arrived = performance.now();
          wake();
        }
      },
      { threshold: [0, 0.55] },
    );
    view.observe(box);
    box.addEventListener("pointerenter", enter);
    box.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", scroll, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
      box.removeEventListener("pointerenter", enter);
      box.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", scroll);
    };
  }, []);

  return <span ref={mark} hidden />;
}
