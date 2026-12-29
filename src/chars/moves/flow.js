// Moves that flow (docs/characters.md, "Smooth moves"): between a move and the skeleton.
//   momentum   another move does not cut in: the body goes on with the swing it had, and that dies away
//   feet       a foot that stands on the ground stays on its spot until it is lifted; the knee follows
//   const flow = createFlow(actor)            createActor's (play.js)
//     .apply(at, t, dt, key, opts)            in place of actor.apply(at(t), opts). at(t): the move's pose at t seconds; key: another
//                                             one is another move; opts: as apply. A pose shown on the spot carries `gone`, how far
//                                             it would have walked (leg lengths): the foot stands on that moving ground
//     .stop()                                 nothing carried over from here on (another character, a jump in time)
//     .held                                   { L, R }: which feet stand; .off: how far each is off the move
//   turned(pose, turns)                       the turns of skin.js (MOVES) laid into a pose, so that they flow too
import * as THREE from 'three';
import { BONES } from './bones.js';

const CALM = 11;                  // how fast the old swing dies away: gone after about 0.4 s
const HOLD = 0.9, LET = 2;        // leg lengths a second: a foot slower than this stands, faster than that it goes
const LOW = 0.035, HIGH = 0.09;   // leg lengths over the ground: the same for its height
const REACH = 0.16;               // leg lengths a standing foot may be off the move, then it lets go
const BACK = 14;                  // how fast a foot that was let go is back in the move
const NB = BONES.length, SIDES = ['L', 'R'];
const PARENT = BONES.map((b) => BONES.indexOf({ Waist: 'Hip', Spine01: 'Waist', Spine02: 'Spine01', NeckTwist01: 'Spine02', Head: 'NeckTwist01', Clavicle: 'Spine02', Upperarm: 'Clavicle', Forearm: 'Upperarm', Hand: 'Forearm', Thigh: 'Hip', Calf: 'Thigh', Foot: 'Calf', ToeBase: 'Foot' }[b.replace(/^[LR]_/, '')]?.replace(/^(Clavicle|Upperarm|Forearm|Thigh|Calf|Foot)$/, `${b.slice(0, 2)}$1`)));

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3();
// the turn from b to a as one arrow (axis times angle), and back
function arrow(a, b, i, out) {
  qa.fromArray(a, i).multiply(qb.fromArray(b, i).invert()); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w);
  const s = Math.hypot(qa.x, qa.y, qa.z), k = s < 1e-6 ? 2 : 2 * Math.atan2(s, qa.w) / s; return out.set(qa.x * k, qa.y * k, qa.z * k);
}
const turnBy = (v) => { const a = v.length(); return a < 1e-7 ? qa.identity() : qa.setFromAxisAngle(vb.copy(v).divideScalar(a), a); };

export function turned(pose, turns) {
  const T = [], q = new Float32Array(pose.q.length);
  for (let i = 0; i < NB; i++) {
    const t = T[i] = PARENT[i] < 0 ? new THREE.Quaternion() : T[PARENT[i]].clone();
    for (const [x, y, z, a] of turns[BONES[i]] ?? []) t.premultiply(qa.setFromAxisAngle(va.set(x, y, z).normalize(), a));
    qb.fromArray(pose.q, i * 4).premultiply(t).toArray(q, i * 4);
  }
  return { ...pose, q };
}

export function createFlow(actor) {
  let key = null, out = null, before = null, gap = 0, since = 0, fist = 0; // out, before: the last two poses shown, gap: the time between them
  const x0 = BONES.map(() => new THREE.Vector3()), v0 = BONES.map(() => new THREE.Vector3()), h0 = [0, 0, 0, 0], g0 = [0, 0, 0, 0]; // what is left of the old move: how far off, how fast
  const foot = Object.fromEntries(SIDES.map((S) => [S, { held: false, spot: new THREE.Vector3(), off: [0, 0, 0], last: null }]));
  let gone = [0, 0];

  function carry(pose, next, step) { // another move: what the body does now, seen from the new one
    for (let i = 0; i < NB; i++) {
      arrow(out.q, pose.q, i * 4, x0[i]); v0[i].set(0, 0, 0);
      if (before && gap > 0) v0[i].add(arrow(out.q, before.q, i * 4, va).divideScalar(gap));
      v0[i].sub(arrow(next.q, pose.q, i * 4, va).divideScalar(step)); const fast = v0[i].length(); if (fast > 12) v0[i].multiplyScalar(12 / fast);
    }
    for (let a = 0; a < 4; a++) { h0[a] = out.hip[a] - pose.hip[a]; g0[a] = (before && gap > 0 ? (out.hip[a] - before.hip[a]) / gap : 0) - (next.hip[a] - pose.hip[a]) / step; }
    since = 0;
  }
  function eased(pose) { // a spring that comes to rest without swinging over
    const e = Math.exp(-CALM * since), q = new Float32Array(pose.q.length);
    if (e < 1e-3) return { ...pose, hip: [...pose.hip] };
    for (let i = 0; i < NB; i++) { va.copy(v0[i]).addScaledVector(x0[i], CALM).multiplyScalar(since).add(x0[i]).multiplyScalar(e); turnBy(va).multiply(qb.fromArray(pose.q, i * 4)).toArray(q, i * 4); }
    return { ...pose, q, hip: pose.hip.map((h, a) => h + (h0[a] + (g0[a] + CALM * h0[a]) * since) * e) };
  }
  function stand(pose, dt) { // where each foot goes, from where the move has it
    const leg = actor.leg, feet = {}, now = pose.gone ?? [0, 0];
    for (const S of SIDES) {
      const F = foot[S], toe = actor.spot(`${S}_ToeBase`), high = (toe.y - actor.floor - actor.toe[S]) / leg;
      toe.x += now[0] * leg; toe.z += now[1] * leg; // on ground that stays
      const fast = F.last && dt > 0 ? Math.hypot(toe.x - F.last.x, toe.z - F.last.z) / leg / dt : 0;
      const far = Math.hypot(F.spot.x - toe.x, F.spot.z - toe.z) / leg;
      if (F.held && (high > HIGH || fast > LET || far > REACH)) F.held = false;
      else if (!F.held && high < LOW && fast < HOLD) { F.held = true; F.spot.set(toe.x + F.off[0], 0, toe.z + F.off[2]); } // where it is shown, so nothing jumps
      if (F.held) { F.off[0] = F.spot.x - toe.x; F.off[2] = F.spot.z - toe.z; } else { const k = Math.exp(-BACK * dt); F.off[0] *= k; F.off[2] *= k; }
      F.last = toe; feet[S] = F.off;
    }
    return feet;
  }
  return {
    get held() { return { L: foot.L.held, R: foot.R.held }; }, get off() { return { L: Math.hypot(...foot.L.off), R: Math.hypot(...foot.R.off) }; },
    stop() { key = out = before = null; since = 1e3; for (const S of SIDES) Object.assign(foot[S], { held: false, off: [0, 0, 0], last: null }); },
    apply(at, t, dt, name, opts = {}) {
      const pose = at(t), leg = actor.leg;
      if (out && name !== key) {
        carry(pose, at(t + 1 / 60), 1 / 60);
        const g = pose.gone ?? [0, 0]; for (const S of SIDES) for (const v of [foot[S].spot, foot[S].last]) if (v) { v.x += (g[0] - gone[0]) * leg; v.z += (g[1] - gone[1]) * leg; } // the ground did not jump
      } else since += dt;
      if (!out) since = 1e3;
      const show = eased(pose); key = name; gone = pose.gone ?? [0, 0];
      const want = opts.fist ?? 0; fist = out ? want + (fist - want) * Math.exp(-CALM * dt) : want;
      if (dt > 0 || !out) { before = out; gap = dt; out = show; }
      const o = { ...opts, fist: fist < 0.01 ? 0 : fist };
      actor.apply(show, o);
      const lying = show.hip[1] < 0.62; // a body on the ground does not stand on its feet
      if (lying) for (const S of SIDES) { foot[S].held = false; }
      const feet = stand(show, dt);
      if (SIDES.some((S) => Math.hypot(...feet[S]) > 1e-3 * leg)) actor.apply(show, { ...o, feet });
      return show;
    },
  };
}
