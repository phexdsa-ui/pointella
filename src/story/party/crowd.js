// The dancing crowd of the New Year party (docs/new-year-film.md): the characters' small models, many of each in one drawing. Their dances are worked out once
// and kept in a picture (a row a moment, four dots a bone); the graphics chip bends everybody by it, each at a place of their own in the dance.
//   const C = await createCrowd(scene, spots, { disco, light, step })     disco: whose light falls on them (disco.js), light: for a phone, simpler bodies and every other one in the floor's mirror     spots: [{ p: [x, y, z], yaw, who, dance, late, size, hue, hat, stick }]
//        who: one of KINDS, dance: one of DANCES, late: beats behind the others, hue: the clothes' colour turned (radians), hat, stick: a colour or null
//     .bend(three)     once a picture, after show(): everybody's bones at this moment are worked out by the graphics chip and kept in a small picture, a row a guest. All who are drawn after it, the floor's mirror too, take them from there
//     .sort(cam, mirrored)     before each drawing: who is in the picture, and who so near that all of the model is needed
//     .show(beat, { rise, open, light })     beat: where in the dance; rise 0 to 1: from their dance to a cheer with both arms up; light: colours that fall on them { key, side, back } as [r, g, b]
//     .mesh        a group: hide it when nobody is there      .places (who stands where)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadGlb } from '../../chars/sample.js';
import { buildTextured } from '../../chars/cast/build-textured.js';
import { partyLook } from '../../chars/cast/rigged.js';
import { createActor, poseAt, clip, mixPose } from '../../chars/moves/play.js';
import { loadMore } from '../../chars/moves/load-more.js';
import { SIZES } from '../fight.js';
import { SPOTS } from './disco.js';

export const KINDS = ['captain', 'mechanic', 'raider', 'delinda', 'punk-man', 'punk-woman', 'polar-bear', 'doge', 'echo', 'viktor', 'rivet'];
// a dance: the move, and how many beats one round of it takes at the party's 120 a minute (near its own speed, so that its steps fall on the beat)
export const DANCES = { hipHop: 8, salsa2: 8, soulSpin: 8, joy: 4, jacks: 4, twist: 16, maraschino: 8, salsa: 24, snake: 32, hipHop2: 28, disco: 16, wild: 10, hiphop: 8, waving: 8, jump: 16 }, SOLO = { flare: 4, moonwalk: 8, swingDance: 16 }; // SOLO: for the stars only
export const CHEER = 'jacks';
const ROUND = 32, PER = 6, ROWS = ROUND * PER; // beats that are kept of each dance, pictures a beat
export const danceAt = (name, beat) => { const c = clip(name), n = DANCES[name] ?? SOLO[name], p = poseAt(name, ((((beat % n) + n) % n) / n) * c.secs * 0.9999); p.hip[0] *= 0.6; p.hip[2] *= 0.6; return p; };

const NEAR = 40, LENS = 19; // so near a guest is drawn whole; nobody stands nearer than LENS to the camera
// A bone is three dots (the rows of its matrix; the fourth is always 0 0 0 1). First step, once a picture: a guest's bones between two moments of the dance, and on the way to the cheer.
// Second, for each corner: its four bones out of that. It was done for each corner, 64 looks into the big picture of the dances for one of a million corners; now it is 12 into a small one
const BONES_VS = `uniform float uAll; attribute vec4 aWho; flat varying vec4 vWho; void main() { vWho = aWho; gl_Position = vec4(position.x, (aWho.x + position.y) / uAll * 2.0 - 1.0, 0.0, 1.0); }`;
const BONES_FS = `uniform highp sampler2D uMoves; uniform float uBeat, uRows, uRise; flat varying vec4 vWho;
  vec4 dance(int x, float d, float beat) { float r = mod(beat, ${ROUND}.0) * ${PER}.0, a = floor(r), b = mod(a + 1.0, ${ROWS}.0); return mix(texelFetch(uMoves, ivec2(x, int(d * ${ROWS}.0 + a)), 0), texelFetch(uMoves, ivec2(x, int(d * ${ROWS}.0 + b)), 0), r - a); }
  void main() { int x = int(gl_FragCoord.x); if (x >= textureSize(uMoves, 0).x) discard; float up = clamp(uRise * 1.5 - fract(vWho.z * 3.7) * 0.5, 0.0, 1.0); vec4 m = dance(x, vWho.y, uBeat - vWho.z); if (up > 0.0) m = mix(m, dance(x, uRows - 1.0, uBeat - floor(vWho.z) * 0.5), up); gl_FragColor = m; }`;
const VS = `uniform highp sampler2D uBones; uniform vec3 uOpen; uniform mat4 uBind; attribute vec4 skinIndex, skinWeight; attribute vec4 aAt; attribute vec3 aHow, aTint; varying vec2 vUv; varying vec3 vN, vW, vT; varying float vHue;
  vec4 row(int k) { int y = int(aHow.x); return texelFetch(uBones, ivec2(int(skinIndex.x) * 3 + k, y), 0) * skinWeight.x + texelFetch(uBones, ivec2(int(skinIndex.y) * 3 + k, y), 0) * skinWeight.y + texelFetch(uBones, ivec2(int(skinIndex.z) * 3 + k, y), 0) * skinWeight.z + texelFetch(uBones, ivec2(int(skinIndex.w) * 3 + k, y), 0) * skinWeight.w; }
  void main() { vec4 a = row(0), b = row(1), d = row(2), o = uBind * vec4(position, 1.0); vec3 q = vec3(dot(a, o), dot(b, o), dot(d, o)), n = mat3(uBind) * normal;
    float c = cos(aAt.w), s = sin(aAt.w); mat3 T = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); float room = step(uOpen.z, distance(aAt.xz, uOpen.xy)) * max(step(${LENS}.0, distance(aAt.xz, cameraPosition.xz)), step(34.0, abs(cameraPosition.y))); vec3 w = T * (q * aHow.y * room) + aAt.xyz; // nobody in front of the lens, nor in the circle kept open
    vN = T * vec3(dot(a.xyz, n), dot(b.xyz, n), dot(d.xyz, n)); vW = w; vUv = uv; vHue = aHow.z; vT = aTint; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`;
const LIGHT = `uniform vec3 uKey, uSide, uBack, uAir; vec3 lit(vec3 c, vec3 n, vec3 w) { vec3 e = normalize(cameraPosition - w); n = normalize(n); float r = pow(1.0 - max(0.0, dot(n, e)), 2.5);
    return c * 1.7 * (uAir + uKey * max(0.0, dot(n, normalize(vec3(-0.3, 0.75, 0.6)))) + uSide * max(0.0, dot(n, normalize(vec3(0.9, 0.35, 0.2)))) + uBack * max(0.0, dot(n, normalize(vec3(-0.2, 0.4, -0.9))))) + r * (uBack * max(0.0, n.y * 0.5 + 0.6) * 0.22 + uSide * max(0.0, n.x) * 0.2); }`;
const FS = `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vN, vW, vT; varying float vHue; ${LIGHT} ${SPOTS}
  void main() { vec3 c = pow(texture2D(uMap, vUv).rgb, vec3(2.2)); float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), skin = smoothstep(0.02, 0.1, c.r - c.b) * smoothstep(0.03, 0.15, c.r); vec3 k = vec3(0.57735); float a = vHue * (1.0 - skin); c = c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a)); c = max(c, 0.0); float l = dot(c, vec3(0.33)); c = mix(c, vT * (0.03 + l * 1.5), 0.5 * (1.0 - skin) * step(0.001, vT.r + vT.g + vT.b)); gl_FragColor = vec4(lit(c, vN, vW) + (c * 1.5 + 0.015) * spots(vW, normalize(vN)), 1.0); }`;
const PLAIN = `varying vec3 vN, vW, vT; varying vec2 vUv; varying float vHue; ${LIGHT} void main() { gl_FragColor = vec4(vUv.x > 1.5 ? vT * 3.4 : lit(fract(vUv.y * 3.0 + vUv.x) < 0.5 ? vT : vec3(0.9), vN, vW) + vT * 0.06, 1.0); }`;

// a far lighter body for whoever stands further off: corners that lie close together become one, and what falls flat is left out
export function thin(geo, parts = 34) {
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index, box = new THREE.Box3().setFromBufferAttribute(P), size = box.getSize(new THREE.Vector3()), cell = Math.max(size.x, size.y, size.z) / parts, at = new Map(), spot = new Map(), first = [], place = [], own = new Uint32Array(P.count);
  for (let i = 0; i < P.count; i++) { const c = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)}`, k = `${c},${Math.floor(U.getX(i) * 6)},${Math.floor(U.getY(i) * 6)}`; if (!spot.has(c)) spot.set(c, i); let n = at.get(k); if (n === undefined) { n = first.length; at.set(k, n); first.push(i); place.push(spot.get(c)); } own[i] = n; } // the picture has seams: two corners there, but at one place, or there would be holes
  const g = new THREE.BufferGeometry(), idx = [], n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => own[I ? I.getX(i + k) : i + k]); if (place[a] !== place[b] && place[b] !== place[c] && place[a] !== place[c]) idx.push(a, b, c); }
  for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) { const A = geo.attributes[k], out = new Float32Array(first.length * A.itemSize); (k === 'uv' ? first : place).forEach((v, j) => { for (let c = 0; c < A.itemSize; c++) out[j * A.itemSize + c] = A.getComponent(v, c); }); g.setAttribute(k, new THREE.BufferAttribute(out, A.itemSize)); }
  g.setIndex(idx); return g;
}

// where a hat sits: its rim's middle and how wide, from the head's own corners (those the head's bone moves alone) at rest
function crown(geo, bind, head) {
  const P = geo.attributes.position, I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, L = [], v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === head) w += W.getComponent(i, k); if (w > 0.7) L.push(v.fromBufferAttribute(P, i).applyMatrix4(bind).toArray()); }
  const part = (list, k, q) => list.map((p) => p[k]).sort((a, b) => a - b)[Math.floor((list.length - 1) * q)], top = part(L, 1, 0.995), low = part(L, 1, 0.02), cap = L.filter((p) => p[1] > top - (top - low) * 0.4), x = (part(cap, 0, 0.05) + part(cap, 0, 0.95)) / 2, z = (part(cap, 2, 0.05) + part(cap, 2, 0.95)) / 2, wide = (part(cap, 0, 0.95) - part(cap, 0, 0.05)) / 2;
  const y = part(L.filter((p) => Math.hypot(p[0] - x, p[2] - z) < wide * 0.5 && p[1] > (top + low) / 2), 1, 0.9); return { x, y: y - (top - low) * 0.12, z, r: wide * 1.05, top, low };
}

export async function createCrowd(scene, spots, { disco, light = false, step = async () => {} } = {}) {
  await loadMore(); const mesh = new THREE.Group(), uni = { uBeat: { value: 0 }, uRise: { value: 0 }, uOpen: { value: new THREE.Vector3(0, 9, 0) }, uKey: { value: new THREE.Vector3(1, 1, 1) }, uSide: { value: new THREE.Vector3() }, uBack: { value: new THREE.Vector3() }, uAir: { value: new THREE.Vector3(0.1, 0.1, 0.16) }, ...disco.uniforms }; scene.add(mesh);
  const groups = [], crowns = [], v = new THREE.Vector3(), near = light ? 26 : NEAR;
  const kinds = [...new Set(spots.map((s) => s.who))]; let done = 0, wide = 0, seat = 0; spots = spots.map((s) => ({ ...s }));
  const turning = new THREE.Scene(), flat = new THREE.Camera(), bones = new THREE.WebGLRenderTarget(1, Math.max(1, spots.length), { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }), uBones = { value: bones.texture };
  for (const who of kinds) {
    const mine = spots.filter((s) => s.who === who), dances = [...new Set(mine.map((s) => s.dance)), CHEER], home = new THREE.Group(), look = partyLook(who), c = await buildTextured(home, who, { small: true, look }), actor = createActor(c), sk = c.model.skeleton, B = sk.bones.length, rows = dances.length * ROWS, data = new Float32Array(rows * B * 12), m = new THREE.Matrix4();
    // the bones' own matrices, in the character's space with the feet on 0
    dances.forEach((d, i) => { for (let r = 0; r < ROWS; r++) { const p = danceAt(d, r / PER), soon = r > ROWS - PER ? (r - (ROWS - PER)) / PER : 0; actor.apply(soon ? mixPose(p, danceAt(d, r / PER - ROUND), soon) : p, { fist: 0.35 }); for (let b = 0; b < B; b++) { m.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]); m.elements[13] -= actor.floor * m.elements[15]; const e = m.elements, o = ((i * ROWS + r) * B + b) * 12; for (let k = 0; k < 12; k++) data[o + k] = e[(k >> 2) + (k & 3) * 4]; } } });
    const tex = new THREE.DataTexture(data, B * 3, rows, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; const src = c.model.geometry, map = c.model.material.map;
    { // one line of the small picture for each of them
      wide = Math.max(wide, B * 3); const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setAttribute('aWho', new THREE.InstancedBufferAttribute(new Float32Array(mine.flatMap((s) => [s.row = seat++, dances.indexOf(s.dance), s.late ?? 0, 0])), 4)); q.instanceCount = mine.length;
      const o = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { uMoves: { value: tex }, uRows: { value: dances.length }, uAll: { value: spots.length }, uBeat: uni.uBeat, uRise: uni.uRise }, vertexShader: BONES_VS, fragmentShader: BONES_FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending })); o.frustumCulled = false; turning.add(o); }
    const uniforms = { ...uni, uBones, uMap: { value: map }, uBind: { value: c.model.bindMatrix.clone() } };
    const put = (geo, list, fragmentShader, part = 'worn') => { const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, geo.getAttribute(k)); g.setIndex(geo.index); g.instanceCount = 0;
      const all = [], A = (k, n, f) => { const data = new Float32Array(list.flatMap(f)), b = new THREE.InstancedBufferAttribute(data.slice(), n); g.setAttribute(k, b); all.push({ data, b, n }); }; A('aAt', 4, (s) => [...s.p, s.yaw]); A('aHow', 3, (s) => [s.row, (s.size ?? 1) * (SIZES[who] ?? 0.96), s.hue ?? 0]); A('aTint', 3, (s) => s.tint ?? [0, 0, 0]);
      const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, side: fragmentShader === FS ? c.model.material.side /* a coat without an inside of its own shows both */ : THREE.DoubleSide })); o.frustumCulled = false; o.userData = { who, look, part }; mesh.add(o); groups.push({ g, o, all, list, part }); return o; };
    put(src, mine, FS, 'whole'); put(thin(src, light ? 22 : 34), mine, FS, 'light');
    // what they wear for the night: party hats on the head, sticks that glow in the hands. Tied to one bone each, in the place they have at rest
    const inv = c.model.bindMatrix.clone().invert(), number = (n) => sk.bones.findIndex((b) => b.name === n), tied = (geo, bone, at, turn = null, glow = false) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (turn) g.applyMatrix4(turn); g.translate(...at); g.applyMatrix4(inv); const n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : number(bone))), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4)); if (glow) for (let i = 0; i < n; i++) g.attributes.uv.setXY(i, 2, 0); return g; };
    // the places at rest are taken from the skeleton's own binding, where the body's corners are too: the model stands a little beside its bones as it is put up, and hats floated beside the heads (Phex: "the hats are still total off")
    const at = (n) => new THREE.Vector3().setFromMatrixPosition(m.copy(sk.boneInverses[number(n)]).invert()), hats = mine.filter((s) => s.hat).map((s) => ({ ...s, tint: s.hat })), sticks = mine.filter((s) => s.stick).map((s) => ({ ...s, tint: s.stick }));
    if (hats.length) { const H = crown(src, c.model.bindMatrix, number('Head')), lean = new THREE.Matrix4().makeRotationZ(-0.1).scale(v.set(H.r / 0.115, H.r / 0.115, H.r / 0.115)), up = (y) => [H.x + y * 0.1, H.y + y, H.z]; put(mergeGeometries([tied(new THREE.ConeGeometry(0.115, 0.31, 14, 1, true), 'Head', up(0.155 * H.r / 0.115), lean), tied(new THREE.IcosahedronGeometry(0.042, 1), 'Head', up(0.32 * H.r / 0.115), lean, true)]), hats, PLAIN); crowns.push({ who, ...H }); }
    if (sticks.length) put(mergeGeometries(['L', 'R'].map((S) => { const h = at(`${S}_Hand`), f = at(`${S}_Forearm`), way = h.clone().sub(f).normalize(); return tied(new THREE.CapsuleGeometry(0.015, 0.26, 3, 6), `${S}_Hand`, h.addScaledVector(way, 0.05).toArray(), new THREE.Matrix4().makeRotationX(Math.PI / 2), true); })), sticks, PLAIN);
    await step(++done / kinds.length, 'The guests…');
  }
  // who is drawn at all, and how finely: only who can be in the picture. In the floor's mirror everybody is the light one
  const sort = (cam, mirrored) => { const e = cam.position; cam.getWorldDirection(v); const flat = Math.hypot(v.x, v.z), wide = Math.tan(cam.fov * Math.PI / 360) * Math.max(1, cam.aspect) * 1.25, all = flat < 0.75, wx = v.x / flat, wz = v.z / flat;
    for (const G of groups) { let k = 0; G.list.forEach((s, i) => { if (light && mirrored && i % 2) return; const x = s.p[0] - e.x, z = s.p[2] - e.z, d = Math.hypot(x, z, e.y), on = x * wx + z * wz, off = Math.abs(x * wz - z * wx); if (!all && (on < -10 || off > on * wide / flat + 14)) return; if (G.part === 'whole' ? mirrored || d > near : G.part === 'light' ? !mirrored && d <= near : false) return; for (const { data, b, n } of G.all) for (let c = 0; c < n; c++) b.array[k * n + c] = data[i * n + c]; k++; }); G.g.instanceCount = k; G.o.visible = k > 0; for (const a of G.all) a.b.needsUpdate = true; } };
  bones.setSize(wide, Math.max(1, spots.length));
  const bend = (three) => { const was = three.getRenderTarget(); three.setRenderTarget(bones); three.render(turning, flat); three.setRenderTarget(was); };
  return { mesh, sort, bend, bones, places: spots, crowns, uni, show(beat, { rise = 0, light = {}, open = [0, 9, 0] } = {}) { uni.uBeat.value = beat; uni.uOpen.value.set(...open); uni.uRise.value = rise; for (const [k, u] of [['key', 'uKey'], ['side', 'uSide'], ['back', 'uBack'], ['air', 'uAir']]) if (light[k]) uni[u].value.set(...light[k]); } };
}
