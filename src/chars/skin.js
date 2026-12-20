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

// The four views (front, left, back, right .jpg in dir), each with the box of
// its figure (pixels darker than near-white). Tripo's "left" faces screen-right.
export async function loadViews(dir) {
  const views = {};
  for (const k of ['front', 'left', 'back', 'right']) {
    const im = new Image(); im.src = `${dir}/${k}.jpg`; await im.decode();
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

// Tie dots (flat world positions pos and directions dir, 3 numbers each) to the
// skinned mesh: rest position and direction in the mesh's own space, and the
// 4 bones and weights of the nearest vertex. Call with the skeleton at rest.
export function bindToSkin(mesh, pos, dir) {
  mesh.updateMatrixWorld(true);
  const P = mesh.geometry.attributes.position, SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight;
  const toLocal = mesh.matrixWorld.clone().invert(), nm = new THREE.Matrix3().setFromMatrix4(toLocal);
  const box = new THREE.Box3().setFromBufferAttribute(P), cell = box.getSize(new THREE.Vector3()).length() / 100;
  const grid = new Map(), at = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < P.count; i++) { const k = at(P.getX(i), P.getY(i), P.getZ(i)); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
  const count = pos.length / 3, rest = new Float32Array(count * 3), restDir = new Float32Array(count * 3);
  const index = new Uint16Array(count * 4), weight = new Float32Array(count * 4), v = new THREE.Vector3();
  for (let d = 0; d < count; d++) {
    v.set(pos[d * 3], pos[d * 3 + 1], pos[d * 3 + 2]).applyMatrix4(toLocal); rest.set([v.x, v.y, v.z], d * 3);
    const cx = Math.floor(v.x / cell), cy = Math.floor(v.y / cell), cz = Math.floor(v.z / cell);
    let best = -1, bd = Infinity;
    for (let r = 1; best < 0 && r < 64; r++) { // the nearest vertex in a growing cube of cells
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) for (const n of grid.get(`${cx + i},${cy + j},${cz + k}`) ?? []) {
        const e = (P.getX(n) - v.x) ** 2 + (P.getY(n) - v.y) ** 2 + (P.getZ(n) - v.z) ** 2;
        if (e < bd) { bd = e; best = n; }
      }
    }
    for (let k = 0; k < 4; k++) { index[d * 4 + k] = SI.getComponent(best, k); weight[d * 4 + k] = SW.getComponent(best, k); }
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
// pos and directions into dir (Float32Arrays, 3 a dot).
const M = new THREE.Matrix4(), T = new THREE.Matrix4(), v3 = new THREE.Vector3();
export function skinDots(mesh, bound, pos, dir) {
  mesh.skeleton.update();
  const bm = mesh.skeleton.boneMatrices, mw = mesh.matrixWorld, bind = mesh.bindMatrix, bindInv = mesh.bindMatrixInverse;
  for (let d = 0; d < bound.count; d++) {
    M.elements.fill(0);
    for (let k = 0; k < 4; k++) {
      const w = bound.weight[d * 4 + k]; if (!w) continue;
      T.fromArray(bm, bound.index[d * 4 + k] * 16);
      for (let e = 0; e < 16; e++) M.elements[e] += T.elements[e] * w;
    }
    M.premultiply(bindInv).multiply(bind).premultiply(mw);
    v3.fromArray(bound.rest, d * 3).applyMatrix4(M); pos[d * 3] = v3.x; pos[d * 3 + 1] = v3.y; pos[d * 3 + 2] = v3.z;
    v3.fromArray(bound.restDir, d * 3).transformDirection(M); dir[d * 3] = v3.x; dir[d * 3 + 1] = v3.y; dir[d * 3 + 2] = v3.z;
  }
}
