// A station's five rooms (docs/interior-designer.md): what an interior is, what can be in it, and what is wrong with one. No three.js,
// no DOM: the page, the tests and tools/station/check.mjs read the same rules.
//
//   an interior   { rooms: { bridge: { paint: { floor: '#…' }, items: [item, ...] }, ... }, hall: { paint } }      hall: the corridor and the hull
//   an item       { part, at: [x, z], turn, size, level, colour, by }   on the room's own floor: its middle is 0, 0, its door at -x, space at +x
//     turn: degrees; size: 1 as made; level: from this ship level on (left out: from the start); by: 'person' or 'ai'
//
//   tidyInterior(x)            only what can be, all five rooms
//   checkInterior(x)           what a person or an AI should look at: findings (src/studio/file.js), at: { room, i }
//   footprint(item)            the floor it takes, corners [x, z]      settle(room, item)   moved to where it can be: inside, on its wall
//   findPlace(room, items, item)   the free place nearest to where it is, or null
//   roomOpen(room, level)     from its `opens` on; before, it is dark and nobody goes in
//   pipesOf(items)             [[tank, smelter], ...]      captainsAt(interior, level)   the chairs with a captain
import { finding } from '../studio/file.js';
import { PARTS } from './parts.js';

export const LEVELS = 15, LIMITS = { items: 30, size: [0.5, 2] }, AREAS = ['floor', 'walls', 'trim', 'light'], RING = 21.5, DOOR = 1.1;
export const HUB = { inner: 8, outer: 10, rail: 1.1 }, RIM = RING + 11.4; // the corridor round the lift and its railing; the hull's edge. Between them there is room on the deck for the names (signs.js)
const round = (r, n = 40) => Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }), square = (h, c = 1.3) => [[h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c], [-h + c, -h], [h - c, -h]];
export const ROOMS = {
  bridge: { title: 'Bridge', opens: 1, about: 'Captains\' chairs round a table that shows the galaxy', reach: 7.2, line: round(7.2), high: 4.4, paint: { floor: '#28324a', walls: '#33405e', trim: '#8fa3c8', light: '#9ad0ff' } },
  hangar: { title: 'Hangar', opens: 1, about: 'Fleets dock here and refill', reach: 6.6, line: square(6.6), high: 5.4, paint: { floor: '#262f42', walls: '#2f3b55', trim: '#8296bd', light: '#5ef0a0' } },
  refinery: { title: 'Refinery', opens: 4, about: 'Ore, ice and gas go in, alloy and fuel come out', reach: 6.4, line: square(6.4), high: 4.8, paint: { floor: '#2d2f3b', walls: '#3c3a48', trim: '#a08f7c', light: '#ffb347' } },
  engine: { title: 'Engine room', opens: 8, sign: 'Engine', about: 'The reactor and its rings', reach: 7, line: square(7), high: 6.2, paint: { floor: '#212b45', walls: '#2a3a63', trim: '#7d97cf', light: '#408cff' } },
  observ: { title: 'Observatory', opens: 11, about: 'A dome to the stars', reach: 6.6, line: round(6.6), high: 1.2, dome: true, paint: { floor: '#2b2a45', walls: '#3a3760', trim: '#a498c8', light: '#b388eb' } },
};
export const HALL = { title: 'The ship', paint: { floor: '#222c44', walls: '#2b3650', trim: '#7f93bb', light: '#408cff' } };
Object.values(ROOMS).forEach((R, k) => { R.ang = k / 5 * Math.PI * 2; R.x = Math.cos(R.ang) * RING; R.z = Math.sin(R.ang) * RING; });

const two = (v) => Math.round(v * 100) / 100, num = (v, or) => (typeof v === 'number' && Number.isFinite(v) ? v : or), hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const HEX = /^#[0-9a-f]{6}$/i, paintOf = (p) => Object.fromEntries(AREAS.filter((a) => HEX.test(p?.[a] ?? '')).map((a) => [a, p[a].toLowerCase()]));
export const layer = (item) => PARTS[item.part].on ?? 'floor';

export function footprint({ part, at, turn = 0, size = 1 }) {
  const { foot } = PARTS[part], a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), pts = typeof foot === 'number' ? round(foot, 12) : [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => [x * foot[0] / 2, z * foot[1] / 2]);
  return pts.map(([x, z]) => [at[0] + (x * c + z * s) * size, at[1] + (z * c - x * s) * size]);
}
const edges = (line) => line.map((a, k) => { const b = line[(k + 1) % line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], l }; }); // n: into the room
const deep = (e, [x, z]) => (x - e.a[0]) * e.n[0] + (z - e.a[1]) * e.n[1]; // how far inside this wall
const apart = (A, B, gap) => [A, B].some((L) => edges(L).some((e) => { const side = Math.sign(L.reduce((s, q) => s + deep(e, q), 0)) || 1, other = L === A ? B : A; return other.every((q) => deep(e, q) * side <= gap); })); // a wall of one with the other whole behind it
export const meet = (a, b, gap = 0.02) => layer(a) === layer(b) && layer(a) !== 'air' && !apart(footprint(a), footprint(b), gap);
const doorway = (R) => [[-R.reach, -DOOR], [-R.reach + 1.3, -DOOR], [-R.reach + 1.3, DOOR], [-R.reach, DOOR]];
const inDoor = (R, item) => layer(item) === 'floor' && !apart(footprint(item), doorway(R), 0.02);
const outside = (R, item) => layer(item) === 'floor' && footprint(item).some((q) => edges(R.line).some((e) => deep(e, q) < -0.02));

export function settle(room, item) {
  const R = ROOMS[room]; let [x, z] = item.at;
  if (layer(item) === 'wall') { // to the nearest wall, looking into the room
    const w = PARTS[item.part].foot[1] / 2 * (item.size ?? 1); let best = null; for (const e of edges(R.line)) { const u = (x - e.a[0]) * (e.b[0] - e.a[0]) / e.l + (z - e.a[1]) * (e.b[1] - e.a[1]) / e.l, k = e.l > 2 * w ? hold(u, w, e.l - w) : e.l / 2, p = [e.a[0] + (e.b[0] - e.a[0]) * k / e.l, e.a[1] + (e.b[1] - e.a[1]) * k / e.l], away = Math.hypot(p[0] - x, p[1] - z); if (R.line.length < 20 && e.l < 2 * w) continue; if (!best || away < best.away) best = { p, away, e }; }
    const round = R.line.length >= 20, a = Math.atan2(z, x), p = round ? [Math.cos(a) * R.reach * 0.985, Math.sin(a) * R.reach * 0.985] : best.p, n = round ? [-Math.cos(a), -Math.sin(a)] : best.e.n; return { ...item, at: p.map(two), turn: Math.round(Math.atan2(-n[1], n[0]) * 180 / Math.PI) };
  }
  for (let k = 0; k < 6; k++) for (const e of edges(R.line)) { const least = Math.min(...(layer(item) === 'air' ? [[x, z]] : footprint({ ...item, at: [x, z] })).map((q) => deep(e, q))); if (least < 0) { x -= e.n[0] * least; z -= e.n[1] * least; } }
  return { ...item, at: [two(x), two(z)] };
}
export function findPlace(room, items, item) {
  const R = ROOMS[room], fine = (it) => !outside(R, it) && !inDoor(R, it) && !items.some((o) => meet(o, it)), [x, z] = item.at;
  for (let r = 0; r < R.reach * 2; r += 0.35) for (let k = 0, n = Math.max(1, Math.round(r * 9)); k < n; k++) { const a = k / n * Math.PI * 2, it = settle(room, { ...item, at: [x + Math.cos(a) * r, z + Math.sin(a) * r] }); if (fine(it)) return it; }
  return null;
}

function tidyItem(room, x) {
  if (!x || !Object.hasOwn(PARTS, x.part)) return null; const { part, at, turn, size, level, colour, by, ...other } = x, lv = Math.round(num(level, 1)), k = two(hold(num(size, 1), ...LIMITS.size)), t = Math.round(num(turn, 0)) % 360;
  const item = { part, at: [num(at?.[0], 0), num(at?.[1], 0)].map((v) => two(hold(v, -ROOMS[room].reach, ROOMS[room].reach))), ...(t ? { turn: t < 0 ? t + 360 : t } : {}), ...(k !== 1 ? { size: k } : {}), ...(lv > 1 ? { level: Math.min(LEVELS, lv) } : {}), ...(HEX.test(colour ?? '') ? { colour: colour.toLowerCase() } : {}), ...(by === 'ai' || by === 'person' ? { by } : {}) };
  return { ...other, ...item }; // keys other tools wrote stay
}
export function tidyInterior(x) {
  if (!x || typeof x !== 'object' || !x.rooms || typeof x.rooms !== 'object') return null; const { rooms, hall, ...other } = x;
  return { ...other, rooms: Object.fromEntries(Object.keys(ROOMS).map((id) => { const { paint, items, ...more } = rooms[id] ?? {}; return [id, { ...more, paint: paintOf(paint), items: (Array.isArray(items) ? items : []).map((it) => tidyItem(id, it)).filter(Boolean).slice(0, LIMITS.items) }]; })), hall: { ...hall, paint: paintOf(hall?.paint) } };
}

export const open = (item, level) => (item.level ?? 1) <= level;
export const roomOpen = (room, level) => ROOMS[room].opens <= level; // a room is there from the start, but dark until its level
export const captainsAt = (x, level) => Object.entries(x.rooms).flatMap(([room, r]) => (!roomOpen(room, level) ? [] : r.items).flatMap((it, i) => (PARTS[it.part].seat && open(it, level) ? [{ room, i }] : [])));
export function pipesOf(items) { const pots = items.map((it, i) => [it, i]).filter(([it]) => it.part === 'smelter'), far = (a, b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]); return items.flatMap((it, i) => (it.part !== 'tank' || !pots.length ? [] : [[i, pots.reduce((a, b) => (far(b[0], it) < far(a[0], it) ? b : a))[1]]])); }

// the floor as a grid: where a person `body` thick can stand, everything that stands on the floor in the way
//   cell, n: from -n to n both ways; free(i, j); at(i): metres
const CELL = 0.3, BODY = 0.26;
export function floorOf(room, items, body = BODY, cell = CELL) {
  const R = ROOMS[room], n = Math.ceil(R.reach / cell), at = (i) => i * cell, wide = 2 * n + 1, known = new Int8Array(wide * wide), walls = edges(R.line);
  const solid = items.filter((it) => layer(it) === 'floor').map((it) => { const E = edges(footprint(it)); return { E, side: Math.sign(deep(E[0], E[2].a)) || 1 }; });
  const clear = (x, z) => !walls.some((e) => deep(e, [x, z]) < body) && !solid.some(({ E, side }) => E.every((e) => deep(e, [x, z]) * side > -body));
  const key = (i, j) => (i + n) * wide + j + n, free = (i, j) => { if (Math.abs(i) > n || Math.abs(j) > n) return false; const k = key(i, j); if (!known[k]) known[k] = clear(at(i), at(j)) ? 1 : 2; return known[k] === 1; };
  return { cell, n, at, key, free, clear };
}
// where a person can walk to from the door
export function walkable(room, items) {
  const { n, at, key, free } = floorOf(room, items), been = new Set(), todo = [];
  for (let i = -n; i <= -n + 5; i++) for (let j = -3; j <= 3; j++) if (free(i, j) && !been.has(key(i, j))) { been.add(key(i, j)); todo.push([i, j]); }
  while (todo.length) { const [i, j] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (been.has(key(x, y)) || !free(x, y)) continue; been.add(key(x, y)); todo.push([x, y]); } }
  return ([x, z], reach = 0.6) => { const r = Math.ceil(reach / CELL), i = Math.round(x / CELL), j = Math.round(z / CELL); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.hypot(at(i + a) - x, at(j + b) - z) <= reach && been.has(key(i + a, j + b))) return true; return false; };
}

export function checkInterior(x) {
  const out = [], tell = (how, what, room, i) => out.push(finding(how, what, { room, i })), name = (it) => PARTS[it.part].title;
  for (const [room, { items }] of Object.entries(x.rooms)) {
    const R = ROOMS[room], go = walkable(room, items);
    items.forEach((it, i) => {
      if (outside(R, it)) tell('wrong', `${name(it)} sticks out through the wall`, room, i);
      if (inDoor(R, it)) tell('wrong', `${name(it)} stands in the door`, room, i);
      for (let k = i + 1; k < items.length; k++) if (meet(it, items[k])) tell('wrong', `${name(it)} and ${name(items[k])} stand in each other`, room, i);
      if (it.part === 'halo' && !items.some((o) => o.part === 'reactor' && Math.hypot(o.at[0] - it.at[0], o.at[1] - it.at[1]) < 0.3)) tell('look', 'An outer ring turns round nothing: put it over a reactor', room, i);
      if (it.part === 'tank' && !items.some((o) => o.part === 'smelter')) tell('look', 'A tank has no smelter in its room, so no pipe', room, i);
      if (PARTS[it.part].use) { const { foot } = PARTS[it.part], a = (it.turn ?? 0) * Math.PI / 180, k = it.size ?? 1, d = (typeof foot === 'number' ? foot : foot[0] / 2) * k + 0.45, all = typeof foot === 'number' ? Array.from({ length: 12 }, (_, q) => q / 12 * Math.PI * 2) : [a];
        if (!all.some((q) => go([it.at[0] + Math.cos(q) * d, it.at[1] - Math.sin(q) * d]))) tell('look', `Nobody can walk to ${name(it) === 'Captain\'s chair' ? 'a captain\'s chair' : `the ${name(it).toLowerCase()}`}`, room, i); }
    });
  }
  if (!captainsAt(x, 1).length) tell('look', 'No captain\'s chair is there from level 1 on', 'bridge', null);
  return out;
}
