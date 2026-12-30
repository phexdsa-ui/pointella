// A rigged character in dots, ready to draw (docs/characters.md, "Models made
// with Tripo"): its files loaded, the dots placed and painted from the views,
// the highlight lines and the face laid on, every dot tied to the skeleton.
// Used by the rigged characters page (games/rigged.html) and the story scene
// (games/scene.html).
//   buildRigged(gl, who, { step, density, jaw })
//     step(at, text)  progress, 0..1 (awaited between the heavy parts)
//     density         dots per unit of area (the page's ?n=, 180 by default)
//     jaw             true: the face moves: the engine's face rig on the dots (src/chars/face-rig.js), c.face.apply(pos, params) after skinDots
//   returns { R, gl, mesh, bound, dots, rest, mid, h, nose, marks (faceOf), face (rigDots, with jaw), draw }
import * as THREE from 'three';
import { loadGlb, dotsOf, edgeLines } from '../sample.js';
import { addTwist } from '../twist.js';
import { loadViews, viewColour, bindToSkin, restOf, layFace, tidySkin } from '../skin.js';
import { createRenderer } from '../render.js';
import { RIGGED, filesOf } from './rigged.js';
import { steadyFetch } from '../../res/steady.js';
import { faceOf, rigDots } from '../face-rig.js';

const S = 10; // world units: the model x10, front turned to +z
export const LIGHT = { key: [-0.2, 0.5, 0.85], rim: [0.75, 0.25, -0.6], keyCol: [1, 0.95, 0.88], rimCol: [0.45, 0.6, 1.2] };

const place = (scene) => { const g = new THREE.Group(); g.add(scene); scene.rotation.y = -Math.PI / 2; g.scale.setScalar(S); g.updateMatrixWorld(true); return g; };
const fit = (g, onto) => { // same box as onto (exports differ in origin and scale)
  const a = new THREE.Box3().setFromObject(g), b = new THREE.Box3().setFromObject(onto), k = b.getSize(new THREE.Vector3()).y / a.getSize(new THREE.Vector3()).y;
  g.scale.multiplyScalar(k); g.position.add(b.getCenter(new THREE.Vector3()).sub(a.getCenter(new THREE.Vector3()).multiplyScalar(k))); g.updateMatrixWorld(true);
};
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const hairDir = (n) => norm([n[0] * n[1], -1 + n[1] * n[1], n[2] * n[1]]);
const gold = ([r, g, b]) => r > g && g > b && g > 0.6 * r && r - b > 0.22;

// The places at rest of a rigged model's points (world), and how much of each the head bone (and
// what hangs on it: eyes, face) carries: for the face rig on the plain model and the moving parts.
export function meshWeights(mesh) {
  const P = mesh.geometry.attributes.position, n = P.count, pos = new Float32Array(n * 3), v = new THREE.Vector3();
  mesh.updateWorldMatrix(true, false);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld); pos.set([v.x, v.y, v.z], i * 3); }
  const bones = mesh.skeleton.bones, onHead = bones.map((b) => { for (let o = b; o; o = o.parent) if (o.name === 'Head') return true; return false; });
  const SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, head = new Float32Array(n);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (onHead[SI.getComponent(i, k)]) head[i] += SW.getComponent(i, k);
  return { pos, head };
}

export async function buildRigged(gl, who, { step = async () => {}, density = 180, jaw = false } = {}) {
  const R = RIGGED[who], f = filesOf(who);
  await step(0.05, `Downloading ${R.title}…`);
  let got = 0; const files = [loadGlb(f.shape), loadGlb(f.rigged), f.lines ? loadGlb(f.lines) : null, loadViews(f.views), steadyFetch(f.face).then((r) => r.json())];
  for (const p of files) Promise.resolve(p).then(() => { got++; step(0.05 + 0.4 * got / files.length, `Downloading ${R.title}… ${got} of ${files.length} files`); }, () => {});
  const [shape, rigged, lines, views, F] = await Promise.all(files);
  await step(0.5, 'Placing the dots…');
  const G = place(shape), RG = place(rigged); fit(RG, G);
  const LG = lines ? place(lines) : G; if (lines) fit(LG, G);
  const box = new THREE.Box3().setFromObject(G), top = box.max.y, h = top - box.min.y, head = (y) => top - y < h * 0.13;
  const nose = [...F.nose];
  if (nose[2] == null) { const rc = new THREE.Raycaster(); rc.set(new THREE.Vector3(nose[0], nose[1], 1e3), new THREE.Vector3(0, 0, -1)); nose[2] = rc.intersectObject(G, true)[0]?.point.z ?? 0; }
  const e = F.skin, skin = (p, n) => n[2] > -0.1 && p[2] > nose[2] - e.depth && ((p[0] - nose[0] - e.cx) / e.rx) ** 2 + ((p[1] - nose[1] - e.cy) / e.ry) ** 2 < 1;
  const L = dotsOf(G, { density, boost: (p) => (head(p.y) ? 4 : 1), paint: (p, n) => {
    if (skin(p, n)) return { c: e.c, flat: true };
    const c = viewColour(views, box, p, n);
    if (head(p[1])) return { c: c.map((x) => Math.min(1, x * 1.4)), kind: 1, dir: hairDir(n) };
    if (gold(c)) { const m = (c[0] + c[1] + c[2]) / 3; return { c: c.map((x) => Math.min(1, (m + (x - m) * 1.5) * 1.6)) }; }
    return { c: c.map((x) => Math.min(1, x * 1.3 + 0.06)) }; // a lift so dark suits still read as dots
  } });
  await step(0.65, 'Drawing the highlight lines…');
  const E = edgeLines(LG, { angle: R.angle, minLen: R.minLen, smooth: 6, spacing: 0.04, line: (p) => (head(p[1]) ? null : { c: [0.42, 0.75, 1], strong: true }) });
  for (const k of ['pos', 'dir', 'col', 'kind']) for (const x of E[k]) L[k].push(x);
  await step(0.75, 'Drawing the face…');
  layFace(G, { ...F, nose }, L);
  await step(0.85, 'Tying the dots to the skeleton…');
  let mesh = null; rigged.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; }); tidySkin(mesh); if (R.twist) addTwist(mesh);
  const bound = bindToSkin(mesh, L.pos, L.dir), count = bound.count;
  const dots = { count, pos: new Float32Array(L.pos), dir: new Float32Array(L.dir), col: new Float32Array(L.col), kind: new Float32Array(L.kind), rig: new Float32Array(count * 4) };
  const marks = faceOf(F), face = jaw ? rigDots(dots, nose, marks) : null;
  return { who, R, gl, mesh, bound, dots, rest: restOf(mesh.skeleton.bones), mid: (box.min.y + box.max.y) / 2, h, nose, marks, face, draw: createRenderer(gl, dots, { light: LIGHT, size: 0.05 }) };
}
