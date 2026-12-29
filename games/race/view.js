// Gate Racer's picture (docs/gate-racer.md): the track in dots, gates, rifts, rocks, the places round it, the ships and the
// camera behind yours. It only reads the race (rules.js) and never changes it.
//   const view = createView(course)
//   await view.dress()                      the pieces along the way (a piece that does not load is left out)
//   view.setRacers([{ piece, colour }])     the ships, yours first; view.setHero(root): a better model of yours (nose to +z)
//   view.happen(event, race)                a tick's event: bursts, lit gates, the jump
//   view.update(race, f, dt, { orbit })     f: how far between two ticks; orbit: the camera goes round your ship (the start)
//   view.size(w, h, px), view.scene, view.camera, view.uScale, view.uT (what dots need: how big, and the time), view.seen (tests)
import * as THREE from 'three';
import { FIELD, seeded } from './course.js';
import { loadPiece, pieceMesh, lampDir } from '../../src/ships/pieces.js';

const C = (h) => { const c = new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace); return [c.r, c.g, c.b]; };
const SKY = C('#4fd1ff'), MINT = C('#5ef0a0'), AMBER = C('#ffd166'), LILAC = C('#b388eb'), ROSE = C('#ff4fa3'), CORAL = C('#ff7b54'), DOT = C('#408cff');
// how each place looks: its sky (low, high, cloud), the track's dots, the rocks, and what stands along it ({ id, s, x, y, size, turn, colour })
export const PLACES = {
  rim: { low: [0.05, 0.035, 0.12], high: [0.012, 0.018, 0.05], cloud: [0.12, 0.2, 0.46], dots: DOT, rock: 0x8d93a8, planets: [{ at: [1500, -260, -900], r: 420, a: [0.1, 0.3, 0.5], b: [0.75, 0.85, 0.95] }, { at: [-900, 320, 700], r: 170, a: [0.55, 0.25, 0.16], b: [1, 0.72, 0.4] }],
    along: [{ id: 'station', s: 190, x: 46, y: 12, size: 26, spin: 0.08, colour: '#8fbaff' }, { id: 'orb-mothership', s: 420, x: -62, y: 20, size: 42, colour: '#5ef0a0' }, { id: 'shipyard', s: 900, x: 52, y: -18, size: 26, colour: '#ffd166' }, { id: 'regal-mothership', s: 1180, x: 70, y: 30, size: 44, turn: 0.4, colour: '#ffd166' }, { id: 'dock', s: 1560, x: -48, y: -10, size: 24, colour: '#8fbaff' },
      { id: 'thorn-mothership', s: 1960, x: -64, y: 26, size: 44, turn: 2.6, colour: '#ff4fa3' }, { id: 'gateway', s: 2420, x: 54, y: 8, size: 24, spin: 0.1, own: true, colour: '#b388eb' }, { id: 'mothership', s: 2760, x: -58, y: -22, size: 40, colour: '#ff4fa3' }, { id: 'whale', s: 3130, x: 44, y: 14, size: 26, beast: 'whale', turn: 0.2 }, { id: 'dusk-mothership', s: 3480, x: -66, y: 24, size: 42, colour: '#b388eb' }] },
  whales: { low: [0.02, 0.13, 0.15], high: [0.01, 0.045, 0.08], cloud: [0.1, 0.55, 0.5], dots: C('#5ef0d0'), rock: 0x7fb5b0, planets: [{ at: [420, 160, -1200], r: 300, a: [0.05, 0.35, 0.36], b: [0.7, 1, 0.85] }],
    along: [{ id: 'whale-elder', s: 210, x: 40, y: 10, size: 36, beast: 'whale-elder', swim: 24 }, { id: 'whale', s: 330, x: -34, y: 4, size: 22, beast: 'whale', swim: 30 }, { id: 'whale-calf', s: 390, x: -24, y: 17, size: 10, beast: 'whale-calf', swim: 34 }, { id: 'whale', s: 610, x: 30, y: -16, size: 24, beast: 'whale', swim: 22 }] },
  maw: { low: [0.17, 0.02, 0.07], high: [0.05, 0.008, 0.03], cloud: [0.62, 0.12, 0.16], dots: C('#ff5a78'), rock: 0xa87f78, planets: [{ at: [-300, 40, -1300], r: 260, a: [0.02, 0.0, 0.02], b: [1, 0.35, 0.15] }],
    along: [{ id: 'kraken', s: 250, x: 26, y: -24, size: 26, beast: 'kraken' }, { id: 'watcher', s: 400, x: -28, y: 14, size: 15, beast: 'watcher' }, { id: 'maw', s: 760, x: 0, y: 34, size: 46, beast: 'maw' }] },
};

const DOTS_FS = 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * exp(-d * 2.6); gl_FragColor = vec4(c, 1.0); }';
const glowing = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: DOTS_FS, ...o });
const geo = (attrs) => { const g = new THREE.BufferGeometry(); for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n)); return g; };
const spot = (c, x, y) => [c.p[0] + c.r[0] * x + c.u[0] * y, c.p[1] + c.r[1] * x + c.u[1] * y, c.p[2] + c.r[2] * x + c.u[2] * y];
const basis = new THREE.Matrix4(), v3 = (a) => new THREE.Vector3(...a);
function stand(o, c, x, y, turn = 0) { // on the track at c, nose along it
  basis.makeBasis(v3(c.t), v3(c.u), v3(c.r)); o.quaternion.setFromRotationMatrix(basis); if (turn) o.rotateY(turn); o.position.set(...spot(c, x, y));
}

export function createView(course) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(64, 1, 0.3, 4000), uScale = { value: 800 }, uT = { value: 0 }, rnd = seeded(4);
  scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x2a1c36, 1.5)); const key = new THREE.DirectionalLight(0xfff2e0, 2.6); key.position.copy(lampDir).multiplyScalar(100); scene.add(key);

  // ---- the sky: goes with the camera ----
  const skyU = { uLow: { value: new THREE.Vector3() }, uHigh: { value: new THREE.Vector3() }, uCloud: { value: new THREE.Vector3() }, uSeed: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uLow, uHigh, uCloud; uniform float uSeed; varying vec3 vD;
      float h(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { vec3 d = normalize(vD), p = d * 3.0 + uSeed; float a = n(p) * 0.55 + n(p * 2.1) * 0.3 + n(p * 4.3) * 0.15, k = smoothstep(0.45, 0.85, a) * (0.35 + 0.65 * exp(-d.y * d.y * 5.0));
        gl_FragColor = vec4(mix(uLow, uHigh, smoothstep(-0.2, 0.8, abs(d.y))) + uCloud * k, 1.0); }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  { const pos = [], col = [], size = []; for (let i = 0; i < 1500; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, s = Math.sqrt(1 - u * u), w = 0.35 + rnd() * rnd() * 0.9; pos.push(Math.cos(a) * s * 2900, u * 2900, Math.sin(a) * s * 2900); col.push(w * (0.8 + rnd() * 0.3), w * 0.92, w * (0.9 + rnd() * 0.3)); size.push(1.2 + rnd() * rnd() * 2.6); }
    const stars = new THREE.Points(geo({ position: [pos, 3], aCol: [col, 3], aSize: [size, 1] }), glowing({ depthTest: false, uniforms: { uPx: { value: 1 } }, vertexShader: 'attribute vec3 aCol; attribute float aSize; uniform float uPx; varying vec3 vCol; void main() { vCol = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx; }' }));
    stars.renderOrder = -9; stars.frustumCulled = false; sky.add(stars); sky.stars = stars; }

  // ---- the tracks ----
  const tracks = course.tracks.map((T, ti) => {
    const place = PLACES[T.id], group = new THREE.Group(); scene.add(group); group.visible = !ti; const pos = [], col = [];
    const put = (c, a, k, col0) => { pos.push(...spot(c, Math.cos(a) * FIELD.x * 1.13, Math.sin(a) * FIELD.y * 1.16)); col.push(...col0.map((v) => v * k)); };
    for (let s = 0; s < T.len; s += 6) { const c = T.at(s), whole = Math.round(s / 6) % 5 === 0; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, low = Math.sin(a) < -0.52; if (whole || low) put(c, a, whole ? 0.75 : 0.32, place.dots); } }
    for (let s = 0; s < T.len; s += 1.5) { const c = T.at(s); for (const a of [-0.55, Math.PI + 0.55]) put(c, a, 0.95, place.dots); } // the two edges, close dots
    const ringU = { uScale, uFar: { value: 330 } };
    const dots = new THREE.Points(geo({ position: [pos, 3], aCol: [col, 3] }), glowing({ uniforms: ringU, vertexShader: 'uniform float uScale, uFar; attribute vec3 aCol; varying vec3 vCol; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z; vCol = aCol * exp(-d * d / (uFar * uFar)) * smoothstep(2.0, 9.0, d) * 1.5; gl_PointSize = clamp(0.24 * uScale / d, 1.5, 15.0); if (d > 900.0) gl_Position.z = 9e9; }' }));
    dots.frustumCulled = false; group.add(dots);

    // gates: a dark ring each (one draw for all), and its lights
    const G = T.gates, ring = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.075, 8, 40), new THREE.MeshStandardMaterial({ color: 0x4a5678, metalness: 0.3, roughness: 0.5 }), G.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    const gp = [], gi = [], ga = [];
    G.forEach((g, i) => { const c = T.at(g.s), front = { ...c, p: c.p.map((v, j) => v - c.t[j] * 0.45) }; basis.makeBasis(v3(c.r), v3(c.u), v3(c.t).negate()); q.setFromRotationMatrix(basis); const R = g.r + 0.45; ring.setMatrixAt(i, m.compose(v3(spot(c, g.x, g.y)), q, new THREE.Vector3(R, R, R)));
      for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; gp.push(...spot(front, g.x + Math.cos(a) * R, g.y + Math.sin(a) * R)); gi.push(i); ga.push(k / 36); }
      for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const a = k * Math.PI / 2 + Math.PI / 4, w = R + 0.7 + j * 0.45; gp.push(...spot(c, g.x + Math.cos(a) * w, g.y + Math.sin(a) * w)); gi.push(i); ga.push(-1); } });
    ring.frustumCulled = false; group.add(ring);
    const state = { value: new Float32Array(48) }, next = { value: 0 }; // state: 0 ahead, 1 flown through, 2 missed
    const lights = new THREE.Points(geo({ position: [gp, 3], aGate: [gi, 1], aAng: [ga, 1] }), glowing({ uniforms: { uScale, uT, uState: state, uNext: next }, vertexShader: `uniform float uScale, uT, uState[48], uNext; attribute float aGate, aAng; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z, st = uState[int(aGate + 0.5)], near = 1.0 - min(1.0, abs(aGate - uNext));
        vec3 c = mix(vec3(${SKY}), vec3(${AMBER}), near); if (st > 1.5) c = vec3(${ROSE}) * 0.5; else if (st > 0.5) c = vec3(${MINT});
        float run = aAng < 0.0 ? 0.8 : 0.55 + 0.45 * sin(aAng * 6.2832 * 3.0 - uT * 5.0); vCol = c * run * (0.7 + near * 0.9) * exp(-d * d / 250000.0) * 1.4; gl_PointSize = clamp((0.42 + near * 0.12) * uScale / d, 2.0, 34.0); if (d > 1200.0) gl_Position.z = 9e9; }` }));
    lights.frustumCulled = false; group.add(lights);

    if (T.rocks.length) { // rocks: one lumpy stone, turned and sized
      const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 0.93 + 0.16 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.7) + 0.09 * Math.sin(v.z * 6.3 + v.x * 4); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals();
      const rocks = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: place.rock, roughness: 0.95, flatShading: true }), T.rocks.length);
      T.rocks.forEach((o, i) => rocks.setMatrixAt(i, m.compose(v3(spot(T.at(o.s), o.x, o.y)), q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(o.r, o.r, o.r)))); rocks.frustumCulled = false; group.add(rocks);
    }
    for (const P of place.planets) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(P.r, 48, 32), new THREE.ShaderMaterial({ uniforms: { uA: { value: v3(P.a) }, uB: { value: v3(P.b) }, uL: { value: lampDir } }, vertexShader: 'varying vec3 vN, vW, vO; void main() { vO = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform vec3 uA, uB, uL; varying vec3 vN, vW, vO; void main() { vec3 n = normalize(vN), e = normalize(cameraPosition - vW), o = normalize(vO); float band = 0.5 + 0.5 * sin(o.y * 13.0 + sin(o.x * 4.0 + o.y * 7.0) * 1.1 + sin(o.z * 7.0) * 0.5), d = max(0.0, dot(n, uL)), edge = pow(1.0 - max(0.0, dot(n, e)), 3.0);
          gl_FragColor = vec4(mix(uA, uB, band * 0.45) * (0.05 + 0.75 * d) + uB * edge * (0.25 + 0.75 * d), 1.0); }` })); b.position.set(...P.at); b.rotation.z = 0.35; group.add(b);
    }
    return { T, place, group, state: state.value, next, pieces: [] };
  });
  const open = tracks[0].group;

  // ---- rifts: a turning whirl in a ring of lights, with a row of dots that leads there; the way back is one, too ----
  const whirl = (c, x, y, r, into, tint, group) => {
    const w = new THREE.Mesh(new THREE.CircleGeometry(r * 1.25, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT, uC: { value: v3(tint) } }, vertexShader: 'varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vP; void main() { float r = length(vP), a = atan(vP.y, vP.x), s = 0.5 + 0.5 * sin(a * 3.0 + 9.0 * log(r + 0.05) + uT * 4.0), t = 0.5 + 0.5 * sin(a * 5.0 + 14.0 * log(r + 0.08) + uT * 6.5);
        float edge = smoothstep(1.0, 0.9, r), rim = smoothstep(0.7, 0.93, r) * edge; vec3 c = uC * (s * s * 0.9 + t * 0.35 + rim * 1.6) + vec3(1.0) * exp(-r * r * 26.0) * 1.2; gl_FragColor = vec4(c, edge * 0.94); }` }));
    basis.makeBasis(v3(c.r), v3(c.u), v3(c.t).negate()); w.quaternion.setFromRotationMatrix(basis); w.position.set(...spot(c, x, y)); group.add(w); const p = [], ph = [];
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, k = r * (1.3 + 0.06 * (i % 2)); p.push(...spot(c, x + Math.cos(a) * k, y + Math.sin(a) * k)); ph.push(a); }
    for (const [i, [px, py, ds]] of into.entries()) { const cc = ds; p.push(...spot(cc, px, py)); ph.push(-i * 0.6); }
    const d = new THREE.Points(geo({ position: [p, 3], aPh: [ph, 1] }), glowing({ uniforms: { uScale, uT, uC: { value: v3(tint) } }, vertexShader: 'uniform float uScale, uT; uniform vec3 uC; attribute float aPh; varying vec3 vCol; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z, k = 0.5 + 0.5 * sin(aPh * 2.0 + uT * 7.0); vCol = (uC + 0.15) * (0.6 + k * 0.9) * exp(-d * d / 160000.0); gl_PointSize = clamp(0.5 * uScale / d, 2.0, 34.0); }' })); d.frustumCulled = false; group.add(d);
  };
  for (const R of course.rifts) {
    const T = course.tracks[0], tint = R.track === 1 ? C('#5ef0d0') : C('#ff4fa3'), g = T.gates.findLast((o) => o.s < R.from), lead = [];
    for (let i = 1; i < 9; i++) { const f = i / 9, k = f * f * (3 - 2 * f), s = g.s + (R.from - g.s) * f; lead.push([g.x + (R.x - g.x) * k, g.y + (R.y - g.y) * k, T.at(s)]); }
    whirl(T.at(R.from), R.x, R.y, R.r, lead, tint, open);
    const S = course.tracks[R.track]; whirl(S.at(S.len), 0, 0, 8.5, [], LILAC, tracks[R.track].group);
  }

  // ---- sparks and trails: a fixed number of dots each ----
  const N = 700, sp = new Float32Array(N * 3), sv = new Float32Array(N * 3), sc = new Float32Array(N * 3), sl = new Float32Array(N), sm = new Float32Array(N).fill(1), ss = new Float32Array(N); let si = 0;
  const partVS = 'uniform float uScale; attribute vec3 aCol; attribute float aSize; varying vec3 vCol; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vCol = aCol; gl_PointSize = aSize <= 0.0 ? 0.0 : clamp(aSize * uScale / -mv.z, 1.5, 60.0); if (aSize <= 0.0 || mv.z > -1.5) gl_Position.z = 9e9; }';
  const shown = new Float32Array(N * 3), parts = new THREE.Points(geo({ position: [sp, 3], aCol: [shown, 3], aSize: [ss, 1] }), glowing({ uniforms: { uScale }, vertexShader: partVS })); parts.frustumCulled = false; scene.add(parts);
  const spark = (p, v, c, life, size) => { const i = si++ % N; sp.set(p, i * 3); sv.set(v, i * 3); sc.set(c, i * 3); sl[i] = sm[i] = life; ss[i] = size; };
  const TAIL = 64, SHIPS = 6, tp = new Float32Array(TAIL * SHIPS * 3), tc = new Float32Array(TAIL * SHIPS * 3), ts = new Float32Array(TAIL * SHIPS);
  const tails = new THREE.Points(geo({ position: [tp, 3], aCol: [tc, 3], aSize: [ts, 1] }), glowing({ uniforms: { uScale }, vertexShader: partVS })); tails.frustumCulled = false; scene.add(tails);

  // ---- what rushes past: short streaks in a box round the camera ----
  const M = 900, dp = new Float32Array(M * 6), de = new Float32Array(M * 2); for (let i = 0; i < M; i++) { const p = [rnd(), rnd(), rnd()]; dp.set(p, i * 6); dp.set(p, i * 6 + 3); de[i * 2 + 1] = 1; }
  const dustU = { uAt: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3() }, uCol: { value: new THREE.Vector3() }, uV: { value: 0 } };
  const dust = new THREE.LineSegments(geo({ position: [dp, 3], aEnd: [de, 1] }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: dustU, vertexShader: 'uniform vec3 uAt, uDir; uniform float uV; attribute float aEnd; varying float vK; void main() { vec3 b = vec3(110.0), p = (fract(position - uAt / b) - 0.5) * b; float r = length(p); vK = smoothstep(55.0, 25.0, r) * smoothstep(4.0, 12.0, r) * (1.0 - aEnd * 0.9) * min(1.0, uV / 70.0); p += uAt - uDir * aEnd * uV * 0.055; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform vec3 uCol; varying float vK; void main() { gl_FragColor = vec4(uCol * vK, 1.0); }' })); dust.frustumCulled = false; scene.add(dust);

  // ---- the ships ----
  let ships = [], hero = null;
  const V = { scene, camera, uScale, uT, seen: { track: 0, bursts: 0, jumps: 0, pieces: 0 }, jump: 0 };
  V.dress = () => Promise.all(tracks.flatMap((K) => K.place.along.map(async (P) => {
    try {
      const mesh = pieceMesh(await loadPiece(P.id), { colour: P.colour, beast: P.beast, own: P.own, haze: K.place.high.map((v) => v * 1.4), fade: 0.0022 }); mesh.scale.setScalar(P.size); mesh.P = P; stand(mesh, K.T.at(P.s), P.x, P.y, P.turn); K.group.add(mesh); K.pieces.push(mesh); V.seen.pieces++;
    } catch { /* one piece less along the way */ }
  })));
  V.setRacers = (list) => {
    for (const s of ships) { scene.remove(s.at); s.at.traverse((o) => o.material?.dispose?.()); }
    hero = null; ts.fill(0); ships = list.map(({ piece, colour }) => { const at = new THREE.Group(), mesh = pieceMesh(piece, { colour, fade: 0 }); mesh.scale.setScalar(1.75); at.add(mesh); scene.add(at); return { at, mesh, colour: C(colour), roll: 0, trail: 0 }; });
  };
  V.setHero = (root) => { hero = root; const s = ships[0]; root.rotation.y = Math.PI / 2; root.position.set(0, 0, 0); s.mesh.visible = false; s.at.add(root); };
  V.hero = () => !!hero;

  V.happen = (e, race) => {
    const r = race.all[e.who], T = course.tracks[r?.track ?? 0], mine = e.who === 0;
    if (mine && (e.kind === 'gate' || e.kind === 'miss')) tracks[e.track].state[e.gate] = e.kind === 'gate' ? 1 : 2;
    if (mine && (e.kind === 'lap' || e.kind === 'rift' || e.kind === 'back')) { if (e.kind === 'lap') tracks[0].state.fill(0); if (e.kind === 'rift') tracks[e.track].state.fill(0); if (e.kind !== 'lap') { V.jump = 1; V.seen.jumps++; ts.fill(0); eye = null; } }
    if (!r || r.track !== race.me.track) return;
    const c = T.at(r.s), at = spot(c, r.x, r.y), out = (n, col, life, size, wide, fwd) => { V.seen.bursts++; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rnd() * 0.3, k = wide * (0.75 + rnd() * 0.4); spark(at, [0, 1, 2].map((j) => (c.r[j] * Math.cos(a) + c.u[j] * Math.sin(a)) * k + c.t[j] * (fwd * r.v + rnd() * 6)), rnd() < 0.25 ? [1, 1, 1] : col, life * (0.7 + rnd() * 0.5), size); } };
    if (e.kind === 'gate') { if (mine) out(e.clean ? 60 : 34, e.clean ? AMBER : MINT, 0.55, 0.36, 12, 0.86); else out(12, ships[e.who]?.colour ?? SKY, 0.4, 0.3, 9, 0.8); }
    if (e.kind === 'rock') { out(70, CORAL, 0.8, 0.42, 14, 0.3); if (mine) shake = 1; }
    if (e.kind === 'bump') out(18, AMBER, 0.35, 0.3, 9, 0.9);
    if (e.kind === 'edge') { out(14, DOT, 0.35, 0.3, 7, 0.9); if (mine) shake = Math.max(shake, 0.25); }
    if (e.kind === 'rift' || e.kind === 'back') out(60, LILAC, 0.7, 0.42, 18, 0.9);
  };
  V.reset = () => { for (const K of tracks) K.state.fill(0); sl.fill(0); ss.fill(0); ts.fill(0); eye = null; prev = null; shake = 0; V.jump = 0; };

  let shake = 0, eye = null, prev = null, turn = 0, wide = 64, asp = 1;
  V.keep = (race) => { prev = race.all.map((r) => ({ track: r.track, s: r.s, x: r.x, y: r.y, lap: r.lap })); }; // before a tick: the picture lies between two
  V.update = (race, f, dt, { orbit = false } = {}) => {
    const me = race.me, now = race.all.map((r, i) => { const p = prev?.[i]; if (!p || p.track !== r.track || p.lap !== r.lap || Math.abs(r.s - p.s) > 9) return r; return { ...r, s: p.s + (r.s - p.s) * f, x: p.x + (r.x - p.x) * f, y: p.y + (r.y - p.y) * f }; });
    uT.value += dt; const K = tracks[me.track], T = K.T, my = now[0], P = K.place; V.seen.track = me.track; tracks.forEach((k) => { k.group.visible = k === K; });
    skyU.uLow.value.set(...P.low); skyU.uHigh.value.set(...P.high); skyU.uCloud.value.set(...P.cloud); skyU.uSeed.value = me.track * 7.3;
    { const i = T.gates.findIndex((g) => g.s > my.s); K.next.value = i < 0 ? (me.track ? 99 : 0) : i; if (T.gates[K.next.value] && i >= 0) K.state[i] = 0; }
    for (const m of K.pieces) { const q = m.P; if (q.beast) m.material.uniforms.uBend.value.y = uT.value * m.speed; if (q.spin) m.rotateY(q.spin * dt); if (q.swim) stand(m, T.at(q.s + (uT.value * q.swim) % 260 - 60), q.x, q.y, q.turn); }

    // ships and their trails
    now.forEach((r, i) => {
      const s = ships[i]; if (!s) return; s.at.visible = r.track === me.track; const Tr = course.tracks[r.track], c = Tr.at(r.s);
      if (s.at.visible) {
        stand(s.at, c, r.x, r.y); const roll = Math.max(-1.1, Math.min(1.1, r.vx * 0.055)) + (r.daze > 0.1 ? Math.sin(r.daze * 14) * r.daze * 0.7 : 0); s.roll += (roll - s.roll) * (1 - Math.exp(-dt * 10));
        s.at.rotateY(-Math.atan2(r.vx, Math.max(40, r.v)) * 0.8); s.at.rotateZ(Math.atan2(r.vy, Math.max(40, r.v)) * 0.8); s.at.rotateX(s.roll);
      }
      const gap = 0.09 + r.v * 0.0011, hot = Math.min(1, Math.max(0, (r.v - 62) / 45)); // the trail lies on the track behind it, swinging out
      s.lane ??= []; if (s.on !== r.track) { s.lane = []; s.on = r.track; } if (s.lane.length && s.lane[0][0] > r.s + 5) for (const q of s.lane) q[0] -= Tr.len; s.lane.unshift([r.s, r.x, r.y]); if (s.lane.length > 60) s.lane.pop();
      for (let k = 0; k < TAIL; k++) {
        const o = (i * TAIL + k), at = r.s - 1.55 - k * gap; if (!s.at.visible || r.v < 5) { ts[o] = 0; continue; }
        let j = 0; while (j < s.lane.length - 1 && s.lane[j][0] > at) j++; const L = s.lane[j], u = 1 - k / TAIL, cc = k < 4 ? c : Tr.at(at), p = k < 4 ? [c.p[0] + c.t[0] * (at - r.s), c.p[1] + c.t[1] * (at - r.s), c.p[2] + c.t[2] * (at - r.s)] : cc.p;
        tp.set(spot({ p, r: cc.r, u: cc.u }, L[1], L[2]), o * 3); const w = u * u * (0.32 + hot * 0.4), a = k < 8 ? 0.5 : 0; tc.set(s.colour.map((v) => (v * (1 - a) + a) * w), o * 3); ts[o] = (0.12 + 0.3 * u) * (0.8 + hot * 0.6);
      }
    });
    for (const k of ['position', 'aCol', 'aSize']) tails.geometry.attributes[k].needsUpdate = parts.geometry.attributes[k].needsUpdate = true;
    for (let i = 0; i < N; i++) if (sl[i] > 0) { sl[i] -= dt; const u = Math.max(0, sl[i] / sm[i]); for (let j = 0; j < 3; j++) { sp[i * 3 + j] += sv[i * 3 + j] * dt; shown[i * 3 + j] = sc[i * 3 + j] * u * 1.4; } if (sl[i] <= 0) ss[i] = 0; }

    // the camera
    if (orbit) {
      turn += dt * 0.35; const c = T.at(my.s), a = 2.5 + Math.sin(turn) * 0.75, d = asp < 1 ? 7.6 : 6.2, e = add3(spot(c, my.x, my.y), c, Math.sin(a) * d, 2.1, Math.cos(a) * d), lift = asp < 1 ? -1.0 : -0.3, side = asp < 1 ? 0 : 2.1;
      camera.up.set(...c.u); camera.position.set(...e); camera.fov = 52; const l = spot(c, my.x, my.y + lift); const right = new THREE.Vector3(...l).sub(camera.position).cross(camera.up).normalize(); camera.lookAt(new THREE.Vector3(...l).addScaledVector(right, side)); eye = null; wide = 64;
    } else {
      const goal = [my.x * 0.8, my.y * 0.8]; eye = eye ? eye.map((v, i) => v + (goal[i] - v) * (1 - Math.exp(-dt * 9))) : goal;
      const back = (asp < 1 ? 9.6 : 8.2) - Math.min(1.6, Math.max(0, my.v - 64) * 0.03), c0 = T.at(my.s - back), c1 = T.at(my.s + 16), c = T.at(my.s - 1), sh = shake * shake * 0.55, p = spot(c0, eye[0] + Math.sin(uT.value * 71) * sh, eye[1] + 2.3 + Math.cos(uT.value * 83) * sh), l = spot(c1, eye[0] * 0.92, eye[1] * 0.92 + 0.6);
      camera.up.set(...c.u); camera.position.set(...p); camera.lookAt(...l); const want = (asp < 1 ? 70 : 58) + Math.max(0, my.v - 64) * 0.34 + V.jump * 34; wide += (want - wide) * (1 - Math.exp(-dt * (V.jump ? 20 : 5))); camera.fov = wide;
    }
    shake = Math.max(0, shake - dt * 2.2); V.jump = Math.max(0, V.jump - dt * 2.4); camera.updateProjectionMatrix(); uScale.value = V.h / 2 / Math.tan(camera.fov * Math.PI / 360);
    sky.position.copy(camera.position); dustU.uAt.value.copy(camera.position); dustU.uDir.value.set(...T.at(my.s).t); dustU.uV.value = my.v + V.jump * 250; dustU.uCol.value.set(...P.dots.map((v) => v * 0.45 + 0.35)); dust.visible = !orbit && my.v > 8;
  };
  const add3 = (o, c, x, y, z) => [0, 1, 2].map((j) => o[j] + c.r[j] * x + c.u[j] * y + c.t[j] * z);
  V.h = 800; V.size = (w, h, px) => { asp = w / h; camera.aspect = asp; V.h = h * px; sky.stars.material.uniforms.uPx.value = Math.max(1, px * 1.1); };
  return V;
}
