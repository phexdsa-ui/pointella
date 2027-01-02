// Last Man Standing: the race for everybody, seen for real (docs/lms/fairs.md "The race for real"; Phex: "i want that racing game being
// visible for real. each color a system and the fleets jumping"). The track's three parts are the three systems of the Racing fair: its
// course lies round the star there, in its colour, and each racer comes through as a small fleet, crosses and jumps on. On the galaxy map
// they are lights. Only a picture of what the server tells (games/race/meet.js); nothing of the game's rules knows of it.
//
//   const rl = createRaceLive({ gal, send })   send(m): to the server (net.race); null: no server, the race of the clock runs here
//   rl.look(on)          be told of it, or no more; rl.looks
//   rl.take(m)           what the server said (net's onRace); onTold(f): hears each after it
//   rl.frame(dt)         every frame
//   rl.draw(ctx, g, { S, z, t, W, H })   the system g is, if the course leads through it
//   rl.marks()           for the galaxy map: [{ sys, x, y, colour, name }], x and y from -1 to 1 in the system; rl.jumps() [{ from, to, colour, k }]
//   rl.solid(g)          for the 3D view: { dots: [[x, y, colour, size]], ships: [{ x, y, dir, colour, fleet, name }] }, map units
//   rl.say()             one line: the next start, or the lap and who leads
//   rl.f                 its follower (meet.js); rl.partOf(sys)  0 the Rim, 1 Whale Road, 2 the Maw, -1
import { createCourse } from '../race/course.js';
import { createFollower, createMeet } from '../race/meet.js';
import { COLOURS } from '../race/crew.js';
import { hallSpot } from './hall.js';
import { drawRacer } from './looks.js';
import { FAIRS } from './fairs.js';
import { BRAND } from '../../ui/brand.js';
import { t as txt } from '../../ui/text.js';

const C = BRAND.color, TINT = [C.dot, C['mood-mint'], C['mood-coral']], TAU = Math.PI * 2, JUMP = 0.9;
export const WING = [[0, 0, 1], [-1.7, -1.3, 0.62], [-1.7, 1.3, 0.62], [-3.2, -2.3, 0.5], [-3.2, 2.3, 0.5]];   // a racer and the four that fly with it
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let course = null;

// the track's part k laid into a system, R wide, its big gate standing at F: x, y and the way ahead for a spot s along it. The Rim goes
// round the star and starts in the gate; the two others pass the star and lead through it half way
export function laid(course, k, R, F) {
  const T = course.tracks[k], p = (s) => { const q = T.at(s).p; return [q[0], q[2]]; }; let a, from;
  const over = ([x, y], [u, v]) => { const m = u * u + v * v; return [(x * u + y * v) / m, (y * u - x * v) / m]; }, by = ([x, y], [u, v]) => [x * u - y * v, x * v + y * u];
  if (T.closed) { let x = 0, y = 0; for (let i = 0; i < 64; i++) { const q = p(i / 64 * T.len); x += q[0] / 64; y += q[1] / 64; } const o = p(0); from = [x, y]; a = over([F.x, F.y], [o[0] - x, o[1] - y]); return put([0, 0]); }
  const o = p(0), e = p(T.len), f = Math.hypot(F.x, F.y), d = [-F.y / f * R * 1.25, F.x / f * R * 1.25]; from = p(T.len / 2); a = over(d, [e[0] - o[0], e[1] - o[1]]); return put([F.x, F.y]);
  function put(to) {
    const size = Math.hypot(...a), at = (s, x = 0) => { const q = T.at(s), g = by([q.p[0] - from[0] + q.r[0] * x, q.p[2] - from[1] + q.r[2] * x], a), t = by([q.t[0], q.t[2]], a); return { x: g[0] + to[0], y: g[1] + to[1], dir: Math.atan2(t[1], t[0]) }; };
    return { at, size, len: T.len };
  }
}

export function createRaceLive({ gal, send = null, onTold = () => {}, now = () => performance.now(), time = () => Date.now() }) {
  course ??= createCourse(); const k0 = FAIRS.findIndex((f) => f.id === 'racing'), ids = gal?.fairs?.[k0]?.slice(1, 4) ?? [], f = createFollower({ course, now, watch: true }), lay = new Map();
  const partOf = (sys) => ids.indexOf(sys), colour = (i) => COLOURS[f.crew[i].colour][1];
  let on = false, meet = null, due = 0, leaps = [];
  const unit = ids.map((_, k) => laid(course, k, 1, { x: 0.3, y: -0.12 }));   // as in a system, its half width 1
  const layOf = (g, k) => { const key = `${k} ${g.sys.R}`; if (!lay.has(key)) lay.set(key, laid(course, k, g.sys.R, hallSpot(g))); return lay.get(key); };
  const api = {
    f, partOf, ids,
    get looks() { return on; }, get meet() { return meet; },
    look(want) {
      if (on === want) return; on = want;
      if (send) send({ do: want ? 'look' : 'unlook' });
      else if (want) { meet ??= createMeet({ course, now: time }); meet.look('here', api.take); } else meet.unlook('here');
      if (!want) { f.race = null; leaps = []; }
    },
    take(m) { const what = f.take(m); onTold(f, m); return what; },
    frame(dt) {
      if (!on) return []; if (meet && (due -= dt) <= 0) { due = 0.1; meet.step(); }
      for (const l of leaps) l.age += dt; leaps = leaps.filter((l) => l.age < JUMP);
      const ev = f.run(dt); for (const e of ev) if (e.kind === 'rift' || e.kind === 'back') { const R = e.kind === 'rift' ? course.rifts.find((r) => r.track === e.track) : null, r = f.race.all[e.who], b = R ?? course.rifts.reduce((a, q) => (Math.abs(q.to - r.s) < Math.abs(a.to - r.s) ? q : a));
        leaps.push({ age: 0, colour: colour(e.who), from: R ? { k: 0, s: R.from } : { k: b.track, s: course.tracks[b.track].len }, to: R ? { k: R.track, s: 0 } : { k: 0, s: b.to } }); }
      return ev;
    },
    say() {
      const R = f.race; if (!R || R.t < 0) return txt('Next race in {time}', { time: clock(R ? -R.t : f.left()) });
      const first = R.order()[0], who = f.crew[first.i].name; return first.done ? txt('{name} wins the race', { name: who }) : txt('Lap {n} of {of} · {name} leads', { n: Math.min(R.laps, first.lap + 1), of: R.laps, name: who });
    },
    marks: () => (f.race ? f.race.all.map((r, i) => { const p = unit[r.track].at(r.s); return { sys: ids[r.track], x: p.x, y: p.y, colour: colour(i), name: f.crew[i].name }; }) : []),
    jumps: () => leaps.map((l) => ({ from: ids[l.from.k], to: ids[l.to.k], colour: l.colour, k: l.age / JUMP })),
    course(k, n = 60) { return Array.from({ length: n }, (_, i) => unit[k].at(i / n * unit[k].len)); },   // the galaxy map's faint line
    solid(g) {
      const k = partOf(g.sysId ?? -1); if (k < 0) return null; const L = layOf(g, k), T = course.tracks[k], dots = [], ships = [];
      for (let i = 0, n = 220; i < n; i++) { const p = L.at(i / n * T.len); dots.push([p.x, p.y, TINT[k], 1]); }
      for (const q of T.gates) { const p = L.at(q.s); for (const e of [-1, 1]) dots.push([p.x - Math.sin(p.dir) * e * gateR(g), p.y + Math.cos(p.dir) * e * gateR(g), C['mood-amber'], 2.2]); }
      f.race?.all.forEach((r, i) => { if (r.track !== k) return; const p = L.at(r.s, r.x * 2.2); ships.push({ ...p, colour: colour(i), fleet: f.crew[i].fleet, name: f.crew[i].name, i }); });
      return { dots, ships, leaps: leaps.flatMap((l) => [l.from, l.to].filter((o) => o.k === k).map((o) => ({ ...L.at(o.s), colour: l.colour, k: l.age / JUMP }))) };
    },
    draw(ctx, g, { S, z, t, W, H }) {
      const k = partOf(g.sysId ?? -1); if (k < 0) return; const L = layOf(g, k), T = course.tracks[k], off = (x, y, m) => x < -m || y < -m || x > W + m || y > H + m;
      const fill = (list, c, a) => { if (!list.length) return; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); for (const [x, y, r] of list) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill(); };
      // the course: its line in the colour of this part, a light running along it, the gates, the rifts
      const n = Math.max(60, Math.min(320, Math.round(T.len * L.size * z / 11))), line = [], run = [], gates = [], holes = [];
      for (let i = 0; i < n; i++) { const p = L.at(i / n * T.len), [x, y] = S(p.x, p.y); if (off(x, y, 4)) continue; ((i / n * 5 - t * 0.25) % 1 + 1) % 1 > 0.86 ? run.push([x, y, 1.9]) : line.push([x, y, 1.3]); }
      const r = gateR(g) * z; for (const q of T.gates) { const p = L.at(q.s), [x, y] = S(p.x, p.y); if (off(x, y, r)) continue; const m = r > 9 ? 7 : 1; for (let i = -m; i <= m; i++) { const w = i / m * r, b = r * 0.16 * (1 - (i / m) ** 2); for (const e of m > 1 ? [-1, 1] : [1]) gates.push([x - Math.sin(p.dir) * w + Math.cos(p.dir) * b * e, y + Math.cos(p.dir) * w + Math.sin(p.dir) * b * e, 1.5]); } }
      const ends = k ? [[0, TINT[0]], [T.len, TINT[0]]] : course.rifts.flatMap((R) => [[R.from, TINT[R.track]], [R.to, TINT[R.track]]]);
      for (const [s, c] of ends) { const p = L.at(s), [x, y] = S(p.x, p.y), R = Math.max(5, r * 0.9); if (off(x, y, R)) continue; const l = []; for (let a = 0; a < 3; a++) for (let i = 0; i < 9; i++) { const u = a / 3 * TAU + i * 0.24 - t * 1.6, q = R * (1 - i / 10); l.push([x + Math.cos(u) * q, y + Math.sin(u) * q, 1.7]); } holes.push([l, c]); }
      fill(line, TINT[k], 0.75); fill(run, TINT[k], 1); fill(gates, C['mood-amber'], 0.8); for (const [l, c] of holes) fill(l, c, 0.9);
      // who jumps: a ring of light that opens, at both ends
      for (const l of leaps) for (const o of [l.from, l.to]) { if (o.k !== k) continue; const q = L.at(o.s), [x, y] = S(q.x, q.y), a = l.age / JUMP, R = Math.max(14, r * 2.2) * (0.2 + a); fill(Array.from({ length: 26 }, (_, i) => [x + Math.cos(i / 26 * TAU) * R, y + Math.sin(i / 26 * TAU) * R, 2.6 * (1 - a) + 0.6]), l.colour, 1 - a); fill([[x, y, Math.max(6, r * 0.5) * (1 - a)]], C.ink, (1 - a) * 0.8); }
      // the racers, each a small fleet
      const half = Math.max(8, Math.min(40, 62 * g.sys.k * z)), names = [];
      if (f.race) for (const q of [...f.race.order()].reverse()) {
        if (q.track !== k) continue; const p = L.at(q.s, q.x * 2.2), [x, y] = S(p.x, p.y); if (off(x, y, 80)) continue; const c = Math.cos(p.dir), s = Math.sin(p.dir), col = colour(q.i);
        fill(Array.from({ length: 12 }, (_, i) => { const b = L.at(Math.max(0, q.s - (i + 1.5) * half * 0.9 / (L.size * z)), q.x * 2.2), [u, v] = S(b.x, b.y); return [u, v, half * 0.2 * (1 - i / 13)]; }), col, 0.55);
        if (half < 16) fill([[x, y, half * 1.5]], col, 0.28);   // from far off a light in its colour
        WING.forEach(([a, b, m], i) => drawRacer(ctx, f.crew[q.i].fleet, x + (a * c - b * s) * half * 0.95, y + (a * s + b * c) * half * 0.95, half * m, col, p.dir, t, i)); names.unshift([f.crew[q.i].name, x, y - half * 1.5 - 5, col]);
      }
      ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `500 12px ${BRAND.font.text}`; const taken = [];
      for (const [name, x, y, c] of names) { const w = name.length * 3.6 + 4; if (taken.some(([u, v, q]) => Math.abs(u - x) < w + q && Math.abs(v - y) < 13)) continue; taken.push([x, y, w]); ctx.fillStyle = c; ctx.fillText(name, x, y); }
      const [sx, sy] = S(k ? -g.sys.R * 0.16 : 0, -g.sys.R * 0.24); if (!off(sx, sy, 200)) { ctx.font = `400 ${Math.round(Math.max(12, Math.min(18, g.sys.R * z * 0.045)))}px ${BRAND.font.display}`; ctx.fillStyle = C['dot-soft']; ctx.fillText(api.say(), sx, sy); }   // between the star and the course
    },
  };
  const gateR = (g) => 105 * g.sys.k;
  return api;
}
