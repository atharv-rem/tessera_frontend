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

/** held: it stays put, so arms drawn around it stay joined; it still blinks and looks, and smiles when first seen. */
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

    const move = (name: string, y: number) => part(name).setAttribute("transform", `translate(0 ${Math.round(y)})`);

    const onPointer = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      look.x = Math.abs(dx) > 60 ? Math.sign(dx) : 0;
      look.y = Math.abs(dy) > 60 ? Math.sign(dy) : 0;
    };

    let frame = 0;
    const draw = (now: number) => {
      const seconds = now / 1000;
      const t = Math.floor(seconds * 10) / 10;
      const happy = now < hopUntil.current;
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
      const blinking = !still.matches && seconds % 3.4 > 3.24;
      const next = cellsToRects(eyeCells(happy ? "happy" : blinking ? "blink" : "open", look.x, look.y));
      if (next !== drawnEyes) eyes.innerHTML = drawnEyes = next;
      move("main", main);
      move("crown", crown);
      move("earL", ears);
      move("earR", ears);
      frame = requestAnimationFrame(draw);
    };

    // Held, it can't hop to say hello: it smiles once its arms are out.
    let greet = 0;
    const seen = held
      ? new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            seen?.disconnect();
            greet = window.setTimeout(() => {
              hopUntil.current = performance.now() + 1800;
            }, 900);
          },
          { threshold: 0.6 },
        )
      : null;
    seen?.observe(root);

    window.addEventListener("pointermove", onPointer, { passive: true });
    frame = requestAnimationFrame(draw);
    return () => {
      seen?.disconnect();
      window.clearTimeout(greet);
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
