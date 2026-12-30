// The dancing crowd of the New Year party (docs/new-year-film.md): the characters' small models, many of each in one drawing. Their dances are worked out once
// and kept in a picture (a row a moment, four dots a bone); the graphics chip bends everybody by it, each at a place of their own in the dance.
//   const C = await createCrowd(scene, spots, { step })     spots: [{ p: [x, y, z], yaw, who, dance, late, size, hue, hat, stick }]
//        who: one of KINDS, dance: one of DANCES, late: beats behind the others, hue: the clothes' colour turned (radians), hat, stick: a colour or null
//     .show(beat, { rise, open, light })     beat: where in the dance; rise 0 to 1: from their dance to a cheer with both arms up; light: colours that fall on them { key, side, back } as [r, g, b]
//     .mesh        a group: hide it when nobody is there      .places (who stands where)
import * as THREE from 'three';
import { loadGlb } from '../../chars/sample.js';
import { buildTextured } from '../../chars/cast/build-textured.js';
import { createActor, poseAt, clip, mixPose } from '../../chars/moves/play.js';
import { loadMore } from '../../chars/moves/load-more.js';
import { SIZES } from '../fight.js';

export const KINDS = ['captain', 'mechanic', 'raider', 'delinda', 'punk-man', 'punk-woman', 'polar-bear', 'doge', 'echo', 'viktor', 'rivet'];
// a dance: the move, and how many beats one round of it takes at the party's 120 a minute (near its own speed, so that its steps fall on the beat)
export const DANCES = { hipHop: 8, salsa2: 8, soulSpin: 8, joy: 4, jacks: 4, twist: 16, maraschino: 8, salsa: 24, snake: 32, hipHop2: 28 }, SOLO = { flare: 4, moonwalk: 8, swingDance: 16 }; // SOLO: for the stars only
export const CHEER = 'jacks';
const ROUND = 32, PER = 6, ROWS = ROUND * PER; // beats that are kept of each dance, pictures a beat
export const danceAt = (name, beat) => { const c = clip(name), n = DANCES[name] ?? SOLO[name], p = poseAt(name, ((((beat % n) + n) % n) / n) * c.secs * 0.9999); p.hip[0] *= 0.6; p.hip[2] *= 0.6; return p; };

const VS = `uniform highp sampler2D uMoves; uniform float uBeat, uRows, uRise; uniform vec3 uOpen; uniform mat4 uBind; attribute vec4 skinIndex, skinWeight; attribute vec4 aAt, aHow; attribute vec3 aTint; varying vec2 vUv; varying vec3 vN, vW, vT; varying float vHue, vGlow;
  mat4 bone(float b, float row) { int x = int(b) * 4, y = int(row); return mat4(texelFetch(uMoves, ivec2(x, y), 0), texelFetch(uMoves, ivec2(x + 1, y), 0), texelFetch(uMoves, ivec2(x + 2, y), 0), texelFetch(uMoves, ivec2(x + 3, y), 0)); }
  mat4 pose(float row) { return bone(skinIndex.x, row) * skinWeight.x + bone(skinIndex.y, row) * skinWeight.y + bone(skinIndex.z, row) * skinWeight.z + bone(skinIndex.w, row) * skinWeight.w; }
  mat4 dance(float d, float beat) { float r = mod(beat, ${ROUND}.0) * ${PER}.0, a = floor(r), b = mod(a + 1.0, ${ROWS}.0), k = r - a; return pose(d * ${ROWS}.0 + a) * (1.0 - k) + pose(d * ${ROWS}.0 + b) * k; }
  void main() { float up = clamp(uRise * 1.5 - fract(aHow.y * 3.7) * 0.5, 0.0, 1.0); mat4 m = dance(aHow.x, uBeat - aHow.y); if (up > 0.0) m = m * (1.0 - up) + dance(uRows - 1.0, uBeat - floor(aHow.y) * 0.5) * up;
    vec4 q = m * uBind * vec4(position, 1.0); float c = cos(aAt.w), s = sin(aAt.w); mat3 T = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); float room = step(uOpen.z, distance(aAt.xz, uOpen.xy)) * max(step(13.0, distance(aAt.xz, cameraPosition.xz)), step(34.0, abs(cameraPosition.y))); vec3 w = T * (q.xyz * aHow.z * room) + aAt.xyz; // nobody in front of the lens, nor in the circle kept open
    vN = T * (mat3(m) * (mat3(uBind) * normal)); vW = w; vUv = uv; vHue = aHow.w; vT = aTint; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`;
const LIGHT = `uniform vec3 uKey, uSide, uBack, uAir; vec3 lit(vec3 c, vec3 n, vec3 w) { vec3 e = normalize(cameraPosition - w); n = normalize(n); float r = pow(1.0 - max(0.0, dot(n, e)), 2.5);
    return c * 1.7 * (uAir + uKey * max(0.0, dot(n, normalize(vec3(-0.3, 0.75, 0.6)))) + uSide * max(0.0, dot(n, normalize(vec3(0.9, 0.35, 0.2)))) + uBack * max(0.0, dot(n, normalize(vec3(-0.2, 0.4, -0.9))))) + r * (uBack * max(0.0, n.y * 0.5 + 0.6) * 0.22 + uSide * max(0.0, n.x) * 0.2); }`;
const FS = `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vN, vW, vT; varying float vHue; ${LIGHT}
  void main() { vec3 c = pow(texture2D(uMap, vUv).rgb, vec3(2.2)); float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), skin = smoothstep(0.02, 0.1, c.r - c.b) * smoothstep(0.03, 0.15, c.r); vec3 k = vec3(0.57735); float a = vHue * (1.0 - skin); c = c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a)); c = max(c, 0.0); float l = dot(c, vec3(0.33)); c = mix(c, vT * (0.03 + l * 1.5), 0.5 * (1.0 - skin) * step(0.001, vT.r + vT.g + vT.b)); gl_FragColor = vec4(lit(c, vN, vW), 1.0); }`;
const PLAIN = `varying vec3 vN, vW, vT; varying vec2 vUv; varying float vHue; ${LIGHT} void main() { gl_FragColor = vec4(vUv.x > 1.5 ? vT * 3.4 : lit(fract(vUv.y * 3.0 + vUv.x) < 0.5 ? vT : vec3(0.9), vN, vW) + vT * 0.06, 1.0); }`;

export async function createCrowd(scene, spots, { step = async () => {} } = {}) {
  await loadMore(); const mesh = new THREE.Group(), uni = { uBeat: { value: 0 }, uRise: { value: 0 }, uOpen: { value: new THREE.Vector3(0, 9, 0) }, uKey: { value: new THREE.Vector3(1, 1, 1) }, uSide: { value: new THREE.Vector3() }, uBack: { value: new THREE.Vector3() }, uAir: { value: new THREE.Vector3(0.1, 0.1, 0.16) } }; scene.add(mesh);
  const kinds = [...new Set(spots.map((s) => s.who))]; let done = 0;
  for (const who of kinds) {
    const mine = spots.filter((s) => s.who === who), dances = [...new Set(mine.map((s) => s.dance)), CHEER], home = new THREE.Group(), c = await buildTextured(home, who, { small: true }), actor = createActor(c), sk = c.model.skeleton, B = sk.bones.length, rows = dances.length * ROWS, data = new Float32Array(rows * B * 16), m = new THREE.Matrix4();
    // the bones' own matrices, in the character's space with the feet on 0
    dances.forEach((d, i) => { for (let r = 0; r < ROWS; r++) { const p = danceAt(d, r / PER), soon = r > ROWS - PER ? (r - (ROWS - PER)) / PER : 0; actor.apply(soon ? mixPose(p, danceAt(d, r / PER - ROUND), soon) : p, { fist: 0.35 }); for (let b = 0; b < B; b++) { m.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]); m.elements[13] -= actor.floor * m.elements[15]; m.toArray(data, ((i * ROWS + r) * B + b) * 16); } } });
    const tex = new THREE.DataTexture(data, B * 4, rows, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; const src = c.model.geometry, map = c.model.material.map;
    const uniforms = { ...uni, uMoves: { value: tex }, uMap: { value: map }, uRows: { value: dances.length }, uBind: { value: c.model.bindMatrix.clone() } };
    const put = (geo, list, fragmentShader) => { const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, geo.getAttribute(k)); g.setIndex(geo.index); g.instanceCount = list.length;
      const A = (k, n, f) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), n)); A('aAt', 4, (s) => [...s.p, s.yaw]); A('aHow', 4, (s) => [dances.indexOf(s.dance), s.late ?? 0, (s.size ?? 1) * (SIZES[who] ?? 0.96), s.hue ?? 0]); A('aTint', 3, (s) => s.tint ?? [0, 0, 0]);
      const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, side: fragmentShader === FS ? THREE.FrontSide : THREE.DoubleSide })); o.frustumCulled = false; mesh.add(o); return o; };
    put(src, mine, FS);
    // what they wear for the night: party hats on the head, sticks that glow in the hands. Tied to one bone each, in the place they have at rest
    const inv = c.model.bindMatrix.clone().invert(), number = (n) => sk.bones.findIndex((b) => b.name === n), tied = (geo, bone, at, turn = null, glow = false) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (turn) g.applyMatrix4(turn); g.translate(...at); g.applyMatrix4(inv); const n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : number(bone))), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4)); if (glow) for (let i = 0; i < n; i++) g.attributes.uv.setXY(i, 2, 0); return g; };
    actor.home(); c.model.updateMatrixWorld(true); sk.bones[0].updateMatrixWorld(true); const at = (n) => sk.bones[number(n)].getWorldPosition(new THREE.Vector3()), head = at('Head'), box = new THREE.Box3().setFromBufferAttribute(src.attributes.position).applyMatrix4(c.model.bindMatrix), top = box.max.y, hats = mine.filter((s) => s.hat).map((s) => ({ ...s, tint: s.hat })), sticks = mine.filter((s) => s.stick).map((s) => ({ ...s, tint: s.stick }));
    if (hats.length) { put(tied(new THREE.ConeGeometry(0.115, 0.31, 14, 1, true), 'Head', [head.x + 0.03, top + 0.10, head.z + 0.01], new THREE.Matrix4().makeRotationZ(-0.16)), hats, PLAIN); put(tied(new THREE.IcosahedronGeometry(0.042, 1), 'Head', [head.x + 0.056, top + 0.265, head.z + 0.01], null, true), hats, PLAIN); }
    if (sticks.length) for (const S of ['L', 'R']) { const h = at(`${S}_Hand`), f = at(`${S}_Forearm`), way = h.clone().sub(f).normalize(); put(tied(new THREE.CapsuleGeometry(0.017, 0.34, 3, 6), `${S}_Hand`, h.addScaledVector(way, 0.11).toArray(), new THREE.Matrix4().makeRotationX(Math.PI / 2), true), sticks, PLAIN); }
    await step(++done / kinds.length, 'The guests…');
  }
  return { mesh, places: spots, uni, show(beat, { rise = 0, light = {}, open = [0, 9, 0] } = {}) { uni.uBeat.value = beat; uni.uOpen.value.set(...open); uni.uRise.value = rise; for (const [k, u] of [['key', 'uKey'], ['side', 'uSide'], ['back', 'uBack'], ['air', 'uAir']]) if (light[k]) uni[u].value.set(...light[k]); } };
}
