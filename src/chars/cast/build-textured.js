// A rigged character drawn textured as it is, with only Pointella's glowing dot
// highlights on top, no dot surface (docs/characters.md, "Textured"; Phex: "both
// texturized and our highlights. but no dot-face pixelation on the rest"). For a
// character whose entry in rigged.js names a texture file (`texture`).
//   The textured model is tied to the rigged model's skeleton vertex by vertex
//   (each vertex takes the bones of the nearest rigged vertex, bindToSkin) and
//   drawn as a three.js SkinnedMesh, so the graphics chip moves it; the highlight
//   dots along the clean mesh's sharp edges are moved on the CPU (skinDots).
//   buildTextured(scene, who, { step, jaw })
//     jaw   true: the chin and lower lip drop with uJaw.value, as the dots' jaw (the same
//           weights and drop: build-rigged.js meshWeights, render.js), for talking (the story scene)
//   frame: the size of this frame against build-rigged.js's (the dots'), for a camera set for those
//   returns { R, mesh, rest, mid, h, nose, frame, model, highlights, bound, count, update(), uJaw, jawVerts }
//     update(): after poseBones, moves the highlights
import * as THREE from 'three';
import { loadGlb, edgeLines } from '../sample.js';
import { bindToSkin, restOf, skinDots } from '../skin.js';
import { RIGGED, filesOf } from './rigged.js';
import { jawOf, meshWeights } from './build-rigged.js';

const DROP = 0.12; // the dots' jaw drop at uJaw 1 (render.js)

const S = 10; // world units: the model x10, front turned to +z (as build-rigged.js)
const place = (scene) => { const g = new THREE.Group(); g.add(scene); scene.rotation.y = -Math.PI / 2; g.scale.setScalar(S); g.updateMatrixWorld(true); return g; };
const fit = (g, onto) => {
  const a = new THREE.Box3().setFromObject(g), b = new THREE.Box3().setFromObject(onto), k = b.getSize(new THREE.Vector3()).y / a.getSize(new THREE.Vector3()).y;
  g.scale.multiplyScalar(k); g.position.add(b.getCenter(new THREE.Vector3()).sub(a.getCenter(new THREE.Vector3()).multiplyScalar(k))); g.updateMatrixWorld(true);
};

// Turn g (placed model `inner`) a quarter at a time round y and fit its box onto `onto`;
// keep the turn whose vertices lie nearest the rigged mesh's.
function turnOnto(g, inner, onto, mesh) {
  const rp = mesh.geometry.attributes.position, v = new THREE.Vector3(), pts = [];
  onto.updateMatrixWorld(true);
  for (let i = 0; i < rp.count; i += Math.max(1, Math.floor(rp.count / 3000))) pts.push(v.fromBufferAttribute(rp, i).applyMatrix4(mesh.matrixWorld).clone());
  let src = null; inner.traverse((o) => { if (o.isMesh && !src) src = o; });
  const sp = src.geometry.attributes.position, base = inner.rotation.y, scale0 = g.scale.clone(), pos0 = g.position.clone();
  let best = null;
  for (let k = 0; k < 4; k++) {
    inner.rotation.y = base + k * Math.PI / 2; g.scale.copy(scale0); g.position.copy(pos0); g.updateMatrixWorld(true); fit(g, onto);
    let sum = 0, n = 0;
    for (let i = 0; i < sp.count; i += Math.max(1, Math.floor(sp.count / 600))) {
      v.fromBufferAttribute(sp, i).applyMatrix4(src.matrixWorld);
      let m = Infinity; for (const p of pts) { const d = p.distanceToSquared(v); if (d < m) m = d; }
      sum += Math.sqrt(m); n++;
    }
    if (!best || sum / n < best.err) best = { k, err: sum / n };
  }
  inner.rotation.y = base + best.k * Math.PI / 2; g.scale.copy(scale0); g.position.copy(pos0); g.updateMatrixWorld(true); fit(g, onto);
  return best;
}

// the highlights: soft round glowing dots, added up, hidden behind the body (depth test)
export function highlightMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 400 }, uSize: { value: 0.05 } },
    vertexShader: `uniform float uScale, uSize; attribute vec3 aCol; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vCol = aCol;
        gl_PointSize = max(1.5, uSize * uScale / -mv.z); }`,
    fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard;
      vec3 c = vCol * exp(-d * 3.0); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`, // alpha by brightness: faint dots must not darken the sky
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export async function buildTextured(scene, who, { step = async () => {}, material = highlightMaterial(), jaw = false } = {}) {
  const R = RIGGED[who], f = filesOf(who);
  await step(0.05, `Downloading ${R.title}…`);
  let got = 0; const files = [loadGlb(f.texture), loadGlb(f.rigged), f.lines ? loadGlb(f.lines) : null, fetch(f.face).then((r) => r.json())];
  for (const p of files) Promise.resolve(p).then(() => { got++; step(0.05 + 0.45 * got / files.length, `Downloading ${R.title}… ${got} of ${files.length} files`); }, () => {});
  const [tex, rigged, lines, F] = await Promise.all(files);
  // the rigged model sets the frame; the textured one (exported from the website, maybe
  // turned another way) gets the quarter turn that lays it best onto the rigged one
  const RG = place(rigged); let mesh = null; rigged.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  const G = place(tex); turnOnto(G, tex, RG, mesh);
  // the face's nose (face.json) is in the high model's frame, where build-rigged.js works: the high
  // model x10, centred on its box (as the generator exports it). The textured model is the high one
  // textured (exported with another origin): carry the nose over from that box onto the textured
  // model's box as fitted here, and find its depth on the textured face
  const after = G.matrixWorld.clone(), s0 = G.scale.clone(), p0 = G.position.clone();
  G.scale.setScalar(S); G.position.set(0, 0, 0); G.updateMatrixWorld(true);
  const fitM = after.clone().multiply(G.matrixWorld.clone().invert());
  G.scale.copy(s0); G.position.copy(p0); G.updateMatrixWorld(true);
  const LG = lines ? place(lines) : RG; if (lines) fit(LG, RG);
  const box = new THREE.Box3().setFromObject(RG), top = box.max.y, h = top - box.min.y, head = (y) => top - y < h * 0.13;
  let src = null; tex.traverse((o) => { if (o.isMesh && !src) src = o; });
  const k = fitM.elements[0], C = new THREE.Box3().setFromObject(G).getCenter(new THREE.Vector3());
  const nose = [C.x + F.nose[0] * k, C.y + F.nose[1] * k, F.nose[2] != null ? C.z + F.nose[2] * k : null];
  if (nose[2] == null) { const rc = new THREE.Raycaster(); rc.set(new THREE.Vector3(nose[0], nose[1], 1e3), new THREE.Vector3(0, 0, -1)); nose[2] = rc.intersectObject(G, true)[0]?.point.z ?? 0; }

  await step(0.55, 'Tying the model to the skeleton…');
  // the textured model's vertices in world space, tied to the nearest rigged vertex
  const sg = src.geometry, P = sg.attributes.position, N = sg.attributes.normal, UV = sg.attributes.uv, n = P.count;
  const wp = new Float32Array(n * 3), wn = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(src.matrixWorld);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(src.matrixWorld); wp.set([v.x, v.y, v.z], i * 3);
    if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); wn.set([v.x, v.y, v.z], i * 3);
  }
  const tb = bindToSkin(mesh, wp, wn);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(tb.rest, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(tb.restDir, 3));
  if (UV) { const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = UV.getX(i); uv[i * 2 + 1] = UV.getY(i); } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  if (sg.index) geo.setIndex(Array.from(sg.index.array));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(tb.index, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(tb.weight, 4));
  const model = new THREE.SkinnedMesh(geo, src.material);
  model.position.copy(mesh.position); model.quaternion.copy(mesh.quaternion); model.scale.copy(mesh.scale);
  mesh.parent.add(model); model.bind(mesh.skeleton, mesh.bindMatrix); model.frustumCulled = false;
  mesh.visible = false; // the rigged model only lends its skeleton
  scene.add(RG);
  const uJaw = { value: 0 }; let jawVerts = 0;
  if (jaw) { // the chin and lower lip drop, in world space after the skin (as games/talk.html's plain model)
    const J = jawOf(F), W = meshWeights(model, nose, Object.fromEntries(Object.entries(J).map(([key, x]) => [key, x * k]))); // the jaw's box, in this frame's size
    jawVerts = W.jaw.filter((x) => x > 0).length;
    geo.setAttribute('aJaw', new THREE.BufferAttribute(W.jaw, 1));
    const m = src.material.clone();
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uJaw = uJaw;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aJaw; uniform float uJaw;')
        .replace('#include <project_vertex>', `vec4 jw = modelMatrix * vec4(transformed, 1.0); jw.y -= uJaw * ${(DROP * fitM.elements[0]).toFixed(4)} * aJaw;
vec4 mvPosition = viewMatrix * jw; gl_Position = projectionMatrix * mvPosition;`);
    };
    model.material = m;
  }

  await step(0.8, 'Drawing the highlight lines…');
  const E = edgeLines(LG, { angle: R.angle, minLen: R.minLen, smooth: 6, spacing: 0.04, line: (p) => (head(p[1]) ? null : [0.42, 0.75, 1]) });
  const bound = bindToSkin(mesh, E.pos, E.dir), count = bound.count;
  const hpos = new Float32Array(E.pos), hdir = new Float32Array(E.dir);
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.BufferAttribute(hpos, 3).setUsage(THREE.DynamicDrawUsage)); hg.setAttribute('aCol', new THREE.Float32BufferAttribute(E.col, 3));
  const highlights = new THREE.Points(hg, material); highlights.frustumCulled = false; scene.add(highlights);
  return {
    R, mesh, rest: restOf(mesh.skeleton.bones), mid: (box.min.y + box.max.y) / 2, h, nose, frame: fitM.elements[0], model, highlights, bound, count, textured: !!src.material?.map, uJaw, jawVerts,
    update() { skinDots(mesh, bound, hpos, hdir); hg.attributes.position.needsUpdate = true; },
    dispose() { scene.remove(RG); scene.remove(highlights); geo.dispose(); hg.dispose(); },
  };
}
