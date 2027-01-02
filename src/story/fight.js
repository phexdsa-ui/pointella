// A staged fight between two characters (docs/characters.md, "A staged fight"; page games/fight.html):
// who does what when, as a fixed timeline. The moves are the shared ones (src/chars/moves/play.js), so any
// two characters can fight: each blow is measured on the two bodies, and the attacker steps in by
// just what it needs for the fist or the foot to land.
//   makeFight(a, b)     a (left), b (right): { id, actor (createActor), size, walk (someone's own walk, loaded before; else the shared one) }
//     .secs             how long it is
//     .events           [{ t, kind, who, p, power }] in order: 'hit', 'block', 'land' (a body on the ground), 'end'
//     .lines            [{ t, who, text }] who says what (0 left, 1 right)
//     .at(t)            [left, right], each { x, size, dir, pose, extra } for .apply: actor.apply(pose, extra)
//     .rate(t)          how fast the time runs there: a blow holds for a blink, the last one is in slow motion
//     .health(t)        [left, right], 1 to 0
//     .mood(t)          [{ mood, pain, out }, ...] for the faces
// World: x from left to right, y up, both stand on y 0; dir 1 faces +x.
import { createTrack, isGuard, clip } from '../chars/moves/play.js';

// how tall each one stands against the others (the models are all made equally tall); choices
export const SIZES = { 'polar-bear': 1.12, warrior: 1.06, 'punk-man': 1, 'green-man': 1, mechanic: 0.95, captain: 0.95, raider: 0.98, 'punk-woman': 0.93, 'femme-fatale': 0.95, doge: 0.94 };
export const FIGHT = {
  gap: 7.5,      // how far apart they stop to talk
  fist: 0.5,     // from the wrist to the knuckles, on a figure 10 tall
  boot: 0.15,    // from the ankle to where a kick lands
  stride: 1.5,   // the longest step in the guard
  hold: [0.05, 0.12], // a blow: this long (of the fight's time) runs this fast
  slow: [0.3, 0.45, 0.3], // the last blow: from this long before it to this long after, this fast
};
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

function fighter({ id, actor, size = SIZES[id] ?? 1, walk = 'walk' }, dir) {
  const track = createTrack(), steps = [], reaches = [];
  const F = {
    id, actor, size, dir, walk, x0: 0, reaches, play: track.play, pose: track.pose, move: track.move,
    // a step of dz (in the world) between t0 and t1, one foot after the other; slide: both at once (in the air, knocked back)
    step(t0, t1, dz, slide = false) { if (Math.abs(dz) > 0.01) steps.push({ t0, t1, dz, slide }); },
    at(t) {
      let x = F.x0; const feet = { L: [0, 0, 0], R: [0, 0, 0] };
      for (const s of steps) {
        const u = (t - s.t0) / (s.t1 - s.t0), r = smooth(u); x += dir * s.dz * r;
        if (s.slide || u <= 0 || u >= 1) continue;
        ['L', 'R'].forEach((S, i) => { const first = (i === 0) === (s.dz > 0), v = Math.max(0, Math.min(1, (u - (first ? 0 : 0.45)) / 0.55)); feet[S][2] += (smooth(v) - r) * s.dz / size; feet[S][1] += Math.sin(v * Math.PI) * 0.35; }); // the front foot goes first forwards, the back one backwards
      }
      let reach = null; for (const r of reaches) { const k = t < r.t ? smooth(1 - (r.t - t) / 0.12) : smooth(1 - (t - r.t) / 0.14); if (k > 0) reach = { limb: r.limb, to: [-dir * r.p[2] / size, r.p[1] / size + actor.floor, dir * (r.p[0] - x) / size], k }; }
      const guard = isGuard(track.move(t));
      return { x, size, dir, pose: F.pose(t), extra: { feet, reach, fist: guard ? 1 : 0.25, turns: breath(t + (dir > 0 ? 0 : 1.3), guard) } };
    },
    // the body posed as at t; toWorld: a point of its own space in the world
    stand(t) { const s = F.at(t); actor.apply(s.pose, { ...s.extra, reach: null }); return s; },
    toWorld: (s, p) => [s.x + dir * p.z * size, (p.y - actor.floor) * size, -dir * p.x * size],
  };
  return F;
}
// a chest that breathes and a head that looks at the other one instead of the floor
const breath = (t, guard) => ({ Spine02: [[1, 0, 0, 0.02 * Math.sin(t * (guard ? 4.6 : 2.4))]], Head: [[1, 0, 0, guard ? -0.12 : -0.05]] });

// Two who fight, for a timeline of one's own (the intro's, src/story/intro/hall.js, tells another story with it):
//   createDuel(a, b)   { A, B, both } the fighters (.play, .step, .x0), blow(), close(), mood(), lines, events; .finish(secs, last) when all is told
export function createDuel(a, b) {
  const A = fighter(a, 1), B = fighter(b, -1), both = [A, B], events = [], lines = [], hurt = [], pains = [], moods = [];
  const mood = (t, who, name) => moods.push({ t, who, name });
  const gapAt = (t) => { const [p, q] = both.map((f) => { const s = f.stand(t); return f.toWorld(s, f.actor.spot('Hip'))[0]; }); return q - p; };

  // one blow: starts at t; the attacker steps in while it winds up. Returns when it is over
  function blow(att, def, t, move, { speed = 1, then = 'hitHead', amp = 2, push = 0.7, cost = 0.1, at = 'Head', power = 1 } = {}) {
    const c = clip(move), th = t + c.hit / speed, who = both.indexOf(def), foot = /Foot/.test(c.limb);
    if (then === 'block') def.play(th - 0.24, 'block', { fade: 0.16 });
    att.play(t, move, { speed, fade: foot ? 0.2 : 0.08 });
    const d = def.stand(th), spot = def.actor.spot(at); let z = def.actor.front(spot.x, spot.y, { arms: then === 'block' });
    if (!Number.isFinite(z)) z = spot.z + 0.6;
    const p = def.toWorld(d, spot.clone().setZ(z));
    const s = att.stand(th), limb = att.actor.spot(c.limb), tip = (foot ? FIGHT.boot : FIGHT.fist) * att.size, x = att.toWorld(s, limb)[0] + att.dir * tip;
    // the goal of the wrist or the ankle; where it is out of the limb's length (a tall one hits a short one), the step goes further in
    const goal = [p[0] - att.dir * tip, p[1], p[2] * 0.7], root = att.toWorld(s, att.actor.spot(c.limb.replace(/Hand|Foot/, foot ? 'Thigh' : 'Upperarm')));
    const long = att.actor.long(c.limb) * att.size * 0.97, side = goal[2] - root[2];
    const up = Math.max(-long * 0.9, Math.min(long * 0.9, goal[1] - root[1])); goal[1] = p[1] = root[1] + up;
    let dz = (p[0] - x) * att.dir; const far = (goal[0] - root[0]) * att.dir - dz, most = Math.sqrt(Math.max(0, long * long - up * up - side * side));
    if (far > most) dz += far - most;
    att.step(foot ? t - 0.34 : t - 0.2, foot ? t + 0.04 : th - 0.02, dz);
    att.reaches.push({ t: th, limb: c.limb, p: goal });
    events.push({ t: th, kind: then === 'block' ? 'block' : 'hit', who, p, power });
    if (then === 'block') { def.step(th, th + 0.3, -push * 0.5); def.play(th + 0.34, 'guard', { fade: 0.2 }); hurt.push({ t: th, who, cost: cost * 0.2 }); }
    else {
      hurt.push({ t: th, who, cost }); pains.push({ t: th, who, secs: 0.35 + 0.35 * power });
      if (then === 'fly') { def.play(th, 'fly', { fade: 0.07, speed: 0.8 }); def.step(th, th + 0.75, -push, true); events.push({ t: th + 0.42, kind: 'land', who, p: null, power: 1 }); }
      else if (then === 'fall') { def.play(th, 'hitHead', { amp: 2.2, fade: 0.05, speed: 0.6 }); def.play(th + 0.22, 'fall', { from: 0.3, fade: 0.25, speed: 0.9 }); def.step(th, th + 0.5, -push); events.push({ t: th + 0.95, kind: 'land', who, p: null, power: 1.4 }); }
      else { def.play(th, then, { amp, fade: 0.05, speed: 0.8 }); def.step(th + 0.02, th + 0.36, -push); def.play(th + 0.4, 'guard', { fade: 0.25 }); }
    }
    const end = t + (c.hit < c.secs * 0.7 ? Math.min(c.secs, c.hit * 2 + 0.25) : c.secs) / speed;
    att.play(end - 0.1, 'guard', { fade: 0.22 });
    return end;
  }
  // closes the gap (hips to hips) with steps in the guard; both do, by share
  function close(t, gap, share = [1, 0]) {
    const far = gapAt(t) - gap, n = Math.max(1, Math.ceil(Math.max(...share) * Math.abs(far) / FIGHT.stride));
    for (let i = 0; i < n; i++) both.forEach((f, k) => f.step(t + i * 0.36, t + i * 0.36 + 0.34, far * share[k] / n));
    return t + n * 0.36;
  }

  function finish(secs, last) {
    events.sort((x, y) => x.t - y.t);
    for (const e of events) if (e.kind === 'land') { const f = both[e.who]; e.p = f.toWorld(f.stand(e.t), f.actor.spot('Spine01')); e.p[1] = 0; }

    return {
      secs, events, lines, last, both, names: [a.id, b.id],
      at: (s) => both.map((f) => f.at(s)),
      rate(s) {
        if (s > last - FIGHT.slow[0] && s < last + FIGHT.slow[1]) return FIGHT.slow[2];
        for (const e of events) if (e.kind === 'hit' && e.power >= 0.8 && s >= e.t && s < e.t + FIGHT.hold[0] * Math.min(1.5, e.power)) return FIGHT.hold[1];
        return 1;
      },
      health: (s) => [0, 1].map((w) => Math.max(0, hurt.reduce((h, x) => h - (x.who === w && x.t <= s ? x.cost : 0), 1))),
      mood: (s) => [0, 1].map((w) => {
        const m = moods.findLast((x) => x.who === w && x.t <= s), p = pains.findLast((x) => x.who === w && x.t <= s), out = w === 1 && s > last + 0.5;
        const down = w === 0 && both[0].move(s) === 'fly' ? 0.6 : 0;
        return { mood: m?.name ?? 'neutral', pain: Math.max(down, p ? smooth(1 - (s - p.t) / p.secs) : 0), out };
      }),
    };
  }
  return { A, B, both, events, lines, mood, blow, close, finish };
}

export function makeFight(a, b) {
  const { A, B, both, events, lines, mood, blow, close, finish } = createDuel(a, b);
  // ---- the story: they walk up, talk, fight; the right one floors the left one, who gets up and wins (a choice)
  const WALK = 2.6;
  both.forEach((f) => { const walk = clip(f.walk), dist = walk.stride * f.actor.leg * f.size * WALK / walk.secs; f.x0 = -f.dir * (FIGHT.gap / 2 + dist); f.play(0, f.walk); f.play(WALK, 'idle', { fade: 0.35 }); });
  lines.push({ t: WALK + 0.2, who: 1, text: 'Not one step closer.' }, { t: WALK + 2.3, who: 0, text: 'Make us.' });
  mood(WALK, 0, 'joy'); mood(0, 1, 'anger');
  let t = WALK + 3.5; both.forEach((f, i) => f.play(t + i * 0.12, 'guard', { fade: 0.35 })); mood(t, 0, 'anger');
  t = close(t + 0.5, 5.2, [0.6, 0.4]) + 0.25;
  t = blow(A, B, t, 'jab', { push: 0.3, amp: 1.4, cost: 0.08, power: 0.6 }) + 0.05;
  t = blow(A, B, t, 'jab', { then: 'block', push: 0.4, power: 0.5 }) + 0.15;
  t = blow(B, A, t, 'cross', { push: 0.9, amp: 2, cost: 0.16 }) + 0.45;
  t = blow(A, B, t, 'kick', { push: 1.1, amp: 2.2, cost: 0.16, power: 1.2 }) + 0.25;
  t = blow(B, A, t, 'jab', { then: 'block', push: 0.5, power: 0.5 }) + 0.1;
  t = blow(B, A, t, 'cross', { then: 'hitBody', at: 'Spine02', push: 0.4, amp: 1.7, cost: 0.14 }) + 0.12;
  t = blow(B, A, t, 'hook', { speed: 0.62, then: 'fly', push: 5, cost: 0.3, power: 1.6 }) + 0.2;
  B.play(t + 0.3, 'idle', { fade: 0.5 }); mood(t, 1, 'joy');
  lines.push({ t: t + 0.7, who: 1, text: 'Until next time, rival.' });
  t += 3; A.play(t, 'getUp', { fade: 0.3, speed: 0.85 }); lines.push({ t: t + 1.3, who: 0, text: 'Enough. They will pay for this.' });
  t += 1.75; A.play(t, 'guard', { fade: 0.4 }); mood(t + 1.2, 1, 'surprise'); t += 1.5; B.play(t, 'guard', { fade: 0.3 }); mood(t + 0.3, 1, 'anger');
  t = close(t + 0.2, 5, [0.8, 0.2]) + 0.1;
  t = blow(B, A, t, 'cross', { then: 'block', push: 0.4, power: 0.7 }) - 0.05;
  t = blow(A, B, t, 'jab', { push: 0.2, amp: 1.6, cost: 0.1, power: 0.8 }) - 0.1;
  t = blow(A, B, t, 'cross', { then: 'hitBody', at: 'Spine02', push: 0.4, amp: 1.7, cost: 0.14 }) - 0.05;
  t = blow(A, B, t, 'jab', { push: 0.5, amp: 2, cost: 0.12, power: 0.8 }) + 0.3;
  t = blow(A, B, t, 'kick', { then: 'fall', push: 1, cost: 1, power: 2 }); const last = events.findLast((e) => e.kind === 'hit').t;
  t += 0.5; A.play(t, 'idle', { fade: 0.6 }); mood(t, 0, 'joy'); lines.push({ t: t + 0.9, who: 0, text: 'This is what we came for.' });
  events.push({ t: t + 0.4, kind: 'end', who: 0, p: null, power: 0 });
  return finish(t + 4.2, last);
}
