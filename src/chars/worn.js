// A coat, a ponytail: pieces of their own on a character, made by tools/model-kit/dress.mjs, that swing (docs/characters.md, "What swings").
//   const w = await wear(c, ['…/coat.glb', '…/hair.glb'])     c: a character of buildTextured at rest, before its first pose
//     .wind({ dt, gone, leg, move })   the air that goes by in a move, for step
//     .step(dt, { wind })   after the pose, before the draw; .rest() after a jump; .swing: createSwing's; .meshes; .dispose()
import { withBars } from './bars.js';
import * as THREE from 'three';
import { loadGlb } from './sample.js';
import { addSwing, createSwing } from './swing.js';
import { squeeze } from '../engine/squeeze.js';
import { createStop } from './backstop.js';
import { armRoom } from './arm-room.js';
import { turnTwist } from './twist.js';

// how each part hangs (choices, set by eye)
// (the cape loose: one that keeps to his back stands off it like a board as soon as he leans forward)
const HANGS = { coat: { stiff: 0.14, drag: 0.9, thick: 0.08 }, ponytail: { stiff: 0.16, drag: 0.5, thick: 0.16, behind: [{ on: 'Head', z: -0.1 }, { on: 'Spine02', z: -0.15 }] }, hair: { stiff: 0.3, drag: 0.6, thick: 0.06 }, cape: { stiff: 0.05, drag: 0.5, thick: 0.1, over: 'coat', gap: 0.4, loose: { at: [[1.95, 1.5, -1.05], [1.7, 1.78, -1.02], [1.4, 2.05, -0.93]], hold: 0.03 } } };
// what hair and cloth can't go through: the limbs as round bars (Vesper's legs: her thigh's half width and depth at the hip and at the knee; thicker bars gave the coat a bustle); world units, a character is 10 tall
export const BODY = [...['L', 'R'].flatMap((S) => [
  { from: `${S}_Thigh`, to: `${S}_Calf`, r: 0.6, r2: 0.46 }, { from: `${S}_Calf`, to: `${S}_Foot`, r: 0.5, r2: 0.42 }, { from: `${S}_Upperarm`, to: `${S}_Forearm`, r: 0.34, r2: 0.26, for: 'ponytail' }]),
{ from: 'Hip', to: 'Spine02', r: 0.72, r2: 0.7 }, { from: 'Spine02', to: 'NeckTwist01', r: 0.7, r2: 0.36 }, { from: 'NeckTwist01', to: 'Head', r: 0.36, r2: 0.6 }];

// What a ponytail can't go through besides (Phex: "her ponytail jumps in the front at many moves and passes through her head or shoulders"):
// the skull, the coat's collar and the shoulders under the coat. on: a bone; from, to: the bar's ends, seen from that bone at rest
export const ROUND_HEAD = [{ on: 'Head', from: [0, 0.8, 0.02], to: [0, 0.4, 0.12], r: 0.52 }, { on: 'Spine02', from: [0, 1.5, 0.1], to: [0, 0.8, 0.05], r: 0.52 },
  ...[-1, 1].map((S) => ({ on: S < 0 ? 'R_Clavicle' : 'L_Clavicle', from: [-0.2 * S, -0.2, 0], to: [0.85 * S, -0.2, 0], r: 0.42 }))];

// the inside of a coat: darker, a plum lining (a choice). And no ragged blue patches where a raised arm folds the cloth (Phex: "can we fix
// that section?"): the bones turn a fold's smooth normals away from the eye, and a normal seen from behind catches the blue rim light at full
// strength. So a normal always leans back to the side one looks at (LEAN: how far, as a cosine),
// and the rim light, which throws no shadow and so shines into every fold, is weaker on the coat and nearly off on its inside.
export const LEAN = 0.3;
// plum: false: cloth with an inside of its own (Ivan's skirt and cape, outfit.mjs) keeps its colours
function lined(m, plum = true) {
  if (plum) m.side = THREE.DoubleSide; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', plum ? '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = vec3(.10, .02, .05) + diffuseColor.r * vec3(.05, .01, .03);' : '$&')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec3 eye = normalize(vViewPosition); float away = ${LEAN.toFixed(2)} - dot(normal, eye); if (away > 0.0) normal = normalize(normal + eye * away); }`)
    .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', '$& if (UNROLLED_LOOP_INDEX > 0) directLight.color *= gl_FrontFacing ? 0.35 : 0.1;')); }; return m;
}

export async function wear(c, files, { body: made = BODY, bars = null, floor = null, pack = false, stop = true, room = true } = {}) {
  let body = withBars(made, bars);
  const scenes = await Promise.all(files.map((f) => loadGlb(f))); if (pack) for (const s of scenes) await squeeze(s);
  const old = c.mesh.skeleton, holds = [c.model, ...(c.model?.parent?.children ?? [])].filter((o) => o?.isSkinnedMesh && o !== c.mesh);
  const parts = addSwing(c.mesh, scenes.map((s) => ({ ...s.userData.swing, ...HANGS[s.userData.swing.name] }))), number = new Map(c.mesh.skeleton.bones.map((b, i) => [b.name, i]));
  for (const o of holds) if (o.skeleton === old) o.skeleton = c.mesh.skeleton; // the new bones stand behind the old ones, so the numbers hold
  const meshes = scenes.map((s) => {
    let src = null; s.traverse((o) => { if (o.isMesh && !src) src = o; }); s.updateMatrixWorld(true);
    const G = src.geometry, J = G.attributes.skinIndex, to = s.userData.bones.map((n) => number.get(n) ?? 0), I = new Uint16Array(J.count * 4), P = new Float32Array(J.count * 3), N = new Float32Array(J.count * 3), W = new Float32Array(J.count * 4), v = new THREE.Vector3();
    for (let i = 0; i < J.count; i++) { v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(src.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(G.attributes.normal, i).toArray(N, i * 3); let t = 0; for (let k = 0; k < 4; k++) { I[i * 4 + k] = to[J.getComponent(i, k)]; t += W[i * 4 + k] = G.attributes.skinWeight.getComponent(i, k); } for (let k = 0; k < 4; k++) W[i * 4 + k] /= t || 1; }
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    const m = new THREE.SkinnedMesh(G, /^(coat|cape)$/.test(s.userData.swing.name) ? lined(src.material, !s.userData.layer) : src.material); m.name = s.userData.layer ?? s.userData.swing.name; /* a layer (outfit.mjs) has its own inside */ m.position.copy(c.mesh.position); m.quaternion.copy(c.mesh.quaternion); m.scale.copy(c.mesh.scale);
    c.mesh.parent.add(m); m.bind(c.mesh.skeleton, c.mesh.bindMatrix); m.frustumCulled = false; m.receiveShadow = m.castShadow = true; return m;
  });
  c.mesh.parent.updateMatrixWorld(true); const plain = new Map();
  const stops = () => { if (stop) for (const m of meshes) if (/^(coat|skirt|cape)$/.test(m.name)) { const M = m.material; m.customDepthMaterial?.dispose(); if (!plain.has(m)) plain.set(m, [M.onBeforeCompile, Object.hasOwn(M, 'customProgramCacheKey') ? M.customProgramCacheKey : null]); const [was, key] = plain.get(m); M.onBeforeCompile = was; if (key) M.customProgramCacheKey = key; else delete M.customProgramCacheKey; const cape = m.name === 'cape'; m.customDepthMaterial = createStop(c.mesh, m, { free: old.bones.length, bars: body.filter((x) => (cape ? /Hip|Thigh/ : /Thigh|Calf/).test(x.from) && (!x.for || x.for === (cape ? 'cape' : 'coat'))) }).shadow(M); } }; stops();
  const coat = meshes.find((m) => m.name === 'coat'), arms = room && coat ? armRoom(c.mesh, coat, { ...(room === true ? {} : room), net: () => swing.at.filter((x) => x.p.name === 'coat') }) : null;
  const step = (dt, o) => { if (arms) { arms.step(fresh ? 0 : dt); turnTwist(c.mesh); } fresh = false; swing.step(dt, o); }; let fresh = true;
  const swing = createSwing(c.mesh, parts, { body, floor });
  if (parts.some((p) => p.behind)) for (const { on, from, to, r } of ROUND_HEAD) { const b = c.mesh.skeleton.bones.find((x) => x.name === on); if (!b) continue; const at = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); swing.stopper({ on, a: new THREE.Vector3(...from).add(at), b: new THREE.Vector3(...to).add(at), r, for: 'ponytail' }); }
  // the air that goes by: a move shown on the spot says how far it would have gone (pose.gone, in leg lengths), so walking blows the coat back
  let was = null; const blow = [0, 0, 0];
  const wind = ({ dt, gone, leg = 1, move }) => { const on = gone && was?.move === move && dt > 0; for (const [i, k] of [[0, 0], [2, 1]]) { const w = on ? -(gone[k] - was.gone[k]) * leg / dt : 0; blow[i] += ((Math.abs(w) < 60 ? w : 0) - blow[i]) * Math.min(1, dt * 8); } was = gone ? { move, gone: [...gone] } : null; return blow; };
  // in a fight: so big, on the arena's floor (y 0)
  const fight = (size = 1) => swing.fit({ size, floor: 0 });
  // the buffers with other changes (bars.js), at once; fine: the stop at every point of the cloth is made anew as well, which takes a moment
  const setBars = (all, fine = false) => { body = withBars(made, all); swing.bars(body); if (fine) stops(); };
  return { swing, meshes, wind, arms, step, fight, bars: { made, set: setBars, get now() { return body; } }, rest() { fresh = true; swing.rest(); }, dispose() { for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.customDepthMaterial?.dispose(); } } };
}

// What lies under the clothes is drawn in a little, so it can't come through (tools/model-kit/dress.mjs measured
// how far, _TUCK, in the placed model's units). After the tying: a body drawn in before it takes the wrong bones and stands on end in spikes.
//   rest: its places in the skinned mesh's frame (binding), tuck: the attribute, mesh: the rigged mesh
export function tuckIn(rest, tuck, mesh) {
  const m = new THREE.Matrix3().setFromMatrix4(mesh.matrixWorld.clone().invert()), v = new THREE.Vector3();
  for (let i = 0; i < tuck.count; i++) { v.fromBufferAttribute(tuck, i).applyMatrix3(m); rest[i * 3] += v.x; rest[i * 3 + 1] += v.y; rest[i * 3 + 2] += v.z; }
  return rest;
}
