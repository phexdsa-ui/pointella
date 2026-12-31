// The deep space round the galaxy, and its systems up close as they would really look (games/galaxy-designer.html, docs/galaxy-designer.md).
// scene.js draws the galaxy itself; this draws what is behind it, between it and in it, in one of three styles.
//
//   const deep = createDeep(engine, base)     base: a galaxy of buildGalaxy; its seed says what sky it has
//     deep.root                 everything but the sky; deep.sky lies round the camera
//     deep.style(id)            'dots' | 'real' | 'neon' | 'tact' (STYLES); the last is Neon without gas and without what lies in the void: tactical.js lies over it
//     deep.show(gal, shape, things)     the galaxy as it stands, and what lies in its void (thingsOf, lms/galaxy-void.js)
//     deep.draw(t, cam, mid, dist, still)     before every picture; mid: the galaxy's point in the middle of it
//     deep.near                 ids of the systems that stand there with their planets now
//     deep.size(px)   deep.again()     the picture's height; the sky once more, after the graphics memory was lost
//     deep.dispose()
//
// Suns, planets, moons and holes are not models: each is one square that faces you, and the graphics card works out the ball in it, its
// light, its air and its ring for every dot of the screen. So a planet is round at any size, and all of them are one draw call.
import * as THREE from 'three';
import { ARMS, CORE, ISLAND, frontAt, frontAngle, islandAngle, islandAt, wildAt } from '../lms/galaxy.js';
import { REGIONS, regionMid } from '../lms/galaxy-shape.js';
import { TEAMS } from '../lms/rules.js';
import { planOf } from '../lms/system-plan.js';
import { BELT_LOOK } from '../lms/system-looks.js';
import { beltSpots } from '../lms/belt-shapes.js';
import { REF_R } from '../lms/system.js';
import { LIGHTS, NOISE, worldLight } from '../../src/engine/worlds.js';
import { UNIT } from './scene.js';

export const STYLES = Object.freeze({ dots: { name: 'Dots' }, real: { name: 'Realistic' }, neon: { name: 'Neon' }, tact: { name: 'Tactical' } });
const TAU = Math.PI * 2, ROOM = 0.03 * UNIT, NEAR = 44, BODIES = 640; // ROOM: a system's edge in the picture; NEAR: systems at most that stand there with their planets
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const hue = (h, s = 0.7, l = 0.55) => { const f = (n) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const dice = (seed) => { let s = (seed >>> 0) % 2147483646 + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); r.bell = () => (r() + r() + r() - 1.5) / 1.5; return r; };
const SUN = { yellow: [1, 0.8, 0.5], red: [1, 0.42, 0.22], blue: [0.58, 0.75, 1], twin: [1, 0.84, 0.6], pulsar: [0.78, 0.84, 1], hole: [1, 0.62, 0.32] }, SUN_R = { yellow: 0.034, red: 0.027, blue: 0.043, twin: 0.03, pulsar: 0.013, hole: 0.026 };
const WORLD = { mint: [0, [0.16, 0.42, 0.24]], sky: [2, [0.42, 0.68, 0.86]], amber: [3, [0.85, 0.64, 0.38]], peri: [2, [0.32, 0.4, 0.86]], coral: [4, [0.76, 0.37, 0.22]], lilac: [3, [0.66, 0.5, 0.82]], rose: [4, [0.7, 0.42, 0.42]], ink: [6, [0.6, 0.62, 0.66]] }; // a planet's look -> what kind of world (WORLDS below), its colour

let grain = null; // four soft patterns that go on without a seam, made once for the page: the gas reads them instead of working them out
function patterns() {
  if (grain) return grain; const N = 256, d = new Uint8Array(N * N * 4), r = dice(99), P = 64, g = Array.from({ length: 4 }, () => Float32Array.from({ length: P * P }, r));
  const at = (k, x, y, p) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), G = g[k], o = (m, n) => G[(n % p) * P + m % p]; return (o(i, j) * (1 - a) + o(i + 1, j) * a) * (1 - b) + (o(i, j + 1) * (1 - a) + o(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 4; k++) { let v = 0, a = 0.5; for (let p = 4; p <= 64; p *= 2) { const n = at(k, x / N * p, y / N * p, p); v += a * (k === 1 ? 1 - Math.abs(n * 2 - 1) : n); a *= 0.55; } d[(y * N + x) * 4 + k] = Math.max(0, Math.min(255, v * 235)); }
  grain = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); Object.assign(grain, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true }); return grain;
}

const SQUARE = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), CORNERS = [0, 1, 2, 0, 2, 3];
const OVER = { transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false }; // what a shader gives back is added, less what its alpha covers

export function createDeep(engine, base) {
  const root = new THREE.Group(), sky = new THREE.Group(), made = new Set(), U = { uTime: { value: 0 }, uScale: { value: 500 }, uNeon: { value: 0 }, uGrain: { value: patterns() }, uCell: { value: 0.1 }, uMix: { value: 0 }, uFloor: { value: -1 } };
  const cloth = (vertexShader, fragmentShader, uniforms = {}, more = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader, fragmentShader, ...OVER, ...more }); made.add(m); return m; };
  const put = (o, order, to = root) => { o.frustumCulled = false; o.renderOrder = order; to.add(o); return o; };
  const cards = (mat, order) => put(new THREE.Mesh(new THREE.InstancedBufferGeometry(), mat), order);
  function deal(mesh, n, attrs, most = n) { // one square for each row of the lists
    mesh.geometry.dispose(); const g = mesh.geometry = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(SQUARE, 3)); g.setIndex(CORNERS); g.instanceCount = n;
    for (const [k, [w, list]] of Object.entries(attrs)) { const a = new THREE.InstancedBufferAttribute(list instanceof Float32Array ? list : new Float32Array(list), w); if (most > n) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } mesh.visible = n > 0 || most > n;
  }
  const strew = (p, attrs) => { p.geometry.dispose(); const g = p.geometry = new THREE.BufferGeometry(); for (const [k, [w, list]] of Object.entries(attrs)) g.setAttribute(k, new THREE.Float32BufferAttribute(list, w)); };
  let style = 'dots', bare = false, gal = null, shape = null, things = [], near = [], stale = true, seen = '';

  // ---- the sky: worked out once into the six sides of a box, then only looked up
  const r0 = dice(base.seed * 7919 + 3), PAIRS = [[0.6, 0.86], [0.55, 0.04], [0.72, 0.5], [0.95, 0.62], [0.48, 0.78], [0.08, 0.64], [0.66, 0.9], [0.52, 0.12]], pair = PAIRS[(base.seed - 1) % PAIRS.length];
  const tone = { uA: { value: hue(pair[0], 0.65, 0.5) }, uB: { value: hue(pair[1], 0.7, 0.52) }, uAxis: { value: new THREE.Vector3(r0() - 0.5, (r0() - 0.5) * 0.5, r0() - 0.5).normalize() }, uSeed: { value: r0() * 40 } };
  const box = new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: false }), baker = new THREE.CubeCamera(0.1, 10, box), oven = new THREE.Scene();
  const bakeCloth = cloth('varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `${NOISE}${LIGHTS} uniform vec3 uA, uB, uAxis; uniform float uSeed, uNeon; varying vec3 vD;
    void main() { vec3 d = normalize(vD), p = d * 2.2 + uSeed, w = vec3(fbm(p), fbm(p + 5.2), fbm(p + 9.7)) - 0.5; float off = dot(d, uAxis), band = exp(-pow((off + w.x * 0.5) * 2.6, 2.0));
      float gas = fbm(p * 1.5 + w * 2.4), veil = smoothstep(0.38, 0.8, gas), dark = smoothstep(0.52, 0.86, ridge(p * 1.7 + w * 1.6)), dust = pow(noise(d * 170.0), 9.0) * band; float mixer = smoothstep(0.3, 0.7, fbm(p * 0.9 + 20.0 + w));
      vec3 tint = mix(uA, uB, mixer), c = vec3(0.006, 0.009, 0.02) + tint * veil * (0.26 + 0.42 * band) + mix(vec3(0.75, 0.8, 1.0), tint, 0.45) * band * band * 0.12 + tint * pow(veil, 3.0) * band * 0.35; c *= 1.0 - 0.72 * dark * (0.35 + 0.65 * band); c += dust * vec3(0.7, 0.75, 0.9) * 0.6 * (1.0 - dark); if (uNeon > 0.5) c = mix(vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(0.45, 0.75, 1.35), c, 0.45) * 0.55;
      gl_FragColor = vec4(sqrt(c), 1.0); }`, tone, { side: THREE.BackSide, transparent: false });
  oven.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), bakeCloth));
  const dome = put(new THREE.Mesh(new THREE.BoxGeometry(150, 150, 150), cloth('varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', 'uniform samplerCube uSky; varying vec3 vD; void main() { vec3 c = textureCube(uSky, vD).rgb; c *= c; float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (n - 0.5) / 255.0, 1.0); }', { uSky: { value: box.texture } }, { side: THREE.BackSide, transparent: false })), -10, sky);
  let baked = null; function bake() { const want = style; if (style === 'dots' || baked === want) return; baked = want; const was = engine.three.getRenderTarget(); baker.update(engine.three, oven); engine.three.setRenderTarget(was); }

  // far stars, in the sky and in the depth under the galaxy, where they drift against each other as you move
  const SPARK = `uniform float uScale, uTime, uNeon, uDots; attribute vec4 aSpark; attribute vec3 aCol; varying vec3 vC; varying float vS;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float px = aSpark.y > 0.0 ? aSpark.y * uScale / -mv.z : aSpark.x * uScale / 1400.0; px = max(px, 1.3); vS = px; vC = aCol * aSpark.z * (0.82 + 0.18 * sin(uTime * (0.6 + aSpark.w) + aSpark.w * 40.0)); gl_PointSize = px * (px > 3.0 && uDots < 0.5 ? 3.4 : 1.0); }`;
  const SPARKLE = `uniform float uNeon, uDots; varying vec3 vC; varying float vS; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q); if (d > 1.0) discard; float a;
      if (uDots > 0.5) a = 1.0 - smoothstep(0.55, 1.0, d); else if (vS <= 3.0) a = 1.0 - smoothstep(0.2, 1.0, d); else a = exp(-d * d * 26.0) * 1.6 + exp(-d * 5.5) * 0.4 * (1.0 - d) + (exp(-abs(q.x) * 34.0) + exp(-abs(q.y) * 34.0)) * pow(1.0 - d, 3.0) * 0.35;
      gl_FragColor = vec4(min(vC * a + vec3(max(0.0, a - 0.9)), 1.0), 0.0); }`;
  const dotted = { uDots: { value: 1 } }, spark = cloth(SPARK, SPARKLE, dotted), far = put(new THREE.Points(new THREE.BufferGeometry(), spark), -8, sky), deepStars = put(new THREE.Points(new THREE.BufferGeometry(), spark), -7);
  const HEAT = [[1, 0.72, 0.5], [1, 0.88, 0.72], [1, 1, 1], [0.8, 0.88, 1], [0.62, 0.76, 1]];
  { const r = dice(base.seed * 31 + 5), pos = [], sp = [], col = [], ax = tone.uAxis.value, v = new THREE.Vector3();
    for (let i = 0; i < 8000; i++) { do v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < 0.05 || v.y > 0.3); // you never look up from here
      v.normalize(); if (i % 2) v.addScaledVector(ax, -v.dot(ax) * (0.55 + 0.45 * r())).normalize(); // half of them along the band
      const big = Math.pow(r(), 14); pos.push(v.x * 70, v.y * 70, v.z * 70); sp.push(1.2 + big * 7, 0, 0.22 + 0.5 * r() * r() + big * 0.5, r()); col.push(...HEAT[Math.floor(r() * 5)]); }
    strew(far, { position: [3, pos], aSpark: [4, sp], aCol: [3, col] }); }
  { const r = dice(base.seed * 57 + 9), pos = [], sp = [], col = []; for (let i = 0; i < 1500; i++) { const big = Math.pow(r(), 9); pos.push((r() * 2 - 1) * 24, -1.5 - r() * 20, (r() * 2 - 1) * 24); sp.push(0, 0.028 + 0.03 * r() + big * 0.1, 0.25 + 0.45 * r(), r()); col.push(...HEAT[Math.floor(r() * 5)]); } strew(deepStars, { position: [3, pos], aSpark: [4, sp], aCol: [3, col] }); }
  const mist = put(new THREE.Points(new THREE.BufferGeometry(), spark), -9, sky); // the clouds of the sky, in dots
  { const r = dice(base.seed * 13 + 2), pos = [], sp = [], col = [], v = new THREE.Vector3(), m = new THREE.Vector3(), A = tone.uA.value, C = tone.uB.value;
    for (let k = 0; k < 64; k++) { const a = r() * TAU, y = -1 + r() * 1.15, w = Math.sqrt(Math.max(0, 1 - y * y)), wide = 0.05 + r() * 0.13, lean = r() * TAU, mix = r(), ray = 0.10 + 0.16 * r(); m.set(Math.cos(a) * w, y, Math.sin(a) * w);
      for (let i = 0; i < 260; i++) { const q = r.bell() * wide * 2.4, p = r.bell() * wide, c = mix + r.bell() * 0.5 > 0.5 ? A : C, bend = q * q * 3; v.copy(m); v.x += q * Math.cos(lean) - (p + bend) * Math.sin(lean); v.z += q * Math.sin(lean) + (p + bend) * Math.cos(lean); v.y += r.bell() * wide; v.normalize(); pos.push(v.x * 70, v.y * 70, v.z * 70); sp.push(2.2 + r() * 3.6, 0, ray * (0.5 + r()) * 3.4, r()); col.push(...c.map((x) => 0.15 + x * 0.85)); } }
    strew(mist, { position: [3, pos], aSpark: [4, sp], aCol: [3, col] }); }
  // other galaxies, very far away
  const isles = put(new THREE.Points(new THREE.BufferGeometry(), cloth('uniform float uScale; attribute vec4 aIsle; attribute vec3 aCol; varying vec4 vI; varying vec3 vC; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aIsle.x * uScale / 1400.0; vI = aIsle; vC = aCol; }',
    `${LIGHTS} uniform float uNeon, uDots; varying vec4 vI; varying vec3 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float c = cos(vI.y), s = sin(vI.y); q = vec2(q.x * c - q.y * s, (q.x * s + q.y * c) / vI.z); float d = length(q); if (d > 1.0) discard; float arm = 0.5 + 0.5 * cos(2.0 * atan(q.y, q.x) - log(d + 0.03) * vI.w), a = exp(-d * 4.0) * (0.25 + 0.75 * arm) * (1.0 - d); if (uNeon > 0.5) a *= 0.35 + 1.3 * peg(q * 9.0, 0.3, 0.12); vec3 k = vC * a * 0.75 + vec3(1.0, 0.86, 0.66) * exp(-d * 13.0) * 0.8; gl_FragColor = vec4(k, 0.0); }`, dotted)), -8, sky);
  { const r = dice(base.seed * 91 + 1), pos = [], is = [], col = [], v = new THREE.Vector3(); for (let i = 0; i < 90; i++) { const a = r() * TAU, y = -0.99 + r() * 1.1, k = Math.sqrt(1 - y * y); v.set(Math.cos(a) * k, y, Math.sin(a) * k); pos.push(v.x * 70, v.y * 70, v.z * 70); is.push(18 + Math.pow(r(), 3) * 72, r() * TAU, 0.3 + 0.65 * r(), 5 + 4 * r()); col.push(...hue([0.6, 0.55, 0.7, 0.08][i % 4], 0.45, 0.68)); } strew(isles, { position: [3, pos], aIsle: [4, is], aCol: [3, col] }); }

  // ---- gas: soft squares with a pattern in them. aPuff: size, turn, seed, kind (0 gas, 1 a shell, 2 plain glow, 3 a streak); aA and aB: its two colours, aA.w its strength
  const GAS = cloth(`attribute vec3 aAt, aB; attribute vec4 aPuff, aA; varying vec2 vQ; varying vec4 vA, vP; varying vec3 vB; void main() { vQ = position.xy; vP = aPuff; vA = aA; vB = aB; vec4 mv = modelViewMatrix * vec4(aAt, 1.0); float c = cos(aPuff.y), s = sin(aPuff.y); vec2 o = position.xy * aPuff.x; vA.w *= smoothstep(0.2, 2.2, -mv.z / aPuff.x);
      if (aPuff.w > 2.5) { vec4 way = modelViewMatrix * vec4(c, 0.0, s, 0.0); vec2 u = normalize(way.xy + 1e-5); mv.xyz += way.xyz * aPuff.x * position.x + vec3(-u.y, u.x, 0.0) * position.y * aPuff.x * 0.3; } else mv.xy += vec2(o.x * c - o.y * s, o.x * s + o.y * c); gl_Position = vA.w < 0.012 ? vec4(9.0, 9.0, 9.0, 1.0) : projectionMatrix * mv; }`, // what is too near to be seen as gas costs nothing
  `${LIGHTS} uniform sampler2D uGrain; uniform float uTime, uNeon, uCell, uMix; varying vec2 vQ; varying vec4 vA, vP; varying vec3 vB; void main() { float d = length(vQ); if (d > 1.0) discard; vec2 u = vQ * 0.24 + vec2(vP.z * 0.37, vP.z * 0.71), drift = vec2(uTime * 0.0008, -uTime * 0.0005); vec4 a = texture2D(uGrain, u + drift), b = texture2D(uGrain, u * 2.3 + (a.xw - 0.5) * 0.35 - drift); float fall = pow(1.0 - d, 1.5), v, m = b.z;
      if (vP.w > 2.5) { float x = vQ.x * 0.5 + 0.5, w = 0.05 + x * 0.75; v = exp(-pow(vQ.y / w, 2.0) * 3.0) * pow(1.0 - x, 1.4) * smoothstep(0.0, 0.03, x) * (0.55 + 0.9 * b.y) * smoothstep(1.0, 0.8, d); m = x; } else if (vP.w > 1.5) v = fall * fall * fall ; else if (vP.w > 0.5) { float shell = d + (b.x - 0.5) * 0.35; v = exp(-pow((shell - 0.62) * 7.0, 2.0)) * (0.25 + 1.6 * pow(b.y, 2.2)) + 0.10 * fall; m = smoothstep(0.5, 0.75, shell); } else v = fall * smoothstep(0.34, 0.92, a.x * 0.55 + b.x * 0.62) * (0.5 + 1.1 * b.y);
      vec3 c = mix(vA.rgb, vB, smoothstep(0.3, 0.75, m)); c += v * v * 0.2; if (uNeon > 0.5) { vec2 g = vQ * vP.x / uCell; float f = fwidth(g.x) + fwidth(g.y), r = 0.10 + 0.24 * min(v * 1.4, 1.0); if (vP.w < 1.5) v = v * 0.42 + min(v * 1.3, 0.8) * mix(peg(g, r, f * 0.7), peg(g * 2.0, r, f * 1.4), uMix) * smoothstep(0.03, 0.2, v); else v *= 0.75; c = mix(c, lamp(c), 0.6); } gl_FragColor = vec4(c * v * vA.w, 0.0); }`);
  const gas = cards(GAS, -4), air = cards(GAS, 4), pile = () => ({ at: [], puff: [], a: [], b: [], n: 0 });
  const puff = (P, x, y, z, size, turn, seed, kind, a, b, k) => { P.at.push(x, y, z); P.puff.push(size, turn, seed % 97, kind); P.a.push(...a, k); P.b.push(...b); P.n++; }, blow = (mesh, P) => deal(mesh, P.n, { aAt: [3, P.at], aPuff: [4, P.puff], aA: [4, P.a], aB: [3, P.b] });
  // what the regions have: the same shapes as their dust in scene.js, in their own place, turned and moved with them
  // haze: what faintly joins them all
  const local = [], haze = Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, q = 0.25 + 1.1 * ((i * 0.618) % 1); return [Math.cos(a) * q, Math.sin(a) * q, 0.42 + (i % 3) * 0.08, i]; }); { const add = (id, x, y, size, a, b, k, kind = 0) => local.push({ id, x, y, size, a, b, k, kind, s: local.length * 1.7 });
    for (let k = 0; k < ARMS; k++) { const r = dice(k * 77 + 4), m = islandAt(k), a0 = islandAngle(k), T = rgb(TEAMS[k].color), T2 = hue([0.52, 0.8, 0.06, 0.66][k], 0.75, 0.55), R = ISLAND.size, id = `island${k}`; add(id, ...m, 0.3, T, T2, 0.17); add(id, ...m, 0.24, T, T, 0.07, 2);
      for (let i = 0; i < 16; i++) { let u, v; if (k === 0) { const q = 0.03 + i / 16 * R * 0.95, a = i % 2 * Math.PI + q * 14; [u, v] = [Math.cos(a) * q, Math.sin(a) * q]; } else if (k === 1) { const c = i % 5, a = c / 5 * TAU + 0.7, q = R * (0.25 + c % 3 * 0.2); [u, v] = [Math.cos(a) * q + r.bell() * 0.03, Math.sin(a) * q + r.bell() * 0.03]; } else if (k === 2) { const q = (i / 15 * 2 - 1) * R * 0.85, a = a0 + 0.6; [u, v] = [q * Math.cos(a) + r.bell() * 0.02, q * Math.sin(a) + r.bell() * 0.02]; } else { const a = i % 3 / 3 * TAU + 0.4; [u, v] = [Math.cos(a) * R * 0.45 + r.bell() * 0.05, Math.sin(a) * R * 0.45 + r.bell() * 0.035]; }
        add(id, m[0] + u, m[1] + v, 0.06 + r() * 0.05, T, T2, 0.3); }
      const f = frontAt(k), fa = frontAngle(k), T3 = rgb(TEAMS[(k + 1) % ARMS].color), hot = [1, 0.42, 0.3]; for (let i = 0; i < 5; i++) { const q = (i - 2) * 0.05; add(`front${k}`, f[0] - Math.sin(fa) * q, f[1] + Math.cos(fa) * q, 0.1, i % 2 ? T : T3, hot, 0.2); }
      const w = wildAt(k); add(`wild${k}`, ...w, 0.12, T, [0.5, 0.42, 0.9], 0.26); }
    for (let i = 0; i < 22; i++) { const q = 0.02 + i / 22 * CORE.size * 1.05, a = i % 2 * Math.PI + q * 26; add('core', Math.cos(a) * q, Math.sin(a) * q, 0.05 + q * 0.35, [1, 0.74, 0.45], [0.62, 0.55, 1], 0.26); } add('core', 0, 0, 0.2, [1, 0.8, 0.55], [1, 0.8, 0.55], 0.26, 2); add('core', 0, 0, 0.07, [1, 0.9, 0.75], [1, 0.9, 0.75], 0.5, 2); }

  // ---- ways round a star and the haze of its belts: flat squares. aFlat: size, kind (0 a line, 1 a belt, 2 the star's light on the dust), strength, seed
  const flats = cards(cloth('attribute vec3 aAt, aCol; attribute vec4 aFlat; varying vec2 vQ; varying vec4 vF; varying vec3 vC; void main() { vQ = position.xy * 1.15; vF = aFlat; vC = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(aAt + vec3(vQ.x, 0.0, vQ.y) * aFlat.x, 1.0); }',
    `${LIGHTS} uniform sampler2D uGrain; uniform float uFade, uNeon, uTime; varying vec2 vQ; varying vec4 vF; varying vec3 vC; void main() { float d = length(vQ), w = fwidth(d), v; if (vF.y < 0.5) v = 1.0 - smoothstep(0.4, 1.4, abs(d - 1.0) / max(w, 1e-5)); else if (vF.y < 1.5) { float n = texture2D(uGrain, vec2(atan(vQ.y, vQ.x) * 0.955, d * 2.0 + vF.w)).x; v = exp(-pow((d - 1.0) * 14.0, 2.0)) * (0.4 + n); } else v = exp(-d * 4.5) * (1.0 - smoothstep(0.8, 1.1, d)); vec3 c = vC;
      if (uNeon > 0.5) { float a = atan(vQ.y, vQ.x) / 6.2832, run = fract(a - uTime * 0.05 + vF.w); if (vF.y < 0.5) { v = v * (1.9 + 5.0 * pow(run, 14.0)) + exp(-abs(d - 1.0) * 46.0) * (0.45 + 1.6 * pow(run, 10.0)); c = lamp(vC); } else if (vF.y < 1.5) { float g = (d - 1.0) * 22.0; v = v * 0.5 + (1.0 - smoothstep(0.6, 1.7, abs(abs(d - 1.0) - 0.105) / max(w, 1e-5))) * 2.2; c = lamp(vC); } else v *= 1.1; } else if (vF.y < 0.5) v *= 0.6;
      gl_FragColor = vec4(c * v * vF.z * uFade, 0.0); }`, { uFade: { value: 0 } }, { side: THREE.DoubleSide }), 3), fade = flats.material.uniforms.uFade;

  // ---- rocks: aRock: distance from its middle, where round it, turns a second, size; aMid.w: how high; aKind: 0 lit by the star in its middle, 1 by the far light, 2 a lamp
  const rocks = put(new THREE.Points(new THREE.BufferGeometry(), cloth(`uniform float uScale, uTime, uFade; attribute vec4 aRock, aMid; attribute vec4 aHue; varying vec3 vL, vC; varying vec2 vS; void main() { float a = aRock.y + uTime * aRock.z; vec3 o = vec3(cos(a) * aRock.x, aMid.w, sin(a) * aRock.x); vec4 mv = modelViewMatrix * vec4(aMid.xyz + o, 1.0); gl_Position = projectionMatrix * mv; float px = aRock.w * uScale / -mv.z; bool own = aHue.w < 0.5; vL = normalize((viewMatrix * vec4(own ? -o : vec3(-0.6, 0.7, 0.35), 0.0)).xyz); vC = aHue.rgb * min(1.0, 0.35 + px * 0.3) * (own ? uFade : 1.0); vS = vec2(aHue.w, fract(aRock.y * 7.13) * 6.28); gl_PointSize = max(px, 1.4) * (aHue.w > 1.5 ? 2.5 : 1.0); }`,
    `uniform float uNeon, uTime; varying vec3 vL, vC; varying vec2 vS; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float d = length(q); if (vS.x > 1.5) { if (d > 1.0) discard; gl_FragColor = vec4(vC * exp(-d * 4.0) * (1.0 - d) * (1.3 + 0.5 * sin(uTime * 1.5 + vS.y * 3.0)), 0.0); return; } float a = atan(q.y, q.x) + vS.y, r = 0.76 + 0.13 * sin(a * 2.0 + vS.y) + 0.08 * sin(a * 5.0 + vS.y * 2.0); if (d > r) discard; vec2 u = q / r; float z = sqrt(max(0.0, 1.0 - dot(u, u))); vec3 n = normalize(vec3(u + 0.28 * sin(u.yx * 7.0 + vS.y), z + 0.15)); float l = max(0.0, dot(n, vL)); float k = 1.0 - smoothstep(r - 0.14, r, d); vec3 c = vC * (0.10 + 1.15 * l); if (uNeon > 0.5) c = vC * (0.05 + 0.5 * l) + vec3(0.45, 0.75, 1.0) * pow(1.0 - z, 1.6) * (0.35 + 0.65 * l); gl_FragColor = vec4(c * k, k * min(1.0, vC.r * 3.0)); }`, { uFade: fade })), 5);

  // ---- suns, worlds, moons, holes. aBody: size, kind (WORLDS), seed, ring; aSun: where its light comes from, how strong it is there; aCol; aAlso: how lit, how far its square reaches, its axis' lean
  // WORLDS: 0 land and sea, 1 ice, 2 a blue giant, 3 a banded giant, 4 rust and craters, 5 lava, 6 bare rock, 10 a sun, 11 a pulsar, 12 a black hole
  const bodies = cards(cloth(`attribute vec3 aAt, aCol; attribute vec4 aBody, aSun, aAlso; uniform float uFloor, uMirror; varying vec2 vQ; varying vec3 vR, vU, vF, vL, vC; varying vec4 vB, vA; void main() { vec3 at = aAt; at.y = mix(at.y, 2.0 * uFloor - at.y, uMirror); vec3 f = normalize(cameraPosition - at), r = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, r); vR = r; vU = u; vF = f; vL = normalize(aSun.xyz - aAt + vec3(0.0, 0.0001, 0.0)); vC = aCol; vB = aBody; vA = aAlso; vA.x *= 1.0 - (aBody.y > 9.5 ? 0.86 : 0.74) * uMirror; vQ = position.xy * aAlso.y; gl_Position = projectionMatrix * viewMatrix * vec4(at + (r * vQ.x + u * vQ.y) * aBody.x, 1.0); }`,
    worldLight(), { uMirror: { value: 0 } }), 6);
  // Neon stands on black glass: a floor with a grid of dots, and what is above it once more in it
  const glass = cloth(bodies.material.vertexShader, bodies.material.fragmentShader, { uMirror: { value: 1 } }), image = put(new THREE.Mesh(bodies.geometry, glass), -5);
  const floor = put(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cloth('uniform float uFloor; uniform vec3 uHere; varying vec3 vP; void main() { vP = vec3(uHere.x + position.x * uHere.y, uFloor, uHere.z + position.y * uHere.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    `${LIGHTS} uniform float uCell, uMix; uniform vec3 uHere, uA; varying vec3 vP; void main() { vec2 q = vP.xz; float far = length(q - uHere.xz) / uHere.y; if (far > 1.0) discard; float fade = pow(1.0 - far, 1.5); vec2 g = q / (uCell * 6.0); float f = max(fwidth(g.x), fwidth(g.y)); float d = mix(peg(g, 0.05, f), peg(g * 2.0, 0.05, f * 2.0), uMix), l = max(line(g.x / 4.0 + 0.125), line(g.y / 4.0 + 0.125)); gl_FragColor = vec4(vec3(0.42, 0.66, 1.0) * (d * 0.42 + l * 0.12) * fade + vec3(0.004, 0.008, 0.02) * fade, 0.62 * smoothstep(0.0, 0.3, fade)); }`, { uHere: { value: new THREE.Vector3(0, 30, 0) } }, { side: THREE.DoubleSide })), -6);
  const B = { aAt: new Float32Array(BODIES * 3), aCol: new Float32Array(BODIES * 3), aBody: new Float32Array(BODIES * 4), aSun: new Float32Array(BODIES * 4), aAlso: new Float32Array(BODIES * 4) }; deal(bodies, 0, Object.fromEntries(Object.entries(B).map(([k, a]) => [k, [a.length / BODIES, a]])), BODIES);
  let round = [], lone = []; // round: what belongs to the systems nearby, with its way; lone: what stands in the void
  const reach = (kind, ring) => (kind > 11.5 ? 6 : kind > 10.5 ? 16 : kind > 9.5 ? 5.5 : ring ? 2.45 : 1.3);

  // ---- a system with everything in it
  function furnish() {
    round = []; const F = { at: [], flat: [], col: [], n: 0 }, K = { rock: [], mid: [], hue: [] }, G = pile(), flat = (x, z, size, kind, k, seed, col) => { F.at.push(x, 0, z); F.flat.push(size, kind, k, seed); F.col.push(...col); F.n++; };
    for (const id of near) { const s = gal.systems[id], P = planOf(s), x = s.x * UNIT, z = s.y * UNIT, sun = SUN[s.star], big = s.heart ? 1.9 : 1, r = dice(s.seed), R0 = SUN_R[s.star] * big, kind = s.star === 'hole' ? 12 : s.star === 'pulsar' ? 11 : 10;
      if (s.star === 'twin') for (const q of [0, 1]) round.push({ x, z, d: 0.034, a: q * Math.PI, sp: 0.35, size: q ? R0 * 0.7 : R0 * 0.95, kind, col: q ? [1, 0.55, 0.3] : sun, seed: r() * 9 }); else round.push({ x, z, d: 0, a: 0, sp: 0, size: R0, kind, col: sun, seed: r() * 9, lean: r() * 0.5 });
      flat(x, z, ROOM * 1.05, 2, 0.32, 0, sun);
      for (const p of P.planets) { let [k, col] = WORLD[p.look] ?? WORLD.ink; if (s.layout === 'frozen') k = p.look === 'peri' ? 2 : 1; if (s.layout === 'molten' && p.look !== 'amber') k = 5; if (p.size > 0.07 && (k === 4 || k === 6)) k = 3; // large ones are giants
        const d = p.orb * ROOM, size = p.size * ROOM * 0.95, o = { x, z, d, a: p.a0, sp: p.sp * 0.12, size, kind: k, col: col.map((c) => c * (0.9 + r() * 0.2)), seed: 1 + r() * 9, ring: p.ringed ? 1 : 0, lean: 0.15 + r() * 0.55 }; round.push(o); flat(x, z, d, 0, 0.17, r(), [0.62, 0.72, 0.95]);
        for (let m = 0; m < p.moons; m++) round.push({ of: o, x, z, d: size * (p.ringed ? 2.9 : 1.9) + m * size * 0.75, a: r() * TAU, sp: 0.5 / (m + 1), size: size * (0.14 + r() * 0.13), kind: m % 2 ? 1 : 6, col: [0.66, 0.64, 0.62], seed: r() * 9, lean: 0.2 }); }
      for (const [i, b] of P.belts.entries()) { const of = P.made.belts[i], l = BELT_LOOK[of], tone = of === 'stone' ? null : [l.a, l.b], spots = i ? null : beltSpots(P.shape, P.shapeSeed, b * 0.92 * REF_R, 1, 230); flat(x, z, b * ROOM, 1, 0.16, r() * 5, tone ? l.haze : [0.75, 0.66, 0.54]); for (let i = 0; i < 230; i++) { const t = tone?.[i % 3 ? 0 : 1], big = Math.pow(r(), 6), c = 0.55 + r() * 0.35; const w = 1 + r.bell() * 0.075, a = r() * TAU, q = spots?.[i % spots.length]; K.rock.push(b * ROOM * (q ? q[1] + (w - 1) * 0.2 : w), q ? q[0] : a, 0.012 / b, 0.0014 + big * 0.0075); K.mid.push(x, 0, z, r.bell() * 0.004); K.hue.push(...(t ? t.map((v) => v * c * 1.25) : [c, c * 0.9, c * 0.78]), 0); } }
      if (P.cloud.length) { const h = s.heart ? [1, 0.7, 0.4] : hue(0.72 + r() * 0.25, 0.7, 0.55), h2 = s.heart ? [0.7, 0.6, 1] : hue(0.5 + r() * 0.2, 0.7, 0.55); for (let i = 0; i < 12; i++) { const [u, v, w] = P.cloud[i * 5]; puff(G, x + u * ROOM * 0.9, (w - 0.5) * 0.05, z + v * ROOM * 1.1, ROOM * (0.38 + w * 0.35), w * TAU, i * 3 + s.seed % 31, 0, h, h2, 0.42); } }
      if (s.special === 'wormhole') { const a = r() * TAU, d = ROOM * 0.8; puff(G, x + Math.cos(a) * d, 0.01, z + Math.sin(a) * d, 0.045, 0, 3, 1, [0.45, 0.6, 1], [0.85, 0.75, 1], 1.5); puff(G, x + Math.cos(a) * d, 0.01, z + Math.sin(a) * d, 0.04, 0, 3, 2, [0.6, 0.7, 1], [0.6, 0.7, 1], 1); }
      if (s.special === 'comets') for (let m = 0; m < 3; m++) { const a = m * 2.1 + r(), d = ROOM * (0.55 + m * 0.17), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; puff(G, X + Math.cos(a) * 0.05, 0.012, Z + Math.sin(a) * 0.05, 0.05, a, m * 5, 3, [0.75, 0.92, 1], [0.35, 0.6, 1], 1.3); puff(G, X, 0.012, Z, 0.012, 0, 1, 2, [0.9, 1, 1], [0.9, 1, 1], 1.4); }
      if (s.special === 'graveyard' || s.special === 'ruin') for (let i = 0; i < 46; i++) { const a = 0.6 + r.bell() * 0.35, d = ROOM * (0.72 + r.bell() * 0.12), lamp = i % 9 === 0; K.rock.push(d, a, 0.004, lamp ? 0.006 : 0.003 + r() * 0.007); K.mid.push(x, 0, z, r.bell() * 0.02); K.hue.push(...(lamp ? [1, 0.7, 0.3, 2] : [0.5, 0.56, 0.66, 0])); }
      if (s.special === 'nest' || s.special === 'haven') for (let i = 0; i < 9; i++) { const c = s.special === 'nest' ? [0.75, 1, 0.45] : [1, 0.35, 0.25]; K.rock.push(ROOM * (0.75 + r.bell() * 0.06), 2.4 + r.bell() * 0.3, 0.01, 0.008); K.mid.push(x, 0, z, r.bell() * 0.012); K.hue.push(...c, 2); }
    }
    deal(flats, F.n, { aAt: [3, F.at], aFlat: [4, F.flat], aCol: [3, F.col] }); blow(air, G); layRocks(K);
  }

  // ---- the void: each thing in the style's own way
  const loose = put(new THREE.Points(new THREE.BufferGeometry(), spark), -3), beads = put(new THREE.Points(new THREE.BufferGeometry(), cloth(`uniform float uScale, uTime; attribute vec4 aBead; attribute vec3 aCol; varying vec4 vC; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.8, aBead.x * uScale / -mv.z); vC = vec4(aCol, aBead.y * (0.75 + 0.25 * sin(uTime * 0.8 + aBead.z))); }`, 'varying vec4 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float a = vC.a * (1.0 - smoothstep(0.3, 1.0, d)); gl_FragColor = vec4(vC.rgb * a, 0.0); }')), -3), stones = { rock: [], mid: [], hue: [] };
  function layRocks(K) { strew(rocks, { position: [3, new Float32Array((K.rock.length + stones.rock.length) / 4 * 3)], aRock: [4, K.rock.concat(stones.rock)], aMid: [4, K.mid.concat(stones.mid)], aHue: [4, K.hue.concat(stones.hue)] }); }
  function layVoid() {
    const G = pile(), S = { pos: [], sp: [], col: [] }, D = { pos: [], bead: [], col: [] }, dots = style === 'dots'; lone = []; for (const k of Object.keys(stones)) stones[k] = [];
    if (!dots && !bare) for (const [u, v, size, i] of haze) puff(G, u * UNIT, -0.6, v * UNIT, size * UNIT, i, i * 3.3, 0, i % 2 ? tone.uA.value : tone.uB.value, tone.uB.value, 0.17);
    if (!dots && !bare) for (const l of local) { const [mx, my] = regionMid(l.id), [nx, ny] = regionMid(l.id, shape), o = shape.regions[l.id] ?? {}, k = o.size ?? 1, c = Math.cos(o.turn ?? 0) * k, s = Math.sin(o.turn ?? 0) * k, u = l.x - mx, v = l.y - my; puff(G, (nx + u * c - v * s) * UNIT, -0.05, (ny + u * s + v * c) * UNIT, l.size * k * UNIT, l.s * 2.1, l.s, l.kind, l.a, l.b, l.k); }
    if (dots) { const r = dice(base.seed * 3 + 1); for (const [u, v, size, i] of haze) for (let n = 0; n < 300; n++) { const c = i % 2 ? tone.uA.value : tone.uB.value; D.pos.push((u + r.bell() * size * 0.75) * UNIT, -0.9 - r() * 1.6, (v + r.bell() * size * 0.75) * UNIT); D.bead.push(0.04 + r() * 0.07, 0.25 + r() * 0.5, r() * TAU, 0); D.col.push(...c.map((x) => 0.1 + 0.9 * x)); } }
    for (const o of bare ? [] : things) {
      const r = dice(o.seed), X = o.at[0] * UNIT, Z = o.at[1] * UNIT, R = o.size * UNIT, ct = Math.cos(o.turn), st = Math.sin(o.turn), A = hue(o.tint, 0.72, 0.56), A2 = hue((o.tint + 0.13 + 0.12 * (o.seed % 3)) % 1, 0.75, 0.6), H = -0.35 * R, at = (u, v, h = 0) => [X + (u * ct - v * st) * R, H * 0.6 + h * R, Z + (u * st + v * ct) * R];
      const star = (u, v, h, size, k, col) => { S.pos.push(...at(u, v, h)); S.sp.push(0, size, k, r()); S.col.push(...col); }, bead = (u, v, h, col, size = 0.05, a = 0.6) => { D.pos.push(...at(u, v, h)); D.bead.push(size, a, r() * TAU, 0); D.col.push(...col); }, wisp = (u, v, h, size, kind, k, a = A, b = A2, turn = r() * TAU) => { const p = at(u, v, h); puff(G, ...p, size * R, turn, r() * 90, kind, a, b, k); }, stone = (u, v, h, size, kind, col) => { const p = at(u, v, h); stones.rock.push(0, r() * TAU, 0, size); stones.mid.push(...p, 0); stones.hue.push(...col, kind); }, world = (size, kind, ring, reachTo) => lone.push({ x: X, y: H * 0.6, z: Z, size: size * R, kind, col: kind === 12 ? hue(o.tint, 0.95, 0.66) : hue(o.tint, 0.5, 0.6), seed: 1 + o.seed % 7, ring, lean: 0.35, reachTo });
      if (o.kind === 'cloud') {
        const knots = Array.from({ length: 5 }, () => [r.bell() * 0.75, r.bell() * 0.5]);
        if (dots) for (let i = 0; i < 620; i++) { const [a, b] = knots[i % 5], u = a + r.bell() * 0.42, v = b + r.bell() * 0.36; bead(u, v, r.bell() * 0.2, r() < 0.55 ? A : A2, 0.035 + r() * 0.06, 0.16 + r() * 0.4); }
        else { for (const [a, b] of knots) { wisp(a * 0.8, b * 0.8, 0, 0.85, 0, 0.34); wisp(a, b, 0.05, 0.5, 0, 0.4, A2, A); } wisp(0, 0, -0.1, 1.15, 0, 0.3); wisp(...knots[0], 0, 0.35, 2, 0.25, A2, A2); for (let i = 0; i < 26; i++) star(r.bell() * 0.9, r.bell() * 0.7, r.bell() * 0.2, 0.03 + Math.pow(r(), 5) * 0.13, 0.7, HEAT[2 + i % 3]); }
      } else if (o.kind === 'remnant') {
        if (dots) for (let i = 0; i < 520; i++) { const a = r() * TAU, y = r() * 2 - 1, k = Math.sqrt(1 - y * y), q = 0.72 + 0.16 * Math.sin(a * 5 + y * 4) + r.bell() * 0.08; bead(Math.cos(a) * k * q, Math.sin(a) * k * q, y * q * 0.8, i % 3 ? A : A2, 0.035 + r() * 0.03, 0.55); } else { wisp(0, 0, 0, 1.2, 1, 0.5); wisp(0, 0, 0, 1.0, 1, 0.42, A2, [0.45, 0.85, 1]); wisp(0, 0, 0, 0.8, 0, 0.35, [0.35, 0.6, 1], A2); }
        star(0, 0, 0, dots ? 0.12 : 0.1, 1, [0.85, 0.92, 1]);
      } else if (o.kind === 'cluster') {
        for (let i = 0; i < 130; i++) { const q = Math.pow(r(), 1.7), a = r() * TAU, y = r.bell() * 0.7 * q; star(Math.cos(a) * q, Math.sin(a) * q, y, (dots ? 0.035 : 0.022) + Math.pow(r(), 6) * 0.13, 0.55 + 0.45 * r(), i % 6 ? HEAT[2 + i % 3] : A); } if (!dots) { wisp(0, 0, 0, 1.1, 2, 0.4, A, A); wisp(0, 0, 0, 1.5, 0, 0.22); }
      } else if (o.kind === 'rocks') {
        const n = 190; for (let i = 0; i < n; i++) { const u = r.bell() * 1.05, v = r.bell() * 0.5, h = r.bell() * 0.22, big = Math.pow(r(), 5); if (dots) bead(u, v, h, i % 5 ? [0.62, 0.66, 0.8] : A, 0.03 + big * 0.12, 0.8); else { const c = 0.5 + r() * 0.35, m = 0.25; stone(u, v, h, 0.018 + big * 0.11, 1, [c * (1 - m) + A[0] * m, c * 0.92 * (1 - m) + A[1] * m, c * 0.84 * (1 - m) + A[2] * m]); } } if (!dots) { wisp(-0.3, 0, 0, 0.9, 0, 0.16, A, [0.6, 0.55, 0.5]); wisp(0.4, 0.05, 0, 0.8, 0, 0.14, A, [0.6, 0.55, 0.5]); }
      } else if (o.kind === 'comet') {
        if (dots) { for (let i = 0; i < 360; i++) { const q = Math.pow(r(), 1.5); bead(-0.9 + q * 1.9, r.bell() * (0.03 + q * 0.3), r.bell() * 0.06, i % 3 ? A : A2, 0.05 - q * 0.025, 0.95 - q * 0.75); } star(-0.9, 0, 0, 0.16, 1, [0.9, 0.98, 1]); } else { wisp(0.1, 0, 0, 1, 3, 1.25, [0.9, 0.97, 1], A, o.turn); wisp(0.02, 0.05, 0, 0.92, 3, 0.7, A, A2, o.turn + 0.13); wisp(-0.9, 0, 0, 0.16, 2, 1.4, [0.85, 0.97, 1], A); star(-0.9, 0, 0, 0.07, 1, [1, 1, 1]); for (let i = 0; i < 40; i++) { const q = r(); star(-0.85 + q * 1.5, r.bell() * 0.25 * q, 0, 0.012 + r() * 0.012, 0.6, [0.8, 0.92, 1]); } }
      } else if (o.kind === 'rogue') {
        if (dots) { for (let i = 0; i < 420; i++) { const y = 1 - (i + 0.5) / 210, k = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; bead(Math.cos(a) * k * 0.42, Math.sin(a) * k * 0.42, y * 0.42, Math.sin(y * 11 + o.seed) > 0 ? A : A2, 0.035, 0.75); } for (let i = 0; i < 260; i++) { const a = r() * TAU, q = 0.62 + r() * 0.34; bead(Math.cos(a) * q, Math.sin(a) * q, Math.cos(a) * q * 0.35, [0.9, 0.86, 0.76], 0.022, 0.55); } } else { world(0.42, 3, 1); wisp(0, 0, -0.05, 1.3, 2, 0.12, A, A); }
      } else if (o.kind === 'hole') {
        if (dots) for (let i = 0; i < 620; i++) { const q = 0.24 + Math.pow(r(), 1.6) * 0.75, a = r() * TAU + q * 5; bead(Math.cos(a) * q, Math.sin(a) * q, Math.cos(a) * q * 0.2, q < 0.4 ? [1, 0.93, 0.8] : r() < 0.6 ? A : A2, 0.03 + r() * 0.025, 1.05 - q * 0.7); } else { world(0.19, 12, 0, 6.5); wisp(0, 0, -0.05, 1.5, 0, 0.3); }
      } else if (o.kind === 'wreck') {
        for (let i = 0; i < 300; i++) { const a = 0.5 + r() * 5.1, gap = Math.sin(a * 9) > 0.86, q = 0.74 + (i % 3 - 1) * 0.055 + r.bell() * 0.015, tip = a > 5.1 ? (a - 5.1) * 0.5 : 0, u = Math.cos(a) * (q + tip), v = Math.sin(a) * (q + tip * r()), h = Math.sin(a) * 0.4 + r.bell() * 0.03; if (gap && i % 4) continue; const lamp = i % 14 === 0; if (dots) bead(u, v, h, lamp ? [1, 0.8, 0.45] : i % 4 ? [0.62, 0.7, 0.88] : A, lamp ? 0.07 : 0.034, lamp ? 1 : 0.75); else stone(u, v, h, lamp ? 0.05 : 0.02 + r() * 0.035, lamp ? 2 : 1, lamp ? [1, 0.72, 0.35] : [0.52, 0.58, 0.68]); } if (!dots) wisp(0, 0, 0, 0.8, 0, 0.35, A, [0.4, 0.75, 1]);
      }
    }
    blow(gas, G); strew(loose, { position: [3, S.pos], aSpark: [4, S.sp], aCol: [3, S.col] }); strew(beads, { position: [3, D.pos], aBead: [4, D.bead], aCol: [3, D.col] }); beads.visible = D.pos.length > 0;
  }

  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), row = [];
  function stand(t, cam, k) { // everything round, where it is now, the farthest first
    row.length = 0; cam.getWorldPosition(eye); cam.getWorldDirection(aim); const depth = (x, y, z) => (x - eye.x) * aim.x + (y - eye.y) * aim.y + (z - eye.z) * aim.z;
    if (k > 0) for (const o of round) { const a = o.a + t * o.sp, m = o.of; o.px = (m ? m.px : o.x) + Math.cos(a) * o.d; o.py = m ? Math.sin(a) * o.d * 0.12 : 0; o.pz = (m ? m.pz : o.z) + Math.sin(a) * o.d; row.push([depth(o.px, o.py, o.pz), o, o.px, o.py, o.pz, o.x, 0, o.z, k]); }
    for (const o of lone) row.push([depth(o.x, o.y, o.z), o, o.x, o.y, o.z, o.x - 30, 26, o.z + 14, 1]);
    row.sort((a, b) => b[0] - a[0]); const n = Math.min(BODIES, row.length);
    for (let i = 0; i < n; i++) { const [, o, x, y, z, u, v, w, lit] = row[i]; B.aAt.set([x, y, z], i * 3); B.aCol.set(o.col, i * 3); B.aBody.set([o.size, o.kind, o.seed, o.ring ?? 0], i * 4); B.aSun.set([u, v, w, 1], i * 4); B.aAlso.set([lit, o.reachTo ?? reach(o.kind, o.ring), o.lean ?? 0.3, 0], i * 4); }
    const g = bodies.geometry; image.geometry = g; g.instanceCount = n; for (const a of Object.keys(B)) { g.attributes[a].clearUpdateRanges(); g.attributes[a].addUpdateRange(0, n * g.attributes[a].itemSize); g.attributes[a].needsUpdate = true; } bodies.visible = n > 0; image.visible = n > 0 && style === 'neon';
  }
  const deep = {
    root, sky, get near() { return fade.value > 0 ? near : []; }, get close() { return fade.value; }, get floor() { return U.uFloor.value; }, get bodies() { return bodies.geometry.instanceCount; },
    style(id) { bare = id === 'tact'; style = bare ? 'neon' : STYLES[id] ? id : 'dots'; floor.visible = style === 'neon'; const dots = style === 'dots'; U.uNeon.value = style === 'neon' ? 1 : 0; dotted.uDots.value = dots ? 1 : 0; dome.visible = !dots; mist.visible = dots; stale = true; seen = ''; near = []; if (gal) layVoid(); },
    show(g, s, list) { gal = g; const same = list === things && s.regions === shape?.regions; shape = s; if (!same || !gas.geometry.attributes.aAt) { things = list; layVoid(); } stale = true; seen = ''; },
    draw(t, cam, [x, y], dist, still) {
      const time = still ? 3 : t, step = Math.log2(Math.max(0.2, dist) * 0.0085), whole = Math.ceil(step); U.uTime.value = time; U.uCell.value = 2 ** whole; U.uMix.value = Math.min(1, Math.max(0, (whole - step) * 1.5 - 0.25)); U.uFloor.value = -Math.max(0.09, dist * 0.05); floor.material.uniforms.uHere.value.set(x * UNIT, Math.max(6, dist * 2.4), y * UNIT); sky.position.copy(cam.position); bake(); const k = style === 'dots' ? 0 : Math.max(0, Math.min(1, bare ? 3 - dist : (9 - dist) / 3)); fade.value = k; flats.visible = air.visible = k > 0;
      if (k > 0 && gal) { const reachTo = Math.max(0.08, dist * 0.075), all = []; for (const s of gal.systems) { if (s.gone || s.veiled) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < reachTo) all.push([d, s.id]); } all.sort((a, b) => a[0] - b[0]); const ids = all.slice(0, NEAR).map((o) => o[1]).sort((a, b) => a - b), is = ids.join(); if (is !== seen || stale) { seen = is; stale = false; near = ids; furnish(); } }
      else if (stale || near.length) { stale = false; near = []; seen = ''; round = []; deal(flats, 0, {}); deal(air, 0, {}); layRocks({ rock: [], mid: [], hue: [] }); }
      stand(time, cam, k);
    },
    size(px) { U.uScale.value = px / (2 * Math.tan(engine.cam.fov * Math.PI / 360)); }, again() { baked = null; },
    dispose() { box.dispose(); for (const m of made) m.dispose(); for (const g of [root, sky, oven]) g.traverse((o) => o.geometry?.dispose()); },
  };
  return deep;
}
