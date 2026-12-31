// The picture of a star system from all sides (games/system-designer.html, docs/system-designer.md): planets, moons and the star
// as the real things built out of dots (src/engine/worlds.js), the rocks of the belts and the comet's core as solid lumps, everything
// else as one cloud of dots. Seven draw calls, however much is in it: where each of them is, the graphics card works out from the clock, as the game does (system.js).
//
//   const space = createSpace(group, { unit })   unit: the picture's size of one world unit
//   space.build(design, { wrong })               anew after every change; wrong: ids whose way round is drawn in coral
//   space.hold(id)                               its way round shines
//   space.move({ T, clock, cam, per })           every frame: the game's clock, the page's own, px a unit of the picture takes
//   space.scale(px)                              the canvas' height in its own pixels
//   space.beltLook(kind), space.cometLook(kind)  { a, b, haze, n }: their colours, for a picture on the shelf
//   space.portrait(three, what, px)              a canvas with a world, moon or star alone, for the shelf: 'world mint', 'world peri+', 'moon ink', 'star red'
//   space.sky.paint(three)                       every frame before it is drawn: the clouds behind it all are painted bit by bit; space.sky.done: all of them
//   space.balls                                  the star, planets and moons as they are drawn, the farthest first: { far, kind }
//   space.shade                                  the shadow the planets and moons throw away from the star, for other shaders: { uniforms, glsl }, glsl: float shadeAt(vec3 p),
//                                                1 in the light, 0 in the dark; p in the group's own space, the star at 0
//   space.grow(r, per)                           how many times larger a planet and its moons are drawn from far away (per: px a world unit)
import * as THREE from 'three';
import { KINDS, reachOf, worldLight } from '../../src/engine/worlds.js';
import { BRAND } from '../../ui/brand.js';
import { BELT, TAU } from './system.js';
import { BELT_LOOK, COMET_LOOK, HOLE_SIZE, SUNS, WORLD, moonSeed, planetSeed, skyLook, starKind } from './system-looks.js';
import { createDome } from './sky-dome.js';
import { layBelt } from './belt-shapes.js';
import { R, beltOf, cometAt, cometOf, sunOf } from './system-design.js';
import { LOOK } from './stars.js';
import { H } from '../../src/core/paint2d.js';

const C = BRAND.color, MOST = 1.6, SMALL = 11, BALLS = 64;   // a planet under SMALL px is drawn up to MOST times larger
const rgb = (c) => c.map((x) => x / 255), hex = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
export const grow = (r, per) => Math.max(1, Math.min(MOST, SMALL / Math.max(0.01, r * per)));

const RINGED = 5;   // added to the seed of a planet with a ring
const HERE = 99;   // a rock with this many turns a second belongs to the comet

const WHERE = `uniform float uT, uClock, uPer; const float TAU = 6.2831853;
  vec2 on(float d, float at, float rate) { float a = TAU * fract(at + fract(uT * rate)); return vec2(cos(a), sin(a)) * d; }
  float grow(float r) { return r > 0.0 ? clamp(${SMALL.toFixed(1)} / max(0.01, r * uPer), 1.0, ${MOST.toFixed(1)}) : 1.0; }`;

// The planets' and moons' shadows, worked out, not drawn: a round column behind each of the eight largest, soft at its edge, that fades out further behind
// (choice: without an end it would lie over half the system). At a rock's or a ship's points only, so it costs a phone next to nothing
const CASTERS = 8, SHADE = `uniform vec4 uShade[${CASTERS}]; uniform int uShadeN;
  float shadeAt(vec3 p) { float d = length(p), l = 1.0; if (d < 0.001) return l; vec3 n = p / d;
    for (int i = 0; i < ${CASTERS}; i++) { if (i >= uShadeN) break; vec4 b = uShade[i]; float a = dot(b.xyz, n), past = d - a; if (a <= 0.0 || past < b.w * 0.3) continue; float off = length(b.xyz - n * a); if (off < b.w * 1.2) l = min(l, max(smoothstep(b.w * 0.78, b.w * 1.12, off), smoothstep(b.w * 7.0, b.w * 22.0, past))); }
    return l; }`;

export function createSpace(group, { unit }) {
  const shade = { uShade: { value: Array.from({ length: CASTERS }, () => new THREE.Vector4()) }, uShadeN: { value: 0 } };
  const uniforms = { ...shade, uT: { value: 0 }, uClock: { value: 0 }, uPer: { value: 20 }, uScale: { value: 600 }, uHeld: { value: -1 }, uRockGrow: { value: 1 }, uComet: { value: new THREE.Vector3() }, uAway: { value: new THREE.Vector3(1, 0, 0) }, uBack: { value: new THREE.Vector3() }, uGas: { value: new THREE.Color() }, uDust: { value: new THREE.Color() }, uCore: { value: 0.1 }, uLong: { value: 1 }, uTail: { value: new THREE.Vector2(1, 1) } };
  let ids = new Map();   // ids: a thing's id -> its number in the shader
  const number = (id) => { if (!ids.has(id)) ids.set(id, ids.size); return ids.get(id); };

  // ---- the balls: aBody (its planet's way: distance, start, turns a second), aOwn (its own round that), aLook (radius, kind, seed, planet's radius)
  // Each is a square that faces the eye. They have no depth of their own, so the farthest is drawn first: `sorted` puts them in that order
  const SQUARE = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), ball = new THREE.InstancedBufferGeometry(); ball.setIndex([0, 1, 2, 0, 2, 3]); ball.setAttribute('position', new THREE.BufferAttribute(SQUARE, 3));
  const field = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(BALLS * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, A = { aBody: field(3), aOwn: field(3), aLook: field(4), aCol: field(3) };
  for (const [k, a] of Object.entries(A)) ball.setAttribute(k, a);
  uniforms.uTime = uniforms.uClock; uniforms.uNeon = { value: 0 };
  const balls = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: `${WHERE} ${SHADE} varying float vDark; attribute vec3 aBody, aOwn, aCol; attribute vec4 aLook; varying vec2 vQ; varying vec3 vR, vU, vF, vL, vC; varying vec4 vB, vA;
      void main() { float g = grow(aLook.w), r = aLook.x * g, k = aLook.y, ring = step(${RINGED.toFixed(1)}, aLook.z), reach = k > 11.5 ? ${reachOf(12)}.0 : k > 9.5 ? ${reachOf(10)} : ring > 0.5 ? ${reachOf(0, 1)} : ${reachOf(0)};
        vec2 q = on(aBody.x, aBody.y, aBody.z) + on(aOwn.x * g, aOwn.y, aOwn.z); if (aLook.w < -0.5) { float a = uClock * 0.3 + aOwn.y; q = vec2(cos(a), sin(a)) * aOwn.x; }   // one of twin suns
        vec3 at = vec3(q.x, 0.0, q.y); vDark = 0.3 + 0.7 * shadeAt(at); vF = normalize(cameraPosition - (modelMatrix * vec4(at, 1.0)).xyz); vR = normalize(cross(vec3(0.0, 1.0, 0.0), vF)); vU = cross(vF, vR);
        vL = normalize(vec3(0.0, 0.0001, 0.0) - at); vC = aCol; vB = vec4(r, k, aLook.z * 3.7, ring); vA = vec4(1.0, reach, 0.35, 0.0); vQ = position.xy * reach; gl_Position = projectionMatrix * modelViewMatrix * vec4(at + (vR * vQ.x + vU * vQ.y) * r, 1.0); }`,
    fragmentShader: `varying float vDark;\n${worldLight({ dots: true })}`.replace(/\}\s*$/, ' gl_FragColor.rgb *= vDark; }') }));   // a moon behind its planet balls.frustumCulled = false; balls.renderOrder = 3;
  let list = [], order = '';   // list: every ball as it was put in; order: how they lie on the graphics card now
  const ways = new THREE.Vector3(), eye = new THREE.Vector3(), mid = new THREE.Vector3(), on = (d, at, rate, T) => { const a = TAU * (at + T * rate); return [Math.cos(a) * d, Math.sin(a) * d]; };
  function sorted(T, clock, cam, per) {
    cam.getWorldDirection(ways); cam.getWorldPosition(eye); group.getWorldPosition(mid);
    for (const b of list) { const g = b.look[3] > 0 ? grow(b.look[3], per) : 1, p = on(...b.body, T), q = b.look[3] < 0 ? on(b.self[0], (clock * 0.3 + b.self[1]) / TAU, 0, 0) : on(b.self[0] * g, b.self[1], b.self[2], T); b.far = (p[0] + q[0] + mid.x - eye.x) * ways.x + (mid.y - eye.y) * ways.y + (p[1] + q[1] + mid.z - eye.z) * ways.z; }
    list.sort((a, b) => b.far - a.far); const now = list.map((b) => b.n).join(); if (now === order) return; order = now;
    list.forEach((b, i) => { A.aBody.setXYZ(i, ...b.body); A.aOwn.setXYZ(i, ...b.self); A.aLook.setXYZW(i, ...b.look); A.aCol.setXYZ(i, ...b.col); }); for (const a of Object.values(A)) { a.clearUpdateRanges(); a.addUpdateRange(0, list.length * a.itemSize); a.needsUpdate = true; }
  }

  // ---- the dots: aBody as above, aOwn (distance, start, turns a second), aMore (turns a second on the page's clock, height, size, planet's radius), aTint (colour, strength), aId
  const DOTS = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${WHERE} ${SHADE} uniform float uScale, uHeld; attribute vec3 aBody, aOwn; attribute vec4 aMore, aTint; attribute float aId; varying vec4 vC;
      void main() { float g = grow(aMore.w); vec2 at = on(aBody.x, aBody.y, aBody.z) + on(aOwn.x * g, aOwn.y + uClock * aMore.x, aOwn.z); vec4 mv = modelViewMatrix * vec4(at.x, aMore.y * g, at.y, 1.0); gl_Position = projectionMatrix * mv;
        bool held = aId >= 0.0 && abs(aId - uHeld) < 0.5; vC = held ? vec4(mix(aTint.rgb, vec3(0.5, 0.75, 1.0), 0.7), 1.0) : aTint; float s = aMore.z * g * uScale * 1.74 / -mv.z; gl_PointSize = clamp(s, (held ? 3.6 : 2.3) * max(1.0, uScale / 900.0), 220.0); vC.a *= min(1.0, 0.7 + s); if (aId < 0.0) vC.a *= 0.25 + 0.75 * shadeAt(vec3(at.x, aMore.y * g, at.y)); }`,
    fragmentShader: 'varying vec4 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float a = exp(-d * 1.6) * vC.a; gl_FragColor = vec4(vC.rgb * a, a); }' });
  const dots = new THREE.Points(new THREE.BufferGeometry(), DOTS); dots.frustumCulled = false; dots.renderOrder = 2;
  // ---- the rocks: aWay (distance, start, turns a second, height; of the comet's: how far from its middle), aRock (radius, seed, what it is, id), aCol, aSpot (its second colour)
  const ROCK = new THREE.ShaderMaterial({ uniforms,
    vertexShader: `${WHERE} uniform float uHeld, uRockGrow; uniform vec3 uComet; attribute vec4 aWay, aRock; attribute vec3 aCol, aSpot; varying vec3 vP, vQ, vW, vC, vS, vV; varying vec3 vK; varying float vLit; ${SHADE}
      float h(float n) { return fract(sin(aRock.y * 91.7 + n * 47.3) * 4373.5); }
      void main() { vec3 p = position; vQ = position * (aWay.z > 90.0 ? 2.0 : 1.0); float k = aRock.z, s = aRock.y * 6.2831853;
        if (k > 4.5) p = clamp(p * 1.75, -1.0, 1.0) * vec3(1.35 + h(1.0) * 0.5, 0.14 + h(2.0) * 0.5 * step(0.6, h(3.0)), 0.45 + h(4.0) * 0.4);          // a piece of hull
        else if (k > 2.5 && k < 3.5) p = p / (abs(p.x) + abs(p.y) + abs(p.z)) * vec3(0.62, 1.5 + h(1.0) * 0.7, 0.62 + h(2.0) * 0.2);                    // a crystal
        else { float lump = sin(p.x * 2.3 + s) * sin(p.y * 2.9 + s * 1.7) + 0.6 * sin(p.z * 3.7 - s * 2.3) + 0.35 * sin((p.x + p.y) * 6.1 + s * 3.1) * sin(p.z * 5.3 + s); if (aWay.z > 90.0) { lump += 0.22 * sin(p.x * 9.0 + s) * sin(p.y * 8.0 - s) * sin(p.z * 10.0); for (float i = 0.0; i < 9.0; i++) { vec3 o = normalize(vec3(h(i + 10.0), h(i + 30.0), h(i + 50.0)) - 0.5); float w = 0.22 + 0.3 * h(i + 70.0), q = length(position - o) / w; lump += -0.75 * w * (1.0 - smoothstep(0.35, 1.0, q)) * 2.0 + 0.22 * exp(-(q - 1.1) * (q - 1.1) * 30.0); } }   // with craters
          p *= 1.0 + 0.24 * lump; p *= vec3(1.1, 0.66 + 0.3 * h(1.0), 0.8 + 0.25 * h(2.0)); }
        vP = p; float a = s + uClock * (0.05 + 0.3 * h(5.0)) * (aWay.z > 90.0 ? 0.5 : 1.0), b = h(6.0) * 6.28 + uClock * 0.11 * h(7.0); mat2 A = mat2(cos(a), sin(a), -sin(a), cos(a)), B = mat2(cos(b), sin(b), -sin(b), cos(b)); p.xz = A * p.xz; p.xy = B * p.xy;
        vec3 at; float r = aRock.x; if (aWay.z > 90.0) { r *= uRockGrow; at = uComet + aWay.xyw * uRockGrow; } else { vec2 q = on(aWay.x, aWay.y, aWay.z); at = vec3(q.x, aWay.w, q.y); }
        vec4 w = vec4(p * r + at, 1.0), mv = modelViewMatrix * w; vW = w.xyz; vLit = shadeAt(w.xyz); vC = aCol; vS = aSpot; vK = vec3(k, aRock.y, abs(aRock.w - uHeld) < 0.5 ? 1.0 : 0.0); vV = normalize(transpose(mat3(viewMatrix)) * -mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uClock; varying vec3 vP, vQ, vW, vC, vS, vV, vK; varying float vLit; const float PI = 3.14159265;
      void main() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), v = normalize(vV), l = normalize(-vW); if (dot(n, v) < 0.0) n = -n; float k = vK.x, s = vK.y * 40.0, sun = dot(n, l), day = smoothstep(-0.15, 0.9, sun) * vLit, edge = pow(1.0 - max(0.0, dot(n, v)), 2.5), shine = pow(max(0.0, dot(n, normalize(l + v))), 24.0);
        vec3 c = mix(vC, vS, smoothstep(0.15, 0.9, sin(vP.x * 4.1 + s) * sin(vP.y * 5.3 + s * 1.3) + 0.5 * sin(vP.z * 6.7 + s)));
        vec3 u = normalize(vQ); float rows = length(vQ) > 1.5 ? 25.0 : 13.0, lat = asin(clamp(u.y, -1.0, 1.0)) / PI + 0.5, row = min(floor(lat * rows), rows - 1.0), cells = max(4.0, floor(2.0 * rows * cos(((row + 0.5) / rows - 0.5) * PI))), lon = (atan(u.z, u.x) / (2.0 * PI) + 0.5) * cells + mod(row, 2.0) * 0.5;
        vec2 q = vec2(fract(lon) - 0.5, fract(lat * rows) - 0.5); float fine = clamp(fwidth(lat * rows) * 1.4, 0.0, 1.0), d = mix(1.0 - smoothstep(0.24, 0.42, length(q)), 0.5, fine);   // dots all over, as on the planets
        vec3 o = c * (0.42 + 0.95 * d) * (0.34 + 1.2 * day) + c * edge * 0.45;
        if (k > 0.5 && k < 1.5) o += vC * edge * 0.7 + shine * 0.9;                                                      // ice: a bright rim
        else if (k > 1.5 && k < 2.5) o = o * 0.85 + vec3(0.9, 0.95, 1.0) * shine * 1.1;                                   // iron
        else if (k > 2.5 && k < 3.5) o = mix(vC, vS, 0.5 + 0.5 * sin(vP.y * 3.0 + s)) * (0.4 + 0.75 * day + 0.25 * d) + edge * vS * 0.8 + shine;   // crystal: light goes through
        else if (k > 3.5 && k < 4.5) { float crack = abs(sin(vP.x * 5.0 + s) + sin(vP.y * 6.0 - s) + sin(vP.z * 5.5 + s * 2.0)); o = vC * (0.5 + 0.9 * d) * (0.5 + 1.2 * day) + mix(vec3(1.0, 0.75, 0.3), vS, smoothstep(0.0, 0.35, crack)) * (1.0 - smoothstep(0.1, 0.6, crack)) * (1.1 + 0.3 * sin(uClock * 1.3 + s)); }
        else if (k > 4.5) { float lamp = step(0.93, fract(sin(floor(vP.x * 5.0) * 12.9 + floor(vP.z * 5.0) * 78.2 + s) * 437.5)); o = o * 0.8 + shine * 0.5 + vS * lamp * (0.5 + 0.5 * sin(uClock * 2.0 + s)); }   // a wreck: some lamps still burn
        o = mix(o, vec3(0.35, 0.65, 1.0) * (0.5 + d), vK.z * 0.12) * (0.42 + 0.58 * vLit); gl_FragColor = vec4(o, 1.0); }` });
  // the large ones, which a fleet flies round, are finer than the small ones, the comet's core is finer still
  const rocks = [2, 0, 11].map((fine) => { const m = new THREE.Mesh(new THREE.InstancedBufferGeometry(), ROCK), shape = new THREE.IcosahedronGeometry(1, fine); m.frustumCulled = false; m.shape = shape.attributes.position; m.geometry.instanceCount = 0; m.geometry.setAttribute('position', m.shape); return m; });
  // ---- the comet's tails and its shine: aBit (how far along 0..1, angle, how far out, 0 gas, 1 dust, 2 shine round the core)
  const BITS = 1500, bit = new Float32Array(BITS * 4); for (let i = 0; i < BITS; i++) bit.set([H(i * 1.7), H(i * 2.9) * TAU, Math.sqrt(H(i * 4.3)), i % 10 === 9 ? 2 : i % 10 < 4 ? 0 : 1], i * 4);
  const tailShape = new THREE.BufferGeometry(); tailShape.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(BITS * 3), 3)); tailShape.setAttribute('aBit', new THREE.Float32BufferAttribute(bit, 4));
  const tail = new THREE.Points(tailShape, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec3 uComet, uAway, uBack, uGas, uDust; uniform float uClock, uScale, uCore, uLong; uniform vec2 uTail; attribute vec4 aBit; varying vec4 vC;
      void main() { float gas = 1.0 - step(0.5, aBit.w), s = fract(aBit.x + uClock * (gas > 0.5 ? 0.09 : 0.045)), size; vec3 side = normalize(vec3(-uAway.z, 0.0, uAway.x)), at; vec2 o = vec2(cos(aBit.y), sin(aBit.y)) * aBit.z;
        if (aBit.w > 1.5) { float r = uCore * (1.0 + 1.6 * aBit.x); at = uComet + vec3(o.x, (fract(aBit.x * 7.0) - 0.5) * 1.6, o.y) * r; vC = vec4(mix(uGas, vec3(1.0), 0.4), 0.3 * min(1.0, uTail.x + uTail.y)); size = uCore * 0.9; }
        else { float strong = gas > 0.5 ? uTail.x : uTail.y, len = uLong * (gas > 0.5 ? 1.0 : 0.72), wide = uCore * 0.75 + len * s * (gas > 0.5 ? 0.05 : 0.13);
          at = uComet + uAway * len * s + (side * o.x + vec3(0.0, o.y, 0.0)) * wide; if (gas < 0.5) at += uBack * len * 0.55 * s * s; else at += side * sin(s * 14.0 - uClock * 2.0) * len * 0.012 * s;
          vC = vec4(mix(gas > 0.5 ? uGas : uDust, vec3(1.0), 0.45 * (1.0 - s) * (1.0 - s)), min(1.0, strong) * (gas > 0.5 ? 0.62 : 0.5) * pow(1.0 - s, 1.4)); size = (0.035 + 0.05 * s) * (1.0 + step(0.9, fract(aBit.x * 31.0))) + uCore * 0.25 * (1.0 - s); }
        vec4 mv = modelViewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(size * uScale * 1.74 / -mv.z, 1.6, 160.0); }`, fragmentShader: DOTS.fragmentShader })); tail.frustumCulled = false; tail.renderOrder = 2;
  const sky = createDome(); group.add(sky.mesh, balls, ...rocks, dots, tail); let comet = { at: 0, turn: 0 };

  function build(d, { wrong = new Set() } = {}) {
    const B = [], own = [], more = [], tint = [], id = []; ids = new Map(); list = []; order = ''; const per = (lap) => 1 / (lap * 60), U = unit, K = R / 7590, none = [0, 0, 0];
    const ballAt = (body, self, look, col) => { if (list.length < BALLS) list.push({ n: list.length, body, self, look, col }); };
    const put = (body, dist, at, { rate = 0, spin = 0, y = 0, size = 0.02, r = 0, col, a = 1, of = -1 }) => { B.push(...body); own.push(dist, at, rate); more.push(spin, y, size, r); tint.push(...col, a); id.push(of); };
    const SOFT = hex(C['dot-soft']), CORAL = hex(C['mood-coral']), sun = sunOf(d), kind = d.star.kind, sr = sun.r * U;
    // the star
    if (kind === 'twin') { ballAt(none, [sr * 0.62, 0, 0], [sr * 0.75, KINDS.sun, 0, -1], SUNS.yellow); ballAt(none, [sr * 0.95, Math.PI, 0], [sr * 0.5, KINDS.sun, 1, -1], SUNS.red); } else ballAt(none, none, [sr * (kind === 'hole' ? HOLE_SIZE : 1), starKind(kind), 0, 0], SUNS[kind]);
    // each planet's way, its ring, its moons and their ways
    for (const p of d.planets) {
      const body = [p.orb * R * U, p.at, per(p.lap)], r = p.r * K * U, bad = wrong.has(p.id), n = Math.round(90 + p.orb * 230), seed = planetSeed(p.id.charCodeAt(1) - 48, p.r); ballAt(body, none, [r, KINDS[WORLD[p.look][0]], seed + (p.ringed ? RINGED : 0), r], WORLD[p.look][1]);
      for (let i = 0; i < n; i++) put(none, body[0], i / n, { size: 0.028, col: bad ? CORAL : SOFT, a: bad ? 0.95 : 0.6, of: number(p.id) });
      for (const m of p.moons) { const mr = m.r * K * U, md = m.d * K * U; ballAt(body, [md, m.at, per(m.lap)], [mr, KINDS[WORLD[m.look][0]], moonSeed(m.d), r], WORLD[m.look][1]); for (let i = 0; i < 44; i++) put(body, md, i / 44, { size: 0.014, r, col: wrong.has(m.id) ? CORAL : SOFT, a: wrong.has(m.id) ? 0.9 : 0.3, of: number(m.id) }); }
    }
    // the belts. The main one is two bands with their gaps, as in the game; the others are loose rings. Each band: large rocks where the game
    // has them, two sizes of smaller ones, dust in lanes, and a haze over it
    const L = [0, 1, 2].map(() => ({ way: [], rock: [], col: [], spot: [] })), rock = (l, way, r, seed, n, of, a, b) => { l.way.push(...way); l.rock.push(r, seed, n, of); l.col.push(...a); l.spot.push(...b); };
    d.belts.forEach((b0, k) => {
      const b = beltOf(b0, !k), of = number(b.id), bad = wrong.has(b.id), P = BELT_LOOK[b.kind], tone = (c) => (bad ? c.map((x, i) => x * 0.35 + CORAL[i] * 0.65) : c), [A1, A2, haze] = [P.a, P.b, P.haze].map(tone), mid = b.orb * R, part2 = (BELT.half + BELT.row) * K * b.wide, lean = Math.sin(b.lean * Math.PI / 180);
      const laid = !k && b.shape ? layBelt(b.shape, b.seed, mid, K) : null;
      if (laid) {   // another shape than the double ring: the game's own rocks, and everything smaller beside them
        const l = laid.rocks, big = b.shape === 'field' || b.shape === 'clumps' ? 0.88 : 0.7, high = 38 * K * b.high, at = (i, far, S) => { const o = l[Math.floor(H(i * 1.31 + S) * l.length)]; if (!o) return null; const y = (H(i * 7.7 + S) + H(i * 8.3 + S) - 1) * high * (0.6 + far * 0.7); return [(mid + (o.d - mid) * b.wide + (H(i * 3.3 + S) + H(i * 5.9 + S) - 1) * 170 * far * K) * U, (o.a + (H(i * 2.7 + S) - 0.5) * 360 * far * K / o.d) / TAU + (b0.turn?.[o.b] ?? 0), per(laid.laps[o.b]), y * U]; };
        l.forEach((o, i) => rock(L[0], [(mid + (o.d - mid) * b.wide) * U, o.a / TAU + (b0.turn?.[o.b] ?? 0), per(laid.laps[o.b]), (H(i * 7.7) - 0.5) * high * 0.6 * U], o.r * big * K * U * b.size, H(i * 4.7 + 3), P.n, of, A1, A2));
        const some = (n, far, S, fn) => { for (let i = 0; i < Math.min(9000, n); i++) { const w = at(i, far, S); if (w) fn(w, i); } }, amount = b.full * P.more[0], dusty = b.full * P.more[1];
        some(420 * amount, 0.8, 3, (w, i) => rock(L[1], w, (18 + H(i * 2.9) * 24) * K * U * b.size, H(i * 6.1), P.n, of, A1, A2)); some(900 * amount, 1.2, 5, (w, i) => rock(L[1], w, (7 + H(i * 3.7) * 10) * K * U * b.size, H(i * 5.3), P.n, of, A1, A2));
        some(2800 * dusty, 1.5, 7, (w, i) => put(none, w[0], w[1], { rate: w[2], y: w[3], size: 0.016 + H(i * 2.3) * 0.024, col: i % 5 ? haze : A2, a: 0.75 })); some(260 * Math.min(2, b.full), 1, 9, (w, i) => put(none, w[0], w[1], { rate: w[2], y: w[3], size: 0.3 + H(i * 3.1) * 0.35, col: haze, a: 0.12 * Math.min(1.7, P.more[1]) }));
        return;
      }
      for (const [q, dist, G, rate] of k ? [[0, mid, b.gaps, 0]] : [[0, mid - part2, b0.gaps ?? BELT.inner.gaps, per(BELT.inner.lap)], [1, mid + part2, b.gaps, per(BELT.outer.lap)]]) {
        const half = BELT.gapHalf * K * b.gap / dist, from = b0.turn?.[q] ?? 0, round = dist * TAU / K, spread = (k ? 120 : 135) * K * b.wide, S = k * 53 + q * 17 + 3, high = 38 * K * b.high;
        const open = (a) => { for (let g = 0; g < G; g++) if (Math.abs(((a * TAU - g * TAU / G + Math.PI * 3) % TAU) - Math.PI) < half) return true; return false; };
        // bunched: thick here, thin there, three to seven times round
        const thick = (a) => { const w = 0.5 + 0.5 * Math.sin(a * TAU * (3 + S % 3) + S) * Math.sin(a * TAU * 2 + S * 1.7); return 1 - b.clump + b.clump * 2.2 * w * w * w; };
        const at = (i, n, wide) => { const a = (i + H(i * 1.31 + S)) / n; if (open(a) || H(i * 9.7 + S) > thick(a)) return null; const u = H(i * 3.3 + S) + H(i * 5.9 + S) - 1, D = (dist + u * spread * wide) * U, y = ((H(i * 7.7 + S) + H(i * 8.3 + S) - 1) * high * (0.6 + wide * 0.7)) * U + D * lean * Math.cos((a + from - b.to) * TAU); return [D, a + from, rate, y]; };
        const some = (step, wide, fn, much) => { const n = Math.min(9000, Math.round(round / step * much)); for (let i = 0; i < n; i++) { const w = at(i, n, wide); if (w) fn(w, i); } };
        some(k ? 230 : 150, k ? 0.8 : 0.6, (w, i) => rock(L[0], w, (k ? 44 : 52) * (1 + H(i * 2.1 + S) * H(i * 1.9 + S) * 1.3) * K * U * b.size, H(i * 4.7 + S), P.n, of, A1, A2), b.full * (k ? P.more[0] : Math.max(1, P.more[0])));   // the main belt's are walls in the game: never fewer
        some(95, 1.1, (w, i) => rock(L[1], w, (18 + H(i * 2.9 + S * 2) * 24) * K * U * b.size, H(i * 6.1 + S), P.n, of, A1, A2), b.full * P.more[0]);
        some(40, 1.6, (w, i) => rock(L[1], w, (7 + H(i * 3.7 + S) * 10) * K * U * b.size, H(i * 5.3 + S), P.n, of, A1, A2), b.full * P.more[0]);
        some(11, 2, (w, i) => { const lane = Math.sin(w[0] / U / (34 * K * b.wide) + S); if (lane < -0.35) return; put(none, w[0], w[1], { rate, y: w[3], size: 0.016 + H(i * 2.3) * 0.024, col: i % 5 ? haze : A2, a: 0.62 + 0.38 * lane }); }, b.full * P.more[1]);
        some(150, 1.2, (w, i) => put(none, w[0], w[1], { rate, y: w[3], size: (0.3 + H(i * 3.1) * 0.35) * Math.sqrt(b.wide), col: haze, a: 0.12 * Math.min(1.7, P.more[1]) }), Math.min(2, b.full));
      }
    });
    // the comet: its core, broken in three or in one, and its way
    { const c = comet = d.comet, q = cometOf(c), P = COMET_LOOK[q.kind], of = number('comet'), r = 95 * K * U * q.size, bad = wrong.has('comet'); uniforms.uCore.value = r; uniforms.uGas.value.setRGB(...P.gas); uniforms.uDust.value.setRGB(...P.dust); uniforms.uTail.value.set(...P.tail).multiplyScalar(q.tail ? Math.min(1, 0.4 + q.tail * 0.6) : 0);
      for (const [x, z, y, k] of q.kind === 'twin' ? [[0, 0, 0, 0.8], [1.35, 0.5, 0.2, 0.5], [-0.9, 1.15, -0.25, 0.42], [0.5, -1.2, 0.1, 0.25]] : [[0, 0, 0, 1]]) rock(L[2], [x * r, y * r, HERE, z * r], r * k, 0.37 + k * 0.21, P.n, of, P.a, P.b);
      for (let i = 0; i < 240; i++) { const p = cometAt(c, 0, i / 240 * TAU); put(none, Math.hypot(p.x, p.y) * U, Math.atan2(p.y, p.x) / TAU, { size: 0.02, col: bad ? CORAL : SOFT, a: bad ? 0.95 : 0.32, of }); } }
    rocks.forEach((m, i) => { const g = new THREE.InstancedBufferGeometry(), l = L[i]; g.setAttribute('position', m.shape); for (const [k, a, n] of [['aWay', l.way, 4], ['aRock', l.rock, 4], ['aCol', l.col, 3], ['aSpot', l.spot, 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n)); g.instanceCount = l.rock.length / 4; m.visible = !!g.instanceCount; m.geometry.dispose(); m.geometry = g; });
    // the edge of the map, the nebula, and the stars behind it all
    for (let i = 0; i < 260; i++) put(none, R * U, i / 260, { size: 0.03, col: SOFT, a: 0.28 });
    if (d.nebula) for (let i = 0; i < 150; i++) put(none, Math.sqrt(H(i * 2.3)) * R * U * 0.95, H(i * 6.1), { spin: 0.0008, y: (H(i * 9) - 0.5) * 1.4, size: 0.9 + H(i * 4) * 1.5, col: rgb(i % 2 ? LOOK.lilac : LOOK.rose), a: 0.055 });
    for (let i = 0; i < 700; i++) { const y = H(i * 1.7) * 2 - 1, r = Math.sqrt(1 - y * y); put(none, r * 90, H(i * 3.9), { y: y * 90, size: 0.1 + H(i * 8) * 0.22, col: i % 7 ? [0.7, 0.8, 1] : [1, 0.85, 0.65], a: 0.35 + H(i * 5) * 0.5 }); }
    sky.set(skyLook(d.sky, d.star.kind)); ball.instanceCount = list.length;
    const g = new THREE.BufferGeometry(), F = (l, n) => new THREE.Float32BufferAttribute(l, n); g.setAttribute('position', F(new Float32Array(id.length * 3), 3)); for (const [k, l, n] of [['aBody', B, 3], ['aOwn', own, 3], ['aMore', more, 4], ['aTint', tint, 4], ['aId', id, 1]]) g.setAttribute(k, F(l, n)); dots.geometry.dispose(); dots.geometry = g;
  }
  // one world or star alone, lit from the upper left, as a canvas
  const shots = new Map(); let studio = null;
  function portrait(three, what, px) {
    const key = `${what} ${px}`; if (shots.has(key)) return shots.get(key);
    if (!studio) { const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.BufferAttribute(SQUARE, 3)); for (const [k, n] of [['aBody', 3], ['aOwn', 3], ['aLook', 4], ['aCol', 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 2), n));
      const m = new THREE.Mesh(g, balls.material.clone()), scene = new THREE.Scene(); m.material.uniforms = { ...uniforms, uT: { value: 0 }, uTime: { value: 3 }, uClock: { value: 3 }, uPer: { value: 1e6 } }; m.frustumCulled = false; scene.add(m); studio = { g, m, scene, cam: new THREE.PerspectiveCamera(4, 1, 1, 200) }; }
    const { g, m, scene, cam } = studio, [type, id] = what.split(' '), look = id.replace('+', ''), star = type === 'star', ring = id.endsWith('+'), put = (i, own, l, col) => { g.attributes.aOwn.setXYZ(i, ...own); g.attributes.aLook.setXYZW(i, ...l); g.attributes.aCol.setXYZ(i, ...col); }, part = star ? (id === 'twin' ? 0.2 : id === 'hole' ? 0.11 : 0.24) : type === 'moon' ? 0.17 : ring ? 0.2 : 0.34;
    if (id === 'twin') { put(0, [0.62, 0.6, 0], [0.75, KINDS.sun, 0, -1], SUNS.yellow); put(1, [0.95, 0.6 + Math.PI, 0], [0.5, KINDS.sun, 1, -1], SUNS.red); } else if (star) put(0, [0, 0, 0], [1, starKind(id), 0, 0], SUNS[id]); else put(0, [40, 0, 0], [1, KINDS[WORLD[look][0]], 1.3 + (ring ? RINGED : 0), 1e9], WORLD[look][1]);
    for (const a of ['aOwn', 'aLook', 'aCol']) g.attributes[a].needsUpdate = true; g.instanceCount = id === 'twin' ? 2 : 1;
    const x = star ? 0 : 40, far = 0.5 / part / Math.tan(cam.fov * Math.PI / 360), way = star ? [0, 0.4, 0.92] : [-0.62, 0.42, -0.66], l = Math.hypot(...way); cam.position.set(x + way[0] / l * far, way[1] / l * far, way[2] / l * far); cam.lookAt(x, 0, 0); cam.far = far + 50; cam.updateProjectionMatrix();
    const target = new THREE.WebGLRenderTarget(px, px), was = three.getRenderTarget(), old = three.getClearColor(new THREE.Color()), oldA = three.getClearAlpha(), d = new Uint8Array(px * px * 4); three.setRenderTarget(target); three.setClearColor(0, 0); three.clear(); three.render(scene, cam); three.readRenderTargetPixels(target, 0, 0, px, px, d); three.setRenderTarget(was); three.setClearColor(old, oldA); target.dispose();
    const c = document.createElement('canvas'); c.width = c.height = px; const pen = c.getContext('2d'), im = pen.createImageData(px, px); let seen = 0;
    for (let y = 0; y < px; y++) for (let i = 0; i < px; i++) { const from = ((px - 1 - y) * px + i) * 4, to = (y * px + i) * 4, a = Math.max(d[from], d[from + 1], d[from + 2], d[from + 3]); seen += a; if (a) { for (let k = 0; k < 3; k++) im.data[to + k] = d[from + k] * 255 / a; im.data[to + 3] = a; } }   // light without cover becomes a see-through colour
    pen.putImageData(im, 0, 0); if (seen) shots.set(key, c); return c;
  }
  return {
    build, portrait, grow, sky, shade: { uniforms: shade, glsl: SHADE }, get balls() { return list.map((b) => ({ far: b.far, kind: b.look[1] })); }, beltLook: (kind) => BELT_LOOK[kind], cometLook: (kind) => COMET_LOOK[kind], hold(id) { uniforms.uHeld.value = id && ids.has(id) ? ids.get(id) : -1; }, scale(px) { uniforms.uScale.value = px; },
    move({ T, clock, cam, per }) { uniforms.uT.value = T; uniforms.uClock.value = clock; uniforms.uPer.value = per; sorted(T, clock, cam, per);
      const cast = list.filter((b) => b.look[3] > 0).sort((a, b) => b.look[0] - a.look[0]).slice(0, CASTERS); uniforms.uShadeN.value = cast.length;
      cast.forEach((b, i) => { const g = grow(b.look[3], per), p = on(...b.body, T), q = on(b.self[0] * g, b.self[1], b.self[2], T); uniforms.uShade.value[i].set(p[0] + q[0], 0, p[1] + q[1], b.look[0] * g); });
      const p = cometAt(comet, T), n = cometAt(comet, T + 4), q = cometOf(comet), l = Math.hypot(p.x, p.y) || 1, v = Math.hypot(n.x - p.x, n.y - p.y) || 1; uniforms.uComet.value.set(p.x * unit, 0, p.y * unit); uniforms.uAway.value.set(p.x / l, 0, p.y / l); uniforms.uBack.value.set((p.x - n.x) / v, 0, (p.y - n.y) / v);
      uniforms.uLong.value = Math.max(500, Math.min(3000, 7e6 / l)) * unit * q.tail; uniforms.uRockGrow.value = grow(95 * R / 7590 * q.size * unit, per); },   // nearer to the star its tail is longer, as in the game
  };
}
