// Who of the crew is where on a station, and how they get about (docs/interior-designer.md, "The crew"). No three.js, no DOM.
//
//   const W = createWalks(people, { rnd })      people: [{ id, speed (metres a second), wide (half a body, metres) }]
//     W.set(interior, level)      the rooms as they are now: who stands where something is now steps aside
//     W.at(k, t)                  person k at t seconds: { x, z, yaw, go 0..1 (walking), way (metres walked), room, out 0..1, spot }
//                                 in the ship; yaw: 0 looks along +z; room: null in the ring; out: how far through the door
//     W.think(t)                  plans the next walk of whoever has stood long enough. Call it every frame, before at()
//   roomPath(floor, from, to)     round everything in a room, or null       spotsOf(room, items, level)    where one can stop, and what for
//
// A walk is planned whole, with its times, and only taken if nobody is met on it: everybody's way is known ahead, so nobody has to
// stop for another or goes through one. In the ring they walk on the right.
import { PARTS } from './parts.js';
import { LEVELS, RING, ROOMS, roomOpen, floorOf, layer, open } from './rooms.js';

const RING_R = 9, LANE = 0.45, DOORSTEP = 0.75, TAU = Math.PI * 2, IDS = Object.keys(ROOMS), GAP = 0.12, STEP = 0.2;
export const TURN = 0.35, SIT = 0.9; // seconds to turn round, to sit down
const turn = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
export const inShip = (room, [x, z]) => { const R = ROOMS[room], c = Math.cos(R.ang), s = Math.sin(R.ang); return [R.x + x * c - z * s, R.z + x * s + z * c]; };

export function roomPath(F, from, to) { // over the grid, then the corners that are not needed left out
  const near = ([x, z]) => { const i = Math.round(x / F.cell), j = Math.round(z / F.cell); let best = null; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (F.free(i + a, j + b)) { const d = Math.hypot(F.at(i + a) - x, F.at(j + b) - z); if (!best || d < best.d) best = { d, c: [i + a, j + b] }; } return best?.c; };
  const A = near(from), B = near(to); if (!A || !B) return null;
  const goal = F.key(...B), cost = new Map([[F.key(...A), 0]]), back = new Map(), todo = [{ c: A, f: 0 }];
  while (todo.length) {
    let m = 0; for (let k = 1; k < todo.length; k++) if (todo[k].f < todo[m].f) m = k; const { c } = todo[m]; todo[m] = todo[todo.length - 1]; todo.pop(); const at = F.key(...c); if (at === goal) break;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if ((!a && !b) || !F.free(c[0] + a, c[1] + b) || (a && b && !(F.free(c[0] + a, c[1]) && F.free(c[0], c[1] + b)))) continue;
      const q = [c[0] + a, c[1] + b], k = F.key(...q), g = cost.get(at) + Math.hypot(a, b); if (g >= (cost.get(k) ?? Infinity) - 1e-9) continue;
      cost.set(k, g); back.set(k, c); todo.push({ c: q, f: g + Math.hypot(q[0] - B[0], q[1] - B[1]) });
    }
  }
  if (!cost.has(goal)) return null;
  const cells = [B]; while (F.key(...cells[0]) !== F.key(...A)) cells.unshift(back.get(F.key(...cells[0])));
  const pts = cells.map(([i, j]) => [F.at(i), F.at(j)]), sees = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.1); for (let k = 0; k <= n; k++) if (!F.clear(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n)) return false; return true; };
  if (F.clear(...from)) pts[0] = from; if (F.clear(...to)) pts[pts.length - 1] = to;
  const out = [pts[0]]; for (let i = 0; i < pts.length - 1;) { let k = pts.length - 1; while (k > i + 1 && !sees(pts[i], pts[k])) k--; out.push(pts[k]); i = k; }
  return out;
}
const soft = (pts, r = 0.45) => { // each corner cut a little: people do not turn on a point
  const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], toward = (p) => { const l = Math.hypot(p[0] - b[0], p[1] - b[1]) || 1, k = Math.min(0.45, r / l); return [b[0] + (p[0] - b[0]) * k, b[1] + (p[1] - b[1]) * k]; }, p = toward(a), q = toward(c); for (let k = 0; k <= 4; k++) { const u = k / 4; out.push([0, 1].map((n) => p[n] * (1 - u) ** 2 + 2 * b[n] * u * (1 - u) + q[n] * u * u)); } }
  if (pts.length > 1) out.push(pts[pts.length - 1]); return out;
};

export function spotsOf(room, items, level = LEVELS) { // before each thing, looking at it; on each place of a sofa; at the far wall, looking out
  const out = [];
  items.forEach((it, i) => {
    const P = PARTS[it.part]; if (!open(it, level) || layer(it) !== 'floor' || P.seat || it.part === 'plant' || it.part === 'lamp') return;
    const a = (it.turn ?? 0) * Math.PI / 180, k = it.size ?? 1, put = (x, z) => [it.at[0] + (x * Math.cos(a) + z * Math.sin(a)) * k, it.at[1] + (z * Math.cos(a) - x * Math.sin(a)) * k];
    if (P.rest) { P.rest.forEach(([x, y, z], n) => out.push({ i, n, kind: 'sit', at: put(P.foot[0] / 2 / k + 0.42 / k, z), seat: put(x, z), y: y * k, face: [Math.cos(a), -Math.sin(a)] })); return; }
    const round = typeof P.foot === 'number', d = (round ? P.foot : P.foot[0] / 2) + 0.55 / k;
    for (const q of round ? [0, 1.05, 2.1, 3.14, 4.2, 5.24] : [0]) { const at = put(Math.cos(q) * d, Math.sin(q) * d), l = Math.hypot(it.at[0] - at[0], it.at[1] - at[1]) || 1; out.push({ i, n: q, kind: P.kind, at, face: [(it.at[0] - at[0]) / l, (it.at[1] - at[1]) / l] }); }
  });
  for (const q of [-0.7, 0, 0.7]) { const r = ROOMS[room].reach - 0.95; out.push({ i: null, n: q, kind: 'view', at: [Math.cos(q) * r * (Math.abs(q) > 0 ? 1.05 : 1), Math.sin(q) * r], face: [1, 0] }); } // looking out
  return out;
}

export function createWalks(people, { rnd = Math.random } = {}) {
  let rooms = null; const who = people.map((p) => ({ ...p, plan: null, spot: null, until: 0 }));
  const doorIn = (room) => [-ROOMS[room].reach + 0.7, 0];
  // ---- a plan: points in the ship with the metres to each, begun at t0; `rooms`: where each stretch lies
  function planOf(p, legs, t0, spot) {
    const pts = [], where = []; for (const { room, line } of legs) for (const q of line) { const l = pts[pts.length - 1]; if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) < 1e-3) continue; pts.push(q); where.push(room); }
    const far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const long = far[far.length - 1], from = p.spot ? facing(p.spot) : 0, up = p.spot?.kind === 'sit' ? SIT : 0, down = spot.kind === 'sit' ? SIT : 0;
    return { pts, where, far, long, t0, walk: t0 + up + TURN, end: t0 + up + TURN + long / p.speed, done: t0 + up + TURN + long / p.speed + TURN + down, from, up, old: p.spot, spot };
  }
  const facing = (s) => { const [a, b] = [inShip(s.room, [0, 0]), inShip(s.room, s.face)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }, stands = (s) => inShip(s.room, s.at), sits = (s) => inShip(s.room, s.seat);
  const along = (P, m) => { let lo = 0, hi = P.far.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (P.far[k] <= m) lo = k; else hi = k; } const u = P.far[hi] > P.far[lo] ? Math.max(0, Math.min(1, (m - P.far[lo]) / (P.far[hi] - P.far[lo]))) : 0; return { x: P.pts[lo][0] + (P.pts[hi][0] - P.pts[lo][0]) * u, z: P.pts[lo][1] + (P.pts[hi][1] - P.pts[lo][1]) * u, room: P.where[u < 0.5 ? lo : hi] }; };
  const heading = (P, m) => { const a = along(P, Math.max(0, m - 0.22)), b = along(P, Math.min(P.long, m + 0.22)); return Math.atan2(b.x - a.x, b.z - a.z); };
  const through = (x, z, room) => { if (room) return 0; const r = Math.hypot(x, z), R = ROOMS[IDS.reduce((a, b) => (Math.hypot(ROOMS[a].x - x, ROOMS[a].z - z) < Math.hypot(ROOMS[b].x - x, ROOMS[b].z - z) ? a : b))]; return Math.max(0, Math.min(1, (RING - R.reach - r) / 1.2)); }; // 0 on the room's sill, 1 out in the ring
  const nearest = (x, z) => IDS.reduce((a, b) => (Math.hypot(ROOMS[a].x - x, ROOMS[a].z - z) < Math.hypot(ROOMS[b].x - x, ROOMS[b].z - z) ? a : b));
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function rested(s, sat = s.kind === 'sit' ? 1 : 0) { const [x, z] = stands(s); if (!sat) return { x, z, yaw: facing(s), go: 0, way: 0, room: s.room, near: s.room, out: 0, sat: 0, y: 0, spot: s }; const [a, b] = sits(s); return { x: x + (a - x) * sat, z: z + (b - z) * sat, yaw: facing(s), go: 0, way: 0, room: s.room, near: s.room, out: 0, sat, y: s.y, spot: s }; }
  function where(p, t, P = p.plan) {
    if (!P || t >= P.done) return rested(P?.spot ?? p.spot);
    if (t < P.t0 + P.up) return rested(P.old, 1 - smooth((t - P.t0) / P.up));
    if (t < P.walk) { const u = smooth((t - P.t0 - P.up) / TURN), a = P.from; return { ...rested(P.old, 0), yaw: a + turn(a, heading(P, 0)) * u }; }
    if (t < P.end) { const m = (t - P.walk) * p.speed, a = along(P, m); return { ...a, yaw: heading(P, m), go: Math.min(1, (t - P.walk) / 0.25, (P.end - t) / 0.25), way: m, near: a.room ?? nearest(a.x, a.z), out: through(a.x, a.z, a.room), sat: 0, y: 0, spot: null }; }
    const s = P.spot, a = heading(P, P.long), k = smooth((t - P.end) / TURN); return { ...rested(s, s.kind === 'sit' ? smooth((t - P.end - TURN) / SIT) : 0), yaw: a + turn(a, facing(s)) * k };
  }
  // ---- nobody is met: against every other's plan, a fifth of a second at a time, until all of them stand
  function met(p, P) {
    const last = Math.max(P.done, ...who.map((o) => o.plan?.done ?? 0));
    for (let t = P.t0; t <= last + STEP; t += STEP) { const a = where(p, t, P); for (const o of who) { if (o === p || !o.spot) continue; const b = where(o, t); if (Math.hypot(a.x - b.x, a.z - b.z) < p.wide + o.wide + GAP) return true; } }
    return false;
  }
  function legs(p, from, to) { // out of one room, round the ring on the right, into the other
    const F = (room) => rooms[room].floor(p.wide), ship = (room, line) => soft(line).map((q) => inShip(room, q));
    if (from.room === to.room) { const line = roomPath(F(from.room), from.at, to.at); return line && [{ room: from.room, line: ship(from.room, line) }]; }
    const a = roomPath(F(from.room), from.at, doorIn(from.room)), b = roomPath(F(to.room), doorIn(to.room), to.at); if (!a || !b) return null;
    const A = ROOMS[from.room].ang, by = turn(A, ROOMS[to.room].ang), r = RING_R + (by > 0 ? LANE : -LANE), n = Math.ceil(Math.abs(by) * r / 0.4), ring = [];
    const side = 0.3 * Math.sign(by), step = (room, q, s) => inShip(room, [-ROOMS[room].reach - q, s]);
    const cut = 1.1 / r; for (let k = 0; k <= n; k++) { const q = A + Math.sign(by) * cut + (by - 2 * Math.sign(by) * cut) * k / n; ring.push([Math.cos(q) * r, Math.sin(q) * r]); }
    const out = [step(from.room, 0, 0), step(from.room, DOORSTEP, 0), step(from.room, RING - ROOMS[from.room].reach - r - 0.75, side * 0.4)], into = [step(to.room, RING - ROOMS[to.room].reach - r - 0.75, -side * 0.4), step(to.room, DOORSTEP, 0), step(to.room, 0, 0)];
    return [{ room: from.room, line: ship(from.room, a) }, { room: null, line: soft([...out, ...ring, ...into], 0.35) }, { room: to.room, line: ship(to.room, b) }];
  }
  const taken = (s, p) => who.some((o) => o !== p && o.spot && [o.spot, o.plan?.spot].some((q) => q && q.room === s.room && Math.hypot(q.at[0] - s.at[0], q.at[1] - s.at[1]) < p.wide + o.wide + GAP + 0.1));
  const fits = (s, p) => rooms[s.room].floor(p.wide).clear(...s.at) && roomPath(rooms[s.room].floor(p.wide), doorIn(s.room), s.at);
  const all = () => IDS.flatMap((id) => rooms[id].spots), pick = (list) => list[Math.floor(rnd() * list.length)];
  const doors = (room, p) => { const out = [], F = rooms[room].floor(p.wide); for (let i = -F.n; i <= F.n; i++) for (let j = -F.n; j <= F.n; j++) if (F.free(i, j)) out.push({ room, i: null, kind: 'stand', at: [F.at(i), F.at(j)], face: [1, 0] }); return out; };
  function settle(p, t, room = null) { // somewhere to be at once: a spot, else any free floor
    const ok = (s) => !taken(s, p) && fits(s, p), at = p.spot?.at ?? [0, 0]; const list = (room ? rooms[room].spots : all()).filter((s) => s.kind !== 'sit');
    const far = (s) => Math.hypot(s.at[0] - at[0], s.at[1] - at[1]), sorted = room ? list.sort((a, b) => far(a) - far(b)) : list.map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), s = sorted.find(ok); let free = null;
    if (!s) for (const id of room ? [room, ...IDS] : [...IDS].sort(() => rnd() - 0.5)) if (rooms[id].open && (free = pick(doors(id, p).filter((q) => q.at[0] > -ROOMS[id].reach + 1.8 && ok(q))))) break;
    p.spot = s ?? free ?? null; p.plan = null; p.until = t + 1.5 + rnd() * 6;
  }
  let clock = 0;
  const W = {
    who, get rooms() { return rooms; }, rest: [5, 12],
    set(interior, level, t = clock) {
      const old = rooms; rooms = Object.fromEntries(IDS.map((id) => {
        const items = interior.rooms[id].items ?? [], sign = JSON.stringify([items.map((it) => [it.part, it.at, it.turn, it.size, it.level]), level]); if (old?.[id].sign === sign) return [id, old[id]];
        const floors = new Map(); return [id, { sign, open: roomOpen(id, level), spots: (roomOpen(id, level) ? spotsOf(id, items, level) : []).map((s) => ({ ...s, room: id })), floor(w) { if (!floors.has(w)) floors.set(w, floorOf(id, items, w, 0.25)); return floors.get(w); } }];
      }));
      for (const p of who) {
        const changed = (id) => old && old[id] !== rooms[id], P = p.plan && t < p.plan.done ? p.plan : null, touched = P ? P.where.some((id) => id && changed(id)) : p.spot && changed(p.spot.room); if (p.spot && !touched) continue;
        if (!p.spot) { settle(p, t); continue; }
        const now = where(p, t), room = now.near, same = !P && rooms[room].spots.find((s) => s.kind === p.spot.kind && Math.hypot(s.at[0] - p.spot.at[0], s.at[1] - p.spot.at[1]) < 0.01); if (same) { p.spot = same; continue; }
        if (!rooms[room].open) { settle(p, t); continue; } // it closed: they are somewhere else
        const R = ROOMS[room], c = Math.cos(R.ang), q = Math.sin(R.ang), dx = now.x - R.x, dz = now.z - R.z, at = [dx * c + dz * q, dz * c - dx * q], here = { room, i: null, kind: 'stand', at, face: [Math.sin(now.yaw) * c + Math.cos(now.yaw) * q, Math.cos(now.yaw) * c - Math.sin(now.yaw) * q] };
        p.spot = here; if (!taken(here, p) && fits(here, p)) { p.plan = null; p.until = t + 1 + rnd() * 2; } else settle(p, t, room);
      }
    },
    think(t) {
      clock = t; for (const p of who) if (p.plan && t >= p.plan.done) { p.spot = p.plan.spot; p.plan = null; p.until = t + (p.spot.kind === 'sit' ? 8 : 0) + W.rest[0] + rnd() * (W.rest[1] - W.rest[0]); }
      const p = who.find((x) => x.spot && !x.plan && t >= x.until); if (!p) return; // one at a time: a plan takes a moment
      p.until = t + 0.5 + rnd(); const here = rnd() < 0.45, list = all().filter((s) => (s.room === p.spot.room) === here && s !== p.spot && s.i !== undefined && !taken(s, p)), s = list.length ? pick(list) : null; if (!s || !fits(s, p)) return;
      const L = legs(p, p.spot, s); if (!L) return; const P = planOf(p, L, t, s); if (P.pts.length > 1 && P.long > 0.6 && !met(p, P)) p.plan = P;
    },
    at: (k, t) => (who[k].spot ? where(who[k], t) : null),
  };
  return W;
}
