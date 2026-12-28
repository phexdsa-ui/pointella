// The intro outside (docs/intro.md): the station over its planet, and the chase after the pirates.
//   const space = await createSpace({ stage, scene, lights, sparks, flashes, step })
//     space.chapters = { quiet, chase }, each { enter(), at(t) -> { eye, look, fov, focus, film, faces } } and .hits, as in hall.js
//     space.again()  after lost graphics memory: the sky and the planet are drawn once into pictures
// Ships are the battle map's light models (their nose to +x, half their length 1), the station is its whole model. The chase stands still
// and space runs past it: its ships keep near the middle, rocks and dust stream by.
import * as THREE from 'three';
import { BUILDS, buildFiles } from '../../builds/builds.js';
import { BEASTS, movedGLSL } from '../../beasts/beasts.js';
import { loadModel, dotsMaterial } from '../../ships/load-ship.js';
import { loadPiece } from '../../../games/race/models.js';
import { bake, dots, ease, hold, mix, seeded, span } from './kit.js';

const SKIES = { // what the sky is painted with: two clouds of colour over the dark
  quiet: 'vec4 paint(vec3 w) { float a = fbm(w * 2.2 + 3.0), b = fbm(w * 3.1 + a * 1.6 + 9.0), k = smoothstep(0.42, 0.85, b); vec3 c = vec3(0.0016, 0.0022, 0.006) + vec3(0.02, 0.05, 0.16) * k * k + vec3(0.10, 0.03, 0.15) * pow(smoothstep(0.45, 0.9, a), 2.0) * k; return vec4(c, 1.0); }',
  chase: 'vec4 paint(vec3 w) { float a = fbm(w * 1.9 + 21.0), b = fbm(w * 2.6 + a * 2.2 + 5.0), d = fbm(w * 5.0 + b * 2.0), k = smoothstep(0.36, 0.8, b); vec3 c = vec3(0.003, 0.003, 0.010) + vec3(0.05, 0.07, 0.34) * k * k + vec3(0.42, 0.05, 0.10) * pow(smoothstep(0.46, 0.8, a), 2.0) * (0.4 + d) + vec3(0.5, 0.22, 0.34) * pow(k * smoothstep(0.42, 0.75, d), 3.0); return vec4(c, 1.0); }',
};
export const PLANET = `vec4 paint(vec3 w) { float a = fbm(w * 2.4 + 4.0), b = fbm(w * 6.0 + a * 2.0), land = smoothstep(0.5, 0.515, a + (b - 0.5) * 0.25 + (fbm(w * 22.0) - 0.5) * 0.09), cloud = smoothstep(0.5, 0.78, fbm(w * vec3(3.4, 6.5, 3.4) + b * 1.3 + 40.0));
  float fine = fbm(w * 40.0) * 0.6 + fbm(w * 14.0 + a) * 0.6;
  vec3 c = mix(vec3(0.008, 0.045, 0.14), mix(vec3(0.035, 0.09, 0.05), vec3(0.2, 0.15, 0.085), smoothstep(0.35, 0.65, b + (fine - 0.6) * 0.9)) * (0.45 + 0.9 * fine), land); return vec4(sqrt(mix(c, vec3(0.55, 0.62, 0.7), cloud * 0.85)), // the root of it: a byte a colour is enough then
    land * (1.0 - cloud) * smoothstep(0.56, 0.7, fbm(w * 26.0))); }`;
export const sun = new THREE.Vector3(-0.75, 0.42, 0.5).normalize();

// the sky's ball (its picture: .material.uniforms.tSky) with 2,600 stars
export function heavens(root, rnd) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { tSky: { value: null } }, vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tSky; varying vec3 vWay; void main() { vec3 w = normalize(vWay); gl_FragColor = vec4(textureLod(tSky, vec2(atan(w.x, w.z) / 6.2831853 + 0.5, asin(clamp(w.y, -1.0, 1.0)) / 3.1415927 + 0.5), 0.0).rgb, 1.0); }' })); sky.frustumCulled = false; sky.renderOrder = -2; root.add(sky);
  { const p = [], c = [], s = []; for (let i = 0; i < 2600; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u), k = rnd() ** 7 * 3.2 + 0.12, warm = rnd(); p.push(Math.cos(a) * r * 1400, u * 1400, Math.sin(a) * r * 1400); c.push(k * (0.75 + warm * 0.35), k * 0.85, k * (1.15 - warm * 0.4)); s.push(1.1 + rnd() ** 6 * 3); } const stars = dots(p, c, s, { least: 1.6 }); stars.renderOrder = -1; root.add(stars); }
  return sky;
}
// a planet 420 in radius from a baked picture, with a thin shell of air
export function world(map) {
  const planet = new THREE.Group(), R = 420, ground = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), new THREE.ShaderMaterial({ uniforms: { tMap: { value: map }, uSun: { value: sun } }, vertexShader: 'varying vec2 vUv; varying vec3 vN, vAt; void main() { vUv = uv; vN = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform sampler2D tMap; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN, vAt; void main() { vec3 n = normalize(vN), e = normalize(cameraPosition - vAt); vec4 m = texture2D(tMap, vUv); float d = dot(n, uSun), day = smoothstep(-0.12, 0.35, d), rim = pow(1.0 - max(0.0, dot(n, e)), 3.0); vec3 c = m.rgb * m.rgb * day * 1.5 + vec3(1.0, 0.6, 0.25) * m.a * (1.0 - smoothstep(-0.2, 0.08, d)) * 0.5 + vec3(0.12, 0.38, 1.0) * rim * (0.05 + day) * 1.3 + vec3(0.9, 0.3, 0.1) * rim * exp(-d * d * 60.0) * 0.5; gl_FragColor = vec4(c, 1.0); }' }));
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 96, 64), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSun: { value: sun } }, vertexShader: 'varying vec3 vN, vAt; void main() { vN = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform vec3 uSun; varying vec3 vN, vAt; void main() { vec3 n = normalize(vN), e = normalize(cameraPosition - vAt); float k = pow(smoothstep(0.0, 0.3, -dot(n, e)), 2.5); gl_FragColor = vec4(vec3(0.12, 0.4, 1.0) * k * smoothstep(-0.25, 0.5, dot(n, uSun)) * 1.4, 1.0); }' })); planet.add(ground, air);
  return planet;
}

export async function createSpace({ stage, scene, lights, sparks, flashes, step = async () => {} }) {
  const { three } = stage, root = new THREE.Group(), rnd = seeded(29); scene.add(root);
  await step(0.05, 'Painting the sky…');
  const baked = { quiet: bake(three, 1024, 512, SKIES.quiet), chase: bake(three, 1024, 512, SKIES.chase), planet: bake(three, 4096, 2048, PLANET, THREE.UnsignedByteType) };
  const sky = heavens(root, rnd), planet = world(baked.planet.texture); planet.position.set(60, -455, -190); planet.rotation.set(0.3, 0, 0.25); root.add(planet);

  // ---- ships and whales
  const uTime = { value: 0 }, pieces = {}, ids = ['dart', 'heavy-cruiser', 'raider', 'relic-cruiser', 'relic-dart', 'whale', 'whale-calf'];
  await Promise.all(ids.map(async (id) => { pieces[id] = await loadPiece(id); })); await step(0.4, 'The fleets…');
  const VS = `uniform vec4 uBend; varying vec2 vUv; varying vec3 vN, vW; ${movedGLSL} void main() { vec4 w = modelMatrix * vec4(moved(position.xyz, uBend), 1.0); vUv = uv; vN = mat3(modelMatrix) * normal.xyz; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FS = `uniform sampler2D uMap; uniform vec3 uTeam, uSun, uRim; uniform float uOwn, uHurt; varying vec2 vUv; varying vec3 vN, vW;
    void main() { vec3 s = texture2D(uMap, vUv).rgb, c = pow(s, vec3(2.2)), n = normalize(vN), e = normalize(cameraPosition - vW); if (dot(n, e) < 0.0) n = -n;
      float d = max(0.0, dot(n, uSun)), sp = pow(max(0.0, dot(n, normalize(uSun + e))), 36.0), side = pow(1.0 - max(0.0, dot(n, e)), 3.0), glow = smoothstep(0.42, 0.7, dot(s, vec3(0.3, 0.59, 0.11))) * smoothstep(0.07, 0.19, s.b - s.r);
      vec3 r = c * (0.12 + 2.3 * d) + sp * 0.35 + side * uRim; r = mix(r, mix(uTeam * 2.6, c * 3.0, uOwn), glow); gl_FragColor = vec4(r + vec3(2.0, 0.7, 0.2) * uHurt, 1.0); }`;
  const make = (id, { team = [0.3, 0.65, 1.6], rim = [0.05, 0.08, 0.2], size = 1, beast = null } = {}) => { const B = beast && BEASTS[beast], u = { uMap: { value: pieces[id].map }, uTeam: { value: new THREE.Vector3(...team) }, uSun: { value: sun }, uRim: { value: new THREE.Vector3(...rim) }, uOwn: { value: B ? 1 : 0 }, uHurt: { value: 0 }, uBend: { value: new THREE.Vector4(B?.bend ?? 0, 0, B?.by ?? 0, 0) } };
    const m = new THREE.Mesh(pieces[id].geometry, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide })), o = new THREE.Group(); m.scale.setScalar(size); o.add(m); o.u = u; o.speed = B?.speed ?? 0; o.size = size; m.frustumCulled = false; root.add(o); return o; };
  // an engine's light behind a ship: two crossed sheets that fade
  const flame = new THREE.PlaneGeometry(1, 1); flame.translate(-0.5, 0, 0); const cross = (() => { const a = flame.clone(), b = flame.clone(); b.rotateX(Math.PI / 2); return [a, b]; })();
  const engine = (o, colour, long, wide) => { const uCol = { value: new THREE.Vector3(...colour) }, mat = new THREE.ShaderMaterial({ uniforms: { uCol, uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uCol; uniform float uTime; varying vec2 vUv; void main() { float y = abs(vUv.y * 2.0 - 1.0), x = vUv.x, w = mix(0.25, 1.0, x), k = exp(-y * y / (w * w) * 7.0) * x * x * (0.85 + 0.15 * sin(uTime * 60.0 + x * 20.0)); gl_FragColor = vec4(mix(uCol, vec3(5.0), pow(x, 8.0) * exp(-y * y * 40.0)) * k * (1.0 - smoothstep(0.96, 1.0, x)), 1.0); }' });
    for (const g of cross) { const m = new THREE.Mesh(g, mat); m.scale.set(long, wide, wide); m.position.x = -0.82 * o.size; m.frustumCulled = false; o.add(m); } return o; };
  const BLUE = [0.5, 1.5, 4.2], ORANGE = [4.4, 1.1, 0.25];

  await step(0.5, 'The station…');
  const S = await loadModel(BUILDS.station, buildFiles('station'), dotsMaterial(2.2), { len: 46, step: (a, text) => step(0.5 + a * 0.45, text) }), station = S.root; root.add(station);
  S.model.traverse((o) => { if (!o.isMesh) return; o.material.envMapIntensity = 0.35; if (o.material.emissiveMap) o.material.emissiveIntensity = 1.6; }); S.dots.visible = false;
  const lampsOn = dots(...(() => { const p = [], c = [], s = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; p.push(Math.cos(a) * 19, 2.5 * Math.sin(i * 2.4), Math.sin(a) * 19); c.push(...(i % 2 ? [6, 1.2, 0.6] : [1.5, 3.5, 7])); s.push(0.55); } return [p, c, s]; })(), { own: 'vCol *= pow(max(0.0, sin(uT * 1.6 + position.x * 0.13)), 12.0);' }); root.add(lampsOn);

  const quietShips = [engine(make('dart', { size: 1.5 }), BLUE, 7, 1), engine(make('dart', { size: 1.5 }), BLUE, 7, 1), engine(make('dart', { size: 1.5 }), BLUE, 7, 1)], whale = make('whale', { size: 17, beast: 'whale', rim: [0.12, 0.3, 0.55] }), calf = make('whale-calf', { size: 6.5, beast: 'whale-calf', rim: [0.12, 0.3, 0.55] });
  const FILM = { reach: 400, blur: 0.002, glow: 0.09, from: 1, light: 1, tint: [1, 1, 1], pale: 0.12, dark: 0.4, grain: 0.028, shade: [0.0008, 0.0012, 0.003] };
  const face = (o, way, roll = 0) => { o.rotation.set(0, 0, 0); const [x, y, z] = way, l = Math.hypot(x, y, z); o.rotation.order = 'YZX'; o.rotation.set(roll, Math.atan2(-z, x), Math.asin(y / l)); }; // nose along `way`
  const quietOnly = [planet, station, lampsOn, whale, calf, ...quietShips], chaseOnly = [];

  const quiet = {
    hits: [], enter() { sparks.clear(); sky.material.uniforms.tSky.value = baked.quiet.texture; for (const o of quietOnly) o.visible = true; for (const o of chaseOnly) o.visible = false; },
    at(t) {
      uTime.value = t; lampsOn.time.value = t; station.rotation.set(0.12, t * 0.035 + 0.6, 0.05); lampsOn.rotation.copy(station.rotation); planet.rotation.y = t * 0.006; flashes.next = [];
      const w = t / 11; whale.position.set(mix(24, 66, w), 17 + Math.sin(t * 0.5) * 1.2, -44); face(whale, [1, 0.05, 0.22]); whale.u.uBend.value.y = t * whale.speed; calf.position.set(mix(8, 52, w), 9 + Math.sin(t * 0.6 + 1), -30); face(calf, [1, 0.06, 0.2]); calf.u.uBend.value.y = t * calf.speed;
      quietShips.forEach((o, i) => { const k = (t - 2.2) * 17 - i * 6; o.position.set(-34 + k * 0.95, 7 - i * 1.5 + k * 0.03, 36 - k * 0.62 + i * 4); face(o, [0.95, 0.03, -0.62], -0.35 - 0.1 * Math.sin(t + i)); });
      const alarm = span(t, 9.3, 9.7); if (alarm > 0) { const k = alarm * (0.6 + 0.4 * Math.sin(t * 9)); flashes.next.push({ p: [14, -1, 14], size: 17, k: k * 0.7, colour: [3.4, 0.25, 0.1] }, { p: [14, -1, 15], size: 3.5, k, colour: [8, 1.6, 0.6], hard: 0.6 }); }
      lights.set({ at: [0, 0, 0], key: ['#fff0dc', 4.2, sun.x * 100, sun.y * 100, sun.z * 100], red: ['#ff3a1c', 0.1 + 5 * alarm * (0.6 + 0.4 * Math.sin(t * 9)), 60, -10, 60], blue: ['#3f7bff', 1.1, 20, -80, -20], back: ['#7fa8ff', 0.7, 50, 20, -60], sky: ['#20304f', '#1a3a7a', 0.5] });
      const e = ease(t / 11), h = hold(t, 0.6); return { eye: [mix(-30, 14, e) + h[0], mix(15, 8.5, e) + h[1], mix(88, 60, e)], look: [mix(-10, 3, e), mix(-2, 0.5, e), 0], fov: 38, focus: 1000, film: FILM, faces: {} };
    },
  };

  // ---- the chase
  const prey = [[engine(make('relic-cruiser', { size: 9, team: [2, 0.8, 0.2], rim: [0.3, 0.12, 0.03] }), ORANGE, 26, 5), [16, 3, -46]], [engine(make('raider', { size: 3.4, team: [2, 0.5, 0.15], rim: [0.3, 0.1, 0.03] }), ORANGE, 14, 2.2), [-9, 8, -40]], [engine(make('raider', { size: 3.4, team: [2, 0.5, 0.15], rim: [0.3, 0.1, 0.03] }), ORANGE, 14, 2.2), [2, -6, -34]], [engine(make('relic-dart', { size: 2.6, team: [2, 0.8, 0.2], rim: [0.3, 0.12, 0.03] }), ORANGE, 12, 1.8), [28, 11, -36]]];
  const ours = [[-7, -2, 6], [5, 1.5, 12], [-15, 5, 18], [14, -5, 20], [-3, 7, 26], [22, 6, 28]].map((p, i) => [engine(make('dart', { size: 2.1 + (i % 2) * 0.3 }), BLUE, 6.5, 1.3), p]), big = engine(make('heavy-cruiser', { size: 11 }), BLUE, 15, 5);
  chaseOnly.push(...prey.map((x) => x[0]), ...ours.map((x) => x[0]), big);
  const N = 90, rockAt = Array.from({ length: N }, () => { let x, y; do { x = (rnd() - 0.5) * 220; y = (rnd() - 0.5) * 130; } while (Math.hypot(x, y) < 26); return [x, y, rnd() * 520, 1 + rnd() ** 4 * 11, rnd() * 6, rnd() - 0.5]; });
  const rockGeo = new THREE.IcosahedronGeometry(1, 3); { const p = rockGeo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.8 + 0.22 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.7) + 0.13 * Math.sin(v.z * 6 + v.x * 4) + 0.05 * Math.sin(v.y * 15 + v.z * 11); p.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k); } rockGeo.computeVertexNormals(); }
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.ShaderMaterial({ uniforms: { uSun: { value: sun } }, vertexShader: 'varying vec3 vN, vP; void main() { vP = position * 2.5; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform vec3 uSun; varying vec3 vN, vP; float h(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9, 78.2, 37.7))) * 43758.5); } void main() { vec3 n = normalize(vN); float d = max(0.0, dot(n, uSun)); gl_FragColor = vec4(vec3(0.075, 0.062, 0.07) * (0.8 + 0.2 * h(vP * 5.0)) * (0.1 + 2.6 * d) + vec3(0.05, 0.015, 0.03) * max(0.0, -n.y), 1.0); }' }), N); rocks.frustumCulled = false; root.add(rocks); chaseOnly.push(rocks);
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.26, 0.42), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 150), dustAt = Array.from({ length: 150 }, () => [(rnd() - 0.5) * 90, (rnd() - 0.5) * 60, rnd() * 200]); dust.frustumCulled = false; root.add(dust); chaseOnly.push(dust);
  const bolts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 4.2), new THREE.MeshBasicMaterial(), 80), white = new THREE.Color(); bolts.frustumCulled = false; for (let i = 0; i < 80; i++) bolts.setColorAt(i, white); root.add(bolts); chaseOnly.push(bolts);
  const GONE = [{ who: prey[1][0], t: 6.1, size: 1 }, { who: ours[1][0], t: 4.2, size: 0.8 }, { who: prey[2][0], t: 12.2, size: 1.2 }], shots = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), a = new THREE.Vector3(), b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const JUMP = 14.6, jumps = prey.filter(([o]) => !GONE.some((g) => g.who === o)); // the pirates who are left jump away with the core, one after the other
  const goneAt = (o) => GONE.find((g) => g.who === o)?.t ?? 1e3;
  for (let i = 0; i < 74; i++) { const mine = rnd() < 0.68, from = mine ? ours[Math.floor(rnd() * ours.length)][0] : prey[Math.floor(rnd() * prey.length)][0], to = mine ? prey[Math.floor(rnd() * prey.length)][0] : ours[Math.floor(rnd() * ours.length)][0], t = 0.6 + i * 0.19; if (t < JUMP - 0.6 && t < goneAt(from) && t < goneAt(to) - 0.4) shots.push({ t, from, to, mine, miss: [(rnd() - 0.5) * 7, (rnd() - 0.5) * 6, 0] }); }
  for (const g of GONE) for (let i = 0; i < 3; i++) shots.push({ t: g.t - 0.5 + i * 0.09, from: prey.some((x) => x[0] === g.who) ? ours[i][0] : prey[0][0], to: g.who, mine: prey.some((x) => x[0] === g.who), miss: [0, 0, 0], kill: true });
  const place = (o, [x, y, z], t, i) => { const w = 2.4 * Math.sin(t * 0.9 + i * 2.1), u = 1.6 * Math.sin(t * 1.15 + i * 1.3), vx = 2.16 * Math.cos(t * 0.9 + i * 2.1), vy = 1.84 * Math.cos(t * 1.15 + i * 1.3); o.position.set(x + w, y + u, z + Math.sin(t * 0.5 + i) * 2.5 - 0.9 * (t - 7) * (prey.some((p) => p[0] === o) ? 1 : 0.7)); face(o, [vx, vy, -26], -vx * 0.22); };
  const line = (t) => { prey.forEach(([o, p], i) => place(o, p, t, i)); ours.forEach(([o, p], i) => place(o, p, t, i + 5)); };
  const chase = {
    hits: [...GONE.map((g) => ({ t: g.t, kind: 'land', power: 1.4 * g.size })), ...jumps.map((_, i) => ({ t: JUMP + i * 0.35, kind: 'land', power: 1 }))],
    enter() { sparks.clear(); sky.material.uniforms.tSky.value = baked.chase.texture; for (const o of quietOnly) o.visible = false; for (const o of chaseOnly) o.visible = true;
      for (const g of GONE) { line(g.t); const p = g.who.position.toArray(), mine = ours.some((x) => x[0] === g.who); g.p = p; sparks.burst({ t: g.t, p, n: 150, speed: 26 * g.size, life: 1.9, fall: 0, size: 0.09, toward: [0, 0, 0.5] }); sparks.burst({ t: g.t + 0.05, p, n: 60, speed: 11, life: 1.5, fall: 0, size: 0.17, colour: mine ? [2, 4, 9] : [9, 3, 0.6] }); } },
    at(t) {
      uTime.value = t; line(t); const list = flashes.next = [];
      for (const [o] of [...prey, ...ours]) { const g = goneAt(o); o.visible = t < g; o.u.uHurt.value = t < g && t > g - 0.25 ? 1 : 0; }
      jumps.forEach(([o], i) => { const s = t - JUMP - i * 0.35, k = Math.max(0, Math.min(1, s / 0.3)); o.scale.set(1 + 9 * k, 1 - 0.7 * k, 1 - 0.7 * k); if (s > 0) { o.position.z -= 900 * k * k; o.position.y += 40 * k * k; o.visible = k < 1; }
        if (s > 0.1 && s < 1.6) list.unshift({ p: [o.position.x, o.position.y, o.position.z], size: 34 * Math.exp(-(s - 0.1) * 1.5), k: Math.exp(-(s - 0.1) * 3), colour: [2.2, 3.4, 6], hard: 1 }); });
      big.position.set(-26 + t * 0.6, -13, 62 - t * 3.4); face(big, [0.03, 0.01, -1], 0.06 * Math.sin(t * 0.6));
      rockAt.forEach(([x, y, z, s, spin, way], i) => { q.setFromAxisAngle(a.set(way, 0.7, 0.4).normalize(), spin + t * way * 1.6); rocks.setMatrixAt(i, m4.compose(b.set(x, y, ((z + t * 95) % 520) - 420), q, a.setScalar(s))); }); rocks.instanceMatrix.needsUpdate = true;
      dustAt.forEach(([x, y, z], i) => dust.setMatrixAt(i, m4.makeTranslation(x, y, ((z + t * 150) % 200) - 120))); dust.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 80; i++) { const s = shots[i], k = s ? (t - s.t) / 0.5 : -1; if (k < 0 || k > (s.kill ? 1 : 1.5)) { bolts.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
        a.copy(s.from.position); b.copy(s.to.position).add(one.set(...s.miss)); q.setFromUnitVectors(Z, one.copy(b).sub(a).normalize()); a.lerp(b, k); bolts.setMatrixAt(i, m4.compose(a, q, one.set(1, 1, 1))); bolts.setColorAt(i, white.setRGB(...(s.mine ? [1.6, 4.5, 12] : [12, 3, 0.7]))); if (k < 0.12) list.push({ p: s.from.position.toArray(), size: 2.2, k: 1 - k / 0.12, colour: s.mine ? [1, 2.6, 6] : [6, 2, 0.6] }); }
      bolts.instanceMatrix.needsUpdate = true; bolts.instanceColor.needsUpdate = true;
      for (const g of GONE) { const s = t - g.t; if (s < 0 || s > 1.6) continue; const p = [g.p[0], g.p[1], g.p[2] + s * 14]; list.unshift({ p, size: (5 + 9 * (1 - Math.exp(-s * 3))) * g.size, k: Math.exp(-s * 2.2) * 1.5, colour: [5, 2.6, 1], fire: s + 0.05 }, { p, size: 13 * g.size, k: Math.exp(-s * 7), colour: [4, 2.6, 1.4] }); }
      lights.set({ at: [0, 0, 0], key: ['#fff0dc', 1, sun.x, sun.y, sun.z] });
      const jolt = GONE.reduce((k, g) => (t > g.t ? k + Math.exp(-(t - g.t) * 4) : k), 0), h = hold(t * 1.6, 5 + jolt * 14); // three looks: behind our wings, beside the pirates, behind again and past the wreck
      if (t < 5.4) return { eye: [mix(-6, 3, t / 5.4) + h[0], mix(7, 3.5, t / 5.4) + h[1], mix(44, 34, t / 5.4)], look: [mix(0, 4, t / 5.4), 1, -40], fov: 44, focus: 900, film: FILM, faces: {} };
      if (t < 10.4) { const k = (t - 5.4) / 5; return { eye: [mix(-30, -16, k) + h[0], mix(1, 6, k) + h[1], mix(-68, -76, k)], look: [mix(4, 6, k), 1, -34], fov: 42, focus: 900, film: FILM, faces: {} }; }
      const k = Math.min(1, (t - 10.4) / 4.2); return { eye: [mix(15, 9, k) + h[0], mix(-7, -1, k) + h[1], mix(24, 2, ease(k))], look: [6, 1, -50], fov: mix(50, 42, k), focus: 900, film: FILM, faces: {} };
    },
  };
  return { root, chapters: { quiet, chase }, show(on) { root.visible = on; }, flash: (cam) => flashes.show(flashes.next ?? [], cam), again() { for (const b of Object.values(baked)) b.again(); } };
}
