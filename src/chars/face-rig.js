// The engine's face rig on a 3D character (docs/characters.md, "Faces that talk").
// Phex: "shouldnt we use our own engine for moving parts?". The dot face's own
// jaw (src/face/rig/jaw.js: a hinge, the lips split at the seam and blend at the
// corners) and its mouth and brow shapes (src/face/rig/deformers/mouth.js,
// brows.js: smile, frown, wide, round, lip press, upper lip raise, brow raise,
// inner up, furrow), measured on the face map, laid on a character's points by
// mapping each point to the face map: its height through the character's own
// marks (chin, lip seam, nose, eyes, brows), its width through the mouth's
// corners. The same parameters as the dot face (src/face/params.js), so the
// expression presets (src/plugins/presets.js) work on the characters as they are.
//
//   faceOf(F, given)            a character's marks: from its face lines file (and its own `marks`, such as a measured chin), or given
//   faceRig(pos, nose, face)    per point: jaw weight, lip side, mouth inside, shape offsets
//   rigDots(dots, nose, face)   dots (moved on the CPU): .apply(pos, params) after skinDots
//   rigMesh(mesh, nose, face)   a skinned model (moved on the graphics chip): .set(params)
//   splitFace(model, ...)       only the face's triangles as their own mesh (the shapes cost memory a point: not for the body)
//   smoothShade(mesh, pos, ...) the face's directions smoothed, so the light draws no cuts between its triangles
//   cutSeam(geometry, pos, ...) the mesh cut along the line where the lips meet, so the mouth opens with clean lips
// The eyes (lids that close, widen and squint, the irises that look round) are the rig's own shapes: a face
// painted on one skin has no eyelids to lower, so the skin above the eye is drawn down over it (`eyes` in the marks).
// params: { jawOpen, smile, mouthWide, mouthRound, lipPress, upperLipRaise, browRaise, browInnerUp, browFurrow,
//           eyeClose, eyeWide, eyeSquint (0..1), gazeX, gazeY (-1..1) }
import { BufferAttribute, ShaderChunk } from 'three';
import { buildJaw, JAW as ENGINE_JAW } from '../face/rig/jaw.js';
import { buildMouth } from '../face/rig/deformers/mouth.js';
import { buildBrows } from '../face/rig/deformers/brows.js';
import { LAYOUT, FEATURE_ID } from '../face/regions.js';

export const FACE = {
  jawAngle: 0.3,  // radians at jawOpen 1 (the dot face: 0.38; less on these longer faces, a choice)
  chin: -0.4,     // the chin's bottom under the nose when the face lines do not say (x10 models)
  hingeBack: 0.8, // the jaw's hinge this far behind the nose, for a mouth 0.3 wide
  dark: [0.09, 0.02, 0.03], // the inside of the mouth where the lips part (meshes)
  teeth: [0.5, 0.45, 0.4], // the upper teeth in it, and how far they show under the upper lip (a mouth 0.3 wide)
  teethH: 0.021,
  gain: 1.6,      // the shapes stronger than on the dot face, so a mood reads in a small frame (a choice)
  browGain: 0.75, // the brows' own: more smears a painted brow up the forehead
};
// the lips' edges at the cut, softened in the shader (Phex: "a runtime effect on those to smoothen them"): the paint near it blurred (how far, in a
// mouth 0.3 wide, and how many mip levels), and the edge itself shaded into the mouth's dark once it opens (choices)
export const SOFT = { from: 0.006, to: 0.022, blur: 2.5, edge: 0.007, dark: 0.85, open: 0.02 };
// how far the face's shading is smoothed round the mouth and elsewhere (a mouth 0.3 wide), and how alike two directions must be (choices)
export const SHADE = { mouth: 0.045, face: 0.03, like: 0.2 };
export const SHAPES = ['smileUp', 'smileDown', 'mouthWide', 'mouthRound', 'lipPress', 'upperLipRaise', 'browRaise', 'browInnerUp', 'browFurrow', 'eyeClose', 'eyeWide', 'eyeSquint', 'gazeX', 'gazeY'];
// the lids and the irises, as shares of the eye's opening (its height) or half its width (gazeX); choices made while building
export const LIDS = { meet: 0.12, flat: 0.03, wideUp: 0.24, wideLow: 0.06, squintUp: 0.16, squintLow: 0.3, gazeX: 0.3, gazeY: 0.22, lash: 0.3, above: 1.15, below: 0.9 };
// a parameter set's weight for each shape (smile is one parameter, two shapes)
export const weightsOf = (p) => [Math.max(0, p.smile ?? 0), Math.max(0, -(p.smile ?? 0)), p.mouthWide ?? 0, p.mouthRound ?? 0, Math.max(0, (p.lipPress ?? 0) * (1 - Math.min(1, (p.jawOpen ?? 0) / 0.4))), p.upperLipRaise ?? 0, p.browRaise ?? 0, p.browInnerUp ?? 0, p.browFurrow ?? 0].map((w, i) => w * (i < 6 ? FACE.gain : FACE.browGain))
  .concat(Math.max(0, Math.min(1, p.eyeClose ?? 0)), p.eyeWide ?? 0, (p.eyeSquint ?? 0) * (1 - Math.min(1, p.eyeClose ?? 0)), p.gazeX ?? 0, p.gazeY ?? 0);

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// A character's marks, under its nose (x10 model units): seam (the lips meet, middle), corner (half
// the mouth's width), chin (its bottom), eye (the irises' height), brow, cx (the mouth's middle off the
// nose sideways); a face lines file may add jawWidth (how far out the jaw reaches) and chinFade (how far
// under the chin it fades out, 0.04) and depth (how far behind the nose tip the face goes, 0.32; a
// muzzle's mouth sits far behind its nose), seamLine (the line where the lips meet, [[x, y], ...] from one corner
// to the other: gives seam, corner and cx) and eyes ([inner x, y, outer x, y, the upper lid's height in the middle,
// the lower lid's], one an eye, or one for both, mirrored). From the face lines file (face.json: the mouth line is the second lowest line, the
// irises the eyes, the highest two lines the brows), each one replaced by `given`.
export function faceOf(F, given = {}) {
  const tops = (F?.lines ?? []).map((l) => ({ l, top: Math.max(...l.pts.map((p) => p[1])) }));
  const low = tops.filter((x) => x.top < -0.08).sort((a, b) => a.top - b.top), mouth = low[1]?.l ?? low[0]?.l;
  const mid = (l) => { const p = [...l.pts].sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))[0]; return p[1]; };
  const high = tops.sort((a, b) => b.top - a.top).slice(0, 2);
  const out = {
    seam: mouth ? mid(mouth) : -0.14,
    corner: mouth ? Math.max(...mouth.pts.map((p) => Math.abs(p[0]))) : 0.14,
    chin: FACE.chin,
    eye: F?.irises?.length ? F.irises.reduce((s, p) => s + p[1], 0) / F.irises.length : 0.24,
    brow: high.length ? high.reduce((s, x) => s + x.top, 0) / high.length : 0.32,
    cx: 0,
  };
  Object.assign(out, eyesOf(F) ?? {}, F?.marks ?? {}, given);
  if (out.seamLine) { const L = out.seamLine, a = L[0][0], b = L[L.length - 1][0]; out.cx = (a + b) / 2; out.corner = (b - a) / 2; out.seam = seamAt(out, 0); }
  return out; // a face lines file may set marks itself (its chin, measured)
}

// The eyes from the face lines: the lid lines are the two nearest over and under each iris
function eyesOf(F) {
  const eyes = (F?.irises ?? []).map(([x, y]) => {
    const near = F.lines.map((l) => { const xs = l.pts.map((p) => p[0]), a = Math.min(...xs), b = Math.max(...xs), m = l.pts.reduce((p, q) => (Math.abs(q[0] - x) < Math.abs(p[0] - x) ? q : p)); return { l, a, b, y: m[1] }; }).filter((n) => n.a < x - 0.02 && n.b > x + 0.02 && n.b - n.a < 0.4);
    const up = near.filter((n) => n.y > y).sort((p, q) => p.y - q.y)[0], low = near.filter((n) => n.y <= y).sort((p, q) => q.y - p.y)[0];
    if (!up || !low) return null;
    const ends = [...up.l.pts].sort((p, q) => Math.abs(p[0]) - Math.abs(q[0])), i = ends[0], o = ends[ends.length - 1];
    return [i[0], (i[1] + low.y) / 2, o[0], (o[1] + low.y) / 2, up.y, low.y];
  });
  return eyes.length && eyes.every(Boolean) ? { eyes } : null;
}
// the lips' line at a place sideways of the nose
export function seamAt(face, x) {
  const L = face.seamLine; if (!L) return face.seam;
  if (x <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const k = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k; }
  return L[L.length - 1][1];
}

// What the eye shapes do to a point at (x, y) from the nose: writes [close, wide, squint] (up or down), gazeX (sideways), gazeY
const lid = new Float32Array(5);
function lids(face, x, y) {
  lid.fill(0);
  const E = LIDS, all = face.eyes; if (!all) return false;
  for (let n = 0; n < 2; n++) {
    const e = all[n] ?? (all.length === 1 ? all[0].map((v, i) => (i === 0 || i === 2 ? -v : v)) : null); if (!e) continue;
    const [ix, iy, ox, oy, up, low] = e, q = ((x - ix) / (ox - ix)) * 2 - 1;
    if (Math.abs(q) >= 1.12) continue;
    const a = Math.max(0, 1 - q * q), mid = (iy + oy) / 2, base = iy + (oy - iy) * (q + 1) / 2, open = up - low;
    const U = base + Math.max(0, up - mid) * a, L = base + Math.min(0, low - mid) * a, H = U - L, meet = L + H * E.meet, edge = 1 - sm(0.95, 1.12, Math.abs(q));
    const upTo = (t) => { // the upper lid moves by t; the skin over it (its lashes whole) follows, less and less
      const d = (y - U) / open, to = face.lidSkin ?? E.above; return d < 0 ? 0 : t * (1 - sm(Math.min(E.lash, to * 0.3), to, d)); // low brows: less skin moves, or a shut eye pulls them down
    }, lowTo = (t) => { const d = (L - y) / open; return d < 0 ? 0 : t * (1 - sm(0, E.below, d)); };
    const within = y <= U && y >= L, k = H > 1e-6 ? (y - L) / H : 0;
    const put = (i, tu, tl) => { lid[i] = (within ? tl + (tu - tl) * k : y > U ? upTo(tu) : lowTo(tl)) * edge; };
    put(0, meet - U, meet - L); if (within) lid[0] = (meet + (y - meet) * E.flat - y) * edge;
    put(1, E.wideUp * open * a, -E.wideLow * open * a);
    put(2, -E.squintUp * open * a, E.squintLow * open * a);
    if (within) { const w = a * (1 - (2 * k - 1) ** 4); lid[3] = E.gazeX * Math.abs(ox - ix) / 2 * w; lid[4] = E.gazeY * open * w; }
    return true;
  }
  return false;
}
// the same as an own list, for tests: [close, wide, squint, sideways, up]
export const lidMoves = (face, x, y) => (lids(face, x, y), [...lid]);

// Height under the nose -> the face map's v, through the marks; and how many v a unit of height is there.
function heights(face) {
  const L = LAYOUT, A = [[face.chin, L.chin.bottom[1]], [face.seam, L.mouth.center[1]], [0, L.nose.tip[1]], [face.eye, L.eye.center[1]], [face.brow, (L.brow.inner[1] + L.brow.peak[1]) / 2]];
  const seg = (y) => { let i = 0; while (i < A.length - 2 && y > A[i + 1][0]) i++; return i; };
  const k = (i) => (A[i + 1][1] - A[i][1]) / (A[i + 1][0] - A[i][0]);
  return { v: (y) => { const i = seg(y); return A[i][1] + (y - A[i][0]) * k(i); }, dvdy: (y) => k(seg(y)), yOf: (v) => { let i = 0; while (i < A.length - 2 && v > A[i + 1][1]) i++; return A[i][0] + (v - A[i][1]) / k(i); } };
}

// The rig of every point (pos: world places, 3 a point; kind: the dots' kinds, 2 a point, or null):
//   jaw[i]     0..1, how far it turns with the jaw (engine weight, held to the face's front)
//   side[i]    1 above the lips' seam, -1 below (the inside of the mouth shows between)
//   inside[i]  0..1, between the mouth's corners near the seam
//   shapes     { name: Float32Array(3 a point) }, the world offset at the shape's full strength
//   hinge      [y, z] of the jaw's hinge (its axis runs along x)
export function faceRig(pos, nose, face, { kind = null, sides = null } = {}) { // sides: 1 / -1 for a point on the cut itself (cutSeam), the upper lip's or the lower's
  const n = pos.length / 3, H = heights(face), su = LAYOUT.mouth.corner[0] / face.corner, size = face.corner / 0.15;
  const jawRig = buildJaw(), mouth = buildMouth(), brows = buildBrows(), fns = { ...mouth, ...brows };
  const jaw = new Float32Array(n), side = new Float32Array(n), inside = new Float32Array(n), shapes = Object.fromEntries(SHAPES.map((k) => [k, new Float32Array(n * 3)]));
  const dot = { u: 0, v: 0, feature: FEATURE_ID.skin, curve: false }, shift = { du: 0, dv: 0, dh: 0 };
  const cu = LAYOUT.mouth.corner[0];
  for (let i = 0; i < n; i++) {
    const dx = pos[i * 3] - nose[0] - face.cx, dy = pos[i * 3 + 1] - nose[1], dz = pos[i * 3 + 2] - nose[2];
    const line = seamAt(face, dx + face.cx), off = dy - line;
    side[i] = sides?.[i] || (off >= 0 ? 1 : -1);
    // the face's front only: not the neck, the collar, the ears or the hair behind
    const deep = face.depth ?? 0.32, front = 1 - sm(deep + 1.1 * dx * dx, deep + 0.1 + 1.1 * dx * dx, -dz); // depth: how far behind the nose the face goes (a muzzle: further)
    if (front <= 0 || dy < face.chin - (face.chinFade ?? 0.04) || dy > face.brow + 0.35 * size || Math.abs(dx) > 0.6 * size) continue;
    dot.u = dx * su; // the lips' line laid straight for the engine's shapes (its bend fades out away from the mouth), a point on the cut a hair to its side: less towards
    // the corners, none past them, so both sides of the cut move as one there (the bug: a dark slit running out of each corner)
    const hair = 0.003 * size * Math.max(0, 1 - (dot.u / cu) ** 2);
    const flat = dy - (line - face.seam) * (1 - sm(0.05 * size, 0.2 * size, Math.abs(off)));
    dot.v = H.v(sides?.[i] ? face.seam + sides[i] * hair : flat);
    // the face lines' dots: the lip seam's line stays with the upper lip, the brows' lines are brows
    dot.feature = FEATURE_ID.skin; dot.curve = false;
    if (kind && kind[i * 2] === 2) {
      if (Math.abs(off) < 0.012 * size) { dot.feature = FEATURE_ID.upperLipSeam; side[i] = 1; dot.curve = true; }
      else if (dy > face.eye + 0.03 * size) { dot.feature = FEATURE_ID.browR; dot.curve = true; }
    }
    // between the corners the jaw's side is the character's own lips' (the engine's seam bends its own way)
    const f0 = dot.feature; if (Math.abs(dot.u) < cu) dot.feature = side[i] > 0 ? FEATURE_ID.upperLipEdge : FEATURE_ID.lowerLipEdge;
    jaw[i] = jawRig.weight(dot) * front * sm(face.chin - (face.chinFade ?? 0.04), face.chin - (face.chinFade ?? 0.04) + 0.04, dy) * (1 - sm(face.jawWidth ?? 0.45 * size, (face.jawWidth ?? 0.45 * size) + 0.15 * size, Math.abs(dx))); // jawWidth: a face with hair hanging beside it keeps the jaw narrower
    if (Math.abs(off) > 0.12 * size || dot.curve) dot.feature = f0; // near the lips the shapes keep that side too (else "oo" tore notches in the upper lip's edge)
    if (Math.abs(dot.u) < cu) inside[i] = (1 - (dot.u / cu) ** 2) * (1 - sm(0.04 * size, 0.09 * size, Math.abs(off))) * front;
    const dvdy = H.dvdy(dy);
    if (lids(face, dx + face.cx, dy)) {
      shapes.eyeClose[i * 3 + 1] = lid[0] * front; shapes.eyeWide[i * 3 + 1] = lid[1] * front; shapes.eyeSquint[i * 3 + 1] = lid[2] * front;
      shapes.gazeX[i * 3] = lid[3] * front; shapes.gazeY[i * 3 + 1] = lid[4] * front;
    }
    for (const k of SHAPES) {
      if (!fns[k] || k.startsWith('eye') || k.startsWith('gaze')) continue;
      shift.du = shift.dv = shift.dh = 0; fns[k](dot, shift);
      if (!shift.du && !shift.dv && !shift.dh) continue;
      const o = shapes[k];
      o[i * 3] = (shift.du / su) * front; o[i * 3 + 1] = (shift.dv / dvdy) * front; o[i * 3 + 2] = (shift.dh / su) * front;
    }
  }
  const hinge = [nose[1] + H.yOf(ENGINE_JAW.hinge.v), nose[2] - FACE.hingeBack * size];
  return { n, jaw, side, inside, shapes, hinge };
}

// Turn (y, z) about the hinge by angle a (the jaw opening: the front goes down)
const turn = (y, z, h, a) => { const c = Math.cos(a), s = Math.sin(a), Y = y - h[0], Z = z - h[1]; return [h[0] + Y * c - Z * s, h[1] + Y * s + Z * c]; };

// Dots: the rig applied on the CPU to the skinned places, every frame (the dots of the face only).
export function rigDots(dots, nose, face) {
  const R = faceRig(dots.pos, nose, face, { kind: dots.kind }), S = SHAPES.map((k) => R.shapes[k]);
  const moving = []; for (let i = 0; i < R.n; i++) if (R.jaw[i] > 0 || S.some((o) => o[i * 3] || o[i * 3 + 1] || o[i * 3 + 2])) moving.push(i);
  for (let i = 0; i < R.n; i++) dots.rig[i * 4] = 0; // no jaw in the renderer: the rig does it
  return {
    ...R, moving,
    apply(pos, params = {}) { // after skinDots: pos is world places
      const w = weightsOf(params), a = (params.jawOpen ?? 0) * FACE.jawAngle;
      for (const i of moving) {
        let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
        for (let k = 0; k < S.length; k++) if (w[k]) { x += S[k][i * 3] * w[k]; y += S[k][i * 3 + 1] * w[k]; z += S[k][i * 3 + 2] * w[k]; }
        if (a && R.jaw[i]) [y, z] = turn(y, z, R.hinge, a * R.jaw[i]);
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
    },
  };
}

// The face's triangles of a skinned model as a mesh of their own on the same skeleton, taken out of the model: the
// shapes are kept for every point of a mesh, and the face is a small part of it.
export function splitFace(model, pos, nose, face, material) {
  const g = model.geometry, idx = g.index.array, size = face.corner / 0.15, keep = [], take = [];
  const near = (i) => Math.abs(pos[i * 3] - nose[0] - face.cx) < 0.62 * size && pos[i * 3 + 1] - nose[1] > face.chin - 0.1 && pos[i * 3 + 1] - nose[1] < face.brow + 0.4 * size && nose[2] - pos[i * 3 + 2] < (face.depth ?? 0.32) + 0.6;
  for (let t = 0; t < idx.length; t += 3) (near(idx[t]) || near(idx[t + 1]) || near(idx[t + 2]) ? take : keep).push(idx[t], idx[t + 1], idx[t + 2]);
  const map = new Map(), from = [], own = take.map((i) => { let k = map.get(i); if (k == null) { map.set(i, k = from.length); from.push(i); } return k; });
  const G = new g.constructor();
  for (const [name, A] of Object.entries(g.attributes)) { const n = A.itemSize, arr = new A.array.constructor(from.length * n); from.forEach((i, k) => { for (let c = 0; c < n; c++) arr[k * n + c] = A.array[i * n + c]; }); G.setAttribute(name, new BufferAttribute(arr, n, A.normalized)); }
  const p = new Float32Array(from.length * 3); from.forEach((i, k) => { for (let c = 0; c < 3; c++) p[k * 3 + c] = pos[i * 3 + c]; });
  G.setIndex(own); g.setIndex(keep);
  const mesh = new model.constructor(G, material);
  mesh.position.copy(model.position); mesh.quaternion.copy(model.quaternion); mesh.scale.copy(model.scale); mesh.frustumCulled = false;
  model.parent.add(mesh); mesh.bind(model.skeleton, model.bindMatrix); mesh.updateMatrixWorld(true);
  return { mesh, pos: p };
}

// The face's shading smoothed: the models' coarse triangles have rough directions of their own (their paint has none of it),
// which the light draws as cuts and patches. Every direction becomes the mean of those round it that look a similar way:
// widest round the mouth, narrow at the nose and the eyes, none at the face's border.
export function smoothShade(mesh, pos, nose, face) {
  const g = mesh.geometry, E = mesh.matrixWorld.clone().invert().elements, local = (x, y, z) => [E[0] * x + E[4] * y + E[8] * z, E[1] * x + E[5] * y + E[9] * z, E[2] * x + E[6] * y + E[10] * z]; // world -> the model's own axes
  const N = g.attributes.normal, n = pos.length / 3, size = face.corner / 0.15, cell = SHADE.mouth * size, grid = new Map(), out = new Float32Array(n * 3), on = new Float32Array(n);
  const k3 = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791, of = (v) => Math.floor(v / cell);
  for (let i = 0; i < n; i++) { const k = k3(of(pos[i * 3]), of(pos[i * 3 + 1]), of(pos[i * 3 + 2])); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  // each point's direction from the triangles round it (the file's own ones are wrong in places), by their size
  const D = new Float32Array(n * 3), area = new Float32Array(n), I = g.index.array, first = new Map(), at = new Int32Array(n), e = (a, b, c) => pos[b * 3 + c] - pos[a * 3 + c];
  for (let i = 0; i < n; i++) { const key = [0, 1, 2].map((c) => Math.round(pos[i * 3 + c] * 5000)).join(); if (!first.has(key)) first.set(key, i); at[i] = first.get(key); }
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], u = [e(a, b, 0), e(a, b, 1), e(a, b, 2)], v = [e(a, c, 0), e(a, c, 1), e(a, c, 2)], q = local(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]), s = Math.hypot(...q);
    for (const i of [at[a], at[b], at[c]]) { area[i] += s; for (let k = 0; k < 3; k++) D[i * 3 + k] += q[k]; }
  }
  for (let i = 0; i < n; i++) { const j = at[i]; if (j !== i) { area[i] = area[j]; for (let k = 0; k < 3; k++) D[i * 3 + k] = D[j * 3 + k]; } }
  for (let i = 0; i < n; i++) { const l = Math.hypot(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]); for (let k = 0; k < 3; k++) D[i * 3 + k] = l ? D[i * 3 + k] / l : [N.getX(i), N.getY(i), N.getZ(i)][k]; }
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], dx = x - nose[0] - face.cx, dy = y - nose[1], gx = D[i * 3], gy = D[i * 3 + 1], gz = D[i * 3 + 2], nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    const within = (1 - sm(0.42 * size, 0.56 * size, Math.abs(dx))) * (1 - sm(face.brow + 0.1 * size, face.brow + 0.35 * size, dy)) * sm(face.chin - 0.08, face.chin, dy) * (1 - sm((face.depth ?? 0.32) + 0.15, (face.depth ?? 0.32) + 0.45, nose[2] - z));
    on[i] = within; const low = 1 - sm(face.seam * 0.55, face.seam * 0.15, dy), R = (SHADE.face + (SHADE.mouth - SHADE.face) * low) * size;
    let sx = 0, sy = 0, sz = 0;
    if (within > 0) for (let a = of(x - R); a <= of(x + R); a++) for (let b = of(y - R); b <= of(y + R); b++) for (let c = of(z - R); c <= of(z + R); c++) for (const j of grid.get(k3(a, b, c)) ?? []) {
      const d = ((pos[j * 3] - x) ** 2 + (pos[j * 3 + 1] - y) ** 2 + (pos[j * 3 + 2] - z) ** 2) / (R * R); if (d >= 1) continue;
      const mx = D[j * 3], my = D[j * 3 + 1], mz = D[j * 3 + 2], like = mx * gx + my * gy + mz * gz; if (like < SHADE.like) continue;
      const w = (1 - d) ** 2 * (area[j] + 1e-9); sx += mx * w; sy += my * w; sz += mz * w;
    }
    const l = Math.hypot(sx, sy, sz), q = l ? within / l : 0, ox = nx * (1 - within) + sx * q, oy = ny * (1 - within) + sy * q, oz = nz * (1 - within) + sz * q, m = Math.hypot(ox, oy, oz) || 1;
    out[i * 3] = ox / m; out[i * 3 + 1] = oy / m; out[i * 3 + 2] = oz / m;
  }
  g.setAttribute('normal', new BufferAttribute(out, 3)); g.setAttribute('aFace', new BufferAttribute(on, 1)); // aFace: 1 on the face, 0 at its border (rigMesh, uClear)
}

// Cut a mesh along the lips' line, as wide as the mouth and a little more (past its corners both sides move as one): a triangle across it becomes its part over the line,
// its part under it, and a strip between the two that has no height until the lips part (the mouth's inside, `gap` 1).
// Changes the geometry; returns { pos, sides (faceRig), gap } for its new points.
export function cutSeam(g, pos, nose, face) {
  const idx = g.index ? g.index.array : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), n0 = pos.length / 3, deep = face.depth ?? 0.32;
  const f = (i) => pos[i * 3 + 1] - nose[1] - seamAt(face, pos[i * 3] - nose[0]);
  const inMouth = (i) => Math.abs(pos[i * 3] - nose[0] - face.cx) < face.corner * 1.25 && nose[2] - pos[i * 3 + 2] < deep;
  const add = [], out = [], cuts = new Map(); // add: a new point [i, j, k (its place from i to j), side, gap]
  const cut = (i, j) => { // the points on an edge: upper lip, lower lip, the gap's upper and lower
    const key = i < j ? i * n0 + j : j * n0 + i; let c = cuts.get(key); if (c != null) return c;
    const [a, b] = i < j ? [i, j] : [j, i], k = f(a) / (f(a) - f(b)); c = n0 + add.length; cuts.set(key, c);
    add.push([a, b, k, 1, 0], [a, b, k, -1, 0], [a, b, k, 1, 1], [a, b, k, -1, 1]); return c;
  };
  for (let t = 0; t < idx.length; t += 3) {
    let T = [idx[t], idx[t + 1], idx[t + 2]]; const up = T.map((i) => f(i) >= 0), n = up.filter(Boolean).length;
    if (n === 0 || n === 3) { out.push(...T); continue; }
    const lone = up.indexOf(n === 1); T = [T[lone], T[(lone + 1) % 3], T[(lone + 2) % 3]]; // the corner alone on its side, first
    const s = n === 1 ? 0 : 1, o = 1 - s, [in0, in1, in2] = T.map(inMouth); // s: the lone corner's side of the cut
    if (!in0 || (!in1 && !in2)) { out.push(...T); continue; }
    if (!in1 || !in2) { // the cut ends in this triangle: it takes the cut's last point, else a hairline tears open beside it (the neighbour has that point, it has not)
      if (in1) { const a = cut(T[0], T[1]); out.push(T[0], a + s, T[2], a + o, T[1], T[2]); } else { const b = cut(T[0], T[2]); out.push(T[0], T[1], b + s, b + o, T[1], T[2]); }
      continue;
    }
    const a = cut(T[0], T[1]), b = cut(T[0], T[2]);
    out.push(T[0], a + s, b + s, a + o, T[1], T[2], a + o, T[2], b + o);
    out.push(a + 2, b + 2, b + 3, a + 2, b + 3, a + 3, a + 2, b + 3, b + 2, a + 2, a + 3, b + 3); // the gap, seen from both sides
  }
  const n = n0 + add.length, P = new Float32Array(n * 3), sides = new Int8Array(n), gap = new Float32Array(n); P.set(pos);
  add.forEach(([a, b, k, s, inside], i) => { for (let c = 0; c < 3; c++) P[(n0 + i) * 3 + c] = pos[a * 3 + c] + (pos[b * 3 + c] - pos[a * 3 + c]) * k; sides[n0 + i] = s; gap[n0 + i] = inside; });
  for (const [name, A] of Object.entries(g.attributes)) {
    const m = A.itemSize, arr = new A.array.constructor(n * m), skin = name.startsWith('skin');
    for (let i = 0; i < n0; i++) for (let c = 0; c < m; c++) arr[i * m + c] = A.isInterleavedBufferAttribute ? A.data.array[i * A.data.stride + A.offset + c] : A.array[i * m + c];
    add.forEach(([a, b, k], i) => { for (let c = 0; c < m; c++) { const x = arr[a * m + c], y = arr[b * m + c]; arr[(n0 + i) * m + c] = skin ? (k < 0.5 ? x : y) : x + (y - x) * k; } }); // the bones of the nearer end
    g.setAttribute(name, new BufferAttribute(arr, m, A.normalized)); // a file's own may share one array between them (interleaved)
  }
  g.setIndex(out);
  return { pos: P, sides, gap };
}

// A skinned model: the shapes as morph targets, the jaw turned in its shader before the skin (so it
// goes with the head), the mouth's inside dark where the lips part. Its places at rest are its world
// places (pos, from build-rigged.js meshWeights or the same way).
export function rigMesh(mesh, nose, face, pos, material = mesh.material) {
  const g = mesh.geometry, C = cutSeam(g, pos, nose, face); // the mesh gets new points: read its places from the result (pos)
  const R = faceRig(C.pos, nose, face, { sides: C.sides }), n = R.n, size = face.corner / 0.15;
  for (let i = 0; i < n; i++) if (C.sides[i]) R.inside[i] = Math.max(0, 1 - ((C.pos[i * 3] - nose[0] - face.cx) / face.corner) ** 2);
  const inv = mesh.matrixWorld.clone().invert(), e = inv.elements; // world -> the model's own units
  const local = (x, y, z) => [e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z];
  g.morphAttributes.position = SHAPES.map((k) => { const o = R.shapes[k], L = new Float32Array(n * 3); for (let i = 0; i < n; i++) L.set(local(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]), i * 3); return new BufferAttribute(L, 3); });
  g.morphTargetsRelative = true;
  g.setAttribute('aJaw', new BufferAttribute(R.jaw, 1)); g.setAttribute('aSide', new BufferAttribute(R.side, 1)); g.setAttribute('aInside', new BufferAttribute(R.inside, 1)); g.setAttribute('aGap', new BufferAttribute(C.gap, 1));
  // where each point lies on the mouth: sideways (1: a corner) and off the lips' line (its height, in a mouth 0.3 wide; 0 on the cut)
  const lip = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = C.pos[i * 3] - nose[0]; lip[i * 2] = (x - face.cx) / face.corner; lip[i * 2 + 1] = C.sides[i] ? 0 : (C.pos[i * 3 + 1] - nose[1] - seamAt(face, x)) / size; }
  g.setAttribute('aLip', new BufferAttribute(lip, 2));
  mesh.updateMorphTargets();
  // the hinge in the model's own units: a point and the axis (world x)
  const P = [nose[0], R.hinge[0], R.hinge[1]], hp = [e[0] * P[0] + e[4] * P[1] + e[8] * P[2] + e[12], e[1] * P[0] + e[5] * P[1] + e[9] * P[2] + e[13], e[2] * P[0] + e[6] * P[1] + e[10] * P[2] + e[14]];
  const ax = local(1, 0, 0), al = Math.hypot(...ax);
  const U = { uJawA: { value: 0 }, uOpen: { value: 0 }, uSoft: { value: 1 }, uClear: { value: 0 }, uSun: { value: 0.72 }, uFill: { value: 1.3 }, uBump: { value: 0.55 } }; // uClear 1 (studio.js): the face in soft light: no thrown shadow, less of the first lamp (uSun), more from all round (uFill), a flatter normal map (uBump)
  if (!g.attributes.aFace) g.setAttribute('aFace', new BufferAttribute(new Float32Array(n), 1));
  const f = (v) => v.map((x) => x.toFixed(6)).join(', ');
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    before?.call(material, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aJaw, aSide, aInside, aGap, aFace; attribute vec2 aLip; uniform float uJawA, uOpen; varying float vDrop, vInside, vGap, vFace; varying vec2 vLip;')
      .replace('#include <skinning_vertex>', `{ // the jaw: turned about its hinge (face-rig.js), before the skin
  float a = uJawA * aJaw; vec3 k = vec3(${f(ax.map((x) => x / al))}), q = transformed - vec3(${f(hp)});
  transformed = vec3(${f(hp)}) + q * cos(a) + cross(k, q) * sin(a) + k * dot(k, q) * (1.0 - cos(a));
  vDrop = aSide < 0.0 ? uOpen * aInside : 0.0; vInside = aInside; vGap = aGap; vLip = aLip; vFace = aFace; }
#include <skinning_vertex>`)
      .replace('#include <project_vertex>', `#include <project_vertex>
if (aGap > 0.5) { vec4 back = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - ${f([0.003 * size])}, 1.0); gl_Position.z = back.z / back.w * gl_Position.w; } // the strip lies a hair behind the lips, so its triangles never show through them`);
    // the paint is read inside each triangle only (centroid): a smoothed edge pixel reads past it else, and the border of a piece of the paint shows as a hairline
    for (const [k, part] of [['vertexShader', 'uv_pars_vertex'], ['fragmentShader', 'uv_pars_fragment']]) sh[k] = sh[k].replace(`#include <${part}>`, ShaderChunk[part].replace('varying vec2 vMapUv', 'centroid varying vec2 vMapUv'));
    // the strip between the lips (cutSeam) is the mouth's inside: dark, the upper teeth under the upper lip, in its shade; the lips' edges run softly into it (SOFT)
    // seen(): the mouth's own colours are as the eye sees them; drawn into a picture of light (glow.js, film.js) they must be light, else they shine
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOpen, uSoft, uClear, uSun, uFill, uBump; varying float vDrop, vInside, vGap, vFace; varying vec2 vLip;\nvec3 seen(vec3 c) { return linearToOutputTexel(vec4(0.5)).r > 0.6 ? c : pow(c, vec3(2.2)); }')
      .replace('#include <normal_fragment_maps>', ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * mix(1.0, uBump, uClear * vFace);'))
      .replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directional[^;]+);/, 'directLight.color *= mix( $1, 1.0, uClear * vFace );')
        .replace(/(RE_Direct\( directLight,[^;]+;\s+\}\s+#pragma unroll_loop_end\s+#endif\s+#if \( NUM_RECT)/, '#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= mix( 1.0, uSun, uClear * vFace );\n#endif\n$1')
        + '\n#if defined( RE_IndirectDiffuse )\nirradiance += uClear * vFace * uFill * mix( vec3( 0.16, 0.11, 0.15 ), vec3( 0.86, 0.91, 1.0 ), 0.5 + 0.5 * dot( normal, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) );\n#endif')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP // a shut mouth keeps most of its painted line
float lipNear = uSoft * mix(0.35, 1.0, smoothstep(0.0, ${f([SOFT.open * size])}, uOpen)) * (1.0 - smoothstep(1.0, 1.15, abs(vLip.x))) * (1.0 - smoothstep(${f([SOFT.from])}, ${f([SOFT.to])}, abs(vLip.y)));
if (vGap < 0.5 && lipNear > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * texture2D(map, vMapUv, ${f([SOFT.blur])}).rgb, lipNear);
#endif`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
if (vGap > 0.5) { float down = vDrop; // how far under the upper lip
  float tooth = (1.0 - smoothstep(${f([FACE.teethH * size * 0.8])}, ${f([FACE.teethH * size])}, down)) * smoothstep(0.12, 0.45, vInside);
  gl_FragColor.rgb = mix(seen(vec3(${f(FACE.dark)})), seen(vec3(${f(FACE.teeth)})) * (0.35 + 0.65 * smoothstep(0.0, ${f([FACE.teethH * size * 0.6])}, down)) * (0.45 + 0.55 * vInside), tooth); }
else { float edge = uSoft * smoothstep(0.0, ${f([SOFT.open * size])}, uOpen) * (1.0 - smoothstep(0.9, 1.05, abs(vLip.x))) * (1.0 - smoothstep(0.0, ${f([SOFT.edge])}, abs(vLip.y)));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, seen(vec3(${f(FACE.dark)})), edge * ${f([SOFT.dark])}); }`);
  };
  material.customProgramCacheKey = () => `face-rig-${mesh.uuid}`;
  material.needsUpdate = true;
  return {
    ...R, mesh, marks: face, pos: C.pos, gap: C.gap, uniforms: U,
    set(params = {}) {
      const w = weightsOf(params); for (let k = 0; k < w.length; k++) mesh.morphTargetInfluences[k] = w[k];
      U.uJawA.value = (params.jawOpen ?? 0) * FACE.jawAngle;
      U.uOpen.value = U.uJawA.value * FACE.hingeBack * size + (params.upperLipRaise ?? 0) * 0.03 * size; // the gap's height in the middle
    },
  };
}
