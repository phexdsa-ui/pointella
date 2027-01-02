// Shared moves on any rigged character (docs/characters.md, "Shared moves"): the clips of clips.js
// (idle, walk, guard, jab, cross, hook, kick, block, hits, flying back, falling, getting up) played on
// a character's own skeleton, whatever its rest pose and proportions.
//   clip(name)                       { secs, loop, hit, limb, stride, ... } (secs: played once; a `back` clip counts both ways)
//   poseAt(name, t, { amp })         the move at t seconds: { q, hip } (amp: how strong, against the guard; 1 as recorded)
//   mixPose(a, b, k)                 from a to b
//   createTrack()                    moves one after the other: .play(t, name, { speed, amp, fade, from }), .pose(t), .move(t);
//                                    each blends in from the one before and goes on from where that one left the hips
//   SHOWS, showPose(name, t)         a few moves put together to look at, round and round (games/rigged.html)
//   createActor(c)                   c: { mesh, rest, h } of buildTextured or buildRigged, still at rest and unmoved
//     .space        [left, right]: how many degrees further off the body the arms hang in every move (gear/fits.js, Character designer)
//     .apply(pose, { turns, feet, reach, fist })   poses the skeleton, standing on the ground it was built on
//        turns  extra turns, as poseBones (skin.js): { Head: [[ax, ay, az, angle]] }
//        lift   the whole body this much higher (flow.js eases her height with it)
//        feet   { L: [x, y, z], R: [...] }: moves a foot by this much, the knee follows (steps)
//        reach  { limb: 'L_Hand', to: [x, y, z], k }: brings a hand or a foot to a point (0..1), the elbow or knee follows. Or a list of them, one after the other, each
//               with elbow: [x, y, z], where the elbow points, and point, palm: which way the fingers and the palm look (a hand that holds a bow, a flute)
//        fist   0..1, the fingers closed; or each by itself, { L: [thumb, index, middle, ring, little], R: [...] } (a harp)
//     .grip(S, k)                    after a pose: the fingers of 'L' or 'R' closed round a thing (0..1)
//     .home()                        its rest again, before poseBones (skin.js) moves it
//     .spot(bone)                    where a bone is now, in the character's own space (as built)
//     .long(limb)                    how long the arm or the leg to 'L_Hand', 'R_Foot' is
//     .front(x, y, { arms, r })      how far forward (z) the body reaches at that height, posed as it is now
//     .leg, .floor, .toe             how long a leg is, where the ground is, how high each toe joint stands over it
// All in the character's own space: put its group in another one to stand and turn it somewhere.
import * as THREE from 'three';
import { CLIPS, FPS } from './clips.js';
import { BONES } from './bones.js';
import { FITS } from '../gear/fits.js';

const NB = BONES.length, at = Object.fromEntries(BONES.map((b, i) => [b, i]));
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer, ready = new Map();
function data(name) {
  if (!ready.has(name)) { const c = CLIPS[name]; if (!c) throw new Error(`no move called ${name}`); ready.set(name, closed({ ...c, q: new Int16Array(bytes(c.q)), hip: new Float32Array(bytes(c.hip)) })); }
  return ready.get(name);
}
// A move that goes round ends as it began, but some recordings only jump there in their last pose (the hips of Walk by 5 cm):
// what is missing is spread over the poses before it
const SEAM = 8;
function closed(c) {
  if (!c.loop || c.back || c.n < 3 * SEAM) return c;
  const end = (c.n - 1) * 4, side = Math.abs(c.hip[end] - c.hip[0]) < 0.12 ? 0 : c.hip[end] - c.hip[0], on = c.stride && Math.abs(c.hip[2] + c.stride - c.hip[end + 2]) < 0.12 ? c.stride : c.hip[end + 2] - c.hip[2]; // (a walk to the side does go there)
  const goal = { 0: c.hip[0] + side, 1: c.hip[1], 2: c.hip[2] + on };
  const spread = (list, wide, i, turn) => {
    const at = (f, a) => list[f * wide + i + a], last = c.n - 1, size = turn ? 4 : 1, sign = (f) => { if (!turn) return 1; let d = 0; for (let a = 0; a < 4; a++) d += at(f, a) * at(0, a); return d < 0 ? -1 : 1; };
    const g0 = sign(last), off = Array.from({ length: size }, (_, a) => (turn ? at(0, a) - g0 * at(last, a) : goal[i] - at(last, a)));
    for (let j = 0; j < SEAM; j++) { const k = 1 - j / SEAM, w = k * k * (3 - 2 * k), g = sign(last - j); for (let a = 0; a < size; a++) list[(last - j) * wide + i + a] += g * off[a] * w; }
  };
  for (const a of [0, 1, 2]) spread(c.hip, 4, a, false);
  for (let b = 0; b < NB * 4; b += 4) spread(c.q, NB * 4, b, true);
  return c;
}
export const MOVE_NAMES = Object.keys(CLIPS);
/** Another move beside those of clips.js: { n, secs, loop, back, stride, q: Int16Array, hip: Float32Array } (load-more.js) */
export function addClip(name, c) { if (name in CLIPS) throw new Error(`there is a move called ${name} already`); ready.set(name, closed(c)); }
export function clip(name) { const c = data(name); return { ...c, secs: c.back ? c.secs * 2 : c.secs }; }

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
export function mixPose(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const q = new Float32Array(NB * 4);
  for (let i = 0; i < NB * 4; i += 4) qa.fromArray(a.q, i).slerp(qb.fromArray(b.q, i), k).toArray(q, i);
  return { q, hip: a.hip.map((x, i) => x + (b.hip[i] - x) * k) };
}
export function poseAt(name, t, { amp = 1 } = {}) {
  const c = data(name); let round = 0;
  if (c.back) { const w = c.loop ? ((t % (2 * c.secs)) + 2 * c.secs) % (2 * c.secs) : Math.max(0, Math.min(2 * c.secs, t)); t = w > c.secs ? 2 * c.secs - w : w; }
  else if (c.loop) { round = Math.floor(t / c.secs); t -= round * c.secs; }
  const f = Math.max(0, Math.min(c.n - 1, c.n > 1 ? t / c.secs * (c.n - 1) : 0)), i = Math.min(c.n - 1, Math.floor(f)), j = Math.min(c.n - 1, i + 1), k = f - i;
  // a curve through four recorded poses, not a straight line between two: at 60 and 120 frames a second the corners of 30 poses a
  // second show. A move that goes round takes the outer ones from its other end (its last pose is its first, a stride further)
  const near = [i - 1, i, j, j + 1], w = [((2 - k) * k - 1) * k / 2, ((3 * k - 5) * k * k + 2) / 2, ((4 - 3 * k) * k + 1) * k / 2, (k - 1) * k * k / 2], shift = [0, 0, 0, 0];
  if (c.loop && !c.back) { if (near[0] < 0) { near[0] = c.n - 2; shift[0] = -1; } if (near[3] >= c.n) { near[3] = 1; shift[3] = 1; } }
  for (const e of [0, 3]) near[e] = Math.max(0, Math.min(c.n - 1, near[e]));
  const q = new Float32Array(NB * 4), hip = [0, 0, 0, 0], at0 = near[1] * NB * 4;
  for (let e = 0; e < 4; e++) for (let a = 0; a < 4; a++) hip[a] += w[e] * (c.hip[near[e] * 4 + a] + (a === 2 || a === 0 ? shift[e] * (c.hip[(c.n - 1) * 4 + a] - c.hip[a]) : 0));
  for (let b = 0; b < NB * 4; b += 4) {
    let len = 0;
    for (let e = 0; e < 4; e++) {
      const o = near[e] * NB * 4 + b, d = c.q[o] * c.q[at0 + b] + c.q[o + 1] * c.q[at0 + b + 1] + c.q[o + 2] * c.q[at0 + b + 2] + c.q[o + 3] * c.q[at0 + b + 3], g = d < 0 ? -w[e] : w[e];
      for (let a = 0; a < 4; a++) q[b + a] += g * c.q[o + a];
    }
    for (let a = 0; a < 4; a++) len += q[b + a] ** 2; len = Math.sqrt(len) || 1; for (let a = 0; a < 4; a++) q[b + a] /= len;
  }
  hip[2] += round * (c.stride ?? 0);
  const pose = { q, hip };
  return amp === 1 ? pose : louder(pose, c, amp);
}
// a move made stronger or weaker: each bone's turn away from the clip's last frame, times amp
function louder(pose, c, amp) {
  const o = (c.n - 1) * NB * 4, I = new THREE.Quaternion();
  for (let b = 0; b < NB * 4; b += 4) {
    qb.set(c.q[o + b], c.q[o + b + 1], c.q[o + b + 2], c.q[o + b + 3]).normalize(); qa.fromArray(pose.q, b).multiply(qc.copy(qb).invert());
    if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w);
    const a = 2 * Math.acos(Math.min(1, qa.w)), s = Math.sqrt(1 - Math.min(1, qa.w * qa.w));
    if (s > 1e-4) qa.setFromAxisAngle(I.set(qa.x / s, qa.y / s, qa.z / s, 0), a * amp); // I only lends x, y, z
    qa.multiply(qb).toArray(pose.q, b);
  }
  return pose;
}

const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export function createTrack() {
  const segs = [], now = (t) => Math.max(0, segs.findLastIndex((s) => s.t <= t));
  const K = {
    segs,
    // speed, amp (how strong), fade: seconds to blend in, from: starts that far into the clip
    play(t, move, { speed = 1, amp = 1, fade = 0.18, from = 0 } = {}) {
      const base = segs.length ? K.pose(t).hip[2] - poseAt(move, from, { amp }).hip[2] : 0;
      segs.push({ t, move, speed, amp, fade, from, base });
    },
    pose(t, i = now(t)) {
      const s = segs[i], p = poseAt(s.move, s.from + Math.max(0, t - s.t) * s.speed, { amp: s.amp }), k = i ? (t - s.t) / s.fade : 1;
      p.hip[2] += s.base;
      return k >= 1 ? p : mixPose(K.pose(t, i - 1), p, smooth(k));
    },
    move: (t) => segs[now(t)].move,
  };
  return K;
}
// [when, move, options] and how long a round takes; the last ends as the first begins
export const SHOWS = {
  walk: { secs: null, moves: [[0, 'walk']] },
  punch: { secs: 2.6, moves: [[0, 'guard'], [0.4, 'jab', { fade: 0.08 }], [1.15, 'cross', { fade: 0.08 }], [2.05, 'guard']] },
  kick: { secs: 2.2, moves: [[0, 'guard'], [0.5, 'kick', { fade: 0.2 }], [1.55, 'guard', { fade: 0.25 }]] },
  block: { secs: 2.4, moves: [[0, 'guard'], [0.5, 'block', { fade: 0.16 }], [1.7, 'guard', { fade: 0.25 }]] },
  hit: { secs: 2.8, moves: [[0, 'guard'], [0.5, 'hitHead', { amp: 2.2, fade: 0.05, speed: 0.8 }], [0.95, 'guard', { fade: 0.25 }], [1.7, 'hitBody', { amp: 1.7, fade: 0.05, speed: 0.8 }], [2.1, 'guard', { fade: 0.25 }]] },
  fall: { secs: 6.2, moves: [[0, 'idle'], [0.6, 'fall', { fade: 0.2 }], [3.8, 'getUp', { fade: 0.3 }], [5.3, 'idle', { fade: 0.4 }]] },
};
const shows = new Map();
export function showPose(name, t) {
  if (!shows.has(name)) { const k = createTrack(); for (const [at, move, o] of SHOWS[name].moves) k.play(at, move, o); shows.set(name, k); }
  const { secs } = SHOWS[name], k = shows.get(name), at = secs ? t % secs : t, p = k.pose(at);
  if (!secs) { p.gone = [p.hip[0], p.hip[2]]; p.hip[2] = p.hip[0] = 0; } // walks on the spot; gone: how far it would be (flow.js)
  return { pose: p, fist: isGuard(k.move(at)) ? 1 : 0.25 };
}
export const isGuard = (move) => /guard|jab|cross|hook|kick|block/.test(move); // the fists are closed

const CHILD = { Upperarm: 'Forearm', Forearm: 'Hand', Thigh: 'Calf', Calf: 'Foot' };
const FINGERS = ['Index', 'Mid', 'Ring', 'Pinky'];
export function createActor(c) {
  const { rest, mesh } = c, order = rest.order, n = order.length, index = new Map(order.map((b, i) => [b, i])), named = Object.fromEntries(order.map((b, i) => [b.name, i]));
  mesh.updateWorldMatrix(true, false); order[0].parent.updateWorldMatrix(true, true);
  const W0 = order.map((b) => rest.world.get(b)), P0 = order.map((b) => b.getWorldPosition(new THREE.Vector3())), par = order.map((b) => index.get(b.parent) ?? -1);
  const inv0 = W0.map((q) => q.clone().invert()), rootInv = order[0].parent.matrixWorld.clone().invert(), rootQ = order[0].parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  const scale = order[0].parent.getWorldScale(new THREE.Vector3()).x;
  const bone = order.map((b) => at[b.name] ?? -1);
  const pos = (name) => P0[named[name]], dist = (a, b) => pos(a).distanceTo(pos(b));
  // from its rest pose to the common one: its limbs straightened, joint after joint
  const lead = new Map(BONES.map((b) => [b, new THREE.Quaternion()])), dir = new THREE.Vector3();
  for (const S of ['L', 'R']) {
    for (const [part, to] of Object.entries(CHILD)) {
      const up = part === 'Forearm' ? lead.get(`${S}_Upperarm`) : part === 'Calf' ? lead.get(`${S}_Thigh`) : new THREE.Quaternion();
      dir.copy(pos(`${S}_${to}`)).sub(pos(`${S}_${part}`)).normalize().applyQuaternion(up);
      lead.get(`${S}_${part}`).setFromUnitVectors(dir, /arm/.test(part) ? new THREE.Vector3(S === 'L' ? 1 : -1, 0, 0) : new THREE.Vector3(0, -1, 0)).multiply(up);
    }
    lead.get(`${S}_Hand`).copy(lead.get(`${S}_Forearm`));
  }
  const toWorld = order.map((b, i) => (bone[i] < 0 ? null : lead.get(b.name).clone().multiply(W0[i])));
  const leg = ['L', 'R'].reduce((s, S) => s + dist(`${S}_Thigh`, `${S}_Calf`) + dist(`${S}_Calf`, `${S}_Foot`), 0) / 2;
  const body = sampleBody(mesh, order, index), floor = body.floor;
  const sole = { L: pos('L_Foot').y - floor, R: pos('R_Foot').y - floor }, toe = { L: pos('L_ToeBase').y - floor, R: pos('R_ToeBase').y - floor };
  const W = W0.map((q) => q.clone()), P = P0.map((p) => p.clone()), T = W0.map(() => new THREE.Quaternion()), local = order.map((b) => rest.local.get(b).clone());
  const fingers = fistOf(named, P0, W0, par);

  // positions and turns down the chain from the bone i on; W of the shared bones is given, the rest ride along
  const place = (from = 0) => {
    for (let i = from; i < n; i++) {
      const p = par[i]; if (p < 0) continue;
      if (bone[i] < 0) W[i].copy(W[p]).multiply(inv0[p]).multiply(W0[i]);
      P[i].copy(P0[i]).sub(P0[p]).applyQuaternion(qa.copy(W[p]).multiply(inv0[p])).add(P[p]);
    }
  };
  // two bones and a goal: bend the middle joint to the length, swing the pair onto it
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), axis = new THREE.Vector3();
  function bend(a, b, e, goal) {
    va.copy(P[b]).sub(P[a]); vb.copy(P[e]).sub(P[b]); const l1 = va.length(), l2 = vb.length();
    const want = Math.max(Math.abs(l1 - l2) * 1.05, Math.min((l1 + l2) * 0.999, goal.distanceTo(P[a])));
    axis.copy(va).cross(vb); if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0).applyQuaternion(W[a]); axis.normalize();
    const now = va.angleTo(vb), need = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - want * want) / (2 * l1 * l2))));
    W[b].premultiply(qa.setFromAxisAngle(axis, need - now)); vb.applyQuaternion(qa);
    qb.setFromUnitVectors(vc.copy(va).add(vb).normalize(), axis.copy(goal).sub(P[a]).normalize());
    W[a].premultiply(qb); W[b].premultiply(qb); place(a);
  }
  // the elbow turned round the line from the shoulder to the hand, towards `to`; the hand stays
  function swivel(a, b, e, to, k) {
    axis.copy(P[e]).sub(P[a]).normalize(); va.copy(P[b]).sub(P[a]).projectOnPlane(axis); vb.fromArray(to).projectOnPlane(axis); if (va.lengthSq() < 1e-8 || vb.lengthSq() < 1e-8) return;
    const turn = va.angleTo(vb) * (vc.copy(va).cross(vb).dot(axis) < 0 ? -1 : 1) * k; qa.setFromAxisAngle(axis, turn); W[a].premultiply(qa); W[b].premultiply(qa); place(a);
  }
  // the hand laid so that its fingers and its palm look where they should; the forearm takes half of the turn, as a real one does
  const palms = {}, m4 = new THREE.Matrix4(), qd = new THREE.Quaternion(), facing = (along, palm) => { vb.copy(palm).projectOnPlane(along).normalize(); return new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(along, vb, vc.copy(along).cross(vb))); };
  for (const S of ['L', 'R']) { const p = (f) => P0[named[`${S}_${f}`]], h = p('Hand'), i1 = p('Index1'), i4 = p('Pinky1'), t = p('Thumb3'); if (!i1 || !i4 || i1.distanceTo(i4) < 0.02) continue; const along = i1.clone().add(i4).multiplyScalar(0.5).sub(h).normalize(), palm = i4.clone().sub(i1).cross(along).normalize(); if (t && palm.dot(t.clone().sub(i1)) < 0) palm.negate(); palms[S] = facing(along, palm).invert(); }
  function lay(b, e, S, { point, palm, k }) {
    if (!palms[S]) return; const want = facing(va.fromArray(point).normalize().clone(), axis.fromArray(palm)).multiply(palms[S]).multiply(W0[e]);
    axis.copy(P[e]).sub(P[b]).normalize(); qd.copy(want).multiply(qa.copy(W[e]).invert()); const along = 2 * Math.atan2(axis.x * qd.x + axis.y * qd.y + axis.z * qd.z, qd.w), turn = Math.atan2(Math.sin(along), Math.cos(along));
    W[b].premultiply(qa.setFromAxisAngle(axis, turn * 0.5 * k)); W[e].slerp(want, k); place(b);
  }
  const home = order.map((b) => b.position.clone()); let moved = false;
  const goal = new THREE.Vector3(), v = new THREE.Vector3();
  const chain = (limb) => { const S = limb[0]; return (/Hand/.test(limb) ? [`${S}_Upperarm`, `${S}_Forearm`, limb] : [`${S}_Thigh`, `${S}_Calf`, `${S}_Foot`]).map((x) => named[x]); };
  // the arms' space: a character's own setting (gear/fits.js, set in the Character designer), on top of every move. An arm that hangs is
  // turned out from the shoulder by that much, a level one half as much, a raised one not at all, so no hand goes over the head
  const arms = ['L', 'R'].map((S, k) => ({ i: named[`${S}_Upperarm`], long: pos(`${S}_Forearm`).clone().sub(pos(`${S}_Upperarm`)).normalize(), sign: k ? -1 : 1, k })), chest = named.Spine02 ?? named.Hip, qc = new THREE.Quaternion(), up3 = new THREE.Vector3();
  const spaced = (i) => { const a = arms[0].i === i ? arms[0] : arms[1].i === i ? arms[1] : null, by = a && A.space[a.k]; if (!by) return;
    qc.copy(W[chest]).multiply(inv0[chest]); up3.set(0, -1, 0).applyQuaternion(qc); const down = v.copy(a.long).applyQuaternion(qa.copy(W[i]).multiply(inv0[i])).dot(up3), x = Math.max(0, Math.min(1, (down + 0.5))), k = x * x * (3 - 2 * x);
    qa.setFromAxisAngle(v.set(0, 0, 1).applyQuaternion(qc), by * k * a.sign * Math.PI / 180); T[i].premultiply(qa); W[i].premultiply(qa); };
  const A = {
    leg, floor, toe, sole,
    space: [...(FITS[c.who]?.arms ?? [0, 0])], // [left, right] in degrees
    spot: (name) => P[named[name]].clone(),
    // how long an arm or a leg is, by its end ('L_Hand', 'R_Foot')
    long(limb) { const [a, b, e] = chain(limb); return P0[a].distanceTo(P0[b]) + P0[b].distanceTo(P0[e]); },
    // back to its rest places and fingers, for a move made of turns alone (skin.js poseBones)
    home() { if (moved) { order.forEach((b, i) => { b.position.copy(home[i]); b.quaternion.copy(local[i]); }); moved = false; order[0].parent.updateMatrixWorld(true); } },
    grip(S, k = 1) {
      moved = true;
      for (const f of fingers) if (f.f && order[f.i].name[0] === S) { order[f.i].quaternion.copy(local[f.i]).multiply(qa.setFromAxisAngle(f.axis, f.angle * k)); order[f.i].updateMatrixWorld(true); }
    },
    front: (x, y, o) => body.front(x, y, o, P, W, P0, inv0),
    apply(pose, { turns = {}, feet = null, reach = null, fist = 0, lift = 0 } = {}) {
      moved = true;
      for (let i = 0; i < n; i++) {
        const p = par[i]; if (p < 0) T[i].identity(); else T[i].copy(T[p]);
        for (const [x, y, z, a] of turns[order[i].name] ?? []) T[i].premultiply(qa.setFromAxisAngle(v.set(x, y, z).normalize(), a));
        if (bone[i] >= 0) W[i].fromArray(pose.q, bone[i] * 4).multiply(toWorld[i]).premultiply(T[i]);
        else if (p < 0) W[i].copy(W0[i]);
        if (bone[i] >= 0) spaced(i);
      }
      // the hips where the move has them, in its own leg lengths; then the lower foot as high as the move has it
      const hip = named.Hip, moveHip = (dx, dy, dz) => { for (let i = 0; i < n; i++) if (i === hip || under[i]) { P[i].x += dx; P[i].y += dy; P[i].z += dz; } };
      P[hip].copy(P0[hip]); place();
      v.copy(P[named.L_Thigh]).add(P[named.R_Thigh]).multiplyScalar(0.5);
      moveHip(mid.x + pose.hip[0] * leg - v.x, 0, mid.z + pose.hip[2] * leg - v.z);
      const low = Math.min(...['L', 'R'].map((S) => Math.min(P[named[`${S}_Foot`]].y - sole[S], P[named[`${S}_ToeBase`]].y - toe[S]))) - floor;
      moveHip(0, pose.hip[3] * leg - low + lift, 0);
      if (feet) for (const S of ['L', 'R']) if (feet[S]) { const [a, b, e] = chain(`${S}_Foot`); goal.copy(P[e]).add(v.fromArray(feet[S])); bend(a, b, e, goal); }
      for (const r of reach ? [reach].flat() : []) if (r.k > 0) { const [a, b, e] = chain(r.limb); goal.copy(P[e]).lerp(v.fromArray(r.to), r.k); bend(a, b, e, goal); if (r.elbow) swivel(a, b, e, r.elbow, r.k); if (r.point) lay(b, e, r.limb[0], r); }
      // lying down: a thick body rests on the ground, not in it
      const lying = Math.max(0, Math.min(1, (0.62 - pose.hip[1]) / 0.2));
      if (lying > 0) { const under = floor - body.lowest(P, W, P0, inv0); if (under > 0) moveHip(0, under * lying, 0); }
      for (let i = 0; i < n; i++) {
        const p = par[i], b = order[i];
        if (p < 0) { b.quaternion.copy(rootQ).multiply(W[i]); b.position.copy(P[i]).applyMatrix4(rootInv); }
        else if (bone[i] >= 0) b.quaternion.copy(W[p]).invert().multiply(W[i]);
        else b.quaternion.copy(local[i]);
        if (i === hip && p >= 0) b.position.copy(v.copy(P[i]).sub(P[p]).applyQuaternion(qa.copy(W[p]).invert()).divideScalar(scale));
      }
      if (fist.L || fist > 0) for (const f of fingers) { const k = fist.L ? fist[f.S][f.f] : f.f ? fist : 0; if (k) order[f.i].quaternion.copy(local[f.i]).multiply(qa.setFromAxisAngle(f.axis, f.angle * k)); }
      order[0].parent.updateMatrixWorld(true);
    },
  };
  const under = order.map((b) => { for (let o = b.parent; o; o = o.parent) if (o.name === 'Hip') return true; return false; });
  const mid = pos('L_Thigh').clone().add(pos('R_Thigh')).multiplyScalar(0.5);
  return A;
}

// Some points of the body and the arms (not the legs), each on its strongest bone: how low and how far forward it reaches
function sampleBody(mesh, order, index) {
  const G = mesh.geometry, P = G.attributes.position, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, v = new THREE.Vector3(), pts = [];
  let floor = Infinity; const step = Math.max(1, Math.floor(P.count / 1200));
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld); floor = Math.min(floor, v.y);
    if (i % step) continue;
    let k = 0; for (let j = 1; j < 4; j++) if (SW.getComponent(i, j) > SW.getComponent(i, k)) k = j;
    const b = mesh.skeleton.bones[SI.getComponent(i, k)];
    if (b && /Hip|Pelvis|Waist|Spine|Neck|Head|Face/.test(b.name)) pts.push([index.get(b), v.clone(), false]);
    else if (b && /arm|Hand|Elbow/.test(b.name)) pts.push([index.get(b), v.clone(), true]);
  }
  const now = ([i, p], Pw, W, P0, inv0) => v.copy(p).sub(P0[i]).applyQuaternion(qa.copy(W[i]).multiply(inv0[i])).add(Pw[i]);
  return {
    floor,
    lowest(...at) { let m = Infinity; for (const p of pts) if (!p[2]) m = Math.min(m, now(p, ...at).y); return m; },
    front(x, y, { arms = false, r = 0.6 } = {}, ...at) { let m = -Infinity; for (const p of pts) if (arms || !p[2]) { now(p, ...at); if (Math.abs(v.x - x) < r && Math.abs(v.y - y) < r) m = Math.max(m, v.z); } return m; },
  };
}

// How the fingers close: each about the line across the knuckles, towards the palm (the thumb's side).
// A hand modelled closed has its finger bones in one spot: it stays as it is.
function fistOf(named, P0, W0, par) {
  const out = [];
  for (const S of ['L', 'R']) {
    const p = (f, k) => P0[named[`${S}_${f}${k}`]]; if (!p('Index', 1) || !p('Pinky', 1)) continue;
    const across = p('Pinky', 1).clone().sub(p('Index', 1)), along = p('Mid', 2).clone().sub(p('Mid', 1));
    if (across.length() < 0.08 || along.length() < 0.05) continue;
    across.normalize(); along.normalize();
    const palm = across.clone().cross(along).normalize(); if (palm.dot(p('Thumb', 3).clone().sub(p('Index', 1))) < 0) palm.negate();
    const axis = along.clone().cross(palm).normalize(); // turning about it brings `along` to `palm`
    for (const f of FINGERS) for (const k of [1, 2, 3]) { const i = named[`${S}_${f}${k}`]; if (i != null) out.push({ i, S, f: FINGERS.indexOf(f) + 1, axis: axis.clone().applyQuaternion(W0[i].clone().invert()), angle: [1.2, 1.4, 0.9][k - 1] }); }
    // the thumb, only when each finger moves by itself: across to the first finger
    if (p('Thumb', 2) && p('Thumb', 3)) { const a = p('Thumb', 3).clone().sub(p('Thumb', 2)), x = a.clone().cross(p('Index', 2).clone().sub(p('Thumb', 2))); if (x.lengthSq() > 1e-6) for (const k of [2, 3]) { const i = named[`${S}_Thumb${k}`]; out.push({ i, S, f: 0, axis: x.clone().normalize().applyQuaternion(W0[i].clone().invert()), angle: [0.45, 0.6][k - 2] }); } }
  }
  return out;
}
