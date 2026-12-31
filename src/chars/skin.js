// Characters that move with a skeleton: the engine core for rigged models
// (docs/characters.md, "Models made with Tripo").
//   colours   loadViews + viewColour: a dot's colour from the four view pictures
//   binding   bindToSkin: each dot takes the bones and weights of the nearest
//             vertex of the rigged mesh, in that mesh's rest pose
//   moving    poseBones: turns about world axes on named bones, down the chain;
//             skinDots: the bound dots where the posed skeleton puts them
// Dots and positions are in world space; the rigged mesh may sit anywhere in
// the scene (turned, scaled), as long as it is not moved after binding.
import * as THREE from 'three';
import { steady } from '../res/steady.js';
import { inOne } from '../engine/slice.js';
import { turnTwist } from './twist.js';

// The four views (front, left, back, right .jpg in dir), each with the box of
// its figure (pixels darker than near-white). Tripo's "left" faces screen-right.
export async function loadViews(dir) {
  const views = {};
  for (const k of ['front', 'left', 'back', 'right']) {
    const im = await steady(async () => { const p = new Image(); p.src = `${dir}/${k}.jpg`; await p.decode(); return p; });
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) {
      const j = (y * c.width + i) * 4;
      if (Math.min(d[j], d[j + 1], d[j + 2]) < 225) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    views[k] = { d, w: c.width, h: c.height, x0, x1, y0, y1 };
  }
  return views;
}

// Colour [r, g, b] 0..1 at world point p with normal n, for a model whose
// front faces +z and whose world box is box: the picture that faces n most
// (front +z, back -z, left -x, right +x), fitted figure box to model box.
export function viewColour(views, box, p, n) {
  const k = Math.abs(n[2]) >= Math.abs(n[0]) ? (n[2] >= 0 ? 'front' : 'back') : (n[0] < 0 ? 'left' : 'right');
  const w = box.max.x - box.min.x, dz = box.max.z - box.min.z;
  const u = { front: (p[0] - box.min.x) / w, back: (box.max.x - p[0]) / w, left: (p[2] - box.min.z) / dz, right: (box.max.z - p[2]) / dz }[k];
  const v = (box.max.y - p[1]) / (box.max.y - box.min.y), V = views[k];
  const i = Math.min(V.w - 1, Math.max(0, Math.round(V.x0 + u * (V.x1 - V.x0))));
  const j = Math.min(V.h - 1, Math.max(0, Math.round(V.y0 + v * (V.y1 - V.y0))));
  const o = (j * V.w + i) * 4;
  return [V.d[o] / 255, V.d[o + 1] / 255, V.d[o + 2] / 255];
}

// The auto-rig gives a pouch or a holster beside a hanging hand to that hand: it is torn off the
// hip when the arm comes up. The points a forearm and hand really carry hang together on the mesh;
// any smaller island of them, apart from the arm, goes to the bones of the nearest other point.
// So does a point tied to the skeleton's root, which stays behind when the character walks off.
// Call at rest, before binding. Returns how many points changed.
const ARM = /^([LR])_(Forearm|Hand|Elbow|Thumb|Index|Mid|Ring|Pinky)/;
export const tidySkin = (mesh) => inOne(tidying(mesh));
export function* tidying(mesh) { // the same in pieces (src/engine/slice.js)
  const G = mesh.geometry, P = G.attributes.position, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, idx = G.index?.array, n = P.count;
  const spot = new Map(), same = new Int32Array(n); // points in one place (split by the texture) are one
  for (let i = 0; i < n; i++) { if (!(i & 255)) yield; const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; if (!spot.has(k)) spot.set(k, i); same[i] = spot.get(k); }
  const side = mesh.skeleton.bones.map((b) => ARM.exec(b.name)?.[1] ?? ''), ofArm = new Array(n).fill('');
  yield; for (let i = 0; i < n; i++) for (const S of ['L', 'R']) { let w = 0; for (let k = 0; k < 4; k++) if (side[SI.getComponent(i, k)] === S) w += SW.getComponent(i, k); if (w > 0.05) ofArm[same[i]] = S; }
  const up = Int32Array.from({ length: n }, (_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const count = idx ? idx.length : n;
  yield; for (let t = 0; t < count; t += 3) for (let k = 0; k < 3; k++) {
    const a = same[idx ? idx[t + k] : t + k], b = same[idx ? idx[t + (k + 1) % 3] : t + (k + 1) % 3];
    if (ofArm[a] && ofArm[a] === ofArm[b]) up[top(a)] = top(b);
  }
  const size = new Map(), big = {};
  for (let i = 0; i < n; i++) if (same[i] === i && ofArm[i]) size.set(top(i), (size.get(top(i)) ?? 0) + 1);
  for (const [r, c] of size) if (!(c <= size.get(big[ofArm[r]]))) big[ofArm[r]] = r;
  const root = mesh.skeleton.bones.map((b) => !b.parent?.isBone), atRoot = (i) => { for (let k = 0; k < 4; k++) if (root[SI.getComponent(i, k)] && SW.getComponent(i, k) > 0) return true; return false; };
  const loose = [], fixed = [];
  for (let i = 0; i < n; i++) { const m = same[i]; if (atRoot(i)) loose.push(i); else if (!ofArm[m]) fixed.push(i); else if (top(m) !== big[ofArm[m]]) loose.push(i); }
  if (!fixed.length) return 0;
  const from = []; for (const [l, i] of loose.entries()) { if (!(l & 7)) yield; from.push(nearest(i)); }
  function nearest(i) { let best = 0, bd = Infinity; for (const j of fixed) { const d = (P.getX(i) - P.getX(j)) ** 2 + (P.getY(i) - P.getY(j)) ** 2 + (P.getZ(i) - P.getZ(j)) ** 2; if (d < bd) { bd = d; best = j; } } return best; }
  loose.forEach((i, l) => { for (let k = 0; k < 4; k++) { SI.setComponent(i, k, SI.getComponent(from[l], k)); SW.setComponent(i, k, SW.getComponent(from[l], k)); } });
  return loose.length;
}

// Tie dots (flat world positions pos and directions dir, 3 numbers each) to the
// skinned mesh: rest position and direction in the mesh's own space, and the
// 4 bones and weights of the nearest vertex. Call with the skeleton at rest.
// soft: a mesh much finer than the skinned one takes a blend of all vertices about as near as the nearest (up to `soft` further, in
// the skinned mesh's units), or bare skin gets cracks where it bends far: one step in the weights for every coarse vertex.
// Skin that faces the other way is left out (when the skinned mesh has normals): the other thigh, a hair's breadth away, would hold a flap of this one.
export const bindToSkin = (mesh, pos, dir, soft) => inOne(binding(mesh, pos, dir, soft));
export function* binding(mesh, pos, dir, soft = 0) { // the same in pieces (src/engine/slice.js)
  mesh.updateMatrixWorld(true);
  const P = mesh.geometry.attributes.position, SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, SN = mesh.geometry.attributes.normal, v2 = new THREE.Vector3();
  const toLocal = mesh.matrixWorld.clone().invert(), nm = new THREE.Matrix3().setFromMatrix4(toLocal);
  const box = new THREE.Box3().setFromBufferAttribute(P), cell = box.getSize(new THREE.Vector3()).length() / 100;
  const grid = new Map(), at = (a, b, c) => ((a + 4096) * 8192 + b + 4096) * 8192 + c + 4096, spot = new Float64Array(P.count * 3); // the mesh spans about 100 cells
  for (let i = 0; i < P.count; i++) { if (!(i & 1023)) yield; const x = spot[i * 3] = P.getX(i), y = spot[i * 3 + 1] = P.getY(i), z = spot[i * 3 + 2] = P.getZ(i), k = at(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell)), L = grid.get(k); if (L) L.push(i); else grid.set(k, [i]); }
  const count = pos.length / 3, rest = new Float32Array(count * 3), restDir = new Float32Array(count * 3);
  const index = new Uint16Array(count * 4), weight = new Float32Array(count * 4), v = new THREE.Vector3();
  // plain arrays for the blend: it looks at hundreds of vertices for every point, and the attributes' own getters took most of its time
  const four4 = (A, n) => { const a = new Float32Array(P.count * n); for (let i = 0; i < P.count; i++) for (let k = 0; k < n; k++) a[i * n + k] = A.getComponent(i, k); return a; }, bones = soft ? four4(SI, 4) : null, pulls = soft ? four4(SW, 4) : null, faces = soft && SN ? four4(SN, 3) : null;
  for (let d = 0; d < count; d++) {
    if (!(d & 63)) yield;
    v.set(pos[d * 3], pos[d * 3 + 1], pos[d * 3 + 2]).applyMatrix4(toLocal); rest.set([v.x, v.y, v.z], d * 3);
    const cx = Math.floor(v.x / cell), cy = Math.floor(v.y / cell), cz = Math.floor(v.z / cell);
    let best = -1, bd = Infinity;
    for (let r = 1; best < 0 && r < 64; r++) { // the nearest vertex in a growing cube of cells
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
        const L = grid.get(at(cx + i, cy + j, cz + k)); if (!L) continue;
        for (let l = 0; l < L.length; l++) { const n = L[l], e = (spot[n * 3] - v.x) ** 2 + (spot[n * 3 + 1] - v.y) ** 2 + (spot[n * 3 + 2] - v.z) ** 2; if (e < bd) { bd = e; best = n; } }
      }
    }
    const out = soft && SN && v2.set(dir[d * 3], dir[d * 3 + 1], dir[d * 3 + 2]).applyMatrix3(nm);
    if (soft) { // the blend: full at the nearest, nothing at `soft` further
      const most = Math.sqrt(bd) + soft, r = Math.ceil(most / cell), sum = new Map(); let all = 0;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const L = grid.get(at(cx + i, cy + j, cz + k)); if (L) for (let l = 0; l < L.length; l++) {
        const n = L[l], x = spot[n * 3] - v.x, y = spot[n * 3 + 1] - v.y, z = spot[n * 3 + 2] - v.z, ee = x * x + y * y + z * z; if (ee >= most * most || (out && n !== best && faces[n * 3] * out.x + faces[n * 3 + 1] * out.y + faces[n * 3 + 2] * out.z < 0)) continue; const s = ((most - Math.sqrt(ee)) / soft) ** 2;
        for (let q = 0; q < 4; q++) { const w = pulls[n * 4 + q] * s; if (w > 0) { const b = bones[n * 4 + q]; sum.set(b, (sum.get(b) ?? 0) + w); } }
      } }
      const four = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4); for (const [, w] of four) all += w;
      four.forEach(([b, w], k) => { index[d * 4 + k] = b; weight[d * 4 + k] = w / all; });
    } else for (let k = 0; k < 4; k++) { index[d * 4 + k] = SI.getComponent(best, k); weight[d * 4 + k] = SW.getComponent(best, k); }
    v.set(dir[d * 3], dir[d * 3 + 1], dir[d * 3 + 2]).applyMatrix3(nm).normalize(); restDir.set([v.x, v.y, v.z], d * 3);
  }
  return { count, rest, restDir, index, weight };
}

// Pose the skeleton: turns = { boneName: [[ax, ay, az, angle], ...] }, axes in
// world space (for a model facing +z: x to its left, y up, z forward). A bone's
// turn carries its children along; bones not named keep their rest pose.
// rest = restOf(bones) once, before any pose.
export function restOf(bones) {
  const depth = (b) => { let n = 0; for (let o = b; o.parent; o = o.parent) n++; return n; };
  const order = [...bones].sort((a, b) => depth(a) - depth(b)), map = new Map();
  for (const b of order) { b.updateWorldMatrix(true, false); map.set(b, b.getWorldQuaternion(new THREE.Quaternion())); }
  return { order, world: map, local: new Map(order.map((b) => [b, b.quaternion.clone()])) };
}
const qa = new THREE.Quaternion(), ax = new THREE.Vector3();
export function poseBones(rest, turns) {
  const posed = new Map();
  for (const b of rest.order) {
    const pp = posed.get(b.parent), r = rest.world.get(b);
    const w = pp ? pp.clone().multiply(rest.world.get(b.parent).clone().invert()).multiply(r) : r.clone();
    for (const [x, y, z, a] of turns[b.name] ?? []) w.premultiply(qa.setFromAxisAngle(ax.set(x, y, z).normalize(), a));
    posed.set(b, w);
    const parentWorld = pp ?? b.parent.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.copy(parentWorld.clone().invert().multiply(w));
  }
  rest.order[0].parent.updateMatrixWorld(true);
}

// Where the posed skeleton puts the bound dots: writes world positions into
// pos and directions into dir (Float32Arrays, 3 a dot). Each bone's whole
// matrix (world x bind) is made once a frame, then blended per dot.
const B = new THREE.Matrix4(), T = new THREE.Matrix4();
let boneW = new Float32Array(0);
export function skinDots(mesh, bound, pos, dir) {
  turnTwist(mesh); mesh.skeleton.update();
  const bm = mesh.skeleton.boneMatrices, nb = bm.length / 16;
  if (boneW.length < bm.length) boneW = new Float32Array(bm.length);
  for (let i = 0; i < nb; i++) { B.fromArray(bm, i * 16); T.copy(mesh.matrixWorld).multiply(mesh.bindMatrixInverse).multiply(B).multiply(mesh.bindMatrix); boneW.set(T.elements, i * 16); }
  const { rest, restDir, index, weight } = bound, m = new Float32Array(12);
  for (let d = 0, d3 = 0, d4 = 0; d < bound.count; d++, d3 += 3, d4 += 4) {
    m.fill(0);
    for (let k = 0; k < 4; k++) {
      const w = weight[d4 + k]; if (!w) continue;
      const o = index[d4 + k] * 16;
      m[0] += boneW[o] * w; m[1] += boneW[o + 1] * w; m[2] += boneW[o + 2] * w; m[3] += boneW[o + 4] * w; m[4] += boneW[o + 5] * w; m[5] += boneW[o + 6] * w;
      m[6] += boneW[o + 8] * w; m[7] += boneW[o + 9] * w; m[8] += boneW[o + 10] * w; m[9] += boneW[o + 12] * w; m[10] += boneW[o + 13] * w; m[11] += boneW[o + 14] * w;
    }
    const x = rest[d3], y = rest[d3 + 1], z = rest[d3 + 2];
    pos[d3] = m[0] * x + m[3] * y + m[6] * z + m[9]; pos[d3 + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; pos[d3 + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    const a = restDir[d3], b = restDir[d3 + 1], c = restDir[d3 + 2];
    let u = m[0] * a + m[3] * b + m[6] * c, v = m[1] * a + m[4] * b + m[7] * c, w = m[2] * a + m[5] * b + m[8] * c;
    const l = Math.hypot(u, v, w) || 1; dir[d3] = u / l; dir[d3 + 1] = v / l; dir[d3 + 2] = w / l;
  }
}

// Moves written as turns (see poseBones), t in seconds, for any model with
// this skeleton (Tripo's biped rig: Hip, Spine02, Head, L_Upperarm, ...).
const wave = (t, p, ph = 0) => Math.sin((t / p + ph) * Math.PI * 2);
const bump = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return Math.sin(x * Math.PI); };
export const MOVES = {
  idle: (t) => ({ Spine01: [[1, 0, 0, 0.025 * wave(t, 4)]], Spine02: [[0, 0, 1, 0.02 * wave(t, 6)]], Head: [[0, 1, 0, 0.12 * wave(t, 7)], [1, 0, 0, 0.04 * wave(t, 4, 0.3)]], L_Upperarm: [[0, 0, 1, 0.05 * wave(t, 4, 0.5)]], R_Upperarm: [[0, 0, 1, -0.04 * wave(t, 4, 0.2)]] }),
  look: (t) => ({ Head: [[0, 1, 0, 0.7 * wave(t, 4)]], NeckTwist01: [[0, 1, 0, 0.2 * wave(t, 4)]], Spine02: [[0, 1, 0, 0.25 * wave(t, 4)]] }),
  swing: (t) => { const s = bump(t % 2, 0.2, 1.6); return { Spine02: [[0, 1, 0, -0.5 * s]], L_Upperarm: [[1, 0, 0, -1.3 * s], [0, 0, 1, 0.3 * s]], L_Forearm: [[1, 0, 0, -0.5 * s]], Head: [[0, 1, 0, -0.3 * s]] }; },
};

// The face's strong lines and irises (a face lines file: nose, lines, irises,
// lineCol, irisCol) laid on the model straight in from the front, added to the
// dot lists L as glowing dots (kind 2). A nose depth of null: where a ray from
// the front meets the model.
export function layFace(scene, F, L, { step = 0.011 } = {}) {
  scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), into = new THREE.Vector3(0, 0, -1), from = new THREE.Vector3();
  const nose = [...F.nose];
  if (nose[2] == null) { rc.set(from.set(nose[0], nose[1], 1e3), into); nose[2] = rc.intersectObject(scene, true)[0]?.point.z ?? 0; }
  const face = faceMesh(scene, nose); // only the triangles round the face: a ray through a 1M-face sculpt is slow
  const lay = (u, v, col) => {
    rc.set(from.set(nose[0] + u, nose[1] + v, nose[2] + 5), into);
    const hit = rc.intersectObject(face, false)[0];
    if (!hit || hit.point.z < nose[2] - 0.6) return;
    L.pos.push(hit.point.x, hit.point.y, hit.point.z + 0.012); L.dir.push(0, 0, 1); L.col.push(...col); L.kind.push(2, 0);
  };
  for (const ln of F.lines) for (let i = 0; i < ln.pts.length - 1; i++) {
    const [a, b] = [ln.pts[i], ln.pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k <= n; k++) lay(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, F.lineCol.map((c) => c * ln.w));
  }
  for (const [u, v] of F.irises) for (let a = 0; a < 6.28; a += 0.5) for (const r of [0, 0.018, 0.032]) lay(u + Math.cos(a) * r, v + Math.sin(a) * r * 0.9, F.irisCol);
  return nose;
}

// The model's triangles within reach of the face (world space), as one mesh.
function faceMesh(scene, nose, r = 0.8) {
  const out = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position, idx = o.geometry.index?.array, count = idx ? idx.length : P.count;
    for (let t = 0; t < count; t += 3) {
      for (let k = 0; k < 3; k++) { v[k].fromBufferAttribute(P, idx ? idx[t + k] : t + k); if (o.isSkinnedMesh) o.applyBoneTransform(idx ? idx[t + k] : t + k, v[k]); v[k].applyMatrix4(o.matrixWorld); }
      if (v.some((p) => Math.abs(p.x - nose[0]) < r && Math.abs(p.y - nose[1]) < r && p.z > nose[2] - 1.2)) for (const p of v) out.push(p.x, p.y, p.z);
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
}
