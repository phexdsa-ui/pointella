// The galaxy in 3D dots for the Galaxy designer (games/galaxy-designer.html, docs/galaxy-designer.md), in the look of the game's map
// (games/lms/galaxy-view.js): dust and borders by region, lanes, a star for every system, and what is inside it when you come close.
//
//   const sky = createSky(engine, base)      base: a galaxy of buildGalaxy; UNIT world units are one of the galaxy's
//     sky.root                   the whole galaxy, lies in the plane y = 0
//     sky.show(gal, shape)       a galaxy of shapeGalaxy: places and region moves go over by themselves (cheap, for a drag);
//                                stars, lanes and insides are made anew only when what they show changed
//     sky.light({ region, lanes })   the region in hand glows; lanes: a Set of 'a b' to light
//     sky.draw(t, dist, still)   before every picture: seconds, how far off the camera is, still: no movement
//     sky.size(px)               the engine's height in real pixels, in its onSize
//     sky.style(real, near, close, floor)   real: the finer look the deep space styles need (deep.js), 2: Neon, over a glass floor that high; near: systems that stand there with their
//                                planets, whose star gives way to them; close: how far they have come, 0..1
//     sky.calm(k)                a tactical map lies over it: no dust, and stars and lanes only k as bright; 0: as ever
//     sky.only(ids, k)           all other systems and their lanes step back by k (0 to 1)
//     sky.stats                  { dots, lanes, systems }
import * as THREE from 'three';
import { BRAND } from '../../ui/brand.js';
import { FAIR } from '../lms/fairs.js';
import { ARMS, CORE, FRONT, FRONT_STRETCH, ISLAND, WILD, fairAt, frontAngle, frontAt, islandAngle, islandAt, shapeAt, wildAt } from '../lms/galaxy.js';
import { REGIONS, regionMid } from '../lms/galaxy-shape.js';
import { TEAMS } from '../lms/rules.js';
import { planOf } from '../lms/system-plan.js';
import { BELT_LOOK } from '../lms/system-looks.js';
import { beltSpots } from '../lms/belt-shapes.js';
import { REF_R } from '../lms/system.js';

export const UNIT = 10;
const C = BRAND.color, TAU = Math.PI * 2, W = 64, H = 16, NREG = REGIONS.length, regionIndex = Object.fromEntries(REGIONS.map((r, i) => [r.id, i])); // W x H: systems at most in the texture of places
export const STAR_COLOUR = { yellow: C['mood-amber'], red: C['mood-coral'], blue: C['mood-sky'], twin: C['dot-soft'], pulsar: C['mood-lilac'], hole: C['mood-rose'], unknown: '#8a90a8' };
const KIND = { yellow: 0, red: 1, blue: 2, twin: 3, pulsar: 4, hole: 5, unknown: 0 }, BIG = { yellow: 1, red: 0.82, blue: 1.2, twin: 1, pulsar: 0.9, hole: 1.1, unknown: 0.5 };   // unknown: the game's map, not found yet
const LOOK = { mint: C['mood-mint'], sky: C['mood-sky'], amber: C['mood-amber'], peri: C['mood-peri'], coral: C['mood-coral'], lilac: C['mood-lilac'], rose: C['mood-rose'], ink: '#dff4ff' };
const rgb = (hex, k = 1) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255 * k, (n >> 8 & 255) / 255 * k, (n & 255) / 255 * k]; }; // as they are on the screen: the shaders write them so

const PLACE = `uniform sampler2D uPlaces; vec2 placeOf(float i) { int n = int(i + 0.5); return texelFetch(uPlaces, ivec2(n % ${W}, n / ${W}), 0).xy; } float awayOf(float i) { int n = int(i + 0.5); return texelFetch(uPlaces, ivec2(n % ${W}, n / ${W}), 0).w; }`; // where a system is; 1: it steps back
const FALL = 'float fall(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); } '; // smoothstep with its ends the other way round is not defined
const ROUND = FALL + 'varying vec4 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float a = vC.a * fall(0.0, 1.0, d); gl_FragColor = vec4(vC.rgb * a, a); }';
const dotSize = (size, least) => `gl_PointSize = max(${least}, ${size} * uScale / -mv.z);`;

export function createSky(engine, base) {
  const root = new THREE.Group(), flat = { uScale: { value: 500 }, uTime: { value: 0 }, uPlaces: { value: null }, uClose: { value: 0 }, uReal: { value: 0 }, uNear: { value: 0 }, uCalm: { value: 1 }, uOnly: { value: 0 } };
  const seat = new THREE.DataTexture(new Float32Array(W * H * 4), W, H, THREE.RGBAFormat, THREE.FloatType); flat.uPlaces.value = seat;
  const reg = { uMid: { value: REGIONS.map(() => new THREE.Vector4()) }, uTurn: { value: REGIONS.map(() => new THREE.Vector2(1, 0)) }, uLit: { value: REGIONS.map(() => 0) } };
  const cloth = (vertexShader, fragmentShader = ROUND, more = {}) => new THREE.ShaderMaterial({ uniforms: { ...flat, ...more }, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
  const points = (mat, order) => { const p = new THREE.Points(new THREE.BufferGeometry(), mat); p.frustumCulled = false; p.renderOrder = order; root.add(p); return p; };
  const fill = (p, attrs) => { p.geometry.dispose(); const g = p.geometry = new THREE.BufferGeometry(); for (const [name, [n, list]] of Object.entries(attrs)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); };

  // ---- dust, borders and the veil: they belong to a region and go with it
  const dust = points(cloth(`uniform float uScale, uTime, uReal; uniform vec4 uMid[${NREG}]; uniform vec2 uTurn[${NREG}]; uniform float uLit[${NREG}]; attribute vec3 aCol; attribute vec4 aLook; varying vec4 vC;
    void main() { int r = int(aLook.x + 0.5); vec2 p = position.xy - uMid[r].xy, t = uTurn[r]; p = uMid[r].zw + vec2(p.x * t.x - p.y * t.y, p.x * t.y + p.y * t.x);
      vec4 mv = modelViewMatrix * vec4(p.x * ${UNIT}.0, position.z * ${UNIT}.0, p.y * ${UNIT}.0, 1.0); gl_Position = projectionMatrix * mv; float w = 0.55 + 0.45 * pow(sin(aLook.w * 6.283 + uTime * 0.7), 2.0);
      vC = vec4(aCol, aLook.z * (aLook.w > 0.0 ? w : 1.0) * (1.0 + 1.3 * uLit[r]) * (uReal < 0.5 ? 1.0 : aLook.w > 0.0 ? (uReal > 1.5 ? 1.3 : 0.45) : aLook.y > 0.3 ? 0.0 : 0.22)); ${dotSize('aLook.y * (uReal > 0.5 ? 0.7 : 1.0)', '1.3')} if (uReal > 0.5) gl_PointSize = min(gl_PointSize, 4.0); }`, ROUND, reg), 0);
  { const pos = [], col = [], look = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = () => (r() + r() + r() - 1.5) / 1.5, sh = base.shapes;
    const add = (id, x, y, h, c, size, a, walk = 0) => { pos.push(x, y, h); col.push(...rgb(c)); look.push(regionIndex[id], size, a, walk); };
    const at = ([x0, y0], a, u, v) => { const c = Math.cos(a + TAU / 2), n = Math.sin(a + TAU / 2); return [x0 + u * c - v * n, y0 + u * n + v * c]; }, inside = (u, v) => Math.hypot(u, v) <= 1.04 * ISLAND.size * shapeAt(sh.island, Math.atan2(v, u));
    for (let k = 0; k < ARMS; k++) {
      const m = islandAt(k), a0 = islandAngle(k), R = ISLAND.size, T = TEAMS[k].color, own = (u, v) => { const c = Math.cos(a0 + TAU / 2), n = Math.sin(a0 + TAU / 2), w = r(); if (inside(u * c + v * n, -u * n + v * c)) add(`island${k}`, m[0] + u, m[1] + v, g() * 0.016, w > 0.8 ? '#cfd8ff' : T, 0.035 + w * 0.06, 0.25 + 0.4 * w); };
      for (let i = 0; i < 1500; i++) { // each island in its own way, as on the game's map
        if (k === 0) { const rr = 0.02 + r() * R, a = i % 2 * Math.PI + rr * 14 + g() * 0.35; own(Math.cos(a) * rr, Math.sin(a) * rr); }
        else if (k === 1) { const c = i % 5, ca = c / 5 * TAU + 0.7, cr = R * (0.25 + (c % 3) * 0.2), a = r() * TAU, d = Math.abs(g()) * 0.06; own(Math.cos(ca) * cr + Math.cos(a) * d, Math.sin(ca) * cr + Math.sin(a) * d); }
        else if (k === 2) { const u = g() * R * 0.95, v = g() * 0.03, b = a0 + 0.6; own(u * Math.cos(b) - v * Math.sin(b), u * Math.sin(b) + v * Math.cos(b)); }
        else { const ca = i % 3 / 3 * TAU + 0.4, a = r() * TAU, d = Math.sqrt(r()); own(Math.cos(ca) * R * 0.45 + Math.cos(a) * 0.065 * d, Math.sin(ca) * R * 0.45 + Math.sin(a) * 0.04 * d); }
      }
      for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.8 * ISLAND.size * shapeAt(sh.island, a), [x, y] = at(m, a0, Math.cos(a) * d, Math.sin(a) * d); add(`island${k}`, x, y, 0, T, 0.9 + r() * 0.8, 0.045); }
      for (let i = 0; i < 360; i++) { const a = r() * TAU, d = Math.abs(g()) * shapeAt(sh.front, a), [x, y] = at(frontAt(k), frontAngle(k), Math.cos(a) * d * FRONT.size * FRONT_STRETCH.x, Math.sin(a) * d * FRONT.size * FRONT_STRETCH.y); add(`front${k}`, x, y, g() * 0.012, i % 2 ? T : TEAMS[(k + 1) % ARMS].color, i % 24 ? 0.045 : 0.6, i % 24 ? 0.4 : 0.045); }
      for (let i = 0; i < 220; i++) { const a = r() * TAU, d = Math.abs(g()) * shapeAt(sh.wild, a), [x, y] = at(wildAt(k), a0, Math.cos(a) * d * WILD.len, Math.sin(a) * d * WILD.wide); add(`wild${k}`, x, y, g() * 0.01, T, i % 24 ? 0.04 : 0.45, i % 24 ? 0.38 : 0.045); }
      for (let i = 0, n = 300; i < n; i++) { const a = i / n * TAU, q = ISLAND.size * shapeAt(sh.island, a) + 0.022, [x, y] = at(m, a0, Math.cos(a) * q, Math.sin(a) * q); add(`island${k}`, x, y, 0, T, 0.032, 0.7, i / n * 7 + 0.01); }
      for (let i = 0, n = 90; i < n; i++) { const a = i / n * TAU, f = shapeAt(sh.wild, a), [x, y] = at(wildAt(k), a0, Math.cos(a) * (WILD.len * f + 0.018), Math.sin(a) * (WILD.wide * f + 0.018)); add(`wild${k}`, x, y, 0, T, 0.028, 0.5, i / n * 5 + 0.01); }
      for (let i = 0, n = 110; i < n; i++) { const a = i / n * TAU, f = shapeAt(sh.front, a), [x, y] = at(frontAt(k), frontAngle(k), Math.cos(a) * (FRONT.size * FRONT_STRETCH.x * f + 0.018), Math.sin(a) * (FRONT.size * FRONT_STRETCH.y * f + 0.018)); add(`front${k}`, x, y, 0, C['mood-coral'], 0.028, 0.32, i / n * 5 + 0.01); }
      { const up = R * shapeAt(sh.island, TAU / 4) * 0.98, dn = R * shapeAt(sh.island, -TAU / 4) * 0.98, n = 70; for (let i = 0; i <= n; i++) { const [x, y] = at(m, a0, 0, -dn + i / n * (up + dn)); add(`island${k}`, x, y, 0, C['mood-sky'], 0.032, 0.75, i / n * 9 + 0.01); } }
    }
    // the fairs: their border is a chain of coloured lights, with some of the same colours inside
    for (let k = 0; k < ARMS; k++) { const m = fairAt(k), L = [C['mood-amber'], C['mood-rose'], C['mood-sky'], C['mood-mint']];
      for (let i = 0, n = 44; i < n; i++) { const a = i / n * TAU, q = FAIR.size + 0.035; add(`fair${k}`, m[0] + Math.cos(a) * q, m[1] + Math.sin(a) * q, 0, L[i % 4], 0.1, 1, i % 4 / 4 + 0.01); }
      for (let i = 0; i < 120; i++) { const a = r() * TAU, d = Math.sqrt(r()) * FAIR.size; add(`fair${k}`, m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, g() * 0.01, L[i % 4], 0.04, 0.3); } }
    for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = Math.pow(r(), 0.9) * CORE.size * shapeAt(sh.core, a); add('core', Math.cos(a) * d, Math.sin(a) * d, g() * 0.02 * Math.min(1, d / 0.05), r() < 0.5 ? '#ffe2b0' : '#cfd8ff', i % 40 ? 0.05 : 0.9, i % 40 ? 0.42 : 0.05); }
    for (let i = 0, n = 200; i < n; i++) { const a = i / n * TAU, q = CORE.size * shapeAt(sh.core, a) + 0.025; add('core', Math.cos(a) * q, Math.sin(a) * q, 0, C['mood-lilac'], 0.032, 0.75, i / n * 6 + 0.01); }
    fill(dust, { position: [3, pos], aCol: [3, col], aLook: [4, look] }); }

  // ---- lanes: rows of dots between two systems
  const lanes = points(cloth(`${PLACE} uniform float uScale, uTime, uReal, uCalm; uniform float uOnly; attribute vec4 aLane; varying vec4 vC;
    void main() { vec2 p = mix(placeOf(aLane.x), placeOf(aLane.y), aLane.z); vec4 mv = modelViewMatrix * vec4(p.x * ${UNIT}.0, 0.0, p.y * ${UNIT}.0, 1.0); gl_Position = projectionMatrix * mv;
      vec3 c = aLane.w > 1.5 ? vec3(${rgb(C.dot)}) : aLane.w > 0.5 ? vec3(${rgb(C['mood-mint'])}) : vec3(${rgb(C['dot-soft'])}); float run = aLane.w > 1.5 ? 0.6 + 0.4 * sin(aLane.z * 20.0 - uTime * 5.0) : uReal > 1.5 ? 1.1 + 2.2 * pow(fract(aLane.z - uTime * 0.12 + aLane.x * 0.37), 9.0) : 1.0; // in Neon a light runs along
      vC = vec4(c, (aLane.w > 0.5 ? 1.0 : (uReal > 1.5 ? 0.75 * uCalm : uReal > 0.5 ? 0.45 : 0.8)) * run * (1.0 - uOnly * mix(awayOf(aLane.x), awayOf(aLane.y), aLane.z))); ${dotSize('(aLane.w > 1.5 ? 0.05 : 0.026)', '(aLane.w > 1.5 ? 3.4 : 2.1)')} if (uReal > 0.5) gl_PointSize = min(gl_PointSize, aLane.w > 0.5 ? 6.0 : 3.6); }`), 1);

  // ---- the stars, and in Neon their light in the glass floor (uDrop: how far under them it lies)
  const starry = cloth(`${PLACE} uniform float uScale, uReal, uDrop, uCalm; uniform float uOnly; attribute vec4 aStar; attribute vec3 aCol; varying vec3 vCol; varying vec4 vS;
    void main() { vec2 p = placeOf(aStar.x); vec4 mv = modelViewMatrix * vec4(p.x * ${UNIT}.0, uDrop, p.y * ${UNIT}.0, 1.0); gl_Position = projectionMatrix * mv; vCol = aCol; ${dotSize('aStar.z * 0.62', 'aStar.z * 22.0')} vS = vec4(aStar.y, aStar.w, smoothstep(24.0, 90.0, gl_PointSize), 1.0 - texelFetch(uPlaces, ivec2(int(aStar.x + 0.5) % ${W}, int(aStar.x + 0.5) / ${W}), 0).z); if (uReal > 0.5) gl_PointSize = min(gl_PointSize, uScale * 0.075); if (uDrop < 0.0) vS.w *= 0.16; vS.w *= uCalm * (1.0 - uOnly * awayOf(aStar.x)); if (vS.w < 0.01) gl_Position = vec4(9.0, 9.0, 9.0, 1.0); }`,
  `${FALL} uniform float uTime, uReal; varying vec3 vCol; varying vec4 vS;
    float ball(vec2 q, float r) { return fall(r * 0.75, r, length(q)); }
    void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float l = length(q), k = vS.x, t = uTime + vS.y * 7.0; if (l > 1.0) discard;
      if (uReal > 0.5) { float hot = exp(-l * l * 90.0) * 1.5 + exp(-l * 9.0) * 0.8, ray = (exp(-abs(q.x) * 42.0) + exp(-abs(q.y) * 42.0)) * pow(1.0 - l, 4.0) * 0.4 * (0.85 + 0.15 * sin(t * 2.3)), rim = k > 4.5 ? exp(-pow((length(vec2(q.x, q.y * 2.0)) - 0.3) * 12.0, 2.0)) : 0.0; vec3 c = (vCol * (hot + ray + rim + exp(-l * 4.0) * 0.16 * (1.0 - l)) + vec3(max(0.0, hot - 0.55)) * (k > 4.5 ? 0.0 : 1.0)) * vS.w; if (uReal > 1.5) c += (vCol * 0.8 + 0.2) * vCol * exp(-pow((l - 0.42) * 15.0, 2.0)) * (0.12 + 0.6 * vS.z) * vS.w * (k > 4.5 ? 0.0 : 1.0); gl_FragColor = vec4(min(c, 1.0), 1.0); return; }
      float R = 0.2; vec3 c = vCol * exp(-l * 5.5) * 0.75 * (1.0 - l);
      if (k > 4.5) { float a = atan(q.y * 2.4, q.x), d = length(vec2(q.x, q.y * 2.4)); c += mix(vCol, vec3(1.0, 0.82, 0.45), 0.5 + 0.5 * sin(a * 2.0 + t)) * fall(0.5, 0.62, d) * smoothstep(0.26, 0.36, d) * (0.65 + 0.35 * sin(a * 9.0 - t * 2.0)); c *= 1.0 - ball(q, R * 0.95) * (q.y > 0.0 ? 0.55 : 1.0); }
      else { c += vCol * ball(q, R) + vec3(0.12 + 0.6 * vS.z) * ball(q, R * 0.62); float a = atan(q.y, q.x), n = mod(floor(a / 6.2832 * 10.0 + 0.5 + t * 0.12), 10.0); vec2 o = vec2(cos((n - t * 0.12) / 10.0 * 6.2832), sin((n - t * 0.12) / 10.0 * 6.2832)) * (0.36 + 0.05 * sin(t * 2.0 + n * 1.7)); c += vCol * ball(q - o, 0.05) * 0.9;
        if (k > 0.5 && k < 1.5) c *= 0.85 + 0.15 * sin(t * 3.1) * sin(t * 1.7);
        if (k > 2.5 && k < 3.5) { vec2 s = vec2(cos(t * 0.8), sin(t * 0.8)) * 0.36; c += vec3(1.0, 0.82, 0.45) * ball(q - s, 0.13) + vec3(0.5) * ball(q - s, 0.07); }
        if (k > 1.5 && k < 2.5) { float f = fract(t * 0.25), b = floor(t * 0.25) * 2.4; vec2 u = vec2(cos(b), sin(b)); float along = dot(q, u); c += vCol * fall(0.0, 0.05, abs(dot(q, vec2(-u.y, u.x)))) * step(0.0, along) * fall(0.2, 0.75, along) * max(0.0, 1.0 - f * 3.0); }
        if (k > 3.5 && k < 4.5) { vec2 u = vec2(cos(t * 1.6), sin(t * 1.6)); c += vCol * fall(0.0, 0.05, abs(dot(q, vec2(-u.y, u.x)))) * (1.0 - l) * 1.1; } }
      gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }`, { uDrop: { value: 0 } }), stars = points(starry, 3), image = points(cloth(starry.vertexShader, starry.fragmentShader, { uDrop: { value: -1 } }), -2); image.visible = false;

  // ---- what goes round a system: rings that say what it is (always there), planets, belts and orbits (only close)
  const round = `${PLACE} uniform float uOnly; uniform float uScale, uTime, uClose, uReal, uNear; attribute vec4 aWay; attribute vec4 aHow; attribute vec3 aCol; varying vec4 vC;
    void main() { float a = aWay.z + uTime * aWay.w; vec2 p = placeOf(aWay.x) + vec2(cos(a), sin(a)) * aWay.y; vec4 mv = modelViewMatrix * vec4(p.x * ${UNIT}.0, aHow.z * ${UNIT}.0, p.y * ${UNIT}.0, 1.0); gl_Position = projectionMatrix * mv; if (uOnly * awayOf(aWay.x) > 0.5) gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
      vC = vec4(aCol, aHow.y * NEAR); ${dotSize('aHow.x', '1.7')} }`;
  const marks = points(cloth(round.replace('NEAR', '(uReal > 0.5 ? 0.75 : 1.0) * (1.0 - 0.85 * uNear)')), 2), insides = points(cloth(round.replace('NEAR', 'uClose')), 2);
  function go(gal) {
    const M = { w: [], h: [], c: [] }, I = { w: [], h: [], c: [] }, add = (B, id, rad, ang, spin, size, a, c, high = 0) => { B.w.push(id, rad, ang, spin); B.h.push(size, a, high); B.h.push(0); B.c.push(...rgb(c)); };
    const ring = (id, rad, n, spin, size, a, c) => { for (let i = 0; i < n; i++) add(M, id, rad, i / n * TAU, spin, size, a, Array.isArray(c) ? c[i % c.length] : c); };
    for (const s of gal.systems) {
      if (s.gone || s.veiled) continue;   // the game: not to be seen, or not found yet (galaxy-3d.js)
      if (s.home != null) ring(s.id, 0.024, 22, -0.4, 0.045, 1, TEAMS[s.home].color);
      if (s.aerie != null) { ring(s.id, 0.026, 26, 0.15, 0.04, 0.95, [C.dot, C.dot, C.dot, TEAMS[s.aerie].color]); ring(s.id, 0.017, 16, -0.25, 0.03, 0.8, C.dot); }
      if (s.hall != null || s.own != null) { const c = s.own != null || s.hall > 3 ? TEAMS[s.arm].color : C['mood-amber']; for (let i = 0; i < 16; i++) { const e = i % 4 / 2 - 1, [u, v] = [[e, -1], [1, e], [-e, 1], [-1, -e]][i >> 2]; add(M, s.id, Math.hypot(u, v) * 0.012, Math.atan2(v, u), 0, 0.022, 0.6, c); } }
      if (s.prize) ring(s.id, 0.016, 5, -0.8, 0.05, 1, C['mood-amber']);
      const sp = s.special;
      if (sp === 'haven') ring(s.id, 0.0145, 10, 0.5, 0.036, 0.95, C['mood-coral']); else if (sp === 'nest') ring(s.id, 0.0145, 6, 0.1, 0.055, 0.9, C.bad); else if (sp === 'ruin') ring(s.id, 0.0145, 8, -0.2, 0.04, 0.95, C['mood-amber']);
      else if (sp === 'graveyard') for (let i = 0; i < 11; i++) add(M, s.id, 0.013 + (i % 4) * 0.0025, i * 2.4, 0.05, 0.032, 0.9, '#9aa0ba');
      else if (sp === 'wormhole') for (let i = 0; i < 26; i++) add(M, s.id, 0.007 + i * 0.0004, i * 0.55, -1.6, 0.028, 1 - i / 34, C['mood-peri']);
      else if (sp === 'comets') for (let m = 0; m < 3; m++) for (let i = 0; i < 8; i++) add(M, s.id, 0.0165 + i * 0.0003, m * 2.1 - i * 0.075, 0.35, 0.042 - i * 0.004, 1 - i * 0.11, i ? C['mood-sky'] : '#ffffff');
      const P = planOf(s), R = 0.03; // its inside, as the game builds it (system-plan.js)
      for (const [i, p] of P.planets.entries()) { const c = LOOK[p.look] ?? C.ink, rad = p.orb * R; for (let q = 0; q < 30; q++) add(I, s.id, rad, q / 30 * TAU, 0, 0.006, 0.35, C['dot-soft']);
        add(I, s.id, rad, p.a0, p.sp * 0.3, p.size * R * 26, 1, c); if (p.ringed) for (const e of [-1, 1]) add(I, s.id, rad + e * p.size * R * 1.7, p.a0, p.sp * 0.3, 0.012, 0.9, '#e6dcc0'); for (let m = 0; m < p.moons; m++) add(I, s.id, rad, p.a0 + (m + 1) * (0.1 + p.size), p.sp * 0.3, 0.012, 0.9, '#c9cfe6', (i % 2 ? 1 : -1) * 0.0006); }
      for (const [i, b] of P.belts.entries()) for (let q = 0, of = P.made.belts[i], l = BELT_LOOK[of], css = (c) => `#${c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`, [c1, c2] = of === 'stone' ? ['#9aa3c7', C['mood-amber']] : [css(l.a), css(l.b)], sp = i ? null : beltSpots(P.shape, P.shapeSeed, b * 0.92 * REF_R, 1, 90), n = sp?.length ?? 46; q < n; q++) add(I, s.id, b * R * (sp ? sp[q][1] : 1 + ((q * 13) % 7 - 3) * 0.014), sp ? sp[q][0] : q / 46 * TAU, 0.04, 0.009 + (q % 3) * 0.003, 0.6, q % 4 ? c1 : c2, ((q * 5) % 3 - 1) * 0.0003);
      for (let i = 0; i < P.cloud.length; i += 2) { const [u, v, w] = P.cloud[i]; add(I, s.id, Math.hypot(u, v) * R, Math.atan2(v, u), 0.02, 0.05 + w * 0.05, 0.22, w > 0.5 ? C['mood-lilac'] : C['mood-rose']); }
    }
    for (const isl of gal.islands) for (const id of isl.gates) if (!gal.systems[id].veiled) ring(id, 0.032, 20, 0.3, 0.036, 0.75, C['mood-amber']); // the Warden's gates
    for (const [p, B] of [[marks, M], [insides, I]]) fill(p, { position: [3, new Float32Array(B.c.length)], aWay: [4, B.w], aHow: [4, B.h], aCol: [3, B.c] });
    const st = [], col = []; for (const s of gal.systems) { if (s.gone) continue; st.push(s.id, KIND[s.star], (s.heart ? 2 : 1) * BIG[s.star] * (s.hall != null || s.own != null ? 0.75 : 1), (s.id * 0.618) % 1); col.push(...rgb(STAR_COLOUR[s.star])); }
    fill(stars, { position: [3, new Float32Array(st.length / 4 * 3)], aStar: [4, st], aCol: [3, col] }); image.geometry = stars.geometry;
  }

  let gal = null, shape = null, stood = '', kept = null, keptIn = null, looks = '', ways = '', lit = { region: null, lanes: new Set() };
  function layLanes() {
    const gen = new Set(base.lanes.map(([a, b]) => `${a} ${b}`)), v = [];
    for (const [a, b] of gal.lanes) { const s = gal.systems[a], t = gal.systems[b], how = lit.lanes.has(`${a} ${b}`) ? 2 : gen.has(`${a} ${b}`) ? 0 : 1, n = Math.max(3, Math.min(60, Math.round(Math.hypot(s.x - t.x, s.y - t.y) / 0.0075))); for (let q = 1; q < n; q++) v.push(a, b, q / n, how); }
    fill(lanes, { position: [3, new Float32Array(v.length / 4 * 3)], aLane: [4, v] });
  }
  const sky = {
    root,
    show(g, s) {
      gal = g; shape = s; const d = seat.image.data; for (const o of g.systems) { d[o.id * 4] = o.x; d[o.id * 4 + 1] = o.y; } seat.needsUpdate = true;
      REGIONS.forEach((r, i) => { const [x, y] = regionMid(r.id), [u, v] = regionMid(r.id, s), o = s.regions[r.id] ?? {}, k = o.size ?? 1; reg.uMid.value[i].set(x, y, u, v); reg.uTurn.value[i].set(Math.cos(o.turn ?? 0) * k, Math.sin(o.turn ?? 0) * k); });
      const l = g.systems.map((o) => `${o.star}${o.layout}${o.special}${o.seed}${o.gone ? 'x' : ''}`).join(); if (l !== looks) { looks = l; go(g); }
      const w = g.lanes.join('|'); if (w !== ways) { ways = w; layLanes(); }
    },
    light(what) { lit = { region: what.region ?? null, lanes: what.lanes ?? new Set() }; REGIONS.forEach((r, i) => { reg.uLit.value[i] = r.id === lit.region ? 1 : 0; }); layLanes(); },
    style(real, near = [], close = 0, floor = -1) { flat.uReal.value = real; image.visible = real === 2; image.material.uniforms.uDrop.value = 2 * floor; flat.uNear.value = real ? close : 0; const is = `${near.join()} ${close.toFixed(2)}`; if (is === stood) return; stood = is; const d = seat.image.data; for (let i = 2; i < d.length; i += 4) d[i] = 0; for (const id of near) d[id * 4 + 2] = close; seat.needsUpdate = true; },
    draw(t, dist, still) { flat.uTime.value = still ? 3 : t; const c = Math.max(0, Math.min(1, (9 - dist) / 4)); flat.uClose.value = c; insides.visible = c > 0.01 && !flat.uReal.value; },
    only(ids, k) { flat.uOnly.value = k; if (!ids || !gal || (ids === kept && gal === keptIn)) return; kept = ids; keptIn = gal; const d = seat.image.data, stay = new Set(ids); for (const o of gal.systems) d[o.id * 4 + 3] = stay.has(o.id) ? 0 : 1; seat.needsUpdate = true; },
    calm(k) { dust.visible = !k; flat.uCalm.value = k || 1; if (k) image.visible = false; },
    size(px) { flat.uScale.value = px / (2 * Math.tan(engine.cam.fov * Math.PI / 360)) ; },
    get stats() { return { dots: [dust, lanes, stars, marks, insides].reduce((n, p) => n + (p.geometry.attributes.position?.count ?? 0), 0), lanes: gal?.lanes.length ?? 0, systems: gal?.systems.length ?? 0 }; },
  };
  return sky;
}
