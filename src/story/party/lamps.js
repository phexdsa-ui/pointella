// What the New Year party (docs/new-year-film.md) is lit with: lamps that run with the beat, points of letters and shapes, beams of light, confetti.
//   BPM, beatOf(t)                    the party's beat: everything there moves with it
//   createLamps(list)                 list: [{ p, c, s, ph, way }]: place, colour, size, ph: when it is its turn (in beats), way: 0 steady, 1 runs, 2 twinkles
//                                     -> THREE.Points with .beat (uniform), .gain (uniform)
//   textDots(text, { h, step })       a word as places [[x, y], ...] round its middle, h high (Bungee)
//   createBeams(n)                    .show([{ p, way, long, from, to, c }], t)   shafts of light in drifting haze, `from` and `to` wide at their ends
//   createConfetti(n, box)            .show(t, k)      paper that falls through the box [x, y, z, w, h, d], for ever
import * as THREE from 'three';
import { SCALE, seeded } from '../intro/kit.js';

export const BPM = 120, beatOf = (t) => t * BPM / 60;
export const MOODS = { rose: [1, 0.09, 0.4], coral: [1, 0.22, 0.09], amber: [1, 0.62, 0.13], mint: [0.12, 0.88, 0.35], sky: [0.08, 0.64, 1], peri: [0.2, 0.26, 1], lilac: [0.46, 0.25, 0.9] };
export const COLOURS = Object.values(MOODS), pick = (i, k = 1) => COLOURS[((Math.floor(i) % 7) + 7) % 7].map((x) => x * k);

const DOT = 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; gl_FragColor = vec4(vCol * (exp(-d * 3.0) + 1.4 * exp(-d * 14.0)), 1.0); }';
export function createLamps(list) {
  const g = new THREE.BufferGeometry(), f = (k, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(list.flatMap((l) => (k === 'position' ? l.p : k === 'aCol' ? l.c : [l.s ?? 1, l.ph ?? 0, l.way ?? 0])), n)); f('position', 3); f('aCol', 3); f('aHow', 3);
  const beat = { value: 0 }, gain = { value: 1 }, o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uScale: SCALE, uBeat: beat, uGain: gain }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: DOT,
    vertexShader: `uniform float uScale, uBeat, uGain; attribute vec3 aCol, aHow; varying vec3 vCol; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; float u = fract((uBeat - aHow.y) * 0.25), k = aHow.z < 0.5 ? 1.0 : aHow.z < 1.5 ? 0.3 + 1.5 * exp(-u * 5.0) : 0.25 + 1.6 * pow(0.5 + 0.5 * sin(uBeat * 2.1 + aHow.y * 6.28), 6.0);
      float s = aHow.x * uScale / max(0.1, -v.z); vCol = aCol * k * uGain * min(1.0, s * s / 1.7); gl_PointSize = clamp(s, 1.3, 90.0); }` })); o.frustumCulled = false; o.beat = beat; o.gain = gain; return o;
}

export function textDots(text, { h = 10, step = 6, rows = 14 } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), S = 6, font = (px) => { g.font = `${px}px Bungee`; g.letterSpacing = `${S}px`; };
  font(100); const px = 100 * rows * S / g.measureText('H').actualBoundingBoxAscent; font(px); const w = Math.ceil(g.measureText(text).width) + S; c.width = w; c.height = (rows + 4) * S; font(px); g.fillText(text, 0, (rows + 1) * S);
  const d = g.getImageData(0, 0, w, c.height).data, out = []; for (let y = S / 2; y < c.height; y += step) for (let x = S / 2; x < w; x += step) if (d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 110) out.push([(x - w / 2) / S / rows * h, (rows / 2 + 1 - y / S) / rows * h]); return out;
}

export function createBeams(n) {
  const uT = { value: 0 }, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  const at = Object.fromEntries([['aP', 3], ['aW', 3], ['aC', 3], ['aS', 2]].map(([k, z]) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * z), z); g.setAttribute(k, b); return [k, b]; })); g.instanceCount = 0;
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aP, aW, aC; attribute vec2 aS; varying vec3 vC, vW; varying vec2 vU; void main() { vU = position.xy; vC = aC; vec3 p = aP + aW * position.y, e = cameraPosition - p, s = normalize(cross(aW, e)); p += s * position.x * mix(aS.x, aS.y, position.y); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `uniform float uT; varying vec3 vC, vW; varying vec2 vU; float hh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float nn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { float a = abs(vU.x), k = (pow(max(0.0, 1.0 - a), 1.8) + 0.5 * exp(-a * a * 30.0)) * pow(max(0.0, 1.0 - vU.y), 1.3) * smoothstep(0.0, 0.015, vU.y); float smoke = 0.35 + 1.2 * smoothstep(0.25, 0.8, nn(vW * 0.06 + vec3(uT * 0.3, -uT * 0.15, uT * 0.2))); gl_FragColor = vec4(vC * k * smoke, 1.0); }`, uniforms: { uT } })); o.frustumCulled = false; o.renderOrder = 3;
  o.show = (list, t = 0) => { uT.value = t; list.slice(0, n).forEach((b, i) => { const l = Math.hypot(...b.way) || 1; at.aP.set(b.p, i * 3); at.aW.set(b.way.map((x) => x / l * b.long), i * 3); at.aC.set(b.c, i * 3); at.aS.set([b.from ?? 1, b.to ?? 10], i * 2); }); g.instanceCount = Math.min(n, list.length); for (const b of Object.values(at)) b.needsUpdate = true; }; return o;
}

export function createConfetti(n, [x, y, z, w, h, d]) {
  const g = new THREE.InstancedBufferGeometry(), rnd = seeded(515); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -0.6, 0, 1, -0.6, 0, 1, 0.6, 0, -1, -0.6, 0, 1, 0.6, 0, -1, 0.6, 0], 3));
  const p = [], c = [], r = []; for (let i = 0; i < n; i++) { p.push(rnd(), rnd(), rnd()); c.push(...pick(rnd() * 7)); r.push(rnd(), rnd(), rnd()); }
  for (const [k, a] of [['aP', p], ['aC', c], ['aR', r]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), 3)); g.instanceCount = n;
  const uT = { value: 0 }, uK = { value: 1 }, o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT, uK, uA: { value: new THREE.Vector3(x, y, z) }, uB: { value: new THREE.Vector3(w, h, d) } }, side: THREE.DoubleSide,
    vertexShader: `uniform float uT, uK; uniform vec3 uA, uB; attribute vec3 aP, aC, aR; varying vec3 vC; void main() { float fall = 0.7 + aR.x * 0.6; vec3 q = fract(vec3(aP.x, aP.y - uT * fall * 9.0 / uB.y, aP.z)); vec3 w = uA + (q - vec3(0.5, 0.0, 0.5)) * uB; w.x += sin(uT * (1.2 + aR.y) + aR.z * 6.3) * 2.2; w.z += cos(uT * (1.0 + aR.z) + aR.x * 6.3) * 2.2;
      float a = uT * (3.0 + 5.0 * aR.y) + aR.z * 6.3, b = uT * (2.0 + 3.0 * aR.x) + aR.x * 6.3; vec3 e1 = vec3(cos(b), 0.0, sin(b)), e2 = vec3(-sin(b) * sin(a), cos(a), cos(b) * sin(a)); float s = (aR.y < uK ? 0.34 : 0.0) * smoothstep(3.0, 9.0, distance(cameraPosition, w)); /* none right before the lens: one piece covered a face */ w += (e1 * position.x + e2 * position.y) * s; vec3 no = cross(e1, e2); float l = abs(dot(no, normalize(cameraPosition - w))); vC = aC * (0.25 + 1.2 * l * l); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }' })); o.frustumCulled = false; o.show = (t, k = 1) => { uT.value = t; uK.value = k; o.visible = k > 0; }; return o;
}
