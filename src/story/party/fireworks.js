// Fireworks for the New Year party (docs/new-year-film.md). Every spark knows its whole way from the start, so any second can be drawn.
//   const F = createFireworks(list)      list: [{ t, p, kind, c, c2, size, life, dots }]
//        t      when it opens; its rocket leaves the ground 1.2 s before (rise: false: it doesn't)      p  where it opens, size: how far it goes
//        kind   'ball' round, 'double' two rings of colour, 'ring', 'willow' gold that hangs down, 'palm' a few thick arms, 'crackle' glitter, 'shape': its sparks fly
//               to `dots` ([[x, y, z?, [r, g, b]?], ...], in units of `size`) and stand there
//     .points          the drawing (THREE.Points)        .show(t)
//     .light(t)        what falls on the ground now: [r, g, b], about 0 to 2
import * as THREE from 'three';
import { SCALE, seeded } from '../intro/kit.js';

const TAIL = 7;
export function createFireworks(list, seed = 77) {
  const rnd = seeded(seed), A = { position: [], aV: [], aC: [], aD: [], aT: [], aK: [] }; // aT: born, life, fall, drag   aK: size, twinkle, how far back in its tail, stands   aD: the colour it turns to
  const spark = (o, v, c, d, born, life, fall, drag, size, twinkle, stand = 0, tail = TAIL, gap = 0.045) => { for (let i = 0; i < tail; i++) { const k = i / tail, f = i ? 0.75 * (1 - k) ** 1.6 : 1.25; A.position.push(...o); A.aV.push(...v); A.aC.push(c[0] * f, c[1] * f, c[2] * f); A.aD.push(d[0] * f, d[1] * f, d[2] * f); A.aT.push(born, life, fall, drag); A.aK.push(size * (1 - 0.55 * k), twinkle, i * gap, stand); } };
  const ball = () => { const a = rnd() * 6.2832, u = rnd() * 2 - 1, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, u, Math.sin(a) * s]; };
  const spans = []; // where each one's sparks lie: only those in the air are handed to the graphics card
  for (const b of list) {
    const first = A.position.length / 3;
    const c = b.c.map((x) => x * 5.5 + 0.25), d = (b.c2 ?? b.c).map((x) => x * 4.6 + 0.12), R = b.size, O = b.p, L = b.life ?? 2.6, t = b.t;
    if (b.rise !== false) { const far = O[1] - 4, k = 1.4, T = 1.2, v = far * k / (1 - Math.exp(-k * T)); for (let i = 0; i < 3; i++) spark([O[0] + (rnd() - 0.5), 4, O[2]], [(rnd() - 0.5) * 3, v, 0], [2.4, 1.5, 0.7], [1.6, 0.7, 0.2], t - T, T, 0, k, 2.2, 0.6, 0, 9, 0.03); }
    const go = (w, r, o = {}) => { const k = o.drag ?? 1.9; spark(O, w.map((x) => x * r * k), o.c ?? c, o.d ?? d, t + (o.late ?? 0), L * (0.72 + 0.4 * rnd()) * (o.life ?? 1), o.fall ?? 7, k, (o.size ?? 2.6) * (b.fat ?? 1.7), o.twinkle ?? 0.35, o.stand ?? 0, o.tail ?? TAIL, o.gap ?? 0.045); };
    if (b.kind === 'shape') for (const q of b.dots) go([q[0], q[1], q[2] ?? 0], R, { c: q[3]?.map((x) => x * 4) ?? c, d: q[3]?.map((x) => x * 3.2) ?? d, drag: 3.4, fall: 0.5, size: b.dot ?? 3.2, twinkle: 0.12, stand: 1, tail: 5, gap: 0.05 });
    else if (b.kind === 'ring') { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...ball()).setZ(1.2).normalize()), v = new THREE.Vector3(); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832; go(v.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(q).toArray(), R); } for (let i = 0; i < 60; i++) go(ball(), R * 0.42, { c: d, d: c }); }
    else if (b.kind === 'willow') for (let i = 0; i < 170; i++) go(ball(), R * (0.6 + 0.4 * rnd()), { fall: 11, drag: 1.3, tail: 14, gap: 0.075, life: 1.35, twinkle: 0.7, size: 2.1 });
    else if (b.kind === 'palm') for (let i = 0; i < 16; i++) { const w = ball(); w[1] = Math.abs(w[1]) * 0.8 + 0.2; for (let j = 0; j < 7; j++) go(w.map((x) => x + (rnd() - 0.5) * 0.09), R * (0.7 + 0.3 * rnd()), { fall: 12, drag: 1.5, tail: 14, gap: 0.06, size: 3 }); }
    else if (b.kind === 'crackle') { for (let i = 0; i < 110; i++) go(ball(), R * (0.5 + 0.5 * rnd())); for (let i = 0; i < 240; i++) { const w = ball(), r = R * (0.45 + 0.6 * rnd()); spark(O.map((x, k) => x + w[k] * r - (k === 1 ? 6 : 0)), [0, -4, 0], [4, 3.6, 3], [2, 1.6, 1.2], t + 0.9 + rnd() * 1.1, 0.16 + rnd() * 0.2, 2, 1, 3.4, 1, 0, 1); } }
    else { const n = b.kind === 'double' ? 150 : 230; for (let i = 0; i < n; i++) go(ball(), R * (0.93 + 0.1 * rnd())); if (b.kind === 'double') for (let i = 0; i < 110; i++) go(ball(), R * 0.52, { c: d, d }); }
    spans.push([first, A.position.length / 3, b.t - 1.3, b.t + 2 + (b.life ?? 2.6) * 1.6]);
  }
  const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(A)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, a.length / (A.position.length / 3)));
  const uT = { value: 0 }, points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT, uScale: SCALE }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uT, uScale; attribute vec3 aV, aC, aD; attribute vec4 aT, aK; varying vec3 vCol;
      void main() { float now = uT - aT.x, a = now - aK.z * smoothstep(0.0, 1.0, now * 2.0), u = now / aT.y; if (a < 0.0 || now < 0.0 || u > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vCol = vec3(0.0); return; }
        vec3 p = position + aV * (1.0 - exp(-a * aT.w)) / aT.w; float s = max(0.0, a - 0.35); p.y -= aT.z * s * s * mix(1.0, 0.25, aK.w);
        float k = aK.w > 0.5 ? smoothstep(1.0, 0.72, u) : pow(1.0 - u, 1.4), tw = fract(sin(dot(position.xz + aV.xy, vec2(12.9, 78.2))) * 43758.5); k *= mix(1.0, step(0.35, fract(uT * 9.0 * (0.6 + tw) + tw * 7.0)) * 1.4, aK.y * smoothstep(0.25, 0.7, u));
        vCol = mix(aC, aD, smoothstep(0.1, 0.6, u)) * k + aC * 2.0 * exp(-now * 9.0); vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float z = aK.x * uScale / max(1.0, -v.z); vCol *= min(1.0, z * z / 2.6); gl_PointSize = clamp(z, 1.6, 60.0); }`,
    fragmentShader: 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; gl_FragColor = vec4(vCol * exp(-d * 3.4), 1.0); }' })); points.frustumCulled = false; points.renderOrder = 2;
  return { points, count: A.position.length / 3, show(t) { uT.value = t; let a = Infinity, z = 0; for (const [from, to, on, off] of spans) if (t > on && t < off) { a = Math.min(a, from); z = Math.max(z, to); } points.visible = z > 0; if (z) g.setDrawRange(a, z - a); },
    light(t) { const s = [0, 0, 0]; for (const b of list) { const a = t - b.t; if (a > 0 && a < 4) { const k = Math.exp(-a * 1.5) * Math.min(1, a * 20) * (b.size / 70); for (let i = 0; i < 3; i++) s[i] += b.c[i] * k; } } return s; } };
}
