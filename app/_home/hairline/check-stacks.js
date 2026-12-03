/*
 * Check stacks: a Hairline figure for the self-repair section. One tower per
 * accepted task and one plate per check, G1 at the bottom. A repaired task has
 * one plate out of line, at the check that sent it back. Under the pointer a
 * tower comes apart, that plate slides out and returns flush, and the plates
 * land again one by one from the bottom: every check run again. The page can
 * also play all the towers at once, as a wave from left to right. Each tower
 * casts a shadow back along the ground, drawn from where its plates are.
 */
import HL from './kernel';

const {
  Cam, facing, fit, hull, poly, prism, proj, rings, reducedMotion,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, W = 22, TH = 8, GAP = 2.5, D = 33, LIFT = 6;
const REST_OFF = 4, OUT = 8, SPREAD = 30;
/* How far back a shadow falls for each unit of height. */
const CAST = 0.55;
/* The sequence, in ms from the choice: slide out, slide home, land again. */
const SLIDE = 450, HOME = 1250, LAND = 1950, CLEAN_LAND = 900, HOLD = 900;
/* ms between one tower starting and the next in the page's wave */
const WAVE = 380;

/** `TASKS`: each task in order, as [id, index of the plate it was repaired at, or -1]. */
function mount({ stage, svg, read }, value, TASKS) {
  /* The tower and plate that are bright at rest: where the eye starts. */
  const FIRST = Math.max(0, TASKS.findIndex(([, bad]) => bad >= 0));
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 1.6);
  const top = N * TH + (N - 1) * (GAP + LIFT);
  const end = (TASKS.length - 1) * D;
  fit(C, [[-W / 2, W / 2, 0], [end + W / 2, -end - W / 2, 0], [0, 0, top], [W / 2, W / 2, 0]], 200, 160);
  const P = proj(C), front = facing(C);

  /* The shadows' fade, from the tower's foot to their far end; coloured in globals.css. */
  const fade = mk('linearGradient', { id: 'check-stacks-cast', x1: 0, y1: 1, x2: 1, y2: 0 }, mk('defs', {}, svg));
  mk('stop', { offset: '0.15' }, fade);
  mk('stop', { offset: '1' }, fade);
  /* All shadows lie under all towers, so none falls across a neighbour's plates. */
  const casts = mk('g', { class: 'casts' }, svg);

  const g = mk('g', {}, svg);
  const towers = TASKS.map(([id, bad], k) => {
    const grp = mk('g', {}, g);
    const cast = mk('path', { class: 'cast' }, casts);
    const plates = [];
    for (let i = 0; i < N; i++) plates.push({ el: solid(grp), z: tween(0), at: '', shade: '' });
    return { id, bad, plates, cast, off: tween(bad < 0 ? 0 : REST_OFF), cx: P(k * D, -k * D, 0)[0], k };
  });

  /* Rest columns on screen: they never move, and nothing draws them. */
  const half = (towers[1].cx - towers[0].cx) / 2;
  const yTop = P(0, 0, top)[1] - 20, yBottom = P(W / 2, W / 2, 0)[1] + 12;
  const hit = ([x, y]) => {
    if (y < yTop || y > yBottom) return -1;
    return towers.findIndex((t) => Math.abs(x - t.cx) <= half);
  };

  /* act: the tower under the pointer, or -1. wave: when the page's wave began, or -1. */
  let act = -1, since = 0, wave = -1, leaving = false;

  /** The plate that carries the bright edge for tower k. */
  const mark = (k) => (towers[k].bad < 0 ? N - 1 : towers[k].bad);
  const length = (t) => (t.bad < 0 ? CLEAN_LAND : LAND) + (N - 1) * stag + 700;

  /** How far into its sequence tower j is, in ms; -1 when it is at rest. */
  function elapsed(j, now) {
    if (act >= 0) return j !== act ? -1 : reducedMotion() ? 1e9 : now - since;
    if (wave < 0) return -1;
    const e = now - wave - j * WAVE;
    return e >= 0 && e < length(towers[j]) + HOLD ? e : -1;
  }

  /*
   * The bright edge. Under the pointer: the chosen tower's repaired plate. In
   * the wave: each repaired plate from the moment it slides out until it has
   * landed. At rest: the first repaired plate.
   */
  function light(now) {
    towers.forEach((t, j) => {
      const e = elapsed(j, now);
      const on = act >= 0 ? j === act : wave >= 0 ? t.bad >= 0 && e >= SLIDE && e < length(t) : j === FIRST;
      t.plates.forEach((p, i) => p.el.sil.classList.toggle('hi', on && i === mark(j)));
    });
  }

  function aim(now) {
    towers.forEach((t, j) => {
      const e = elapsed(j, now), on = e >= 0;
      const apart = on && e < (t.bad < 0 ? CLEAN_LAND : LAND);
      /* up: spread out from the plate that matters; down: one by one from G1 */
      t.plates.forEach((p, i) => tset(p.z, apart ? i * LIFT : 0, now, !on ? 0 : apart ? Math.abs(i - mark(j)) * SPREAD : i * stag));
      if (t.bad >= 0) tset(t.off, !on || e < SLIDE ? REST_OFF : e < HOME ? OUT : 0, now, 0);
    });
  }

  function draw(now) {
    let moving = false;
    towers.forEach((t) => {
      const o = tval(t.off, now);
      let redrawn = false;
      if (!tdone(t.off, now)) moving = true;
      t.plates.forEach((p, i) => {
        const z = i * (TH + GAP) + tval(p.z, now), s = i === t.bad ? o : 0;
        if (!tdone(p.z, now)) moving = true;
        const key = z.toFixed(2) + ' ' + s.toFixed(2);
        if (key === p.at) return;
        p.at = key;
        const x = t.k * D + s, y = -t.k * D - s;
        const [ring, inner] = rings(x - W / 2, y - W / 2, x + W / 2, y + W / 2, 5, 1.8);
        put(p.el, prism(P, front, ring, inner, z, z + TH));
        /* the plate's own shadow: its footprint, thrown back by its height */
        p.shade = poly(hull([z, z + TH].flatMap((h) => ring.map(({ u, v }) => P(u, v - h * CAST, 0)))));
        redrawn = true;
      });
      /* one path, so where plates' shadows overlap the tone stays even */
      if (redrawn) t.cast.setAttribute('d', t.plates.map((p) => p.shade).join(''));
    });
    return moving;
  }

  /** The pointer chooses tower k, or none (-1). A real choice ends the page's wave. */
  function choose(k) {
    leaving = false;
    if (k === act) return;
    act = k;
    wave = -1;
    since = performance.now();
    read.textContent = k < 0 ? 'rest' : `${towers[k].id} · ${towers[k].bad < 0 ? 'clean' : 'fixed G' + (towers[k].bad + 1)}`;
    light(since);
    B.wake();
  }

  const B = register(stage, (_dt, now) => {
    let running = false;
    if (act >= 0 && !reducedMotion()) {
      running = now - since < length(towers[act]);
      if (leaving && !running) choose(-1);
    } else if (wave >= 0) {
      running = now - wave < (towers.length - 1) * WAVE + Math.max(...towers.map(length)) + HOLD;
      if (!running || reducedMotion()) wave = -1;
    }
    aim(now);
    light(now);
    return draw(now) || running;
  });
  bag.add(B.unregister);
  read.textContent = 'rest';

  bag.add(pointer(stage, {
    move: (p) => choose(hit(p)),
    leave: (e) => {
      /* a tap lets go at once: let its tower finish before putting it back */
      if (e && e.pointerType === 'touch' && act >= 0 && performance.now() - since < length(towers[act])) leaving = true;
      else choose(-1);
    },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { stag = v; },
    /** The page may play every tower in turn while nothing is hovered. */
    demo: () => {
      if (act >= 0 || wave >= 0 || reducedMotion()) return;
      wave = performance.now();
      B.wake();
    },
    destroy: bag.dispose,
  };
}

const checkStacks = {
  name: 'check-stacks',
  means: 'Five accepted tasks, seven checks each: a repaired check slides back in line, then every check lands again from the first.',
  /* ms between one plate landing and the next */
  stagger: 70,
  mount,
};

export default checkStacks;
