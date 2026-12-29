// The intro inside the station (docs/intro.md): a long corridor of ribs and plates, a hole burnt through its end, the pirates who come in by
// it, the fight, the star core carried out. One shader works out the light of every lamp on the walls and the floor (as in the live shot, ../pirates.js).
//   const hall = createHall({ scene, people, lights, sparks, flashes })
//     hall.chapters = { knock, grimm, fight, core }, each { enter(), at(t) -> { eye, look, fov, focus, film, faces } }
//       faces: { id: { mood, pain } } for who has a face that moves; .hits: [{ t, kind, power }] the blows and bangs, for the sounds
//     hall.show(on)
// The hall runs along z: the hole at END, the crew comes from the other side. x to the right, the floor at y 0. A person is ten units tall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createDuel } from '../fight.js';
import { poseAt, clip, mixPose } from '../../chars/moves/play.js';
import { clamp, dots, ease, hold, mix, mix3, seeded, span, FBM } from './kit.js';

const END = -58, WIDE = 15, HIGH = 21, LAMPS = 14, HOLE = [0, 8.2, 8.4]; // the hole's middle x, y and its radius
const RED = [1, 0.07, 0.03], AMBER = [1, 0.42, 0.12], BLUE = [0.25, 0.6, 1];

export function createHall({ scene, people: P, lights, sparks, flashes }) {
  const root = new THREE.Group(); scene.add(root);
  const uLamp = { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uGlow = { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uDoor = { value: 0 }, uTime = { value: 0 };
  // ---- the corridor: ribs every 11, plates between them, a grated floor
  const parts = [], rnd = seeded(5), box = (w, h, d, x, y, z, tone, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateZ(tilt); g.translate(x, y, z); g.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(tone), 1)); parts.push(g); };
  for (let z = END, i = 0; z <= 52; z += 11, i++) for (const s of [-1, 1]) {
    box(2.2, 15.5, 1.6, s * (WIDE - 0.6), 7.7, z, 1.5); box(2, 8, 1.6, s * (WIDE - 3.3), 17.4, z, 1.5, s * 0.72); box(WIDE * 0.75, 1.6, 1.6, s * 5.4, HIGH - 0.9, z, 1.3);
    for (let y = 0; y < 3; y++) box(1 + rnd() * 0.8, 4.4, 9 - rnd() * 1.6, s * (WIDE + 0.6), 2.4 + y * 5, z + 5.5, 0.5 + rnd() * 0.5);
    box(1.1, 0.5, 9.4, s * (WIDE - 0.4), 4.9, z + 5.5, 0.9); box(1.6, 1.3, 9.4, s * (WIDE - 0.7), 0.65, z + 5.5, 0.8);
    box(7, 1, 9.4, s * 7.5, HIGH + 0.3, z + 5.5, 0.4 + rnd() * 0.3);
  }
  { const g = new THREE.PlaneGeometry(WIDE * 2 + 4, 120); g.rotateX(-Math.PI / 2); g.translate(0, 0, END + 58); g.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); parts.push(g.toNonIndexed()); }
  { const g = new THREE.PlaneGeometry(WIDE * 2 + 4, HIGH + 4); g.rotateY(Math.PI); g.translate(0, HIGH / 2, 54); g.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(0.3), 1)); parts.push(g.toNonIndexed()); }
  // the end wall: whole at first (the plate in it), then with a hole
  const ring = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, r = HOLE[2] * (1 + 0.035 * Math.sin(i * 2.9) + 0.02 * Math.sin(i * 7.3)); return new THREE.Vector2(HOLE[0] + Math.cos(a) * r, Math.max(0.02, HOLE[1] + Math.sin(a) * r)); });
  { const s = new THREE.Shape([new THREE.Vector2(-WIDE - 2, 0.01), new THREE.Vector2(WIDE + 2, 0.01), new THREE.Vector2(WIDE + 2, HIGH + 2), new THREE.Vector2(-WIDE - 2, HIGH + 2)]); s.holes.push(new THREE.Path(ring)); const g = new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }); g.translate(0, 0, END - 1.2); g.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); parts.push(g); }
  const metal = (more = {}) => new THREE.ShaderMaterial({ uniforms: { uLamp, uGlow, uDoor, uTime, uHole: { value: new THREE.Vector3(HOLE[0], HOLE[1], END - 3) } }, ...more,
    vertexShader: 'attribute float aTone; varying float vTone; varying vec3 vAt, vWay; void main() { vTone = aTone; vWay = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform vec3 uLamp[${LAMPS}], uGlow[${LAMPS}], uHole; uniform float uDoor, uTime; varying float vTone; varying vec3 vAt, vWay;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() { vec3 n = normalize(vWay), eye = normalize(cameraPosition - vAt); float flat_ = step(0.9, n.y) * step(vAt.y, 0.1), wear = 0.8 + 0.4 * h2(floor(vAt.xz * vec2(0.45, 0.45) + vAt.y * 0.3));
        vec2 q = abs(fract(vAt.xz / vec2(3.75, 3.67)) - 0.5); float seam = flat_ * smoothstep(0.47, 0.49, max(q.x, q.y)) * (1.0 - smoothstep(0.02, 0.2, fwidth(vAt.z / 3.67)));
        // the walls: panels inside panels, grooves, vents, a little rust that runs down
        vec2 w = abs(n.x) > 0.6 ? vAt.zy : abs(n.z) > 0.6 ? vAt.xy : vAt.xz; vec2 cell = floor(w / vec2(2.75, 2.5)), at = fract(w / vec2(2.75, 2.5)); float kind = h2(cell + vTone * 3.0), sharp = 1.0 - smoothstep(0.03, 0.3, fwidth(w.x) + fwidth(w.y));
        vec2 rim = abs(at - 0.5); float groove = smoothstep(0.46, 0.485, max(rim.x, rim.y)), vent = step(0.72, kind) * step(max(rim.x, rim.y), 0.36) * smoothstep(0.1, 0.5, abs(fract(at.y * 9.0) - 0.5) * 2.0), bolt = 1.0 - smoothstep(0.025, 0.04, length(rim - 0.41));
        float rust = h2(floor(vec2(w.x * 5.0, w.y * 0.35))) * h2(floor(w * vec2(1.3, 0.4))), wall = (1.0 - flat_) * sharp;
        float tone = vTone * wear * (1.0 - 0.7 * seam) * (1.0 - wall * (0.65 * groove + 0.6 * vent)) * (1.0 + wall * (0.8 * bolt - 0.45 * rust + 0.25 * (kind - 0.5))), shiny = mix(0.5, 1.5, flat_); vec3 c = vec3(0.010, 0.0075, 0.0085) * tone;
        for (int i = 0; i < ${LAMPS}; i++) { vec3 to = uLamp[i] - vAt; float d = dot(to, to); vec3 l = to / sqrt(d), h = normalize(l + eye);
          c += uGlow[i] * tone * (0.3 * (0.25 + 0.75 * max(dot(n, l), 0.0)) + shiny * pow(max(dot(n, h), 0.0), 40.0)) / (1.5 + d) * 3.0; }
        vec3 to = uHole - vAt; float d = length(to); vec3 l = to / d, h = normalize(l + eye), warm = vec3(1.0, 0.42, 0.13); // the light behind the hole
        float open = 0.62 * uDoor * smoothstep(-1.0, 3.0, vAt.z - uHole.z);
        c += warm * tone * open * (0.9 * max(dot(n, l), 0.0) + shiny * 1.5 * pow(max(dot(n, h), 0.0), mix(24.0, 70.0, flat_))) / (1.0 + d * d * 0.0022);
        float far = length(cameraPosition - vAt), mist = 1.0 - exp(-far * 0.009); vec3 air = vec3(0.011, 0.004, 0.0035) + warm * uDoor * 0.13 * exp(-max(0.0, vAt.z - uHole.z) * 0.03);
        gl_FragColor = vec4(mix(c, air, mist), 1.0); }` });
  const body = new THREE.Mesh(mergeGeometries(parts.map((g) => { const k = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(k.attributes)) if (!['position', 'normal', 'aTone'].includes(n)) k.deleteAttribute(n); return k; })), metal()); body.frustumCulled = false; root.add(body);
  const plate = new THREE.Group(), pg = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map((v) => new THREE.Vector2(v.x, v.y))), { depth: 1, bevelEnabled: false }); pg.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(pg.attributes.position.count).fill(1.1), 1)); plate.add(new THREE.Mesh(pg, metal())); root.add(plate);
  // what shines behind the hole, and the beams that fall out of it
  const uBeam = { value: 0 }, uAlong = { value: 1 }, glowMat = (f) => new THREE.ShaderMaterial({ uniforms: { uBeam, uTime, uAlong }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `uniform float uBeam, uTime, uAlong; varying vec2 vUv; varying vec3 vAt; ${FBM} void main() { ${f} }` });
  const behind = new THREE.Mesh(new THREE.CircleGeometry(26, 40), glowMat('vec2 q = vUv - 0.5; float d = length(q) * 2.0, f = fbm(vec3(q * 9.0, uTime * 0.25)); gl_FragColor = vec4(vec3(1.0, 0.45, 0.15) * uBeam * (2.6 * exp(-d * d * 7.0) + 0.55 * f), 1.0);')); behind.position.set(0, 9, END - 22); root.add(behind);
  const haze = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), glowMat(`vec2 q = vUv - vec2(0.5, 0.42); float f = fbm(vec3(vUv * vec2(6.0, 3.5) + ${i}.7, uTime * 0.12 + ${i}.0)); gl_FragColor = vec4(vec3(1.0, 0.4, 0.13) * uBeam * uAlong * f * f * exp(-dot(q, q) * 9.0) * ${(0.5 - i * 0.12).toFixed(2)}, 1.0);`)); m.position.set(0, 10, END + 5 + i * 10); root.add(m); return m; });
  // lamps: long tubes along both walls
  const tubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.3, 5.2), new THREE.MeshBasicMaterial({ fog: false }), 12), m4 = new THREE.Matrix4(), tubeAt = []; tubes.frustumCulled = false; root.add(tubes);
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, z = END + 16.5 + (i >> 1) * 16.5 - (i >> 1) * 0.0; tubeAt.push([s * (WIDE - 0.35), 7.4, z]); tubes.setMatrixAt(i, m4.makeTranslation(...tubeAt[i])); uLamp.value[i].set(s * (WIDE - 2), 7.4, z); tubes.setColorAt(i, new THREE.Color()); }
  // soft shadows under everybody, drawn out towards the camera by the light behind them
  const shadeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uDoor }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uDoor; varying vec2 vUv; void main() { vec2 q = vec2(vUv.x * 2.0 - 1.0, 1.0 - vUv.y); float near = exp(-dot(vec2(q.x, (q.y - 0.12) * 5.0), vec2(q.x, (q.y - 0.12) * 5.0)) * 3.0), w = 0.35 + q.y * 0.5, l = uDoor * exp(-q.x * q.x / (w * w) * 3.0) * smoothstep(0.02, 0.15, q.y) * (1.0 - q.y) * 0.8; gl_FragColor = vec4(0.0, 0.0, 0.0, max(near * 0.85, l)); }' });
  const shades = Object.fromEntries(Object.keys(P.who).map((id) => { const g = new THREE.PlaneGeometry(6.4, 20); g.rotateX(-Math.PI / 2); g.translate(0, 0, 7.6); const m = new THREE.Mesh(g, shadeMat); m.position.y = 0.03; m.renderOrder = 1; root.add(m); return [id, m]; }));
  const dust = (() => { const a = [], c = [], s = []; for (let i = 0; i < 260; i++) { a.push((rnd() - 0.5) * 26, rnd() * 16, END + 4 + rnd() * 62); const k = 0.25 + rnd() * 0.6; c.push(k, k * 0.45, k * 0.16); s.push(0.03 + rnd() * 0.05); } return dots(a, c, s, { own: 'p.y = mod(p.y + uT * (0.25 + aSize * 4.0), 16.0); p.x += sin(uT * 0.4 + position.z) * 0.8;' }); })(); root.add(dust);
  // the star core: a white ball in a cage of rings
  const core = new THREE.Group(), ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 4), new THREE.ShaderMaterial({ uniforms: { uTime }, vertexShader: 'varying vec3 vN, vE; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -v.xyz; gl_Position = projectionMatrix * v; }', fragmentShader: `uniform float uTime; varying vec3 vN, vE; ${FBM} void main() { float k = max(0.0, dot(normalize(vN), normalize(vE))), f = fbm(normalize(vN) * 3.0 + uTime * 0.6); gl_FragColor = vec4(mix(vec3(0.05, 0.5, 2.6), vec3(1.6, 3.2, 5.0), pow(k, 1.6) * smoothstep(0.3, 0.8, f)), 1.0); }` })); [0, 1, 2].forEach((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.07, 8, 48), new THREE.MeshStandardMaterial({ color: 0x8b93a5, metalness: 1, roughness: 0.3, emissive: 0x2a6cff, emissiveIntensity: 0.8 })); r.rotation.set(i * 1.05, i * 1.2, 0); core.add(r); }); core.add(ball); root.add(core); core.visible = false;

  // ---- what every moment of the hall needs
  const S = { door: 0, lamps: 1, alarm: 1, dead: 0, core: null }; let list = [], clock = null; const ahead = new THREE.Vector3(); // uAlong: the haze hangs in sheets across the hall, so it is gone for a camera that looks along them
  function dress(t, more = {}) { // the lamps, the light from the hole, shadows; before the camera is known
    Object.assign(S, { door: 0, lamps: 1, alarm: 1, dead: 0, core: null, plate: false, ids: [], glare: 1, beacon: null, lamp: null, raid: false }, more); uTime.value = t; dust.time.value = t; list = [];
    uDoor.value = S.door; uBeam.value = S.door; behind.visible = S.door > 0.01; for (const h of haze) h.visible = S.door > 0.01;
    for (let i = 0; i < 12; i++) { const out = clamp(S.dead * 7.5 - (5 - (i >> 1))), k = S.lamps * (1 - out) * (0.75 + 0.25 * Math.sin(t * 5.2 - (i >> 1) * 0.9)) * (i === 5 && Math.sin(t * 1.3) + Math.sin(t * 2.9) > 1.2 ? 0.3 + 0.3 * Math.sin(t * 41) : 1), c = mix3(AMBER, RED, S.alarm);
      if (S.lamp) { const [f, own] = S.lamp(i, t); uGlow.value[i].set(...own).multiplyScalar(5 * f); tubes.setColorAt(i, new THREE.Color(...own).multiplyScalar(9 * f).addScalar(0.9 * f)); continue; }
      const beat = clock === null || S.alarm < 0.5 ? 1 : 0.25 + 1.5 * Math.max(0, Math.sin((clock - (i >> 1) * 0.05) * Math.PI * 1.5)) ** 2; // the alarm: with the film's clock all lamps swell on every beat
      uGlow.value[i].set(...c).multiplyScalar(5 * k * beat); tubes.setColorAt(i, new THREE.Color(...c).multiplyScalar(9 * k * beat).addScalar(0.9 * k * beat)); }
    tubes.instanceColor.needsUpdate = true; uGlow.value[12].set(0, 0, 0); uGlow.value[13].set(0, 0, 0); wreck.visible = S.raid;
    if (S.beacon !== null && clock !== null) { const a = clock * Math.PI * 1.5, p = [Math.sin(a) * (WIDE - 3), HIGH - 5, S.beacon + Math.cos(a) * 5]; uLamp.value[13].set(...p); uGlow.value[13].set(...RED).multiplyScalar(46); } // a warning light that turns under the roof
    core.visible = !!S.core; if (S.core) { core.position.set(...S.core); core.rotation.set(t * 0.7, t * 1.1, 0); uLamp.value[12].set(...S.core); uGlow.value[12].set(...BLUE).multiplyScalar(26); list.push({ p: S.core, size: 5, k: 0.3, colour: [0.35, 1.0, 2.6] }); }
    P.show(S.ids); for (const [id, m] of Object.entries(shades)) { m.visible = S.ids.includes(id); if (m.visible) { const h = P.spot(id, 'Hip'); m.position.x = h[0]; m.position.z = h[2]; } }
    for (const id of S.ids) for (const p of P.eyes(id)) list.push({ p, size: 0.24, k: 0.8, hard: 1, colour: [2.4, 0.42, 0.1] });
  }
  const people = (at, o = {}) => lights.set({ at, key: ['#ffd0a4', 2.6, 5, 7, 10], red: ['#ff3a1c', 2.4, -9, 3, 3], blue: ['#4a62ff', 1.1, 7, -3, 6], back: ['#ff7f32', 0.4 + 5.2 * S.door, 1, 7, -11], sky: ['#6b3f28', '#140a18', 0.45], ...o });
  const FILM = { reach: 40, blur: 0.004, glow: 0.09, from: 0.9, light: 0.85, tint: [1.05, 0.98, 0.86], pale: 0.14, dark: 0.42, grain: 0.03, shade: [0.003, 0.0012, 0.0012] };

  // ---- the plate falls in
  const FALL = 3.3, torch = (k) => { const a = -Math.PI * 0.35 + k * Math.PI * 2; return [HOLE[0] + Math.cos(a) * HOLE[2], Math.max(0.3, HOLE[1] + Math.sin(a) * HOLE[2]), END + 0.3]; };
  function lay(t) { const k = clamp((t - FALL) / 0.62); plate.position.set(0, 0, END - 1); plate.rotation.x = k * k * (Math.PI / 2 - 0.03) - (k >= 1 ? 0.05 * Math.exp(-(t - FALL - 0.62) * 7) * Math.abs(Math.sin((t - FALL - 0.62) * 16)) : 0); plate.position.z += k * 1.6; }
  const cut = new THREE.Mesh(new THREE.TorusGeometry(HOLE[2], 0.16, 6, 120), new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uHeat: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.0); p.y = max(p.y, 0.1); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform float uK, uHeat; varying vec2 vUv; void main() { float a = uK - vUv.x; gl_FragColor = vec4(step(0.0, a) * uHeat * mix(vec3(1.6, 0.35, 0.05), vec3(14.0, 7.0, 2.4), exp(-a * 7.0)), 1.0); }' })); cut.position.set(HOLE[0], HOLE[1], END + 0.1); cut.rotation.z = -Math.PI * 0.35; root.add(cut);
  const ways = { grimm: [0, -4, 5.1, 'walk', 0], echo: [6.6, -11, 5.1, 'elegant', 0.35], viktor: [-6.4, -10, 5.1, 'walk', 0.6], rivet: [-2.6, -17, 5.1, 'stroll', 0.15] }; // x, how far behind him, speed, walk, out of step by
  const come = (t) => { const w = (t - 4.1) * 5.1; for (const [id, [x, back, , move, off]] of Object.entries(ways)) { const z = END - 5 + back + w + 4; P.put(id, { x: x * span(z, END - 4, END + 12), z, yaw: 0 }); P.walk(id, move, w + off * 6, { fist: 0.4, turns: { Head: [[0, 1, 0, id === 'grimm' ? 0 : Math.sin(t * 0.8 + off * 9) * 0.3]] } }); } };
  const knock = {
    hits: [{ t: FALL + 0.6, kind: 'land', power: 2 }],
    enter() { sparks.clear(); for (let i = 0; i < 60; i++) { const t = 0.5 + i / 60 * 2.6; sparks.burst({ t, p: torch(i / 60), n: 6, speed: 13, up: 2, life: 1, toward: [0, 0.1, 0.9], fall: 10, size: 0.03 }); }
      for (let i = 0; i < 24; i++) sparks.burst({ t: FALL + 0.05 + i * 0.02, p: torch(i / 24), n: 7, speed: 20, up: 3, life: 1.6, toward: [0, 0.2, 0.8], fall: 9 }); sparks.burst({ t: FALL + 0.62, p: [0, 0.4, END + 14], n: 130, speed: 22, up: 5, life: 1.3, fall: 12, spread: 16 }); for (let i = 0; i < 40; i++) sparks.burst({ t: 5 + i * 0.2, p: torch(0.15 + (i * 0.37) % 0.6), n: 5, speed: 5, life: 1.2, fall: 8 }); },
    at(t) {
      const walk = t > 4, cutting = clamp((t - 0.5) / 2.6); if (walk) come(t); lay(t); plate.visible = true; sparks.show(t);
      dress(t, { alarm: clock === null || t > FALL + 0.6 ? 1 : 0, beacon: t > FALL + 0.6 ? -34 : null, door: t < FALL ? 0.0 : span(t, FALL, FALL + 0.7) * (1 + 1.6 * Math.exp(-(t - FALL) * 1.4)), lamps: 0.75, ids: walk ? Object.keys(ways) : [] }); cut.visible = true; cut.material.uniforms.uK.value = cutting; cut.material.uniforms.uHeat.value = t < FALL ? 1 : 0.25 + Math.exp(-(t - FALL) * 0.6);
      if (cutting > 0 && cutting < 1) { const p = torch(cutting); list.push({ p: [p[0], p[1], p[2] + 3], size: 5 + Math.sin(t * 63) * 1.2, k: 0.9 + 0.4 * Math.sin(t * 47), hard: 0.4, colour: [3.4, 2.2, 1.3] }); uLamp.value[13].set(p[0], p[1], p[2] + 2.5); uGlow.value[13].set(1, 0.6, 0.3).multiplyScalar(18 + 7 * Math.sin(t * 51)); }
      const g = P.who.grimm.home.position.z, bang = t > FALL + 0.6 ? Math.exp(-(t - FALL - 0.6) * 5) : 0; people([0, 6, walk ? g : -40], { key: ['#ffc79a', 1.5 + 1.1 * span(t, 6, 11), 5, 7, 10] });
      const k = span(t, 3.6, 13), z = t < 4 ? mix(-24, -27, t / 4) : mix(-27, -9.5, k), y = mix(3.4, 4.6, k), h = hold(t, 1 + bang * 14);
      return { eye: [mix(-3.5, 2.2, span(t, 0, 13)) + h[0], y + h[1], z], look: [h[0] * 0.5, mix(8, 7.2, k), Math.min(-40, walk ? g : -58)], fov: 40, focus: walk ? Math.max(8, z - g + 6) : 40, film: { ...FILM, light: 0.85 + bang * 0.5 }, faces: { grimm: { mood: 'anger' } } };
    },
  };

  // ---- their captain, close
  const grimm = {
    hits: [], enter() { sparks.clear(); for (let i = 0; i < 40; i++) sparks.burst({ t: i * 0.2, p: torch(0.15 + (i * 0.37) % 0.6), n: 5, speed: 5, life: 1.2, fall: 8 }); P.shadow('grimm'); },
    leave() { P.shadow(null); },
    at(t, params) {
      const p = params ?? {}, z = -18; P.put('grimm', { z, yaw: 0.02 }); P.stand('grimm', 'idle', t * 0.62, { fist: 0.35, turns: { NeckTwist01: [[1, 0, 0, -0.08]], Head: [[1, 0, 0, 0.04 + (p.headPitch ?? 0) + (p.jawOpen ?? 0) * 0.03], [0, 1, 0, 0.06 - 0.16 * span(t, 0, 1.6) + (p.headYaw ?? 0)], [0, 0, 1, -0.03 + (p.headRoll ?? 0)]] } });
      P.put('echo', { x: 5.2, z: z - 11, yaw: -0.3 }); P.stand('echo', 'idle', t * 0.8 + 1.1, { turns: { Head: [[0, 1, 0, 0.1 * Math.sin(t * 0.7)]] } }); P.put('viktor', { x: -5.4, z: z - 12, yaw: 0.25 }); P.stand('viktor', 'idle', t * 0.7 + 0.4, { turns: { Head: [[0, 1, 0, 0.2 * Math.sin(t * 0.5 + 2)]] } }); P.put('rivet', { x: -11, z: z - 22, yaw: 0.2 }); P.stand('rivet', 'idle', t * 0.7 + 2);
      lay(99); sparks.show(t); dress(t, { door: 0.75, lamps: 1, beacon: -24, ids: ['grimm', 'echo', 'viktor', 'rivet'] }); cut.visible = true; cut.material.uniforms.uK.value = 1; cut.material.uniforms.uHeat.value = 0.3;
      const head = P.spot('grimm', 'Head'), hd = hold(t, 0.7), d = mix(11, 8.8, ease(t / 7.5));
      people(head, { key: ['#ffcb9a', 4.2, 4, 4.5, 8], red: ['#ff3a1c', 4 * (0.8 + 0.2 * Math.sin(t * 1.3)), -8, 1.5, 3.5], blue: ['#4a5cff', 0.9, 4, -5, 5], back: ['#ff7a2a', 3.4, 2, 6, -7] });
      return { eye: [head[0] - 1.1 + hd[0], head[1] - 0.9 + hd[1], head[2] + d], look: [head[0] + 0.1, head[1] - 0.35, head[2]], fov: 25, focus: d + 1.8, film: { ...FILM, reach: 14, blur: 0.0075 }, faces: { grimm: { mood: 'anger' } } };
    },
  };

  // ---- crew against pirates: three fights at once, the camera goes from one to the next
  // a duel's own x (from the crew's side to the pirates') lies in the hall at `turn` about up; time: when it begins in the chapter
  const DUELS = [{ a: 'punk-woman', b: 'echo', at: [5.5, -31], turn: Math.PI / 2 - 0.55 }, { a: 'punk-man', b: 'viktor', at: [-6.5, -40], turn: Math.PI / 2 + 0.5 }, { a: 'warrior', b: 'grimm', at: [0, -8], turn: Math.PI / 2 - 0.75 }];
  // told twice: to the end, and `up`, the same blows at the same times but Nyx and Spike take the last one standing. The films cut the fight up: they are up until the
  // shot in which they go down (Phex: "fix the situation where Nyx and Spike lie and knock them off in the later two shots, without messing up the music")
  let told = null, toldUp = null;
  function tell(up = false) {
    let told = null; const last = up ? { push: 1.2, amp: 2.4 } : { then: 'fly' };
    const make = (n) => { const D = DUELS[n]; for (const id of [D.a, D.b]) P.put(id, {}); return createDuel({ id: D.a, actor: P.who[D.a].actor, size: P.who[D.a].size }, { id: D.b, actor: P.who[D.b].actor, size: P.who[D.b].size }); };
    const start = (d, gap) => { d.both.forEach((f, i) => { f.x0 = -f.dir * gap / 2; f.play(0, 'idle'); f.play(3 + i * 0.15, 'guard', { fade: 0.4 }); }); };
    { const d = make(0), { A, B, blow, close } = d; start(d, 11); let t = close(3.4, 5, [0.6, 0.4]); // Nyx and Echo, quick
      t = blow(A, B, t, 'jab', { push: 0.3, amp: 1.5 }) + 0.02; t = blow(A, B, t, 'cross', { then: 'block', push: 0.4 }) + 0.05; t = blow(A, B, t, 'kick', { push: 1.6, amp: 2.2, power: 1.2 }) + 0.1; t = close(t, 5, [0.3, 0.7]);
      t = blow(B, A, t, 'jab', { then: 'block', push: 0.3 }); t = blow(B, A, t, 'cross', { push: 0.5, amp: 1.8 }) + 0.1; t = blow(A, B, t, 'hook', { push: 0.8, amp: 2 }) + 0.2; t = close(t, 5, [0.5, 0.5]); t = blow(B, A, t, 'jab', { push: 0.3 }) + 0.3; t = blow(A, B, t, 'jab', { then: 'block', push: 0.3 }) + 0.3; t = blow(B, A, t, 'kick', { push: 4, power: 1.4, ...last }); if (!up) B.play(t + 0.4, 'idle', { fade: 0.5 }); d.F = d.finish(40, 99); told = [d]; }
    { const d = make(1), { A, B, blow, close } = d; start(d, 13); let t = close(3.6, 5, [0.7, 0.3]); // Spike and Viktor, wild
      t = blow(B, A, t, 'jab', { then: 'block', push: 0.3 }) + 0.1; t = blow(A, B, t, 'hook', { push: 0.7, amp: 2 }) + 0.2; t = blow(B, A, t, 'cross', { push: 0.6, amp: 2 }) + 0.4; t = Math.max(t, 9.2); t = blow(A, B, t, 'jab', { push: 0.2, amp: 1.6 }) - 0.05; t = blow(A, B, t, 'jab', { push: 0.2, amp: 1.6 }) - 0.05; t = blow(A, B, t, 'cross', { then: 'hitBody', at: 'Spine02', push: 0.6, amp: 1.8 }) + 0.1;
      t = blow(B, A, t, 'hook', { speed: 0.8, push: 5, power: 1.6, ...last }); if (!up) B.play(t + 0.4, 'idle', { fade: 0.5 }); d.F = d.finish(40, 99); told.push(d); }
    { const d = make(2), { A, B, blow, close } = d; start(d, 13); let t = close(5.2, 7.5, [0.5, 0.5]); A.play(t, 'guard'); t = close(11.6, 5.3, [0.8, 0.2]) + 0.1; // Ivan and Grimm, heavy
      t = blow(A, B, t, 'cross', { then: 'block', push: 0.3, power: 0.9 }) + 0.05; t = blow(A, B, t, 'kick', { then: 'hitBody', at: 'Spine02', push: 0.7, amp: 1.2, power: 1.2 }) + 0.15; t = blow(A, B, t, 'jab', { push: 0.1, amp: 0.7, power: 0.8 }) + 0.05; t = blow(B, A, t, 'cross', { then: 'hitBody', at: 'Spine02', push: 0.8, amp: 1.9, power: 1.2 }) + 0.35;
      t = blow(B, A, t, 'hook', { speed: 0.62, then: 'fly', push: 6, power: 2 }); const last = d.events.findLast((e) => e.kind === 'hit').t; B.play(t + 0.2, 'idle', { fade: 0.7 }); d.F = d.finish(40, last); d.last = last; told.push(d); }
    // the film's time to the fights' time: slow where the last blow lands
    const warp = [0]; for (let s = 0, i = 1; i <= 25 * 60; i++) { const L = told[2].last; s += (s > L - 0.22 && s < L + 0.5 ? 0.28 : 1) / 60; warp.push(s); } told.warp = (t) => { const x = clamp(t * 60, 0, warp.length - 1), i = Math.floor(x); return mix(warp[i], warp[Math.min(i + 1, warp.length - 1)], x - i); };
    told.back = (s) => { const i = warp.findIndex((x) => x >= s); return i < 0 ? 1e3 : i / 60; };
    told.hits = told.flatMap((d, n) => d.F.events.map((e) => ({ t: told.back(e.t), kind: e.kind, power: e.power * (n === 2 ? 1 : 0.7), p: spotIn(n, e.p), n }))).sort((x, y) => x.t - y.t); return told;
  }
  const spotIn = (n, [x, y, z]) => { const { at: [cx, cz], turn: a } = DUELS[n], c = Math.cos(a), s = Math.sin(a); return [cx + x * c + z * s, y, cz - x * s + z * c]; };
  function stage(n, s, all = told) { const d = all[n], D = DUELS[n]; return d.F.at(s).map((f, i) => { const id = i ? D.b : D.a, [x, , z] = spotIn(n, [f.x, 0, 0]); P.put(id, { x, z, yaw: D.turn + f.dir * Math.PI / 2 }); P.pose(id, f.pose, f.extra); return [x, z]; }); }
  const between = (n) => { const a = P.spot(DUELS[n].a, 'Hip'), b = P.spot(DUELS[n].b, 'Hip'); return [(a[0] + b[0]) / 2, 5.4, (a[2] + b[2]) / 2]; };
  const side = (n, way, up, far) => { const a = DUELS[n].turn + way, m = between(n); return [m[0] + Math.sin(a) * far, up, m[2] + Math.cos(a) * far]; }; // from the side of a duel: way 0 looks straight across it
  const ready = () => { if (told) return; told = tell(); toldUp = tell(true); fight.hits = told.hits; };
  const brawl = (up = false, only = null) => ({ // only: the camera stays with this one of its shots
    hits: [], get told() { return told; },
    enter() { ready(); sparks.clear(); for (const h of (up ? toldUp : told).hits) if (h.kind !== 'land') sparks.burst({ t: h.t, p: h.p, n: Math.round(26 + 34 * h.power), speed: 9 + 7 * h.power, up: 1, life: 0.55, colour: h.kind === 'block' ? [2, 5, 9] : [9, 4.6, 1.4], size: 0.03, fall: 7 }); else sparks.burst({ t: h.t, p: h.p, n: 40, speed: 9, up: 1.5, life: 0.8, colour: [1.6, 0.8, 0.4], size: 0.05, fall: 3, spread: 4 }); },
    at(t) {
      const all = up ? toldUp : told, { hits } = all, s = all.warp(t); [0, 1, 2].forEach((n) => stage(n, s, all)); P.put('rivet', { x: 10, z: -44, yaw: 0.4 }); P.stand('rivet', 'idle', t); lay(99); sparks.show(t);
      dress(t, { door: 0.8, lamps: 1.1, beacon: -22, ids: ['warrior', 'grimm', 'punk-woman', 'echo', 'punk-man', 'viktor'] }); cut.visible = true; cut.material.uniforms.uK.value = 1; cut.material.uniforms.uHeat.value = 0.3;
      for (const h of hits) if (h.kind !== 'land' && t >= h.t && t < h.t + 0.16) list.push({ p: h.p, size: 0.9 + 0.8 * h.power, k: 1 - (t - h.t) / 0.16, colour: h.kind === 'block' ? [1.2, 3, 5] : [5, 2.8, 1.2] });
      const shot = only ?? (t < 4 ? 0 : t < 9 ? 1 : t < 12.6 ? 2 : t < 21 ? 3 : 4), u = Math.min(t, 9);
      const jolt = hits.reduce((k, h) => (t >= h.t && t < h.t + 0.5 ? k + h.power * Math.exp(-(t - h.t) * 10) * (h.n === Math.max(0, Math.min(2, shot - 1)) ? 1 : 0.15) : k), 0), hd = hold(t, 1 + jolt * 5); let eye, look, fov = 0, focus; // fov 0: as wide as the two of them need
      if (shot === 0) { const a = P.spot('warrior', 'Head'); eye = [a[0] + 4.6 - t * 0.35, 8.6, a[2] + 12 - t * 0.5]; look = [-0.8, 6.6, -26]; fov = 44; focus = 26; } // over the crew's shoulders
      if (shot === 1) { const m = between(0); eye = side(0, 0.35 - (u - 4) * 0.12, 4.4, 17 - (u - 4) * 0.4); look = m; } // Nyx and Echo
      if (shot === 2) { const m = between(1); eye = side(1, -0.45 + (t - 9) * 0.12, 6.4, 15.5); look = [m[0], 5.6, m[2]]; } // Spike and Viktor
      if (shot === 3) { const m = between(2), k = span(s, all[2].last - 0.7, all[2].last); eye = side(2, 0.15 + (t - 12.6) * 0.05 + 0.25 * k, mix(5.4, 2.6, k), mix(17, 14, k)); look = [m[0], mix(5.6, 6, k), m[2]]; } // Ivan and Grimm
      if (shot === 4) { const g = P.spot('grimm', 'Head'), a = DUELS[2].turn - Math.PI / 2; eye = [g[0] + Math.sin(a) * 9.6 + 0.8, 5.6 + (t - 21) * 0.12, g[2] + Math.cos(a) * 9.6]; look = [g[0], g[1] - 1.1, g[2]]; fov = 30; focus = 12; } // he looks down at him
      eye = [clamp(eye[0], -WIDE + 4.2, WIDE - 4.2) + hd[0], eye[1] + hd[1], eye[2]]; const far = Math.hypot(...eye.map((x, i) => x - look[i])); focus ??= far + 4; if (!fov) { const D = DUELS[shot - 1], a = P.spot(D.a, 'Hip'), b = P.spot(D.b, 'Hip'); fov = clamp(2 * Math.atan(Math.max(5.7, (Math.hypot(a[0] - b[0], a[2] - b[2]) / 2 + 5) / 1.7) / far) * 180 / Math.PI, 26, 62); } people([look[0], 6, look[2]], shot === 4 ? { key: ['#ffcb9a', 3.4, 4, 6, 9] } : {});
      const mood = all[2].F.mood(s); return { eye, look: [look[0] + hd[0], look[1] + hd[1], look[2]], fov, focus, film: { ...FILM, reach: 26, blur: 0.005 }, faces: { warrior: { mood: 'anger', pain: s > all[2].last ? 1 : mood[0].pain }, grimm: { mood: shot === 4 ? 'neutral' : 'anger', pain: mood[1].pain * 0.5 } }, shot };
    },
  }), fight = brawl(), bout = brawl(true), nyx = brawl(false, 1);

  // ---- Rivet carries the star core out, and the lights go with it
  const fallen = () => { const s = told.warp(25); [0, 1, 2].forEach((n) => { stage(n, s); const o = P.who[DUELS[n].a].home, h = P.spot(DUELS[n].a, 'Hip'), to = [7.5, -7.5, -6][n]; o.position.x += to - h[0]; o.updateMatrixWorld(true); }); };
  const RUN = 13.5, corePath = (t) => 34 - t * RUN;
  const coreShot = {
    hits: [], enter() { ready(); sparks.clear(); },
    at(t) {
      const z = corePath(t) + (t > 3.6 ? 14 : 0); P.put('rivet', { x: 1.2, z, yaw: Math.PI }); P.walk('rivet', 'carry', t * RUN, { fist: 0.1 });
      fallen(); // the crew lies along the walls; the pirates run ahead
      const away = [['grimm', -3.4, -10], ['echo', 5, -15], ['viktor', -7, -13]]; for (const [id, x, ahead] of away) { P.put(id, { x: x * span(-(z + ahead), 58, 44) + 0, z: z + ahead, yaw: Math.PI }); P.walk(id, 'jog', t * RUN + ahead, { fist: 0.6 }); }
      const L = P.spot('rivet', 'L_Hand'), R = P.spot('rivet', 'R_Hand'), at = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2 + 0.7, (L[2] + R[2]) / 2 - 0.9]; lay(99); sparks.show(t);
      const first = t < 3.6; dress(t, { door: first ? 0.35 : 0.8, lamps: 1.1, dead: first ? 0 : clamp((t - 4) / 3), core: at, ids: first ? ['rivet'] : ['rivet', 'warrior', 'punk-man', 'punk-woman', ...away.map((x) => x[0])] }); cut.visible = true;
      const hd = hold(t * 1.4, 2); people(first ? P.spot('rivet', 'Hip') : [0, 5, z], first ? { key: ['#9fd0ff', 3.4, 1, 1, -8], red: ['#ff3a1c', 2.6, -9, 4, -3], blue: ['#3f7bff', 2.4, 6, -2, -6], back: ['#ff5a2a', 2, 1, 7, 9] } : { key: ['#ffc79a', 1.2, 4, 7, 10], blue: ['#4a8cff', 2.2, 0, 1, 2] });
      if (first) { const e = Math.min(z - 15, 4); return { eye: [-1.6 + hd[0], 3.4 + hd[1], z - mix(17, 10.5, t / 3.6)], look: [1, 6.4, z], fov: 38, focus: 20 + e * 0, film: { ...FILM, reach: 22, blur: 0.006 }, faces: {} }; }
      return { eye: [3 + hd[0], 3.2 + hd[1], 10 - (t - 3.6) * 0.8], look: [0, 6.2, -40], fov: 40, focus: 60, film: FILM, faces: { warrior: { mood: 'sadness', pain: 1 } } };
    },
  };

  // ---- only in the trailer (trailer.js): the corridor on a quiet night, the same corridor afterwards, the core alone in the dark
  const watch = {
    hits: [], enter() { sparks.clear(); },
    at(t) { const z = -14 - t * 3.4; P.put('punk-woman', { x: 1.5, z, yaw: Math.PI }); P.walk('punk-woman', 'stroll', t * 3.4, { fist: 0.2, turns: { Head: [[0, 1, 0, 0.35 * span(t, 2.6, 3.6)]] } }); lay(0); cut.visible = false;
      dress(t, { alarm: 0, lamps: 1.5, ids: ['punk-woman'] }); people([1.5, 6, z], { key: ['#ffd0a4', 2.6, 5, 9, 4], red: ['#ff9a4c', 1.4, -9, 4, 0], blue: ['#4a62ff', 0.7, 7, 2, 6], back: ['#ffb070', 1.6, -2, 7, -11] }); const hd = hold(t, 0.8);
      return { eye: [-3 + hd[0], 2.6 + hd[1], 6 - t * 1.6], look: [0.6, 5.4, -40], fov: 34, focus: 26 + t * 2, film: { ...FILM, reach: 30, blur: 0.006, light: 1.25 }, faces: {} }; },
  };
  // the crew runs to the hole, under the alarm
  const run = {
    hits: [], enter() { sparks.clear(); },
    at(t) { const W = 15, z = 26 - t * W; for (const [id, x, behind, off] of [['warrior', 0.4, 0, 0], ['punk-woman', 5.2, 4.5, 3], ['punk-man', -5.4, 6, 5]]) { P.put(id, { x, z: z + behind, yaw: Math.PI }); P.walk(id, 'jog', t * W + off, { fist: 0.6 }); } lay(0); cut.visible = false;
      dress(t, { lamps: 1.25, beacon: z - 6, ids: ['warrior', 'punk-woman', 'punk-man'] }); const b = Math.max(0, Math.sin((clock ?? t) * Math.PI * 1.5)) ** 2; people([0, 6, z], { key: ['#ffb08a', 1.3 + 1.2 * b, 3, 6, -10], red: ['#ff2a14', 1.4 + 4 * b, -9, 5, -3], blue: ['#5a78ff', 1.6, 8, 2, -3], back: ['#ff4a22', 2.5, 0, 8, 9] }); const hd = hold(t * 2.2, 3);
      return { eye: [-2.4 + hd[0], 3.6 + hd[1], z - 17 + t * 1.2], look: [0.3, 6, z], fov: 42, focus: 24, film: { ...FILM, reach: 26, blur: 0.006, light: 1.05 }, faces: { warrior: { mood: 'anger' } } }; },
  };
  // after the raid: the lamps fail one by one, cables spit sparks, smoke hangs under the roof; the crew gets back on its feet
  const SPITS = [[WIDE - 3.4, 13, -14], [-6, HIGH - 3.4, -31], [-WIDE + 3, 12, -9], [5, HIGH - 3.6, -44]], when = []; { const r2 = seeded(63); for (let i = 0; i < 30; i++) when.push({ t: 0.25 + i * 0.5 + r2() * 0.35, n: i % 4 === 3 ? 3 : (i * 7) % 3, big: 0.5 + r2() }); }
  const wreck = new THREE.Group(); root.add(wreck); wreck.visible = false; { const r2 = seeded(8), tone = (g, k) => { g.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; }, m = metal(), add = (g, k, at, turn) => { const o = new THREE.Mesh(tone(g, k), m); o.position.set(...at); o.rotation.set(...turn); wreck.add(o); return o; };
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, w = 0.8 + r2() * 3; add(new THREE.BoxGeometry(w, 0.18, 0.6 + r2() * 2.4), 1.2, [side * (4 + r2() * 8), 0.1 + r2() * 0.3, -50 + r2() * 58], [(r2() - 0.5) * 0.3, r2() * 6, (r2() - 0.5) * 0.35]); } // plates off the walls
    add(new THREE.BoxGeometry(6.5, 0.4, 8), 0.9, [8.2, HIGH - 5.2, -37], [0.1, 0.1, 0.75]); add(new THREE.BoxGeometry(5, 0.4, 6), 0.9, [-9.8, 3.1, -26], [0.2, 0.3, 1.1]); // two that hang and lean
    for (const [i, [x, y, z]] of SPITS.entries()) for (let j = 0; j < 3; j++) { const top = Math.abs(x) > 11 ? [Math.sign(x) * (WIDE - 1.5), y + 4, z - 1.5 + j] : [x - 2.5 + j * 2, HIGH - 0.4, z + j - 1], end = [x + (j - 1) * 0.8, y + (j ? 1 + j : 0), z + (j - 1) * 0.7], mid = [(top[0] + end[0]) / 2 + 0.8 - j * 0.7, Math.min(top[1], end[1]) - 0.7, (top[2] + end[2]) / 2 + 0.5]; add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([top, mid, end].map((p) => new THREE.Vector3(...p))), 20, 0.09, 6), 0.7, [0, 0, 0], [0, 0, 0]); } }
  const uSmoke = { value: new THREE.Vector3() }; for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(44, 20), new THREE.ShaderMaterial({ uniforms: { uSmoke, uTime }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uSmoke; uniform float uTime; varying vec2 vUv; ${FBM} void main() { float f = fbm(vec3(vUv * vec2(5.0, 2.6) + vec2(uTime * 0.05, -uTime * 0.03) + ${i}.3, uTime * 0.06 + ${i}.0)); float a = smoothstep(0.36, 0.72, f) * smoothstep(0.0, 0.7, vUv.y) * smoothstep(0.0, 0.2, 0.5 - abs(vUv.x - 0.5)) * smoothstep(0.0, 0.12, 1.0 - vUv.y); gl_FragColor = vec4(uSmoke * (0.5 + f), a * 0.42); }` })); o.position.set(0, 13.5, END + 8 + i * 10); o.renderOrder = -1; wreck.add(o); }
  const noise = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }, WARM = [1, 0.66, 0.36], COLD = [0.62, 0.8, 1];
  const failing = (i, t) => { const n = noise(i + 2), tick = noise(Math.floor(t * 17) + i * 13), spell = Math.sin(t * (0.9 + n) + i * 2.1) + 0.5 * Math.sin(t * 2.3 + i); // some are out, some hold, most fall out in spells and catch again
    if (i === 3 || i === 8) return [0.0, WARM]; if (i === 0 || i === 7) return [0.85 - 0.12 * tick, WARM]; if (i === 5) return [0.5 + 0.5 * Math.sin((clock ?? t) * 2.4), RED]; return [spell > 0.15 ? 1.3 : spell > -0.5 ? (tick > 0.55 ? 1.5 : 0.05) : 0.05, i % 3 ? WARM : COLD]; };
  const raid = {
    hits: when.map((w) => ({ t: w.t, kind: 'spark', power: w.big })), enter() { sparks.clear(); for (const w of when) sparks.burst({ t: w.t, p: SPITS[w.n], n: Math.round(16 + 26 * w.big), speed: 6 + 6 * w.big, up: 1, life: 1.5, fall: 9, colour: w.n === 1 ? [10, 8, 5.4] : [10, 5.2, 1.6], size: 0.035 }); },
    at(t) {
      const slow = Math.max(0, Math.min(1.4, t - 6.2)), way = 2.1 * (Math.min(t, 6.2) + slow - slow * slow / 2.8), z = -2 - way, stop = ease(span(t, 6.4, 8.4)); // Ivan limps, slows down and stands
      P.put('warrior', { x: 1.6, z, yaw: Math.PI }); P.pose('warrior', mixPose(P.walked('warrior', 'limp', way), P.stood('breathe', t), stop), { fist: 0.2 + 0.3 * stop });
      P.put('punk-man', { x: -7, z: -20, yaw: 2.6 }); P.pose('punk-man', mixPose(P.stood('getUp', Math.min(1.48, 0.1 + t * 0.3)), P.stood('breathe', t), ease(span(t, 4.2, 6)))); /* he gets up */ P.put('punk-woman', { x: 7.6, z: -27, yaw: -2.3 }); P.stand('punk-woman', 'breathe', t * 0.8, { turns: { Head: [[0, 1, 0, 0.3 * Math.sin(t * 0.5 + 1)]] } });
      lay(99); sparks.show(t); dress(t, { door: 0.42, raid: true, lamp: failing, ids: ['warrior', 'punk-man', 'punk-woman'] }); cut.visible = true; cut.material.uniforms.uK.value = 1; cut.material.uniforms.uHeat.value = 0.22 + 0.05 * Math.sin(t * 3);
      let flash = 0; for (const w of when) { const u = t - w.t; if (u < 0 || u > 0.5) continue; const k = Math.exp(-u * 9) * (0.6 + 0.4 * Math.sin(u * 90)) * w.big, c = w.n === 1 ? [0.5, 0.75, 1] : [1, 0.62, 0.3]; list.push({ p: SPITS[w.n], size: 2.6 * w.big, k, hard: 1, colour: c.map((x) => x * 4) }); if (k > flash) { flash = k; uLamp.value[13].set(...SPITS[w.n]); uGlow.value[13].set(...c).multiplyScalar(22 * k); } }
      const lit = (failing(4, t)[0] + failing(6, t)[0] + failing(2, t)[0]) / 3; uSmoke.value.set(0.085, 0.07, 0.066).multiplyScalar(0.6 + 0.6 * lit + 0.35 * flash); people([1, 6, z], { key: ['#ffd2a0', 0.9 + 1.5 * lit + 2 * flash, 6, 8, 5], red: ['#ff5a2c', 0.8 + 0.8 * Math.sin((clock ?? t) * 2.4) ** 2, -9, 4, 0], blue: ['#7fa4ff', 1 + flash * 2, 8, 3, 4], back: ['#ff9a4c', 3.2, 0, 7, -11] });
      const hd = hold(t, 1.2), k = ease(t / 9); return { eye: [mix(-6.2, -2.4, k) + hd[0], mix(3.6, 5.8, k) + hd[1], mix(12, 5, k)], look: [mix(1.2, 0.6, k), mix(6.4, 7.6, k), -40], fov: 42, focus: 34, film: { ...FILM, reach: 50, light: 1.2, glow: 0.12, grain: 0.03 }, faces: { warrior: { mood: 'anger', pain: 0.3 } } };
    },
  };
  return { root, chapters: { knock, grimm, fight, bout, nyx, core: coreShot, watch, run, raid }, flash(cam) { uAlong.value = Math.abs(cam.getWorldDirection(ahead).z) ** 4; flashes.show(list, cam); }, set clock(v) { clock = v; }, show(on) { root.visible = on; if (!on) P.show([]); }, HOLE, END };
}
