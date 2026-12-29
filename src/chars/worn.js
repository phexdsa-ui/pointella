// A coat, a ponytail: pieces of their own on a character, made by tools/model-kit/dress.mjs, that swing (docs/characters.md, "What swings").
//   const w = await wear(c, ['…/coat.glb', '…/hair.glb'])     c: a character of buildTextured at rest, before its first pose
//     .step(dt, { wind })   after the pose, before the draw; .rest() after a jump; .swing: createSwing's; .meshes; .dispose()
import * as THREE from 'three';
import { loadGlb } from './sample.js';
import { addSwing, createSwing } from './swing.js';

// how each part hangs (choices, set by eye)
const HANGS = { coat: { stiff: 0.14, drag: 0.9, thick: 0.2 }, ponytail: { stiff: 0.16, drag: 0.5, thick: 0.16 } };
// what hair and cloth can't go through: the limbs as round bars, thick at both ends; world units, a character is 10 tall
export const BODY = [...['L', 'R'].flatMap((S) => [
  { from: `${S}_Thigh`, to: `${S}_Calf`, r: 0.66, r2: 0.46 }, { from: `${S}_Calf`, to: `${S}_Foot`, r: 0.46, r2: 0.3 }, { from: `${S}_Forearm`, to: `${S}_Hand`, r: 0.24, r2: 0.2 }, { from: `${S}_Upperarm`, to: `${S}_Forearm`, r: 0.34, r2: 0.26 }]),
{ from: 'Hip', to: 'Spine02', r: 0.72, r2: 0.7 }, { from: 'Spine02', to: 'NeckTwist01', r: 0.7, r2: 0.36 }, { from: 'NeckTwist01', to: 'Head', r: 0.36, r2: 0.6 }];

// the inside of a coat: darker, a plum lining (a choice)
function lined(m) {
  m.side = THREE.DoubleSide; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = vec3(.10, .02, .05) + diffuseColor.r * vec3(.05, .01, .03);'); }; return m;
}

export async function wear(c, files, { body = BODY, floor = null } = {}) {
  const scenes = await Promise.all(files.map((f) => loadGlb(f))), old = c.mesh.skeleton, holds = [c.model, ...(c.model?.parent?.children ?? [])].filter((o) => o?.isSkinnedMesh && o !== c.mesh);
  const parts = addSwing(c.mesh, scenes.map((s) => ({ ...s.userData.swing, ...HANGS[s.userData.swing.name] }))), number = new Map(c.mesh.skeleton.bones.map((b, i) => [b.name, i]));
  for (const o of holds) if (o.skeleton === old) o.skeleton = c.mesh.skeleton; // the new bones stand behind the old ones, so the numbers hold
  const meshes = scenes.map((s) => {
    let src = null; s.traverse((o) => { if (o.isMesh && !src) src = o; }); s.updateMatrixWorld(true);
    const G = src.geometry, J = G.attributes.skinIndex, to = s.userData.bones.map((n) => number.get(n) ?? 0), I = new Uint16Array(J.count * 4), P = new Float32Array(J.count * 3), N = new Float32Array(J.count * 3), W = new Float32Array(J.count * 4), v = new THREE.Vector3();
    for (let i = 0; i < J.count; i++) { v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(src.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(G.attributes.normal, i).toArray(N, i * 3); let t = 0; for (let k = 0; k < 4; k++) { I[i * 4 + k] = to[J.getComponent(i, k)]; t += W[i * 4 + k] = G.attributes.skinWeight.getComponent(i, k); } for (let k = 0; k < 4; k++) W[i * 4 + k] /= t || 1; }
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    const m = new THREE.SkinnedMesh(G, s.userData.swing.name === 'coat' ? lined(src.material) : src.material); m.name = s.userData.swing.name; m.position.copy(c.mesh.position); m.quaternion.copy(c.mesh.quaternion); m.scale.copy(c.mesh.scale);
    c.mesh.parent.add(m); m.bind(c.mesh.skeleton, c.mesh.bindMatrix); m.frustumCulled = false; m.receiveShadow = m.castShadow = true; return m;
  });
  c.mesh.parent.updateMatrixWorld(true); const swing = createSwing(c.mesh, parts, { body, floor });
  return { swing, meshes, step: swing.step, rest: swing.rest, dispose() { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } } };
}
