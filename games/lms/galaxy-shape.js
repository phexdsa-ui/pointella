// Last Man Standing: a galaxy shaped by hand (docs/galaxy-designer.md). buildGalaxy(seed) makes the galaxy, a shape holds only what
// people (or an AI whose idea a person took) changed on it; both together give a galaxy of the same form, which the map, the walls
// and the system plans take as they are. No DOM. The game and its server do not use it yet: only with Phex's word.
//
//   shape = { systems: { id: { at, name, star, layout, special, zone, story, inside, by } },   what is different on a generated system
//             added: [{ id, at, zone, arm, front, name, star, layout, special, seed, four, q, story, inside, by }],   ids go on after the generated ones
//             lanes: { add: [[a, b]], cut: [[a, b]] }, regions: { id: { name, story, move, turn, size, by } },
//             void: [thing] }   all that lies in the void (galaxy-void.js), once a person changed something there; left out: as generated
//   at: a place in the generated galaxy's own frame [x, y]; its region's move, turn and size come on top, so a system goes along with its region
//   four, q: the same new system on each team's side (q quarter turns from the first)
//
//   emptyShape()   tidyShape(x, base)          a clean one from anything; keys it does not know stay
//   shapeGalaxy(base, shape)                   a galaxy as buildGalaxy gives it
//   carryShape(shape, layout)                  a shape made on an older layout: its new systems' numbers go on after today's
//   REGIONS, regionOf(s), regionMid(id, shape), regionName(id, shape)
//   twins(base, shape, id)                     [id, a quarter turn on, two, three]: the same system on every team's side, or null
//   moveTo, change, laneSwitch, addSystem, grow, removeSystem, plain, changeRegion   each gives a new shape; all: on all four sides
//   freeSpot(gal, [x, y])                     the nearest place to it with room for a system
//   checkGalaxy(base, shape, gal)              [{ how: 'wrong' | 'look', what, at: [ids] }]: what would break the game, what to look at
//   laneWhy(gal, a, b)                         why a lane may not join these two, or null
//   takeIdea(base, shape, idea)                { shape, at } or { error }: one idea of an AI (briefFor says what one looks like)
//   briefFor(base, shape, region)              the words to give an AI: the rules, the galaxy as it stands, how to answer
import { ARMS, AERIE, LAYOUTS, SIZE, SPECIALS, STARS, ZONES, fairAt, frontAt, galaxyRand, islandAt, nameOf, pick, wildAt } from './galaxy.js';
import { TEAMS } from './rules.js';
import { FAIRS } from './fairs.js';
import { sin, cos } from './system.js';
import { VOID, VOID_LIMITS, addThing, tidyVoid } from './galaxy-void.js';

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), copyOf = (x) => JSON.parse(JSON.stringify(x));
const round = (v) => Math.round(v * 1e4) / 1e4, num = (v) => typeof v === 'number' && Number.isFinite(v), hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const LIMITS = Object.freeze({ added: 400, name: 16, story: 2000, size: [0.6, 1.6], edge: 1.3, lanes: 7, near: 0.014, long: 0.42, step: 0.045 });
const words = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, n) : undefined);

// ---- regions: what is taken in hand as one
export const REGIONS = Object.freeze([...['island', 'wild', 'front', 'fair'].flatMap((kind) => Array.from({ length: ARMS }, (_, k) => Object.freeze({ id: `${kind}${k}`, kind, k }))), Object.freeze({ id: 'core', kind: 'core', k: 0 })]);
const REGION = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
export const regionOf = (s) => (s.zone === 'core' ? 'core' : s.zone === 'inner' ? `front${s.front}` : s.zone === 'wild' ? `wild${s.arm}` : s.zone === 'fair' ? `fair${s.fair}` : `island${s.arm}`);
const mid0 = (id) => { const { kind, k } = REGION[id]; return kind === 'island' ? islandAt(k) : kind === 'wild' ? wildAt(k) : kind === 'front' ? frontAt(k) : kind === 'fair' ? fairAt(k) : [0, 0]; };
export const regionMid = (id, shape) => { const [x, y] = mid0(id), m = shape?.regions[id]?.move ?? [0, 0]; return [x + m[0], y + m[1]]; };
export function regionName(id, shape = null) {
  const { kind, k } = REGION[id], T = (i) => TEAMS[i % ARMS].name;
  return shape?.regions[id]?.name || (kind === 'island' ? `${T(k)} island` : kind === 'wild' ? `${T(k)} wilds` : kind === 'front' ? `${T(k)} and ${T(k + 1)} battle zone` : kind === 'fair' ? FAIRS[k].name : 'Core');
}
const isPlain = (r) => !r?.move && !r?.turn && !r?.size;
// from the generated frame to where it lies now, and back
export function put(id, shape, [x, y]) {
  const r = shape.regions[id]; if (isPlain(r)) return [x, y];
  const [mx, my] = mid0(id), [dx, dy] = r.move ?? [0, 0], k = r.size ?? 1, c = cos(r.turn ?? 0) * k, s = sin(r.turn ?? 0) * k, u = x - mx, v = y - my;
  return [mx + dx + u * c - v * s, my + dy + u * s + v * c];
}
export function unput(id, shape, [x, y]) {
  const r = shape.regions[id]; if (isPlain(r)) return [x, y];
  const [mx, my] = mid0(id), [dx, dy] = r.move ?? [0, 0], k = 1 / (r.size ?? 1), c = cos(r.turn ?? 0) * k, s = sin(r.turn ?? 0) * k, u = x - mx - dx, v = y - my - dy;
  return [mx + u * c + v * s, my - u * s + v * c];
}

// ---- a shape
export const emptyShape = () => ({ systems: {}, added: [], lanes: { add: [], cut: [] }, regions: {} });
const known = (table, v) => typeof v === 'string' && has(table, v), place = (v) => Array.isArray(v) && v.length === 2 && v.every(num);
const spot = ([x, y]) => [round(hold(x, -LIMITS.edge, LIMITS.edge)), round(hold(y, -LIMITS.edge, LIMITS.edge))];
function tidyLook(o, x) { // the parts a generated and a new system share
  if (known(STARS, x.star)) o.star = x.star; else delete o.star;
  if (known(LAYOUTS, x.layout)) o.layout = x.layout; else delete o.layout;
  if (x.special === null || known(SPECIALS, x.special)) o.special = x.special; else delete o.special;
  for (const [k, n] of [['name', LIMITS.name], ['story', LIMITS.story], ['inside', 80]]) { const w = words(x[k], n); if (w?.trim()) o[k] = k === 'name' ? w.trim() : w; else delete o[k]; }
  if (x.by !== 'ai' && x.by !== 'person') delete o.by;
  return o;
}
export function tidyShape(x, base) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const out = { ...copyOf(x), ...emptyShape() }, n = base.systems.length;
  for (const [id, c] of Object.entries(x.systems ?? {})) {
    const s = base.systems[id]; if (!s || String(s.id) !== id || !c || typeof c !== 'object') continue;
    const o = tidyLook(copyOf(c), c); if (place(c.at) && !s.heart) o.at = spot(c.at); else delete o.at;
    if (!(['rim', 'outer'].includes(c.zone) && ['rim', 'outer'].includes(s.zone) && s.home == null)) delete o.zone;
    if (Object.keys(o).some((k) => k !== 'by')) out.systems[id] = o;
  }
  const to = new Map(); // the file's numbers -> the numbers here: they stay in one row, whatever was cut out by hand
  for (const c of Array.isArray(x.added) ? x.added.slice(0, LIMITS.added) : []) {
    if (!c || !place(c.at) || !ZONES.some((z) => z.id === c.zone)) continue;
    const o = tidyLook(copyOf(c), c); o.at = spot(c.at); o.star ??= 'yellow'; o.layout ??= 'classic'; o.special ??= null;
    const team = (v) => Number.isInteger(v) && v >= 0 && v < ARMS;
    if (c.zone === 'inner') { if (!team(c.front)) continue; o.arm = -1; } else if (c.zone === 'fair') { if (!team(c.fair)) continue; o.arm = -1; delete o.front; } else if (c.zone === 'core') { o.arm = -1; delete o.front; } else { if (!team(c.arm)) continue; delete o.front; }
    o.seed = Number.isInteger(c.seed) && c.seed > 0 && c.seed < 2147483647 ? c.seed : seedFor(base, out); o.id = n + out.added.length; if (Number.isInteger(c.id)) to.set(c.id, o.id);
    o.name ??= nameOf(galaxyRand(o.seed), usedNames(base, out)); out.added.push(o);
  }
  for (const o of out.added) { const f = to.get(o.four); if (f !== undefined && team4(o.q)) o.four = f; else { delete o.four; delete o.q; } }
  const all = n + out.added.length, gen = new Set(base.lanes.map(key));
  for (const kind of ['add', 'cut']) for (const l of Array.isArray(x.lanes?.[kind]) ? x.lanes[kind] : []) {
    if (!Array.isArray(l) || l.length !== 2) continue; const [a, b] = l.map((i) => (i >= n ? to.get(i) : i)); if (![a, b].every((i) => Number.isInteger(i) && i >= 0 && i < all) || a === b) continue;
    const p = pair(a, b); if (gen.has(key(p)) === (kind === 'cut') && !out.lanes[kind].some((q) => key(q) === key(p))) out.lanes[kind].push(p);
  }
  if (Array.isArray(x.void)) out.void = tidyVoid(x.void); else delete out.void;
  for (const [id, r] of Object.entries(x.regions ?? {})) {
    if (!has(REGION, id) || !r || typeof r !== 'object') continue; const o = copyOf(r);
    if (place(r.move) && id !== 'core' && (r.move[0] || r.move[1])) o.move = spot(r.move); else delete o.move;
    if (num(r.turn) && round(r.turn)) o.turn = round(hold(r.turn, -Math.PI, Math.PI)); else delete o.turn;
    if (num(r.size) && round(r.size) !== 1) o.size = round(hold(r.size, ...LIMITS.size)); else delete o.size;
    for (const [k, m] of [['name', 40], ['story', LIMITS.story]]) { const w = words(r[k], m); if (w?.trim()) o[k] = w; else delete o[k]; }
    if (Object.keys(o).some((k) => k !== 'by')) out.regions[id] = o;
  }
  return out;
}
const team4 = (q) => Number.isInteger(q) && q >= 0 && q < ARMS, pair = (a, b) => [Math.min(a, b), Math.max(a, b)], key = ([a, b]) => `${a} ${b}`;
const usedNames = (base, shape) => new Set([...base.systems.map((s) => shape.systems[s.id]?.name ?? s.name), ...shape.added.map((s) => s.name)]);
const seedFor = (base, shape) => 1 + Math.floor(galaxyRand((Math.imul(base.seed, 48271) + (shape.added.length + 1) * 40503 + (shape.added.at(-1)?.seed ?? 0)) >>> 0)() * 2147483646);

const BEFORE = { 6: 508 }; // how many systems the older layouts had
export function carryShape(x, layout) { // numbers from there on were the shape's own
  const n = BEFORE[layout]; if (!n || !x || typeof x !== 'object') return x;
  const up = SIZE - n, id = (i) => (Number.isInteger(i) && i >= n ? i + up : i), out = copyOf(x);
  if (Array.isArray(out.added)) for (const a of out.added) if (a && typeof a === 'object') { a.id = id(a.id); if (a.four !== undefined) a.four = id(a.four); }
  for (const k of ['add', 'cut']) if (Array.isArray(out.lanes?.[k])) out.lanes[k] = out.lanes[k].map((l) => (Array.isArray(l) ? l.map(id) : l));
  return out;
}

export function shapeGalaxy(base, shape) {
  const systems = base.systems.map((s) => { const c = shape.systems[s.id] ?? {}, [x, y] = put(regionOf(s), shape, c.at ?? [s.x, s.y]), o = { ...s, x, y };
    for (const k of ['name', 'star', 'layout', 'special', 'zone', 'story', 'inside']) if (c[k] !== undefined) o[k] = c[k]; o.r = Math.sqrt(x * x + y * y); return o; });
  const islands = base.islands.map((i) => ({ ...i, ids: i.ids.slice(), gates: i.gates.slice(), wild: i.wild.slice() })), fronts = base.fronts.map((f) => f.slice()), fairs = base.fairs.map((f) => f.slice());
  for (const a of shape.added) {
    const [x, y] = put(regionOf(a), shape, a.at), o = { id: a.id, arm: a.arm ?? -1, x, y, zone: a.zone, name: a.name, star: a.star, layout: a.layout, special: a.special ?? null, seed: a.seed, r: Math.sqrt(x * x + y * y), added: true };
    if (a.zone === 'inner') { o.front = a.front; fronts[a.front].push(a.id); } else if (a.zone === 'fair') { o.fair = a.fair; o.spot = fairs[a.fair].length; fairs[a.fair].push(a.id); } else if (a.zone === 'wild') islands[a.arm].wild.push(a.id); else if (a.zone !== 'core') islands[a.arm].ids.push(a.id);
    for (const k of ['story', 'inside']) if (a[k] !== undefined) o[k] = a[k]; systems.push(o);
  }
  const cut = new Set(shape.lanes.cut.map(key)), lanes = [...base.lanes.filter((l) => !cut.has(key(l))), ...shape.lanes.add].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const near = systems.map(() => []); for (const [i, j] of lanes) { near[i].push(j); near[j].push(i); }
  const path = (a, b) => { const from = new Map([[a, -1]]), q = [a];
    for (let n = 0; n < q.length; n++) { const i = q[n]; if (i === b) { const p = []; for (let k = b; k !== -1; k = from.get(k)) p.unshift(k); return p; } for (const j of near[i]) if (!from.has(j)) { from.set(j, i); q.push(j); } }
    return null; };
  return { ...base, systems, lanes, near, path, islands, fronts, fairs, shaped: true };
}

// ---- the same on all four sides: the galaxy is one side turned four times (galaxy.js)
const SIDES = new WeakMap();
function sides(base) {
  let m = SIDES.get(base); if (m) return m; m = new Map();
  const four = (ids) => ids.forEach((id, k) => m.set(id, ids.map((_, q) => ids[(k + q) % ARMS]))), each = (f) => Array.from({ length: ARMS }, (_, k) => f(k));
  const rows = (lists) => lists[0].forEach((_, i) => four(lists.map((l) => l[i])));
  rows(base.islands.map((i) => i.ids)); rows(base.islands.map((i) => i.wild)); rows(base.fronts); rows(base.fairs); rows(base.halls); four(base.aeries); four(base.owns);
  four(each((k) => 1 + k)); four(each((k) => 5 + k)); const field = base.systems.filter((s) => s.zone === 'core' && !s.heart && !s.landing).length;
  for (let i = 0; i < Math.floor(field / ARMS); i++) four(each((k) => 9 + k * Math.floor(field / ARMS) + i)); m.set(0, [0, 0, 0, 0]);
  SIDES.set(base, m); return m;
}
export function twins(base, shape, id) {
  if (id < base.systems.length) return sides(base).get(id) ?? null;
  const a = shape.added[id - base.systems.length]; if (!a || a.four === undefined) return null;
  const all = shape.added.filter((o) => o.four === a.four); return all.length === ARMS ? Array.from({ length: ARMS }, (_, q) => all.find((o) => o.q === (a.q + q) % ARMS).id) : null;
}
const turned = ([x, y], q) => { for (let i = 0; i < q; i++) [x, y] = [-y, x]; return [x, y]; };
const regionTurned = (id, q) => (id === 'core' ? id : `${REGION[id].kind}${(REGION[id].k + q) % ARMS}`);
const many = (base, shape, id, all) => (all && twins(base, shape, id)) || [id];
const entry = (shape, base, id) => { if (id >= base.systems.length) return shape.added[id - base.systems.length]; return shape.systems[id] ??= {}; };
const zoneNow = (base, shape, id) => { const s = base.systems[id] ?? shape.added[id - base.systems.length]; return { ...s, zone: shape.systems[id]?.zone ?? s.zone }; };

export function moveTo(base, shape, id, [x, y], all = true) {
  const out = copyOf(shape), s = zoneNow(base, shape, id); if (s.heart) return shape;
  many(base, shape, id, all).forEach((i, q) => { const t = zoneNow(base, shape, i); entry(out, base, i).at = spot(unput(regionOf(t), out, turned([x, y], q))); entry(out, base, i).by = 'person'; });
  return out;
}
export function change(base, shape, id, set, all = true, by = 'person') {
  const out = copyOf(shape), own = new Set(['name', 'story', 'inside']); // a name and a story belong to one system alone
  many(base, shape, id, all).forEach((i, q) => { const e = entry(out, base, i), g = base.systems[i];
    for (const [k, v] of Object.entries(set)) { if (q && own.has(k)) continue; if (g && (v === g[k] || (v == null && k !== 'special') || v === '')) delete e[k]; else e[k] = v; } e.by = by; });
  return tidyShape(out, base);
}
export function laneSwitch(base, shape, a, b, all = true, on = null) { // on: true, false, or null: the other way
  const gen = new Set(base.lanes.map(key)), out = copyOf(shape), isOn = (p) => (gen.has(key(p)) ? !out.lanes.cut.some((q) => key(q) === key(p)) : out.lanes.add.some((q) => key(q) === key(p)));
  const want = on ?? !isOn(pair(a, b)), ta = all && twins(base, shape, a), tb = all && twins(base, shape, b);
  const list = ta && tb ? ta.map((i, q) => pair(i, tb[q])) : [pair(a, b)];
  for (const p of list) { if (p[0] === p[1] || isOn(p) === want) continue; const k = key(p), where = gen.has(k) ? 'cut' : 'add'; if ((where === 'add') === want) out.lanes[where].push(p); else out.lanes[where] = out.lanes[where].filter((q) => key(q) !== k); }
  return out;
}
const zoneIndex = (z) => ['rim', 'outer', 'inner', 'core'].indexOf(z === 'wild' ? 'inner' : z === 'fair' ? 'rim' : z);
export function addSystem(base, shape, [x, y], { to, star, layout, special, name, story, by = 'person' } = {}, all = true) { // to: the system its first lane goes to, and whose zone it takes
  if (shape.added.length + (all ? ARMS : 1) > LIMITS.added) return null;
  const out = copyOf(shape), first = base.systems.length + out.added.length, used = usedNames(base, shape), tw = all && twins(base, shape, to), T = tw && !tw.every((i) => i === to) ? tw : to === 0 && all ? tw : [to];
  const rand = galaxyRand(seedFor(base, shape)), zi = zoneIndex(zoneNow(base, shape, to).zone), look = { star: star ?? pick(STARS, zi, rand), layout: layout ?? pick(LAYOUTS, zi, rand), special: special ?? null };
  T.forEach((near, q) => {
    const n = zoneNow(base, shape, near), o = { id: base.systems.length + out.added.length, at: spot(unput(regionOf(n), out, turned([x, y], q))), zone: n.zone, arm: ['inner', 'core', 'fair'].includes(n.zone) ? -1 : n.arm, ...look, name: '', seed: seedFor(base, out), by };
    if (n.zone === 'inner') o.front = n.front; if (n.zone === 'fair') o.fair = n.fair; if (T.length > 1) { o.four = first; o.q = q; }
    o.name = !q && name && !used.has(name) ? words(name, LIMITS.name) : nameOf(rand, used); used.add(o.name); if (!q && story) o.story = words(story, LIMITS.story);
    out.added.push(o); out.lanes.add.push(pair(near, o.id));
  });
  return { shape: out, id: first };
}
export function freeSpot(gal, [x, y], gap = 0.022) { // the nearest place to this one that keeps its distance from every system
  for (let i = 0; i < 400; i++) { const d = 0.0025 * Math.sqrt(i) * 1.6, a = i * 2.39996, u = x + cos(a) * d, v = y + sin(a) * d; if (gal.systems.every((s) => (s.x - u) ** 2 + (s.y - v) ** 2 >= gap * gap)) return [u, v]; } return [x, y];
}
export function grow(base, shape, from, line, all = true) { // an arm: new systems along a line drawn on the map, each with a lane to the one before
  let at = null, to = from, out = shape; const ids = [];
  for (const p of line) {
    if (!at) { at = p; continue; } let d = Math.hypot(p[0] - at[0], p[1] - at[1]);
    while (d >= LIMITS.step) { const k = LIMITS.step / d, next = [at[0] + (p[0] - at[0]) * k, at[1] + (p[1] - at[1]) * k], side = (galaxyRand(base.seed + out.added.length * 7 + 3)() - 0.5) * 0.024, l = d || 1;
      const a = addSystem(base, out, [next[0] - (p[1] - at[1]) / l * side, next[1] + (p[0] - at[0]) / l * side], { to }, all); if (!a) return { shape: out, ids };
      out = a.shape; to = a.id; ids.push(a.id); at = next; d = Math.hypot(p[0] - at[0], p[1] - at[1]); }
  }
  return { shape: out, ids };
}
export function removeSystem(base, shape, id, all = true) { // only a new one: the generated ones keep their numbers, the players' records hang on them
  const n = base.systems.length; if (id < n) return shape;
  const gone = new Set(many(base, shape, id, all)), out = copyOf(shape); out.added = out.added.filter((a) => !gone.has(a.id)); const to = new Map(out.added.map((a, i) => [a.id, n + i]));
  const fix = (i) => (i < n ? i : to.get(i)); for (const k of ['add', 'cut']) out.lanes[k] = out.lanes[k].map(([a, b]) => [fix(a), fix(b)]).filter(([a, b]) => a !== undefined && b !== undefined).map(([a, b]) => pair(a, b));
  const fours = new Map(); for (const a of out.added) if (a.four !== undefined) fours.set(a.four, Math.min(fours.get(a.four) ?? Infinity, to.get(a.id)));
  for (const a of out.added) { a.id = to.get(a.id); if (a.four !== undefined) a.four = fours.get(a.four); } return out;
}
export function plain(base, shape, id, all = true) { // as it was generated, its lanes too
  const out = copyOf(shape), ids = new Set(many(base, shape, id, all)); for (const i of ids) delete out.systems[i];
  out.lanes.cut = out.lanes.cut.filter(([a, b]) => !ids.has(a) && !ids.has(b)); out.lanes.add = out.lanes.add.filter(([a, b]) => a >= base.systems.length || b >= base.systems.length || (!ids.has(a) && !ids.has(b))); return out;
}
export function changeRegion(base, shape, id, set, all = true, by = 'person') { // set: { move, turn, size, name, story }; null or '' takes one away
  const out = copyOf(shape), own = new Set(['name', 'story']), list = all && id !== 'core' ? Array.from({ length: ARMS }, (_, q) => regionTurned(id, q)) : [id];
  list.forEach((r, q) => { const o = out.regions[r] ??= {}; for (const [k, v] of Object.entries(set)) { if (q && own.has(k)) continue; if (v == null || v === '') delete o[k]; else o[k] = k === 'move' ? turned(v, q) : v; } o.by = by; });
  return tidyShape(out, base);
}
export const changed = (shape, id, base) => id >= base.systems.length || has(shape.systems, id);
export const counts = (base, shape) => ({ all: base.systems.length + shape.added.length, added: shape.added.length, changed: Object.keys(shape.systems).length, lanes: shape.lanes.add.length + shape.lanes.cut.length, regions: Object.keys(shape.regions).length });

// ---- checks: what the game's rules need (walls.js, docs/lms/galaxy.md)
export function laneWhy(gal, a, b) {
  const s = gal.systems[a], t = gal.systems[b], ra = regionOf(s), rb = regionOf(t); if (ra === rb) return null;
  const by = (kind) => [s, t].find((o) => REGION[regionOf(o)].kind === kind), isl = by('island'), wild = by('wild'), front = by('front'), core = by('core');
  if (REGION[ra].kind === REGION[rb].kind) return front ? 'two battle zones only meet in the core' : by('fair') ? 'no lane joins two fairs: the ferry goes between them' : `no lane joins two teams' ${isl ? 'islands' : 'wilds'}`;
  if (by('fair')) return 'no lane leads to a fair: only the ferry goes there, as near for every team';
  if (isl && core) return 'an island reaches the core only through its wilds or a battle zone';
  if (wild && front) return 'the wilds are one team\'s own: no lane to a battle zone';
  if (core && !core.landing) return 'the way into the core is over a landing';
  if (isl && isl.zone !== 'outer' && !isl.hall) return 'out of an island only from its gate side, past the ion veil';
  if (isl && front && front.front !== isl.arm && (front.front + 1) % ARMS !== isl.arm) return 'that battle zone lies between two other teams';
  if (((isl && wild) || (wild && core)) && (isl ?? core)[isl ? 'arm' : 'door'] !== wild.arm) return `these are the ${TEAMS[wild.arm].name} team's wilds`;
  return null;
}
const steps = (gal, from) => { const d = Array(gal.systems.length).fill(-1), q = [from]; d[from] = 0; for (let n = 0; n < q.length; n++) for (const j of gal.near[q[n]]) if (d[j] < 0) { d[j] = d[q[n]] + 1; q.push(j); } return d; };
export function checkGalaxy(base, shape, gal = shapeGalaxy(base, shape)) {
  const out = [], S = gal.systems, add = (how, what, at = []) => out.push({ how, what, at }), N = (i) => S[i].name, touched = (i) => changed(shape, i, base) || !isPlain(shape.regions[regionOf(S[i])]);
  const dist = gal.homes.map((h) => steps(gal, h)), was = steps(base, base.homes[0])[0];
  const fair = gal.fairs.map((f) => steps(gal, f[0])); // the ferry goes to each of them
  const lost = S.filter((s) => (s.zone === 'fair' ? fair[s.fair] : dist[0])[s.id] < 0).map((s) => s.id);
  if (lost.length) add('wrong', `${lost.length === 1 ? `${N(lost[0])} has` : `${lost.length} systems have`} no way to the rest of the galaxy`, lost);
  for (const [a, b] of gal.lanes) { const why = laneWhy(gal, a, b); if (why) add('wrong', `The lane ${N(a)} to ${N(b)}: ${why}`, [a, b]); }
  const uneven = (word, list, how = 'wrong') => { if (new Set(list).size > 1) add(how, `Not the same for every team: ${word} ${list.map((v, k) => `${TEAMS[k].name} ${v < 0 ? 'none' : v}`).join(', ')}`, gal.homes.slice()); };
  const nearest = (k, ok) => S.reduce((m, s) => (ok(s) && dist[k][s.id] >= 0 && (m < 0 || dist[k][s.id] < m) ? dist[k][s.id] : m), -1);
  uneven('lanes from home to the Heart:', dist.map((d) => d[0])); uneven('lanes from home to a battle zone:', dist.map((_, k) => nearest(k, (s) => s.zone === 'inner')));
  uneven('systems of its own:', gal.islands.map((i) => i.ids.length + i.wild.length), 'look'); uneven('special places of its own:', gal.islands.map((i) => [...i.ids, ...i.wild].filter((j) => S[j].special).length), 'look');
  if (dist[0][0] >= 0 && dist[0][0] < was) add('look', `The way from home to the Heart is ${was - dist[0][0]} lanes shorter now: ${dist[0][0]} instead of ${was}`, [gal.homes[0], 0]);
  for (const s of S) if (touched(s.id) && gal.near[s.id].length > LIMITS.lanes) add('look', `${s.name} has ${gal.near[s.id].length} lanes: more than ${LIMITS.lanes} is hard to read on a phone`, [s.id]);
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const dx = S[i].x - S[j].x, dy = S[i].y - S[j].y; if (dx * dx + dy * dy >= LIMITS.near ** 2 || (!touched(i) && !touched(j))) continue;
    const g = base.systems, d0 = g[i] && g[j] ? Math.hypot(g[i].x - g[j].x, g[i].y - g[j].y) : Infinity; if (Math.hypot(dx, dy) < d0 - 1e-3) add('look', `${N(i)} and ${N(j)} lie so close that a finger can't tell them apart`, [i, j]); }
  const names = new Map(); for (const s of S) if (s.name !== AERIE.name && s.own == null) { const n = s.name.toLowerCase(); names.set(n, [...(names.get(n) ?? []), s.id]); }
  for (const ids of names.values()) if (ids.length > 1) add('wrong', `${ids.length} systems are called ${N(ids[0])}: every name is there once`, ids);
  for (const s of S) if (s.special === 'haven' && s.zone === 'rim') add('look', `${s.name} is a pirate haven on the home side, where no pirates come: it does nothing there`, [s.id]);
  for (const [a, b] of gal.lanes) { const d = Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y); if (d > LIMITS.long && (touched(a) || touched(b) || a >= base.systems.length || b >= base.systems.length)) add('look', `The lane ${N(a)} to ${N(b)} is very long: a jump costs ${Math.round(20 + 600 * d)} energy`, [a, b]); }
  const far = S.filter((s) => touched(s.id) && s.r > 1.1).map((s) => s.id); if (far.length) add('look', `${far.length === 1 ? `${N(far[0])} lies` : `${far.length} systems lie`} outside the galaxy's edge`, far);
  return out.sort((p, q) => (p.how === 'wrong' ? 0 : 1) - (q.how === 'wrong' ? 0 : 1));
}

// ---- ideas: what an AI answers with, one at a time, each taken or left by a person
export function findSystem(gal, v) { if (Number.isInteger(v)) return gal.systems[v] ? v : -1; const n = String(v ?? '').trim().toLowerCase(); return n ? gal.systems.findIndex((s) => s.name.toLowerCase() === n) : -1; }
export function takeIdea(base, shape, idea) {
  const gal = shapeGalaxy(base, shape), all = idea?.all === true, sys = (v) => { const i = findSystem(gal, v); if (i < 0) throw new Error(`there is no system called ${v}`); return i; }, by = 'ai';
  const one = (table, v, word) => { if (v !== undefined && v !== null && !has(table, v)) throw new Error(`${v} is no ${word}`); };
  try {
    if (!idea || typeof idea !== 'object') throw new Error('it is empty');
    one(STARS, idea.star, 'kind of star'); one(LAYOUTS, idea.layout, 'inside'); one(SPECIALS, idea.special, 'special place');
    if (idea.name !== undefined && (typeof idea.name !== 'string' || !idea.name.trim() || idea.name.length > (idea.do === 'region' ? 40 : idea.do === 'void' ? VOID_LIMITS.name : LIMITS.name))) throw new Error('its name does not fit');
    if (idea.name && !['region', 'void'].includes(idea.do)) { const i = findSystem(gal, idea.name); if (i >= 0 && !(idea.do === 'change' && i === findSystem(gal, idea.system))) throw new Error(`${idea.name} is a system already`); }
    if (idea.do === 'change') { const i = sys(idea.system), set = {}; for (const k of ['name', 'star', 'layout', 'special', 'story']) if (idea[k] !== undefined) set[k] = idea[k]; if (!Object.keys(set).length) throw new Error('it changes nothing'); return { shape: change(base, shape, i, set, all, by), at: [i] }; }
    if (idea.do === 'new') { const to = sys(idea.near), s = gal.systems[to], off = place(idea.offset) ? idea.offset.map((v) => hold(v, -0.15, 0.15)) : [0.035, 0.02], r = addSystem(base, shape, freeSpot(gal, [s.x + off[0], s.y + off[1]]), { to, star: idea.star, layout: idea.layout, special: idea.special, name: idea.name?.trim(), story: idea.story, by }, all);
      if (!r) throw new Error(`there is room for ${LIMITS.added} new systems`); return { shape: r.shape, at: [r.id, to] }; }
    if (idea.do === 'lane' || idea.do === 'cut') { const a = sys(idea.from), b = sys(idea.to), on = idea.do === 'lane'; if (a === b) throw new Error('a lane needs two systems'); if (gal.near[a].includes(b) === on) throw new Error(on ? 'that lane is there already' : 'there is no such lane'); const why = on && laneWhy(gal, a, b); if (why) throw new Error(why); return { shape: laneSwitch(base, shape, a, b, all, on), at: [a, b] }; }
    if (idea.do === 'region') { if (!has(REGION, idea.region)) throw new Error(`there is no region ${idea.region}`); const set = {}; for (const k of ['name', 'story', 'turn', 'size', 'move']) if (idea[k] !== undefined) set[k] = idea[k]; if (!Object.keys(set).length) throw new Error('it changes nothing'); return { shape: changeRegion(base, shape, idea.region, set, all, by), at: gal.systems.filter((s) => regionOf(s) === idea.region).map((s) => s.id), region: idea.region }; }
    if (idea.do === 'void') { one(VOID, idea.kind, 'thing for the void'); if (!has(VOID, idea.kind ?? '') || !place(idea.at)) throw new Error('it needs a kind and a place'); const r = addThing(base, shape, idea.kind, idea.at, { ...(num(idea.size) ? { size: idea.size } : {}), name: idea.name, story: idea.story, by }); if (!r) throw new Error(`there is room for ${VOID_LIMITS.things} things in the void`); return { shape: r.shape, at: [], thing: r.id }; }
    throw new Error('it says nothing this page can do');
  } catch (e) { return { error: e.message }; }
}
export const IDEAS_KIND = 'pointella-galaxy-ideas';
export function readIdeas(text) { // an answer may have words round it
  let x = null; try { x = JSON.parse(text); } catch { const a = String(text).indexOf('{'), b = String(text).lastIndexOf('}'); try { x = JSON.parse(String(text).slice(a, b + 1)); } catch { return null; } }
  const list = Array.isArray(x) ? x : x?.kind === IDEAS_KIND ? x.ideas : null; return Array.isArray(list) && list.length ? list.slice(0, 60) : null;
}
const list = (table) => Object.entries(table).map(([k, v]) => `${k} (${v.name})`).join(', ');
export function briefFor(base, shape, { region = null, title = '', story = '', wish = '' } = {}) {
  const free = (s) => s.hall == null && s.own == null, gal = shapeGalaxy(base, shape), S = gal.systems, C = counts(base, shape), rows = S.filter((s) => (region ? regionOf(s) === region : s.special || s.story || s.added) && free(s));
  const line = (s) => `${s.name} | ${regionOf(s)} ${s.zone} | ${s.star}, ${s.layout}${s.special ? `, ${s.special}` : ''} | ${s.x.toFixed(3)}, ${s.y.toFixed(3)} | lanes: ${gal.near[s.id].map((i) => S[i].name).join(', ')}${s.story ? ` | story: ${s.story.replace(/\s+/g, ' ')}` : ''}`;
  return `You help a person shape the galaxy of the space strategy game Last Man Standing. You propose; the person looks at each idea on the map and takes it or leaves it. Give it a human flavour: places people remember, stories that hang together, small changes rather than many.

${wish ? `What the person wants: ${wish}\n\n` : ''}The galaxy${title ? ` "${title}"` : ''}: ${S.filter(free).length} systems to shape, joined by lanes (${S.length - S.filter(free).length} more are the teams' halls. Leave those alone; a lane may name one), the edge is 1 away from the middle. Four teams (${TEAMS.map((t) => t.name).join(', ')}) have an island each: the rim is its safe home side, outer its gate side. Each team's wilds lead from its island to the core. Four battle zones lie between neighbouring islands. The Heart is the middle of the core.${story ? `\nIts story so far: ${story}` : ''}
${REGIONS.map((r) => { const o = shape.regions[r.id]; return `${r.id}: ${regionName(r.id, shape)}, ${S.filter((s) => regionOf(s) === r.id && free(s)).length} systems${o?.story ? `. Story: ${o.story.replace(/\s+/g, ' ')}` : ''}`; }).join('\n')}

Rules:
- Every team has the same: as many lanes to the Heart and to a battle zone. A change to stars, places or lanes on one team's side goes on all four: "all": true. Names and stories are for one system alone.
- No lane joins two teams' islands. Out of an island only from its gate side. Into the core only over a landing.
- Every name is there once, at most ${LIMITS.name} letters, made up. Never a player's or a real person's name, never another company's game, brand or world.
- Stories: plain words, one to four sentences, what a player could see or find there. No dashes as punctuation.
- Stars: ${list(STARS)}.
- Inside: ${list(LAYOUTS)}.
- In the void between the regions, scenery only, no lanes: ${list(VOID)}. "size" is a share of the galaxy, ${VOID_LIMITS.size.join(' to ')}.
- Special places, about one system in ten: ${list(SPECIALS)}. No pirate haven on the rim.

${region ? `The systems of ${regionName(region, shape)}` : 'The systems with something special'} (name | region and zone | star, inside, special | place | lanes):
${rows.map(line).join('\n')}

Answer with JSON only, 3 to 12 ideas, each with a short "why" for the person:
{"kind":"${IDEAS_KIND}","form":1,"ideas":[
{"do":"change","system":"${rows[0]?.name ?? S[0].name}","name":"...","star":"blue","layout":"nebula","special":"ruin","story":"...","why":"..."},
{"do":"new","near":"${rows[0]?.name ?? S[0].name}","offset":[0.03,0.02],"name":"...","star":"red","story":"...","all":true,"why":"..."},
{"do":"lane","from":"...","to":"...","all":true,"why":"..."},
{"do":"cut","from":"...","to":"...","all":true,"why":"..."},
{"do":"region","region":"${region ?? 'island0'}","name":"...","story":"...","why":"..."},
{"do":"void","kind":"cloud","at":[0.4,0.05],"size":0.15,"name":"...","story":"...","why":"..."}
]}
Leave out what an idea does not change.`;
}
