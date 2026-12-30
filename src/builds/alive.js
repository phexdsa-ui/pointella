// What moves by itself on a model built in Blender whose parts are nodes of their own (tools/blender/titans.py): the Walker
// steps on the spot, the Dice colossus looks round and stirs its arms, the pirate nest's cranes and guns turn.
//   const a = bringAlive(one, id)    one: { root, dots } as teamShip gives it; null for a model that stands still
//   a.at(seconds)                    puts every joint where it is at that moment (the same moment looks the same)
//   a.show(on)                       the highlights that ride on moving parts, on or off
//   a.joints                         { name: Object3D }
// JOINTS[id]: a list of { name, on (the joint it hangs from), at (where it sits, in the model's own measure), parts (the names it
// carries, without the last number), turn(q, t) (sets the quaternion) }. Its glowing dots go with the part they lie on.
import * as THREE from 'three';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), side = new THREE.Quaternion();
const turnY = (far, secs, from = 0) => (q, t) => q.setFromAxisAngle(Y, far * Math.sin((t / secs) * Math.PI * 2 + from));
const nod = (far, secs, from = 0, rest = 0) => (q, t) => q.setFromAxisAngle(X, rest + far * Math.sin((t / secs) * Math.PI * 2 + from));

// The Walker's gait: two legs across from each other are in the air while the other two stand.
export const STEP = Object.freeze({ secs: 3.2, swing: 0.13, lift: 0.2 });
export const lifted = (leg, t) => Math.max(0, Math.sin((t / STEP.secs) * Math.PI * 2 + (leg % 2) * Math.PI)); // 0: its foot stands
const HIPS = [[0.198, 0.237], [0.198, -0.237], [-0.198, -0.237], [-0.198, 0.237]];
const stride = (leg) => { const [x, z] = HIPS[leg], up = new THREE.Vector3(x, 0, z).normalize().cross(Y), way = Math.sign(x); // up: what the leg is raised about
  return (q, t) => { q.setFromAxisAngle(Y, way * STEP.swing * Math.cos((t / STEP.secs) * Math.PI * 2 + (leg % 2) * Math.PI)).multiply(side.setFromAxisAngle(up, STEP.lift * lifted(leg, t))); }; };

const arm = (s, x, from) => [
  { name: `arm-${s}`, on: 'chest', at: [x * 0.52, 0.58, 0.02], parts: [`Shoulder-${s}`], turn: nod(0.09, 6.4, from) },
  { name: `elbow-${s}`, on: `arm-${s}`, at: [x * 0.665, 0.15, 0.03], parts: [`Forearm-${s}`], turn: nod(0.10, 6.4, from - 0.7, -0.12) },
  { name: `wrist-${s}`, on: `elbow-${s}`, at: [x * 0.735, -0.355, 0.08], parts: [`Hand-${s}`], turn: nod(0.10, 6.4, from - 1.4) }];
const GUNS = [[0.6, 0.297, 0], [0.74, 0.177, 0.15], [0.22, 0.302, -0.33], [-0.12, 0.502, -0.46], [-0.47, 0.225, 0.16], [0.36, 0.392, -0.12]];

export const JOINTS = {
  colossus: [
    { name: 'chest', at: [0, 0, 0], parts: ['Body'], turn: turnY(0.07, 9) },
    { name: 'head', on: 'chest', at: [0, 0.85, 0.05], parts: ['Head'], turn: turnY(0.38, 7, 1) },
    ...arm('L', 1, 0), ...arm('R', -1, Math.PI)],
  walker: [
    { name: 'head', at: [0, 0.045, 0.45], parts: ['Head'], turn: turnY(0.12, 5) },
    { name: 'tail', at: [0, 0.02, -0.3], parts: ['Tail'], turn: turnY(0.12, 3.2, 1) },
    ...HIPS.map(([x, z], k) => ({ name: `leg-${k}`, at: [x, -0.055, z], parts: [`Leg-${k}`, `Shin-${k}`, `Foot-${k}`], turn: stride(k) }))],
  nest: [
    { name: 'crane-0', at: [-0.58, 0.235, -0.12], parts: ['Crane-0'], turn: turnY(0.7, 17) },
    { name: 'crane-1', at: [0.5, 0.206, -0.4], parts: ['Crane-1'], turn: turnY(0.6, 21, 2) },
    ...GUNS.map((at, k) => ({ name: `gun-${k}`, at, parts: [`Gun-${k}`], turn: turnY(0.45, 8 + k * 1.7, k * 2.1) }))],
};

const carries = (joint, node) => joint.parts.some((p) => node === p || node === `${p}-0`);

export function bringAlive(one, id) {
  if (!Object.hasOwn(JOINTS, id)) return null;
  const { root, dots } = one, nodes = []; let home = null;
  root.updateMatrixWorld(true);
  const all = JOINTS[id];
  root.traverse((o) => { if (o === dots || o.isPoints || !o.name) return; const j = all.findIndex((J) => carries(J, o.name)); if (j >= 0) { nodes.push([o, j]); home ??= o.parent; } });
  if (!home) return null;
  // which part each dot lies on: the nearest of some of its corners
  const inRoot = root.matrixWorld.clone().invert(), near = [], v = new THREE.Vector3(), m = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let j = -1; for (let p = o; p && p !== root; p = p.parent) { const hit = nodes.find((n) => n[0] === p); if (hit) { j = hit[1]; break; } }
    const P = o.geometry.attributes.position, step = Math.max(1, Math.floor(P.count / 500)), pts = []; m.multiplyMatrices(inRoot, o.matrixWorld);
    for (let i = 0; i < P.count; i += step) { v.fromBufferAttribute(P, i).applyMatrix4(m); pts.push(v.x, v.y, v.z); }
    near.push([j, pts]);
  });
  const pos = dots.geometry.attributes.position, col = dots.geometry.attributes.aCol, own = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); let best = Infinity, at = -1;
    for (const [j, p] of near) for (let k = 0; k < p.length; k += 3) { const a = p[k] - x, b = p[k + 1] - y, c = p[k + 2] - z, d = a * a + b * b + c * c; if (d < best) { best = d; at = j; } }
    if (!own.has(at)) own.set(at, []); own.get(at).push(i);
  }
  // the joints, each at its place, and what they carry
  const joints = {}, riding = [];
  for (const J of all) { const o = joints[J.name] = new THREE.Group(), up = J.on ? all.find((K) => K.name === J.on).at : [0, 0, 0]; o.name = `joint-${J.name}`; o.position.set(J.at[0] - up[0], J.at[1] - up[1], J.at[2] - up[2]); (J.on ? joints[J.on] : home).add(o); }
  root.updateMatrixWorld(true);
  for (const [o, j] of nodes) joints[all[j].name].attach(o);
  const pick = (list, into) => { const g = new THREE.BufferGeometry(), p = new Float32Array(list.length * 3), c = new Float32Array(list.length * 3);
    list.forEach((i, k) => { v.fromBufferAttribute(pos, i); if (into) v.applyMatrix4(into); v.toArray(p, k * 3); for (let n = 0; n < 3; n++) c[k * 3 + n] = col.array[i * 3 + n]; });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); return g; };
  for (const [j, list] of own) { if (j < 0) continue; const o = joints[all[j].name], D = new THREE.Points(pick(list, m.copy(o.matrixWorld).invert().multiply(root.matrixWorld)), dots.material); D.name = 'riding-dots'; D.frustumCulled = dots.frustumCulled; o.add(D); riding.push(D); }
  dots.geometry = pick(own.get(-1) ?? []); // the loaded one is shared with its other copies: left as it is
  return {
    joints,
    at(t) { for (const J of all) J.turn(joints[J.name].quaternion, t); },
    show(on) { for (const D of riding) D.visible = on; },
  };
}
