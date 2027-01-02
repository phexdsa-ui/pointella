// Gate Racer's rules (docs/gate-racer.md): 60 ticks a second, no picture. The same seed and the same steering give the same race.
//
//   const race = createRace({ course, seed, rivals: [{ skill, name, ... }], auto })
//   race.me, race.all (me first), race.t (seconds, below 0 while the lights count), race.over
//   race.steer(dx, dy)   the thumb slid so far, in units across the track; race.lean(x, y) keys: -1 to 1
//   race.tick() -> what happened: { kind: 'go'|'gate'|'miss'|'rock'|'edge'|'bump'|'rift'|'back'|'lap'|'finish'|'end', who, ... }
//   for a race of several people (meet.js): people: how many of `all` are people (they start last); a racer with far: true is flown
//   elsewhere: it only glides on as it last was; race.put(i, packed) is where it is now, race.pack(i) what to send; race.fly(i, how) the
//   computer takes one over ({ skill, daring }) or gives it back (null: far again); race.to(ticks) the clock put to there, ships left where they are
//   race.along(r)        how far a racer is, all laps together; race.order() all of them, first one first
// A racer: { i, track, s, x, y, tx, ty (where it steers to), vx, vy, v, chain, lap, done (its time) }
import { FIELD, lineAt, reach, seeded } from './course.js';

export const TPS = 60;
export const RULE = Object.freeze({
  cruise: 64, link: 5.5, links: 5,      // units a second; each gate in a row adds a link, a link adds so much
  gate: 13, clean: 5, near: 1.3,        // the push of a gate, more through its middle (nearer than this)
  ease: 0.7, slow: 1.5,                 // how fast the speed settles, a second: down to its own, up to it
  rift: 18, drag: 16,                   // the push of a rift; what the edge of the field takes
  rock: 0.5, dazed: 1.1,                // what a rock leaves of the speed; seconds nothing can hit again
  draft: 8, wake: 24,                   // more speed close behind another, that far behind at most
  follow: 9.5, throwOut: 0.1,           // how tightly the ship follows the thumb; how much a curve pushes it out
  size: 0.95, lights: 3,
});
const clampIn = (r) => { const k = reach(r.tx, r.ty); if (k > 1) { r.tx /= k; r.ty /= k; } };

export function createRace({ course, seed = 1, rivals = [], auto = false, laps = course.laps, people = 1, seat = 0 }) {
  const rnd = seeded(seed), main = course.tracks[0], n = rivals.length + 1;
  const all = [{ skill: 0.94, ...(auto || {}) }, ...rivals].map((o, i) => {
    const at = i === 0 ? seat : i <= seat ? i - 1 : i, row = at < people ? n - people + at : at - people; // people start last; seat: which of them you are, all[0]
    const x = row % 2 ? 3.4 : -3.4;
    return { ...o, i, track: 0, s: 14 + (n - 1 - row) * 7, x, y: -1, tx: x, ty: -1, vx: 0, vy: 0, v: 0, chain: 0, lap: 0, done: 0, daze: 0, draft: 0, gates: 0, missed: 0, rocks: 0, rifts: 0, edge: false, bot: !o.far && (i > 0 || !!auto), plan: null, fix: 0 };
  });
  const me = all[0], keys = [0, 0]; let ticks = -RULE.lights * TPS, ev = [];
  const along = (r) => { if (!r.track) return r.lap * main.len + r.s; const R = course.rifts.find((q) => q.track === r.track); return r.lap * main.len + R.from + r.s / course.tracks[r.track].len * (R.to - R.from); };
  const lead = () => { if (people < 2) return along(me); const p = all.filter((r) => r.person && !r.done), q = p.length ? p : all.filter((r) => r.person); return q.length ? q.reduce((a, r) => a + along(r), 0) / q.length : along(me); };
  const order = () => [...all].sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : along(b) - along(a)));

  // ---- the rivals' heads ----
  function plan(r) { // from here to the next gate, or into a rift on the way
    const T = course.tracks[r.track], next = T.gates.find((g) => g.s > r.s + 1) ?? (r.track ? { s: T.len + 1, x: 0, y: 0, r: 4 } : { ...T.gates[0], s: T.gates[0].s + T.len });
    const R = r.track ? null : course.rifts.find((q) => q.from > r.s + 20 && q.from < next.s), go = R && rnd() < (r.daring ?? 0.4), to = go ? { s: R.from, x: R.x, y: R.y, r: R.r } : next;
    const off = (1 - r.skill) * to.r * 2.6 * Math.sqrt(-2 * Math.log(1 - rnd() * 0.98)), a = rnd() * Math.PI * 2;
    r.plan = { from: { s: r.s, x: r.x, y: r.y }, to: { s: to.s, x: to.x + Math.cos(a) * off, y: to.y + Math.sin(a) * off } };
  }
  function think(r) {
    if (!r.plan || r.s > r.plan.to.s || r.plan.track !== r.track) { plan(r); r.plan.track = r.track; }
    const l = lineAt(r.plan.from, r.plan.to, r.s + r.v * 0.2); r.tx = l.x; r.ty = l.y;
  }

  function glide(r, dt) { // flown elsewhere: on as it was, and what it is off by goes away in a third of a second
    const k = 1 - Math.exp(-dt * 9), d = r.fix * k; r.fix -= d; r.s += Math.max(0, r.v * dt + d); r.tx += r.vx * dt; r.ty += r.vy * dt; clampIn(r);
    r.x += (r.tx - r.x) * k; r.y += (r.ty - r.y) * k; r.daze = Math.max(0, r.daze - dt); const T = course.tracks[r.track];
    if (r.s < T.len) return; if (r.track) back(r, T); else { r.s -= T.len; r.lap++; }
  }
  function move(r, dt) {
    if (r.far) { glide(r, dt); return; }
    const T = course.tracks[r.track], c = T.at(r.s);
    if (r.bot || r.done) think(r);
    else {
      r.tx += keys[0] * 22 * dt - c.bend[0] * r.v * r.v * RULE.throwOut * dt; r.ty += keys[1] * 18 * dt - c.bend[1] * r.v * r.v * RULE.throwOut * dt;
    }
    clampIn(r);
    const w = RULE.follow * (r.daze > 0.6 ? 0.5 : 1); // a spring without a swing
    r.vx += (w * w * (r.tx - r.x) - 2 * w * r.vx) * dt; r.vy += (w * w * (r.ty - r.y) - 2 * w * r.vy) * dt; r.x += r.vx * dt; r.y += r.vy * dt;
    const edge = reach(r.x, r.y) > 0.965; if (edge && !r.edge) ev.push({ kind: 'edge', who: r.i }); r.edge = edge;
    // a rival far from you holds back a little or hurries: a race stays one
    const tie = r.i && !r.person ? Math.max(-0.07, Math.min(0.06, (lead() - along(r)) / 1500)) : 0;
    const own = (RULE.cruise * (r.pace ?? 1) + r.chain * RULE.link + r.draft * RULE.draft) * (1 + tie) - (edge ? RULE.drag : 0);
    r.v += (own - r.v) * (1 - Math.exp(-dt * (r.v > own ? RULE.ease : RULE.slow))); r.daze = Math.max(0, r.daze - dt);
    const was = r.s; r.s += r.v * dt; pass(r, T, was);
  }
  function back(r, T) { const R = course.rifts.find((q) => q.track === r.track); r.s = R.to + r.s - T.len; r.track = 0; r.plan = null; ev.push({ kind: 'back', who: r.i }); }
  function pass(r, T, was) {
    for (const [i, g] of T.gates.entries()) if (g.s > was && g.s <= r.s) {
      const off = Math.hypot(g.x - r.x, g.y - r.y);
      if (off < g.r) { const clean = off < RULE.near; r.chain = Math.min(RULE.links, r.chain + 1); r.gates++; r.v += RULE.gate + (clean ? RULE.clean : 0); ev.push({ kind: 'gate', who: r.i, gate: i, track: r.track, clean, chain: r.chain }); }
      else { r.chain = Math.max(0, r.chain - 2); r.missed++; ev.push({ kind: 'miss', who: r.i, gate: i, track: r.track, chain: r.chain }); }
    }
    if (!r.daze) for (const [i, o] of T.rocks.entries()) if (o.s + o.r > was && o.s - o.r <= r.s && Math.hypot(o.x - r.x, o.y - r.y) < o.r + RULE.size) {
      r.v *= RULE.rock; r.chain = 0; r.daze = RULE.dazed; r.rocks++; const a = Math.atan2(r.y - o.y, r.x - o.x); r.vx += Math.cos(a) * 16; r.vy += Math.sin(a) * 16; r.tx = r.x + Math.cos(a) * 2; r.ty = r.y + Math.sin(a) * 2; r.plan = null;
      ev.push({ kind: 'rock', who: r.i, rock: i, track: r.track }); break;
    }
    if (r.track) {
      if (r.s >= T.len) back(r, T);
      return;
    }
    for (const R of course.rifts) if (R.from > was && R.from <= r.s && Math.hypot(R.x - r.x, R.y - r.y) < R.r) {
      r.track = R.track; r.s -= R.from; r.v += RULE.rift; r.rifts++; r.plan = null; ev.push({ kind: 'rift', who: r.i, track: R.track }); // its place across the track stays: the thumb need not move
      return;
    }
    if (r.s >= main.len) {
      r.s -= main.len; r.lap++; if (r.plan) { r.plan.from.s -= main.len; r.plan.to.s -= main.len; }
      if (r.lap < laps) ev.push({ kind: 'lap', who: r.i, lap: r.lap });
      else if (!r.done) { r.done = ticks / TPS; ev.push({ kind: 'finish', who: r.i, place: all.filter((q) => q.done).length }); if (r === me) ev.push({ kind: 'end' }); }
    }
  }
  function between() { // close behind another: its wake pulls; side by side: they push each other off
    const tl = (r) => course.tracks[r.track].len, ahead = (a, b) => { let d = b.s - a.s; if (!a.track) d = ((d + tl(a) / 2) % tl(a) + tl(a)) % tl(a) - tl(a) / 2; return d; };
    for (const a of all) {
      let pull = 0;
      for (const b of all) if (a !== b && a.track === b.track) {
        const d = ahead(a, b), off = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 3 && d < RULE.wake && off < 2.2) pull = 1;
        if (a.i < b.i && Math.abs(d) < 3 && off < 2) {
          const k = (2 - off) * 0.5, x = off > 0.01 ? (a.x - b.x) / off : 1, y = off > 0.01 ? (a.y - b.y) / off : 0;
          for (const [r, q] of [[a, 1], [b, -1]]) { if (r.far) continue; r.x += x * k * q; r.y += y * k * q; r.tx += x * k * q * 1.5; r.ty += y * k * q * 1.5; r.vx += x * q * 5; r.vy += y * q * 5; }
          if (!(a.bumped > ticks)) { a.bumped = ticks + 24; ev.push({ kind: 'bump', who: a.i, other: b.i }); }
        }
      }
      a.draft += (pull - a.draft) * 0.05;
    }
  }
  const n2 = (v) => Math.round(v * 100) / 100;
  const pack = (i) => { const r = all[i]; return [r.track, n2(r.s + r.fix), n2(r.far ? r.tx : r.x), n2(r.far ? r.ty : r.y), n2(r.vx), n2(r.vy), n2(r.v), r.chain, r.lap, n2(r.daze), n2(r.done)]; };
  let told = []; // what put() found, said with the next tick
  function put(i, p, hard = false) {
    const r = all[i], [track, s, x, y, vx, vy, v, chain, lap, daze, done] = p, was = along(r), there = { ...r, track, s, lap };
    const jump = track !== r.track, off = along(there) - was; if (daze > 0.9 && !(r.daze > 0.5)) told.push({ kind: 'rock', who: i, track });
    if (hard || jump || Math.abs(off) > 90) { if (jump && !hard) told.push(track ? { kind: 'rift', who: i, track } : { kind: 'back', who: i }); Object.assign(r, { track, s, lap, x, y, fix: 0 }); } else { const L = course.tracks[track].len; let d = s - r.s; if (!track) d = ((d + L / 2) % L + L) % L - L / 2; r.fix = d; }
    Object.assign(r, { tx: x, ty: y, vx, vy, v, chain, daze, plan: null }); if (hard && !r.far) { r.tx = x; r.ty = y; }
    if (done && !r.done) { r.done = done; told.push({ kind: 'finish', who: i, place: all.filter((q) => q.done).length }); if (r === me) told.push({ kind: 'end' }); }
  }
  return {
    pack, put, to(k) { ticks = Math.round(k); },
    fly(i, how) { const r = all[i]; if (how) Object.assign(r, { far: false, bot: true, plan: null, s: r.s + r.fix, fix: 0, ...how }); else Object.assign(r, { far: true, bot: false }); },
    course, me, all, laps, along, order,
    get t() { return ticks / TPS; }, get over() { return !!me.done; },
    steer(dx, dy) { if (!me.bot && !me.done) { me.tx += dx; me.ty += dy; clampIn(me); } }, // held at the edge: sliding back answers at once
    lean(x, y) { keys[0] = x; keys[1] = y; },
    tick() {
      ev = told; told = []; ticks++;
      if (ticks <= 0) { if (ticks < 0 && ticks % TPS === 0) ev.push({ kind: 'light', left: -ticks / TPS }); if (!ticks) ev.push({ kind: 'go' }); return ev; }
      for (const r of all) move(r, 1 / TPS);
      between(); return ev;
    },
  };
}
