// Last Man Standing: the chill galaxy, step 1 (Phex 2026-12-17: "think chill mode has to expand now",
// "yes plan the galaxy. lets say ... 400 systems with spiral arms?"). The plan: the doc "Chill galaxy
// plan", and docs/lms/galaxy.md. No DOM: the server will build it too.
//
// The layout since 2026-12-19: four islands and a battle ring (Phex: "it doesnt make sense when the teams
// cant fight. bit more seperation and later on clear battle zones inbetween like our online battle map",
// then picked "B: Four islands, a battle ring" and 👍 on the mock). Each team has its own island, the same
// shape for all four (only turned): its home half (zone 'rim', safe) and its gate half ('outer'), the ion
// veil between them. Between neighbouring islands lies a battle zone ('inner'), reached from each island's
// gate past the Warden line. Each battle zone has a landing in the core, over the gravity rift.
//
//   const gal = buildGalaxy(seed)   the same seed gives the same galaxy, on every engine
//   gal.systems[i]                  { id, x, y, r, zone, arm, front, name, star, layout, special, seed, landing, heart, prize }
//                                   arm: the island's team (rim, outer), else -1; front: the battle zone's number
//                                   (between islands front and front + 1), for its systems and its landing
//   gal.lanes                       [[i, j], ...], i < j: the jump lanes
//   gal.near[i]                     the systems one lane away from i
//   gal.homes[team]                 each team's home system: the far end of its own island
//   gal.path(a, b)                  the fewest lanes from a to b (a list of ids), or null
//   gal.layout                      LAYOUT: which layout this is (sealed copies of another are not taken)
//
// Positions are in galaxy units: the edge is 1. Only + x / and sqrt are used (and sin, cos
// from system.js, made of + and x): the same bits on the server's Node and on a phone.

import { sin, cos, TAU } from './system.js';

export const LAYOUT = 2;   // 1: four spiral arms (PR 206), 2: four islands and a battle ring

// The zones (choice, Phex: "yes" to the numbers, 2026-12-17; their places since the islands)
export const ZONES = Object.freeze([
  { id: 'core', name: 'Core', n: 40 },
  { id: 'inner', name: 'Battle zone', n: 100 },
  { id: 'outer', name: 'Gate side', n: 140 },
  { id: 'rim', name: 'Home side', n: 120 },
]);
// The walls (Phex: "serious barriers"): the veil across each island, the Warden line at its gates, the rift round the core
export const BARRIERS = Object.freeze([
  { id: 'veil', name: 'Ion veil', between: ['rim', 'outer'] },
  { id: 'warden', name: 'Warden line', between: ['outer', 'inner'] },
  { id: 'rift', name: 'Gravity rift', between: ['inner', 'core'] },
]);
export const ARMS = 4;   // teams: one island each
export const SIZE = ZONES.reduce((n, z) => n + z.n, 0);   // 400
// where things lie (choice): island centres on the diagonals, battle zones between them, the core in the middle
export const ISLAND = Object.freeze({ r: 0.66, size: 0.26 });
export const FRONT = Object.freeze({ r: 0.56, size: 0.12 });
export const CORE = Object.freeze({ size: 0.17, landing: 0.16 });
export const islandAngle = (k) => TAU / 8 + k * TAU / ARMS;
export const frontAngle = (k) => islandAngle(k) + TAU / 8;   // between island k and island k + 1
const at = (a, r) => [cos(a) * r, sin(a) * r];
export const islandAt = (k) => at(islandAngle(k), ISLAND.r);
export const frontAt = (k) => at(frontAngle(k), FRONT.r);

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

// lanes inside a group of points: the shortest that keep it in one piece, then short ones and enough
// that every point has two (at most four); ok(i, j) may forbid some
function web(pts, ok = () => true) {
  const d2 = (a, b) => (pts[a].x - pts[b].x) ** 2 + (pts[a].y - pts[b].y) ** 2, n = pts.length, cand = [];
  for (let i = 0; i < n; i++) {
    const near = [...Array(n).keys()].filter((j) => j !== i && ok(i, j)).sort((p, q) => d2(i, p) - d2(i, q) || p - q).slice(0, 6);
    for (const j of near) cand.push([Math.min(i, j), Math.max(i, j), d2(i, j)]);
  }
  cand.sort((p, q) => p[2] - q[2] || p[0] - q[0] || p[1] - q[1]);
  const up = [...Array(n).keys()], root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const out = [], has = new Set(), deg = Array(n).fill(0);
  const lane = (i, j) => { const key = i * 1000 + j; if (has.has(key)) return; has.add(key); out.push([i, j]); deg[i]++; deg[j]++; };
  for (const [i, j] of cand) if (root(i) !== root(j)) { up[root(i)] = root(j); lane(i, j); }
  for (const [i, j, d] of cand) if ((deg[i] < 2 || deg[j] < 2 || d < 0.055 * 0.055) && deg[i] < 4 && deg[j] < 4) lane(i, j);
  return out;
}
// points scattered in a disc of radius r (keep(x, y) may cut it), at least gap apart
function scatter(rand, n, r, gap, fixed = [], keep = () => true) {
  const pts = [...fixed];
  for (let i = 0; pts.length < fixed.length + n; i++) {
    const a = rand() * TAU, d = Math.sqrt(rand()) * r, x = cos(a) * d, y = sin(a) * d, g = i < 20000 ? gap : gap * 0.6;
    if (keep(x, y) && pts.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 >= g * g)) pts.push({ x, y });
  }
  return pts;
}

export function buildGalaxy(seed = 1) {
  const rand = galaxyRand(seed), systems = [], used = new Set(), lanes = [], has = new Set();
  const add = (o) => { const s = { id: systems.length, arm: -1, ...o }; s.r = Math.sqrt(s.x * s.x + s.y * s.y); systems.push(s); return s; };
  const lane = (i, j) => { const a = Math.min(i, j), b = Math.max(i, j), key = a * 1000 + b; if (a === b || has.has(key)) return; has.add(key); lanes.push([a, b]); };
  const zi = (z) => ['rim', 'outer', 'inner', 'core'].indexOf(z);
  const looks = (z, plain) => { const star = pick(STARS, zi(z), rand), layout = pick(LAYOUTS, zi(z), rand);
    return { star, layout, special: !plain && rand() < SPECIAL_ODDS[zi(z)] ? pick(SPECIALS, zi(z), rand) : null }; };
  // one island, made once in its own frame (+x towards the middle), then turned for each team: the same for all four
  // (choice: its home at the far end, the veil across its middle, a gate towards each battle zone)
  const IS = ISLAND.size, ia = islandAngle(0), [icx, icy] = islandAt(0);
  const local = (x, y, a, cx0, cy0) => { const c = cos(a + TAU / 2), s0 = sin(a + TAU / 2); return [(x - cx0) * c + (y - cy0) * s0, -(x - cx0) * s0 + (y - cy0) * c]; };
  const gateDir = [frontAt(0), frontAt(ARMS - 1)].map(([fx, fy]) => { const [x, y] = local(fx, fy, ia, icx, icy), l = Math.sqrt(x * x + y * y); return [x / l * IS * 0.86, y / l * IS * 0.86]; });
  const fixed = [{ x: -IS * 0.84, y: 0, zone: 'rim', home: true }, ...gateDir.map(([x, y], g) => ({ x, y, zone: 'outer', gate: g }))];
  let isl = scatter(rand, 0, IS, 0.042, fixed);
  isl = scatter(rand, 30 - 1, IS * 0.97, 0.042, isl, (x) => x < -0.012);   // the home side
  isl = scatter(rand, 35 - 2, IS * 0.97, 0.042, isl, (x) => x > 0.012);    // the gate side
  for (const p of isl) { p.zone ??= p.x < 0 ? 'rim' : 'outer'; Object.assign(p, looks(p.zone, p.home)); }
  const islWeb = web(isl);
  // one battle zone, the same way (+x towards the middle): two prize systems (choice), a lane end towards each island
  const FS = FRONT.size, fa = frontAngle(0), [fcx, fcy] = frontAt(0);
  const ends = [islandAt(0), islandAt(1), [0, 0]].map(([x, y]) => { const [u, v] = local(x, y, fa, fcx, fcy), l = Math.sqrt(u * u + v * v); return [u / l * FS * 0.85, v / l * FS * 0.85]; });
  let fr = scatter(rand, 25 - 3, FS, 0.034, ends.map(([x, y], e) => ({ x, y, end: e })));
  for (const p of fr) Object.assign(p, looks('inner', false));
  { const mid = fr.map((p, i) => [p.x * p.x + p.y * p.y, i]).filter(([, i]) => fr[i].end === undefined).sort((p, q) => p[0] - q[0]);
    fr[mid[0][1]].prize = true; fr[mid[mid.length - 1][1]].prize = true; fr[mid[0][1]].special = null; fr[mid[mid.length - 1][1]].special = null; }
  const frWeb = web(fr);
  const place = (p, a, cx0, cy0) => { const c = cos(a + TAU / 2), s0 = sin(a + TAU / 2); return [cx0 + p.x * c - p.y * s0, cy0 + p.x * s0 + p.y * c]; };
  // the core: the Heart in the middle, a landing towards each battle zone, the ruin field between
  add({ x: 0, y: 0, zone: 'core', heart: true, name: 'The Heart', star: 'hole', layout: 'rubble', special: null });
  const landings = [];
  for (let k = 0; k < ARMS; k++) { const [x, y] = at(frontAngle(k), CORE.landing); landings.push(add({ x, y, zone: 'core', front: k, landing: true, ...looks('core', true) })); }
  const field = scatter(rand, 35, CORE.size - 0.02, 0.026, [{ x: 0, y: 0 }, ...landings.map((l) => ({ x: l.x, y: l.y }))], (x, y) => x * x + y * y > 0.035 * 0.035).slice(5);
  for (const p of field) add({ x: p.x, y: p.y, zone: 'core', ...looks('core', false) });
  const core = systems.slice();
  for (const [i, j] of web(core, (i, j) => !((core[i].heart && core[j].landing) || (core[j].heart && core[i].landing)))) lane(core[i].id, core[j].id);
  // the islands, then the battle zones
  const islands = [], fronts = [], homes = [];
  for (let k = 0; k < ARMS; k++) {
    const a = islandAngle(k), [cx0, cy0] = islandAt(k);
    const ids = isl.map((p) => { const [x, y] = place(p, a, cx0, cy0); return add({ x, y, zone: p.zone, arm: k, star: p.star, layout: p.layout, special: p.special }).id; });
    for (const [i, j] of islWeb) lane(ids[i], ids[j]);
    homes.push(ids[isl.findIndex((p) => p.home)]); systems[homes[k]].home = k;
    islands.push({ ids, gates: [ids[isl.findIndex((p) => p.gate === 0)], ids[isl.findIndex((p) => p.gate === 1)]] });
  }
  for (let k = 0; k < ARMS; k++) {
    const a = frontAngle(k), [cx0, cy0] = frontAt(k);
    const ids = fr.map((p) => { const [x, y] = place(p, a, cx0, cy0); return add({ x, y, zone: 'inner', front: k, star: p.star, layout: p.layout, special: p.special, ...(p.prize ? { prize: true } : {}) }).id; });
    for (const [i, j] of frWeb) lane(ids[i], ids[j]);
    // past the Warden line: island k's gate towards it (gate 0) and island k + 1's other gate (gate 1)
    lane(islands[k].gates[0], ids[fr.findIndex((p) => p.end === 0)]);
    lane(islands[(k + 1) % ARMS].gates[1], ids[fr.findIndex((p) => p.end === 1)]);
    // over the rift: its landing, from its end towards the middle and the next nearest
    const l = landings[k], byL = ids.slice().sort((p, q) => ((systems[p].x - l.x) ** 2 + (systems[p].y - l.y) ** 2) - ((systems[q].x - l.x) ** 2 + (systems[q].y - l.y) ** 2) || p - q);
    lane(l.id, ids[fr.findIndex((p) => p.end === 2)]); lane(l.id, byL[0] === ids[fr.findIndex((p) => p.end === 2)] ? byL[1] : byL[0]);
    fronts.push(ids);
  }
  for (const s of systems) { s.name ??= nameOf(rand, used); s.seed = 1 + Math.floor(rand() * 2147483646); }
  lanes.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const near = systems.map(() => []); for (const [i, j] of lanes) { near[i].push(j); near[j].push(i); }
  const path = (a, b) => { const from = new Map([[a, -1]]), q = [a];
    while (q.length) { const i = q.shift(); if (i === b) { const p = []; for (let k = b; k !== -1; k = from.get(k)) p.unshift(k); return p; } for (const j of near[i]) if (!from.has(j)) { from.set(j, i); q.push(j); } }
    return null; };
  return { seed, layout: LAYOUT, systems, lanes, near, homes, path, islands, fronts };
}
