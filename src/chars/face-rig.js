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
// params: { jawOpen, smile, mouthWide, mouthRound, lipPress, upperLipRaise, browRaise, browInnerUp, browFurrow }
import { buildJaw, JAW as ENGINE_JAW } from '../face/rig/jaw.js';
import { buildMouth } from '../face/rig/deformers/mouth.js';
import { buildBrows } from '../face/rig/deformers/brows.js';
import { LAYOUT, FEATURE_ID } from '../face/regions.js';

export const FACE = {
  jawAngle: 0.3,  // radians at jawOpen 1 (the dot face: 0.38; less on these longer faces, a choice)
  chin: -0.4,     // the chin's bottom under the nose when the face lines do not say (x10 models)
  hingeBack: 0.8, // the jaw's hinge this far behind the nose, for a mouth 0.3 wide
  dark: [0.09, 0.02, 0.03], // the inside of the mouth where the lips part (meshes)
  gain: 1.6,      // the shapes stronger than on the dot face, so a mood reads in a small frame (a choice)
};
export const SHAPES = ['smileUp', 'smileDown', 'mouthWide', 'mouthRound', 'lipPress', 'upperLipRaise', 'browRaise', 'browInnerUp', 'browFurrow'];
// a parameter set's weight for each shape (smile is one parameter, two shapes)
export const weightsOf = (p) => [Math.max(0, p.smile ?? 0), Math.max(0, -(p.smile ?? 0)), p.mouthWide ?? 0, p.mouthRound ?? 0, Math.max(0, (p.lipPress ?? 0) * (1 - Math.min(1, (p.jawOpen ?? 0) / 0.4))), p.upperLipRaise ?? 0, p.browRaise ?? 0, p.browInnerUp ?? 0, p.browFurrow ?? 0].map((w) => w * FACE.gain);

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// A character's marks, under its nose (x10 model units): seam (the lips meet, middle), corner (half
// the mouth's width), chin (its bottom), eye (the irises' height), brow, cx (the mouth's middle off the
// nose sideways); a face lines file may add jawWidth (how far out the jaw reaches) and chinFade (how far
// under the chin it fades out, 0.04) and depth (how far behind the nose tip the face goes, 0.32; a
// muzzle's mouth sits far behind its nose). From the face lines file (face.json: the mouth line is the second lowest line, the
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
  return { ...out, ...(F?.marks ?? {}), ...given }; // a face lines file may set marks itself (its chin, measured)
}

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
export function faceRig(pos, nose, face, { kind = null } = {}) {
  const n = pos.length / 3, H = heights(face), su = LAYOUT.mouth.corner[0] / face.corner, size = face.corner / 0.15;
  const jawRig = buildJaw(), mouth = buildMouth(), brows = buildBrows(), fns = { ...mouth, ...brows };
  const jaw = new Float32Array(n), side = new Float32Array(n), inside = new Float32Array(n), shapes = Object.fromEntries(SHAPES.map((k) => [k, new Float32Array(n * 3)]));
  const dot = { u: 0, v: 0, feature: FEATURE_ID.skin, curve: false }, shift = { du: 0, dv: 0, dh: 0 };
  const cu = LAYOUT.mouth.corner[0];
  for (let i = 0; i < n; i++) {
    const dx = pos[i * 3] - nose[0] - face.cx, dy = pos[i * 3 + 1] - nose[1], dz = pos[i * 3 + 2] - nose[2];
    side[i] = dy >= face.seam ? 1 : -1;
    // the face's front only: not the neck, the collar, the ears or the hair behind
    const deep = face.depth ?? 0.32, front = 1 - sm(deep + 1.1 * dx * dx, deep + 0.1 + 1.1 * dx * dx, -dz); // depth: how far behind the nose the face goes (a muzzle: further)
    if (front <= 0 || dy < face.chin - (face.chinFade ?? 0.04) || dy > face.brow + 0.35 * size || Math.abs(dx) > 0.6 * size) continue;
    dot.u = dx * su; dot.v = H.v(dy);
    // the face lines' dots: the lip seam's line stays with the upper lip, the brows' lines are brows
    dot.feature = FEATURE_ID.skin; dot.curve = false;
    if (kind && kind[i * 2] === 2) {
      if (Math.abs(dy - face.seam) < 0.012 * size) { dot.feature = FEATURE_ID.upperLipSeam; side[i] = 1; dot.curve = true; }
      else if (dy > face.eye + 0.03 * size) { dot.feature = FEATURE_ID.browR; dot.curve = true; }
    }
    jaw[i] = jawRig.weight(dot) * front * sm(face.chin - (face.chinFade ?? 0.04), face.chin - (face.chinFade ?? 0.04) + 0.04, dy) * (1 - sm(face.jawWidth ?? 0.45 * size, (face.jawWidth ?? 0.45 * size) + 0.15 * size, Math.abs(dx))); // jawWidth: a face with hair hanging beside it keeps the jaw narrower
    if (Math.abs(dot.u) < cu) inside[i] = (1 - (dot.u / cu) ** 2) * (1 - sm(0.04 * size, 0.09 * size, Math.abs(dy - face.seam))) * front;
    const dvdy = H.dvdy(dy);
    for (const k of SHAPES) {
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

// A skinned model: the shapes as morph targets, the jaw turned in its shader before the skin (so it
// goes with the head), the mouth's inside dark where the lips part. Its places at rest are its world
// places (pos, from build-rigged.js meshWeights or the same way).
export function rigMesh(mesh, nose, face, pos, material = mesh.material) {
  const R = faceRig(pos, nose, face), g = mesh.geometry, n = R.n;
  const inv = mesh.matrixWorld.clone().invert(), e = inv.elements; // world -> the model's own units
  const local = (x, y, z) => [e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z];
  g.morphAttributes.position = SHAPES.map((k) => { const o = R.shapes[k], L = new Float32Array(n * 3); for (let i = 0; i < n; i++) L.set(local(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]), i * 3); return new mesh.geometry.attributes.position.constructor(L, 3); });
  g.morphTargetsRelative = true;
  const Attr = g.attributes.position.constructor;
  g.setAttribute('aJaw', new Attr(R.jaw, 1)); g.setAttribute('aSide', new Attr(R.side, 1)); g.setAttribute('aInside', new Attr(R.inside, 1));
  mesh.updateMorphTargets();
  // the hinge in the model's own units: a point and the axis (world x)
  const P = [nose[0], R.hinge[0], R.hinge[1]], hp = [e[0] * P[0] + e[4] * P[1] + e[8] * P[2] + e[12], e[1] * P[0] + e[5] * P[1] + e[9] * P[2] + e[13], e[2] * P[0] + e[6] * P[1] + e[10] * P[2] + e[14]];
  const ax = local(1, 0, 0), al = Math.hypot(...ax);
  const U = { uJawA: { value: 0 }, uOpen: { value: 0 } };
  const f = (v) => v.map((x) => x.toFixed(6)).join(', ');
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    before?.call(material, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aJaw, aSide, aInside; uniform float uJawA; varying float vSide, vInside;')
      .replace('#include <skinning_vertex>', `{ // the jaw: turned about its hinge (face-rig.js), before the skin
  float a = uJawA * aJaw; vec3 k = vec3(${f(ax.map((x) => x / al))}), q = transformed - vec3(${f(hp)});
  transformed = vec3(${f(hp)}) + q * cos(a) + cross(k, q) * sin(a) + k * dot(k, q) * (1.0 - cos(a));
  vSide = aSide; vInside = aInside; }
#include <skinning_vertex>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOpen; varying float vSide, vInside;')
// every triangle that spans the seam (one corner above, one below) is the gap: all of it dark, not the lips' texture stretched across
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(${f(FACE.dark)}), clamp(vInside * 2.5, 0.0, 1.0) * (1.0 - step(0.995, abs(vSide))) * clamp(uOpen * 6.0, 0.0, 1.0));`);
  };
  material.customProgramCacheKey = () => `face-rig-${mesh.uuid}`;
  material.needsUpdate = true;
  return {
    ...R, uniforms: U,
    set(params = {}) {
      const w = weightsOf(params); for (let k = 0; k < w.length; k++) mesh.morphTargetInfluences[k] = w[k];
      U.uJawA.value = (params.jawOpen ?? 0) * FACE.jawAngle;
      U.uOpen.value = (params.jawOpen ?? 0) + (params.mouthRound ?? 0) * 0.15;
    },
  };
}
