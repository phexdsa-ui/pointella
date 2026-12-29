// The Ship designer's parts and what a designed ship is (docs/ship-designer.md). No 3D library: the page (games/ship-designer.html)
// and the tool that writes the finished models (tools/model-kit/spheres.mjs --design) put a ship together the same way.
//
//   a ship: { title, weapon: 'darts'|'lance'|'ward', paint: { plates: '#8899aa', ... }, parts: [ part, ... ] }
//   a part: { part: 'wing', to: 0, on: 'right', mirror: true, size: 1, stretch: [1, 1, 1], turn: [0, 0, 0], out: 0 }
//     to      which part it sits on (its place in the list, always an earlier one); the first part has none: it is the hull
//     on      the spot of that part it sits on (SPOTS below)
//             'right...' has its twin on the other side, 'left...'
//     mirror  it sits on both sides, with everything on it (on: 'right...')
//     stretch wider, higher, longer: this part only; size: this part and everything on it
//     turn    nod, swing, roll in degrees about its foot; out: how far it stands off (below 0: sunk in)
//     story   what people should know about it; by: 'ai' or 'person', who put it there last (the studio)
//
//   tidyShip(x)      only what can be, in this form; null when there is no hull
//   layout(ship)     [{ i, part, m, own, spots, flipped }]: where every part stands. m: what it does to its shape (3 x 4, by rows),
//                    own: the same without the stretch; spots: { name: { p, d } } in the world; a mirrored part comes twice
//   shapeOf(id, { low, fine })   the part's shape (shapes.js Mesh), made once a call
//   tree(ship)       [{ i, deep }]: every part right after the one it sits on, for a list
//   place(mesh, m)   a shape moved by m, as new lists { p, n, t, i }
import { FORE, Mesh, ball, bowl, gun, guards, random, ring, shards, spike, tail } from './shapes.js';
import { AREAS } from './paint.js';
import { BELLS, bridge, cone, dish, drive, fork, keel, outrigger, pod, turret, wing } from './more-shapes.js';

const r2 = Math.SQRT1_2, norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
// a ball's spots; `front` ones are left out where a ball is open there
const round = (r, open = false) => ({
  ...(open ? {} : { front: [[0, 0, r * 0.97]], nose: [[0, r * 0.62, r * 0.76]] }), back: [[0, 0.01, -r * 0.88], [0, 0, -1]], top: [[0, r * 0.98, 0]], bottom: [[0, -r * 0.98, 0]],
  right: [[r * 1.02, 0, 0]], rightUp: [[r * r2, r * r2 * 0.98, 0]], rightDown: [[r * r2, -r * r2 * 0.98, 0]], rightBack: [[r * 0.7, 0.12 * r, -r * 0.7]], ...(open ? {} : { rightFront: [[r * 0.72, 0.1 * r, r * 0.7]] }),
});
const at = (k, turn, make) => (m, low, R) => m.put({ k, turn }, () => make(m, low, R));

// group: 'hull' (can be the first part; put on another it keeps that one's direction and stands off by `seat`), 'round' (goes round
// the middle of what it is put on), 'on' (grows out of a spot). spots: [place, direction (none: straight out from the middle)].
// kind: where it is found in the page (KINDS); about: one line on it, looks only: no part changes how a ship fights.
// jets: where fire comes out when the engines run: [x, y, z, radius], along `blow`.
export const PARTS = {
  ball: { title: 'Ball', kind: 'hull', about: 'The Orb fleet\'s own hull: round, with a spot on every side', group: 'hull', icon: 'planet', seat: 0.94, make: (m, low) => ball(m, low), spots: round(1) },
  city: { title: 'Open city', kind: 'hull', about: 'A ball that is open in front, with a city inside', group: 'hull', icon: 'galaxy', seat: 0.94, make: (m, low) => ball(m, low, { open: true }), spots: { ...round(1, true), top: [[0, 0.98, -0.1]] } },
  bowl: { title: 'Bowl', kind: 'hull', about: 'A half ball, open to the front', group: 'hull', icon: 'ward', seat: 0.94, seed: 56, make: bowl, spots: { ...round(1, true), front: [[0, 0, -0.86], [0, 0, 1]], top: [[0, 1.05, -0.02]], bottom: [[0, -1.05, -0.02]], right: [[1.05, 0, -0.02]], rightUp: [[0.75, 0.75, -0.02]], rightDown: [[0.75, -0.75, -0.02]] } },
  shards: { title: 'Burst ball', kind: 'hull', about: 'A ball that has burst: its pieces hang together, few spots', group: 'hull', icon: 'burst', seat: 1.0, seed: 67, make: shards, spots: { front: [[0, 0, 1.36]], back: [[0, 0, -1.3]], right: [[1.36, 0, 0]], top: [[0, 0.5, 0]], bottom: [[0, -0.5, 0]] } },
  keel: { title: 'Keel', kind: 'hull', about: 'A long hull with three places on its deck. Wings and bridges sit well on it', group: 'hull', icon: 'ships', seat: 1.3, seed: 71, make: keel, spots: { front: [[0, 0, 1.34]], back: [[0, 0, -1.34]], top: [[0, 0.3, 0.55], [0, 1, 0]], mid: [[0, 0.31, -0.2], [0, 1, 0]], stern: [[0, 0.27, -0.95], [0, 1, 0]], bottom: [[0, -0.3, 0], [0, -1, 0]], right: [[0.4, 0, -0.15], [1, 0, 0]], rightFront: [[0.38, 0, 0.75], [1, 0, 0]], rightBack: [[0.36, 0, -0.95], [1, 0, 0]] } },
  hoop: { title: 'Hoop', kind: 'hull', about: 'An open hoop. An engine or a gun can sit inside', group: 'hull', icon: 'orbit', seat: 0.98, seed: 31, make: (m, low, R) => ring(m, low, [0, 0, 0], [1, 0, 0], 0.88, 0.13, 0.12, R), spots: { front: [[0, 0, 0.99]], back: [[0, 0, -0.99]], top: [[0, 0.99, 0]], bottom: [[0, -0.99, 0]], inside: [[0, 0, 0.77], [0, 0, -1]], right: [[0.12, 0, -0.88], [1, 0, 0]] } },

  ring: { title: 'Ring', kind: 'extra', about: 'Goes round a hull or a gun and carries more parts on its rim', group: 'round', icon: 'orbit', seed: 23, make: (m, low, R) => ring(m, low, [0, 0, 0], [0, 1, 0], 1.38, 0.13, 0.09, R), spots: { front: [[0, 0, 1.5]], right: [[1.5, 0, 0]], rightFront: [[1.06, 0, 1.06]], rightBack: [[1.06, 0, -1.06]], back: [[0, 0, -1.5]] } },
  plates: { title: 'Plates', kind: 'extra', about: 'Armour plates that go round a hull or a gun', group: 'round', icon: 'shield', seed: 45, make: guards, spots: {} },

  gun: { title: 'Long gun', kind: 'gun', about: 'The long barrel for the bow. A ring fits round it', group: 'on', icon: 'lance', seed: 12, make: at(1, FORE, gun), spots: { half: [[0, 0, 1.0], [0, 0, 1]] }, around: [0, 0, 0.98, 0.36] },
  spike: { title: 'Spike', kind: 'gun', about: 'A ram for the bow', group: 'on', icon: 'pierce', seed: 34, make: (m, low, R) => m.put({ at: [0, 0, -0.32], k: 1 }, () => spike(m, low, R)), spots: {}, around: [0, 0, 0.7, 0.3] },
  fork: { title: 'Fork', kind: 'gun', about: 'Two prongs for the bow', group: 'on', icon: 'attack', seed: 72, make: fork, spots: {} },
  tail: { title: 'Rod engine', kind: 'engine', about: 'Engine with five thin rods. Runs when it flies', group: 'on', icon: 'boost', seed: 77, make: (m, low, R) => m.put({ turn: FORE, at: [0, 0, -0.88] }, () => tail(m, low, R)), jets: [[0, 0.03, 1.72, 0.08], [0.156, 0.06, 1.56, 0.07], [-0.156, 0.06, 1.6, 0.07], [0, 0.19, 1.4, 0.06], [0, -0.15, 1.5, 0.065]], blow: [0, 0, 1], spots: {} },
  drive: { title: 'Big drive', kind: 'engine', about: 'The strongest looking engine, for the stern. Runs when it flies', group: 'on', icon: 'energy', seed: 73, make: drive, jets: BELLS.map(([x, y, r]) => [x, y, 0.32 + 0.3 * r / 0.27, r * 0.8]), blow: [0, 0, 1], spots: {} },
  cone: { title: 'Cone engine', kind: 'engine', about: 'Small engine with three jets. Runs when it flies', group: 'on', icon: 'boost', seed: 32, make: cone, jets: [[0, 0.016, 1.65, 0.07], [0.136, 0.04, 1.5, 0.06], [-0.136, 0.04, 1.54, 0.06]], blow: [0, 0, 1], spots: {} },
  wing: { title: 'Wing', kind: 'wing', about: 'A flat wing: guns at its tip, engines above or below it', group: 'on', icon: 'wing', seed: 74, make: wing, spots: { tip: [[0.85, 0, 1.72], [0, 0, 1]], over: [[0.0, 0.08, 0.75], [0, 1, 0]], under: [[0.0, -0.08, 0.75], [0, -1, 0]] } },
  pod: { title: 'Side engine', kind: 'engine', about: 'An engine for the side or under a wing. Runs when it flies', group: 'on', icon: 'energy', seed: 75, make: pod, jets: [[0.62, 0, 0.56, 0.16]], blow: [1, 0, 0], spots: { end: [[-0.05, 0, 0.8], [0, 0, 1]] } },
  outrigger: { title: 'Side ball', kind: 'wing', about: 'A ball on an arm. It carries more parts', group: 'on', icon: 'planet', seed: 76, make: outrigger, spots: { end: [[0, 0, 1.06], [0, 0, 1]], back: [[0.31, 0, 0.72], [1, 0, 0]], front: [[-0.33, 0, 0.72], [-1, 0, 0]] } },
  bridge: { title: 'Bridge', kind: 'extra', about: 'The tower the crew looks out of, for the top', group: 'on', icon: 'st-station', seed: 78, make: bridge, spots: {} },
  turret: { title: 'Turret', kind: 'gun', about: 'A small turning gun, for nearly any place', group: 'on', icon: 'st-turret', seed: 79, make: turret, spots: {} },
  dish: { title: 'Dish', kind: 'extra', about: 'A dish that listens, for the top or the after deck', group: 'on', icon: 'jam', seed: 80, make: dish, spots: {} },
};
// where a part goes when no spot was picked: the first free one of these
export const LIKES = {
  gun: ['front', 'tip', 'end', 'top'], spike: ['front', 'end', 'top'], fork: ['front', 'end'], tail: ['back', 'inside', 'right'], drive: ['back', 'right'], cone: ['back', 'inside', 'right'], wing: ['right', 'rightDown', 'rightUp', 'rightBack', 'top', 'stern'], pod: ['rightBack', 'end', 'tip', 'under', 'right', 'rightDown'],
  outrigger: ['right', 'rightUp', 'end', 'tip', 'rightFront'], bridge: ['top', 'mid', 'over', 'nose'], turret: ['nose', 'over', 'rightFront', 'mid', 'rightUp', 'top', 'bottom'], dish: ['rightUp', 'stern', 'top', 'mid', 'over'],
};
export const KINDS = { hull: 'Hulls', engine: 'Engines', gun: 'Guns', wing: 'Wings', extra: 'Extras' };
export const WEAPON_IDS = ['darts', 'lance', 'ward'];
export const LIMITS = { parts: 40, size: [0.2, 5], stretch: [0.4, 4], turn: 180, out: [-1, 1.5], deep: 8 };

export function shapeOf(id, { low = false, fine = 1 } = {}) {
  const P = PARTS[id], m = new Mesh({ low, fine }); P.make(m, low, random(P.seed ?? 1)); m.facing(); return m;
}

// ---- what a ship is
const num = (v, [lo, hi], or) => (Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v)) * 1000) / 1000 : or);
// left out of a part: what is as it always is
const three = (v, lim, or) => { const a = [0, 1, 2].map((k) => num(v?.[k], lim, or)); return a.every((q) => q === or) ? null : a; };
const isPart = (id) => typeof id === 'string' && Object.hasOwn(PARTS, id);
export const twin = (on) => (on.startsWith('right') ? on.replace('right', 'left') : on.startsWith('left') ? on.replace('left', 'right') : null); // the same spot on the other side
export const spotsFor = (id, on) => (PARTS[on].group === 'round' ? (PARTS[id].group === 'hull' || PARTS[id].around ? ['middle'] : []) : Object.keys(PARTS[id].spots).flatMap((n) => (twin(n) ? [n, twin(n)] : [n]))); // where part `on` can sit on part `id`

export function tidyShip(x) {
  if (!x || !Array.isArray(x.parts)) return null;
  const parts = [], place = new Map(), taken = new Set(), deep = [];
  x.parts.forEach((p, i) => {
    if (!p || !isPart(p.part) || parts.length >= LIMITS.parts) return;
    const n = { part: p.part };
    if (!parts.length) { if (PARTS[p.part].group !== 'hull') return; deep.push(0); }
    else {
      const to = place.get(p.to); if (to === undefined || !spotsFor(parts[to].part, p.part).includes(p.on)) return;
      const both = !!p.mirror && !!twin(p.on), on = both && p.on.startsWith('left') ? twin(p.on) : p.on, spots = both ? [on, twin(on)] : [on];
      if (on !== 'middle' && spots.some((x) => taken.has(`${to} ${x}`)) || deep[to] >= LIMITS.deep) return; for (const x of spots) taken.add(`${to} ${x}`); deep.push(deep[to] + 1);
      n.to = to; n.on = on; if (both) n.mirror = true;
    }
    const size = num(p.size, LIMITS.size, 1), stretch = three(p.stretch, LIMITS.stretch, 1), turn = three(p.turn, [-LIMITS.turn, LIMITS.turn], 0), out = parts.length ? num(p.out, LIMITS.out, 0) : 0;
    if (size !== 1) n.size = size; if (stretch) n.stretch = stretch; if (turn) n.turn = turn; if (out) n.out = out; const story = typeof p.story === 'string' ? p.story.replace(/[<>]/g, '').trim().slice(0, 1200) : ''; if (story) n.story = story; if (p.by === 'ai' || p.by === 'person') n.by = p.by;
    place.set(i, parts.length); parts.push(n);
  });
  if (!parts.length) return null;
  const paint = {}; for (const a of AREAS) if (/^#[0-9a-f]{6}$/i.test(x.paint?.[a] ?? '')) paint[a] = x.paint[a].toLowerCase();
  return { title: String(x.title ?? '').replace(/[^\p{L}\p{N} '-]/gu, '').trim().slice(0, 24) || 'My ship', weapon: WEAPON_IDS.includes(x.weapon) ? x.weapon : 'darts', ...(Object.keys(paint).length ? { paint } : {}), parts };
}

// part i goes, with everything on it; the numbers of the rest follow
export function without(ship, i) {
  const gone = new Set([i]), to = new Map(), parts = [];
  ship.parts.forEach((p, k) => { if (gone.has(k) || gone.has(p.to)) { gone.add(k); return; } to.set(k, parts.length); parts.push(p.to === undefined ? p : { ...p, to: to.get(p.to) }); });
  return { ...ship, parts };
}

// the ship as a tree, read from the hull out: [{ i, deep }]: every part right after the one it sits on
export function tree(ship) {
  const out = [], walk = (i, deep) => { out.push({ i, deep }); ship.parts.forEach((p, k) => { if (p.to === i) walk(k, deep + 1); }); };
  walk(0, 0); return out;
}

// ---- where everything stands. A frame: [x row, y row, z row], each [a, b, c, moved]
const mul = (A, B) => A.map((r) => [0, 1, 2, 3].map((c) => r[0] * B[0][c] + r[1] * B[1][c] + r[2] * B[2][c] + (c === 3 ? r[3] : 0)));
const ONE = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]], OVER = [[-1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]];
const scale = (x, y = x, z = x) => [[x, 0, 0, 0], [0, y, 0, 0], [0, 0, z, 0]], move = (v) => ONE.map((r, i) => [r[0], r[1], r[2], v[i]]);
const go = (M, p) => M.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + r[3]), aim = (M, d) => norm(M.map((r) => r[0] * d[0] + r[1] * d[1] + r[2] * d[2]));
function turned([a = 0, b = 0, c = 0] = []) { // about x, then y, then z
  const r = (g) => [Math.cos(g * Math.PI / 180), Math.sin(g * Math.PI / 180)], [ca, sa] = r(a), [cb, sb] = r(b), [cc, sc] = r(c);
  return mul([[cc, -sc, 0, 0], [sc, cc, 0, 0], [0, 0, 1, 0]], mul([[cb, 0, sb, 0], [0, 1, 0, 0], [-sb, 0, cb, 0]], [[1, 0, 0, 0], [0, ca, -sa, 0], [0, sa, ca, 0]]));
}
// a spot's frame: z straight out, x to the stern (at the bow and the stern: y stays up)
function footing(p, d) {
  const z = norm(d); let x, y;
  if (Math.abs(z[2]) < 0.9) { x = norm([z[2] * z[0], z[2] * z[1], z[2] * z[2] - 1]); y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; }
  else { x = norm([z[2], 0, -z[0]]); y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; }
  return [0, 1, 2].map((k) => [x[k], y[k], z[k], p[k]]);
}
export function spotOf(id, name, stretch = [1, 1, 1]) { // in the part's own frame, after its stretch
  if (name.startsWith('left')) { const s = spotOf(id, twin(name), stretch); return { p: [-s.p[0], s.p[1], s.p[2]], d: [-s.d[0], s.d[1], s.d[2]] }; }
  const [p, d = p] = PARTS[id].spots[name]; return { p: p.map((v, k) => v * stretch[k]), d: norm(d.map((v, k) => v / stretch[k])) };
}

export function layout(ship) {
  const out = [], of = [];
  ship.parts.forEach((n, i) => {
    const P = PARTS[n.part], st = n.stretch ?? [1, 1, 1], here = of[i] = [];
    const add = (own, flipped) => { const spots = {}; for (const name of spotsFor(n.part, 'gun')) { const s = spotOf(n.part, name, st); spots[name] = { p: go(own, s.p), d: aim(own, s.d) }; } const e = { i, part: n.part, own, m: mul(own, scale(...st)), spots, flipped }; here.push(e); out.push(e); };
    if (n.to === undefined) return add(mul(turned(n.turn), scale(n.size ?? 1)), false);
    const base = ship.parts[n.to], B = PARTS[base.part], k = n.size ?? 1, bs = base.stretch ?? [1, 1, 1];
    let local;
    if (n.on === 'middle') { const [x, y, z, r] = B.around ?? [0, 0, 0, 1]; local = mul(move([x * bs[0], y * bs[1], z * bs[2] + (n.out ?? 0)]), mul(turned(B.around ? [90 + (n.turn?.[0] ?? 0), n.turn?.[1] ?? 0, n.turn?.[2] ?? 0] : n.turn), scale(k * r))); }
    else {
      const s = spotOf(base.part, n.on.startsWith('left') ? twin(n.on) : n.on, bs); // on the left it is the right one's mirror
      if (P.group === 'hull') { const far = P.seat * k * Math.hypot(...s.d.map((v, q) => v * st[q])) + (n.out ?? 0); local = mul(move(s.p.map((v, q) => v + s.d[q] * far)), mul(turned(n.turn), scale(k))); }
      else local = mul(footing(s.p, s.d), mul(move([0, 0, n.out ?? 0]), mul(turned(n.turn), scale(k))));
    }
    for (const b of of[n.to]) { if (!n.on.startsWith('left')) add(mul(b.own, local), b.flipped); if (n.mirror || n.on.startsWith('left')) add(mul(b.own, mul(OVER, local)), !b.flipped); }
  });
  return out;
}

export function place(mesh, m) {
  const p = new Array(mesh.p.length), n = new Array(mesh.n.length), c = (r, s) => [m[r][(s + 1) % 3], m[r][(s + 2) % 3]];
  const by = [0, 1, 2].map((r) => [0, 1, 2].map((s) => { const [a, b] = c((r + 1) % 3, s), [d, e] = c((r + 2) % 3, s); return a * e - b * d; })), det = m[0][0] * by[0][0] + m[0][1] * by[0][1] + m[0][2] * by[0][2], sg = Math.sign(det) || 1; // normals go by the inverse
  for (let i = 0; i < mesh.p.length; i += 3) {
    const [x, y, z] = [mesh.p[i], mesh.p[i + 1], mesh.p[i + 2]], [u, v, w] = [mesh.n[i], mesh.n[i + 1], mesh.n[i + 2]], q = norm(by.map((r) => (r[0] * u + r[1] * v + r[2] * w) * sg));
    for (let k = 0; k < 3; k++) { p[i + k] = m[k][0] * x + m[k][1] * y + m[k][2] * z + m[k][3]; n[i + k] = q[k]; }
  }
  const i = mesh.i.slice(); if (det < 0) for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]];
  return { p, n, t: mesh.t.slice(), i };
}
// a whole ship as one shape
export function assemble(ship, opts = {}) {
  const made = new Map(), all = { p: [], n: [], t: [], i: [] };
  for (const e of layout(ship)) { if (!made.has(e.part)) made.set(e.part, shapeOf(e.part, opts)); const s = place(made.get(e.part), e.m), o = all.p.length / 3; for (const k of ['p', 'n', 't']) for (const v of s[k]) all[k].push(v); for (const v of s.i) all.i.push(v + o); }
  return all;
}
