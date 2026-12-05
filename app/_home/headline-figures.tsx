/*
 * The headline cards' drawings (the four the mascot holds): isometric line art
 * in the evidence bento's style (./iso), each drawn from the card's own tiles,
 * one per task or planted bug. Server component; CSS animates them in.
 */
import type { Tile } from "./home-data";
import { accent, at, Block, C, edge, flat, iso, pts, S } from "./iso";

const dull = "fill-neutral-200 stroke-neutral-500";
const trail = "fill-none stroke-(--b-ink) [stroke-dasharray:2_3]";

/** Accepted: candidates pass under a gate; the accepted ones sit on a tray, the rest in a bin. */
function SortingGate({ tiles }: { tiles: Tile[] }) {
  const kept = tiles.filter((t) => t.ok);
  const thrown = tiles.filter((t) => !t.ok);
  const ok = kept.length;
  const out = thrown.length;
  const spot = (i: number, x0: number, y0: number, step: number) => [x0 + (i % 3) * step, y0 + Math.floor(i / 3) * step] as const;
  const end = iso(10, 0, 6);
  const tray = iso(70, 0, 5);
  const bin = iso(-4, 58, 5);
  return (
    <g transform="translate(172 120)">
      <Block x={-60} y={-24} w={6} d={6} h={44} />
      <Block x={-120} y={-16} w={130} d={32} h={6} />
      {[-96, -80].map((x, i) => (
        <Block key={x} x={x} y={-6} w={12} d={12} h={9} z={6} top={dull} className="b-pop" style={at(i)} />
      ))}
      <Block x={-60} y={18} w={6} d={6} h={44} />
      <Block x={-62} y={-26} w={10} d={52} h={7} z={44} />
      {[-14, -3, 8].map((y) => (
        <Block key={y} x={-60} y={y} w={5} d={5} h={3} z={51} top="fill-neutral-900 stroke-neutral-900" />
      ))}
      <polyline points={pts([end, [end[0] + 20, end[1] - 4], tray])} className={`b-march ${trail}`} />
      <polyline points={pts([iso(-20, 16, 6), bin])} className="b-march fill-none stroke-neutral-400 [stroke-dasharray:2_3]" />
      <Block x={36} y={-34} w={72} d={68} h={5} />
      {Array.from({ length: ok }, (_, i) => {
        const [x, y] = spot(i, 42, -28, 22);
        return <Block key={i} x={x} y={y} z={5} w={14} d={14} h={10} top={accent} className="b-drop" style={at(i + 2)} tip={kept[i].title} />;
      })}
      <Block x={-30} y={40} w={56} d={40} h={5} />
      {Array.from({ length: out }, (_, i) => {
        const [x, y] = spot(i, -24, 46, 17);
        return <Block key={i} x={x} y={y} z={5} w={12} d={12} h={8} top={dull} className="b-drop" style={at(i + 2 + ok)} tip={thrown[i].title} />;
      })}
    </g>
  );
}

/** Mutation score: a specimen case, one well per planted bug, each caught one pinned down; one got away. */
function SpecimenCase({ tiles }: { tiles: Tile[] }) {
  const cols = Math.ceil(Math.sqrt(tiles.length));
  const cell = 20;
  const pad = 6;
  const size = cols * cell + pad * 2;
  const rows = Math.ceil(tiles.length / cols);
  const depth = rows * cell + pad * 2;
  const wells = tiles
    .map((t, i) => ({ ...t, i, cx: pad + (i % cols) * cell + cell / 2, cy: pad + Math.floor(i / cols) * cell + cell / 2 }))
    .sort((a, b) => a.cx + a.cy - (b.cx + b.cy));
  const escaped = wells.filter((w) => !w.ok);
  return (
    <g transform={`translate(${170 - ((size - depth) * C) / 2} ${105 - ((size + depth) * S) / 2 + 4})`}>
      <Block x={0} y={0} w={size} d={depth} h={8} />
      {wells.map((w) => {
        const r = 6.5;
        const well = [iso(w.cx - r, w.cy - r, 8), iso(w.cx + r, w.cy - r, 8), iso(w.cx + r, w.cy + r, 8), iso(w.cx - r, w.cy + r, 8)];
        return (
          <g key={w.i} data-tip={w.title}>
            <polygon points={pts(well)} className={w.ok ? "fill-neutral-100 stroke-neutral-300" : "fill-(--b-soft) stroke-(--b-ink) [stroke-dasharray:2_2]"} strokeWidth={0.8} />
            {w.ok && <Block x={w.cx - 3} y={w.cy - 3} z={8} w={6} d={6} h={4} top="fill-neutral-900 stroke-neutral-900" className="b-pop" style={at(w.i)} />}
          </g>
        );
      })}
      {escaped.map((w, k) => {
        const from = iso(w.cx, w.cy, 8);
        const to = iso(size + 22 + k * 16, w.cy - 6, 0);
        return (
          <g key={w.i} className="b-pop" style={at(tiles.length + k)} data-tip={w.title}>
            <polyline points={pts([from, [from[0] + 26, from[1] - 3], to])} className={`b-march ${trail}`} />
            <circle cx={to[0]} cy={to[1] - 4} r={10} className="b-pulse fill-(--b-soft) stroke-(--b-ink)" />
            <Block x={size + 22 + k * 16 - 4} y={w.cy - 10} w={8} d={8} h={6} top={accent} />
          </g>
        );
      })}
    </g>
  );
}

/** Harbor: a gauge with two needles, no answer at 0.0 and the reference answer at 1.0; a lamp per task. */
function TwoNeedleGauge({ tiles }: { tiles: Tile[] }) {
  const r = 46;
  const from = -135;
  const sweep = 270;
  const dial = iso(-14, -24, 8);
  const tip = (v: number, len: number) => {
    const a = ((from + v * sweep) * Math.PI) / 180;
    return [len * Math.sin(a), -len * Math.cos(a)] as const;
  };
  const [nx, ny] = tip(0, r * 0.78);
  const [ox, oy] = tip(1, r * 0.86);
  return (
    <g transform="translate(168 104)">
      <Block x={-78} y={-76} w={164} d={142} h={8} />
      <g transform={flat(dial[0], dial[1] + 5)}>
        <circle r={r} className="fill-neutral-100 stroke-neutral-400" strokeWidth={0.9} />
      </g>
      <g transform={flat(dial[0], dial[1])}>
        <circle r={r} className={edge} strokeWidth={0.9} />
        {Array.from({ length: 11 }, (_, t) => {
          const [x1, y1] = tip(t / 10, r - (t % 5 === 0 ? 11 : 6));
          const [x2, y2] = tip(t / 10, r - 2);
          return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} className={t % 5 === 0 ? "stroke-neutral-500" : "stroke-neutral-300"} strokeWidth={0.9} />;
        })}
        <path
          d={`M${tip(0.9, r - 4).join(",")} A${r - 4},${r - 4} 0 0 1 ${tip(1, r - 4).join(",")}`}
          className="fill-none stroke-(--b-ink)"
          strokeWidth={3}
        />
        <line x1={0} y1={0} x2={nx} y2={ny} className="stroke-neutral-900" strokeWidth={2} strokeLinecap="round" />
        <line x1={0} y1={0} x2={ox} y2={oy} className="b-sweep stroke-(--b-ink)" pathLength={1} strokeWidth={2.4} strokeLinecap="round" />
        <circle r={4} className="fill-neutral-900" />
      </g>
      {tiles.map((t, i) => (
        <Block key={i} x={-50 + i * 22} y={42} z={8} w={12} d={12} h={5} top={t.ok ? accent : "fill-red-200 stroke-red-700"} className="b-pop" style={at(i)} tip={t.title} />
      ))}
    </g>
  );
}

/** Solved blind: a row of padlocks, each opened by the paper key alone. */
function PaperKeyLocks({ tiles }: { tiles: Tile[] }) {
  const gap = 34;
  const keyX = tiles.length * gap + 6;
  const run = keyX + 30;
  return (
    <g transform={`translate(${170 - (run * C) / 2 + 6} ${105 - (run * S) / 2 + 20})`}>
      <polyline points={pts([iso(keyX, 20), iso(0, 20)])} className={`b-march ${trail}`} />
      {tiles.map((t, i) => {
        const x = i * gap;
        const [cx, cy] = iso(x + 11, 6, 20);
        const lift = t.ok ? 8 : 0;
        const top = cy - lift;
        const shackle = `M${cx - 7},${cy + 2} V${top - 12} A7,7 0 0 1 ${cx + 7},${top - 12} V${t.ok ? top - 4 : cy + 2}`;
        return (
          <g key={i} className="b-pop" style={at(i)} data-tip={t.title}>
            <path d={shackle} className="fill-none stroke-neutral-500" strokeWidth={4.2} strokeLinecap="round" />
            <path d={shackle} className="fill-none stroke-white" strokeWidth={2.2} strokeLinecap="round" />
            <Block x={x} y={0} w={22} d={12} h={20} top={t.ok ? accent : "fill-red-200 stroke-red-700"} />
          </g>
        );
      })}
      <g className="b-pop" style={at(tiles.length)} data-tip="the instruction alone, nothing else">
        <polygon
          points={pts([iso(keyX, 10), iso(keyX + 30, 10), iso(keyX + 30, 30), iso(keyX, 30)])}
          className="fill-(--b-soft) stroke-(--b-ink)"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        {[16, 20, 24].map((y) => (
          <line key={y} x1={iso(keyX + 6, y)[0]} y1={iso(keyX + 6, y)[1]} x2={iso(keyX + 22, y)[0]} y2={iso(keyX + 22, y)[1]} className="stroke-(--b-ink)" strokeWidth={0.8} />
        ))}
      </g>
    </g>
  );
}

const figures: Record<string, (props: { tiles: Tile[] }) => React.ReactNode> = {
  accepted: SortingGate,
  mutants: SpecimenCase,
  harbor: TwoNeedleGauge,
  blind: PaperKeyLocks,
};

/** One headline card's drawing, by the card's key. */
export function HeadlineFigure({ id, tiles, title }: { id: string; tiles: Tile[]; title: string }) {
  const Figure = figures[id];
  return (
    <svg viewBox="0 0 340 210" role="img" aria-label={title} className="size-full">
      {Figure && <Figure tiles={tiles} />}
    </svg>
  );
}
