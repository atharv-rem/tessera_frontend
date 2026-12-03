/*
 * The drawings above the headline results: isometric line figures, one solid for each
 * thing counted, made with the same geometry as the self-repair figure. Server
 * component: the engine's projection functions need no browser.
 */
import type { CSSProperties } from "react";
import HL from "./hairline/kernel";
import type { Tile } from "./home-data";

type Point = [x: number, y: number];

type Block = {
  /** Centre of the footprint on the ground. */
  x: number;
  y: number;
  /** Footprint side and height. */
  w: number;
  h: number;
  /** passed: dark cap. failed: dashed outline. plain: outline only. */
  kind: "passed" | "failed" | "plain";
  title?: string;
  /** A check mark on the cap. */
  tick?: boolean;
};

const camera = HL.Cam(45, 0.5, 1);
const P: (x: number, y: number, z: number) => Point = HL.proj(camera);
const front = HL.facing(camera);

/** A check mark lying on a cap, as ground offsets that read upright on screen. */
const TICK: Point[] = [
  [-3, 3],
  [2.5, 3.5],
  [-0.5, -6],
];

/** A square field: a dark cap on each solid that passed, a dashed outline on each that did not. */
function square(tiles: Tile[], columns: number, step: number, w: number, tall: number, flat: number): Block[] {
  return tiles.map((t, i) => ({
    x: (i % columns) * step,
    y: Math.floor(i / columns) * step,
    w,
    h: t.ok ? tall : flat,
    kind: t.ok ? "passed" : "failed",
    title: t.title,
  }));
}

/** A level row on screen: along the ground's other diagonal. */
const along = (i: number, gap: number, depth = 0): { x: number; y: number } => ({ x: i * gap + depth, y: -i * gap + depth });

function blocksFor(key: string, tiles: Tile[]): Block[] {
  switch (key) {
    case "accepted":
      return square(tiles, 3, 33, 23, 14, 6);
    case "mutants":
      // All one height, so the uncaught bug is not hidden behind its neighbours.
      return square(tiles, 6, 16, 12.5, 5, 5);
    case "harbor":
      // Each task twice: flat in front (no answer scores 0.0), full height behind (the reference answer scores 1.0).
      return tiles.flatMap((t, i): Block[] => [
        { ...along(i, 24, -13), w: 19, h: t.ok ? 38 : 3, kind: t.ok ? "passed" : "failed", title: t.title },
        { ...along(i, 24, 13), w: 19, h: 3, kind: "plain", title: t.title },
      ]);
    default:
      return tiles.map((t, i) => ({ ...along(i, 25), w: 24, h: 20, kind: t.ok ? "passed" : "failed", title: t.title, tick: t.ok }));
  }
}

export function ProofArt({ id, tiles, className }: { id: string; tiles: Tile[]; className?: string }) {
  // Back to front, so a nearer solid covers a farther one.
  const blocks = blocksFor(id, tiles).sort((a, b) => a.x + a.y - (b.x + b.y));

  const corners = blocks.flatMap((b) =>
    [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [P(b.x + (i * b.w) / 2, b.y + (j * b.w) / 2, 0), P(b.x + (i * b.w) / 2, b.y + (j * b.w) / 2, b.h)])),
  );
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
  const viewBox = `${minX - 6} ${minY - 10} ${Math.max(...xs) - minX + 12} ${Math.max(...ys) - minY + 16}`;
  // The whole cascade takes about the same time however many solids there are.
  const step = `${Math.round(480 / blocks.length)}ms`;

  return (
    <svg aria-hidden viewBox={viewBox} preserveAspectRatio="xMidYMax meet" className={className} style={{ "--step": step } as CSSProperties}>
      {blocks.map((b, i) => {
        const [ring, inner] = HL.rings(b.x - b.w / 2, b.y - b.w / 2, b.x + b.w / 2, b.y + b.w / 2, b.w * 0.2, b.w * 0.13);
        const solid = HL.prism(P, front, ring, inner, 0, b.h);
        const outline = b.kind === "failed" ? "fill-white stroke-neutral-600 [stroke-dasharray:3_3]" : "fill-white stroke-neutral-500";
        return (
          <g key={i} className={`proof-block ${b.kind === "passed" ? "proof-passed" : ""}`} style={{ "--i": i } as CSSProperties}>
            {b.title && <title>{b.title}</title>}
            <path d={solid.sil} className={outline} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            {b.kind === "passed" ? (
              <path d={HL.poly(HL.ringAt(P, inner, b.h))} className="fill-neutral-900" />
            ) : (
              <path d={solid.crease} className="fill-none stroke-neutral-300" vectorEffect="non-scaling-stroke" />
            )}
            {b.tick && (
              <path
                d={HL.open(TICK.map(([dx, dy]) => P(b.x + dx, b.y + dy, b.h)))}
                className="fill-none stroke-white"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
