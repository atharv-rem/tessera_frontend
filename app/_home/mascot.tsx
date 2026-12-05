"use client";

import { useEffect, useRef } from "react";

/*
 * The Star-Sprite mascot (from tessera-mascot-redesign.html): a 16x16 pixel
 * grid in separate layers. It floats and blinks, its eyes follow the pointer,
 * and a click makes it hop. Movement snaps to whole pixels at 10 frames a
 * second, so it stays crisp.
 */

/* Set per theme in globals.css, on .hero-mascot and .proof-keeper. */
const BODY = "var(--mascot-body)";
const SHADE = "var(--mascot-shade)"; // "H" cells
const EYE = "var(--mascot-eye)";

/* '#' body, 'H' highlight, '.' empty. Each layer is [first row, ...rows]. */
type Layer = [number, ...string[]];

/* Drawn back to front. */
const LAYERS = {
  footL: [9, ".##.............", "####............", ".##............."],
  footR: [9, ".............##.", "............####", ".............##."],
  earL: [3, ".##.............", "####............", ".###............"],
  earR: [3, ".............##.", "............####", "............###."],
  body: [
    2,
    ".....######.....",
    ".....######.....",
    "....########....",
    "...##########...",
    ".##############.",
    ".##############.",
    "...##########...",
    "...##########...",
    "....########....",
    ".....######.....",
    ".....######.....",
    "......HHHH......",
  ],
  crown: [1, "......HHHH......", ".....######....."],
} satisfies Record<string, Layer>;

type Part = keyof typeof LAYERS;

const EYES = { left: 5, right: 10, y: 6 };

type Cell = [x: number, y: number, h: number];

function eyeCells(type: "open" | "blink" | "happy", lookX: number, lookY: number): Cell[] {
  const { left, right, y } = EYES;
  if (type === "blink") return [[left, y + 1, 1], [right, y + 1, 1]];
  if (type === "happy") {
    return [left, right].flatMap((x): Cell[] => [[x - 1, y + 1, 1], [x, y, 1], [x + 1, y + 1, 1]]);
  }
  return [[left + lookX, y + lookY, 2], [right + lookX, y + lookY, 2]];
}

const cellsToRects = (cells: Cell[]) =>
  cells.map(([x, y, h]) => `<rect x="${x}" y="${y}" width="1" height="${h}" style="fill:${EYE}"/>`).join("");

/*
 * The held mascot's dance, one pose per beat: how far it steps aside and
 * bounces (CSS px), and the gap between a claw's fingers, which open as it
 * rises. Two bounces to the left, two in the middle, two right, two middle.
 */
const BEAT_S = 0.3;
const DANCE = [-8, 0, 8, 0].flatMap((x) => [
  { x, y: 5, claw: 3 },
  { x, y: -5, claw: 6 },
]);

/**
 * held: arms are drawn around it, so rather than float and hop it dances in
 * place, passing each pose to the .proof-keeper around it for the arms to
 * follow. It blinks, looks, and smiles when clicked.
 */
export function Mascot({ className, held = false }: { className?: string; held?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const hopUntil = useRef(0);

  useEffect(() => {
    const root = svg.current;
    if (!root) return;
    const part = (name: string) => root.querySelector<SVGGElement>(`[data-part="${name}"]`)!;
    const eyes = part("eyes");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const look = { x: 0, y: 0 };
    let drawnEyes = "";

    const onPointer = (e: PointerEvent) => {
      if (!frame) return; // off screen: no need to measure
      const box = root.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      look.x = Math.abs(dx) > 60 ? Math.sign(dx) : 0;
      look.y = Math.abs(dy) > 60 ? Math.sign(dy) : 0;
    };

    // Parts and the last pose written, so a frame only touches the DOM when a
    // whole pixel actually changes (it snaps at 10 fps, the loop runs at 60).
    const parts = { main: part("main"), crown: part("crown"), earL: part("earL"), earR: part("earR") };
    const drawn: Record<keyof typeof parts, number> = { main: NaN, crown: NaN, earL: NaN, earR: NaN };
    const move = (name: keyof typeof parts, y: number) => {
      const px = Math.round(y);
      if (drawn[name] === px) return;
      drawn[name] = px;
      parts[name].setAttribute("transform", `translate(0 ${px})`);
    };

    const keeper = held ? root.closest<HTMLElement>(".proof-keeper") : null;
    let drawnPose = "";
    const dance = (pose: (typeof DANCE)[number] | null) => {
      const key = pose ? `${pose.x},${pose.y}` : "";
      if (!keeper || key === drawnPose) return;
      drawnPose = key;
      for (const name of ["x", "y", "claw"] as const) {
        if (pose) keeper.style.setProperty(`--dance-${name}`, `${pose[name]}px`);
        else keeper.style.removeProperty(`--dance-${name}`);
      }
    };

    let frame = 0;
    let lastTick = -1;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const seconds = now / 1000;
      const tick = Math.floor(seconds * 10);
      const happy = now < hopUntil.current;
      // Nothing changes between tenths of a second, except the eyes following the pointer.
      const lookKey = tick * 9 + (look.x + 1) * 3 + (look.y + 1);
      if (lookKey === lastTick) return;
      lastTick = lookKey;
      const t = tick / 10;
      let main = 0, crown = 0, ears = 0;
      if (!still.matches && !held) {
        if (happy) {
          const hop = Math.abs(Math.sin(t * 6.5));
          main = -hop * 1.4;
          crown = -hop * 0.6;
          ears = -Math.sin(t * 13) * 0.9 - 0.4;
        } else {
          main = Math.sin(t * 2.8) * 0.6;
          crown = Math.sin(t * 2.8 - 0.4) * 0.4;
          ears = Math.sin(t * 2.8 - 0.7) * 0.6;
        }
      }
      const pose = held && !still.matches ? DANCE[Math.floor(seconds / BEAT_S) % DANCE.length] : null;
      dance(pose);
      // The crown lags the body: it lifts off on the way up.
      if (pose && pose.y < 0) crown = -1;
      const blinking = !still.matches && seconds % 3.4 > 3.24;
      const next = cellsToRects(eyeCells(happy ? "happy" : blinking ? "blink" : "open", look.x, look.y));
      if (next !== drawnEyes) eyes.innerHTML = drawnEyes = next;
      move("main", main);
      move("crown", crown);
      move("earL", ears);
      move("earR", ears);
    };

    // Runs only while on screen and the tab is visible.
    let onScreen = false;
    const run = () => {
      const want = onScreen && document.visibilityState === "visible";
      if (want && !frame) {
        lastTick = -1;
        frame = requestAnimationFrame(draw);
      } else if (!want && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const view = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      run();
    });
    view.observe(root);
    document.addEventListener("visibilitychange", run);

    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      view.disconnect();
      document.removeEventListener("visibilitychange", run);
      dance(null);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [held]);

  return (
    <button
      type="button"
      aria-label={held ? "Make the Tessera mascot smile" : "Make the Tessera mascot hop"}
      onClick={() => {
        hopUntil.current = performance.now() + 1200;
      }}
      className={`block cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-white ${className ?? ""}`}
    >
      {/* The view box ends at the sprite's lowest pixel, so it stands on whatever is below. */}
      <svg ref={svg} viewBox="-1 0 18 14" shapeRendering="crispEdges" className="block w-full overflow-visible" aria-hidden>
        <g data-part="main">
          {(Object.keys(LAYERS) as Part[]).map((name) => {
            const [top, ...rows] = LAYERS[name] as Layer;
            return (
              <g key={name} data-part={name}>
                {rows.flatMap((row, r) =>
                  [...row].map((cell, x) =>
                    cell === "." ? null : (
                      <rect key={`${x}-${r}`} x={x} y={top + r} width={1} height={1} style={{ fill: cell === "H" ? SHADE : BODY }} />
                    )
                  )
                )}
              </g>
            );
          })}
          <g data-part="eyes" />
        </g>
      </svg>
    </button>
  );
}
