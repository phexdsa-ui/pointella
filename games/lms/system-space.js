// The picture of a star system from all sides (games/system-designer.html, docs/system-designer.md): planets, moons and the
// star as balls covered in dots, everything else as one cloud of dots. Two or three draw calls, however much is in it: where
// each dot is, the graphics card works out from the clock, as the game does (system.js).
//
//   const space = createSpace(group, { unit })   unit: the picture's size of one world unit
//   space.build(design, { wrong })               anew after every change; wrong: ids whose way round is drawn in coral
//   space.hold(id)                               its way round shines
//   space.move({ T, clock, cam, per })           every frame: the game's clock, the page's own, px a unit of the picture takes
//   space.scale(px)                              the canvas' height in its own pixels
//   space.grow(r, per)                           how many times larger a planet and its moons are drawn from far away (per: px a world unit)
import * as THREE from 'three';
import { BRAND } from '../../ui/brand.js';
import { BELT, TAU } from './system.js';
import { R, sunOf } from './system-design.js';
import { sunColour, LOOK } from './stars.js';

const C = BRAND.color, MOST = 1.6, SMALL = 11, BALLS = 64;   // a planet under SMALL px is drawn up to MOST times larger
const rgb = (c) => c.map((x) => x / 255), hex = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const grow = (r, per) => Math.max(1, Math.min(MOST, SMALL / Math.max(0.01, r * per)));

const WHERE = `uniform float uT, uClock, uPer; const float TAU = 6.2831853;
  vec2 on(float d, float at, float rate) { float a = TAU * fract(at + fract(uT * rate)); return vec2(cos(a), sin(a)) * d; }
  float grow(float r) { return r > 0.0 ? clamp(${SMALL.toFixed(1)} / max(0.01, r * uPer), 1.0, ${MOST.toFixed(1)}) : 1.0; }`;

export function createSpace(group, { unit }) {
  const uniforms = { uT: { value: 0 }, uClock: { value: 0 }, uPer: { value: 20 }, uScale: { value: 600 }, uHeld: { value: -1 } };
  let ids = new Map(), rows = 0;   // ids: a thing's id -> its number in the shader
  const number = (id) => { if (!ids.has(id)) ids.set(id, ids.size); return ids.get(id); };

  // ---- the balls: aBody (its planet's way: distance, start, turns a second), aOwn (its own round that), aLook (radius, kind, seed, planet's radius)
  const ball = new THREE.InstancedBufferGeometry(), round = new THREE.SphereGeometry(1, 48, 32); ball.index = round.index; ball.setAttribute('position', round.attributes.position);
  const field = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(BALLS * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, A = { aBody: field(3), aOwn: field(3), aLook: field(4), aCol: field(3) };
  for (const [k, a] of Object.entries(A)) ball.setAttribute(k, a);
  const balls = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms,
    vertexShader: `${WHERE} attribute vec3 aBody, aOwn, aCol; attribute vec4 aLook; varying vec3 vP, vN, vW, vC, vV; varying vec2 vL;
      void main() { float g = grow(aLook.w), r = aLook.x * g, spin = uClock * (aLook.y > 0.5 ? 0.05 : 0.16) + aLook.z * 6.0, c = cos(spin), s = sin(spin);
        vec2 at = on(aBody.x, aBody.y, aBody.z) + on(aOwn.x * g, aOwn.y, aOwn.z); if (aLook.y > 2.5) { float a = uClock * 0.3 + aLook.z; at = vec2(cos(a), sin(a)) * aOwn.x; }
        vP = vec3(position.x * c + position.z * s, position.y, position.z * c - position.x * s); vN = position; vec4 w = vec4(position * r + vec3(at.x, 0.0, at.y), 1.0); vW = w.xyz; vC = aCol; vL = aLook.yz;
        vec4 mv = modelViewMatrix * w; vV = normalize(transpose(mat3(viewMatrix)) * -mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uClock; varying vec3 vP, vN, vW, vC, vV; varying vec2 vL; const float PI = 3.14159265;
      float wave(vec3 p, float s) { return sin(p.x * 3.1 + s) * sin(p.y * 4.3 + s * 1.7) + sin(p.z * 5.2 - s * 2.3 + p.x * 2.0) * 0.6 + sin(p.y * 9.0 + p.z * 7.0 + s) * 0.3; }
      void main() {
        vec3 p = normalize(vP), n = normalize(vN); float rows = 30.0, lat = asin(clamp(p.y, -1.0, 1.0)) / PI + 0.5, row = min(floor(lat * rows), rows - 1.0), mid = ((row + 0.5) / rows - 0.5) * PI, cells = max(4.0, floor(2.0 * rows * cos(mid)));
        float lon = (atan(p.z, p.x) / (2.0 * PI) + 0.5) * cells + mod(row, 2.0) * 0.5; vec2 q = vec2(fract(lon) - 0.5, fract(lat * rows) - 0.5);
        float fine = clamp(fwidth(lat * rows) * 1.4, 0.0, 1.0), d = mix(1.0 - smoothstep(0.26, 0.44, length(q)), 0.5, fine), edge = pow(1.0 - max(0.0, dot(n, normalize(vV))), 2.5);
        if (vL.x > 1.5 && vL.x < 2.5) { gl_FragColor = vec4(mix(vec3(0.004, 0.004, 0.012), vC, pow(edge, 1.4)), 1.0); return; } // a black hole
        if (vL.x > 0.5) { float f = wave(p * 1.4, uClock * 0.4); vec3 c = mix(vC, vec3(1.0), 0.35 + 0.25 * f); gl_FragColor = vec4(c * (0.5 + 0.75 * d) + vC * edge * 0.5, 1.0); return; } // a star
        float land = vL.y > 5.0 ? sin(p.y * 16.0 + sin(p.x * 3.0 + vL.y) * 1.2) * 0.8 : wave(p, vL.y * 7.0), sun = max(0.0, dot(n, normalize(-vW))), lit = 0.3 + 1.15 * smoothstep(-0.25, 1.0, dot(n, normalize(-vW))); // over 5: bands of a giant
        vec3 c = mix(vC * 0.5, mix(vC, vec3(1.0), 0.28), smoothstep(-0.5, 0.7, land)); c = c * (0.3 + 1.05 * d) * lit + vC * edge * (0.12 + 0.5 * sun); gl_FragColor = vec4(c, 1.0); }` })); balls.frustumCulled = false;

  // ---- the dots: aBody as above, aOwn (distance, start, turns a second), aMore (turns a second on the page's clock, height, size, planet's radius), aTint (colour, strength), aId
  const DOTS = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${WHERE} uniform float uScale, uHeld; attribute vec3 aBody, aOwn; attribute vec4 aMore, aTint; attribute float aId; varying vec4 vC;
      void main() { float g = grow(aMore.w); vec2 at = on(aBody.x, aBody.y, aBody.z) + on(aOwn.x * g, aOwn.y + uClock * aMore.x, aOwn.z); vec4 mv = modelViewMatrix * vec4(at.x, aMore.y * g, at.y, 1.0); gl_Position = projectionMatrix * mv;
        bool held = aId >= 0.0 && abs(aId - uHeld) < 0.5; vC = held ? vec4(mix(aTint.rgb, vec3(0.5, 0.75, 1.0), 0.7), 1.0) : aTint; float s = aMore.z * g * uScale * 1.74 / -mv.z; gl_PointSize = clamp(s, (held ? 3.6 : 2.3) * max(1.0, uScale / 900.0), 220.0); vC.a *= min(1.0, 0.7 + s); }`,
    fragmentShader: 'varying vec4 vC; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float a = exp(-d * 1.6) * vC.a; gl_FragColor = vec4(vC.rgb * a, a); }' });
  const dots = new THREE.Points(new THREE.BufferGeometry(), DOTS); dots.frustumCulled = false; dots.renderOrder = 2;
  // the star's glow, always facing the eye
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uCol; varying vec2 vQ; void main() { float d = length(vQ); if (d > 1.0) discard; float a = pow(1.0 - d, 2.4) * 0.8; gl_FragColor = vec4(uCol * a, a); }' })); glow.renderOrder = 1;
  group.add(balls, dots, glow);

  function build(d, { wrong = new Set() } = {}) {
    const B = [], own = [], more = [], tint = [], id = []; ids = new Map(); rows = 0; const per = (lap) => 1 / (lap * 60), U = unit, K = R / 7590, none = [0, 0, 0];
    const ballAt = (body, self, look, col) => { if (rows >= BALLS) return; A.aBody.setXYZ(rows, ...body); A.aOwn.setXYZ(rows, ...self); A.aLook.setXYZW(rows, ...look); A.aCol.setXYZ(rows, ...col); rows++; };
    const put = (body, dist, at, { rate = 0, spin = 0, y = 0, size = 0.02, r = 0, col, a = 1, of = -1 }) => { B.push(...body); own.push(dist, at, rate); more.push(spin, y, size, r); tint.push(...col, a); id.push(of); };
    const SOFT = hex(C['dot-soft']), CORAL = hex(C['mood-coral']), sun = sunOf(d), kind = d.star.kind, sr = sun.r * U, col = kind === 'hole' ? rgb(LOOK.rose) : rgb(sunColour(kind)), AMBER = hex(C['mood-amber']);
    // the star
    if (kind === 'twin') { ballAt(none, [sr * 0.62, 0, 0], [sr * 0.75, 3, 0, 0], col); ballAt(none, [sr * 0.95, 0, 0], [sr * 0.5, 3, Math.PI, 0], rgb(sunColour('red'))); } else ballAt(none, none, [sr, kind === 'hole' ? 2 : 1, 0, 0], col);
    glow.scale.setScalar(sun.corona * U * (kind === 'hole' ? 1.2 : 1.7)); glow.material.uniforms.uCol.value.setRGB(...col);
    if (kind === 'hole') for (let i = 0; i < 900; i++) { const u = H(i); put(none, sr * (1.35 + u * 1.5), H(i * 3), { spin: 0.12 / (0.7 + u), y: (H(i * 5) - 0.5) * 0.02, size: 0.03, col: i % 3 ? col : AMBER, a: 0.9 - u * 0.5 }); }
    if (kind === 'pulsar') for (const s of [0, 0.5]) for (let i = 0; i < 70; i++) put(none, sr * (1.1 + i * 0.13), s, { spin: 0.22, y: 0, size: 0.06 * (1 - i / 90), col, a: 1 - i / 72 });
    for (let i = 0; i < 420; i++) { const u = Math.sqrt(H(i * 1.3)); put(none, sr + (sun.corona * U - sr) * u, H(i * 2.7), { spin: 0.008 * (1.4 - u), y: (H(i * 4.1) - 0.5) * sr * 0.7 * (1 - u), size: 0.035, col, a: 0.75 * (1 - u * 0.8), of: number('sun') }); }
    // each planet's way, its ring, its moons and their ways
    for (const p of d.planets) {
      const body = [p.orb * R * U, p.at, per(p.lap)], r = p.r * K * U, bad = wrong.has(p.id), n = Math.round(90 + p.orb * 230), seed = 1 + H(p.id.charCodeAt(1) * 3.1 + p.r) * 3; ballAt(body, none, [r, 0, seed + (p.ringed ? 5 : 0), r], rgb(LOOK[p.look]));
      for (let i = 0; i < n; i++) put(none, body[0], i / n, { size: 0.028, col: bad ? CORAL : SOFT, a: bad ? 0.95 : 0.6, of: number(p.id) });
      if (p.ringed) for (let i = 0; i < 520; i++) { const u = H(i * 1.9), gap = u > 0.55 && u < 0.66 ? 0.12 : 0; put(body, r * (1.32 + (u + gap) * 0.5), H(i * 3.7), { spin: 0.02 + 0.02 * (1 - u), y: 0, size: r * 0.05, r, col: i % 3 ? rgb(LOOK.lilac) : rgb(LOOK.ink), a: 0.75 }); }
      for (const m of p.moons) { const mr = m.r * K * U, md = m.d * K * U; ballAt(body, [md, m.at, per(m.lap)], [mr, 0, 0.5 + H(m.d), r], rgb(LOOK[m.look])); for (let i = 0; i < 44; i++) put(body, md, i / 44, { size: 0.014, r, col: wrong.has(m.id) ? CORAL : SOFT, a: wrong.has(m.id) ? 0.9 : 0.3, of: number(m.id) }); }
    }
    // the belts: the main one with its two bands and their gaps, as in the game; the others loose
    const ROCK = [0.75, 0.66, 0.5];
    d.belts.forEach((b, k) => {
      const of = number(b.id), bad = wrong.has(b.id), tone = (i) => (bad ? CORAL : i % 4 ? ROCK : AMBER);
      if (k) { const dist = b.orb * R, n = Math.round(dist * TAU / 65); for (let i = 0; i < n; i++) put(none, (dist + (H(i * 3.3) - 0.5) * 220 * K) * U, (i + H(i)) / n, { y: (H(i * 7) - 0.5) * 0.06, size: i % 4 ? 0.035 : 0.09, col: tone(i), a: 0.8, of }); return; }
      const mid = b.orb * R; [['inner', mid - (BELT.half + BELT.row) * K], ['outer', mid + (BELT.half + BELT.row) * K]].forEach(([id2, dist], q) => {
        const G = BELT[id2].gaps, half = BELT.gapHalf / dist, n = Math.round(dist * TAU / 22), from = b.turn?.[q] ?? 0;
        for (let i = 0; i < n; i++) { const a = i / n * TAU; let free = true; for (let g = 0; g < G; g++) if (Math.abs(((a - g * TAU / G + Math.PI * 3) % TAU) - Math.PI) < half) free = false; if (free) put(none, (dist + (H(i * 5.3 + q) - 0.5) * 230 * K) * U, i / n + from, { rate: per(BELT[id2].lap), y: (H(i * 7.7) - 0.5) * 0.08, size: i % 5 ? 0.034 : 0.1, col: tone(i), a: i % 5 ? 0.7 : 1, of }); } });
    });
    // the edge of the map, the nebula, and the stars behind it all
    for (let i = 0; i < 260; i++) put(none, R * U, i / 260, { size: 0.03, col: SOFT, a: 0.28 });
    if (d.nebula) for (let i = 0; i < 150; i++) put(none, Math.sqrt(H(i * 2.3)) * R * U * 0.95, H(i * 6.1), { spin: 0.0008, y: (H(i * 9) - 0.5) * 1.4, size: 0.9 + H(i * 4) * 1.5, col: rgb(i % 2 ? LOOK.lilac : LOOK.rose), a: 0.055 });
    for (let i = 0; i < 700; i++) { const y = H(i * 1.7) * 2 - 1, r = Math.sqrt(1 - y * y); put(none, r * 90, H(i * 3.9), { y: y * 90, size: 0.1 + H(i * 8) * 0.22, col: i % 7 ? [0.7, 0.8, 1] : [1, 0.85, 0.65], a: 0.35 + H(i * 5) * 0.5 }); }
    for (const a of Object.values(A)) a.needsUpdate = true; ball.instanceCount = rows;
    const g = new THREE.BufferGeometry(), F = (l, n) => new THREE.Float32BufferAttribute(l, n); g.setAttribute('position', F(new Float32Array(id.length * 3), 3)); for (const [k, l, n] of [['aBody', B, 3], ['aOwn', own, 3], ['aMore', more, 4], ['aTint', tint, 4], ['aId', id, 1]]) g.setAttribute(k, F(l, n)); dots.geometry.dispose(); dots.geometry = g;
  }
  return {
    build, grow, hold(id) { uniforms.uHeld.value = id && ids.has(id) ? ids.get(id) : -1; }, scale(px) { uniforms.uScale.value = px; },
    move({ T, clock, cam, per }) { uniforms.uT.value = T; uniforms.uClock.value = clock; uniforms.uPer.value = per; glow.quaternion.copy(cam.quaternion); },
  };
}
