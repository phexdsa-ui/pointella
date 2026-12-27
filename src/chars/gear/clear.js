// Keeps what is in the right hand out of the body (docs/gear.md, "Never through the head"). The moves were recorded with
// empty hands, so a raised fist would put a blade through the skull. After every pose the wrist turns just as far as the
// piece needs to pass; where that is not enough (a big head, a lantern that hangs), the arm swings out a little too.
//   const clear = createClear(mesh, root, { ground })   the rigged mesh at rest, the group that carries the body about;
//                                          ground: the ground's height in the world, when the body can sink against it (ducking)
//     clear.hold(object, fit, { up, at })  what the hand holds now (null: nothing). fit: its matrix on the hand's bone; at: the
//                                          fist's middle there (else where the piece hangs);
//                                          up: its turn when it hangs upright in every move (a lantern), else it is stiff
//     clear.tick(t)                        after the pose and the grip, before anything that reads the hand. A step in time
//                                          that is no step (another picture) starts anew instead of gliding there
//     clear.measure()                      how deep the piece is in the body as it stands: { head, body, limb, floor }
//     clear.depth(object, pts, names)      how deep another piece is in some of the solids (check.js): pts in the object's own space
//     clear.where                          the deepest spot in the world: .head, .body, .limb, .floor after measure(), .worn after depth()
//     clear.turned  .swung                 how far the wrist and the arm are off the move, in radians
//     clear.off                            true: hands off (tests, to see a move as it was recorded)
// The body here is a few simple solids, measured once on the figure at rest: for the head and each part of the trunk how
// far it reaches in every direction from its middle, for the limbs a round bar. World units: a character is about 10 tall.
import * as THREE from 'three';

const AROUND = 20, UP = 12, SHARE = 0.75; // the directions; the share of the skin in one that counts (a loose strand does not)
const TRUNK = ['Head', 'NeckTwist01', 'Spine02', 'Spine01', 'Waist', 'Hip', 'Pelvis'];
const LIMBS = [['L_Thigh', 'L_Calf'], ['R_Thigh', 'R_Calf'], ['L_Calf', 'L_Foot'], ['R_Calf', 'R_Foot'], ['L_Upperarm', 'L_Forearm'], ['L_Forearm', 'L_Hand'], ['R_Upperarm', 'R_Forearm']];
const POINTS = 22, FIST = 0.75;  // points on the piece; what is this near the grip is in the fist
const ROOM = 0.22;               // the air it keeps from the body
const WRIST = 1.22, ARM = 0.6;   // how far each may go off the move
const SPEED = 16, EASE = 22, HURRY = 40; // radians a second at most; how quickly it goes there; at most while the piece is in the body
const INSIDE = 14 * ROOM + 1.5;  // a hand that is this much in the way (`bad`) has the piece in the body
const V = () => new THREE.Vector3();

const bin = (x, y, z, r) => Math.min(UP - 1, Math.floor(Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI * UP)) * AROUND + Math.min(AROUND - 1, Math.floor((Math.atan2(x, z) / Math.PI + 1) / 2 * AROUND));
const shareOf = (list) => list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * SHARE))];

// each: { name, bone, reach, max, rest } (rest: from the bone to the solid's own space) or { name, bone, end, r }
function solidsOf(mesh, toRoot) {
  const G = mesh.geometry, P = G.attributes.position, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, bones = mesh.skeleton.bones, by = {}, out = [], v = V();
  const bone = Object.fromEntries(bones.map((b) => [b.name, b])), M = toRoot.clone().multiply(mesh.matrixWorld), at = (n) => V().setFromMatrixPosition(bone[n].matrixWorld).applyMatrix4(toRoot);
  const partOf = bones.map((b) => { for (let o = b; o?.isBone; o = o.parent) { if (TRUNK.includes(o.name) || LIMBS.some((l) => l[0] === o.name)) return o.name; if (/Hand|Foot|Clavicle/.test(o.name)) return null; } return null; });
  for (let i = 0; i < P.count; i++) {
    let k = 0; for (let j = 1; j < 4; j++) if (SW.getComponent(i, j) > SW.getComponent(i, k)) k = j;
    const n = partOf[SI.getComponent(i, k)]; if (n) (by[n] ??= []).push(v.fromBufferAttribute(P, i).applyMatrix4(M).clone());
  }
  for (const name of TRUNK) {
    const pts = by[name]; if (!pts || pts.length < 40) continue;
    const mid = new THREE.Box3().setFromPoints(pts).getCenter(V()), far = Array.from({ length: AROUND * UP }, () => []);
    for (const p of pts) { v.copy(p).sub(mid); const r = v.length() || 1e-6; far[bin(v.x, v.y, v.z, r)].push(r); }
    const reach = Float32Array.from(far, (l) => (l.length ? shareOf(l) : 0));
    out.push({ name, bone: bone[name], reach, max: Math.max(...reach), rest: new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z).multiply(toRoot).multiply(bone[name].matrixWorld) });
  }
  for (const [name, end] of LIMBS) {
    const pts = by[name]; if (!pts || !bone[end]) continue;
    const a = at(name), d = at(end).sub(a), long = d.length(), r = []; d.normalize();
    for (const p of pts) { v.copy(p).sub(a); const t = v.dot(d); if (t > 0 && t < long) r.push(v.addScaledVector(d, -t).length()); }
    if (r.length) out.push({ name, bone: bone[name], end: bone[end], r: shareOf(r) });
  }
  return out;
}

// points spread over a piece, in the hand's space: each new one the farthest from those before
export function spread(object, fit) {
  object.updateMatrixWorld(true);
  const all = [], inv = object.matrixWorld.clone().invert(), m = new THREE.Matrix4(), grip = V().setFromMatrixPosition(fit);
  object.traverse((o) => { const P = o.geometry?.attributes.position; if (!P) return; m.copy(fit).multiply(inv).multiply(o.matrixWorld); for (let i = 0, by = Math.max(1, Math.floor(P.count / 600)); i < P.count; i += by) all.push(V().fromBufferAttribute(P, i).applyMatrix4(m)); });
  return { all, grip };
}
export function pick(all, from, n) {
  const out = [], d = all.map((p) => p.distanceToSquared(from));
  while (out.length < Math.min(n, all.length)) { let k = 0; for (let i = 1; i < d.length; i++) if (d[i] > d[k]) k = i; const p = all[k]; out.push(p); for (let i = 0; i < d.length; i++) d[i] = Math.min(d[i], all[i].distanceToSquared(p)); }
  return out;
}

export function createClear(mesh, root, { ground = null } = {}) {
  root?.updateWorldMatrix(true, false); mesh.updateWorldMatrix(true, true);
  const RI = root ? root.matrixWorld.clone().invert() : new THREE.Matrix4(), S = solidsOf(mesh, RI), bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]));
  const hand = bones.R_Hand, arm = bones.R_Upperarm, head = bones.Head; let low = Infinity;
  { const P = mesh.geometry.attributes.position, m = RI.clone().multiply(mesh.matrixWorld), v = V(); for (let i = 0; i < P.count; i++) low = Math.min(low, v.fromBufferAttribute(P, i).applyMatrix4(m).y); }
  const w = new THREE.Vector2(), a = V(), at = new Float32Array(POINTS * 3), H = new THREE.Matrix4(), HC = new THREE.Matrix4(), HA = new THREE.Matrix4(), M = new THREE.Matrix4(), W = new THREE.Matrix4();
  const shoulder = V(), p = V(), q = V(), ax = V(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), QP = new THREE.Quaternion(), set = { hand: new THREE.Quaternion(), arm: new THREE.Quaternion() }, own = { hand: new THREE.Quaternion(), arm: new THREE.Quaternion() };
  for (const s of S) { s.to = new THREE.Matrix4(); s.p = V(); s.e = V(); }
  const ring = [new THREE.Vector2()]; for (const g of [0.21, 0.42, 0.66, 0.94, WRIST]) for (let i = 0; i < 10; i++) ring.push(new THREE.Vector2(Math.cos(i / 5 * Math.PI), Math.sin(i / 5 * Math.PI)).multiplyScalar(g));
  let it = null, last = null, ours = false, floor = low, first = true;
  const deep = { head: 0, body: 0, limb: 0, floor: 0 };

  // where everything is now, in the body's own space
  function look() {
    root?.updateWorldMatrix(true, false); if (root) W.copy(root.matrixWorld).invert(); else W.identity();
    H.copy(W).multiply(hand.matrixWorld); shoulder.setFromMatrixPosition(arm.matrixWorld).applyMatrix4(W);
    floor = ground === null || !root ? low : q.set(root.matrixWorld.elements[12], ground, root.matrixWorld.elements[14]).applyMatrix4(W).y;
    for (const s of S) { if (s.reach) s.to.copy(M.copy(W).multiply(s.bone.matrixWorld).invert()).premultiply(s.rest); else { s.p.setFromMatrixPosition(s.bone.matrixWorld).applyMatrix4(W); s.e.setFromMatrixPosition(s.end.matrixWorld).applyMatrix4(W); } }
  }
  // the hand's matrix with the arm swung by a and the wrist turned by w
  const swing = (v, to) => { const g = v.length(); if (g < 1e-4) return to.copy(H); M.makeRotationAxis(ax.copy(v).divideScalar(g), g); to.copy(H); to.elements[12] -= shoulder.x; to.elements[13] -= shoulder.y; to.elements[14] -= shoulder.z; to.premultiply(M); to.elements[12] += shoulder.x; to.elements[13] += shoulder.y; to.elements[14] += shoulder.z; return to; };
  const about = (u) => ax.copy(it.u).multiplyScalar(u.x).addScaledVector(it.v, u.y).normalize();
  const turn = (u, from, to) => { const g = u.length(); return g < 1e-4 ? to.copy(from) : to.copy(from).multiply(M.makeRotationAxis(about(u), g)); };
  const keepSpot = (part, from, i) => { (C.where[part] ??= V()).fromArray(from, i); if (root) C.where[part].applyMatrix4(root.matrixWorld); };
  // points at [x, y, z, ...] in the body's space against one solid: add(depth) for each near it (minus: outside)
  function against(s, at, n, add) {
    if (s.reach) { const e = s.to.elements, far = (s.max + ROOM) ** 2; for (let i = 0; i < n * 3; i += 3) { const X = at[i], Y = at[i + 1], Z = at[i + 2], x = e[0] * X + e[4] * Y + e[8] * Z + e[12], y = e[1] * X + e[5] * Y + e[9] * Z + e[13], z = e[2] * X + e[6] * Y + e[10] * Z + e[14], rr = x * x + y * y + z * z; if (rr < far) { const r = Math.sqrt(rr) || 1e-6; add(s.reach[bin(x, y, z, r)] - r, i); } } return; }
    const dx = s.e.x - s.p.x, dy = s.e.y - s.p.y, dz = s.e.z - s.p.z, L = dx * dx + dy * dy + dz * dz || 1, far = (s.r + ROOM) ** 2;
    for (let i = 0; i < n * 3; i += 3) { const x = at[i] - s.p.x, y = at[i + 1] - s.p.y, z = at[i + 2] - s.p.z, k = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / L)), rr = (x - k * dx) ** 2 + (y - k * dy) ** 2 + (z - k * dz) ** 2; if (rr < far) add(s.r - Math.sqrt(rr), i); }
  }
  // how much a hand there is in the way: its deepest point with the air it keeps, the deepest without, and all together
  function bad(m, tell = null) {
    const n = it.pts.length; let near = 0, worst = 0, sum = 0;
    if (it.up) { p.copy(it.grip).applyMatrix4(m); for (let i = 0; i < n; i++) q.copy(it.pts[i]).add(p).toArray(at, i * 3); } else for (let i = 0; i < n; i++) q.copy(it.pts[i]).applyMatrix4(m).toArray(at, i * 3);
    let part = 'head'; const add = (d, i) => { if (d > -ROOM) { near = Math.max(near, d + ROOM); if (d > 0) { worst = Math.max(worst, d); sum += d; if (tell && d > tell[part]) { tell[part] = d; keepSpot(part, at, i); } } } };
    for (const s of S) { part = s.reach ? (/Head|Neck/.test(s.name) ? 'head' : 'body') : 'limb'; against(s, at, n, add); }
    part = 'floor';
    for (let i = 0; i < n; i++) add(floor - at[i * 3 + 1] - ROOM, i * 3); // it may touch the ground
    return 14 * near + 30 * worst + 40 * sum / n;
  }

  // the best the wrist can do from an arm swung to m, not far from where it is (`was`)
  const wrist = new THREE.Vector2(), tryW = new THREE.Vector2();
  function bestWrist(m, was, held, out) {
    let best = Infinity; const ask = (u) => { if (u.length() > WRIST) return; const c = bad(turn(u, m, HC)) + 0.6 * u.lengthSq() + held * u.distanceToSquared(was); if (c < best - 1e-6) { best = c; out.copy(u); } };
    if (it.up) { best = bad(m); out.set(0, 0); return best; }
    ask(tryW.set(0, 0)); if (best < 1e-6) return best; // the move itself is fine
    ask(tryW.copy(was)); for (const u of ring) ask(u);
    for (let g = 0.12; g > 0.02; g /= 2) { const x = out.x, y = out.y; for (let i = 0; i < 6; i++) ask(tryW.set(x + Math.cos(i * Math.PI / 3) * g, y + Math.sin(i * Math.PI / 3) * g)); }
    return best;
  }
  const goalW = new THREE.Vector2(), goalA = V(), tryA = V(), way = V(), reach = V();
  function solve(fresh) {
    const held = fresh ? 0 : 1.5; let best = bestWrist(H, w, held, goalW); goalA.set(0, 0, 0);
    if (best < 4) return; // clear, or as good as (4: about a quarter of the air it keeps)
    // the arm too: away from the head, up, and to either side of that
    reach.setFromMatrixPosition(H).sub(shoulder); way.setFromMatrixPosition(H).sub(q.setFromMatrixPosition(head.matrixWorld).applyMatrix4(W)); way.y = 0; way.normalize();
    const ask = (v) => { if (v.length() > ARM) return; const c = bestWrist(swing(v, HA), w, held, wrist) + 5 * v.lengthSq() + held * 2 * v.distanceToSquared(a); if (c < best - 1e-6) { best = c; goalA.copy(v); goalW.copy(wrist); } };
    if (a.lengthSq() > 1e-6) ask(tryA.copy(a));
    for (const g of [0.2, 0.42, ARM]) for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0.7, 0.7, 0], [0.7, 0, 0.7], [0.7, 0, -0.7]]) { p.copy(way).multiplyScalar(x); p.y += y; p.x += -way.z * z; p.z += way.x * z; tryA.copy(reach).cross(p); if (tryA.lengthSq() > 1e-6) ask(tryA.normalize().multiplyScalar(g * 0.999)); }
  }
  const glide = (now, goal, dt, hurry) => { const d = goal.clone().sub(now), l = d.length(); if (l > 1e-5) now.addScaledVector(d, hurry ? Math.min(1, HURRY * dt / l) : Math.min(1 - Math.exp(-dt * EASE), SPEED * dt / l)); };

  const C = {
    solids: S, off: false, where: {},
    get turned() { return w.length(); }, get swung() { return a.length(); },
    hold(object, fit, { up = null, at: fist = null } = {}) {
      it = null; first = true; w.set(0, 0); a.set(0, 0, 0); if (!object) return;
      const { all, grip } = spread(object, fit); if (fist && !up) grip.copy(fist);
      const size = q.setFromMatrixScale(H.copy(W.copy(RI).multiply(hand.matrixWorld))).x, out = all.filter((x) => x.distanceTo(grip) * size > (up ? 0 : FIST)), pts = pick(out, grip, POINTS); if (!pts.length) return;
      const e = V(); for (const x of pts) e.add(x); e.divideScalar(pts.length).sub(grip).normalize();
      const u = Math.abs(e.x) < 0.8 ? V().set(1, 0, 0) : V().set(0, 1, 0); u.cross(e).normalize();
      it = { pts, grip, u, v: e.clone().cross(u), up };
      if (up) { const m = new THREE.Matrix4().extractRotation(fit).invert(), k = new THREE.Matrix4().makeRotationFromQuaternion(up).multiply(m); it.pts = pts.map((x) => x.clone().sub(grip).applyMatrix4(k).multiplyScalar(size)); }
    },
    // the pose has not been set anew since the last time (a picture that stands): take ours back first
    undo() { if (!ours) return; if (hand.quaternion.equals(set.hand)) hand.quaternion.copy(own.hand); if (arm.quaternion.equals(set.arm)) arm.quaternion.copy(own.arm); ours = false; arm.updateMatrixWorld(true); },
    tick(t) {
      C.undo(); if (!it || C.off) { last = t; first = true; w.set(0, 0); a.set(0, 0, 0); return; }
      const dt = last === null ? 0 : t - last, fresh = first || dt < 0 || dt > 0.3 || (dt === 0 && t === 0); last = t; first = false;
      look(); if (fresh || dt > 0) { solve(fresh); if (fresh) { w.copy(goalW); a.copy(goalA); } else { const hurry = bad(it.up ? swing(a, HA) : turn(w, swing(a, HA), HC)) > INSIDE; glide(w, goalW, dt, hurry); glide(a, goalA, dt, hurry); } }
      own.hand.copy(hand.quaternion); own.arm.copy(arm.quaternion);
      if (a.length() > 1e-4) { // about the shoulder, in the body's space
        QR.setFromRotationMatrix(M.extractRotation(root ? root.matrixWorld : W.identity())); arm.parent.getWorldQuaternion(QP);
        Q.setFromAxisAngle(ax.copy(a).normalize(), a.length()); Q.premultiply(QR).multiply(QR.invert()); // turned in the world
        arm.quaternion.premultiply(Q.premultiply(q4.copy(QP).invert()).multiply(QP));
      }
      if (w.length() > 1e-4) hand.quaternion.multiply(Q.setFromAxisAngle(about(w), w.length()));
      set.hand.copy(hand.quaternion); set.arm.copy(arm.quaternion); ours = true; arm.updateMatrixWorld(true);
    },
    depth(object, pts, names) {
      look(); M.copy(W).multiply(object.matrixWorld); if (flat.length < pts.length * 3) flat = new Float32Array(pts.length * 3);
      for (let i = 0; i < pts.length; i++) q.copy(pts[i]).applyMatrix4(M).toArray(flat, i * 3);
      let most = 0; for (const s of S) if (names.includes(s.name)) against(s, flat, pts.length, (d, i) => { if (d > most) { most = d; keepSpot('worn', flat, i); } }); return most;
    },
    measure() { for (const k of Object.keys(deep)) deep[k] = 0; if (it) { look(); bad(H, deep); deep.floor = Math.max(0, deep.floor); } return { ...deep }; },
  };
  const q4 = new THREE.Quaternion(); let flat = new Float32Array(0);
  return C;
}
