// Last Man Standing: the chill world's star system (Phex 2026-12-15: "make chill modes map a
// star system with sun, planets, asteroids, a belt"; picked "C · Everything moves").
// No DOM: the server runs it too. Plan: the doc "Chill mode star system plan", and
// docs/lms/rules.md › The star system.
//
//   const sys = buildSystem(R, rand)   the layout, from the game's own g.rand (same seed, same system)
//   sys.bodies[k]                      planets, moons and the comet: { kind, name, look, r, ... }
//   sys.at(k)                          where body k is now ({ x, y }, after sys.update(T))
//   sys.update(T)                      every body to the game clock T
//   sys.bandTurn(b, T)                 how far belt band b has turned at T (smooth, for drawing)
//   sys.stepTurn(b, T)                 the same in steps of STEP_S (what the rules use)
//   sys.rideAt(o, T, smooth)           a rider's spot: { on: body, off } or { belt: { b, a, d } }
//   sys.busy(x, y)                     a spot to keep spawns off: the corona and the belt
//
// Everything that moves is a formula of the game clock, so every copy of the game
// agrees without a word on the network. The sines are made of + and x only (sin, cos
// below): Math.sin may differ in the last bit between engines (the server's Node and a
// phone's browser), these do not.

import { t as txt } from '../../ui/text.js';
import { layBelt } from './belt-shapes.js';
export const TAU = Math.PI * 2;
export const STEP_S = 5;          // the belt's rocks move in steps this long (the path grid follows)
export const REF_R = 7590;               // sizes below are for this radius (the chill world at 10 a team)

// sin and cos of + and x only: the same bits on every engine
const HALF_PI = Math.PI / 2;
export function sin(x) {
  x -= TAU * Math.floor((x + Math.PI) / TAU);          // -pi .. pi
  if (x > HALF_PI) x = Math.PI - x; else if (x < -HALF_PI) x = -Math.PI - x;   // -pi/2 .. pi/2
  const x2 = x * x;
  return x * (1 + x2 * (-1 / 6 + x2 * (1 / 120 + x2 * (-1 / 5040 + x2 * (1 / 362880 + x2 * (-1 / 39916800 + x2 * (1 / 6227020800)))))));
}
export const cos = (x) => sin(x + HALF_PI);
// the turn after T seconds of a lap of lapS seconds, kept small however long the world runs
const turn = (T, lapS) => TAU * ((T - lapS * Math.floor(T / lapS)) / lapS);

// The bodies at the reference size. orb: share of the map's radius. lap: game minutes.
// Names and looks are my picks (choice); the mock: "Chill mode star system".
const PLANETS = [
  { name: 'Cinder', look: 'coral', orb: 0.23, r: 150, lap: 14, zone: 520, cache: true },
  { name: 'Verdant', look: 'mint', orb: 0.35, r: 230, lap: 24, zone: 650, moons: [{ r: 60, d: 420, lap: 3, look: 'ink', item: 'fortify' }] },
  { name: 'Big Peri', look: 'peri', orb: 0.70, r: 420, lap: 60, zone: 1000, ringed: true,
    moons: [{ r: 70, d: 700, lap: 5, look: 'lilac', lair: 'kraken' }, { r: 50, d: 900, lap: 8, look: 'sky', item: 'mod' }] },
  { name: 'Frostling', look: 'sky', orb: 0.86, r: 200, lap: 90, zone: 560, lair: 'wyrm', moons: [{ r: 45, d: 380, lap: 4, look: 'ink' }] },
];
export const SUN = { r: 520, corona: 1150 };
// The belt: two bands of rocks with a corridor between. Each turns at its own speed;
// the inner one has 4 gaps, the outer one 3, so some gap of each is always within 15
// degrees of one of the other and the corridor joins them: there is always a way through.
// Where two line up, a straight lane opens, then closes again.
// A galaxy system can have another shape instead (belt-shapes.js), in the same room.
export const BELT = { mid: 0.52, half: 180, row: 110, inner: { gaps: 4, lap: 120 }, outer: { gaps: 3, lap: 180 }, gapHalf: 300, spacing: 150, rock: [95, 120] };
export const COMET = { a: 0.58, e: 0.6, lap: 40 };

// a galaxy system's star (system-plan.js): its size and corona against the plain sun (choice)
export const STAR_KIND = Object.freeze({ yellow: { r: 1, c: 1 }, red: { r: 0.75, c: 0.85 }, blue: { r: 1.3, c: 1.2 }, twin: { r: 0.85, c: 1.15 }, pulsar: { r: 0.55, c: 1 }, hole: { r: 0.7, c: 1.1 } });
// numerals for a galaxy system's planets: "<system> II"
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
// a galaxy system (plan from system-plan.js, name its name): its own planets, moons, belts and star instead of the
// one plain layout above, so the world matches its picture on the galaxy map
function planetsOf(plan, name, R, k) {
  const out = [], ps = plan.planets;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i], r = Math.min(600, Math.max(110, p.size * 0.65 * REF_R)), orb = p.orb * 0.92;
    const lap = 14 * Math.pow(orb / 0.23, 1.5) * (p.sp < 0 ? -1 : 1);
    const moons = [];
    for (let m = 0; m < p.moons; m++) moons.push({ r: 45 + ((i * 7 + m * 13) % 4) * 8, d: r + 200 + m * 170, lap: 3 + m * 2.5, look: ['ink', 'lilac', 'sky'][(i + m) % 3] });
    out.push({ name: `${name} ${ROMAN[i] ?? i + 1}`, look: p.look, orb, r, lap, zone: r * 1.4 + 300, ringed: p.ringed, moons });
  }
  // the monsters' homes and the loose items, on what the system has (choice): the kraken on the biggest planet's
  // first moon (else on the planet), the wyrm at the outermost other planet, a cache by the innermost, a fortify and
  // a mod on the moons left
  if (out.length) {
    const big = out.reduce((a, b) => (b.r > a.r ? b : a));
    if (big.moons.length) big.moons[0].lair = 'kraken'; else big.lair = 'kraken';
    const far = out[out.length - 1]; if (far !== big) far.lair = 'wyrm';
    out[0].cache = true;
    const free = out.flatMap((p) => p.moons).filter((m) => !m.lair);
    if (free[0]) free[0].item = 'fortify';
    if (free[1]) free[1].item = 'mod';
  }
  return out;
}

// what a belt is called, by what it is made of (system-looks.js BELT_LOOK)
export const BELT_NAMES = Object.freeze({ stone: txt('Stone belt'), ice: txt('Ice belt'), iron: txt('Iron belt'), crystal: txt('Crystal belt'), ember: txt('Ember belt'), wreck: txt('Wreck belt'), dust: txt('Dust belt') });
// what the body on the comet's way is called, by what it is made of (system-looks.js COMET_LOOK)
export const COMET_NAMES = Object.freeze({ ice: txt('Comet'), ember: txt('Fire comet'), venom: txt('Green comet'), twin: txt('Broken comet'), stone: txt('Asteroid'), iron: txt('Iron asteroid'), crystal: txt('Crystal asteroid') });

export function buildSystem(R, rand, plan = null, name = '') {
  const k = R / REF_R, kind = plan ? STAR_KIND[plan.star] ?? STAR_KIND.yellow : STAR_KIND.yellow;
  const sys = { R, k, bodies: [], bands: [], rocks: [], lairs: [], items: [], plan, sun: { x: 0, y: 0, r: SUN.r * k * kind.r, corona: SUN.corona * k * kind.c, kind: plan?.star ?? 'yellow' } };
  const B = sys.bodies;
  for (const p of plan ? planetsOf(plan, name, R, k) : PLANETS) {
    const i = B.length;
    B.push({ kind: 'planet', name: p.name, look: p.look, r: p.r * k, orb: p.orb * R, lapS: p.lap * 60, a0: rand() * TAU, zone: p.zone * k, ringed: !!p.ringed, parent: -1 });
    if (p.lair) sys.lairs.push({ on: i, off: p.r * k + 160, kind: p.lair });
    if (p.cache) sys.items.push({ on: i, off: p.r * k + 70, kind: 'mod' });
    for (const m of p.moons ?? []) {
      const j = B.length;
      B.push({ kind: 'moon', name: txt('{name} moon', { name: p.name }), look: m.look, r: m.r * k, orb: m.d * k, lapS: m.lap * 60, a0: rand() * TAU, zone: 0, parent: i });
      if (m.lair) sys.lairs.push({ on: j, off: 0, kind: m.lair });
      if (m.item) sys.items.push({ on: j, off: m.r * k + 60, kind: m.item });
    }
  }
  sys.comet = B.length;
  B.push({ kind: 'comet', name: COMET_NAMES[plan?.made?.comet] ?? COMET_NAMES.ice, look: 'ink', r: 60 * k, a: COMET.a * R, e: COMET.e, lapS: COMET.lap * 60, a0: rand() * TAU, rot: rand() * TAU, parent: -1 });
  sys.items.push({ on: sys.comet, off: 0, kind: 'mod' });

  // the belt's two bands: one ring of big rocks each, overlapping into a wall, with gaps
  const mid = (plan ? plan.belts[0] * 0.92 : BELT.mid) * R, half = BELT.half * k;
  [['inner', mid - half - BELT.row * k], ['outer', mid + half + BELT.row * k]].forEach(([id, d], b) => {
    const band = { id, d, lapS: BELT[id].lap * 60, a0: rand() * TAU, gaps: [], gapHalf: BELT.gapHalf / d };
    const n = BELT[id].gaps;
    for (let g = 0; g < n; g++) band.gaps.push(g * TAU / n);
    sys.bands.push(band);
    const step = BELT.spacing / d;
    for (let a = 0; a < TAU - step / 2; a += step) {
      if (band.gaps.some((g) => Math.abs(((a - g + Math.PI * 3) % TAU) - Math.PI) < band.gapHalf)) continue;
      sys.rocks.push({ belt: { b, a, d: d + (rand() - 0.5) * 40 * k }, r: BELT.rock[0] + rand() * (BELT.rock[1] - BELT.rock[0]), x: 0, y: 0, look: 1 + Math.floor(rand() * 24) });
    }
  });
  sys.belt = { r0: sys.bands[0].d - 140 * k, r1: sys.bands[1].d + 140 * k, mid, half };
  // another shape: its rocks instead of these, whose dice are thrown all the same, so the rest of the system stays where it was
  const laid = plan?.shape ? layBelt(plan.shape, plan.shapeSeed, mid, k) : null;
  if (laid) {
    sys.shape = plan.shape; sys.ores = laid.ores; const a0 = sys.bands.map((b) => b.a0);
    sys.bands = laid.laps.map((lap, b) => ({ id: `${plan.shape}${b}`, d: mid, lapS: lap * 60, a0: a0[b] ?? a0[0] + a0[1], gaps: [], gapHalf: 0 }));
    sys.rocks = laid.rocks.map((o, i) => ({ belt: { b: o.b, a: o.a, d: o.d }, r: o.r, x: 0, y: 0, look: 1 + i * 7 % 24 }));
  }
  // hive monsters live in the corridor and turn with the inner band
  for (let h = 0; h < 3; h++) { const a = (h + 0.5) * TAU / 3 + rand() * 0.4; sys.lairs.push({ belt: laid ? { ...laid.hives[h] } : { b: 0, a, d: mid }, kind: 'hive' }); }
  // the sun's core is a wall
  sys.rocks.push({ x: 0, y: 0, r: sys.sun.r, sun: true });
  // a galaxy system's other belts (a double belt, rubble): rings of loose rocks where the map shows them
  for (const b of plan?.belts.slice(1) ?? []) {
    const d0 = b * 0.92 * R, n = Math.round(d0 * TAU / (260 * k));
    for (let i = 0; i < n; i++) { const a = i / n * TAU + (rand() - 0.5) * 0.04, d = d0 + (rand() - 0.5) * 160 * k; sys.rocks.push({ x: cos(a) * d, y: sin(a) * d, r: 60 + rand() * 50 }); }
  }
  // a thin ring of rocks near the edge (the outer reaches)
  for (let s = 0, n = Math.round(46 * k * k); s < n; s++) {
    const a = rand() * TAU, d = R - 200 * k - rand() * 500 * k;
    sys.rocks.push({ x: cos(a) * d, y: sin(a) * d, r: 50 + rand() * 50 });
  }

  // where everything is now
  const X = new Float64Array(B.length), Y = new Float64Array(B.length);
  sys.update = (T) => {
    for (let i = 0; i < B.length; i++) {
      const o = B[i];
      if (o.kind === 'comet') {
        // Kepler's equation, a fixed number of Newton steps: the same everywhere
        const M = turn(T, o.lapS) + o.a0;
        let E = M;
        for (let n = 0; n < 8; n++) E -= (E - o.e * sin(E) - M) / (1 - o.e * cos(E));
        const px = o.a * (cos(E) - o.e), py = o.a * Math.sqrt(1 - o.e * o.e) * sin(E);
        X[i] = px * cos(o.rot) - py * sin(o.rot); Y[i] = px * sin(o.rot) + py * cos(o.rot);
        continue;
      }
      const a = o.a0 + turn(T, o.lapS), cx = o.parent >= 0 ? X[o.parent] : 0, cy = o.parent >= 0 ? Y[o.parent] : 0;
      X[i] = cx + cos(a) * o.orb; Y[i] = cy + sin(a) * o.orb;
    }
  };
  sys.at = (i) => ({ x: X[i], y: Y[i] });
  sys.bandTurn = (b, T) => sys.bands[b].a0 + turn(T, sys.bands[b].lapS);
  sys.stepTurn = (b, T) => sys.bandTurn(b, STEP_S * Math.floor(T / STEP_S));
  sys.step = (T) => Math.floor(T / STEP_S);
  // a rider's spot: on a body (pushed off its middle, away from the sun), or in the belt
  sys.rideAt = (o, T, smooth = true) => {
    if (o.belt) {
      const a = o.belt.a + (smooth ? sys.bandTurn(o.belt.b, T) : sys.stepTurn(o.belt.b, T));
      return { x: cos(a) * o.belt.d, y: sin(a) * o.belt.d };
    }
    const x = X[o.on], y = Y[o.on];
    if (!o.off) return { x, y };
    const l = Math.sqrt(x * x + y * y) || 1;
    return { x: x + x / l * o.off, y: y + y / l * o.off };
  };
  // keep motherships and loose items out of the corona and the belt. Planets may pass
  // over a mothership: fleets fly over planets, and the ring round one only stops a
  // teleport for a while (choice: the orbits fill most of the map, so no spot is clear of them)
  sys.busy = (x, y) => {
    const d = Math.sqrt(x * x + y * y);
    return d < sys.sun.corona + 300 * k || (d > sys.belt.r0 - 250 * k && d < sys.belt.r1 + 250 * k);
  };
  sys.update(0);
  return sys;
}
