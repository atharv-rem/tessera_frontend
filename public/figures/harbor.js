// Harbor, 5 of 5: a two-needle gauge on a console. The scale runs 0 to 1. One needle (no answer) rests at 0; the other
// (the reference answer, the hero, in the colour) rests at full scale. Beside the dial, five lamps are lit, one per task.
// Hover: a tap on the glass, so both needles tremble and settle. Click: the test runs again, both needles swing up from
// the middle of the scale to their stops.
// World: x and y on the ground, z up. The dial lies flat; its scale is laid out so it reads like a meter on screen.
import { figure } from './shared.js';

const UP = [0, 0, 1];
const ASSEMBLY = [
  { name: 'console', parts: 'the console plate',                          mountsOn: null,      from: UP },
  { name: 'bezel',   parts: 'the dial bezel and face',                    mountsOn: 'console', from: UP },
  { name: 'scale',   parts: 'the scale arc and ticks',                    mountsOn: 'bezel',   from: UP },
  { name: 'strip',   parts: 'the lamp strip',                             mountsOn: 'console', from: UP },
  { name: 'lamps',   parts: 'the five lamps',                             mountsOn: 'strip',   from: UP },
  { name: 'nop',     parts: 'the no-answer needle',                       mountsOn: 'scale',   from: UP },
  { name: 'oracle',  parts: 'the reference-answer needle (the hero)',     mountsOn: 'scale',   from: UP, hero: true },
  { name: 'cap',     parts: 'the pivot cap',                              mountsOn: 'oracle',  from: UP },
];

const DIAL = [-46, 0], RB = 58, RF = 52, ZC = 12, ZF = 22;                      // dial centre, bezel and face radii, heights
const LAMPS = [-40, -20, 0, 20, 40], LX = 74;
const RIGHT = [Math.SQRT1_2, -Math.SQRT1_2], SUP = [-Math.SQRT1_2, -Math.SQRT1_2];   // world directions of screen right and up
const ang = (v) => (210 - 240 * v) * Math.PI / 180;                                // scale value to the angle on the dial
const dirOf = (v) => { const a = ang(v); return [Math.cos(a) * RIGHT[0] + Math.sin(a) * SUP[0], Math.cos(a) * RIGHT[1] + Math.sin(a) * SUP[1]]; };
const RELEASE = 900, IDLE = 2800;

let nop, ora, clickAt = -Infinity;

figure({
  id: 'harbor', ASSEMBLY, stack: { travel: 22, inRow: 70 },
  center: [-10, 0, ZC], release: RELEASE, liveAt: IDLE,
  fitPoints: () => [[-118, -64, 0], [104, 64, 0], [104, -64, 0], [-118, 64, 0], [-118, -64, ZF + 4], [104, -64, ZC + 10]],
  model(K, st) {
    const { solid, add, layer, box, circ, FZ, axes, ringAt, P } = K;
    const at = (v, r, z) => { const d = dirOf(v); return P(DIAL[0] + d[0] * r, DIAL[1] + d[1] * r, z); };
    const D = axes([DIAL[0], DIAL[1], 0]);

    layer('console');
    solid(FZ, box(-118, -64, 104, 64, 14, 2.4), 0, ZC);
    for (const [x, y] of [[-108, -54], [94, -54], [-108, 54], [94, 54]]) add(null, [{ pts: ringAt(axes([x, y, ZC]), circ(2.6, 20), 0), closed: true }], 'lo');   // the screws
    layer('bezel');
    solid(D, [circ(RB, 120), circ(RB - 2, 120)], ZC, ZF);
    add(null, [{ pts: ringAt(D, circ(RF, 120), ZF), closed: true }], 'mid');
    layer('scale');
    const arc = Array.from({ length: 61 }, (_, k) => at(k / 60, RF - 8, ZF));
    add(null, [{ pts: arc }], 'lo');
    for (let k = 0; k <= 10; k++) add(null, [{ pts: [at(k / 10, RF - (k % 5 ? 12 : 16), ZF), at(k / 10, RF - 8, ZF)] }], k % 5 ? 'lo' : 'mid');
    add(null, [{ pts: [at(0, RF - 22, ZF), at(0, RF - 19, ZF)] }, { pts: [at(1, RF - 22, ZF), at(1, RF - 19, ZF)] }], 'mid');   // the two stops

    layer('strip');
    solid(FZ, box(LX - 16, -54, LX + 16, 54, 9, 2), ZC, ZC + 4);
    LAMPS.forEach((y, i) => {
      layer('lamps', { i });
      const L = axes([LX, y, 0]);
      solid(L, [circ(7, 40), circ(5.4, 40)], ZC + 4, ZC + 9);
      add(ringAt(L, circ(3.2, 24), ZC + 9), [], 'mid', { fillTone: 'mid' });      // lit
    });

    const needle = (v, L, tone, name) => {
      const d = dirOf(v), t = [-d[1], d[0]], z = ZF + 1, p = (a, b) => P(DIAL[0] + a * d[0] + b * t[0], DIAL[1] + a * d[1] + b * t[1], z);
      const q = [p(-10, 0), p(0, -2.6), p(L, 0), p(0, 2.6)];
      layer(name);
      add(q, [{ pts: q, closed: true }], tone);
      return q;
    };
    needle(st.n, RF - 12, 'edge', 'nop');
    const q = needle(st.o, RF - 6, 'hi', 'oracle');
    K.hit('oracle', ringAt(D, circ(RF, 48), ZF));                                 // the whole glass: a needle is too thin to aim at
    layer('cap');
    solid(D, [circ(4.2, 32), null], ZF, ZF + 3, 'edge', 'mid');
    return q;
  },
  state(K) {
    nop = nop || K.spring(0, 1.4); ora = ora || K.spring(1, 1.4);
    const r3 = (x) => Math.round(Math.min(1.04, Math.max(-0.04, x)) * 1000) / 1000;
    if (!K.live) {                                                                // the intro: both needles from mid scale to their stops
      if (K.REDUCED) return { n: 0, o: 1 };
      return { n: r3(K.springAt(0.5, 0, K.ht - RELEASE, 1.4)), o: r3(K.springAt(0.5, 1, K.ht - RELEASE - 120, 1.4)) };
    }
    if (clickAt === -Infinity) clickAt = K.t - 1000;                            // the first live frame starts the idle clock
    if (!K.REDUCED && K.t - clickAt > 6000) clickAt = K.t;                         // idle: the test runs again every 6 s
    const e = K.t - clickAt, held = e >= 0 && e < 380, q = K.REDUCED ? 0 : 0.012;
    nop.t = held ? 0.5 : q * (1 + Math.sin(K.t / 310)); ora.t = held ? 0.5 : 1 - q * (1 + Math.sin(K.t / 260));   // a faint quiver
    K.step(nop, K.dt); K.step(ora, K.dt);
    return { n: r3(nop.x), o: r3(ora.x) };
  },
  onLive() { nop.x = nop.t = 0; ora.x = ora.t = 1; nop.v = ora.v = 0; },
  onReplay() { clickAt = -Infinity; },
  HERO: {
    onHover() { nop.v += 0.9; ora.v -= 0.9; },                                   // a tap on the glass
    onClick(id, p, K) { clickAt = K.t; },
  },
});
