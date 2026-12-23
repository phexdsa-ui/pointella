// How a hyper looks (docs/brawl.md, "Hypers"): the ships that come in, their shots, the rings while the charge is called.
// Everything follows from the rules' ticks (rules.js HYPERS), so it stands still when the fight does.
//   const h = createHyper(scene)
//     await h.load(three, cam)            the ships, after the fighters: until then only the shots are drawn
//     h.update(bout, ticks, { me, rival, away, clock })   ticks: since the last tick, 0..1; me, rival: where their middles are,
//                                         [x, y, z]; away: [x, z] away from the viewer
//     h.view                              how much the camera makes room for the ship, 0..1; h.dark: how dark the sky is
//     h.scale(px)  .ready  .drawn (dots in this frame)  .ships ([name, visible, x, y, z])
import * as THREE from 'three';
import { loadShip, dotsMaterial } from '../../src/ships/load-ship.js';
import { HYPERS } from './rules.js';

const MAX = 5000, FLIGHT = 13; // dots in a frame; ticks a dart's shot is on its way
const BLUE = [0.3, 0.72, 1], GOLD = [1, 0.8, 0.38], WHITE = [1, 1, 1];
const DARTS = [[0, 0, 0], [-6.5, 1.6, 3.4], [-6.5, 1.6, -3.4]]; // the three darts: along, up, across
const clamp = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

export function createHyper(scene) {
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), size = new Float32Array(MAX), geo = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', pos, 3], ['aCol', col, 3], ['aSize', size, 1]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uScale; attribute vec3 aCol; attribute float aSize; varying vec3 vCol; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vCol = aCol; gl_PointSize = max(1.5, aSize * uScale / -mv.z); }',
    fragmentShader: 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * exp(-d * 2.6); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }',
  });
  const cloud = new THREE.Points(geo, mat); cloud.frustumCulled = false; scene.add(cloud);
  const lines = dotsMaterial(1.1), fleet = { darts: [], mother: null }, at = new THREE.Vector3(), to = new THREE.Vector3();
  let n = 0;
  const dot = (x, y, z, c, k = 1, s = 0.3) => { if (n >= MAX || y < 0) return; pos.set([x, y, z], n * 3); col.set([c[0] * k, c[1] * k, c[2] * k], n * 3); size[n++] = s; };
  const H = {
    ready: false, view: 0, dark: 0, drawn: 0,
    get ships() { return [...fleet.darts.map((o, i) => [`dart ${i + 1}`, o]), ['mothership', fleet.mother]].filter(([, o]) => o).map(([k, o]) => [k, o.visible, ...o.position.toArray()]); },
    async load(three, cam) {
      const [dart, mother] = await Promise.all([loadShip('dart', lines, { len: 7.5 }), loadShip('mothership', lines, { len: 30 })]);
      fleet.mother = mother.root; fleet.darts = DARTS.map((_, i) => (i ? dart.root.clone(true) : dart.root));
      // drawn once too small to see: its first real frame must not be the one that hands the pictures to the GPU
      const all = [...fleet.darts, fleet.mother], cull = [];
      for (const o of all) { o.scale.setScalar(1e-4); o.position.set(0, 5, 0); o.traverse((m) => { if (m.isMesh || m.isPoints) { cull.push(m); m.frustumCulled = false; } }); scene.add(o); }
      three.render(scene, cam); for (const m of cull) m.frustumCulled = true; for (const o of all) { o.visible = false; o.scale.setScalar(1); }
      H.ready = true;
    },
    update(bout, ticks, { me, rival, away, clock }) {
      n = 0; lines.uniforms.uTime.value = clock; let view = 0, dark = 0;
      for (const o of fleet.darts) o.visible = false; if (fleet.mother) fleet.mother.visible = false;
      if (bout.me.act === 'call') { const k = clamp((bout.me.at + ticks) / 12); call(me, bout.me.at + ticks, bout.me.level); dark = 0.5 * k; view = bout.me.level > 1 ? 0.6 * ease((bout.me.at - 34) / 20) : 0; }
      const y = bout.hyper;
      if (y) {
        const t = y.at + ticks, h = HYPERS[y.level], d = [Math.sin(y.face), Math.cos(y.face)];
        dark = Math.max(dark, 0.7 * Math.min(clamp(t / 10 + 0.7), clamp((h.last - t) / 24)));
        if (y.level === 1) darts(h, t, y, d, rival, away); else { view = Math.max(view, Math.max(0.6, ease(t / 40)) * ease((h.last - t) / 30)); mother(h, t, y, d, rival, away, clock); }
      }
      H.view = view; H.dark = dark; H.drawn = n; geo.setDrawRange(0, n); for (const a of Object.values(geo.attributes)) a.needsUpdate = true;
    },
    scale(px) { mat.uniforms.uScale.value = px; lines.uniforms.uScale.value = px; },
  };
  // the charge is called: rings of dots draw in round the one who calls
  function call([x, y, z], t, level) {
    for (let r = 0; r < 4; r++) {
      const u = (t / 16 + r / 4) % 1, R = 7 * (1 - u) + 0.8, C = level > 1 ? GOLD : BLUE, tilt = r * 0.8 + t * 0.03;
      for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2 + t * 0.05; dot(x + Math.cos(a) * R, y + Math.sin(a) * Math.sin(tilt) * R, z + Math.sin(a) * Math.cos(tilt) * R, i % 6 ? C : WHITE, u * 1.3, 0.24); }
    }
  }
  // three darts fly over the ring; each shot is an arrowhead of dots on a dashed trail
  function darts(h, t, y, d, rival, away) {
    const fly = (u) => { const s = u * 2 - 1; return { along: 46 * (Math.sign(s) * Math.abs(s) ** 1.7), up: 15 + 9 * s * s }; }; // slow over the rival, fast on the way in and out
    const where = (i, tick, out) => { const { along, up } = fly(clamp(tick / h.last)), [a, b, c] = DARTS[i]; return out.set(y.x + d[0] * (along + a) + away[0] * (5 + c), up + b, y.z + d[1] * (along + a) + away[1] * (5 + c)); };
    fleet.darts.forEach((o, i) => { o.visible = t < h.last; where(i, t, o.position); where(i, t + 1.5, to); if (to.distanceTo(o.position) > 1e-3) { o.up.set(0, 1, 0); o.lookAt(to); } o.rotateX(0.12); });
    h.shots.forEach((hit, k) => {
      const u = 1 - (hit - t) / FLIGHT; if (u <= 0 || u > 1) return;
      const from = where(k % 3, hit - FLIGHT, at), g = rival, lead = (v) => [from.x + (g[0] - from.x) * v, from.y - 1 + (g[1] - from.y + 1) * v + Math.sin(v * Math.PI) * 1.6, from.z + (g[2] - from.z) * v];
      const p = lead(u), q = lead(Math.max(0, u - 0.05)), l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1, f = p.map((v, i) => (v - q[i]) / l), side = [-f[1], f[0], 0], sl = Math.hypot(...side) || 1;
      for (let i = 0; i < 6; i++) for (const s of i ? [-1, 1] : [0]) dot(p[0] - f[0] * i * 0.3 + side[0] / sl * s * i * 0.18, p[1] - f[1] * i * 0.3 + side[1] / sl * s * i * 0.18, p[2] - f[2] * i * 0.3, i ? BLUE : WHITE, 1.8, 0.42);
      for (let i = 1; i < 34; i++) { const v = u - i * 0.02; if (v < 0 || i % 4 === 3) continue; const w = lead(v); dot(w[0], w[1], w[2], i % 8 === 0 ? GOLD : BLUE, 1.2 * (1 - i / 34), 0.28); }
    });
  }
  // the mothership comes down over the ring; its beam: lines of dots down to the rival, two strands turning round them, rings on the ground
  function mother(h, t, y, d, rival, away, clock) {
    const o = fleet.mother, first = h.shots[0], end = h.shots.at(-1), up = 24 + 26 * (1 - ease(t / 36)) + 40 * ease((t - end - 8) / 40), mx = y.x + away[0] * 7, mz = y.z + away[1] * 7;
    if (o) { o.visible = t < h.last; o.position.set(mx, up + Math.sin(clock * 1.3) * 0.3, mz); o.up.set(0, 1, 0); o.lookAt(mx + d[0] * 8 - away[0] * 5, up - 1.4, mz + d[1] * 8 - away[1] * 5); }
    const top = up - 3, load = clamp((t - first + 26) / 22);
    if (t < first + 2) for (let r = 0; r < 3; r++) { const u = (t / 14 + r / 3) % 1, R = 7 * (1 - u) + 0.4; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2 - t * 0.06; dot(mx + Math.cos(a) * R, top - 0.6 - u, mz + Math.sin(a) * R, i % 5 ? GOLD : WHITE, load * u * 1.6, 0.36); } }
    const on = ease((t - first + 6) / 6) * (1 - ease((t - end) / 9)); if (on <= 0.01) return;
    const gx = rival[0], gz = rival[2], R = 3.2 * on * (1 + 0.08 * Math.sin(clock * 60)), reach = clamp((t - first + 7) / 6), N = 84;
    for (let i = 0; i < N; i++) {
      const v = i / N; if (v > reach) break; const x = mx + (gx - mx) * v, z = mz + (gz - mz) * v, yy = top * (1 - v), run = (v * 9 - t * 0.35) % 1, w = R * (0.35 + 0.65 * Math.min(1, v * 3));
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = w * (k % 2 ? 0.95 : 0.5); dot(x + Math.cos(a) * r, yy - (k % 3) * 0.1, z + Math.sin(a) * r, k % 2 ? BLUE : WHITE, on * (Math.abs(run) < 0.5 ? 1.6 : 0.7), k % 2 ? 0.46 : 0.6); }
      for (const ph of [0, Math.PI]) for (let j = 0; j < 3; j++) { const a = (v + j / N / 3) * 16 - t * 0.4 + ph; dot(x + Math.cos(a) * w * 1.35, yy - j * top / N / 3, z + Math.sin(a) * w * 1.35, GOLD, on * 1.5, 0.5); }
    }
    for (let r = 0; r < 3; r++) { const u = (t / 18 + r / 3) % 1, Q = 2 + u * 9; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; dot(gx + Math.cos(a) * Q, 0.12, gz + Math.sin(a) * Q, i % 6 ? BLUE : GOLD, on * (1 - u) * 1.4, 0.34); } }
  }
  return H;
}
