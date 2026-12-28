// Bake side of the character engine (browser, three.js): any GLB as lit dots.
// Triangles in world space (skinned meshes posed, arms lowered), area-weighted
// dots with normals and a colour from the cast's paint function, lights from
// the emissive map, highlight lines along sharp edges, the face's strong lines
// laid on by raycasting, and rig weights for every dot. Runs only in
// src/chars/cast/bake.html; the app loads the baked result (pack.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { keepFetch } from '../res/keep.js';
import { inOne } from '../engine/slice.js';

let seed = 5;
export const reseed = (s) => { seed = s; };
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export async function loadGlb(url) {
  const r = await keepFetch(url); // the site's models stay in the browser while they are the same (docs/resources.md)
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await r.arrayBuffer(), THREE.LoaderUtils.extractUrlBase(url)); // Tripo's models are meshopt-compressed
  return g.scene;
}

// Lower T-pose arms: turn each upper arm so it points down and a little out.
export function lowerArms(scene, angle = 1.2) {
  scene.updateMatrixWorld(true);
  const find = (re) => { let b = null; scene.traverse((o) => { if (o.isBone && re.test(o.name) && !b) b = o; }); return b; };
  for (const [arm, fore, side] of [[/LeftArm_|LeftArm$/, /LeftForeArm/, 1], [/RightArm_|RightArm$/, /RightForeArm/, -1]]) {
    const a = find(arm), f = find(fore);
    if (!a || !f) continue;
    const pa = new THREE.Vector3().setFromMatrixPosition(a.matrixWorld), pf = new THREE.Vector3().setFromMatrixPosition(f.matrixWorld);
    const from = pf.clone().sub(pa).normalize();
    const to = new THREE.Vector3(Math.sign(from.x) * Math.sin(Math.PI / 2 - angle), -Math.cos(Math.PI / 2 - angle), 0.05).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(from, to);
    const wq = a.getWorldQuaternion(new THREE.Quaternion());
    const pq = a.parent.getWorldQuaternion(new THREE.Quaternion());
    a.quaternion.copy(pq.invert().multiply(q.multiply(wq)));
    scene.updateMatrixWorld(true);
  }
}

function imageData(tex) {
  if (!tex?.image) return null;
  const im = tex.image, c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data, flip: tex.flipY };
}
const texel = (img, u, v) => {
  if (!img) return null;
  u = ((u % 1) + 1) % 1; v = ((v % 1) + 1) % 1;
  const x = Math.min(img.w - 1, Math.floor(u * img.w)), y = Math.min(img.h - 1, Math.floor((img.flip ? 1 - v : v) * img.h));
  const i = (y * img.w + x) * 4;
  return [img.d[i] / 255, img.d[i + 1] / 255, img.d[i + 2] / 255];
};

// paint(p, n, base) -> { c, kind, dir } or null; keep(p) culls by place.
// Highlight lines like the dot face's: even rows of light dots along the mesh's
// sharp edges (faces meeting at more than `angle`) and open borders.
// line(p, n) -> colour or null. Returns { pos, dir, col, kind } to append.
export const edgeLines = (scene, how) => inOne(edging(scene, how));
export function* edging(scene, { // the same in pieces (src/engine/slice.js)
  angle = 0.6, spacing = 0.03, line, keep = () => true, scale = 1, border = true, minLen = 0, smooth = 0 }) {
  scene.updateMatrixWorld(true);
  const out = { pos: [], dir: [], col: [], kind: [] };
  const cosA = Math.cos(angle);
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const meshes = []; scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {
    const geo = o.geometry, pos = geo.attributes.position;
    const idx = geo.index ? geo.index.array : null;
    const count = idx ? idx.length : pos.count;
    const P = (i, w) => { w.fromBufferAttribute(pos, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, w); return w.applyMatrix4(o.matrixWorld).multiplyScalar(scale); };
    // weld by place: split vertices (uv seams) count as one
    const ids = new Map(), pts = [];
    const weld = (w) => { const k = `${Math.round(w.x * 2000)},${Math.round(w.y * 2000)},${Math.round(w.z * 2000)}`; let i = ids.get(k); if (i === undefined) { i = pts.length; ids.set(k, i); pts.push(w.clone()); } return i; };
    const edges = new Map();
    for (let t = 0; t < count; t += 3) {
      if (!(t % 384)) yield;
      const tri = idx ? [idx[t], idx[t + 1], idx[t + 2]] : [t, t + 1, t + 2];
      tri.forEach((i, k) => P(i, v[k]));
      if (!keep(v[0]) && !keep(v[1]) && !keep(v[2])) continue;
      const fn = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0]));
      if (fn.lengthSq() < 1e-14) continue;
      fn.normalize();
      const w = v.map(weld);
      for (let k = 0; k < 3; k++) {
        const a = w[k], b = w[(k + 1) % 3];
        if (a === b) continue;
        const key = a < b ? a * 4194304 + b : b * 4194304 + a;
        const e = edges.get(key);
        if (e) e.n.push(fn); else edges.set(key, { a, b, n: [fn] });
      }
    }
    // sharp edges, joined into lines: a line shorter than minLen is noise
    const sharpE = []; let nth = 0;
    for (const e of edges.values()) {
      if (!(nth++ & 1023)) yield;
      let sharp = false; const nrm = e.n[0].clone();
      if (e.n.length === 1) sharp = border;
      else { for (let i = 1; i < e.n.length; i++) { nrm.add(e.n[i]); if (e.n[0].dot(e.n[i]) < cosA) sharp = true; } }
      if (sharp) { e.nrm = nrm.normalize(); e.len = pts[e.a].distanceTo(pts[e.b]); sharpE.push(e); }
    }
    const up = new Map(), root = (i) => { while (up.has(i) && up.get(i) !== i) { const g = up.get(up.get(i)) ?? up.get(i); up.set(i, g); i = g; } return i; };
    for (const e of sharpE) { if (!up.has(e.a)) up.set(e.a, e.a); if (!up.has(e.b)) up.set(e.b, e.b); up.set(root(e.a), root(e.b)); }
    const total = new Map();
    for (const e of sharpE) { const r = root(e.a); total.set(r, (total.get(r) ?? 0) + e.len); }
    // smooth each line (sculpted meshes zigzag): pull every point on a line toward its neighbours' middle
    const nb = new Map();
    for (const e of sharpE) { if (total.get(root(e.a)) < minLen) continue; (nb.get(e.a) ?? nb.set(e.a, []).get(e.a)).push(e.b); (nb.get(e.b) ?? nb.set(e.b, []).get(e.b)).push(e.a); }
    let sm = new Map([...nb.keys()].map((i) => [i, pts[i].clone()]));
    for (let it = 0; it < smooth; it++) {
      yield; const nx = new Map();
      for (const [i, ns] of nb) {
        if (ns.length !== 2) { nx.set(i, sm.get(i)); continue; }
        const m = sm.get(ns[0]).clone().add(sm.get(ns[1])).multiplyScalar(0.5);
        nx.set(i, sm.get(i).clone().lerp(m, 0.6));
      }
      sm = nx;
    }
    nth = 0; for (const e of sharpE) {
      if (!(nth++ & 255)) yield;
      if (total.get(root(e.a)) < minLen) continue;
      const A = sm.get(e.a), B = sm.get(e.b), nrm = e.nrm;
      const steps = Math.max(1, Math.round(A.distanceTo(B) / spacing)), off = rnd();
      for (let j = 0; j < steps; j++) {
        const t = (j + off) / steps;
        const p = [A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t];
        if (!keep({ x: p[0], y: p[1], z: p[2] })) continue;
        const c = line(p, [nrm.x, nrm.y, nrm.z]);
        if (!c) continue;
        const k = c.strong ? 2 : 3;
        out.pos.push(p[0] + nrm.x * 0.01, p[1] + nrm.y * 0.01, p[2] + nrm.z * 0.01); out.dir.push(nrm.x, nrm.y, nrm.z); out.col.push(...(c.c ?? c)); out.kind.push(k, 0);
      }
    }
  }

  return out;
}

export function dotsOf(scene, { density, paint, keep = () => true, inset = 0.004, scale = 1, boost = () => 1 }) {
  scene.updateMatrixWorld(true);
  const L = { pos: [], dir: [], col: [], kind: [] };
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const nn = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const nm = new THREE.Matrix3();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    const idx = geo.index ? geo.index.array : null;
    const count = idx ? idx.length : pos.count;
    const map = imageData(o.material.map), emi = imageData(o.material.emissiveMap);
    const base = o.material.color ? [o.material.color.r, o.material.color.g, o.material.color.b] : [1, 1, 1];
    nm.getNormalMatrix(o.matrixWorld);
    const P = (i, out) => {
      out.fromBufferAttribute(pos, i);
      if (o.isSkinnedMesh) o.applyBoneTransform(i, out);
      return out.applyMatrix4(o.matrixWorld).multiplyScalar(scale);
    };
    for (let t = 0; t < count; t += 3) {
      const ids = idx ? [idx[t], idx[t + 1], idx[t + 2]] : [t, t + 1, t + 2];
      ids.forEach((i, k) => P(i, v[k]));
      if (!keep(v[0]) && !keep(v[1]) && !keep(v[2])) continue;
      ids.forEach((i, k) => { if (nor) nn[k].fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); });
      if (!nor) { const f = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).normalize(); nn.forEach((x) => x.copy(f)); }
      const area = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).length() / 2;
      const fn = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).normalize();
      const crease = 1 - Math.min(fn.dot(nn[0]), fn.dot(nn[1]), fn.dot(nn[2]));
      const bo = boost(v[0]), dim = Math.pow(1 / bo, 0.85);
      let m = area * density * bo; const w = Math.floor(m); m = w + (rnd() < m - w ? 1 : 0);
      for (let j = 0; j < m; j++) {
        let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
        const c0 = 1 - a - b;
        const p = [0, 1, 2].map((k) => ['x', 'y', 'z'][k]).map((ax) => v[0][ax] * c0 + v[1][ax] * a + v[2][ax] * b);
        if (!keep({ x: p[0], y: p[1], z: p[2] })) continue;
        const n = new THREE.Vector3().addScaledVector(nn[0], c0).addScaledVector(nn[1], a).addScaledVector(nn[2], b).normalize();
        let uvp = null;
        if (uv) uvp = [uv.getX(ids[0]) * c0 + uv.getX(ids[1]) * a + uv.getX(ids[2]) * b, uv.getY(ids[0]) * c0 + uv.getY(ids[1]) * a + uv.getY(ids[2]) * b];
        const tex = uvp ? texel(map, uvp[0], uvp[1]) : null;
        const glow = uvp ? texel(emi, uvp[0], uvp[1]) : null;
        const out = paint(p, [n.x, n.y, n.z], { tex, glow, base, crease, rand: rnd });
        if (!out) continue;
        L.pos.push(...p); L.dir.push(...(out.dir ?? [n.x, n.y, n.z])); L.col.push(...out.c.map((x) => x * (out.kind === 2 ? 1 : dim) * (out.flat ? 1 : 0.85 + rnd() * 0.3))); L.kind.push(out.kind ?? 0, out.sway ?? 0);
      }
    }
  });
  return L;
}

export function boxOf(scene) {
  scene.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(scene);
}

// Smooth path through control points (Catmull-Rom), evenly spaced samples.
export function sampleCurve(pts, step) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < 20; k++) {
      const t = k / 20, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  dense.push(pts[pts.length - 1]);
  const out = [dense[0]]; let acc = 0;
  for (let i = 1; i < dense.length; i++) {
    acc += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
    if (acc >= step) { out.push(dense[i]); acc = 0; }
  }
  return out;
}

// which colour a highlight line gets at p: armour edges, hair lock edges, none on skin
export function lineColour(def, p, n, h) {
  const r = def.paint(p, n, { crease: 0, tex: null, glow: null, rand: rnd }, h);
  if (!r) return null;
  if (r.armour) return def.lines.armour;
  if (r.kind === 1 && def.lines.hair) return def.lines.hair;
  return null;
}

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Rig weights, from the face frame (nose tip; face looks along +z):
//   x jaw   1 = moves down fully with the jaw; < 0 = upper lip, lifts a little
//   y lids  1 = an upper lid (closes); -1 = an iris (fades, follows the gaze);
//           2..3 = a mouth line dot, 2 + how much it lifts in a smile
//   z brow  1 = a brow line
//   w head  how much it turns with the head (round the neck pivot)
export function rigWeights(def) {
  const nose = def.nose, mv = def.mouthV;
  const headW = (x, y) => sm(-1.3, -0.7, y - nose[1]) * (1 - sm(1.1, 1.6, Math.abs(x - nose[0])));
  const jawW = (x, y, z) => {
    const u = x - nose[0], v = y - nose[1];
    if (z < nose[2] - 0.6 || v > mv - 0.015) return 0;
    return sm(mv - 0.015, mv - 0.08, v) * (1 - sm(0.22, 0.42, Math.abs(u))) * sm(mv - 0.65, mv - 0.4, v);
  };
  return { headW, jawW };
}

// The whole bake: dots, edge lines, face lines, irises, rig. Returns lists
// for pack.js. scene: the loaded GLB (loadGlb), def: the cast entry.
export function bakeCast(scene, def, { density = 1600, spacing = 0.018, lineStep = 0.011 } = {}) {
  reseed(5);
  if (def.arms && !scene.userData.lowered) { lowerArms(scene, def.arms); scene.userData.lowered = true; }
  scene.scale.setScalar(1); scene.updateMatrixWorld(true);
  const S = def.scale ?? 10;
  const box = boxOf(scene);
  const top = box.max.y * S;
  const nose = def.nose, h = { top, nose };
  const keep = (p) => p.y > top - (def.depth ?? 8.5);
  const boost = (p) => (Math.abs(p.x - nose[0]) < 0.6 && p.z > nose[2] - 0.6 && Math.abs(p.y - nose[1]) < 0.8 ? 4 : p.y > nose[1] - 1.5 ? 2 : 1);
  const L = dotsOf(scene, { density, scale: S, boost, keep, paint: (p, n, m) => def.paint(p, n, m, h) });
  const E = edgeLines(scene, { scale: S, angle: def.lines.angle, minLen: def.lines.minLen, smooth: def.lines.smooth, spacing, keep, line: (p, n) => lineColour(def, p, n, h) });
  for (const k of ['pos', 'dir', 'col', 'kind']) for (const x of E[k]) L[k].push(x);
  const { headW, jawW } = rigWeights(def);
  L.rig = [];
  for (let i = 0; i < L.pos.length; i += 3) L.rig.push(jawW(L.pos[i], L.pos[i + 1], L.pos[i + 2]), 0, 0, headW(L.pos[i], L.pos[i + 1]));
  // the face's strong lines, laid on the mesh straight in from the front
  scene.scale.setScalar(S); scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(), from = new THREE.Vector3(), into = new THREE.Vector3(0, 0, -1);
  const mouth = def.face2d[def.roles.indexOf('mouth')].pts;
  const half = Math.max(...mouth.map((q) => Math.abs(q[0])));
  const ROLE = { brow: () => [0, 0, 1], lid: () => [0, 1, 0], iris: () => [0, -1, 0],
    mouth: (u) => [-0.25, 2 + (Math.abs(u) / half) ** 2, 0], lip: (u) => [1, 2 + 0.6 * (Math.abs(u) / half) ** 2, 0], jaw: () => [0.55, 0, 0] };
  const lay = (u, v, col, role) => {
    from.set(nose[0] + u, nose[1] + v, nose[2] + 5); rc.set(from, into);
    const hit = rc.intersectObject(scene, true)[0];
    if (!hit || hit.point.z < nose[2] - 0.6) return;
    const p = hit.point;
    L.pos.push(p.x, p.y, p.z + 0.012); L.dir.push(0, 0, 1); L.col.push(...col); L.kind.push(2, 0);
    L.rig.push(...(ROLE[role]?.(u) ?? [jawW(p.x, p.y, p.z), 0, 0]), headW(p.x, p.y));
  };
  def.face2d.forEach((ln, i) => { for (const [u, v] of sampleCurve(ln.pts, lineStep)) lay(u, v, def.lineCol.map((c) => c * ln.w), def.roles[i]); });
  for (const [u, v] of def.irises) for (let a = 0; a < 6.28; a += 0.5) for (const r of [0, 0.018, 0.032]) lay(u + Math.cos(a) * r, v + Math.sin(a) * r * 0.9, def.irisCol, 'iris');
  scene.scale.setScalar(1); scene.updateMatrixWorld(true);
  return { ...L, top };
}
