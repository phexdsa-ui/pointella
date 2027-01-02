// A rigged character drawn textured as it is, with only Pointella's glowing dot
// highlights on top, no dot surface (docs/characters.md, "Textured"; Phex: "both
// texturized and our highlights. but no dot-face pixelation on the rest"). For a
// character whose entry in rigged.js names a texture file (`texture`).
//   The textured model is tied to the rigged model's skeleton vertex by vertex
//   (each vertex takes the bones of the nearest rigged vertex, bindToSkin) and
//   drawn as a three.js SkinnedMesh, so the graphics chip moves it; so are the highlight
//   dots along the clean mesh's sharp edges (highlightMaterial's skin: up to 16 000 a
//   character, moving them on the CPU was nine tenths of Brawl's code time).
//   buildTextured(scene, who, { step, jaw })
//     jaw   true: the face moves: the engine's face rig on the model (src/chars/face-rig.js rigMesh,
//           the marks from rigged.js texFace), c.face.set(params) (the story scene, the talking frame)
//     small  true: its small model where it has one (rigged.js SMALL): many people at once, seen from some way off
//     bars   its buffers' changes (src/chars/bars.js) in place of those in gear/fits.js
//     look   another look of the character (rigged.js looks): its coat and hair are .worn (src/chars/worn.js), and update({ dt, gone, leg, move }) swings them
//     gentle ms: it is put together in pieces of about so many ms a frame, so the picture that is up keeps moving (slice.js); pieces: { longest, all } is filled in
//     bust   true: only head and shoulders are looked at, so what hangs from the waist down (`below` in rigged.js) stays away
//     phone  true: cloth and hair in their phone versions, where its look has them (rigged.js `phone`)
//     own    { R, files: { texture, rigged }, face: { nose: [x, y] } }: somebody who is not in rigged.js (a film's extras, src/story/concert/musicians.js)
//     plain  true: its picture stays readable, not packed (bake-paint.mjs reads its pixels)
//   frame: the size of this frame against build-rigged.js's (the dots'), for a camera set for those
//   returns { R, mesh, rest, mid, h, nose, lips (where they meet, x y z), frame, model, highlights, bound, count, update(), dotsNow(), face, jawVerts, setMarks(marks) }
//     setMarks: the face rigged again at other marks (the Face tool, while they are moved); a new c.face
//     update(): after poseBones, hands the highlights the skeleton as it stands
//     dotsNow(): where the highlights are now, world places, worked out on the CPU (tests, never per frame)
import * as THREE from 'three';
import { loadGlb, edging } from '../sample.js';
import { createSlices, inOne } from '../../engine/slice.js';
import { binding, restOf, skinDots, tidying } from '../skin.js';
import { addTwist, turnTwist } from '../twist.js';
import { lookOf, filesOf } from './rigged.js';
import { FITS } from '../gear/fits.js';
import { steadyFetch } from '../../res/steady.js';
import { meshWeights } from './build-rigged.js';
import { squeeze } from '../../engine/squeeze.js';
import { faceOf, rigMesh, smoothShade, splitFace } from '../face-rig.js';

const S = 10; // world units: the model x10, front turned to +z (as build-rigged.js)
const grow = (x, k) => (Array.isArray(x) ? x.map((v) => grow(v, k)) : x * k); // marks in another size
const place = (scene) => { const g = new THREE.Group(); g.add(scene); scene.rotation.y = -Math.PI / 2; g.scale.setScalar(S); g.updateMatrixWorld(true); return g; };
const fit = (g, onto) => {
  const a = new THREE.Box3().setFromObject(g), b = new THREE.Box3().setFromObject(onto), k = b.getSize(new THREE.Vector3()).y / a.getSize(new THREE.Vector3()).y;
  g.scale.multiplyScalar(k); g.position.add(b.getCenter(new THREE.Vector3()).sub(a.getCenter(new THREE.Vector3()).multiplyScalar(k))); g.updateMatrixWorld(true);
};

// Turn g (placed model `inner`) a quarter at a time round y and fit its box onto `onto`;
// keep the turn whose vertices lie nearest the rigged mesh's.
function* turnOnto(g, inner, onto, mesh) {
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
      if (!(n & 15)) yield;
      v.fromBufferAttribute(sp, i).applyMatrix4(src.matrixWorld);
      let m = Infinity; for (const p of pts) { const d = p.distanceToSquared(v); if (d < m) m = d; }
      sum += Math.sqrt(m); n++;
    }
    if (!best || sum / n < best.err) best = { k, err: sum / n };
  }
  inner.rotation.y = base + best.k * Math.PI / 2; g.scale.copy(scale0); g.position.copy(pos0); g.updateMatrixWorld(true); fit(g, onto);
  return best;
}

// what binding() gives, for a model that says itself which bones hold it: pos and dir in the world, names its bones
function tied(mesh, pos, dir, { skinIndex: J, skinWeight: W }, names) {
  mesh.updateMatrixWorld(true); const back = mesh.matrixWorld.clone().invert(), N = new THREE.Matrix3().setFromMatrix4(back), number = new Map(mesh.skeleton.bones.map((b, i) => [b.name, i])), to = names.map((x) => number.get(x) ?? 0), n = J.count, v = new THREE.Vector3();
  const o = { rest: new Float32Array(n * 3), restDir: new Float32Array(n * 3), index: new Uint16Array(n * 4), weight: new Float32Array(n * 4) };
  for (let i = 0; i < n; i++) { v.fromArray(pos, i * 3).applyMatrix4(back).toArray(o.rest, i * 3); v.fromArray(dir, i * 3).applyMatrix3(N).normalize().toArray(o.restDir, i * 3); let t = 0; for (let k = 0; k < 4; k++) t += W.getComponent(i, k); for (let k = 0; k < 4; k++) { o.index[i * 4 + k] = to[J.getComponent(i, k)]; o.weight[i * 4 + k] = W.getComponent(i, k) / (t || 1); } }
  return o;
}

// the highlights: soft round glowing dots, added up, hidden behind the body (depth test)
//   skin: the dots hang on a skeleton (attributes skinIndex, skinWeight; places in the skinned mesh's bind frame):
//         uBones its bone texture, uBind the mesh's bind matrix, uPlace from there back into the world. The same sum as skinDots
export function highlightMaterial({ skin = false } = {}) {
  return new THREE.ShaderMaterial({
    defines: skin ? { SKIN: '' } : {},
    uniforms: { uScale: { value: 400 }, uSize: { value: 0.05 }, ...(skin && { uBones: { value: null }, uBind: { value: new THREE.Matrix4() }, uPlace: { value: new THREE.Matrix4() } }) },
    vertexShader: `uniform float uScale, uSize; attribute vec3 aCol; varying vec3 vCol;
      #ifdef SKIN
      uniform highp sampler2D uBones; uniform mat4 uBind, uPlace; attribute vec4 skinIndex, skinWeight;
      mat4 bone(float i) { int w = textureSize(uBones, 0).x, j = int(i) * 4, x = j % w, y = j / w;
        return mat4(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x + 1, y), 0), texelFetch(uBones, ivec2(x + 2, y), 0), texelFetch(uBones, ivec2(x + 3, y), 0)); }
      #endif
      void main() { vec4 at = vec4(position, 1.0);
        #ifdef SKIN
        at = uBind * at;
        at = uPlace * (bone(skinIndex.x) * at * skinWeight.x + bone(skinIndex.y) * at * skinWeight.y + bone(skinIndex.z) * at * skinWeight.z + bone(skinIndex.w) * at * skinWeight.w);
        at.w = 1.0;
        #endif
        vec4 mv = modelViewMatrix * at; gl_Position = projectionMatrix * mv; vCol = aCol;
        gl_PointSize = max(1.5, uSize * uScale / -mv.z); }`,
    fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard;
      vec3 c = vCol * exp(-d * 3.0); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`, // alpha by brightness: faint dots must not darken the sky
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export async function buildTextured(scene, who, { step = async () => {}, material = highlightMaterial({ skin: true }), jaw = false, plain = false, small = false, look = null, gentle = 0, pieces = null, bars = null, bust = false, phone = false, own = null } = {}) {
  const R = own?.R ?? lookOf(who, look), f = own?.files ?? filesOf(who, undefined, look); if (phone && f.phone) f.worn = f.phone; const tiny = small && f.small; if (tiny && look) f.worn = null; /* its clothes are in the small model */ if (bust && f.worn && R.below) f.worn = f.worn.filter((x) => !R.below.some((b) => x.endsWith(`/${b}`)));
  const work = gentle ? createSlices(gentle, pieces) : async (w) => inOne(w);
  await step(0.05, `Downloading ${R.title}…`);
  let got = 0; const files = [loadGlb(tiny ? f.small : f.texture), loadGlb(f.rigged), f.lines ? loadGlb(f.lines) : null, own ? own.face : steadyFetch(f.face).then((r) => r.json())];
  for (const p of files) Promise.resolve(p).then(() => { got++; step(0.05 + 0.45 * got / files.length, `Downloading ${R.title}… ${got} of ${files.length} files`); }, () => {});
  const [tex, rigged, lines, F] = await Promise.all(files); if (!plain) await squeeze(tex); // before anything copies its material
  // the rigged model sets the frame; the textured one (exported from the website, maybe
  // turned another way) gets the quarter turn that lays it best onto the rigged one
  const RG = place(rigged); let mesh = null; rigged.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; }); const tidied = await work(tidying(mesh)); if (R.twist) addTwist(mesh);
  const G = place(tex), set = tex.userData.bones ? tex.userData : null; // a small model with its clothes on (bake-small.mjs) stands in its place already and brings its own ties
  if (set) { tex.rotation.y = 0; G.scale.setScalar(1); G.updateMatrixWorld(true); } else await work(turnOnto(G, tex, RG, mesh));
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
  const k = set?.frame ?? fitM.elements[0], C = set ? new THREE.Vector3(...set.mid) : new THREE.Box3().setFromObject(G).getCenter(new THREE.Vector3());
  const nose = [C.x + F.nose[0] * k, C.y + F.nose[1] * k, F.nose[2] != null ? C.z + F.nose[2] * k : null];
  const rc = new THREE.Raycaster(), depth = (x, y) => { rc.set(new THREE.Vector3(x, y, 1e3), new THREE.Vector3(0, 0, -1)); return rc.intersectObject(G, true)[0]?.point.z ?? 0; }; nose[2] ??= depth(nose[0], nose[1]);
  // the marks of the face, measured on this model (texFace), else the face lines' in this frame's size
  const marksNow = () => (R.texFace ? faceOf(F, R.texFace) : Object.fromEntries(Object.entries(faceOf(F)).map(([key, x]) => [key, grow(x, k)])));

  const lipY = nose[1] + (F.lip ?? marksNow().seam), lips = [nose[0], lipY, depth(nose[0], lipY)];
  await step(0.55, 'Tying the model to the skeleton…');
  // the textured model's vertices in world space, tied to the nearest rigged vertex
  const sg = src.geometry, P = sg.attributes.position, N = sg.attributes.normal, UV = sg.attributes.uv, n = P.count;
  const wp = new Float32Array(n * 3), wn = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(src.matrixWorld);
  await work((function* () { for (let i = 0; i < n; i++) {
    if (!(i & 511)) yield;
    v.fromBufferAttribute(P, i).applyMatrix4(src.matrixWorld); wp.set([v.x, v.y, v.z], i * 3);
    if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); wn.set([v.x, v.y, v.z], i * 3);
  } })());
  const tb = set ? tied(mesh, wp, wn, sg.attributes, set.bones) : await work(binding(mesh, wp, wn, (R.soft ?? 0) / mesh.matrixWorld.getMaxScaleOnAxis()));
  if (sg.attributes._tuck) (await import('../worn.js')).tuckIn(tb.rest, sg.attributes._tuck, mesh);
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
  let face = null, faceMesh = null, jawVerts = 0; const whole = geo.index;
  if (jaw) setMarks(marksNow()); // the face rig
  function setMarks(marks) { // the face taken out of the model and rigged at these marks, in place of the one before
    if (faceMesh) { faceMesh.mesh.removeFromParent(); faceMesh.mesh.geometry.dispose(); faceMesh.mesh.material.dispose(); }
    geo.setIndex(whole);
    faceMesh = splitFace(model, meshWeights(model).pos, nose, marks, src.material.clone());
    smoothShade(faceMesh.mesh, faceMesh.pos, nose, marks);
    face = rigMesh(faceMesh.mesh, nose, marks, faceMesh.pos, faceMesh.mesh.material);
    jawVerts = face.jaw.filter((x) => x > 0).length;
    return face;
  }

  await step(0.8, 'Drawing the highlight lines…');
  const E = await work(edging(LG, { angle: R.angle, minLen: R.minLen, smooth: 6, spacing: 0.04, line: (p) => (head(p[1]) ? null : [0.42, 0.75, 1]) }));
  const bound = await work(binding(mesh, E.pos, E.dir)), count = bound.count;
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.BufferAttribute(bound.rest, 3)); hg.setAttribute('skinIndex', new THREE.BufferAttribute(bound.index, 4)); hg.setAttribute('skinWeight', new THREE.BufferAttribute(bound.weight, 4)); hg.setAttribute('aCol', new THREE.Float32BufferAttribute(E.col, 3));
  const highlights = new THREE.Points(hg, material); highlights.frustumCulled = false; scene.add(highlights);
  let worn = null;
  function update(air = null) {
    const sk = mesh.skeleton, u = material.uniforms; if (!sk.boneTexture) sk.computeBoneTexture();
    turnTwist(mesh); if (worn && air) worn.step(air.dt, { wind: worn.wind(air) }); sk.update(); u.uBones.value = sk.boneTexture; u.uBind.value.copy(mesh.bindMatrix); u.uPlace.value.multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse);
  }
  const rest = restOf(mesh.skeleton.bones), made = { model, mesh };
  if (f.worn) { await step(0.9, 'Putting on the coat…'); worn = await (await import('../worn.js')).wear(made, f.worn, { pack: !plain, floor: box.min.y, room: f.arms ?? true, body: f.bars, bars: bars ?? FITS[who]?.bars }); }
  update();
  return {
    who, R, mesh, rest, worn, mid: (box.min.y + box.max.y) / 2, h, nose, lips, frame: k, model, highlights, bound, count, textured: !!src.material?.map, tidied, get face() { return face; }, get jawVerts() { return jawVerts; }, setMarks,
    update, dotsNow() { const pos = new Float32Array(count * 3); skinDots(mesh, bound, pos, new Float32Array(count * 3)); return pos; },
    dispose() { worn?.dispose(); scene.remove(RG); scene.remove(highlights); geo.dispose(); faceMesh?.mesh.geometry.dispose(); hg.dispose(); },
  };
}
