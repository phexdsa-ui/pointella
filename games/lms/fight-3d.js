// Last Man Standing: a fight in 3D (docs/lms/battles.md; Phex: "yes i want to enter a 3D view of the fight"). It shows the
// real one, live: every fleet in it and every one flying up to it, as many ships as it has, in the ships its player picked,
// where they are round the centre; they shoot at whom the rules let them shoot at, when their effect does, and a ship lost
// in the game blows up here. Nothing here changes the game. Loaded with three.js only when someone looks.
//
//   const f3 = createFight3d({ canvas, host, fleetOf, fine, onLost })   throws without WebGL2
//                              fine(): Quality is High: ships near the camera are the finer ones (ship-art.js loadHigh), once they are there
//   f3.show(g, fight, me)      another fight: the camera flies in from above, your side on the left
//   f3.frame(dt, fight, gap)   every frame, gap: ms since the last; fight: that fight now (fights.js), null once it is over: who is left stays
//   f3.end(kind, team)         it is over: 'monster', it goes down; else that team won and the camera goes with it
//   f3.look(fid)               the camera turns to that fleet for a few seconds
//   f3.spots()                 [{ fid, x, y, z }] where each fleet flies (tests)
//   f3.labels()                [{ fid, pid, ships, team, x, y, near }] each fleet's spot on the screen (CSS px), behind you left out
//   f3.orbit(dx, dy)  f3.zoom(k)    the camera, px dragged and a factor
//   f3.stage, f3.state         state for tests: { ships, models, boxes, shots, booms, beams, high: finer ships, k: 0..1 the flight in }; f3.fx: the engines,
//                              thrusters, streaks, smoke and wrecks (fight-fx.js)
import * as THREE from 'three';
import { createStage } from '../../src/engine/stage.js';
import { lightGeometry } from '../../src/ships/light-mesh.js';
import { BEASTS, movedGLSL } from '../../src/beasts/beasts.js';
import { RULES, TEAMS, TYPES, effectNow, effectAt } from './rules.js';
import { FLAG_AT, formation } from './looks.js';
import { beastModel, flagshipOf, fleetShipOf, highShip, shipArt, shipOf } from './ship-art.js';
import { MONSTER_COLOUR } from './monsters.js';
import { headed, shotAt, sidesOf } from './fights.js';
import { createFightFx, nozzles } from './fight-fx.js';

// how the map becomes space (choices): a map unit, a fleet's formation, the lengths of a small ship, a flagship, a mothership, a monster
export const SPACE = Object.freeze({ unit: 0.3, form: 0.2, ship: 1.9, flag: 4.6, ms: 19, monster: 27, kin: 5, seen: 430 });
// Quality: High (choices): how long a ship is on the screen, in device px, to be drawn in the finest and in the middle mesh of the finer
// model, and how many of each at most in a frame; the others stay light
const HIGH = Object.freeze([{ px: 80, room: 50 }, { px: 34, room: 120 }]);
// ... in a crowd (900 ships and more) only the really near ones: on Phex's phone 163 finer ships among 1,081 halved the frame rate (choice)
const HIGH_CROWD = Object.freeze({ px: 1.2, room: 0.75 });
const DOTS = 9000, BOLTS = 420, BEAMS = 160, SHELLS = 24;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), AHEAD = V(0, 0, 1);
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const ease = (k) => 1 - (1 - k) ** 3;
const WHITE = new THREE.Color(1, 1, 1), FIRE = new THREE.Color(1, 0.5, 0.16), GOLD = new THREE.Color(1, 0.8, 0.38);

export function createFight3d({ canvas, host, fleetOf = () => null, fine = () => false, onLost }) {
  const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 2000);
  const stage = createStage({ canvas, host, cam, options: { alpha: false }, onSize: (w, h, px) => { cam.setViewOffset(w, h, Math.min(50, w * 0.1), 0, w, h);   // the middle a little left: your fleets' sidebar is at the right
     scale.value = h * px / (2 * Math.tan(cam.fov * Math.PI / 360)); }, onLost, onBack: () => { if (g) sky(); } });
  const { scene } = stage, scale = { value: 500 }, time = { value: 0 };
  const state = { ships: 0, models: 0, boxes: 0, shots: 0, booms: 0, beams: 0, high: 0, k: 0 };
  let g = null, me = 0, T = 0, seen = new Map(), centre = { x: 0, y: 0 }, monster = null, msSeen = null, over = 0, won = null, dead = 0;

  // ---------- light: the system's sun is where it is, seen from here ----------
  const sun = new THREE.DirectionalLight(0xfff0dc, 3), hemi = new THREE.HemisphereLight(0xc9d8ff, 0x4a4060, 2), rim = new THREE.DirectionalLight(0x6f9bff, 1.1);
  scene.add(sun, hemi, rim);

  // ---------- the sky: a nebula drawn once into a cube, stars, dust that slides by ----------
  const cube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType });
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: V() }, b: { value: V() }, off: { value: V() }, sunAt: { value: V() }, sunCol: { value: V() } },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 a, b, off, sunAt, sunCol;
      float h(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float f(vec3 p) { float s = 0.0, k = 0.5; for (int i = 0; i < 6; i++) { s += n(p) * k; p = p * 2.03 + 3.1; k *= 0.5; } return s; }
      void main() { vec3 v = normalize(d), p = v * 2.2 + off; float w = f(p + 1.7 * f(p + 4.0)), c = smoothstep(0.42, 0.86, w), e = smoothstep(0.45, 0.8, f(p * 1.6 - 7.0));
        vec3 o = vec3(0.0025, 0.004, 0.012) + a * c * c * 0.34 + b * e * c * 0.4; o *= 1.0 - 0.75 * smoothstep(0.5, 0.78, f(p * 2.6 + 11.0));
        float s = max(0.0, dot(v, normalize(sunAt))); o += sunCol * (smoothstep(0.9988, 0.9994, s) * 5.0 + pow(s, 420.0) * 0.9 + pow(s, 24.0) * 0.12);
        gl_FragColor = vec4(o, 1.0); }` });
  const skyScene = new THREE.Scene(); skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMat));
  const NEBULA = [['#2a62c8', '#7a3fd0'], ['#1f7f8c', '#3a56c8'], ['#5a3cc0', '#b0406f'], ['#3f7a4a', '#2f6fb8']].map((q) => q.map((c) => new THREE.Color(c)));
  const SUNS = { yellow: '#ffd9a0', red: '#ff8f66', blue: '#a9cbff', white: '#f2f5ff' };
  function sky() {
    const seed = Math.abs(Math.round(centre.x * 7 + centre.y * 13)), [a, b] = NEBULA[(g.sys ? Math.round(g.sys.R ?? 0) + (g.war?.zone ? 2 : 0) : seed) % NEBULA.length], u = skyMat.uniforms;
    const c = new THREE.Color(SUNS[g.sys?.sun?.kind] ?? '#dfe8ff'), away = g.sys ? V(-centre.x, 0, -centre.y).normalize() : V(-0.6, 0, -0.8);
    if (!away.lengthSq()) away.set(0, 0, -1);
    const at = away.clone().setY(0.34).normalize();
    u.a.value.set(a.r, a.g, a.b); u.b.value.set(b.r, b.g, b.b); u.off.value.set(seed % 17, seed % 29, seed % 11); u.sunAt.value.copy(at); u.sunCol.value.set(c.r, c.g, c.b);
    sun.position.copy(at).setY(0.62).multiplyScalar(100); sun.color.copy(c).lerp(WHITE, 0.45); rim.position.copy(at).multiplyScalar(-100).setY(40);
    const eye = new THREE.CubeCamera(0.1, 100, cube); eye.update(stage.three, skyScene); scene.background = cube.texture;
  }
  const points = (n, at, size, bright) => {
    const p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = at(i); p.set([v.x, v.y, v.z], i * 3); const k = bright * (0.25 + 0.75 * Math.random() ** 3), warm = Math.random(); c.set([k * (0.8 + 0.2 * warm), k * 0.9, k * (1.05 - 0.2 * warm)], i * 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const o = new THREE.Points(q, new THREE.PointsMaterial({ size, sizeAttenuation: size < 1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; scene.add(o); return o;
  };
  const stars = points(1600, () => V(rnd(), rnd(), rnd()).normalize().multiplyScalar(900), 2.2, 1);
  points(500, () => V(rnd(130), rnd(50), rnd(130)), 0.22, 0.5);   // dust

  // ---------- ships: each model drawn once for all its ships ----------
  const models = new Map();
  const bendOf = new Map(Object.keys(BEASTS).map((id) => [id, { value: new THREE.Vector4(BEASTS[id].bend, 0, BEASTS[id].by, 0) }]));
  function material(map, beast) {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {   // engines and lights in the team's colour, as the map draws them (ship-art.js)
      if (beast) s.uniforms.uBend = bendOf.get(beast);
      s.vertexShader = `attribute float aGlow; attribute vec4 aTint; varying float vGlow; varying vec4 vTint;\n${beast ? `uniform vec4 uBend;\n${movedGLSL}` : ''}\n${s.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vGlow = aGlow; vTint = aTint;${beast ? ' { vec3 q = moved(vec3(position.z, position.y, -position.x) * 2.0, uBend) * 0.5; transformed = vec3(-q.z, q.y, q.x); }' : ''}`)}`;
      s.fragmentShader = `varying float vGlow; varying vec4 vTint; float lit = 0.0;\n${s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>\n { vec3 c = pow(diffuseColor.rgb, vec3(0.4545)); float lum = dot(c, vec3(0.3, 0.59, 0.11)); lit = max(vGlow, smoothstep(0.42, 0.7, lum) * smoothstep(0.07, 0.19, c.b - c.r)) * step(0.0, vTint.a);
          diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb * (dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 1.5 + 0.04), max(0.0, vTint.a)); diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb * 0.5, lit); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vTint.rgb * lit * 1.7;')}`;
    };
    m.customProgramCacheKey = () => (beast ? 'fight-beast' : 'fight-ship');
    return m;
  }
  const crystal = new THREE.OctahedronGeometry(0.5, 0).scale(0.45, 0.3, 1);   // a ship whose model is not there (yet)
  crystal.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(crystal.attributes.position.count), 1));
  const skins = new Map();   // the finer ones: one texture for both meshes
  const skin = (picture) => { const map = new THREE.Texture(picture); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; return map; };
  // lod 0, 1, 2: the light model; 'h0', 'h1': the finer one
  function modelOf(k, lod, beast) {
    const key = k < 0 ? 'none' : `${k} ${lod}`; let q = models.get(key);
    if (!q) {
      let map = null, geo = crystal;
      if (k >= 0 && typeof lod === 'string') { const s = highShip(k); geo = lightGeometry(THREE, s, Number(lod[1])); map = skins.get(k) ?? skin(s.picture); skins.set(k, map); }
      else if (k >= 0) { const s = shipArt.ships[k]; geo = lightGeometry(THREE, s, lod); map = skin(s.picture); }
      models.set(key, q = { geo, mat: material(map, beast), mesh: null, n: 0, room: 0 });
    }
    return q;
  }
  const left = [0, 0]; let isFine = false;
  function finer(k, lod, at, len) {   // which model a ship gets from here
    if (!isFine || k < 0 || !highShip(k)) return lod;
    const px = len * scale.value / Math.max(1, cam.position.distanceTo(at)); for (const [i, h] of HIGH.entries()) if (px > h.px * (1 + HIGH_CROWD.px * crowd) && left[i] > 0) { left[i]--; state.high++; return `h${i}`; }
    return lod;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = V();
  function put(k, lod, at, dir, roll, len, tint, wash, beast = null) {
    const q = modelOf(k, lod, beast);
    if (q.n >= q.room) {   // more of them than there is room for
      const was = q.mesh, room = Math.max(8, q.room * 2), geo = q.geo.clone(); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4));
      q.mesh = new THREE.InstancedMesh(geo, q.mat, room); q.mesh.frustumCulled = false;
      if (was) { q.mesh.instanceMatrix.array.set(was.instanceMatrix.array); geo.attributes.aTint.array.set(was.geometry.attributes.aTint.array); scene.remove(was); was.geometry.dispose(); was.dispose(); }
      scene.add(q.mesh); q.room = room;
    }
    M.lookAt(dir, S.set(0, 0, 0), UP); Q.setFromRotationMatrix(M); if (roll) Q.multiply(R.setFromAxisAngle(AHEAD, roll));
    q.mesh.setMatrixAt(q.n, M.compose(at, Q, S.setScalar(len)));
    q.mesh.geometry.attributes.aTint.array.set([tint.r, tint.g, tint.b, wash], q.n * 4); q.n++; state.ships++;
    if (k < 0) state.boxes++;
  }

  // ---------- light that flies: dots the graphics card moves by itself, bolts, beams, shields ----------
  const A = { aP: 3, aV: 3, aC: 3, aT: 4 }, dotGeo = new THREE.BufferGeometry(); let head = 0, fresh = 0;
  for (const [k, n] of Object.entries(A)) dotGeo.setAttribute(k === 'aP' ? 'position' : k, new THREE.BufferAttribute(new Float32Array(DOTS * n), n).setUsage(THREE.DynamicDrawUsage));
  const dots = new THREE.Points(dotGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time, uScale: scale },
    vertexShader: `uniform float uT, uScale; attribute vec3 aV, aC; attribute vec4 aT; varying vec3 c;   // aT: born, life, size, drag
      void main() { float age = uT - aT.x, k = age / max(aT.y, 0.001); vec3 p = position + aV * (aT.w > 0.0 ? (1.0 - exp(-aT.w * age)) / aT.w : age);
        vec4 m = modelViewMatrix * vec4(p, 1.0); c = aC * (1.0 - k) * (1.0 - k * 0.4); gl_Position = k >= 1.0 || age < 0.0 || aT.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * m;
        gl_PointSize = clamp(aT.z * uScale / -m.z, 1.0, 420.0); }`,
    fragmentShader: 'varying vec3 c; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; float k = exp(-d * 4.0) * (1.0 - d); gl_FragColor = vec4(c * k * 1.6, 1.0); }' }));
  dots.frustumCulled = false; dots.renderOrder = 3; scene.add(dots);
  const D = Object.fromEntries(Object.keys(A).map((k) => [k, dotGeo.attributes[k === 'aP' ? 'position' : k].array]));
  function dot(p, v, c, life, size, drag = 0, k = 1) {
    const i = head; head = (head + 1) % DOTS; fresh++;
    D.aP[i * 3] = p.x; D.aP[i * 3 + 1] = p.y; D.aP[i * 3 + 2] = p.z; D.aV[i * 3] = v.x; D.aV[i * 3 + 1] = v.y; D.aV[i * 3 + 2] = v.z;
    D.aC[i * 3] = c.r * k; D.aC[i * 3 + 1] = c.g * k; D.aC[i * 3 + 2] = c.b * k; D.aT[i * 4] = T; D.aT[i * 4 + 1] = life; D.aT[i * 4 + 2] = size; D.aT[i * 4 + 3] = drag;
  }
  function send() {   // only the dots made since the last frame go to the card
    if (!fresh) return;
    const n = Math.min(fresh, DOTS), from = (head - n + DOTS) % DOTS;
    for (const [k, size] of Object.entries(A)) { const a = dotGeo.attributes[k === 'aP' ? 'position' : k]; a.clearUpdateRanges(); a.addUpdateRange(from * size, Math.min(n, DOTS - from) * size); if (from + n > DOTS) a.addUpdateRange(0, (from + n - DOTS) * size); a.needsUpdate = true; }
    fresh = 0;
  }
  const glow = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const many = (geo, mat, n) => { const o = new THREE.InstancedMesh(geo, mat, n); o.setColorAt(0, WHITE); o.count = 0; o.frustumCulled = false; o.renderOrder = 2; scene.add(o); return o; };
  const boltMesh = many(new THREE.OctahedronGeometry(1, 0).scale(1, 1, 1), glow(), BOLTS), beamMesh = many(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2), glow(), BEAMS);
  const shellMesh = many(new THREE.IcosahedronGeometry(1, 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time },
    vertexShader: 'varying vec3 n, v, p, c; void main() { p = position; c = instanceColor; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 n, v, p, c; uniform float uT;
      float hex(vec2 q) { q.x *= 1.1547; q.y += mod(floor(q.x), 2.0) * 0.5; q = abs(mod(q, 1.0) - 0.5); return abs(max(q.x * 1.5 + q.y, q.y * 2.0) - 1.0); }
      void main() { float f = pow(1.0 - abs(dot(n, v)), 2.4); vec2 q = vec2(atan(p.z, p.x) * 3.82, p.y * 6.0); float e = 1.0 - smoothstep(0.03, 0.14, hex(q)), w = 0.5 + 0.5 * sin(p.y * 9.0 - uT * 7.0);
        gl_FragColor = vec4(c * (f * 0.9 + e * (0.12 + 0.3 * w) * (0.3 + f)), 1.0); }` }), SHELLS);
  const place = (mesh, at, dir, x, y, z, c, k) => { if (mesh.count >= mesh.instanceMatrix.count) return; M.lookAt(dir, S.set(0, 0, 0), Math.abs(dir.y) > 0.98 * dir.length() ? AHEAD : UP); Q.setFromRotationMatrix(M); mesh.setMatrixAt(mesh.count, M.compose(at, Q, S.set(x, y, z))); mesh.setColorAt(mesh.count, C.copy(c).multiplyScalar(k)); mesh.count++; };
  const C = new THREE.Color();
  let bolts = [];   // { from, to(): where it goes now, bow, t, dur, c, w, len, trail, power }
  const zero = V();
  function boom(p, size, c, n = 26) {
    state.booms++;
    dot(p, zero, WHITE, 0.14, size * 3.2, 0, 1.3); dot(p, zero, FIRE, 0.5, size * 4.4, 0, 1);
    for (let i = 0; i < n * 0.4; i++) dot(p, V(rnd(), rnd(), rnd()).multiplyScalar(size * 2.6), i % 3 ? FIRE : GOLD, 0.5 + Math.random() * 0.6, size * (0.7 + Math.random()), 2.6, 0.55);
    for (let i = 0; i < n; i++) dot(p, V(rnd(), rnd(), rnd()).normalize().multiplyScalar(size * (4 + Math.random() * 9)), i % 3 ? GOLD : c, 0.5 + Math.random() * 0.9, size * 0.16, 1.4, 1.5);
    const u = V(rnd(), 1, rnd()).normalize(), a = V().crossVectors(u, AHEAD).normalize(), b = V().crossVectors(u, a);
    for (let i = 0; i < 36; i++) { const w = i / 36 * Math.PI * 2; dot(p, a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)).multiplyScalar(size * 11), c, 0.55, size * 0.2, 2.2, 1.2); }
  }
  const spark = (p, c, size = 0.5) => { dot(p, zero, WHITE, 0.09, size * 2.2, 0, 1.2); dot(p, zero, c, 0.25, size * 2.6); for (let i = 0; i < 4; i++) dot(p, V(rnd(5), rnd(5), rnd(5)), c, 0.35, size * 0.22, 1, 1.4); };

  // ---------- engines, thrusters, smoke, wrecks (fight-fx.js) ----------
  const fx = createFightFx({ scene, time, scale }), JET = new THREE.Color(0.75, 0.88, 1), e1 = V(), e2 = V(), e3 = V(), e4 = V();
  let crowd = 0;   // 0: up to 160 ships .. 1: 900 and more, where all this light would hide the ships (choice)
  // the flames of a ship at p that flies along v: push 0 (gliding) .. 1 (full) .. 2 (a boost)
  function engines(k, lod, p, v, len, push, c) {
    const q = modelOf(k, lod); q.noz ??= nozzles(q.geo); e1.crossVectors(UP, v).normalize(); e2.crossVectors(v, e1); e4.copy(v).negate();
    const one = q.noz.length > 1 ? 0.8 : 1, long = len * (0.22 + 0.62 * push) * (0.88 + Math.random() * 0.24) * one, w = len * (0.075 + 0.03 * Math.min(1, push)) * one;
    for (const o of q.noz) fx.flame(e3.copy(p).addScaledVector(e1, o.x * len).addScaledVector(e2, o.y * len).addScaledVector(v, o.z * len), e4, long, w, c, (0.65 + 0.5 * push) * (1 - 0.35 * crowd));
  }
  // a hard turn: short white jets at the bow on the outside and at the stern on the inside push it round
  function thrusters(p, v, len, turn) {
    const hard = Math.min(1, Math.abs(turn) - 0.5); if (hard <= 0 || Math.random() < 0.35) return; const way = Math.sign(turn);
    e1.crossVectors(UP, v).normalize().multiplyScalar(-way); fx.flame(e3.copy(p).addScaledVector(v, len * 0.3).addScaledVector(e1, len * 0.1), e1, len * (0.25 + 0.3 * hard), len * 0.035, JET, 0.9);
    e1.negate(); fx.flame(e3.copy(p).addScaledVector(v, -len * 0.3).addScaledVector(e1, len * 0.1), e1, len * (0.2 + 0.25 * hard), len * 0.035, JET, 0.8);
  }
  function wreck(p, v, size) {   // what is left of a ship: plates that keep some of its way, and its smoke
    for (let i = 0; i < 3; i++) fx.wreck(p, e1.copy(v).multiplyScalar(2.5).add(e2.set(rnd(4), rnd(3), rnd(4))), size * (0.2 + Math.random() * 0.3), 3.5 + Math.random() * 3);
    for (let i = 0; i < 3; i++) fx.smoke(p, e1.copy(v).multiplyScalar(1.5).add(e2.set(rnd(2), rnd(2), rnd(2))), size * (0.7 + Math.random() * 0.6), 1.6 + Math.random() * 1.4, 1);
  }

  // ---------- the fleets ----------
  const COL = TEAMS.map((t) => new THREE.Color(t.color)), colOf = (f) => COL[g.P(f.owner).team] ?? WHITE;
  const spot = (x, y, h = 0, to = V()) => to.set((x - centre.x) * SPACE.unit, h, (y - centre.y) * SPACE.unit);
  // a fleet's height: people of one side one over the other, a person's own fleets a little apart
  function heightOf(f, fight) {
    const team = g.P(f.owner).team, on = [...new Set((fight?.units ?? []).filter((u) => g.P(u.owner).team === team).map((u) => u.owner))].sort((a, b) => a - b), i = Math.max(0, on.indexOf(f.owner));
    return (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8 + (f.idx % 2 ? 2.2 : -1.6) + (f.idx - 2) * 0.5;
  }
  // a Dart on its attack run: a loop from its place to the enemy and back, s 0..1 (wings of four fly together)
  const loopAt = (from, to, side, s, i, out) => { const a = 0.5 - 0.5 * Math.cos(s * Math.PI * 2), b = Math.sin(s * Math.PI * 2), w = 4 + (i % 5) * 1.3;
    return out.copy(from).lerp(to, a * 0.86).addScaledVector(side, b * w).addScaledVector(UP, b * (i % 2 ? 1 : -1) * w * 0.55 + a * ((i % 3) - 1) * 2.2); };
  const t1 = V(), t2 = V(), t3 = V(), t3b = V(), dirV = V(), sideV = V();
  const aimAt = (q) => (q?.f ? seen.get(q.f.id) : null);
  function pointOn(q) {   // somewhere on what is shot at, following it
    if (q?.m) { const r = SPACE.monster * 0.22, o = V(rnd(r), rnd(r * 0.5), rnd(r)); return () => o; }
    if (q?.p) { const r = SPACE.ms * 0.25, o = V(rnd(r), rnd(r * 0.3), rnd(r)); return () => o; }
    const s = aimAt(q); if (!s?.at.length) return null;
    const i = Math.floor(Math.random() * s.at.length); let last = s.at[i].clone(); return () => (last = s.at[i] ?? last);
  }
  function fire(from, q, c, o = {}) {
    if (bolts.length >= BOLTS) return; const to = pointOn(q); if (!to) return; state.shots++;
    const a = from.clone(), len = a.distanceTo(to()); bolts.push({ from: a, to, bow: o.bow ? V(rnd(), rnd(), rnd()).multiplyScalar(len * o.bow) : zero, t: 0, dur: o.dur ?? len / (o.speed ?? 60), c, w: o.w ?? 0.07, len: o.len ?? 1.4, trail: !!o.trail, hit: o.hit ?? 0.5, last: null });
  }

  // They fly at each other (Phex, 2026-12-25: "more action - fleets engaging each other"). The map holds a fleet still in a
  // fight; here it charges its target, passes it, turns and comes again, Darts deepest, Wards least. Round a mothership or a
  // monster it sweeps in arcs. Looks only: who shoots at whom stays the game's. Moves s.pos, answers the way it faces.
  const DIVE = { dart: 0.95, lance: 0.62, ward: 0.5 }, PACE = { dart: 0.62, lance: 0.42, ward: 0.34 };
  // in a big fight everybody shoots at the same fleet (the rules pick the biggest); here each flies at one of its own
  function rival(fight, f, aim) { const foes = fight.units.filter((u) => g.hostile(u.owner, f.owner)); return foes.length > 3 ? foes[(f.id * 7) % foes.length] : aim.f; }
  function engage(f, s, aim, fx, dt, fight) {
    s.e += ((aim ? 1 : 0) - s.e) * (1 - Math.exp(-dt * (aim ? 0.9 : 1.6)));
    const p = t1.copy(s.base), foe = aim?.f ? (seen.get(rival(fight, f, aim).id) ?? seen.get(aim.f.id))?.base : null; s.ph += dt * PACE[f.type] * s.e;
    if (s.e > 0.01) {
      const a = Math.sin(s.ph), b = Math.sin(s.ph * 2 + 0.6), up = Math.sin(s.ph * 1.3 + f.idx) * 5;
      if (foe) {
        const d = t2.subVectors(foe, s.base), l = Math.max(1, d.length()); sideV.set(-d.z / l, 0, d.x / l);
        t3.copy(s.base).addScaledVector(d, (0.5 - 0.5 * Math.cos(s.ph)) * DIVE[f.type] + 0.12).addScaledVector(sideV, b * (7 + l * 0.14) * (f.idx % 2 ? 1 : -1)); t3.y += up;
      } else if (aim) {
        const r = Math.max(aim.m ? SPACE.monster * 0.62 : SPACE.ms * 0.8, Math.hypot(s.base.x, s.base.z) * (0.9 - 0.25 * b)), w = Math.atan2(s.base.z, s.base.x) + a * 0.9 * (f.idx % 2 ? 1 : -1);
        t3.set(Math.cos(w) * r, s.base.y + up, Math.sin(w) * r);
      } else t3.copy(s.pos);
      p.lerp(t3, s.e);
    }
    s.pos.lerp(p, 1 - Math.exp(-dt * 4));
    if (dt > 0) s.way.lerp(t2.subVectors(s.pos, s.was0).divideScalar(dt), 1 - Math.exp(-dt * 4)); s.was0.copy(s.pos);
    let want = Math.atan2(f.hy, f.hx);
    if (s.e > 0.15 && Math.hypot(s.way.x, s.way.z) > 1.5) want = Math.atan2(s.way.z, s.way.x);
    if (aim && f.type === 'lance' && fx.k > 0.55 | fx.on) { const q = foe ? seen.get(aim.f.id).pos : zero; want = Math.atan2(q.z - s.pos.z, q.x - s.pos.x); }   // it turns to its target before the volley
    return want;
  }
  function flash(s, c, f) {
    const p = e3.copy(f.flag && s.used !== undefined ? s.flag : s.pos); if (!p.lengthSq()) p.copy(s.pos); dot(p, zero, c, 0.3, 5, 0, 0.8); dot(p, zero, WHITE, 0.16, 2.6);
    const cos = Math.cos(s.a), sin = Math.sin(s.a); for (let i = 0; i < 30; i++) { const w = i / 30 * Math.PI * 2; dot(p, V(-sin * Math.cos(w) - cos * 0.5, Math.sin(w), cos * Math.cos(w) - sin * 0.5).multiplyScalar(13), c, 0.6, 0.24, 2.4, 1.2); }
  }
  function fleet(f, fight, dt, lod) {
    const inIt = !!fight?.units.includes(f), c = colOf(f), pick = fleetOf(f.owner), n = Math.min(f.ships, RULES.cap), col = TEAMS[g.P(f.owner).team].color;
    let s = seen.get(f.id);
    if (!s) seen.set(f.id, s = { pos: spot(f.x, f.y, heightOf(f, fight)), y: heightOf(f, fight), base: spot(f.x, f.y, heightOf(f, fight)), was0: spot(f.x, f.y, heightOf(f, fight)), way: V(), e: 0, ph: (f.id * 0.618 % 1) * 6.28, big: 1, a: Math.atan2(f.hy, f.hx), at: [], v: [], ships: f.ships, t: Math.random(), run: 0, was: false, flag: V(), lost: 0, tail: [], trail: 0, spin: [], push: [], burn: 0, cos: 1 });
    if (inIt !== s.was) { s.was = inIt; if (inIt) s.burn = 1; if (inIt) s.y = heightOf(f, fight); }
    s.base.lerp(spot(f.x, f.y, s.y, t1), 1 - Math.exp(-dt * 5)); s.used = T; s.c = c; s.f = f;
    const aim = inIt && f.retreat <= 0 ? shotAt(g, fight, f) : null, eff = inIt ? effectNow(f, g.T) : effectAt(f.type, 0);
    const want = engage(f, s, aim, eff, dt, fight);
    s.a += Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)) * (1 - Math.exp(-dt * 2.6)); const cos = Math.cos(s.a), sin = Math.sin(s.a);
    // ships the game took since the last frame blow up where they were
    for (let k = 0; f.ships < s.ships && k < 6; k++, s.ships--) { const p = s.at[s.ships - 1] ?? s.at.at(-1) ?? s.pos; boom(p, 0.85, c); wreck(p, s.v[s.ships - 1] ?? s.way, SPACE.ship); }
    // each time it starts at its enemy again: a flash and a ring at its flagship, all engines full for a moment
    { const cos = Math.cos(s.ph); if (s.e > 0.4 && s.cos < 0.985 && cos >= 0.985) s.burn = 1; s.cos = cos; if (s.burn === 1 && dt > 0) flash(s, c, f); s.burn = Math.max(0, s.burn - dt / 1.3); }
    const boost = s.burn + (g.T < f.boostUntil && !inIt ? 1 : 0), small = SPACE.ship * (f.type === 'ward' ? 1.25 : f.type === 'lance' ? 1.4 : 1), model = fleetShipOf(col, f.type, pick), mark = (s.trail -= dt) <= 0, hurt = inIt ? Math.min(1, (f.dmg ?? 0) / TYPES[f.type].hp) : 0;
    if (mark) s.trail = 0.075 + 0.045 * crowd;
    s.ships = f.ships; s.tail.length = s.spin.length = s.push.length = Math.min(s.at.length, n); s.at.length = Math.min(s.at.length, n); s.v.length = s.at.length;
    s.run += ((aim && f.type === 'dart' ? 1 : 0) - s.run) * (1 - Math.exp(-dt * 1.5));
    const goal = aim?.f ? aimAt(aim)?.pos ?? t2.set(0, 0, 0) : t2.set(0, 0, 0), foe = t3.copy(goal); sideV.set(-sin, 0, cos);
    if (aim && !aim.f) foe.copy(s.pos).setY(0).normalize().multiplyScalar(-(aim.m ? SPACE.monster : SPACE.ms) * 0.5).setY(s.pos.y * 0.5 + 5);   // past a big one, not through it
    for (let i = 0; i < n; i++) {
      const [lx, ly] = formation(f.type, i, n), k = SPACE.form, spin = f.type === 'ward' ? T * 0.12 : 0, fx0 = lx * Math.cos(spin) - ly * Math.sin(spin), fy0 = lx * Math.sin(spin) + ly * Math.cos(spin);
      const want = V(s.pos.x + (fx0 * cos - fy0 * sin) * k, s.pos.y + Math.sin(T * 0.7 + i * 1.9) * 0.22 + ((i * 7) % 5 - 2) * 0.22, s.pos.z + (fx0 * sin + fy0 * cos) * k);
      let roll = Math.sin(T * 0.6 + i) * 0.06; dirV.set(cos, 0, sin);
      if (s.run > 0.02) {
        const sp = T * 0.17 + Math.floor(i / 4) * 0.21 + (i % 4) * 0.012 + f.idx * 0.07, now = loopAt(want, foe, sideV, sp, i, V()), next = loopAt(want, foe, sideV, sp + 0.008, i, V());
        dirV.lerp(next.sub(now).normalize(), Math.min(1, s.run * 1.4)).normalize(); want.lerp(now, s.run); roll = -Math.sin(sp * Math.PI * 2 + 0.6) * 0.8 * s.run;
      }
      const p = s.at[i] ??= want.clone(), old = t2.copy(p); p.lerp(want, 1 - Math.exp(-dt * (s.e > 0.05 ? 3.2 + (i * 7 % 5) * 0.5 : 9)));   // in the fight they string out behind each other
      if (dt > 0 && s.e > 0.05) { const fly = old.subVectors(p, old).divideScalar(dt), v = fly.length(); if (v > 3) { fly.divideScalar(v); roll += Math.max(-0.9, Math.min(0.9, (dirV.x * fly.z - dirV.z * fly.x) * 1.4)); dirV.lerp(fly, Math.min(0.85, s.e * v / 14) * (f.type === 'lance' && eff.on ? 0.2 : 1)).normalize(); } }
      const v = s.v[i] ??= dirV.clone(), vx = v.x, vz = v.z; v.lerp(dirV, 1 - Math.exp(-dt * 9)); if (v.lengthSq() < 0.01) v.copy(dirV); v.normalize();
      // how fast it goes and how hard it turns
      const speed = dt > 0 ? t2.subVectors(p, t3b.copy(s.last?.[i] ?? p)).length() / dt : 0; (s.last ??= [])[i] = (s.last[i] ?? V()).copy(p);
      if (dt > 0) { s.push[i] = (s.push[i] ?? 0) + (Math.min(1, speed / 16) + boost - (s.push[i] ?? 0)) * (1 - Math.exp(-dt * 6)); s.spin[i] = (s.spin[i] ?? 0) + ((vx * v.z - vz * v.x) / dt - (s.spin[i] ?? 0)) * (1 - Math.exp(-dt * 8)); }
      const look = finer(model, lod, p, small); put(model, look, p, v, roll, small, c, 0.38);
      engines(model, look, p, v, small, s.push[i] ?? 0, c); thrusters(p, v, small, s.spin[i] ?? 0);
      if (mark) {   // its light streak; the one that is hit now smokes until it goes
        const was = s.tail[i] ??= p.clone(), far = was.distanceTo(p); if (far > 0.12 && far < 9 && (f.type === 'dart' || crowd < 0.3)) fx.streak(was, p, C.copy(c).multiplyScalar(1 - 0.55 * crowd), f.type === 'dart' ? 0.075 : 0.05, f.type === 'dart' ? 0.95 - 0.35 * crowd : 0.45, 0.075); was.copy(p);
        if (i === n - 1 && hurt > 0.25) { fx.smoke(p, zero, small * (0.25 + 0.3 * hurt), 0.9 + hurt, hurt); if (hurt > 0.6) dot(p, V(rnd(3), rnd(3), rnd(3)), GOLD, 0.35, 0.16, 1, 1.4); }
      }
    }
    // the flagship, bigger, behind or in the middle of them
    const [flx] = FLAG_AT[f.type], fo = (flx ? flx - 6 : 0) * SPACE.form; dirV.set(cos, 0, sin);
    s.flag.set(s.pos.x + cos * fo, s.pos.y + 0.9 + Math.sin(T * 0.5 + f.id) * 0.25, s.pos.z + sin * fo);
    const boss = f.flag ? flagshipOf(col, f.flag, pick) : -1; if (f.flag) put(boss, finer(boss, 0, s.flag, SPACE.flag), s.flag, dirV, Math.sin(T * 0.5 + f.id) * 0.08, SPACE.flag, c, 0.15);
    if (f.flag) { const go = Math.min(1, Math.hypot(s.way.x, s.way.z) / 14) + boost * 0.8; engines(boss, 0, s.flag, dirV, SPACE.flag, go, c); if (mark) { const was = s.wake ??= s.flag.clone(), far = was.distanceTo(s.flag); if (far > 0.1 && far < 9) fx.streak(was, s.flag, c, 0.13, 0.9, 0.075); was.copy(s.flag); } }
    if (f.retreat > 0 && Math.random() < dt * 40) dot(t1.copy(s.pos).add(V(rnd(4), rnd(3), rnd(4))), V(0, 6, 0), WHITE, 0.6, 0.25);
    if (!aim) return;
    if (f.flag && (s.big -= dt) <= 0) { s.big = 1.1 + Math.random() * 0.8; for (let i = 0; i < 3; i++) fire(t1.copy(s.flag).addScaledVector(sideV.set(-sin, 0, cos), (i - 1) * 0.9), aim, c, { speed: 52, w: 0.2, len: 2.4, hit: 1.5, trail: true }); }   // its flagship's guns
    // what it shoots, when its effect says so
    s.t -= dt;
    const any = () => s.at[Math.floor(Math.random() * s.at.length)] ?? s.pos, few = Math.max(1, Math.round(n / 5));
    if (f.type === 'dart') { if (s.t <= 0) { s.t = 0.42; for (let i = 0; i < few; i++) fire(any(), aim, c, { bow: 0.22, dur: 0.7 + Math.random() * 0.4, trail: true, w: 0.09, len: 0.7 }); } if (Math.random() < dt * 8) fire(any(), aim, GOLD, { speed: 90, w: 0.045, len: 1.8, hit: 0.3 }); }
    else if (f.type === 'lance') {   // they load, then a volley of beams
      if (!eff.on) { s.beams = null; for (let i = 0; i < n; i += 4) if (Math.random() < dt * 30) { const p = t1.copy(s.at[i]).addScaledVector(s.v[i], 0.9), o = V(rnd(), rnd(), rnd()).normalize(); dot(p.clone().addScaledVector(o, 0.9 * eff.k + 0.2), o.multiplyScalar(-2.4), c, 0.35, 0.16 + 0.2 * eff.k); } }
      else { s.beams ??= Array.from({ length: Math.max(1, Math.round(n / 3)) }, (_, i) => ({ i: i * 3, to: pointOn(aim) })).filter((b) => b.to && s.at[b.i]);
        const k = Math.sin(Math.min(1, eff.k) * Math.PI) * (0.8 + 0.2 * Math.sin(T * 60));
        for (const b of s.beams) { const p = s.at[b.i]; if (!p) continue; const to = b.to(); state.beams++; dirV.copy(to).sub(p); const l = dirV.length(), m = t1.copy(p).addScaledVector(dirV, 0.5); place(beamMesh, m, dirV, 0.05, 0.05, l, WHITE, k); place(beamMesh, m, dirV, 0.17, 0.17, l, c, k * 0.55); if (Math.random() < dt * 14) spark(to, c, 0.7); } }
    } else {
      if (s.t <= 0) { s.t = 0.16; fire(any(), aim, c, { speed: 55, w: 0.08, len: 1.1 }); }
      if (eff.on && shellMesh.count < SHELLS) place(shellMesh, s.pos, dirV, ...[1, 0.62, 1].map((k) => (10 + n * 0.7 + 9) * SPACE.form * k), c, Math.sin(eff.k * Math.PI) * 0.9);
    }
  }

  // ---------- the big ones: the mothership of a siege, the monster ----------
  function mothership(p, fight, dt) {
    const c = COL[p.team]; msSeen ??= { t: 0, down: p.defeated }; if (p.defeated && !msSeen.down) { msSeen.down = true; for (let i = 0; i < 5; i++) boom(V(rnd(7), rnd(2), rnd(7)), 3, c, 30); }
    const a = 0.5 + T * 0.02, at = V(0, Math.sin(T * 0.3) * 0.4, 0);
    put(shipOf(TEAMS[p.team].color, fleetOf(p.id)), 0, at, V(Math.cos(a), 0, Math.sin(a)), Math.sin(T * 0.25) * 0.04, SPACE.ms, p.defeated ? C.set(0.25, 0.22, 0.25) : c, p.defeated ? 0.6 : 0);
    const hurt = 1 - p.hull / RULES.hull; if (Math.random() < dt * 30 * hurt) dot(V(rnd(6), rnd(2), rnd(6)), V(rnd(), 3, rnd()), FIRE, 1.1, 1.6, 0, 0.5);
    const aim = fight && !p.defeated ? shotAt(g, fight, p) : null; if (!aim) return;
    if ((msSeen.t -= dt) <= 0) { msSeen.t = 0.09; const w = T * 3, r = SPACE.ms * 0.32; fire(V(Math.cos(w) * r, 1.4, Math.sin(w) * r), aim, GOLD, { speed: 80, w: 0.09, len: 2.2 }); }
  }
  const PHASE = { t: 0 };
  function beast(m, fight, dt) {
    const c = C2.set(MONSTER_COLOUR[m.kind]), k = beastModel(m.kind), gone = dead ? Math.min(1, (T - dead) / 1.6) : 0, B = bendOf.get(m.kind).value; if (gone >= 1) return;
    PHASE.t += dt * BEASTS[m.kind].speed * (m.rage ? 1.7 : 1.15); B.y = PHASE.t; B.w = 0;
    const aim = fight?.units.length ? fight.units.reduce((a, b) => (b.ships > a.ships ? b : a)) : null, prey = aim && seen.get(aim.id);   // it goes for the biggest (rules.js monsters())
    if (prey) dirV.copy(prey.pos).setY(0).normalize(); else dirV.set(0, 0, 1);
    monster.dir.lerp(dirV, 1 - Math.exp(-dt * 0.9)); if (monster.dir.lengthSq() < 0.05) monster.dir.copy(dirV);
    put(k, 0, V(0, Math.sin(T * 0.5) * 0.6 - gone * 6, 0), monster.dir, 0, SPACE.monster * (1 - gone * 0.7), c, -1, m.kind);   // -1: its own lights
    for (const [i, q] of (m.kin ?? []).entries()) { const a = q.a + T * 0.5, r = RULES.kinR * SPACE.unit * 0.55, p = V(Math.cos(a) * r, Math.sin(T + i * 2) * 3 + 3, Math.sin(a) * r); put(k, 2, p, V(-Math.sin(a), 0, Math.cos(a)), 0, SPACE.kin, c, -1, m.kind); if (aim && Math.random() < dt * 1.6) fire(p, { f: aim }, c, { speed: 40, w: 0.16, len: 0.8 }); }
    if (m.rage && Math.random() < dt * 40) dot(V(rnd(9), rnd(4), rnd(9)), V(0, 2, 0), FIRE, 0.7, 0.9, 0, 0.6);
    if (!aim || dead) return;
    if ((monster.t -= dt) <= 0) { monster.t = m.rage ? 1.4 : 2.2; monster.burst = 14; }
    if (monster.burst > 0 && (monster.gap -= dt) <= 0) { monster.gap = 0.05; monster.burst--; fire(t1.copy(monster.dir).multiplyScalar(SPACE.monster * 0.36).setY(3).clone(), { f: aim }, new THREE.Color(MONSTER_COLOUR[m.kind]), { bow: 0.12, dur: 0.75, w: 0.3, len: 0.9, trail: true, hit: 1.1 }); }
  }
  const C2 = new THREE.Color();

  // ---------- the camera ----------
  const view = { yaw: 0, pitch: 0.42, dist: 60, drift: 1, want: 60 };
  const look = V(); let eye = null;   // eye: { fid, t } a fleet looked at
  function camera(dt) {
    // it follows the middle of the fleets; with a big one in the middle only a part of the way
    t1.set(0, 0, 0); if (seen.size) { for (const s of seen.values()) t1.add(s.pos); t1.multiplyScalar((monster.m || f3.siege ? 0.4 : 0.85) / seen.size); }
    if (eye) { const s = seen.get(eye.fid); eye.t -= dt; if (!s || eye.t <= 0) eye = null; else t1.copy(s.pos); }
    look.lerp(t1, state.k ? 1 - Math.exp(-dt * 1.5) : 1);
    state.k = Math.min(1, state.k + dt / 1.8); const k = ease(state.k);
    if (view.drift) view.yaw += dt * 0.035;
    view.dist += (view.want - view.dist) * (1 - Math.exp(-dt * 8));
    const room = stage.height > stage.width ? Math.min(1.95, 1.05 * stage.height / Math.max(1, stage.width)) : 1;
    const pitch = 1.45 + (view.pitch - 1.45) * k, d = view.dist * room * (2.1 - 1.1 * k), yaw = view.yaw - (1 - k) * 0.9;
    cam.position.set(Math.cos(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.sin(yaw) * Math.cos(pitch) * d); cam.position.add(look); cam.lookAt(look.x, look.y - 1, look.z); stars.position.copy(cam.position);
  }

  const f3 = {
    stage, state, view, SPACE, fx,
    show(game, fight, who) {
      g = game; me = who; centre = { x: fight.x, y: fight.y }; seen = new Map(); bolts = []; over = dead = 0; won = msSeen = null; monster = { m: fight.m, dir: V(0, 0, 1), t: 1, burst: 0, gap: 0 };
      if (fight.m) monster.kind = fight.m.kind; f3.siege = fight.ms;
      eye = null; D.aT.fill(0); fresh = DOTS; fx.clear(); Object.assign(state, { k: 0, shots: 0, booms: 0 });
      // from the side of the line between the two biggest sides, yours on the left; upright from behind yours, which fills the height
      const sides = sidesOf(g, fight), mine = g.P(me).team, first = sides.some((s) => s.team === mine) ? mine : sides[0].team, own = fight.units.filter((f) => g.P(f.owner).team === first);
      let x = 0, y = 0; for (const f of own) { x += f.x - fight.x; y += f.y - fight.y; } if (!own.length) { x = -(fight.units[0].x - fight.x); y = -(fight.units[0].y - fight.y); }
      stage.fit(); const a = Math.hypot(x, y) > 1 ? Math.atan2(y, x) : 0;
      Object.assign(view, { yaw: stage.height > stage.width ? a - 0.2 : a - Math.PI / 2 + 0.25, pitch: stage.height > stage.width ? 0.5 : 0.36, want: fight.m ? 62 : fight.ms ? 54 : 44, drift: 1 }); view.dist = view.want;
      sky();
    },
    frame(dt, fight, gap = 0) {
      if (!g || stage.lost) return;
      if (fight) { monster.m = fight.m; f3.siege = fight.ms; }   // (online the game can be loaded afresh)
      T += dt; time.value = T; for (const q of models.values()) q.n = 0; fx.begin(); isFine = fine(); for (const [i, h] of HIGH.entries()) left[i] = Math.round(h.room * (1 - HIGH_CROWD.room * crowd)); Object.assign(state, { ships: 0, boxes: 0, beams: 0, high: 0 });
      boltMesh.count = beamMesh.count = shellMesh.count = 0; if (!fight && !over) over = T;
      const near = g.fleets.filter((f) => f.ships > 0 && !g.P(f.owner).away && (fight?.units.includes(f) || (f.state !== 'home' && (over ? seen.has(f.id) : fight && headed(fight, f)) && Math.hypot(f.x - centre.x, f.y - centre.y) < SPACE.seen)));
      if (over && !monster.m && !f3.siege && near.length) {   // the open battle is over: the camera goes with who is left, the winners first
        const w = near.filter((f) => g.P(f.owner).team === won), q = (w.length ? w : near).reduce((a, b) => (b.ships > a.ships ? b : a)), k = 1 - Math.exp(-dt * 2.5);
        centre.x += (q.x - centre.x) * k; centre.y += (q.y - centre.y) * k;
      }
      let ships = 0; for (const f of near) ships += f.ships; const lod = ships > 160 ? 2 : ships > 70 && !isFine ? 1 : 0; crowd = Math.max(0, Math.min(1, (ships - 160) / 740));
      for (const f of near) fleet(f, fight, dt, lod);
      if (monster.m) beast({ ...monster.m, kind: monster.kind }, fight, dt); else if (f3.siege) mothership(f3.siege, fight, dt);
      for (const [id, s] of seen) if (s.used !== T) {   // beaten or home: gone in a streak
        if (s.at.length) for (const p of s.at) { dot(p, zero, s.c, 0.4, 1); for (let i = 0; i < 4; i++) dot(p, V(s.v[0].x, 0.4, s.v[0].z).multiplyScalar(-30 - i * 16), s.c, 0.45, 0.24, 0, 1.2); }
        seen.delete(id);
      }
      bolts = bolts.filter((b) => {
        b.t += dt; const k = Math.min(1, b.t / b.dur), to = b.to(), p = b.from.clone().lerp(to, k).addScaledVector(b.bow, Math.sin(k * Math.PI));
        if (b.trail) dot(p, zero, b.c, 0.4, b.w * 3.4, 0, 0.8);
        dirV.copy(p).sub(b.last ?? b.from); if (dirV.lengthSq() < 1e-6) dirV.copy(to).sub(b.from); b.last = p; place(boltMesh, p, dirV, b.w, b.w, b.len * 0.5, C2.copy(b.c).lerp(WHITE, 0.5), 1.3);
        if (k >= 1) spark(to, b.c, b.hit); return k < 1;
      });
      for (const q of models.values()) if (q.mesh) { q.mesh.count = q.n; q.mesh.instanceMatrix.needsUpdate = true; q.mesh.geometry.attributes.aTint.needsUpdate = true; }
      for (const m of [boltMesh, beamMesh, shellMesh]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      state.models = [...models.values()].filter((q) => q.n).length; state.lod = lod;
      send(); fx.send(); camera(dt); stage.draw(); if (gap && state.k >= 1) stage.judge(gap);
    },
    end(kind, team = null) { won = team; if (kind === 'monster' && !dead) { dead = T; for (let i = 0; i < 9; i++) boom(V(rnd(9), rnd(4), rnd(9)), 1.5 + Math.random() * 3, C2.set(MONSTER_COLOUR[monster.kind]).clone(), 34); } },
    spots: () => [...seen].map(([fid, s]) => ({ fid, x: s.pos.x, y: s.pos.y, z: s.pos.z })),
    labels() {
      const out = []; if (!stage.width) return out;
      for (const [fid, s] of seen) { t1.copy(s.pos).setY(s.pos.y + 3.4).project(cam); if (t1.z > 1 || Math.abs(t1.x) > 1.05 || Math.abs(t1.y) > 1.05) continue; out.push({ fid, pid: s.f.owner, ships: s.f.ships, team: g.P(s.f.owner).team, x: (t1.x + 1) / 2 * stage.width, y: (1 - t1.y) / 2 * stage.height, near: cam.position.distanceTo(s.pos) }); }
      return out.sort((a, b) => (b.pid === me) - (a.pid === me) || a.near - b.near);
    },
    look(fid) { eye = { fid, t: 7 }; view.want = Math.min(view.want, 34); },
    orbit(dx, dy) { view.drift = 0; view.yaw += dx * 0.006; view.pitch = Math.max(-0.5, Math.min(1.45, view.pitch + dy * 0.005)); },
    zoom(k) { view.want = Math.max(20, Math.min(150, view.want * k)); },
  };
  return f3;
}
