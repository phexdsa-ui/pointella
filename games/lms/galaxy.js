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
//   gal.systems[i]                  { id, x, y, r, zone, arm, front, door, name, star, layout, special, seed, landing, heart, prize }
//                                   door: the island whose direct way in ends at this landing
//                                   arm: the island's team (rim, outer), else -1; front: the battle zone's number
//                                   (between islands front and front + 1), for its systems and its landing
//   gal.lanes                       [[i, j], ...], i < j: the jump lanes
//   gal.near[i]                     the systems one lane away from i
//   gal.homes[team]                 each team's home system: the far end of its own island
//   gal.path(a, b)                  the fewest lanes from a to b (a list of ids), or null
//   gal.layout                      LAYOUT: which layout this is (sealed copies of another are not taken)
//   gal.islands[k]                  { ids, gates: [towards battle zone k, towards battle zone k - 1, the tip: the direct way in], wild }
//                                   wild: the ids of the team's wilds (zone 'wild', arm k), between its tip and its door
//   gal.shapes                      { island, front, core, wild }: the lumpy outlines (shapeAt), the map draws the borders along them
//   gal.aeries[team]                each team's Aerie: one lane south of its home (beyond it, away from the middle), zone 'rim', aerie: team
//   gal.halls[team]                 its 15 Wing hall places by rank (system ids; s.hall = rank 1..15), gal.owns[team] its own-hall system (s.own = team)
//   gal.fairs[k]                    the 8 systems of the fair behind battle zone k (fairs.js), its hub first (zone 'fair', s.fair = k, s.spot = 0..7);
//                                   lanes only among themselves: the ferry goes there (travel.js)
//
// Positions are in galaxy units: the edge is 1. Only + x / and sqrt are used (and sin, cos
// from system.js, made of + and x): the same bits on the server's Node and on a phone.

import { sin, cos, TAU } from './system.js';
import { seeded } from '../../src/core/rng.js';
import { t as txt } from '../../ui/text.js';
import { FAIR, FAIRS } from './fairs.js';

export const LAYOUT = 7;   // 1: four spiral arms (PR 206), 2: four islands and a battle ring, 3: the same, scattered, with a direct way in,
                           // 4: and each team's wilds on its way in, 5: and each team's Aerie behind its home (ids 0..439 as in 4),
                           // 6: and each team's 15 Wing hall places and its own-hall system (ids 0..443 as in 5),
                           // 7: and the four fairs (ids 0..507 as in 6)
// a copy of the galaxy made on one of these may be taken over: every system it knows has the same id here (server/lms/galaxy.js)
export const TAKES = Object.freeze([6, LAYOUT]);

// The zones (choice, Phex: "yes" to the numbers, 2026-12-17; their places since the islands)
export const ZONES = Object.freeze([
  { id: 'core', name: txt('Core'), n: 40 },
  { id: 'inner', name: txt('Battle zone'), n: 100 },
  // each team's own danger zone on its direct way in (Phex: "a small endangered but non battle zone between island and
  // center so people can get the same as in the battle zones. but less rewarding"; picked "Added, 440 in all")
  { id: 'wild', name: txt('Wilds'), n: 40 },
  { id: 'outer', name: txt('Gate side'), n: 140 },
  { id: 'rim', name: txt('Home side'), n: 120 },
  { id: 'fair', name: txt('Fair'), n: FAIRS.length * FAIR.each },
]);
// The walls (Phex: "serious barriers"): the veil across each island, the Warden line at its gates, the rift round the core
export const BARRIERS = Object.freeze([
  { id: 'veil', name: txt('Ion veil'), between: ['rim', 'outer'] },
  { id: 'warden', name: txt('Warden line'), between: ['outer', 'inner'] },
  { id: 'rift', name: txt('Gravity rift'), between: ['inner', 'core'] },
]);
export const ARMS = 4;   // teams: one island each
// the Aerie (docs/lms/wings.md, Phex: "blue a huge system intended for more in the future"): one a team, "south" of
// its home: one lane, beyond it, away from the middle (choice: out = how far past home). Mercs bring it in
// (docs/lms/mercs.md, Phex's card "Mercs bring the Aerie"): its first build plate is the Merc dock.
export const AERIE = Object.freeze({ out: 0.065, name: txt('The Aerie'), star: 'blue', layout: 'lonely' });
// the Wings' halls (docs/lms/wings.md step 3, Phex's sketch: "red the top 3. rest behind. number you calculate ... south of
// blue will be a dynamic one. you only see your own there if you got no other"): 15 places a team, the top 3 by the
// way in (rank 1 at the wilds' end by the door, 2 and 3 either side of the tip gate), 12 on an arc round the island's
// back (choice: 12, arc radius r from the island's middle), and below the Aerie one system where each sees their Wing's hall
export const HALLS = Object.freeze({ places: 15, top: 3, back: 12, r: 0.3, own: 0.065, name: txt('Wing halls') });
export const SIZE = ZONES.reduce((n, z) => n + z.n, 0) + ARMS + ARMS * (HALLS.places + 1);   // 440 + 32 of the fairs + 4 Aeries + 64 hall systems
// where things lie (choice): island centres on the diagonals, battle zones between them, the core in the middle.
// size: the farthest a system lies from the centre; the shapes (gal.shapes) are lumpy and thin out at the edge
// (Phex: "the circles look dumb. a bit of a natural scattering")
export const ISLAND = Object.freeze({ r: 0.66, size: 0.26 });
export const FRONT = Object.freeze({ r: 0.56, size: 0.12 });
export const CORE = Object.freeze({ size: 0.17, landing: 0.16 });
export const WILD = Object.freeze({ r: 0.3, len: 0.095, wide: 0.055 });   // its middle on the island's diagonal; half its length and width
export const islandAngle = (k) => TAU / 8 + k * TAU / ARMS;
export const frontAngle = (k) => islandAngle(k) + TAU / 8;   // between island k and island k + 1
const at = (a, r) => [cos(a) * r, sin(a) * r];
// a battle zone is drawn out along the line between its two islands (choice)
export const FRONT_STRETCH = Object.freeze({ x: 0.8, y: 1.3 });
// a lumpy outline: SHAPE_N radii (share of the size, the largest 1) round the centre, from angle 0 (towards the middle)
export const SHAPE_N = 48;
// an angle from + x / and sqrt only (Math.atan2 may differ in its last bits between engines; the galaxy must not)
export function atan2d(y, x) {
  const ax = Math.abs(x), ay = Math.abs(y); if (ax === 0 && ay === 0) return 0;
  const sw = ay > ax, t = sw ? ax / ay : ay / ax, t2 = t * t;
  let a = t * (0.99997726 + t2 * (-0.33262347 + t2 * (0.19354346 + t2 * (-0.11643287 + t2 * (0.05265332 + t2 * -0.0117212)))));
  if (sw) a = TAU / 4 - a; if (x < 0) a = TAU / 2 - a; return y < 0 ? -a : a;
}
const ISLAND_LUMPS = [[2, 0.16], [3, 0.11], [5, 0.07], [7, 0.04]], CORE_LUMPS = [[4, 0.12], [8, 0.06], [12, 0.035]];   // the core's: the same in its four quarters
function makeShape(rand, lumps = 1, harm = ISLAND_LUMPS) {
  const h = harm.map(([n, a]) => [n, a * lumps * (0.6 + 0.8 * rand()), rand() * TAU]);
  const r = []; for (let i = 0; i < SHAPE_N; i++) { const a = i / SHAPE_N * TAU; r.push(1 + h.reduce((v, [n, amp, ph]) => v + amp * sin(n * a + ph), 0)); }
  const top = Math.max(...r); return r.map((v) => v / top);
}
// the outline's radius (share of the size) at angle a, between the samples
export function shapeAt(shape, a) {
  let u = (a / TAU) % 1; if (u < 0) u += 1; u *= SHAPE_N; if (u >= SHAPE_N) u = 0;
  const i = Math.floor(u) % SHAPE_N, j = (i + 1) % SHAPE_N, f = u - Math.floor(u);
  return shape[i] * (1 - f) + shape[j] * f;
}
export const islandAt = (k) => at(islandAngle(k), ISLAND.r);
export const wildAt = (k) => at(islandAngle(k), WILD.r);
export const frontAt = (k) => at(frontAngle(k), FRONT.r);
export const fairAt = (k) => at(frontAngle(k), FAIR.r);   // behind the battle zone, at the galaxy's edge

// Variety (Phex: "i hope you plan some variety for systems"). Weights by zone: rim, outer, inner, core.
// The galaxy view shows them now; the systems take them on in a later step (choice).
export const STARS = Object.freeze({
  yellow: { name: txt('Yellow sun'), w: [6, 5, 3, 1] },
  red: { name: txt('Red dwarf'), w: [4, 4, 3, 1] },
  blue: { name: txt('Blue giant'), w: [1, 2, 3, 3] },
  twin: { name: txt('Twin suns'), w: [1, 1, 2, 2] },
  pulsar: { name: txt('Pulsar'), w: [0, .5, 1.5, 2] },
  hole: { name: txt('Black hole'), w: [0, 0, .5, 1.5] },
});
export const LAYOUTS = Object.freeze({
  classic: { name: txt('Classic'), w: [6, 5, 3, 2] },
  crowded: { name: txt('Crowded'), w: [2, 2, 2, 2] },
  lonely: { name: txt('Lonely giant'), w: [1, 1.5, 2, 2] },
  rubble: { name: txt('Rubble'), w: [1, 1.5, 2, 3] },
  double: { name: txt('Double belt'), w: [1, 1.5, 1.5, 1] },
  nebula: { name: txt('Nebula'), w: [.5, 1, 2, 2] },
  frozen: { name: txt('Frozen'), w: [1, 1, 1, .5] },
  molten: { name: txt('Molten'), w: [.5, 1, 1.5, 2] },
});
// about 1 in 10 systems is special; no pirates on the rim (choice)
export const SPECIALS = Object.freeze({
  haven: { name: txt('Pirate haven'), w: [0, 2, 3, 2] },
  nest: { name: txt('Monster nest'), w: [1, 2, 3, 2] },
  graveyard: { name: txt('Ship graveyard'), w: [1, 1, 2, 3] },
  wormhole: { name: txt('Wormhole'), w: [1, 1, 1, 0] },
  comets: { name: txt('Comet storm'), w: [2, 2, 1, 0] },
  ruin: { name: txt('Ancient ruin'), w: [0, 1, 2, 4] },
});
const SPECIAL_ODDS = [0.06, 0.1, 0.13, 0.2];   // rim, outer, inner, core (choice)

// a small seeded generator (32-bit integer maths: the same everywhere)
export const galaxyRand = (seed) => seeded((seed >>> 0) || 1);
export const pick = (table, zi, rand) => { const keys = Object.keys(table), w = keys.map((k) => table[k].w[zi]); let s = w.reduce((a, b) => a + b, 0) * rand();
  for (let i = 0; i < keys.length; i++) { s -= w[i]; if (s < 0) return keys[i]; } return keys[keys.length - 1]; };

// names: made up from syllables, never from players (Phex on naming: "problematic. like player names can be")
const SYL = ['ka', 'lo', 'mi', 'ren', 'tus', 'vel', 'sha', 'dor', 'qui', 'nax', 'bel', 'ori', 'zen', 'tha', 'rho', 'lys', 'cae', 'mir', 'vos', 'ul', 'en', 'ia', 'sol', 'ter', 'ix', 'ara', 'pho', 'dun', 'ke', 'ny'];
export function nameOf(rand, used) {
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
function web(pts, ok = () => true, cap = () => 4) {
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
  for (const [i, j, d] of cand) if ((deg[i] < 2 || deg[j] < 2 || d < 0.055 * 0.055) && deg[i] < cap(i) && deg[j] < cap(j)) lane(i, j);
  return out;
}
// points scattered in a disc of radius r (keep(x, y) may cut it), at least gap apart; thicker in the middle
// (choice: distance r x rand^0.625, a plain disc would be 0.5)
function scatter(rand, n, r, gap, fixed = [], keep = () => true) {
  const pts = [...fixed];
  for (let i = 0; pts.length < fixed.length + n; i++) {
    const a = rand() * TAU, u = rand(), d = Math.sqrt(u) * Math.sqrt(Math.sqrt(Math.sqrt(u))) * r, x = cos(a) * d, y = sin(a) * d, g = i < 20000 ? gap : i < 60000 ? gap * 0.8 : gap * 0.6;
    if (keep(x, y) && pts.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 >= g * g)) pts.push({ x, y });
  }
  return pts;
}

export function buildGalaxy(seed = 1) {
  const rand = galaxyRand(seed), systems = [], used = new Set(), lanes = [], has = new Set();
  const add = (o) => { const s = { id: systems.length, arm: -1, ...o }; s.r = Math.sqrt(s.x * s.x + s.y * s.y); systems.push(s); return s; };
  const lane = (i, j) => { const a = Math.min(i, j), b = Math.max(i, j), key = a * 1000 + b; if (a === b || has.has(key)) return; has.add(key); lanes.push([a, b]); };
  const zi = (z) => ['rim', 'outer', 'inner', 'core'].indexOf(z === 'wild' ? 'inner' : z);   // the wilds look like a battle zone
  const looks = (z, plain) => { const star = pick(STARS, zi(z), rand), layout = pick(LAYOUTS, zi(z), rand);
    return { star, layout, special: !plain && rand() < SPECIAL_ODDS[zi(z)] ? pick(SPECIALS, zi(z), rand) : null }; };
  // one island, made once in its own frame (+x towards the middle), then turned for each team: the same for all four
  // (choice: its home at the far end, the veil across its middle, a gate towards each battle zone)
  const shapes = { island: makeShape(rand), front: makeShape(rand, 0.8), core: makeShape(rand, 1, CORE_LUMPS) };
  shapes.wild = makeShape(rand, 0.8);
  const inShape = (sh, x, y, m = 1) => { const d = Math.sqrt(x * x + y * y); return d <= m * shapeAt(sh, atan2d(y, x)); };
  const IS = ISLAND.size, ia = islandAngle(0), [icx, icy] = islandAt(0);
  const local = (x, y, a, cx0, cy0) => { const c = cos(a + TAU / 2), s0 = sin(a + TAU / 2); return [(x - cx0) * c + (y - cy0) * s0, -(x - cx0) * s0 + (y - cy0) * c]; };
  const gateDir = [frontAt(0), frontAt(ARMS - 1)].map(([fx, fy]) => { const [x, y] = local(fx, fy, ia, icx, icy), l = Math.sqrt(x * x + y * y); const e = 0.86 * shapeAt(shapes.island, atan2d(y, x)); return [x / l * IS * e, y / l * IS * e]; });
  // gates 0 and 1 towards the battle zones, gate 2 at the tip: the direct way into the core (Phex: "also a direct
  // entry to the center would be nice")
  const tip = 0.86 * shapeAt(shapes.island, 0), back = 0.84 * shapeAt(shapes.island, TAU / 2);
  const fixed = [{ x: -IS * back, y: 0, zone: 'rim', home: true }, ...gateDir.map(([x, y], g) => ({ x, y, zone: 'outer', gate: g })), { x: IS * tip, y: 0, zone: 'outer', gate: 2 }];
  const inIsl = (x, y) => inShape(shapes.island, x / IS, y / IS, 0.97);
  let isl = scatter(rand, 0, IS, 0.042, fixed);
  isl = scatter(rand, 30 - 1, IS, 0.042, isl, (x, y) => x < -0.012 && inIsl(x, y));   // the home side
  isl = scatter(rand, 35 - 3, IS, 0.042, isl, (x, y) => x > 0.012 && inIsl(x, y));    // the gate side
  for (const p of isl) { p.zone ??= p.x < 0 ? 'rim' : 'outer'; Object.assign(p, looks(p.zone, p.home)); }
  const islWeb = web(isl);
  // one battle zone, the same way (+x towards the middle): two prize systems (choice), a lane end towards each island
  const FS = FRONT.size, fa = frontAngle(0), [fcx, fcy] = frontAt(0);
  const FX = FS * FRONT_STRETCH.x, FY = FS * FRONT_STRETCH.y, inFr = (x, y, m = 1) => inShape(shapes.front, x / FX, y / FY, m);
  const ends = [islandAt(0), islandAt(1), [0, 0]].map(([x, y]) => { const [u, v] = local(x, y, fa, fcx, fcy), l = Math.sqrt(u * u + v * v), ux = u / l, uy = v / l;
    let m = 0; while (inFr(ux * (m + 0.002), uy * (m + 0.002), 0.85)) m += 0.002; return [ux * m, uy * m]; });
  let fr = scatter(rand, 25 - 3, Math.max(FX, FY), 0.034, ends.map(([x, y], e) => ({ x, y, end: e })), (x, y) => inFr(x, y, 0.97));
  for (const p of fr) Object.assign(p, looks('inner', false));
  { const mid = fr.map((p, i) => [p.x * p.x + p.y * p.y, i]).filter(([, i]) => fr[i].end === undefined).sort((p, q) => p[0] - q[0]);
    fr[mid[0][1]].prize = true; fr[mid[mid.length - 1][1]].prize = true; fr[mid[0][1]].special = null; fr[mid[mid.length - 1][1]].special = null; }
  const frWeb = web(fr);
  // the wilds, the same way (+x towards the middle): an end towards the island's tip, an end towards its door
  const WX = WILD.len, WY = WILD.wide, inWild = (x, y, m = 1) => inShape(shapes.wild, x / WX, y / WY, m);
  const wEnds = [-1, 1].map((d) => { let m = 0; while (inWild(d * (m + 0.002), 0, 0.85)) m += 0.002; return { x: d * m, y: 0 }; });
  const wild = scatter(rand, 10 - 2, WX, 0.034, wEnds.map((p, e) => ({ ...p, end: e })), (x, y) => inWild(x, y, 0.97));
  for (const p of wild) Object.assign(p, looks('wild', false));
  const wildWeb = web(wild);
  // a quick way through (choice): each end to the system nearest the middle, so the wilds add 4 lanes, not 6
  { const dg = wild.map(() => 0); for (const [i, j] of wildWeb) { dg[i]++; dg[j]++; }
    const mid = wild.map((p, i) => [p.x * p.x + p.y * p.y + (dg[i] > 2 ? 1 : 0), i]).filter(([, i]) => wild[i].end === undefined).sort((p, q) => p[0] - q[0])[0][1];
    for (const e of [0, 1]) { const i = wild.findIndex((p) => p.end === e), key = (q) => q[0] === Math.min(i, mid) && q[1] === Math.max(i, mid); if (!wildWeb.some(key)) wildWeb.push([Math.min(i, mid), Math.max(i, mid)]); } }
  const place = (p, a, cx0, cy0) => { const c = cos(a + TAU / 2), s0 = sin(a + TAU / 2); return [cx0 + p.x * c - p.y * s0, cy0 + p.x * s0 + p.y * c]; };
  // the core: the Heart in the middle, a landing towards each battle zone and one towards each island (the direct
  // way in), the ruin field between
  add({ x: 0, y: 0, zone: 'core', heart: true, name: txt('The Heart'), star: 'hole', layout: 'rubble', special: null });
  // the core is built as one quarter (a door, a landing, 7 ruin systems), turned four times: every team is as many
  // lanes from the Heart as the others. Three more ruin systems sit on lanes between two systems equally far from
  // the Heart (no way gets shorter). Turned by a quarter exactly: (x, y) -> (-y, x)
  const CS = CORE.size, rot = (p, k) => { let x = p.x, y = p.y; for (let i = 0; i < k; i++) [x, y] = [-y, x]; return { x, y }; };
  const lr = Math.min(CORE.landing, CS * 0.9 * Math.min(shapeAt(shapes.core, frontAngle(0)), shapeAt(shapes.core, islandAngle(0))));
  const [dx, dy] = at(islandAngle(0), lr), [lx, ly] = at(frontAngle(0), lr);
  const e0 = at(islandAngle(0) - TAU / 16, 1), e1 = at(islandAngle(0) + TAU * 3 / 16, 1), M = 0.013;   // quarter 0's wedge, kept M from its edges
  const inWedge = (x, y) => e0[0] * y - e0[1] * x >= M && x * e1[1] - y * e1[0] >= M;
  const Q = scatter(rand, 7, CS, 0.026, [{ x: 0, y: 0 }, { x: dx, y: dy }, { x: lx, y: ly }],
    (x, y) => x * x + y * y > 0.035 * 0.035 && inWedge(x, y) && inShape(shapes.core, x / CS, y / CS, 0.95));
  const qWeb = web(Q, (i, j) => !((i === 0 && j <= 2) || (j === 0 && i <= 2)), (i) => (i === 0 ? 1 : i === 2 ? 3 : 4));   // one lane to the Heart a quarter; a battle zone's landing has two more outside
  const idOf = (k, i) => (i === 0 ? 0 : i === 2 ? 1 + k : i === 1 ? 5 + k : 9 + k * 7 + (i - 3));
  const landings = [], doors = [];
  for (let k = 0; k < ARMS; k++) { const p = rot(Q[2], k); landings.push(add({ x: p.x, y: p.y, zone: 'core', front: k, landing: true, ...looks('core', true) })); }
  for (let k = 0; k < ARMS; k++) { const p = rot(Q[1], k); doors.push(add({ x: p.x, y: p.y, zone: 'core', door: k, landing: true, ...looks('core', true) })); }
  const fieldLooks = Q.slice(3).map(() => looks('core', false));
  if (!fieldLooks.some((l) => l.special)) fieldLooks[fieldLooks.length - 1].special = pick(SPECIALS, 3, rand);   // the core is the wildest: a special in every quarter at least
  for (let k = 0; k < ARMS; k++) for (let i = 3; i < Q.length; i++) { const p = rot(Q[i], k); add({ x: p.x, y: p.y, zone: 'core', ...fieldLooks[i - 3] }); }
  for (let k = 0; k < ARMS; k++) for (const [i, j] of qWeb) lane(idOf(k, i), idOf(k, j));
  // between neighbouring quarters: the shortest lane from a ruin system of one to one of the next
  { const qd = Q.map(() => 0); for (const [i, j] of qWeb) { qd[i]++; qd[j]++; }
    let best = null; for (let i = 3; i < Q.length; i++) for (let j = 3; j < Q.length; j++) { if (qd[i] >= 4 || qd[j] >= 4) continue; const b = rot(Q[j], 1), d = (Q[i].x - b.x) ** 2 + (Q[i].y - b.y) ** 2; if (!best || d < best[2]) best = [i, j, d]; }
    for (let k = 0; k < ARMS; k++) lane(idOf(k, best[0]), idOf((k + 1) % ARMS, best[1])); }
  { const n = systems.length, nb = systems.map(() => []); for (const [i, j] of lanes) { nb[i].push(j); nb[j].push(i); }
    const d = Array(n).fill(-1), q = [0]; d[0] = 0; while (q.length) { const i = q.shift(); for (const j of nb[i]) if (d[j] < 0) { d[j] = d[i] + 1; q.push(j); } }
    const cand = lanes.filter(([i, j]) => i >= 9 && j >= 9 && d[i] === d[j]).map(([i, j]) => [i, j, (systems[i].x - systems[j].x) ** 2 + (systems[i].y - systems[j].y) ** 2]).sort((p, q) => q[2] - p[2] || p[0] - q[0]);
    let extra = 0;
    for (const [i, j] of cand) {
      if (extra >= 3) break;
      const a = systems[i], b = systems[j], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l = Math.sqrt(mx * mx + my * my) || 1;
      if (nb[i].length >= 4 || nb[j].length >= 4) continue;
      for (const off of [0.03, -0.03, 0.02, -0.02]) {
        const x = mx + mx / l * off, y = my + my / l * off;
        if (!inShape(shapes.core, x / CS, y / CS, 0.95) || systems.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 < 0.022 * 0.022)) continue;
        const e = add({ x, y, zone: 'core', ...looks('core', false) }); lane(e.id, i); lane(e.id, j); nb[i].push(e.id); nb[j].push(e.id); extra++; break;
      }
    }
    if (extra < 3) for (let i = 9; extra < 3; i += 7) {   // seldom: next to a ruin system, on its own lane
      const a = systems[i], b = systems[nb[i].find((j) => j >= 9 && d[j] === d[i]) ?? nb[i][0]], x = a.x * 0.85 + b.x * 0.15 + 0.015, y = a.y * 0.85 + b.y * 0.15 - 0.015;
      const e = add({ x, y, zone: 'core', ...looks('core', false) }); lane(e.id, a.id); lane(e.id, b.id); extra++;
    }
  }
  // the islands, then the battle zones
  const islands = [], fronts = [], homes = [];
  for (let k = 0; k < ARMS; k++) {
    const a = islandAngle(k), [cx0, cy0] = islandAt(k);
    const ids = isl.map((p) => { const [x, y] = place(p, a, cx0, cy0); return add({ x, y, zone: p.zone, arm: k, star: p.star, layout: p.layout, special: p.special }).id; });
    for (const [i, j] of islWeb) lane(ids[i], ids[j]);
    homes.push(ids[isl.findIndex((p) => p.home)]); systems[homes[k]].home = k;
    islands.push({ ids, gates: [0, 1, 2].map((g) => ids[isl.findIndex((p) => p.gate === g)]) });
    // the direct way in: past the Warden at the tip, through the team's wilds, to its own door
    { const [wx, wy] = wildAt(k), wids = wild.map((p) => { const [x, y] = place(p, a, wx, wy); return add({ x, y, zone: 'wild', arm: k, star: p.star, layout: p.layout, special: p.special }).id; });
      for (const [i, j] of wildWeb) lane(wids[i], wids[j]);
      lane(islands[k].gates[2], wids[wild.findIndex((p) => p.end === 0)]); lane(wids[wild.findIndex((p) => p.end === 1)], doors[k].id);
      islands[k].wild = wids; }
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
  // the Aeries last (layout 5): the 440 before keep their ids, names and seeds from layout 4
  const aeries = [];
  for (let k = 0; k < ARMS; k++) {
    const h = systems[homes[k]], [cx0, cy0] = islandAt(k), ux = h.x - cx0, uy = h.y - cy0, l = Math.sqrt(ux * ux + uy * uy);
    const s = add({ x: h.x + ux / l * AERIE.out, y: h.y + uy / l * AERIE.out, zone: 'rim', arm: k, aerie: k, name: AERIE.name, star: AERIE.star, layout: AERIE.layout, special: null });
    s.seed = 1 + Math.floor(rand() * 2147483646); lane(h.id, s.id); aeries.push(s.id);
  }
  // the Wing halls last of all (layout 6): every id before keeps its system
  const halls = [], owns = [];
  for (let k = 0; k < ARMS; k++) {
    const [icx, icy] = islandAt(k), il = Math.sqrt(icx * icx + icy * icy), u = [icx / il, icy / il], v = [-u[1], u[0]];
    const isl = islands[k], tip = systems[isl.gates[2]], wild = isl.wild.map((i) => systems[i]).sort((p, q) => p.r - q.r || p.id - q.id), end = wild[0];
    const nearest = (x, y) => isl.ids.slice().sort((p, q) => ((systems[p].x - x) ** 2 + (systems[p].y - y) ** 2) - ((systems[q].x - x) ** 2 + (systems[q].y - y) ** 2) || p - q)[0];
    // a place takes the zone of the system its lane goes to: no wall between them (walls.js gateOf), calm all the same
    const place = (x, y, rank, to) => { const sy = add({ x, y, zone: systems[to].zone, arm: k, hall: rank, name: nameOf(rand, used), star: 'yellow', layout: 'lonely', special: null }); sy.seed = 1 + Math.floor(rand() * 2147483646); lane(to, sy.id); return sy.id; };
    const ids = [
      place(end.x - u[0] * 0.035, end.y - u[1] * 0.035, 1, end.id),
      place(tip.x + v[0] * 0.085 - u[0] * 0.015, tip.y + v[1] * 0.085 - u[1] * 0.015, 2, tip.id),
      place(tip.x - v[0] * 0.085 - u[0] * 0.015, tip.y - v[1] * 0.085 - u[1] * 0.015, 3, tip.id),
    ];
    for (const side of [-1, 1]) for (let i = 0; i < HALLS.back / 2; i++) {
      const a = side * (0.42 + i * 0.27), ca = cos(a), sa = sin(a), x = icx + (u[0] * ca + v[0] * sa) * HALLS.r, y = icy + (u[1] * ca + v[1] * sa) * HALLS.r;
      ids.push(place(x, y, ids.length + 1, nearest(x, y)));
    }
    halls.push(ids);
    // your own hall: below the Aerie, one more step out
    const ae = systems[aeries[k]], h = systems[homes[k]], dx = ae.x - h.x, dy = ae.y - h.y, dl = Math.sqrt(dx * dx + dy * dy);
    const own = add({ x: ae.x + dx / dl * HALLS.own, y: ae.y + dy / dl * HALLS.own, zone: 'rim', arm: k, own: k, name: txt('Your hall'), star: 'yellow', layout: 'lonely', special: null });
    own.seed = 1 + Math.floor(rand() * 2147483646); lane(ae.id, own.id); owns.push(own.id);
  }
  // the fairs after all that (layout 7): one scattered once and turned for each, so every team is as far from its two neighbours
  const fairs = [], spots = scatter(rand, FAIR.each - 1, FAIR.size, FAIR.gap, [{ x: 0, y: 0 }]), fairWeb = web(spots);
  for (let k = 0; k < ARMS; k++) {
    const [fx, fy] = fairAt(k), ids = spots.map((p, i) => { const [x, y] = place(p, frontAngle(k), fx, fy), o = FAIRS[k].places[i];
      const f = add({ x, y, zone: 'fair', fair: k, spot: i, name: i ? o?.name ?? nameOf(rand, used) : FAIRS[k].name, star: o?.star ?? ['yellow', 'red', 'blue', 'twin'][(i + k) % 4], layout: 'lonely', special: null });
      f.seed = 1 + Math.floor(rand() * 2147483646); return f.id; });
    for (const [i, j] of fairWeb) lane(ids[i], ids[j]);
    fairs.push(ids);
  }
  lanes.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const near = systems.map(() => []); for (const [i, j] of lanes) { near[i].push(j); near[j].push(i); }
  const path = (a, b) => { const from = new Map([[a, -1]]), q = [a];
    while (q.length) { const i = q.shift(); if (i === b) { const p = []; for (let k = b; k !== -1; k = from.get(k)) p.unshift(k); return p; } for (const j of near[i]) if (!from.has(j)) { from.set(j, i); q.push(j); } }
    return null; };
  return { seed, layout: LAYOUT, systems, lanes, near, homes, path, islands, fronts, shapes, aeries, halls, owns, fairs };
}
