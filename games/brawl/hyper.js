// How a hyper looks (docs/brawl.md, "Hypers"): the ships that come in, their shots, the rings while the charge is called.
// Everything follows from the rules' ticks (rules.js HYPERS), so it stands still when the fight does.
//   const h = createHyper(scene)
//     await h.load(three, cam, fleet, colour)   a fleet's ships in a colour (fleet.js), after the fighters; until then only the shots are drawn
//     h.paint(colour, foe)                another colour (foe: the rival's, for a hyper of the rival) for its lights, shots and rings
//     h.pass(move)                        a ship of the fleet goes by behind the fight, or jumps in and out (PASSES)
//     h.update(bout, ticks, { me, rival, away, clock })   ticks: since the last tick, 0..1; me, rival: where their middles are,
//                                         [x, y, z]; away: [x, z] away from the viewer
//     h.view                              how much the camera makes room for the ship, 0..1; h.dark: how dark the sky is
//     h.scale(px)  .ready  .drawn (dots in this frame)  .ships ([name, visible, x, y, z])
import * as THREE from 'three';
import { loadFleet, dropFleet, lightOf, breath } from './fleet.js';
import { HYPERS } from './rules.js';

const MAX = 5000, FLIGHT = 13; // dots in a frame; ticks a dart's shot is on its way
// A move that lands brings a ship into the background: by: it flies past, jump: it teleports in, hangs there and jumps away
export const PASSES = { hook: ['guard', 'by'], kick: ['cruiser', 'by'], launcher: ['shift', 'jump'], sweep: ['pierce', 'by'], throw: ['jam', 'jump'], special: ['destroyer', 'jump'], airKick: ['burst', 'by'], airRise: ['pierce', 'jump'], dive: ['guard', 'jump'] };
const LONG = { mothership: 30, cruiser: 15, destroyer: 17, shift: 14, pierce: 15, guard: 15, jam: 14, burst: 14, dart: 8 }; // how long each is here; a figure is 10 tall
const BY = 1.9, STAY = 1.7, REST = 0.9; // seconds: a pass, a jump in and out, before the next one
const TRIO = ['dart', 'burst', 'shift']; // who fires the simple hyper
const BLUE = [0.3, 0.72, 1], GOLD = [1, 0.8, 0.38], WHITE = [1, 1, 1];
const DARTS = [[0, 0, 0], [-7.5, 2.4, 5], [-8.5, 1.2, -3.4]]; // the three: along, up, across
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
  const tint = { value: new THREE.Color(...BLUE) }, at = new THREE.Vector3(), to = new THREE.Vector3();
  let n = 0, fleet = null, going = null, px = 800, last = -9, asked = 0;
  const show = (o, x, y, z, size, tx, ty, tz) => { o.visible = true; o.scale.setScalar(size); o.position.set(x, y, z); o.up.set(0, 1, 0); o.lookAt(tx, ty, tz); };
  const dot = (x, y, z, c, k = 1, s = 0.3) => { if (n >= MAX || y < 0) return; pos.set([x, y, z], n * 3); col.set([c[0] * k, c[1] * k, c[2] * k], n * 3); size[n++] = s; };
  const H = {
    ready: false, view: 0, dark: 0, drawn: 0,
    get ships() { return Object.entries(fleet?.ships ?? {}).map(([k, o]) => [k, o.visible, ...o.position.toArray()]); },
    get models() { return fleet?.ships ?? null; }, // for the dressing room (room.js)
    get fleet() { return fleet?.id ?? null; }, get passing() { return going && { ...going }; }, colour: null, id: null,
    async load(three, cam, id, colour, step) {
      const mine = ++asked; H.id = id; H.ready = false; H.paint(colour);
      const f = await loadFleet(id, tint, step); if (mine !== asked) { dropFleet(f); return; } // another one was picked meanwhile
      if (fleet) dropFleet(fleet); fleet = f; going = null; f.lines.uniforms.uScale.value = px;
      // drawn once too small to see: its first real frame must not be the one that hands the pictures to the GPU
      // one ship after another, with a frame between them, so no single frame has to take in all nine
      for (const o of Object.values(f.ships)) { o.visible = false; scene.add(o); }
      for (const o of Object.values(f.ships)) {
        o.scale.setScalar(1e-4); o.position.set(0, 5, 0); o.visible = true; const cull = []; o.traverse((m) => { if (m.isMesh || m.isPoints) { cull.push(m); m.frustumCulled = false; } });
        three.render(scene, cam); for (const m of cull) m.frustumCulled = true; o.visible = false; await breath(); if (mine !== asked) return;
      }
      H.ready = true;
    },
    by: 0, foe: '#ffd166',
    paint(colour, foe = H.foe) { H.colour = colour; H.foe = foe; light(); },
    pass(move, clock) { const P = PASSES[move]; if (!P || !fleet || going || clock - last < REST) return false; going = { ship: P[0], how: P[1], t0: clock, side: (H.passed = (H.passed ?? 0) + 1) % 2 ? 1 : -1 }; return true; },
    reset() { going = null; last = -9; },
    update(bout, ticks, { me, rival, away, clock }) {
      n = 0; if (fleet) fleet.lines.uniforms.uTime.value = clock; let view = 0, dark = 0;
      for (const o of Object.values(fleet?.ships ?? {})) o.visible = false;
      const f = bout.who.find((o) => o.act === 'call'), y = bout.hyper, by = f ? bout.who.indexOf(f) : y?.by ?? 0;
      if (by !== H.by) { H.by = by; light(); } // the rival's hyper comes in the rival's colour
      if (f) { const k = clamp((f.at + ticks) / 12); call(by ? rival : me, f.at + ticks, f.level); dark = 0.5 * k; view = f.level > 1 ? 0.6 * ease((f.at - 34) / 20) : 0; }
      const aim = by ? me : rival;
      if (y) {
        const t = y.at + ticks, h = HYPERS[y.level], d = [Math.sin(y.face), Math.cos(y.face)];
        dark = Math.max(dark, 0.7 * Math.min(clamp(t / 10 + 0.7), clamp((h.last - t) / 24)));
        if (y.level === 1) darts(h, t, y, d, aim, away); else { view = Math.max(view, Math.max(0.6, ease(t / 40)) * ease((h.last - t) / 30)); mother(h, t, y, d, aim, away, clock); }
      }
      if (y) going = null; else if (going) passing(clock, me, rival, away);
      H.view = view; H.dark = dark; H.drawn = n; geo.setDrawRange(0, n); for (const a of Object.values(geo.attributes)) a.needsUpdate = true;
    },
    scale(k) { px = mat.uniforms.uScale.value = k; if (fleet) fleet.lines.uniforms.uScale.value = k; },
  };
  function light() { const c = tint.value.set(H.by ? H.foe : lightOf(H.id, H.colour)); [BLUE[0], BLUE[1], BLUE[2]] = [c.r, c.g, c.b].map((v) => 0.08 + v * 1.1); }
  // a teleport: rings of dots close where it comes, it is there drawn out long, and shrinks into itself; the same backwards when it leaves
  function jump(o, size, [x, y, z], d, s, secs) {
    if (s < 0 || s > secs) return; const k = Math.min(clamp((s - 0.12) / 0.22), clamp((secs - s - 0.05) / 0.2)), leaving = s > secs / 2, go = (1 - k) * size * (leaving ? 2.4 : -2.4);
    if (k > 0.02) { show(o, x + d[0] * go, y, z + d[1] * go, size, x + d[0] * (go + 9), y, z + d[1] * (go + 9)); const thin = 0.15 + 0.85 * k; o.scale.set(size * thin, size * thin, size * (1 + (1 - k) * 4)); }
    const u = leaving ? 1 - clamp((secs - s) / 0.4) : clamp(s / 0.4); if (u >= 1 || u <= 0) return;
    for (let r = 0; r < 3; r++) { const R = size * (0.62 - r * 0.13) * (leaving ? 0.3 + u : 1.3 - u); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2 + s * 3 * (r % 2 ? 1 : -1), q = (r - 1) * size * 0.22; dot(x + d[0] * q - d[1] * Math.cos(a) * R, y + Math.sin(a) * R, z + d[1] * q + d[0] * Math.cos(a) * R, i % 5 ? BLUE : WHITE, 1.5 * Math.sin(u * Math.PI), 0.5); } }
  }
  // a ship behind the fight
  function passing(clock, me, rival, away) {
    const s = clock - going.t0, o = fleet.ships[going.ship], size = LONG[going.ship], cx = (me[0] + rival[0]) / 2, cz = (me[2] + rival[2]) / 2, d = [-away[1] * going.side, away[0] * going.side];
    if (s > (going.how === 'by' ? BY : STAY)) { going = null; last = clock; return; }
    if (going.how === 'jump') { jump(o, size, [cx + away[0] * 34 - d[0] * (4 - s * 3), 11.5, cz + away[1] * 34 - d[1] * (4 - s * 3)], d, s, STAY); return; }
    const u = s / BY * 2 - 1, l = 52 * u, x = cx + away[0] * 34 + d[0] * l, y = 11 + 3 * u * u, z = cz + away[1] * 34 + d[1] * l;
    show(o, x, y, z, size, x + d[0] * 10, y + u * 1, z + d[1] * 10); o.rotateZ(-0.35 * going.side * (1 - u * u));
    for (let i = 1; i < 26; i++) for (const q of [-0.8, 0.8]) dot(x - d[0] * (size * 0.5 + i * 0.55) + away[0] * q, y, z - d[1] * (size * 0.5 + i * 0.55) + away[1] * q, BLUE, 1.1 * (1 - i / 26), 0.34); // its wake
  }
  // the charge is called: rings of dots draw in round the one who calls
  function call([x, y, z], t, level) {
    for (let r = 0; r < 4; r++) {
      const u = (t / 16 + r / 4) % 1, R = 7 * (1 - u) + 0.8, C = level > 1 ? GOLD : BLUE, tilt = r * 0.8 + t * 0.03;
      for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2 + t * 0.05; dot(x + Math.cos(a) * R, y + Math.sin(a) * Math.sin(tilt) * R, z + Math.sin(a) * Math.cos(tilt) * R, i % 6 ? C : WHITE, u * 1.3, 0.24); }
    }
  }
  // three ships fly over the ring; each shot is an arrowhead of dots on a dashed trail
  function darts(h, t, y, d, rival, away) {
    const fly = (u) => { const s = u * 2 - 1; return { along: 46 * (Math.sign(s) * Math.abs(s) ** 1.7), up: 15 + 9 * s * s }; }; // slow over the rival, fast on the way in and out
    const where = (i, tick, out) => { const { along, up } = fly(clamp(tick / h.last)), [a, b, c] = DARTS[i]; return out.set(y.x + d[0] * (along + a) + away[0] * (5 + c), up + b, y.z + d[1] * (along + a) + away[1] * (5 + c)); };
    if (fleet && t < h.last) TRIO.forEach((k, i) => { const o = fleet.ships[k], a = where(i, t, at), p = a.toArray(), b = where(i, t + 1.5, to); show(o, ...p, LONG[k] * (k === 'dart' ? 1 : 0.65), b.x, b.y, b.z); o.rotateX(0.12); });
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
    const o = fleet?.ships.mothership, first = h.shots[0], end = h.shots.at(-1), up = 24 + 26 * (1 - ease(t / 36)) + 40 * ease((t - end - 8) / 40), mx = y.x + away[0] * 7, mz = y.z + away[1] * 7;
    if (o && t < h.last) {
      show(o, mx, up + Math.sin(clock * 1.3) * 0.3, mz, LONG.mothership, mx + d[0] * 8 - away[0] * 5, up - 1.4 + Math.sin(clock * 1.3) * 0.3, mz + d[1] * 8 - away[1] * 5);
      for (const [k, s, on] of [['destroyer', -1, 26], ['cruiser', 1, 32]]) jump(fleet.ships[k], LONG[k] * 0.8, [mx + d[0] * s * 21 + away[0] * 12, 25 + s * 2, mz + d[1] * s * 21 + away[1] * 12], d, (t - on) / 60, (h.last - 8 - on) / 60); // its escort teleports in at both sides
    }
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
