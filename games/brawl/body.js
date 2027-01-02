// A fighter of the rules (rules.js) on a character's body: which move plays, how the feet step, where a fist aims.
//   const b = createBody(c, { size })    c: of buildTextured, with .actor (createActor) and .place (its group in the world)
//     .update(f, other, dt, { x, z, y, still })  f: this fighter in the rules; other: the rival's body; x, z, y, face: where it is now
//                                         (between two ticks); still: the picture holds for a hit
//     .spot(bone)  .hit                   where a bone is in the world; where its blow lands: [x, y, z]
import * as THREE from 'three';
import { clip } from '../../src/chars/moves/play.js';
import { createMotion } from './motion.js';
import { MOVES, RULE, HYPERS, TPS } from './rules.js';

// how each strike looks: the clip, where it starts in it (span: a little later when the body is closer to that), the moment
// it lands (at), the limb, what it aims at, how fast it runs out after it landed
export const LOOKS = {
  jab: { clip: 'jab', from: 0.05, span: 0.05, at: 0.19, limb: 'L_Hand', aim: 'Head', after: 1.3 },
  cross: { clip: 'cross', from: 0.08, span: 0.06, at: 0.3, limb: 'R_Hand', aim: 'Spine02', after: 1.5 },
  hook: { clip: 'hook', from: 0.04, span: 0.05, at: 0.235, limb: 'R_Hand', aim: 'Spine02', after: 0.6 },
  kick: { clip: 'kick', from: 0.14, span: 0.08, at: 0.55, limb: 'R_Foot', aim: 'Spine02', after: 1.4 },
  launcher: { clip: 'martelo', from: 0.14, span: 0.08, at: 0.47, limb: 'L_Foot', aim: 'Head', after: 1.2 },
  sweep: { clip: 'legSweep', from: 0.86, span: 0.1, at: 1.29, limb: 'R_Foot', aim: 'L_Calf', after: 1.7 },
  throw: { clip: 'jab', from: 0.03, span: 0.04, at: 0.17, limb: 'R_Hand', both: true, aim: 'Spine02', after: 1 },
  special: { clip: 'flyingKick', from: 0.02, span: 0.04, at: 0.5, limb: 'L_Foot', aim: 'Spine02', after: 1.3 },
  duckJab: { clip: 'cross', from: 0.1, span: 0.06, at: 0.3, limb: 'R_Hand', aim: 'Hip', after: 1.6 },
  airJab: { clip: 'cross', from: 0.1, span: 0.06, at: 0.3, limb: 'R_Hand', aim: 'Head', after: 1.5 },
  airHook: { clip: 'hook', from: 0.06, span: 0.05, at: 0.235, limb: 'R_Hand', aim: 'Spine02', after: 0.8 },
  airRise: { clip: 'martelo', from: 0.2, span: 0.08, at: 0.47, limb: 'L_Foot', aim: 'Head', after: 1.2 },
  dive: { clip: 'flyingKick', from: 0.26, span: 0.06, at: 0.5, limb: 'L_Foot', aim: 'Spine02', after: 0.3 },
  airKick: { clip: 'kick', from: 0.2, span: 0.08, at: 0.55, limb: 'R_Foot', aim: 'Spine02', after: 1.3 },
};
const FIST = 0.5, BOOT = 0.15; // from the wrist to the knuckles, from the ankle to where a kick lands, on a figure 10 tall
const ROLL = [0.1, 1.1]; // the part of the clip that is the roll
const DUCK = 2.1;               // how deep a duck goes
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const near = (x, goal, k) => x + (goal - x) * k;

export function createBody(c, { size = 1 } = {}) {
  const A = c.actor, M = createMotion('guard'), v = new THREE.Vector3();
  const feet = { L: { hold: null, go: null }, R: { hold: null, go: null } }; // hold: where it stands in the world; go: a step on its way
  let seq = '', was = null, stood = 0, low = 0, tuck = 0, plant = 1, idle = 0, guard = null, dead = 1, posed = null;
  const b = {
    c, size, hit: null, motion: M, steps: 0, fist: 1,
    pos: { x: 0, y: 0, z: 0, face: 0 },
    world(p) { const { x, y, z, face } = b.pos, s = Math.sin(face), k = Math.cos(face); return [x + (p.x * k + p.z * s) * size, y + (p.y - A.floor) * size, z + (p.z * k - p.x * s) * size]; },
    local([wx, wy, wz]) { const { x, y, z, face } = b.pos, s = Math.sin(face), k = Math.cos(face), dx = (wx - x) / size, dz = (wz - z) / size; return [dx * k - dz * s, (wy - y) / size + A.floor, dx * s + dz * k]; },
    spot: (bone) => b.world(A.spot(bone)),
    // the front of its body towards someone at (x, z), at the height of a bone
    front(bone, x, z) {
      const s = A.spot(bone), l = b.local([x, 0, z]), a = Math.atan2(l[0], l[2]);
      let r = 0.7; if (Math.abs(a) < 0.7) { const f = A.front(s.x, s.y); if (Number.isFinite(f)) r = Math.max(0.3, f - s.z); }
      return b.world(v.set(s.x + Math.sin(a) * r, s.y, s.z + Math.cos(a) * r));
    },
    // stands as it is made, facing +z in the middle of the world, for measuring
    place() { Object.assign(b.pos, { x: 0, y: 0, z: 0, face: Math.PI / 2 }); place(); A.apply(M.step(1 / 60), { fist: 1 }); },
    // the winner's pose: a move up to that part of it, and there it stays (only breathing) until the next round
    pose(name, part, fist = 1) { posed = { at: clip(name).secs * part }; b.fist = fist; M.go(name, { from: 0, speed: 1.2, stiff: 9 }); },
    // at ease in the dressing room (room.js), turned by yaw
    stand(dt, yaw) { if (M.name !== 'idle') { M.go('idle', { stiff: 12 }); posed = null; } Object.assign(b.pos, { x: 0, y: 0, z: 0, face: yaw }); const p = M.step(dt); place(); A.apply(p, { fist: 0.25 }); place(); },
    reset() { posed = null; b.fist = 1; seq = ''; feet.L.hold = feet.R.hold = null; },
    update(f, other, dt, at) { // which act it is: online another one can take the same number (net.js)
      Object.assign(b.pos, at);
      if (posed) { if (M.t >= posed.at) M.speed(0); } else { const now = `${f.seq}${f.act}${f.move}${f.react}`; if (now !== seq) { seq = now; change(f, Math.max(0, f.at - 3)); } runs(f); }
      const pose = M.step(at.still ? 0 : dt), L = f.act === 'strike' ? LOOKS[f.move] : null, k = at.still ? 0 : 1 - Math.exp(-dt * 16);
      // ducking and drawing up the legs in the air: the feet move against the hips
      const crouched = f.act === 'duck' || (f.act === 'block' && f.low) || (f.act === 'strike' && MOVES[f.move].duck) ? 1 : f.act === 'jump' && f.y === 0 ? 0.55 : f.act === 'stand' && b.pos.y === 0 && was === 'jump' && f.at < 6 ? 0.5 : 0;
      low = near(low, crouched, k); tuck = near(tuck, f.act === 'jump' && f.y > 0 ? 1 : 0, k);
      const drop = low * DUCK, foot = L && /Foot/.test(L.limb), turns = {};
      const lean = L ? smooth(f.at / MOVES[f.move].hit) * (f.at > MOVES[f.move].hit ? Math.max(0, 1 - (f.at - MOVES[f.move].hit) / 14) : 1) : 0;
      turns.Waist = [[1, 0, 0, 0.42 * low + (foot ? 0 : 0.14) * lean * (0.4 + f.power) - 0.05 * (f.way || 0) * (f.act === 'stand' ? -1 : 0)], [0, 0, 1, 0.22 * lean * (f.lean || 0)]];
      turns.Spine02 = [[1, 0, 0, 0.02 * Math.sin((stood += at.still ? 0 : dt) * 4.6)]];
      turns.Head = [[1, 0, 0, -0.12 - 0.3 * low]];
      if (f.act === 'dash') { const u = Math.min(1, f.at / RULE.dash); turns.Waist[0][3] += 0.3 * Math.sin(Math.PI * u); b.pos.y += 0.7 * Math.sin(Math.PI * Math.min(1, u * 1.4)); } // one low hop
      b.pos.y -= drop * size;
      // feet: they stand where they stand until the body has gone too far from them, then one steps
      const standing = /stand|duck|side|hurt|block|throwing|call|hyper/.test(f.act) || (f.act === 'strike' && !foot && !MOVES[f.move].air); plant = near(plant, standing ? 1 : 0, at.still ? 0 : 1 - Math.exp(-dt * (standing ? 14 : 40)));
      const extra = { turns, fist: b.fist, feet: { L: [0, drop + tuck * 1.5, 0], R: [0, drop + tuck * 0.9, 0] } };
      if (plant > 0.02 && f.y === 0) {
        A.apply(pose, { turns }); const n = { L: b.world(A.spot('L_Foot')), R: b.world(A.spot('R_Foot')) };
        walk(n, f, at.still ? 0 : dt);
        for (const S of ['L', 'R']) { const h = feet[S].hold, l = b.local([h[0], b.pos.y, h[2]]), g = b.local([n[S][0], b.pos.y, n[S][2]]), far = Math.hypot(l[0] - g[0], l[2] - g[2]), cut = far > 2 ? 2 / far : 1; extra.feet[S][0] += (l[0] - g[0]) * plant * cut; extra.feet[S][2] += (l[2] - g[2]) * plant * cut; extra.feet[S][1] += h[1] * plant; }
      } else feet.L.hold = feet.R.hold = null;
      // the fist or the boot goes to the real spot on the other one
      b.hit = null;
      if (L && other) {
        const Mv = MOVES[f.move], u = f.at < Mv.hit ? 1 - (Mv.hit - f.at) / 5 : 1 - (f.at - Mv.hit) / 8, k2 = smooth(u), d = Math.hypot(other.pos.x - b.pos.x, other.pos.z - b.pos.z);
        if (k2 > 0 && d < Mv.reach + 2.5 && (f.at <= Mv.hit || f.landed)) {
          if (f.at <= Mv.hit || !b.aim) b.aim = other.front(L.aim, b.pos.x, b.pos.z);
          const p = b.aim, dx = p[0] - b.pos.x, dz = p[2] - b.pos.z, l = Math.hypot(dx, dz) || 1, tip = (foot ? BOOT : FIST) * size;
          extra.reach = { limb: L.limb, to: b.local([p[0] - dx / l * tip, p[1], p[2] - dz / l * tip]), k: k2 }; b.hit = p;
        }
      } else b.aim = null;
      // calling a ship: a fist goes up, then points at the rival
      if (f.act === 'call') { const h = A.spot('Head'); extra.reach = { limb: 'R_Hand', to: [h.x - 0.9, h.y + 3.2, h.z + 0.5], k: smooth(f.at / 10) }; }
      if (f.act === 'hyper' && other) { const p = other.spot('Spine02'), s = b.world(A.spot('Spine02')), l = Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) || 1, m = 3.6 * size / l; extra.reach = { limb: 'R_Hand', to: b.local([s[0] + (p[0] - s[0]) * m, s[1] + 0.8 + (p[1] - s[1]) * m, s[2] + (p[2] - s[2]) * m]), k: smooth(Math.min(1, f.at / 6, (HYPERS[f.level].free - f.at) / 12)) }; }
      place(); A.apply(pose, extra);
      was = f.act;
    },
  };
  function place() { c.place.position.set(b.pos.x, b.pos.y - A.floor * size, b.pos.z); c.place.rotation.y = b.pos.face; c.place.scale.setScalar(size); c.place.updateMatrixWorld(true); }
  // another act: which clip, from where
  // late: ticks it has been under way already (online the other one's moves are heard a moment later)
  function change(f, late = 0) {
    const s = f.act; guard = null; b.aim = null; dead = 1;
    if (s === 'strike') { const L = LOOKS[f.move], m = MOVES[f.move], u = Math.min(0.8, late / m.hit); M.go(L.clip, { from: L.from + (L.at - L.from) * u, span: late ? 0 : L.span, meet: [L.at, m.hit * (1 - u) / TPS], stiff: m.hit < 9 || late ? 30 : 22 }); }
    else if (s === 'hurt') M.go(f.react === 'body' ? 'hitBody' : 'hitHead', { amp: f.react === 'body' ? 1.8 : 2.4, speed: 0.75, stiff: 34 });
    else if (s === 'air') { if (f.react === 'up') M.go('uppercut', { from: 0.12, speed: 1, stiff: 30 }); else M.go('fly', { from: f.react === 'juggle' ? 0.1 : 0.06, speed: f.react === 'legs' ? 1 : 0.55, stiff: 22 }); }
    else if (s === 'held') M.go('fly', { from: 0.08, speed: 0.12, stiff: 20 });
    else if (s === 'down') M.go('fly', { from: 0.36, speed: 0.95, stiff: 24 });
    else if (s === 'rise') M.go('getUp', { from: 0.05, speed: 1.45 / (RULE.rise / TPS), stiff: 14 });
    else if (s === 'throwing') M.go('hook', { from: 0.12, speed: 0.35, stiff: 20 });
    else if (s === 'jump') M.go('guard', { stiff: 14 });
    else if (s === 'dash') M.go('guard', { stiff: 26 });
    else if (s === 'roll') M.go('rollRun', { from: ROLL[0], speed: (ROLL[1] - ROLL[0]) / (RULE.roll / TPS), stiff: 26 });
    else if (s === 'win') M.go('joy', { from: 0, speed: 1, stiff: 8 });
    if (/air|down|rise|held|dash|roll/.test(s)) feet.L.hold = feet.R.hold = null;
  }
  // what changes inside an act
  function runs(f) {
    const s = f.act;
    if (/^(stand|duck|side|block|call|hyper)$/.test(s)) { const want = f.guarding ? 'block' : 'guard'; if (guard !== want) { M.go(want === 'block' ? 'block' : 'guard', { from: want === 'block' ? 0.2 : 0, speed: want === 'block' ? 0 : 1, stiff: guard ? 24 : was === 'strike' || was === 'hurt' ? 12 : 16 }); guard = want; } }
    if (s === 'strike' && dead && f.at > MOVES[f.move].hit) { dead = 0; M.speed(LOOKS[f.move].after); } // it has landed or missed: it runs out at its own pace
    if (s === 'air' && f.react === 'up' && f.at === 16 && M.name !== 'fly') M.go('fly', { from: 0.18, speed: 0.12, stiff: 10 });
    if (s === 'throwing' && f.at >= 14 && dead) { dead = 0; M.speed(0.9); }
  }
  // the natural places of the feet (n) against where they stand
  function walk(n, f, dt) {
    const vx = f.vx * TPS, vz = f.vz * TPS, v = Math.hypot(vx, vz); idle += dt; let any = feet.L.go || feet.R.go;
    for (const S of ['L', 'R']) if (!feet[S].hold) feet[S].hold = [n[S][0], 0, n[S][2]];
    const err = (S) => Math.hypot(n[S][0] - feet[S].hold[0], n[S][2] - feet[S].hold[2]);
    if (!any) {
      const S = err('L') > err('R') ? 'L' : 'R', e = err(S), limit = v > 1 ? 0.75 : idle > 0.12 ? 0.3 : 0.9;
      if (e > limit * size) { feet[S].go = { from: [...feet[S].hold], u: 0, secs: v > 9 ? 0.09 : v > 1 ? 0.13 : 0.16 }; b.steps++; idle = 0; }
    }
    for (const S of ['L', 'R']) {
      const F = feet[S], g = F.go; if (!g) continue;
      g.u = Math.min(1, g.u + dt / g.secs); const r = smooth(g.u), ahead = v > 1 ? 0.7 * size / v : 0; // it lands ahead of a body on its way
      F.hold = [near(g.from[0], n[S][0] + vx * ahead, r), Math.sin(g.u * Math.PI) * 0.45, near(g.from[2], n[S][2] + vz * ahead, r)];
      if (g.u >= 1) { F.hold[1] = 0; F.go = null; }
    }
  }
  return b;
}
