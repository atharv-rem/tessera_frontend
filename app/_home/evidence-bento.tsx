/*
 * The evidence bento under the headline results: seven figures from the run,
 * each with a small isometric line drawing made from its own data. Server
 * component; the drawings are plain SVG, animated by CSS (.bento-box in
 * globals.css) once ProofReveal sees the card.
 */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CheckStacksFigure } from "./check-stacks-figure";
import { FigureProbe } from "./figure-probe";
import { evidenceBento, type EvidenceBento } from "./home-data";
import { accent, at, C, edge, ground, iso, line, mono, pts, S } from "./iso";
import { ProofReveal } from "./proof-reveal";

/** Arc components read their tokens from .arc; keep the site's typefaces inside them. */
const arcFonts = {
  "--font-display": "var(--font-cal-sans), sans-serif",
  "--font-body": "var(--font-figtree), sans-serif",
} as CSSProperties;

/* ---------------------------------------------------------- the figures */

/** Every planted bug as a point of a lattice; the caught ones are filled, the one that got away glows. */
function MutantLattice({ points }: { points: EvidenceBento["mutants"]["points"] }) {
  const nx = 3;
  const ny = 3;
  const nz = Math.max(1, Math.ceil(points.length / (nx * ny)));
  const s = 58;
  const zs = 74;
  const cells = points.map((p, i) => {
    const x = i % nx;
    const y = Math.floor(i / nx) % ny;
    const z = nz - 1 - Math.floor(i / (nx * ny));
    return { ...p, i, x, y, z, at: iso(x * s, y * s, z * zs) };
  });
  const find = (x: number, y: number, z: number) => cells.find((c) => c.x === x && c.y === y && c.z === z);
  const links = cells.flatMap((c) =>
    [find(c.x + 1, c.y, c.z), find(c.x, c.y + 1, c.z), find(c.x, c.y, c.z + 1)]
      .filter((n) => n !== undefined)
      .map((n) => [c.at, n.at] as const),
  );
  const xs = cells.map((c) => c.at[0]);
  const ys = cells.map((c) => c.at[1]);
  const pad = 26;
  /* Room for the "survived" label on the right, matched on the left so the lattice sits in the middle. */
  const label = 70;
  const box = [Math.min(...xs) - pad - label, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + (pad + label) * 2, Math.max(...ys) - Math.min(...ys) + pad * 2];
  const order = [...cells].sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
  const escaped = cells.filter((c) => !c.ok);

  return (
    <svg viewBox={box.join(" ")} className="size-full" preserveAspectRatio="xMidYMid meet">
      {links.map(([a, b], k) => (
        <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={`${line} stroke-[0.8]`} />
      ))}
      {order.map((c) =>
        c.ok ? (
          <rect key={c.i} x={c.at[0] - 3.5} y={c.at[1] - 3.5} width={7} height={7} style={at(c.i)} className="b-pop fill-neutral-900" data-tip={c.title} />
        ) : (
          <g key={c.i} style={at(c.i)} className="b-pop" data-tip={c.title}>
            <circle cx={c.at[0]} cy={c.at[1]} r={10} className="b-pulse fill-(--b-soft) stroke-(--b-ink)" />
            <rect x={c.at[0] - 4.5} y={c.at[1] - 4.5} width={9} height={9} className={accent} />
          </g>
        ),
      )}
      {escaped.slice(0, 1).map((c) => (
        <g key="tag" className="b-pop" style={at(points.length)}>
          <polyline points={pts([c.at, [c.at[0] + 22, c.at[1] - 22], [c.at[0] + 34, c.at[1] - 22]])} className="fill-none stroke-(--b-ink) [stroke-dasharray:2_3]" />
          <text x={c.at[0] + 38} y={c.at[1] - 18.5} className="fill-(--b-ink) font-mono text-[10px]">
            survived
          </text>
        </g>
      ))}
    </svg>
  );
}

/** One coin per five cents, stacked by the model that spent them. */
function CoinStacks({ models }: { models: EvidenceBento["cost"]["models"] }) {
  const rx = 30;
  const ry = 15;
  const h = 6;
  const base = 150;
  const gap = 118;
  const first = 170 - ((models.length - 1) * gap) / 2;
  let n = 0;
  return (
    <svg viewBox="0 0 340 210" className="size-full">
      {models.map((m, k) => {
        const cx = first + k * gap;
        const coins = Math.max(1, Math.round(m.usd / 0.05));
        return (
          <g key={m.model} data-tip={`${m.model} · $${m.usd.toFixed(3)}`}>
            <ellipse cx={cx} cy={base + h} rx={rx + 14} ry={ry + 7} className="fill-none stroke-neutral-300 [stroke-dasharray:2_3]" />
            {Array.from({ length: coins }, (_, c) => {
              const y = base - c * h;
              const top = c === coins - 1;
              return (
                <g key={c} style={at(n++)} className="b-pop">
                  <path d={`M${cx - rx},${y} v${h} a${rx},${ry} 0 0 0 ${rx * 2},0 v${-h}`} className={edge} strokeWidth={0.9} />
                  <ellipse cx={cx} cy={y} rx={rx} ry={ry} className={top ? accent : edge} strokeWidth={0.9} />
                </g>
              );
            })}
            <text x={cx} y={base - coins * h - 22} textAnchor="middle" className="b-pop fill-neutral-900 font-mono text-[11px]" style={at(n)}>
              ${m.usd.toFixed(2)}
            </text>
            <text x={cx} y={base + 40} textAnchor="middle" className={mono}>
              {m.model}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A clock face lying on the ground, swept round to the run's length. */
function WallClock({ seconds }: { seconds: number }) {
  const r = 74;
  const frac = Math.min(seconds / 3600, 0.999);
  const angle = frac * Math.PI * 2;
  const end = [r * Math.sin(angle), -r * Math.cos(angle)];
  const arc = `M0,0 L0,${-r} A${r},${r} 0 ${frac > 0.5 ? 1 : 0} 1 ${end[0].toFixed(1)},${end[1].toFixed(1)} Z`;
  const plane = (dy = 0) => `matrix(${C} ${S} ${-C} ${S} 170 ${118 + dy})`;
  const tip = [170 + (end[0] - end[1]) * C * 0.8, 118 + (end[0] + end[1]) * S * 0.8];
  const label = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
  return (
    <svg viewBox="0 0 340 210" className="size-full">
      <g data-tip={`${label} from start to finish`}>
      <g transform={plane(9)}>
        <circle r={r} className="fill-neutral-100 stroke-neutral-400" strokeWidth={0.9} />
      </g>
      <g transform={plane()}>
        <circle r={r} className={edge} strokeWidth={0.9} />
        <path d={arc} pathLength={1} className="b-sweep fill-(--b-soft) stroke-(--b-ink)" strokeWidth={1} />
        {Array.from({ length: 60 }, (_, t) => {
          const a = (t / 60) * Math.PI * 2;
          const inner = t % 5 === 0 ? r - 10 : r - 5;
          return (
            <line
              key={t}
              x1={inner * Math.sin(a)}
              y1={-inner * Math.cos(a)}
              x2={(r - 2) * Math.sin(a)}
              y2={-(r - 2) * Math.cos(a)}
              className={t % 5 === 0 ? "stroke-neutral-500" : "stroke-neutral-300"}
              strokeWidth={0.8}
            />
          );
        })}
        <line x1={0} y1={0} x2={end[0] * 0.8} y2={end[1] * 0.8} className="stroke-neutral-900" strokeWidth={2} strokeLinecap="round" />
        <circle r={3.5} className="fill-neutral-900" />
      </g>
      </g>
      <polyline points={pts([[tip[0], tip[1]], [tip[0], 36], [tip[0] + 14, 36]])} className="b-pop fill-none stroke-(--b-ink) [stroke-dasharray:2_3]" style={at(4)} />
      <g className="b-pop" style={at(6)}>
        <rect x={tip[0] + 14} y={24} width={66} height={24} rx={4} className="fill-white stroke-(--b-ink) [stroke-dasharray:2_2]" />
        <text x={tip[0] + 47} y={40} textAnchor="middle" className="fill-neutral-900 font-mono text-[12px]">
          {label}
        </text>
      </g>
    </svg>
  );
}

/** One small cube per claim; its top is lit when the evidence agrees. */
function ClaimCubes({ claims }: { claims: EvidenceBento["claims"] }) {
  const cols = Math.ceil(Math.sqrt(claims.length * 1.4));
  const s = 16;
  const step = 25;
  const cells = claims.map((c, i) => ({ ...c, i, gx: i % cols, gy: Math.floor(i / cols) }));
  const order = [...cells].sort((a, b) => a.gx + a.gy - (b.gx + b.gy));
  const rows = Math.ceil(claims.length / cols);
  const ox = 165 + ((rows - cols) * step * C) / 2;
  const oy = 95 - ((cols + rows) * step * S) / 2 + s / 2;
  return (
    <svg viewBox="0 0 330 190" className="size-full">
      {order.map((c) => {
        const x = c.gx * step;
        const y = c.gy * step;
        const p = (dx: number, dy: number, dz: number) => {
          const [px, py] = iso(x + dx, y + dy, dz);
          return [px + ox, py + oy] as [number, number];
        };
        const top = [p(0, 0, s), p(s, 0, s), p(s, s, s), p(0, s, s)];
        const left = [p(0, s, s), p(s, s, s), p(s, s, 0), p(0, s, 0)];
        const right = [p(s, 0, s), p(s, s, s), p(s, s, 0), p(s, 0, 0)];
        return (
          <g key={c.id} style={at(c.i)} className="b-drop" data-tip={`${c.claim} · ${c.ok ? "matches" : "mismatch"}`}>
            <polygon points={pts(left)} className="fill-neutral-100 stroke-neutral-500" strokeWidth={0.8} strokeLinejoin="round" />
            <polygon points={pts(right)} className="fill-white stroke-neutral-500" strokeWidth={0.8} strokeLinejoin="round" />
            <polygon
              points={pts(top)}
              className={c.ok ? accent : "fill-red-200 stroke-red-700"}
              strokeWidth={0.8}
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The accepted tasks as rows on the ground, each tagged with how the blind solver did. */
function BlindRows({ tasks }: { tasks: EvidenceBento["blind"]["tasks"] }) {
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  /* Along each row: the id, the title, then the tag. Rows step toward the viewer. */
  const ID = 30;
  const TITLE = 20;
  const TAG = ID + TITLE * 6.7 + 8;
  const ROW = 28;
  const run = TAG + 50 + (tasks.length - 1) * ROW;
  const x0 = (340 - run * C) / 2;
  const y0 = 100 + ((TAG + 50) * S - (tasks.length - 1) * ROW * S) / 2;
  return (
    <svg viewBox="0 0 340 210" className="size-full">
      {tasks.map((t, i) => {
        const tag = !t.solved ? "unsolved" : t.attempts === 1 ? "1st try" : `try ${t.attempts}`;
        const good = t.solved && t.attempts === 1;
        return (
          // The hover and entrance classes sit on a group of their own: they set transform-box and
          // transform-origin, which would move the angled plane if they shared its transform.
          <g key={t.short} className="b-pop" style={at(i)} data-tip={`${t.short} · ${t.title}`}>
            <g transform={ground(x0 + i * ROW * C, y0 + i * ROW * S)}>
            <text x={0} y={0} className="fill-neutral-400 font-mono text-[10px]">
              #{t.short.replace("task_", "")}
            </text>
            <text x={ID} y={0} className="fill-neutral-900 font-mono text-[11px]">
              {cut(t.title.toLowerCase(), TITLE)}
            </text>
            <rect x={TAG} y={-12} width={50} height={17} rx={3} className={good ? "fill-(--b-soft) stroke-(--b-ink)" : "fill-red-100 stroke-red-700"} strokeWidth={0.6} />
            <text x={TAG + 25} y={0} textAnchor="middle" className={`font-mono text-[10px] ${good ? "fill-(--b-ink)" : "fill-red-700"}`}>
              {tag}
            </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** A guard panel standing across a track, one tile per task on the way to it. */
function GuardPanel({ tasks, names, tests, ok }: { tasks: number; names: string[]; tests: number; ok: boolean }) {
  /* Where the track meets the panel's foot. The panel stands across the track, 90 wide and 96 tall. */
  const base: [number, number] = [232, 142];
  const W = 90;
  const H = 96;
  const step = 22;
  const along = (k: number): [number, number] => [base[0] - k * step * C, base[1] + k * step * S];
  const tiles = Array.from({ length: tasks }, (_, i) => along(tasks - i));
  const foot = [base[0] - (W / 2) * C, base[1] - (W / 2) * S];
  return (
    <svg viewBox="0 0 340 210" className="size-full">
      <polyline points={pts([along(tasks + 1), base])} className="b-march fill-none stroke-(--b-ink) [stroke-dasharray:1.5_4]" />
      {tiles.map(([x, y], i) => (
        <polygon
          key={i}
          points={pts([[x, y - 6], [x + 10, y], [x, y + 6], [x - 10, y]])}
          className={`b-pop ${ok ? accent : "fill-red-200 stroke-red-700"}`}
          strokeWidth={0.8}
          style={at(i)}
          data-tip={`${names[i] ?? `task ${i + 1}`} · ${tests.toLocaleString("en-US")} existing tests pass`}
        />
      ))}
      <g className="b-lift" data-tip={`Click's own suite · ${tests.toLocaleString("en-US")} tests`}>
        <g transform={`matrix(${C} ${S} 0 1 ${foot[0]} ${foot[1]})`}>
          <rect x={0} y={-H} width={W} height={H} className="fill-(--b-soft) stroke-(--b-ink) [stroke-dasharray:5_4]" strokeWidth={1} />
        </g>
        <g transform={`translate(${base[0]} ${base[1] - H / 2})`}>
          <path d="M0,-16 L13,-11 L13,0 C13,9 7,14 0,17 C-7,14 -13,9 -13,0 L-13,-11 Z" className="fill-white stroke-(--b-ink)" strokeWidth={1.4} strokeLinejoin="round" />
          {ok ? (
            <path d="M-5,0 L-1,4 L6,-4" className="fill-none stroke-(--b-ink)" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d="M-4,-4 L4,4 M4,-4 L-4,4" className="fill-none stroke-red-700" strokeWidth={1.6} strokeLinecap="round" />
          )}
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------ the cards */

/** A figure as written ("35 / 36"), set like the headline cards: the count, then its total in smaller type ("of 36"). */
function Figure({ value }: { value: string }) {
  const [count, total] = value.split(/\s*\/\s*/);
  return (
    <span className="flex items-baseline font-sans tracking-[-0.035em] text-[clamp(2.5rem,3.6vw,3.25rem)] leading-none whitespace-nowrap text-neutral-900">
      <span className="font-semibold">{count}</span>
      {total && <span className="ms-2 text-[0.55em]">of {total}</span>}
    </span>
  );
}

type Card = {
  key: string;
  href: string;
  value: string;
  title: string;
  body: string;
  ok: boolean;
  art: ReactNode;
  /** The figure the drawing stands for, for screen readers. */
  means: string;
  place: string;
  shape?: "tall" | "wide";
  /** The button's words: what the dashboard page lets you do. */
  action: string;
  /** The drawing is a Hairline figure with its own pointer handling: centre it in its frame. */
  live?: boolean;
};

function BentoCard({ card }: { card: Card }) {
  const wide = card.shape === "wide";
  const tall = card.shape === "tall";
  return (
    <li className={card.place}>
      <div
        className={`bento-card group relative flex h-full overflow-hidden rounded-[18px] bg-white ring-1 ring-neutral-200 ring-inset [&_a:focus-visible>span]:outline-2 [&_a:focus-visible>span]:outline-offset-2 [&_a:focus-visible>span]:outline-neutral-900 ${wide ? "flex-col sm:flex-row sm:items-center" : "flex-col"}`}
      >
        <div
          role="img"
          aria-label={card.means}
          className={`bento-art relative shrink-0 ${card.live ? "flex items-center justify-center" : ""} ${tall ? "h-[360px] lg:h-auto lg:min-h-[420px] lg:flex-1" : wide ? "h-[260px] sm:h-full sm:min-h-[300px] sm:w-[52%]" : "h-[280px]"}`}
        >
          {/* Each drawing comes in when its own card is scrolled to, so a tall single column on a phone still plays. */}
          <ProofReveal as="div" className={`b-reveal size-full ${card.live ? "flex items-center justify-center" : ""}`}>
            {card.live ? card.art : <FigureProbe>{card.art}</FigureProbe>}
          </ProofReveal>
        </div>
        <div className={`flex min-w-0 flex-col px-6 pb-6 sm:px-7 sm:pb-7 ${tall ? "" : "flex-1"} ${wide ? "pt-2 sm:justify-center sm:py-7 sm:pl-2" : "pt-2"}`}>
          <Figure value={card.value} />
          <span className="mt-2 text-[15px] leading-tight font-medium text-neutral-900">
            {card.title}
            {!card.ok && <span className="ms-1.5 text-red-700 dark:text-red-300">(mismatch)</span>}
          </span>
          <span className="mt-1 max-w-[40ch] text-[13px] leading-snug text-pretty text-neutral-500">{card.body}</span>
          {/* The card's way into the dashboard: the page that holds this figure's evidence. */}
          <Link
            href={card.href}
            className={`${wide || tall ? "mt-5" : "mt-auto pt-5"} w-fit outline-none`}
          >
            <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 text-[13px] font-medium text-neutral-900 transition-colors hover:border-neutral-400 hover:bg-neutral-50">
              {card.action}
              <span aria-hidden>→</span>
            </span>
          </Link>
        </div>
      </div>
    </li>
  );
}

export function EvidenceBento() {
  const d = evidenceBento();
  const missed = d.mutants.points.filter((p) => !p.ok).length;
  const cards: Card[] = [
    {
      key: "mutants",
      href: "/dashboard/mutations",
      action: `Open the mutation explorer`,
      value: d.mutants.value,
      ok: d.mutants.ok,
      title: "Planted bugs caught",
      body: `Small bugs were planted in every reference solution and run in Docker with no internet. The generated tests caught all but ${missed === 1 ? "one" : missed}.`,
      art: <MutantLattice points={d.mutants.points} />,
      means: `${d.mutants.points.length} points, one per planted bug; ${missed} left unfilled`,
      place: "lg:col-start-1 lg:row-span-2 lg:row-start-1",
      shape: "tall",
    },
    {
      key: "cost",
      href: "/dashboard/cost",
      action: `See cost by model`,
      value: d.cost.value,
      ok: d.cost.ok,
      title: "Model cost for the whole run",
      body: `Every one of the ${d.cost.calls} AI calls is cached and its cost logged, across ${d.cost.models.length} models.`,
      art: <CoinStacks models={d.cost.models} />,
      means: d.cost.models.map((m) => `${m.model} $${m.usd.toFixed(2)}`).join(", "),
      place: "lg:col-start-2 lg:row-start-1",
    },
    {
      key: "wall",
      href: "/dashboard/timeline",
      action: `See the run timeline`,
      value: d.wall.value,
      ok: d.wall.ok,
      title: "Wall time, start to finish",
      body: "One batch, from reading the repo to the blind solve. Cheap and quick enough to run again and again.",
      art: <WallClock seconds={d.wall.seconds} />,
      means: `A clock swept to ${d.wall.value}`,
      place: "lg:col-start-3 lg:row-start-1",
    },
    {
      key: "claims",
      href: "/dashboard/claims",
      action: `View all ${d.total} checks`,
      value: `${d.matched} / ${d.total}`,
      ok: d.matched === d.total,
      title: "Verified on build",
      body: "Every headline number in the README is worked out again from the evidence files on each build, and flagged if it drifts.",
      art: <ClaimCubes claims={d.claims} />,
      means: `${d.total} cubes, one per claim, ${d.matched} lit`,
      place: "sm:col-span-2 lg:col-start-2 lg:row-start-2",
      shape: "wide",
    },
    {
      key: "repaired",
      href: "/dashboard/log?filter=repairs",
      action: `See every repair`,
      value: `${d.repaired.repaired} / ${d.repaired.accepted}`,
      ok: d.repaired.ok,
      title: "Repaired themselves",
      body: "When a check sent a task back, the pipeline fixed it and ran the check again, with no hand edits.",
      // The Hairline figure the self-repair section used: one tower per task, one plate per check, the repaired plate out of line.
      art: (
        <CheckStacksFigure
          tasks={d.repaired.tasks}
          className="mx-auto w-full max-w-[420px] [&_figcaption]:-mt-1 [&_figcaption]:text-[11px]"
        />
      ),
      live: true,
      means: d.repaired.tasks.map(([id, g]) => (g >= 0 ? `task ${id} repaired at G${g + 1}` : `task ${id} not repaired`)).join(", "),
      place: "lg:col-start-1 lg:row-start-3",
    },
    {
      key: "blind",
      href: "/dashboard/accepted",
      action: `See the accepted tasks`,
      value: d.blind.value,
      ok: d.blind.ok,
      title: "Solved blind, first try",
      body: "A different model saw only the instructions and solved each task on its first attempt.",
      art: <BlindRows tasks={d.blind.tasks} />,
      means: d.blind.tasks.map((t) => `${t.short}: ${t.solved ? `solved in ${t.attempts}` : "unsolved"}`).join(", "),
      place: "lg:col-start-2 lg:row-start-3",
    },
    {
      key: "regressions",
      href: "/dashboard/reproduce",
      action: `Check it yourself`,
      value: d.regressions.value,
      ok: d.regressions.ok,
      title: "Existing tests still pass",
      body: `All ${d.regressions.tests.toLocaleString("en-US")} of Click's own tests pass with each new feature in, so nothing already there breaks.`,
      art: <GuardPanel tasks={d.regressions.tasks} names={d.blind.tasks.map((t) => t.short)} tests={d.regressions.tests} ok={d.regressions.ok} />,
      means: `${d.regressions.tasks} tasks, each guarded by the existing test suite`,
      place: "lg:col-start-3 lg:row-start-3",
    },
  ];

  return (
    <section aria-labelledby="evidence-title" className="below-fold [--below-fold-h:3200px] lg:[--below-fold-h:1500px] w-full border-b border-neutral-200 bg-white px-5 py-16 sm:px-10 sm:py-24 lg:px-16">
      {/* No box of its own: it only sets the drawings' colours. Each card holds its own entrance (ProofReveal). */}
      <div className="bento-box">
        <div>
          <h2 id="evidence-title" className="font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.02] tracking-[-0.01em] text-neutral-900">
            <span className="block">Computed from</span>{" "}
            <span className="block">evidence not written by hand</span>
          </h2>
          <p className="mt-5 max-w-[60ch] text-[17px] leading-snug text-neutral-700">
            Every figure below is recomputed from the run&rsquo;s own files when the site builds. Each card links to the evidence behind it.
          </p>
        </div>
        <ul className="arc mt-10 grid grid-cols-1 gap-3 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3.5" data-accent="neutral" style={arcFonts}>
          {cards.map((card) => (
            <BentoCard key={card.key} card={card} />
          ))}
        </ul>
      </div>
    </section>
  );
}
