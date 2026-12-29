// Wrists and shoulders that turn without pinching (docs/characters.md, "Smooth moves"). The automatic skeletons turn the whole
// forearm's end at once: with the palm up the wrist closes like a sweet's wrapper. Here the turn of the hand runs up the forearm,
// and the turn of the upper arm fades towards the shoulder, over two more bones each.
//   addTwist(mesh)     a rigged model at rest, before anything is tied to it: more bones, the skin's weights shared out anew
//   turnTwist(mesh)    after every pose, before the skin moves (build-textured.js update, skin.js skinDots)
import * as THREE from 'three';

const PARTS = [['Forearm', 'Hand'], ['Upperarm', 'Forearm']];
const v = new THREE.Vector3(), qa = new THREE.Quaternion();
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export function addTwist(mesh) {
  if (mesh.userData.twist) return 0;
  mesh.updateWorldMatrix(true, false); const old = mesh.skeleton, bones = [...old.bones], inverses = old.boneInverses.map((m) => m.clone()), by = Object.fromEntries(bones.map((b) => [b.name, b]));
  const G = mesh.geometry, P = G.attributes.position, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, twist = []; let changed = 0;
  for (const b of bones) b.updateWorldMatrix(true, false);
  for (const S of ['L', 'R']) for (const [part, end] of PARTS) {
    const bone = by[`${S}_${part}`], tip = by[`${S}_${end}`], from = bones.indexOf(bone); if (!bone || !tip) continue;
    const a = v.setFromMatrixPosition(bone.matrixWorld).clone(), d = new THREE.Vector3().setFromMatrixPosition(tip.matrixWorld).sub(a), long = d.length(); d.divideScalar(long);
    const axis = d.clone().applyQuaternion(bone.getWorldQuaternion(qa).invert()).normalize(), arm = part === 'Forearm';
    // the forearm's follow the hand (half, all of it); the upper arm's hold the turn back (all of it at the shoulder, half)
    const made = [arm ? 0.5 : -1, arm ? 1 : -0.5].map((k, i) => {
      const b = new THREE.Bone(); b.name = `${S}_${part}Turn${i + 1}`; bone.add(b); b.updateMatrixWorld(true);
      bones.push(b); inverses.push(inverses[from].clone()); // it lies where its parent does
      twist.push({ b, of: arm ? tip : bone, rest: (arm ? tip : bone).quaternion.clone().invert(), axis, k, arm }); return bones.length - 1;
    });
    const stops = arm ? [from, made[0], made[1]] : [made[0], made[1], from], p = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) for (let j = 0; j < 4; j++) {
      const w = SW.getComponent(i, j); if (SI.getComponent(i, j) !== from || !(w > 0)) continue;
      const s = 2 * smooth((p.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld).sub(a).dot(d) / long - 0.08) / 0.84), n = Math.min(1, Math.floor(s)), k = s - n;
      SI.setComponent(i, j, stops[n]); SW.setComponent(i, j, w * (1 - k)); changed++;
      if (w * k > 0.004) { // a free place, else the weakest one's
        let low = 0; for (let e = 1; e < 4; e++) if (SW.getComponent(i, e) < SW.getComponent(i, low)) low = e;
        if (SW.getComponent(i, low) < w * k && low !== j) { SI.setComponent(i, low, stops[n + 1]); SW.setComponent(i, low, w * k); } else if (k > 0.5) SI.setComponent(i, j, stops[n + 1]);
      }
      const all = [0, 1, 2, 3].reduce((x, e) => x + SW.getComponent(i, e), 0); if (all > 0) for (let e = 0; e < 4; e++) SW.setComponent(i, e, SW.getComponent(i, e) / all);
      break;
    }
  }
  SI.needsUpdate = SW.needsUpdate = true;
  mesh.skeleton = new THREE.Skeleton(bones, inverses); mesh.userData.twist = twist; old.dispose();
  return changed;
}

export function turnTwist(mesh) {
  for (const T of mesh.userData.twist ?? []) {
    // the turn off its rest, in the space of the bone the new one hangs on, and of it only what goes round the arm's own line
    if (T.arm) qa.copy(T.of.quaternion).multiply(T.rest); else qa.copy(T.rest).multiply(T.of.quaternion);
    let a = 2 * Math.atan2(qa.x * T.axis.x + qa.y * T.axis.y + qa.z * T.axis.z, qa.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
    T.b.quaternion.setFromAxisAngle(T.axis, a * T.k); T.b.updateMatrixWorld(true);
  }
}
