// Last Man Standing: the chill galaxy, step 1 (Phex 2026-12-17: "think chill mode has to expand now",
// "yes plan the galaxy. lets say ... 400 systems with spiral arms?"). The plan: the doc "Chill galaxy
// plan", and docs/lms/galaxy.md. No DOM: the server will build it too.
//
//   const gal = buildGalaxy(seed)   the same seed gives the same galaxy, on every engine
//   gal.systems[i]                  { id, x, y, r, zone, arm, name, star, layout, special, seed, landing, heart }
//   gal.lanes                       [[i, j], ...], i < j: the jump lanes
//   gal.near[i]                     the systems one lane away from i
//   gal.homes[team]                 each team's home system: the tip of its own arm (one arm per team, Phex)
//   gal.path(a, b)                  the fewest lanes from a to b (a list of ids), or null
//
// Positions are in galaxy units: the rim's edge is 1. Only + x / and sqrt are used (and sin, cos
// from system.js, made of + and x): the same bits on the server's Node and on a phone.

import { sin, cos, TAU } from './system.js';

// The zones, from the middle out (choice, Phex: "yes" to the numbers, 2026-12-17)
export const ZONES = Object.freeze([
  { id: 'core', name: 'Core', n: 40, r0: 0, r1: 0.17 },
  { id: 'inner', name: 'Inner arms', n: 100, r0: 0.22, r1: 0.45 },
  { id: 'outer', name: 'Outer arms', n: 140, r0: 0.49, r1: 0.71 },
  { id: 'rim', name: 'Rim', n: 120, r0: 0.75, r1: 1 },
]);
// The walls between the zones (Phex: "serious barriers"), as rings: what stops you comes in later steps
export const BARRIERS = Object.freeze([
  { id: 'veil', name: 'Ion veil', r: 0.73, between: ['rim', 'outer'] },
  { id: 'warden', name: 'Warden line', r: 0.47, between: ['outer', 'inner'] },
  { id: 'rift', name: 'Gravity rift', r: 0.195, between: ['inner', 'core'] },
]);
export const ARMS = 4;
export const SIZE = ZONES.reduce((n, z) => n + z.n, 0);   // 400

// Variety (Phex: "i hope you plan some variety for systems"). Weights by zone: rim, outer, inner, core.
// The galaxy view shows them now; the systems take them on in a later step (choice).
export const STARS = Object.freeze({
  yellow: { name: 'Yellow sun', w: [6, 5, 3, 1] },
  red: { name: 'Red dwarf', w: [4, 4, 3, 1] },
  blue: { name: 'Blue giant', w: [1, 2, 3, 3] },
  twin: { name: 'Twin suns', w: [1, 1, 2, 2] },
  pulsar: { name: 'Pulsar', w: [0, .5, 1.5, 2] },
  hole: { name: 'Black hole', w: [0, 0, .5, 1.5] },
});
export const LAYOUTS = Object.freeze({
  classic: { name: 'Classic', w: [6, 5, 3, 2] },
  crowded: { name: 'Crowded', w: [2, 2, 2, 2] },
  lonely: { name: 'Lonely giant', w: [1, 1.5, 2, 2] },
  rubble: { name: 'Rubble', w: [1, 1.5, 2, 3] },
  double: { name: 'Double belt', w: [1, 1.5, 1.5, 1] },
  nebula: { name: 'Nebula', w: [.5, 1, 2, 2] },
  frozen: { name: 'Frozen', w: [1, 1, 1, .5] },
  molten: { name: 'Molten', w: [.5, 1, 1.5, 2] },
});
// about 1 in 10 systems is special; no pirates on the rim (choice)
export const SPECIALS = Object.freeze({
  haven: { name: 'Pirate haven', w: [0, 2, 3, 2] },
  nest: { name: 'Monster nest', w: [1, 2, 3, 2] },
  graveyard: { name: 'Ship graveyard', w: [1, 1, 2, 3] },
  wormhole: { name: 'Wormhole', w: [1, 1, 1, 0] },
  comets: { name: 'Comet storm', w: [2, 2, 1, 0] },
  ruin: { name: 'Ancient ruin', w: [0, 1, 2, 4] },
});
const SPECIAL_ODDS = [0.06, 0.1, 0.13, 0.2];   // rim, outer, inner, core (choice)

// a small seeded generator (32-bit integer maths: the same everywhere)
export function galaxyRand(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (table, zi, rand) => { const keys = Object.keys(table), w = keys.map((k) => table[k].w[zi]); let s = w.reduce((a, b) => a + b, 0) * rand();
  for (let i = 0; i < keys.length; i++) { s -= w[i]; if (s < 0) return keys[i]; } return keys[keys.length - 1]; };

// names: made up from syllables, never from players (Phex on naming: "problematic. like player names can be")
const SYL = ['ka', 'lo', 'mi', 'ren', 'tus', 'vel', 'sha', 'dor', 'qui', 'nax', 'bel', 'ori', 'zen', 'tha', 'rho', 'lys', 'cae', 'mir', 'vos', 'ul', 'en', 'ia', 'sol', 'ter', 'ix', 'ara', 'pho', 'dun', 'ke', 'ny'];
function nameOf(rand, used) {
  for (let tries = 0; ; tries++) {
    let s = ''; const n = rand() < 0.6 ? 2 : 3; for (let i = 0; i < n; i++) s += SYL[Math.floor(rand() * SYL.length)];
    s = s[0].toUpperCase() + s.slice(1);
    if (tries > 8) s += ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII'][tries % 6];
    if (!used.has(s)) { used.add(s); return s; }
  }
}

// where arm k runs at distance r from the middle: a spiral that winds about one and a half turns (choice)
export const armAngle = (k, r) => k * TAU / ARMS + 4.2 * r + 2.2 * r * r;

export function buildGalaxy(seed = 1) {
  const rand = galaxyRand(seed), systems = [], used = new Set();
  const add = (o) => { const s = { id: systems.length, ...o }; s.r = Math.sqrt(s.x * s.x + s.y * s.y); systems.push(s); return s; };
  const tooClose = (x, y, d) => systems.some((s) => (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y) < d * d);
  // the core: the Heart in the middle, a landing at each arm's inner end, the ruin field between
  add({ x: 0, y: 0, zone: 'core', arm: -1, heart: true, name: 'The Heart' });
  for (let k = 0; k < ARMS; k++) { const a = armAngle(k, 0.16); add({ x: cos(a) * 0.16, y: sin(a) * 0.16, zone: 'core', arm: k, landing: true }); }
  for (let i = 0; systems.length < ZONES[0].n; i++) {
    const a = rand() * TAU, r = 0.035 + Math.sqrt(rand()) * 0.115, x = cos(a) * r, y = sin(a) * r;
    if (!tooClose(x, y, i < 4000 ? 0.022 : 0.012)) add({ x, y, zone: 'core', arm: -1 });
  }
  // the arms: each zone's systems along the four arms, scattered across them
  for (const z of ZONES.slice(1)) {
    const start = systems.length;
    for (let i = 0; systems.length - start < z.n; i++) {
      const k = (systems.length - start) % ARMS, r = z.r0 + (z.r1 - z.r0) * rand();
      const spread = ((rand() + rand() + rand()) / 3 - 0.5) * (0.55 + r * 0.25), a = armAngle(k, r) + spread / Math.max(r, 0.2) * 0.35;
      const rr = r + (rand() - 0.5) * 0.03, x = cos(a) * rr, y = sin(a) * rr;
      if (!tooClose(x, y, i < 20000 ? 0.034 : 0.02)) add({ x, y, zone: z.id, arm: k });
    }
  }
  const zi = (s) => ['rim', 'outer', 'inner', 'core'].indexOf(s.zone);
  for (const s of systems) {
    s.name ??= nameOf(rand, used);
    s.star = s.heart ? 'hole' : pick(STARS, zi(s), rand);
    s.layout = s.heart ? 'rubble' : pick(LAYOUTS, zi(s), rand);
    s.special = !s.heart && !s.landing && rand() < SPECIAL_ODDS[zi(s)] ? pick(SPECIALS, zi(s), rand) : null;
    s.seed = 1 + Math.floor(rand() * 2147483646);
  }
  // homes: the rim system nearest each arm's tip
  const homes = [];
  for (let k = 0; k < ARMS; k++) { const a = armAngle(k, 1), tx = cos(a), ty = sin(a); let best = -1, bd = 9;
    for (const s of systems) if (s.zone === 'rim' && s.arm === k && !s.special) { const d = (s.x - tx) * (s.x - tx) + (s.y - ty) * (s.y - ty); if (d < bd) { bd = d; best = s.id; } }
    homes.push(best); systems[best].home = k; }
  // lanes: the shortest that keep it all in one piece, then each system's nearest neighbours.
  // The rift only lets lanes through at the landings: an arm reaches the core at its landing (choice).
  const ok = (a, b) => { const ca = a.zone === 'core', cb = b.zone === 'core'; if (ca === cb) return !(a.heart && b.landing) && !(b.heart && a.landing); return ca ? a.landing && b.zone === 'inner' : b.landing && a.zone === 'inner'; };
  const d2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
  const cand = [];
  for (const a of systems) {
    const near = systems.filter((b) => b !== a && ok(a, b)).sort((p, q) => d2(a, p) - d2(a, q) || p.id - q.id).slice(0, 6);
    for (const b of near) cand.push([Math.min(a.id, b.id), Math.max(a.id, b.id), d2(a, b)]);
  }
  cand.sort((p, q) => p[2] - q[2] || p[0] - q[0] || p[1] - q[1]);
  const up = systems.map((s) => s.id), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const lanes = [], has = new Set(), deg = systems.map(() => 0);
  const lane = (i, j) => { const key = i * 1000 + j; if (has.has(key)) return; has.add(key); lanes.push([i, j]); deg[i]++; deg[j]++; };
  for (const [i, j] of cand) if (root(i) !== root(j)) { up[root(i)] = root(j); lane(i, j); }
  // still in pieces (a far system with no allowed neighbour in its six): join each piece by its shortest allowed lane
  for (;;) { const rs = new Set(systems.map((s) => root(s.id))); if (rs.size === 1) break;
    let best = null; const r0 = root(0);
    for (const a of systems) if (root(a.id) === r0) for (const b of systems) if (root(b.id) !== r0 && ok(a, b)) { const d = d2(a, b); if (!best || d < best[2]) best = [Math.min(a.id, b.id), Math.max(a.id, b.id), d]; }
    if (!best) break; up[root(best[0])] = root(best[1]); lane(best[0], best[1]); }
  for (const [i, j, d] of cand) if ((deg[i] < 2 || deg[j] < 2 || d < 0.07 * 0.07) && deg[i] < 4 && deg[j] < 4) lane(i, j);
  for (let k = 0; k < ARMS; k++) { const l = systems.find((s) => s.landing && s.arm === k);   // each landing: two lanes over the rift
    const ins = systems.filter((s) => s.zone === 'inner').sort((p, q) => d2(l, p) - d2(l, q)).slice(0, 2); for (const s of ins) lane(Math.min(l.id, s.id), Math.max(l.id, s.id)); }
  lanes.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const near = systems.map(() => []); for (const [i, j] of lanes) { near[i].push(j); near[j].push(i); }
  const path = (a, b) => { const from = new Map([[a, -1]]), q = [a];
    while (q.length) { const i = q.shift(); if (i === b) { const p = []; for (let k = b; k !== -1; k = from.get(k)) p.unshift(k); return p; } for (const j of near[i]) if (!from.has(j)) { from.set(j, i); q.push(j); } }
    return null; };
  return { seed, systems, lanes, near, homes, path };
}
