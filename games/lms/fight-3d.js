// Last Man Standing: a fight in 3D (docs/lms/battles.md; Phex: "yes i want to enter a 3D view of the fight"). It shows the
// real one, live: every fleet in it and every one flying up to it, as many ships as it has, in the ships its player picked,
// where they are round the centre; they shoot at whom the rules let them shoot at, when their effect does, and a ship lost
// in the game blows up here. Nothing here changes the game. Loaded with three.js only when someone looks.
//
//   const f3 = createFight3d({ canvas, host, fleetOf, details, whole, effects, onLost })   throws without WebGL2
//                              details(): { flags, ships }, 0..1 each: the share of the flagships and of the other ships in the picture
//                              that are the finer ones (ship-art.js loadHigh), null: none; which: rank() below
//                              whole(team): true: that side's fleets fly the ships of all three factions of its colour, false: each its own kind behind its flagship
//                              effects(): which of the extra effects are on and how strong (fight-extra.js); null: none; f3.extra: them
//   f3.show(g, fight, me)      another fight: the camera flies in from above, your side on the left
//   f3.frame(dt, fight, gap)   every frame, gap: ms since the last; fight: that fight now (fights.js), null once it is over: who is left stays;
//                              one that is quiet (fights.js stillThere): the monster, the mothership or the enemies wait there
//   f3.end(kind, team)         it is over: 'monster', it goes down; else that team won and the camera goes with it
//   f3.within(box)             the part of the screen that is free, { x, y, w, h } in CSS px: the picture moves over there; null: all of it
//   f3.look(fid)               the camera follows that fleet; null: no more
//   f3.spots()                 [{ fid, x, y, z, a, out, bx, bz }] where each fleet flies and faces, if it is on a pass, its place in the line, lead: with a mothership (tests)
//   f3.labels()                [{ fid, pid, ships, team, x, y, near }] each fleet's spot on the screen (CSS px), behind you left out
//   f3.camera                  fight-camera.js: who moves it and how; f3.view: where it is; f3.orbit(dx, dy)  f3.zoom(k)  px dragged and a factor
//   f3.stage, f3.state         state for tests: { ships: in the fight, drawn: those in the picture, models, boxes, shots, booms, beams, kinds: different ships drawn, high: finer ships, highFlags: flagships of them, k: 0..1 the flight in }; f3.fx: the engines,
//                              thrusters, streaks, smoke and wrecks (fight-fx.js)
import * as THREE from 'three';
import { createStage } from '../../src/engine/stage.js';
import { lightGeometry } from '../../src/ships/light-mesh.js';
import { BEASTS, movedGLSL } from '../../src/beasts/beasts.js';
import { TEAM_FLEETS } from './fleets.js';
import { FLAG_IDS, RULES, TEAMS, TYPES, effectNow, effectAt, hasFlag } from './rules.js';
import { FLAG_AT, formation } from './looks.js';
import { beastModel, flagshipOf, fleetShipOf, highShip, shipArt, shipOf } from './ship-art.js';
import { MONSTER_COLOUR } from './monsters.js';
import { headed, shotAt, sidesOf } from './fights.js';
import { createFightFx, freePlace, nozzles } from './fight-fx.js';
import { createFightExtra } from './fight-extra.js';
import { createFightCamera } from './fight-camera.js';
import { createVictory, MOST as FLY } from './fight-victory.js';
import { LAID, findRoom, groupSize, shapeOf } from './fight-groups.js';

// how the map becomes space (choices): a map unit, a fleet's formation, the lengths of a small ship, a flagship, a mothership, a monster
export const SPACE = Object.freeze({ unit: 0.3, form: 0.2, ship: 1.9, flag: 4.6, lead: 9, ms: 19, monster: 27, kin: 5, seen: 430 });
// Details (choices): how long a ship is on the screen, in device px, to be drawn in the finest and in the middle mesh of the finer model;
// a third of them at most in the finest, where a flagship counts double (Phex: "next to the focus point the big ones are worth more details")
const HIGH = Object.freeze({ px: [80, 24], top: 0.33, flag: 2, stay: 1.25 });
const DOTS = 16000, BOLTS = 420, BEAMS = 480, SHELLS = 24;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), AHEAD = V(0, 0, 1);
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const ease = (k) => 1 - (1 - k) ** 3;
const WHITE = new THREE.Color(1, 1, 1), FIRE = new THREE.Color(1, 0.5, 0.16), GOLD = new THREE.Color(1, 0.8, 0.38);

export function createFight3d({ canvas, host, fleetOf = () => null, details = () => null, whole = () => false, effects = () => null, onLost }) {
  const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 2000);
  const stage = createStage({ canvas, host, cam, options: { alpha: false }, onSize: () => aimLens(1), onLost, onBack: () => { if (g) sky(); } });
  const { scene } = stage, scale = { value: 500 }, time = { value: 0 };
  // Where on the screen the middle of the picture is, and how much smaller it is drawn. As a rule a little left, your fleets' sidebar is
  // at the right; with the result on the screen in what that leaves free (Phex: "landscape win screen is colliding with the ships")
  let free = null; const lens = { x: 0, y: 0, s: 1 };
  function aimLens(k) {
    const w = stage?.width || canvas.clientWidth || 1, h = stage?.height || canvas.clientHeight || 1, px = stage?.pixels || 1, to = free ? { x: free.x + free.w / 2, y: free.y + free.h / 2, s: Math.max(1, Math.min(2, 0.8 / Math.min(free.w / w, free.h / h))) } : { x: w / 2 - Math.min(50, w * 0.1), y: h / 2, s: 1 };
    for (const n of ['x', 'y', 's']) lens[n] += (to[n] - lens[n]) * k;
    cam.setViewOffset(w, h, w / 2 - lens.s * lens.x, h / 2 - lens.s * lens.y, w * lens.s, h * lens.s); scale.value = h * px / (2 * Math.tan(cam.fov * Math.PI / 360)) / lens.s;
  }
  const sharp = stage.pixels, state = { dots: 0, noRoom: 0, ships: 0, drawn: 0, models: 0, boxes: 0, shots: 0, booms: 0, beams: 0, high: 0, k: 0 };
  let g = null, me = 0, T = 0, seen = new Map(), centre = { x: 0, y: 0 }, monster = null, msSeen = null, over = 0, won = null, dead = 0, opened = 0;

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
    const at = extra.sunAt?.clone() ?? away.clone().setY(0.34).normalize(); litBy = extra.sunAt ? 1 : 0; starsBehind();
    u.a.value.set(a.r, a.g, a.b); u.b.value.set(b.r, b.g, b.b); u.off.value.set(seed % 17, seed % 29, seed % 11); u.sunAt.value.copy(at); u.sunCol.value.set(c.r, c.g, c.b);
    sun.position.copy(at).setY(0.62).multiplyScalar(100); sun.color.copy(c).lerp(WHITE, 0.45); rim.position.copy(at).multiplyScalar(-100).setY(40);
    const eye = new THREE.CubeCamera(0.1, 100, cube); eye.update(stage.three, skyScene); scene.background = cube.texture;
  }
  // no star shines through a planet (fight-extra.js)
  let litBy = 0, starCol = null;
  function starsBehind() { const p = stars.geometry.attributes.position, q = stars.geometry.attributes.color; starCol ??= q.array.slice(); q.array.set(starCol); for (let i = 0; i < p.count; i++) if (extra.hides(t1.fromBufferAttribute(p, i).normalize())) q.setXYZ(i, 0, 0, 0); q.needsUpdate = true; }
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
  function material(map, beast, half = 0) {   // half: 1 the bow, -1 the stern of a ship that breaks in two
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {   // engines and lights in the team's colour, as the map draws them (ship-art.js)
      if (beast) s.uniforms.uBend = bendOf.get(beast);
      s.vertexShader = `attribute float aGlow; attribute vec4 aTint; varying float vGlow; varying vec4 vTint;\n${beast ? `uniform vec4 uBend;\n${movedGLSL}` : ''}\n${s.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vGlow = aGlow; vTint = aTint;${beast ? ' { vec3 q = moved(vec3(position.z, position.y, -position.x) * 2.0, uBend) * 0.5; transformed = vec3(-q.z, q.y, q.x); }' : ''}`)}`;
      s.fragmentShader = `varying float vGlow; varying vec4 vTint; float lit = 0.0;\n${s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>\n { vec3 c = pow(diffuseColor.rgb, vec3(0.4545)); float lum = dot(c, vec3(0.3, 0.59, 0.11)); lit = max(vGlow, smoothstep(0.42, 0.7, lum) * smoothstep(0.07, 0.19, c.b - c.r)) * step(0.0, vTint.a);
          diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb * (dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 1.5 + 0.04), max(0.0, vTint.a)); diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb * 0.5, lit); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vTint.rgb * lit * 1.7;')}`;
      if (half) { s.vertexShader = `varying vec3 vCut;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCut = position;')}`; s.fragmentShader = `varying vec3 vCut;\n${s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n float jag = (vCut.z + 0.03 * sin(vCut.x * 47.0) + 0.022 * sin(vCut.y * 61.0 + vCut.x * 23.0)) * ${half.toFixed(1)}; if (jag < 0.0) discard;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.42, 0.1) * pow(1.0 - smoothstep(0.0, 0.055, jag), 2.0) * 1.6;')}`; }
    };
    m.customProgramCacheKey = () => (beast ? 'fight-beast' : half ? `fight-half${half}` : 'fight-ship');
    return m;
  }
  const crystal = new THREE.OctahedronGeometry(0.5, 0).scale(0.45, 0.3, 1);   // a ship whose model is not there (yet)
  crystal.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(crystal.attributes.position.count), 1));
  const skins = new Map();   // the finer ones: one texture for both meshes
  const skin = (picture) => { const map = new THREE.Texture(picture); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; return map; };
  // lod 0, 1, 2: the light model; 'bow', 'stern': half of it; 'tiny': a few triangles in the side's colour; 'h0', 'h1': the finer one
  function modelOf(k, lod, beast) {
    const key = k < 0 ? -1 : lod === 'tiny' ? -2 : k * 8 + (lod === 'h0' ? 3 : lod === 'h1' ? 4 : lod === 'bow' ? 5 : lod === 'stern' ? 6 : lod); let q = models.get(key);
    if (!q) {
      let map = null, geo = crystal;
      if (lod === 'tiny') geo = crystal;   // one for all: at a few px nobody can tell the ships apart
      else if (k >= 0 && (lod === 'bow' || lod === 'stern')) { const s = shipArt.ships[k]; geo = lightGeometry(THREE, s, 0); map = [0, 1, 2].map((l) => models.get(k * 8 + l)?.mat.map).find(Boolean) ?? skin(s.picture); }
      else if (k >= 0 && typeof lod === 'string') { const s = highShip(k); geo = lightGeometry(THREE, s, Number(lod[1])); map = skins.get(k) ?? skin(s.picture); skins.set(k, map); }
      else if (k >= 0) { const s = shipArt.ships[k]; geo = lightGeometry(THREE, s, lod); map = skin(s.picture); }
      const mat = material(map, beast, lod === 'bow' ? 1 : lod === 'stern' ? -1 : 0); if (lod === 'tiny') mat.color.set('#777777');   // as dark as the models look from there
      models.set(key, q = { geo, mat, mesh: null, n: 0, room: 0 });
    }
    return q;
  }
  // Which ships are the finer ones: details() says how many of those that are big enough to show it. First come, by their size on the screen, twice that for flagships, less the further they are from the middle of
  // the picture. Ranked over all ships of a frame, for the next one; one that is finer stays it until another is clearly before it.
  let isFine = null, ranked = [];
  function finer(k, lod, at, len, was, keep, flag = false) {   // was: 'h0', 'h1' or null, what the last ranking gave it; keep(it) takes the next one
    if (!isFine || !(flag ? isFine.flags : isFine.ships) || k < 0 || !highShip(k)) { keep(null); return lod; }
    const px = len * scale.value / Math.max(1, cam.position.distanceTo(at)); e4.copy(at).project(cam);
    if (e4.z < 1 && Math.abs(e4.x) < 1.15 && Math.abs(e4.y) < 1.15) ranked.push({ px, v: px * (flag ? HIGH.flag : 1) * (was ? HIGH.stay : 1) / (1 + 2.5 * (e4.x * e4.x + e4.y * e4.y)), was, keep, flag }); else keep(null);
    if (was) { state.high++; if (flag) state.highFlags++; } return was ?? lod;
  }
  function rank() {
    const has = (q, px, w) => q.px > px * (q.was === w || q.was === 'h0' ? 0.85 : 1), big = ranked.filter((q) => has(q, HIGH.px[1], 'h1') || q.keep(null)).sort((a, b) => b.v - a.v);
    const flags = big.reduce((n, q) => n + q.flag, 0), room = isFine ? [Math.ceil((big.length - flags) * isFine.ships), Math.ceil(flags * isFine.flags)] : [0, 0]; let top = Math.ceil((room[0] + room[1]) * HIGH.top);
    for (const q of big) if (room[+q.flag]-- <= 0) q.keep(null); else q.keep(top > 0 && has(q, HIGH.px[0], 'h0') && top-- ? 'h0' : 'h1');
    ranked = [];
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = V();
  function roomFor(q, more) {
    if (q.n + more > q.room) {   // more of them than there is room for
      const was = q.mesh, room = Math.max(8, q.room * 2, q.n + more), geo = q.geo.clone(); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4));
      q.mesh = new THREE.InstancedMesh(geo, q.mat, room); q.mesh.frustumCulled = false;
      if (was) { q.mesh.instanceMatrix.array.set(was.instanceMatrix.array); geo.attributes.aTint.array.set(was.geometry.attributes.aTint.array); scene.remove(was); was.geometry.dispose(); was.dispose(); }
      scene.add(q.mesh); q.room = room;
    }
  }
  function put(k, lod, at, dir, roll, len, tint, wash, beast = null) {
    const q = modelOf(k, lod, beast); roomFor(q, 1);
    M.lookAt(dir, S.set(0, 0, 0), UP); Q.setFromRotationMatrix(M); if (roll) Q.multiply(R.setFromAxisAngle(AHEAD, roll));
    q.mesh.setMatrixAt(q.n, M.compose(at, Q, S.setScalar(len)));
    const a = q.mesh.geometry.attributes.aTint.array, o = q.n * 4; a[o] = tint.r; a[o + 1] = tint.g; a[o + 2] = tint.b; a[o + 3] = wash; q.n++; state.ships++; state.drawn++;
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
    const free = freePlace(D.aT, 4, head, DOTS, T); if (free < 0) { state.noRoom++; return; } state.dots++; const i = (head + free) % DOTS; head = (i + 1) % DOTS; fresh += free + 1;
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
        gl_FragColor = vec4(c * (f * 0.9 + e * (0.12 + 0.3 * w) * (0.3 + f)), 1.0); }` }), SHELLS * 2);
  const place = (mesh, at, dir, x, y, z, c, k) => { if (mesh.count >= mesh.instanceMatrix.count) return; M.lookAt(dir, S.set(0, 0, 0), Math.abs(dir.y) > 0.98 * dir.length() ? AHEAD : UP); Q.setFromRotationMatrix(M); mesh.setMatrixAt(mesh.count, M.compose(at, Q, S.set(x, y, z))); mesh.setColorAt(mesh.count, C.copy(c).multiplyScalar(k)); mesh.count++; };
  const C = new THREE.Color();
  let bolts = [];   // { from, to(): where it goes now, bow, t, dur, c, w, len, trail, power }
  const zero = V();
  function boom(p, size, c, n = 26) {
    state.booms++; const full = crowdAt(p); if (full > 0.5) {   // one of very many, far away: a flash, a glow and a few sparks
      dot(p, zero, WHITE, 0.14, size * 3.2, 0, 1.3); dot(p, zero, FIRE, 0.5, size * 4.4, 0, 1); for (let i = 0; i < 4; i++) dot(p, V(rnd(), rnd(), rnd()).normalize().multiplyScalar(size * (4 + Math.random() * 9)), i % 3 ? GOLD : c, 0.5 + Math.random() * 0.6, size * 0.24, 1.4, 1.5); return;
    }
    dot(p, zero, WHITE, 0.14, size * 3.2, 0, 1.3); dot(p, zero, FIRE, 0.5, size * 4.4, 0, 1);
    for (let i = 0; i < n * 0.4; i++) dot(p, V(rnd(), rnd(), rnd()).multiplyScalar(size * 2.6), i % 3 ? FIRE : GOLD, 0.5 + Math.random() * 0.6, size * (0.7 + Math.random()), 2.6, 0.55);
    for (let i = 0; i < n; i++) dot(p, V(rnd(), rnd(), rnd()).normalize().multiplyScalar(size * (4 + Math.random() * 9)), i % 3 ? GOLD : c, 0.5 + Math.random() * 0.9, size * 0.16, 1.4, 1.5);
    const u = V(rnd(), 1, rnd()).normalize(), a = V().crossVectors(u, AHEAD).normalize(), b = V().crossVectors(u, a);
    for (let i = 0; i < 36; i++) { const w = i / 36 * Math.PI * 2; dot(p, a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)).multiplyScalar(size * 11), c, 0.55, size * 0.2, 2.2, 1.2); }
  }
  const spark = (p, c, size = 0.5) => { dot(p, zero, WHITE, 0.09, size * 2.2, 0, 1.2); dot(p, zero, c, 0.25, size * 2.6); if (crowdAt(p) < 0.5) for (let i = 0; i < 4; i++) dot(p, V(rnd(5), rnd(5), rnd(5)), c, 0.35, size * 0.22, 1, 1.4); };

  // ---------- engines, thrusters, smoke, wrecks (fight-fx.js) ----------
  const fx = createFightFx({ scene, time, scale }), JET = new THREE.Color(0.75, 0.88, 1), e1 = V(), e2 = V(), e3 = V(), e4 = V();
  const extra = createFightExtra({ scene, cam, time, scale, dot, boom, put, fx, crowd: (at) => crowdAt(at), effects });
  // How full it is, 0: up to 160 ships .. 1: 900 and more, where all this light would hide the ships (choice). In a big battle that is so
  // for what is far away; near the camera only the ships there count, so close by it looks as in a small one (Phex, 2026-12-26, on 4 x 300
  // fleets: "i dont see all those effects in the sim happening"). crowd: at the fleet that is drawn now
  const BY = { near: 45, far: 120, few: 500, many: 1600 }; let crowd = 0, whole0 = 0, here = 0;
  function crowdAt(p) { const k = Math.max(0, Math.min(1, (cam.position.distanceTo(p) - BY.near) / (BY.far - BY.near))); return Math.min(whole0, here + (whole0 - here) * k * k * (3 - 2 * k)); }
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
    if (Math.random() < 0.94 * crowdAt(p)) return;
    for (let i = 0; i < 3; i++) fx.wreck(p, e1.copy(v).multiplyScalar(2.5).add(e2.set(rnd(4), rnd(3), rnd(4))), size * (0.2 + Math.random() * 0.3), 3.5 + Math.random() * 3);
    for (let i = 0; i < 3; i++) fx.smoke(p, e1.copy(v).multiplyScalar(1.5).add(e2.set(rnd(2), rnd(2), rnd(2))), size * (0.7 + Math.random() * 0.6), 1.6 + Math.random() * 1.4, 1);
  }

  // ---------- a beaten fleet blows up (Phex, 2026-12-26: "gets vaporized and just disappears. that must explode!") ----------
  // One ship after the other within DOOM seconds, from the back to the front, the last one the biggest; until its turn a ship drifts on, smoking
  const DOOM = 1.7; let doomed = [];
  function doom(s) {
    const n = s.at.length, crew = s.crew, order = s.at.map((_, i) => i).sort((a, b) => s.at[b].distanceToSquared(s.flag) - s.at[a].distanceToSquared(s.flag));
    order.forEach((i, j) => { const { k, len } = crew.kinds[crew.who[i % crew.who.length]]; doomed.push({ k, len, p: s.at[i].clone(), v: (s.v[i] ?? s.way).clone().normalize(), go: s.way.clone().clampLength(0, 6), c: s.c, t: 0.05 + j / Math.max(1, n) * DOOM + Math.random() * 0.12, last: j === n - 1, roll: s.bank, turn: rnd(0.8) }); });
  }
  function goDown(dt) {
    let left = 14;   // so many a frame, the rest a frame later: a big battle loses many fleets at once
    doomed = doomed.filter((d) => {
      d.t -= dt; d.p.addScaledVector(d.go, dt); d.roll += d.turn * dt;
      if (d.t <= 0 && left > 0) { left--; boom(d.p, d.last ? 3 : 1.5 + Math.random() * 0.7, d.c, crowdAt(d.p) > 0.6 ? 12 : 26); extra.lost(d.p, d.go, d.c); wreck(d.p, d.go, d.len); return false; }
      const px = d.len * scale.value / Math.max(1, cam.position.distanceTo(d.p)); if (px < FAR.tiny) return true;
      put(d.k, px > 70 ? 0 : px > 25 ? 1 : 2, d.p, d.v, d.roll, d.len, C2.copy(d.c).multiplyScalar(Math.random() < 0.5 ? 0.2 : 0.8), 0.3); state.ships--;   // it is lost already
      if (px > 12 && Math.random() < dt * 14) { dot(d.p, V(rnd(1.5), rnd(1.5), rnd(1.5)), FIRE, 0.4, d.len * 0.35, 1, 1); fx.smoke(d.p, zero, d.len * 0.3, 1, 0.8); } return true;
    });
    state.doomed = doomed.length;
  }

  // ---------- the fleets ----------
  const COL = TEAMS.map((t) => new THREE.Color(t.color)), colOf = (f) => COL[g.P(f.owner).team] ?? WHITE;
  // the whole battle turns slowly round its middle (the map holds fighting fleets still): every place turns by the same angle, so
  // the fleets keep their places to each other
  let turned = 0, spin = 0;
  const spot = (x, y, h = 0, to = V()) => { const a = (x - centre.x) * SPACE.unit, b = (y - centre.y) * SPACE.unit, c = Math.cos(turned), s = Math.sin(turned); return to.set(a * c - b * s, h, a * s + b * c); };
  // a fleet's height: people of one side one over the other, a person's own fleets a little apart
  function heightOf(f, fight) {
    const team = g.P(f.owner).team, on = [...new Set((fight?.units ?? []).filter((u) => g.P(u.owner).team === team).map((u) => u.owner))].sort((a, b) => a - b), i = Math.max(0, on.indexOf(f.owner)) % 5;   // five over each other, then from the middle again
   
    return (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8 + (f.idx % 2 ? 2.2 : -1.6) + (f.idx - 2) * 0.5;
  }
  let above = 0;   // 0..1: how far the arrows of Flat are there
  const forms = new Map();   // the places in a fleet of n, worked out once: [x, y, x, y, ...]
  function placesOf(type, n) { const key = `${type} ${n}`; let q = forms.get(key); if (!q) { q = new Float32Array(n * 2); for (let i = 0; i < n; i++) q.set(formation(type, i, n), i * 2); forms.set(key, q); } return q; }
  // Fleets far away or out of the picture (Phex, 2026-12-26, 4 x 300 fleets at 25 fps: "> 30 fps are more than sufficiant"): all ships
  // of one move as one piece, without flying each for itself; under FAR.tiny px they are a few triangles each, and Flat shows only the
  // arrow. Sizes in device px of the screen, a choice. Who is near flies as before.
  const FAR = { piece: 15, tiny: 4.5, flame: 4.5, arrow: 8, wide: 14 }, SPIN = new THREE.Matrix4(), frustum = new THREE.Frustum(), ball = new THREE.Sphere(V(), FAR.wide);
  // The ships of a fleet: its own kind; or, when whole(team) says so, of all three factions of its colour (Phex, 2026-12-26: "can we have an
  // option to use more models? (like all of an faction)", "all factions means i.e. Orb + Reef + Gravity"): the fleets take turns whose
  // twelve ships of their type and whose flagship they fly, and the other two factions send eight escorts of other kinds, so even one
  // fleet shows all three. Whoever leads a side has the mothership in place of its flagship. Looks only.
  // { kinds: [{ k, len }], who: which of them ship i is }
  const teamOf = (f) => g.P(f.owner).team;
  // Few ships of a type are bigger ones, many are smaller (g.size, the simulator's "By size"): between as much hull and as much length (choice)
  const big = (type) => g.size[type] ** -0.6;
  // a longer arrowhead of Darts: its flagship is that much further back
  const rows = (n) => (Math.sqrt(8 * n + 1) - 1) / 2, behind = (type) => (type === 'dart' ? (rows(g.capOf(type)) - rows(RULES.cap)) * 8 : 0);
  const crews = new Map(), leads = new Set(), turnOf = new Map(), LEN = { dart: SPACE.ship, lance: SPACE.ship * 1.4, ward: SPACE.ship * 1.25 }, ESCORT = 3, WIDE = 1.35, ORDER = [0, 0, 1, 0, 3, 0, 2, 0, 4, 0, 0, 0, 2, 0, 5, 0, 1, 0, 6, 0], OWN = [0];
  const threeOf = (team, first) => [first ?? TEAM_FLEETS[team][0], ...TEAM_FLEETS[team].filter((q) => q !== (first ?? TEAM_FLEETS[team][0]))];
  // whose ships a fleet flies: what its player picked, or its turn among the three
  function wingOf(f) { const mine = fleetOf(f.owner), team = teamOf(f); return whole(team) ? threeOf(team, mine)[(turnOf.get(f.id) ?? f.id) % 3] : mine; }
  function crewOf(f, col, pick) {
    const all = whole(teamOf(f)), key = `${col} ${f.type} ${pick} ${all ? f.flag : ''}`; let q = crews.get(key); if (q) return q;
    const kind = (t, of = pick) => ({ k: fleetShipOf(col, t, of), len: LEN[t] * big(t) }), kinds = [kind(f.type)];
    if (all) { const [, a, b] = threeOf(teamOf(f), pick), [t, u] = Object.keys(LEN).filter((x) => x !== f.type); kinds.push(kind(t, a), kind(u, b)); FLAG_IDS.filter((x) => x !== f.flag).slice(0, 4).forEach((x, i) => kinds.push({ k: flagshipOf(col, x, i % 2 ? b : a), len: ESCORT })); }
    crews.set(key, q = { kinds, who: all ? ORDER : OWN, wide: (all ? WIDE : 1) * big(f.type) }); return q;
  }
  function asOne(f, s, n, crew, lod, px, out, cos, sin, boost, c) {
    const xy = placesOf(f.type, n), k = SPACE.form * crew.wide, spin = f.type === 'ward' ? T * 0.05 : 0, cs = Math.cos(spin), sn = Math.sin(spin), alone = out || (above > 0.9 && px < FAR.arrow), waves = px > FAR.flame;
    dirV.set(cos, 0, sin); s.last = null; s.hi.length = 0; state.ships += n; if (!alone) { SPIN.lookAt(dirV, S.set(0, 0, 0), UP); Q.setFromRotationMatrix(SPIN); if (s.bank) Q.multiply(R.setFromAxisAngle(AHEAD, s.bank)); state.drawn += n; }
    for (let i = 0; i < n; i++) {
      const lx = xy[i * 2], ly = xy[i * 2 + 1], fx0 = lx * cs - ly * sn, fy0 = lx * sn + ly * cs, p = s.at[i] ??= V(), v = s.v[i] ??= V();
      p.set(s.pos.x + (fx0 * cos - fy0 * sin) * k, s.pos.y + (waves ? Math.sin(T * 0.7 + i * 1.9) * 0.22 : 0) + ((i * 7) % 5 - 2) * 0.22, s.pos.z + (fx0 * sin + fy0 * cos) * k); v.copy(dirV);
    }
    if (alone) return true;
    for (let j = 0; j < crew.kinds.length; j++) {   // kind by kind, each is one mesh
      const { k: model, len } = crew.kinds[j], q = px < FAR.tiny ? modelOf(0, 'tiny') : modelOf(model, Math.max(lod, px < 10 ? 2 : 1)); roomFor(q, n);
      const m = q.mesh.instanceMatrix.array, tint = q.mesh.geometry.attributes.aTint.array, e = SPIN.compose(zero, Q, S.setScalar(len)).elements, push = Math.min(1, 0.2 + Math.hypot(s.way.x, s.way.z) / 15) + boost;
      for (let i = 0; i < n; i++) { if (crew.who[i % crew.who.length] !== j) continue; const p = s.at[i], o = q.n * 16, u = q.n++ * 4; for (let j = 0; j < 12; j++) m[o + j] = e[j]; m[o + 12] = p.x; m[o + 13] = p.y; m[o + 14] = p.z; m[o + 15] = 1; tint[u] = c.r; tint[u + 1] = c.g; tint[u + 2] = c.b; tint[u + 3] = px < FAR.tiny ? 0.8 : len === ESCORT ? 0.15 : 0.38; }
      if (waves) for (let i = 0; i < n; i++) if (crew.who[i % crew.who.length] === j) engines(model, 2, s.at[i], dirV, len, push, c);
    }
    return false;
  }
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

  // Moving formations (Phex, 2026-12-26: "the battle is actually too busy now. something like moving formations. sure action needa fleets
  // engaging too. but at the moment they all fly zig zag"; then "dont cluster them all so dense. groups who move together or alike").
  // Fleets of one type fly as a group in a shape of its own, with room round it (fight-groups.js). A side's groups all look the same way.
  // Now and then a group leaves for a pass: one wide even curve to its enemy group, by it, and back to its own place; often that one
  // comes to meet it. In a small fight every fleet is its own group, where it is on the map. Looks only: who is hit stays the game's.
  const TURN = 1.2;     // rad a second, the hardest a fleet turns; a wide group less
  const ORBIT = 0.09;   // rad a second the battle turns, a big one slower
  // How each type flies (Phex, 2026-12-26: "fast fleets should show some fast action (obviously formation got to be smart enough)"): Darts
  // dash in, throw themselves round and dash out, close together and leaning into the curve, and soon go again; Lances come on evenly, Wards
  // slow and heavy. deep: how far to the enemy, s: how long, turn: how far the line faces it, dash: how much faster between the turns than in
  // them, tight: how close the group flies on it, rad: rad a second it can turn, lean: how far over, rest: seconds between two
  const PASS = { dart: { deep: 0.9, s: 7.5, turn: 0.55, dash: 0.45, tight: 0.68, rad: 2.6, lean: 1.15, rest: [0.6, 2.6], roam: 2 }, lance: { deep: 0.6, s: 16, turn: 0.95, dash: 0, tight: 1, rad: TURN, lean: 0.7, rest: [1, 6], roam: 1 }, ward: { deep: 0.42, s: 22, turn: 0.4, dash: 0, tight: 1, rad: 0.9, lean: 0.4, rest: [1, 7], roam: 0.7 } };
  const OUT = 0.24, DASH = 0.45;     // that part of a side's groups starts passes, of its Darts more; with one or two nearly always one is out
  const lines = new Map(), mid = V(); let bands = [], made = 0;
  // the way a team's line looks at its enemies, on the map: it turns only slowly when fleets come and go
  function lineUp(fight, dt) {
    const by = new Map(); for (const u of fight?.units ?? []) { const t = g.P(u.owner).team, q = by.get(t) ?? { x: 0, y: 0, n: 0 }; q.x += u.x; q.y += u.y; q.n++; by.set(t, q); }
    for (const [t, q] of by) {
      let x = 0, y = 0, n = 0; for (const [o, w] of by) if (o !== t) { x += w.x; y += w.y; n += w.n; } if (!n) { x = fight.x; y = fight.y; n = 1; }
      const own = bands.filter((b) => b.team === t), a = Math.atan2(y / n - q.y / q.n, x / n - q.x / q.n), l = lines.get(t) ?? { a }; lines.set(t, l);
      l.a += Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a)) * (1 - Math.exp(-dt * 0.12)); l.n = own.length; l.out = own.filter((b) => b.pass && b.type !== 'dart').length; l.fast = own.filter((b) => b.type === 'dart'); l.dash = l.fast.filter((b) => b.pass).length; l.fast = l.fast.length;
    }
  }
  // Every fleet in the fight has its place in a group and keeps it. One that comes later takes a free place of its type, or starts a group
  function gather(fight) {
    const now = new Set(fight?.units.map((u) => u.id)), has = new Set();
    for (const b of bands) { for (const [i, id] of b.who) if (now.has(id)) has.add(id); else b.who.delete(i); }
    bands = bands.filter((b) => b.who.size); const fresh = (fight?.units ?? []).filter((u) => !has.has(u.id)); if (!fresh.length) return;
    const laid = fight.units.length > LAID || bands.some((b) => b.laid), teams = new Map(); for (const u of fresh) { const k = `${g.P(u.owner).team} ${u.type}`; teams.set(k, [...(teams.get(k) ?? []), u]); }
    const add = (team, type, list, n) => { const kind = made++, at = laid ? shapeOf(type, n, Math.floor(kind * 0.618 * 7)) : [{ x: 0, y: 0, z: 0 }], r = laid ? 6 + Math.max(...at.map((p) => Math.hypot(p.x, p.z))) : 5;
      bands.push({ id: kind, team, type, laid, at, r, who: new Map(list.map((u, i) => [i, u.id])), base: V(), pos: V(), was0: V(), way: V(), a: 0, bank: 0, e: 0, rest: (kind * 0.618 % 1) * 9, pass: null, foe: null, face: null, ready: false }); };
    const queue = [];
    for (const [k, list] of teams) {
      const team = Number(k.split(' ')[0]), type = k.split(' ')[1]; if (!laid) { for (const u of list) queue.push([team, type, [u], 1]); continue; }
      for (const b of bands) if (b.laid && b.team === team && b.type === type) for (let i = 0; i < b.at.length && list.length; i++) if (!b.who.has(i)) b.who.set(i, list.shift().id);
      const all = fight.units.filter((u) => g.P(u.owner).team === team).length, size = groupSize(all), parts = Math.ceil(list.length / size);
      for (let i = 0, at = 0; i < parts; i++) { const n = Math.ceil((list.length - at) / (parts - i)); queue.push([team, type, list.slice(at, at + n), n, i / parts]); at += n; }
    }
    if (laid) queue.sort((a, b) => a[4] - b[4]);   // the types mixed from the front to the back
    for (const q of queue) add(...q);
    // room for the new ones: each side has its part of the space round the middle, a fight with a big one in the middle all round it
    const big = fight.m || fight.ms, sides = big ? 1 : Math.max(2, lines.size), wide = Math.max(0, ...bands.map((b) => b.r));
    for (const b of bands) if (b.laid && b.face == null) {
      const line = lines.get(b.team).a, near = big ? (fight.m ? SPACE.monster * 0.62 : SPACE.ms * 0.8) + 6 : 12 + wide * (sides > 2 ? 0.9 : 0.5);
      b.base.copy(findRoom({ out: line + Math.PI, half: big ? Math.PI * (lines.size > 1 ? 0.45 : 0.7) : Math.PI / sides * 0.9, near, r: b.r, taken: bands.filter((o) => o !== b && o.laid && o.face != null).map((o) => ({ x: o.base.x, y: o.base.y, z: o.base.z, r: o.r })), turn: b.id % 7 }));
      b.face = big ? Math.atan2(-b.base.z, -b.base.x) : line;
    }
  }
  const bandOf = new Map();   // fleet id -> [group, place], made anew each frame
  // the enemy group a group flies at: its own one, the nearest that few others fly at, kept until that one is gone
  function rival(b) {
    const mine = b.lead.owner, foes = bands.filter((o) => g.hostile(o.lead.owner, mine)); if (!foes.length) return null; const had = foes.find((o) => o.id === b.foe); if (had) return had;
    const n = new Map(); for (const o of bands) if (o !== b && o.foe != null) n.set(o.foe, (n.get(o.foe) ?? 0) + 1);
    let best = null, least = 1e9; for (const o of foes) { const d = o.base.distanceTo(b.base) + (b.laid ? 40 : 14) * (n.get(o.id) ?? 0); if (d < least) { least = d; best = o; } }
    b.foe = best?.id ?? null; return best;
  }
  const leave = (b, foe, line, home, big) => {   // off on a pass
    const P = PASS[b.type]; if (b.type === 'dart') line.dash++; else line.out++; b.pass = { u: 0, foe: foe?.id ?? null, to: V(), s: P.s * Math.max(1, (foe?.base ?? mid.set(0, 0, 0)).distanceTo(b.base) / 45) * (1 + b.r / 90), lift: (b.id % 2 ? 1 : -1) * (big ? 7 : 3.2 + b.r * 0.12), off: b.laid && foe ? (b.r + foe.r) * 0.35 : 0 };
    if (foe) b.pass.to.copy(foe.base); for (const id of b.who.values()) { const s = seen.get(id); if (s) s.burn = 1; }
  };
  const turnedBy = (v, a, to) => { const c = Math.cos(a), s = Math.sin(a), x = v.x * c - v.z * s, z = v.x * s + v.z * c; return to.set(x, v.y, z); };   // the way angles on the map go
  function moveBand(b, fight, dt) {   // moves b.pos and b.a, the middle of a group and the way it faces
    const f = b.lead, big = fight.m || fight.ms, aim = [...b.who.values()].some((id) => g.F(id).retreat <= 0) ? aimOf(fight, f) : null, P = PASS[b.type], line = lines.get(b.team), face = (b.face ?? line?.a ?? 0) + turned;
    if (!b.laid) { const q = seen.get(f.id); if (q) b.base.lerp(spot(f.x, f.y, q.y, t1).applyAxisAngle(UP, turned), b.ready ? 1 - Math.exp(-dt * 5) : 1); }   // b.base is kept as on the map, not turned
    const home = turnedBy(b.base, turned, t1); b.e += ((aim ? 1 : 0) - b.e) * (1 - Math.exp(-dt * 0.9));
    if (b.laid) { const w = T * 0.16 * P.roam + b.id * 2.4; home.x += Math.cos(w) * 3.5; home.z += Math.sin(w) * 3.5; home.y += Math.sin(w * 0.7) * 1.8; }   // it never stands quite still
    if (big && b.e > 0.01 && !b.laid) { const r = Math.hypot(home.x, home.z), least = (fight.m ? SPACE.monster * 0.62 : SPACE.ms * 0.8) + 2; if (r > 0.1 && r < least) { const k = 1 + (least / r - 1) * b.e; home.x *= k; home.z *= k; } }   // not inside the big one
    const look = face - Math.PI / 2 + P.turn; let want = b.laid ? look : Math.atan2(f.hy, f.hx) + turned, on = 0;   // the battle turns, so forward is across the line to the enemy
    if (aim && !b.pass && line) {
      b.rest -= dt;
      if (b.rest <= 0 && (b.type === 'dart' ? line.dash < Math.max(1, Math.round(line.fast * DASH)) : line.out < Math.max(1, Math.round((line.n - line.fast) * OUT)))) {
        const foe = aim.f ? rival(b) : null; leave(b, foe, line, home, big);
        if (b.laid && foe && !foe.pass && b.id % 3 && foe.lead) { foe.foe = b.id; leave(foe, b, lines.get(foe.team), home, big); foe.pass.u = -0.03; }   // that one comes to meet it
      }
    }
    if (b.pass) {
      const q = b.pass; q.u += dt / q.s; const foe = q.foe != null ? bands.find((o) => o.id === q.foe) : null; if (foe) q.to.copy(foe.base);
      if (q.u >= 1) { b.pass = null; b.rest = P.rest[0] + Math.random() * Math.min(P.rest[1], line?.n ?? 1); }
      else if (q.u > 0) {
        const a = q.u * Math.PI * 2 - Math.sin(q.u * Math.PI * 4) * 0.5 * P.dash, deep = big && !foe && q.foe == null ? 0.3 : P.deep, d = turnedBy(q.to, turned, t2).sub(home), l = Math.max(1, Math.hypot(d.x, d.z)); sideV.set(d.z / l, 0, -d.x / l); d.multiplyScalar(Math.max(0.3, 1 - q.off / l));
        home.addScaledVector(d, (0.5 - 0.5 * Math.cos(a)) * deep).addScaledVector(sideV, Math.sin(a) * (3 + l * 0.36)); home.y += Math.sin(a / 2) ** 2 * q.lift; if (P.dash && q.u < 0.42) for (const id of b.who.values()) { const s = seen.get(id); if (s && s.burn > 0) s.burn = Math.max(s.burn, 0.75); }   // its engines stay full until it is there
        on = Math.min(1, Math.sin(q.u * Math.PI) * 1.8); on *= on * (3 - 2 * on);
      }
    }
    if (!b.ready) { b.pos.copy(home); b.was0.copy(home); b.a = want; b.ready = true; }
    b.pos.lerp(home, 1 - Math.exp(-dt * (P.dash && b.pass ? 5 : b.pass || b.e > 0.05 ? 3 : 5)));
    b.tight = (b.tight ?? 1) + ((b.pass?.u > 0 && b.pass.u < 0.85 ? P.tight : 1) - (b.tight ?? 1)) * (1 - Math.exp(-dt * 1.6));
    if (dt > 0) b.way.lerp(t2.subVectors(b.pos, b.was0).divideScalar(dt), 1 - Math.exp(-dt * 3)); b.was0.copy(b.pos);
    if (b.e > 0.05 || b.pass) { const v = Math.hypot(b.way.x, b.way.z), k = Math.min(1, v / 3) * on, x = Math.cos(look) * (1 - k) + (v ? b.way.x / v : 0) * k, z = Math.sin(look) * (1 - k) + (v ? b.way.z / v : 0) * k; want = Math.atan2(z, x); }
    turnTo(b, want, dt, P.rad / (1 + b.r * (b.laid ? 0.02 : 0)), P);
  }
  function turnTo(s, want, dt, most, { lean = 0.7, dash = 0 } = PASS.lance) {
    const was = s.a; s.a += Math.max(-most * dt, Math.min(most * dt, Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a)) * (1 - Math.exp(-dt * (dash ? 3 : 1.7)))));
    if (dt > 0) s.bank += (Math.max(-lean, Math.min(lean, -(s.a - was) / dt * 0.9)) - s.bank) * (1 - Math.exp(-dt * 3));
  }
  function moveBands(fight, dt) {
    gather(fight); bandOf.clear(); for (const b of bands) { b.lead = g.F(b.who.values().next().value); for (const [i, id] of b.who) bandOf.set(id, [b, b.at[i]]); }
    for (const b of bands) if (fight) moveBand(b, fight, dt);
  }
  // a fleet flies to its place in its group, or, not in the fight, where it is on the map
  function follow(f, s, dt) {
    const [b, at] = bandOf.get(f.id) ?? [];
    if (!b) { s.pass = null; s.pos.lerp(s.base, 1 - Math.exp(-dt * 5)); if (dt > 0) s.way.lerp(t2.subVectors(s.pos, s.was0).divideScalar(dt), 1 - Math.exp(-dt * 3)); s.was0.copy(s.pos); turnTo(s, Math.atan2(f.hy, f.hx) + turned, dt, TURN); return; }
    turnedBy(at, b.a, t1).multiplyScalar(b.tight ?? 1).add(b.pos); if (s.fresh) s.pos.copy(t1);
    const far = t2.subVectors(t1, s.pos).length(), go = Math.min(far * (1 - Math.exp(-dt * 8)), (b.type === 'dart' ? 75 : 45) * dt); if (far > 1e-6) s.pos.addScaledVector(t2, go / far);   // from the map to its place it flies, it doesn't jump
    s.way.copy(b.way); s.was0.copy(s.pos); s.pass = b.pass; turnTo(s, b.a, dt, PASS[b.type].rad * 1.5, PASS[b.type]); if (b.at.length === 1 || s.fresh) { s.a = b.a; s.bank = b.bank; }
    turnedBy(at, (b.face ?? 0) - Math.PI / 2, s.base).add(b.base); turnedBy(s.base, turned, s.base);
  }
  function flash(s, c, f) {
    const p = e3.copy(f.flag && s.used !== undefined ? s.flag : s.pos); if (!p.lengthSq()) p.copy(s.pos); dot(p, zero, c, 0.3, 5, 0, 0.8); dot(p, zero, WHITE, 0.16, 2.6);
    const cos = Math.cos(s.a), sin = Math.sin(s.a); for (let i = 0; i < 30; i++) { const w = i / 30 * Math.PI * 2; dot(p, V(-sin * Math.cos(w) - cos * 0.5, Math.sin(w), cos * Math.cos(w) - sin * 0.5).multiplyScalar(13), c, 0.6, 0.24, 2.4, 1.2); }
  }
  // whom a fleet shoots at: kept for AIM_S or until that one is gone, each fleet turning at its own moment (choice)
  const aims = new Map(), AIM_S = 2.5; let inFight = new Set();
  function aimOf(fight, f) { const turn = Math.floor(T / AIM_S + f.id * 0.37); let q = aims.get(f.id); if (!q || q.turn !== turn || !q.aim?.f || q.aim.f.ships <= 0 || !inFight.has(q.aim.f)) aims.set(f.id, q = { turn, aim: shotAt(g, fight, f, turn) }); return q.aim; }
  // In a big fight a group shoots at the group it flies against (choice): the game lets a whole side shoot at one fleet, right through the battle
  function targetOf3(f, aim) {
    const b = bandOf.get(f.id)?.[0]; if (!aim?.f || !b?.laid) return aim; const foe = rival(b); if (!foe) return aim;
    const all = [...foe.who.values()]; return all.includes(aim.f.id) ? aim : { f: g.F(all[f.id % all.length]) };
  }
  function fleet(f, fight, dt, lod) { const back = drawFleet(f, fight, dt, lod); if (back) back.pos.sub(back.late); }   // it was drawn where it jumps in from; its place is where it was
  function drawFleet(f, fight, dt, lod) {
    const inIt = inFight.has(f), c = extra.jammed(colOf(f), f.jamUntil ?? 0, g.T), pick = wingOf(f), n = Math.min(f.ships, g.capOf(f.type)), col = TEAMS[g.P(f.owner).team].color;
    let s = seen.get(f.id);
    if (!s) seen.set(f.id, s = { pos: spot(f.x, f.y, heightOf(f, fight)), y: heightOf(f, fight), base: spot(f.x, f.y, heightOf(f, fight)), was0: spot(f.x, f.y, heightOf(f, fight)), way: V(), e: 0, fresh: T - opened < 0.5 || !!f.leap, leap: !!f.leap, pass: null, hi: [], bank: 0, big: 1, a: Math.atan2(f.hy, f.hx), at: [], v: [], ships: f.ships, t: Math.random(), was: false, flag: V(), lost: 0, tail: [], trail: 0, spin: [], push: [], burn: 0 });
    s.heat = (s.heat ?? 0) * Math.exp(-dt * 0.35);   // how much it loses just now: the camera likes it (fight-camera.js)
    s.fled = f.retreat > 0;   // on its way out by order
    if (inIt !== s.was) { s.was = inIt; if (inIt) s.y = heightOf(f, fight); }
    if (!bandOf.has(f.id)) s.base.lerp(spot(f.x, f.y, s.y, t1), 1 - Math.exp(-dt * 5)); s.used = T; s.c = colOf(f); s.f = f;
    let aim = inIt && f.retreat <= 0 ? targetOf3(f, aimOf(fight, f)) : null, eff = inIt ? effectNow(f, g.T) : effectAt(f.type, 0);
    preyOf(s, aim, dt); follow(f, s, dt); s.fresh = false; const cos = Math.cos(s.a), sin = Math.sin(s.a), late = extra.behind(s, f.id, leads.has(f.id) && !!whole(teamOf(f))), back = late ? s : null; if (late) { aim = null; s.pos.add((s.late ??= V()).set(-cos * late, 0, -sin * late)); }
    // ships the game took since the last frame blow up where they were
    for (let k = 0; f.ships < s.ships && k < 6; k++, s.ships--) { const p = s.at[s.ships - 1] ?? s.at.at(-1) ?? s.pos; boom(p, 0.85 * big(f.type), c); s.heat = (s.heat ?? 0) + 1; extra.lost(p, s.v[s.ships - 1] ?? s.way, s.c); wreck(p, s.v[s.ships - 1] ?? s.way, SPACE.ship * big(f.type)); }
    // it leaves the line for a pass: its engines full for a moment, and a flash and a ring where there is room for it
    crowd = crowdAt(s.pos); if (s.burn === 1 && dt > 0 && crowd < 0.35) flash(s, c, f); s.burn = Math.max(0, s.burn - dt / 1.3);
    const boost = s.burn + (g.T < f.boostUntil && !inIt ? 1 : 0), small = LEN[f.type] * big(f.type), crew = s.crew = crewOf(f, col, pick), mark = (s.trail -= dt) <= 0, hurt = inIt ? Math.min(1, (f.dmg ?? 0) / TYPES[f.type].hp * g.size[f.type]) : 0;
    if (mark) s.trail = 0.075 + 0.045 * crowd;
    const px = small * scale.value / Math.max(1, cam.position.distanceTo(s.pos)); ball.center.copy(s.pos); const out = !frustum.intersectsSphere(ball), piece = !s.fresh && (out || px < FAR.piece * (s.piece ? 1.15 : 1)); s.piece = piece;
    s.ships = f.ships; s.tail.length = s.spin.length = s.push.length = Math.min(s.at.length, n); s.hi.length = s.at.length = Math.min(s.at.length, n); s.v.length = s.at.length;
    const hidden = piece && asOne(f, s, n, crew, lod, px, out, cos, sin, boost, c), xy = placesOf(f.type, n); if (piece && !hidden && mark && hurt > 0.25 && n) fx.smoke(s.at[n - 1], zero, small * (0.25 + 0.3 * hurt), 0.9 + hurt, hurt);
    sideV.set(-sin, 0, cos);
    for (let i = 0; i < n && !piece; i++) {
      const { k: model, len } = crew.kinds[crew.who[i % crew.who.length]], lx = xy[i * 2], ly = xy[i * 2 + 1], k = SPACE.form * crew.wide, spin = f.type === 'ward' ? T * 0.05 : 0, fx0 = lx * Math.cos(spin) - ly * Math.sin(spin), fy0 = lx * Math.sin(spin) + ly * Math.cos(spin);
      const want = V(s.pos.x + (fx0 * cos - fy0 * sin) * k, s.pos.y + Math.sin(T * 0.7 + i * 1.9) * 0.22 + ((i * 7) % 5 - 2) * 0.22, s.pos.z + (fx0 * sin + fy0 * cos) * k);
      dirV.set(cos, 0, sin); const roll = Math.sin(T * 0.6 + i) * 0.05 + s.bank;   // all of a fleet the same way, leaning into its turn
      const p = s.at[i] ??= want.clone(); p.lerp(want, 1 - Math.exp(-dt * 9));
      const v = s.v[i] ??= dirV.clone(), vx = v.x, vz = v.z; v.lerp(dirV, 1 - Math.exp(-dt * 9)); if (v.lengthSq() < 0.01) v.copy(dirV); v.normalize();
      // how fast it goes and how hard it turns
      const speed = dt > 0 ? t2.subVectors(p, t3b.copy(s.last?.[i] ?? p)).length() / dt : 0; (s.last ??= [])[i] = (s.last[i] ?? V()).copy(p);
      if (dt > 0) { s.push[i] = (s.push[i] ?? 0) + (Math.min(1, 0.2 + speed / 15) + boost - (s.push[i] ?? 0)) * (1 - Math.exp(-dt * 6)); s.spin[i] = (s.spin[i] ?? 0) + ((vx * v.z - vz * v.x) / dt - (s.spin[i] ?? 0)) * (1 - Math.exp(-dt * 8)); }
      const near = lod && len * scale.value / Math.max(1, cam.position.distanceTo(p)), look = finer(model, near > 150 ? 0 : near > 70 ? Math.min(1, lod) : lod, p, len, s.hi[i], (q) => { s.hi[i] = q; }); put(model, look, p, v, roll, len, c, len === ESCORT ? 0.15 : 0.38);
      engines(model, look, p, v, len, s.push[i] ?? 0, c); thrusters(p, v, len, s.spin[i] ?? 0);
      if (mark) {   // its light streak; the one that is hit now smokes until it goes
        const was = s.tail[i] ??= p.clone(), far = was.distanceTo(p); if (far > 0.12 && far < 9 && ((f.type === 'dart' && s.pass) || crowd < 0.3)) fx.streak(was, p, C.copy(c).multiplyScalar(1 - 0.55 * crowd), f.type === 'dart' ? 0.075 : 0.05, f.type === 'dart' ? 0.95 - 0.35 * crowd : 0.45, 0.075); was.copy(p);
        if (i === n - 1 && hurt > 0.25) { fx.smoke(p, zero, small * (0.25 + 0.3 * hurt), 0.9 + hurt, hurt); if (hurt > 0.6) dot(p, V(rnd(3), rnd(3), rnd(3)), GOLD, 0.35, 0.16, 1, 1.4); }
      }
    }
    // the flagship, bigger, behind or in the middle of them
    const lead = f.flag && leads.has(f.id) && whole(teamOf(f)), fl = lead ? SPACE.lead : SPACE.flag, [flx] = FLAG_AT[f.type], fo = lead ? (flx ? -6 : 0) : (flx ? flx - 6 - behind(f.type) : 0) * SPACE.form * crew.wide; dirV.set(cos, 0, sin);
    s.flag.set(s.pos.x + cos * fo, s.pos.y + (lead ? 3.2 : 0.9) + Math.sin(T * 0.5 + f.id) * 0.25, s.pos.z + sin * fo);
    const boss = lead ? shipOf(col, fleetOf(f.owner)) : f.flag ? flagshipOf(col, f.flag, pick) : -1, bpx = fl * scale.value / Math.max(1, cam.position.distanceTo(s.flag)), bl = state.crowded || lead ? (bpx < 60 ? 2 : bpx < 150 ? 1 : 0) : 0;   // over 1,200 ships also the far flagships are light
    if (f.flag && hidden) state.ships++;   // it is there, under its arrow or beside the picture
    if (f.flag && !hidden) put(boss, finer(boss, bl, s.flag, fl, s.hiFlag, (q) => { s.hiFlag = q; }, true), s.flag, dirV, Math.sin(T * 0.5 + f.id) * 0.05 + s.bank * 0.7, fl, c, lead ? 0 : 0.15);
    if (f.flag && !hidden) { const go = Math.min(1, Math.hypot(s.way.x, s.way.z) / 14) + boost * 0.8; engines(boss, 0, s.flag, dirV, fl, go, c); if (mark) { const was = s.wake ??= s.flag.clone(), far = was.distanceTo(s.flag); if (far > 0.1 && far < 9) fx.streak(was, s.flag, c, 0.13, 0.9, 0.075); was.copy(s.flag); } }
    if (f.retreat > 0 && Math.random() < dt * 40) dot(t1.copy(s.pos).add(V(rnd(4), rnd(3), rnd(4))), V(0, 6, 0), WHITE, 0.6, 0.25);
    if (g.T < g.P(f.owner).fortifyUntil && f.state !== 'home') place(shellMesh, s.pos, dirV, ...[1, 0.62, 1].map((k) => (10 + n * 0.7 + 12) * SPACE.form * big(f.type) * k), GOLD, 0.5 + 0.12 * Math.sin(T * 3));   // Fortify: a golden shell
    s.boss = boss; s.bossLen = fl; if (inIt && !hidden && px > 5) extra.power(f, s, { c: s.c, n, dt, on: eff.on, aim: aim ? aimSpot(aim) : null, other: () => secondOf(f, aim), flag: Object.keys(POWERS).find((q) => hasFlag(f, q, g.T)) });
    if (!aim) { s.beams = null; s.shell = null; return back; }
    if (f.flag && (s.big -= dt) <= 0) { s.big = 1.1 + Math.random() * 0.8; for (let i = 0; i < 3; i++) fire(t1.copy(s.flag).addScaledVector(sideV.set(-sin, 0, cos), (i - 1) * 0.9), aim, c, { speed: 52, w: 0.2, len: 2.4, hit: 1.5, trail: true }); extra.sound.play('cannon', s.flag); }   // its flagship's guns
    // what it shoots, when its effect says so
    s.t -= dt;
    const any = () => s.at[Math.floor(Math.random() * s.at.length)] ?? s.pos, few = Math.max(1, Math.round(n / 5));
    if (f.type === 'dart') { if (s.t <= 0) { s.t = 0.42 * (1 + 1.2 * crowd); for (let i = 0; i < few; i++) fire(any(), aim, c, { bow: 0.22, dur: 0.7 + Math.random() * 0.4, trail: true, w: 0.09, len: 0.7 }); extra.sound.play('shot', s.pos); } if (Math.random() < dt * 8 * (1 - 0.6 * crowd)) fire(any(), aim, GOLD, { speed: 90, w: 0.045, len: 1.8, hit: 0.3 }); }
    else if (f.type === 'lance') {   // they load, then a volley of beams
      if (!eff.on) { s.beams = null; s.sang = false; for (let i = 0; i < n; i += 4) if (Math.random() < dt * 30 * (1 - 0.92 * crowd)) { const p = t1.copy(s.at[i]).addScaledVector(s.v[i], 0.9), o = V(rnd(), rnd(), rnd()).normalize(); dot(p.clone().addScaledVector(o, 0.9 * eff.k + 0.2), o.multiplyScalar(-2.4), c, 0.35, 0.16 + 0.2 * eff.k); } if (eff.k < 0.5) s.wound = false; else if (eff.k > CHARGE && !s.wound) { s.wound = true; extra.sound.play('charge', s.pos); } }
      else { if (!s.sang) { s.sang = true; extra.sound.play('beam', s.pos); } if (!s.beams) { s.beams = Array.from({ length: Math.max(1, Math.round(n / 3)) }, (_, i) => ({ i: i * 3, to: pointOn(aim) })).filter((b) => b.to && s.at[b.i]); if (held.beams + s.beams.length * 2 > BEAMS) s.beams = []; held.beams += s.beams.length * 2; }   // a volley is there from its first to its last moment, or not at all
        const k = Math.sin(Math.min(1, eff.k) * Math.PI) * (0.8 + 0.2 * Math.sin(T * 60));
        for (const b of s.beams) { const p = s.at[b.i]; if (!p) continue; const to = b.to(); state.beams++; dirV.copy(to).sub(p); const l = dirV.length(), m = t1.copy(p).addScaledVector(dirV, 0.5); place(beamMesh, m, dirV, 0.05, 0.05, l, WHITE, k); place(beamMesh, m, dirV, 0.17, 0.17, l, c, k * 0.55); if (Math.random() < dt * 14) { spark(to, c, 0.7); extra.hit(to, p, c, 1.15); } } }
    } else {
      if (s.t <= 0) { s.t = 0.16 * (1 + 1.2 * crowd); fire(any(), aim, c, { speed: 55, w: 0.08, len: 1.1 }); extra.sound.play('shot', s.pos); }
      if (!eff.on) s.shell = null; else if (s.shell == null) { s.shell = held.shells < SHELLS; if (s.shell) held.shells++; }
      if (s.shell) place(shellMesh, s.pos, dirV, ...[1, 0.62, 1].map((k) => (10 + n * 0.7 + 9) * SPACE.form * big(f.type) * k), c, Math.sin(eff.k * Math.PI) * 0.9);
    }
    return back;
  }
  // Beams and shells have room for a few fleets of a big battle. Who has one keeps it until it is over: handed out anew each frame, by who
  // is nearest, they went on and off as the camera moved
  const held = { beams: 0, shells: 0 };
  const CHARGE = 1 - 1.25 / 2.7;   // a Lance loads for 2.7 s (rules.js effectAt), its charge-up sounds for the last 1.25
  const POWERS = { guard: 1, shift: 1, pierce: 1, jam: 1, burst: 1 }, aimSpot = (q) => (q.f ? seen.get(q.f.id)?.pos ?? null : middle0);
  // the second enemy a Burster's hit jumps on to: the nearest other one to its target (the rules take the biggest; a choice, so it is seen)
  function secondOf(f, aim) { const at = aimSpot(aim); if (!aim.f || !at) return null; const mine = teamOf(f); let best = null, least = 40; for (const [id, s] of seen) { if (id === aim.f.id || teamOf(s.f) === mine || !inFight.has(s.f)) continue; const d = s.pos.distanceTo(at); if (d < least) { least = d; best = s.pos; } } return best; }

  // ---------- the big ones: the mothership of a siege, the monster ----------
  function mothership(p, fight, dt) {
    const c = COL[p.team]; msSeen ??= { t: 0, down: p.defeated }; if (p.defeated && !msSeen.down) { msSeen.down = true; for (let i = 0; i < 5; i++) boom(V(rnd(7), rnd(2), rnd(7)), 3, c, 30); }
    const a = 0.5 + T * 0.02, at = V(0, Math.sin(T * 0.3) * 0.4, 0);
    put(shipOf(TEAMS[p.team].color, fleetOf(p.id)), 0, at, V(Math.cos(a), 0, Math.sin(a)), Math.sin(T * 0.25) * 0.04, SPACE.ms, p.defeated ? C.set(0.25, 0.22, 0.25) : c, p.defeated ? 0.6 : 0);
    const hurt = 1 - p.hull / RULES.hull; if (Math.random() < dt * 30 * hurt) dot(V(rnd(6), rnd(2), rnd(6)), V(rnd(), 3, rnd()), FIRE, 1.1, 1.6, 0, 0.5);
    const aim = fight && !p.defeated ? shotAt(g, fight, p, Math.floor(T / AIM_S)) : null; if (!aim) return;
    if ((msSeen.t -= dt) <= 0) { msSeen.t = 0.09; const w = T * 3, r = SPACE.ms * 0.32; fire(V(Math.cos(w) * r, 1.4, Math.sin(w) * r), aim, GOLD, { speed: 80, w: 0.09, len: 2.2 }); }
  }
  const PHASE = { t: 0 };
  function beast(m, fight, dt) {
    const c = C2.set(MONSTER_COLOUR[m.kind]), k = beastModel(m.kind), gone = dead ? Math.min(1, (T - dead) / 1.6) : 0, B = bendOf.get(m.kind).value; if (gone >= 1) return;
    PHASE.t += dt * BEASTS[m.kind].speed * (m.rage ? 1.7 : 1.15); B.y = PHASE.t; B.w = 0;
    const aim = fight?.units.length ? fight.units.reduce((a, b) => (g.worth(b) > g.worth(a) ? b : a)) : null, prey = aim && seen.get(aim.id);   // it goes for the biggest (rules.js monsters())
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
  let reach = 0;   // how far from the middle the groups are
  const all = []; let allAt = '';
  function fleetsNow() {   // each fleet in the view, for the camera; once a frame, a big battle has over a thousand
    const key = `${T} ${seen.size} ${opened}`; if (key === allAt) return all; allAt = key; 
    all.length = 0; for (const [fid, s] of seen) { const b = bandOf.get(fid)?.[0]; all.push({ fid, pos: s.pos, a: s.a, way: s.way, team: g.P(s.f.owner).team, group: b?.id ?? null, heat: s.heat ?? 0, flag: s.f.flag || null, beams: s.f.type === 'lance', lead: leads.has(fid) && whole(teamOf(s.f)), target: s.prey ? preyAt(s.prey) : null }); }
    return all;
  }
  const middle0 = V(), preyAt = (q) => (q.fid == null ? middle0 : seen.get(q.fid)?.pos ?? null);
  // Whom a fleet shoots at, for the camera (Phex, 2026-12-26: "the camera should also show the target of the fleet"). The rules change
  // it often: the camera stays with one until that is gone, or for 3 s no longer the one
  function preyOf(s, aim, dt) {
    const fid = aim?.f ? aim.f.id : aim ? null : undefined, had = s.prey; if (had && (had.fid === fid)) { had.t = 0; return; }
    if (had && preyAt(had) && (had.t += dt) < 3) return; s.prey = fid === undefined ? null : { fid, t: 0 };
  }
  const camera = createFightCamera({ cam, size: () => stage, world: {
    // the middle of the fleets, by their places in the line: it stays calm while fast ones dash about; with a big one in the middle only a part of the way
    middle(to) { to.set(0, 0, 0); if (seen.size) { for (const s of seen.values()) to.add(s.base); to.multiplyScalar((monster.m || f3.siege ? 0.4 : 0.85) / seen.size); } return to; },
    fleets: fleetsNow, groups: () => bands.filter((b) => b.ready).map((b) => ({ id: b.id, pos: b.pos, a: b.a, r: b.r, out: !!b.pass && b.pass.u > 0.02 && b.pass.u < 0.6, fid: b.lead?.id ?? null })),
    big: () => (monster?.m ? SPACE.monster : f3.siege ? SPACE.ms : 0), reach: () => reach, falls: () => extra.falls,
  } });
  const view = camera.view;
  // From straight above ships are small and their colours faint: each fleet has an arrow in its side's colour under it, the way it
  // flies (Phex: "also flat surface view"). As large on the screen when you are far away; close up it gives way to the ships
  const ARROWS = 1500, arrowGeo = new THREE.BufferGeometry(); arrowGeo.setAttribute('position', new THREE.Float32BufferAttribute([1, 0, 0, -0.75, 0, 0.72, -0.38, 0, 0, 1, 0, 0, -0.38, 0, 0, -0.75, 0, -0.72], 3));
  const arrows = new THREE.InstancedMesh(arrowGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), ARROWS); arrows.count = 0; arrows.frustumCulled = false; arrows.renderOrder = -1; scene.add(arrows);
  const arrowAt = new THREE.Matrix4(), arrowTurn = new THREE.Quaternion(), arrowSize = V();
  function drawArrows(dt) {
    above += ((camera.flat ? 1 : 0) - above) * (1 - Math.exp(-dt * 5)); arrows.count = 0; arrows.visible = above > 0.02; if (!arrows.visible) return;
    const far = cam.position.y - camera.look.y, px = scale.value / Math.max(1, far) / stage.pixels, size = Math.max(2.6, 7 / px); arrows.material.opacity = 0.75 * above * Math.max(0.2, Math.min(1, (34 - px) / 16));
    for (const [fid, s] of seen) { if (arrows.count >= ARROWS) break; const big = fid === camera.fid ? 1.5 : 1; arrowAt.compose(t1.copy(s.pos).setY(s.pos.y - 1.6), arrowTurn.setFromAxisAngle(UP, -s.a), arrowSize.setScalar(size * big)); arrows.setMatrixAt(arrows.count, arrowAt); arrows.setColorAt(arrows.count++, colOf(s.f)); }
    arrows.instanceMatrix.needsUpdate = true; if (arrows.instanceColor) arrows.instanceColor.needsUpdate = true;
  }

  // ---------- a battle is won: the winners fly past, up to the hero (fight-victory.js) ----------
  const REST = 1.7, FADE = 0.25;   // seconds: the last explosions first, then the picture goes over
  let party = null;   // { at: the clock when it was won, who, on: they fly, colour, back: how the light was }
  const victory = createVictory({ cam, view, still: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, sun: () => extra.sunAt ?? sun.position,
    put: (k, at, dir, roll, len, wash, fine) => put(k, fine && k >= 0 && highShip(k) ? 'h0' : fine ? 0 : 1, at, dir, roll, len, party.colour, wash), engines: (k, at, dir, len, push) => engines(k, 0, at, dir, len, push, party.colour),
    streak: (a, b, w, life) => fx.streak(a, b, party.colour, w, life, 0.075), dust: (p) => dot(p, zero, JET, 2.2, 0.16, 0, 0.5),
    best: () => { const w = stage.width || 1, h = stage.height || 1, y = Math.tan(cam.fov * Math.PI / 360) * lens.s; return { x: y * (free ? free.w : w) / h, y: y * (free ? free.h : h) / h }; } });
  function winners({ hero, fleets }) {
    const h = g.F(hero), col = TEAMS[teamOf(h)].color, all = fleets.filter((id) => id !== hero).map((id) => g.F(id)).sort((a, b) => g.worth(b) - g.worth(a)), squad = (f, most) => ({ k: fleetShipOf(col, f.type, wingOf(f)), len: LEN[f.type] * big(f.type), n: Math.min(most, f.ships) }), flag = (f) => flagshipOf(col, f.flag ?? FLAG_IDS[0], wingOf(f));
    const k = flag(h), geo = modelOf(k, 0).geo; if (!geo.boundingBox) geo.computeBoundingBox(); const size = geo.boundingBox.getSize(new THREE.Vector3());
    return { hero: k, box: [size.x / size.z, size.y / size.z], ships: squad(h, 8), ms: whole(teamOf(h)) ? shipOf(col, fleetOf(h.owner)) : null, flags: all.slice(0, FLY.flags).map(flag), squads: all.slice(0, FLY.squads).map((f) => squad(f, FLY.squad)) };
  }
  function calm() { if (!party) return; if (party.back) { sun.intensity = party.back.sun; hemi.intensity = party.back.hemi; rim.intensity = party.back.rim; rim.color.copy(party.back.colour); } canvas.style.transition = canvas.style.opacity = ''; party = null; }
  function fly(dt) {   // true: they fly, and this frame is theirs
    if (!party) return false; const t = T - party.at; if (t < REST) { if (t > REST - FADE) { canvas.style.transition = `opacity ${FADE}s`; canvas.style.opacity = 0; } return false; }
    if (!party.on) { party.on = true; party.back = { sun: sun.intensity, hemi: hemi.intensity, rim: rim.intensity, colour: rim.color.clone() }; bolts = []; D.aT.fill(0); fresh = DOTS; fx.clear(); extra.clear(); victory.start(party.who); canvas.style.opacity = 1; }
    crowd = whole0 = here = 0; aimLens(1 - Math.exp(-dt * 3)); extra.frame(dt); victory.frame(dt, T);
    // the sun is behind them as they come; beside the hero the light is the camera's, and its edges shine in the side's colour
    const k = victory.key, s = extra.sunAt ?? sun.position; e1.copy(s).setY(0.35).normalize(); e2.subVectors(cam.position, victory.hero).setY(0).normalize().add(e3.set(0, 0.9, 0)).normalize(); sun.position.copy(e1).lerp(e2, k).multiplyScalar(100); rim.position.copy(e2).lerp(e1, k).setY(0.3).multiplyScalar(100);
    sun.intensity = 4.2; hemi.intensity = 2.5; rim.intensity = 2.6 + 2.4 * k; rim.color.copy(party.colour); extra.sound.hum(0.5); return true;
  }
  function finish() {   // all that was drawn this frame goes to the card
    for (const q of models.values()) if (q.mesh) { q.mesh.count = q.n; q.mesh.instanceMatrix.needsUpdate = true; q.mesh.geometry.attributes.aTint.needsUpdate = true; }
    for (const m of [boltMesh, beamMesh, shellMesh]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    send(); fx.send(); extra.send();
  }
  const f3 = {
    get victory() { return party?.on ? victory : null; },
    stage, state, view, camera, SPACE, fx, extra,
    show(game, fight, who) {
      calm();
      g = game; me = who; centre = { x: fight.x, y: fight.y }; seen = new Map(); bolts = []; over = dead = 0; won = msSeen = null; monster = { m: fight.m, dir: V(0, 0, 1), t: 1, burst: 0, gap: 0 };
      if (fight.m) monster.kind = fight.m.kind; f3.siege = fight.ms;
      D.aT.fill(0); fresh = DOTS; fx.clear(); lines.clear(); leads.clear(); turnOf.clear(); { const t = new Set(), n = {}; for (const u of [...fight.units].sort((a, b) => a.id - b.id)) { const k = g.P(u.owner).team; turnOf.set(u.id, n[k] = (n[k] ?? -1) + 1); if (!t.has(k)) { t.add(k); leads.add(u.id); } } } turned = spin = 0; ranked = []; bands = []; made = 0; opened = T; lineUp(fight, 0); gather(fight); reach = Math.max(0, ...bands.filter((b) => b.laid).map((b) => Math.hypot(b.base.x, b.base.z) + b.r)); Object.assign(state, { k: 0, shots: 0, booms: 0 });
      // from the side of the line between the two biggest sides, yours on the left; upright from behind yours, which fills the height
      const sides = sidesOf(g, fight), mine = g.P(me).team, first = sides.some((s) => s.team === mine) ? mine : sides[0].team, own = fight.units.filter((f) => g.P(f.owner).team === first);
      let x = 0, y = 0; for (const f of own) { x += f.x - fight.x; y += f.y - fight.y; } if (!own.length) { x = -(fight.units[0].x - fight.x); y = -(fight.units[0].y - fight.y); }
      stage.fit(); f3.within(null); aimLens(1); const a = Math.hypot(x, y) > 1 ? Math.atan2(y, x) : 0;
      camera.start({ yaw: stage.height > stage.width ? a - 0.2 : a - Math.PI / 2 + 0.25, pitch: stage.height > stage.width ? 0.5 : 0.36, want: Math.max(fight.m ? 62 : fight.ms ? 54 : 44, reach ? Math.min(330, reach * 1.15) : Math.max(...fight.units.map((f) => Math.hypot(f.x - fight.x, f.y - fight.y))) * SPACE.unit * 0.95) });
      extra.show({ reach, yaw: view.yaw }); sky();
    },
    frame(dt, fight, gap = 0, eye = null) {   // eye: the battle stands still and only the camera goes on, for so many seconds
      if (!g || stage.lost) return;
      if (fight) { if (over) { over = dead = 0; won = null; } monster.m = fight.m; f3.siege = fight.ms; const k = 1 - Math.exp(-dt * 2.5); centre.x += (fight.x - centre.x) * k; centre.y += (fight.y - centre.y) * k; }   // (online the game can be loaded afresh)
      T += dt; time.value = T; for (const q of models.values()) q.n = 0; fx.begin(); isFine = details(); if (!isFine?.flags && !isFine?.ships) isFine = null; frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); Object.assign(state, { ships: 0, drawn: 0, boxes: 0, beams: 0, high: 0, highFlags: 0 });
      spin += ((fight?.units.length ? ORBIT / Math.max(1, reach / 90) : 0) - spin) * (1 - Math.exp(-dt * 0.8)); turned += spin * dt; lineUp(fight, dt);
      if (fight) calm(); boltMesh.count = beamMesh.count = shellMesh.count = 0; if (fly(dt)) { finish(); stars.position.copy(cam.position); stars.scale.setScalar(cam.far / 2000); arrows.visible = false; stage.draw(); if (gap) stage.judge(gap); return; }
      if (!fight && !over) over = T;
      held.beams = held.shells = 0; for (const s of seen.values()) { if (s.beams) held.beams += s.beams.length * 2; if (s.shell) held.shells++; }
      inFight = new Set(fight?.units); if (!fight) aims.clear(); crews.clear(); aimLens(1 - Math.exp(-dt * 3));
      const near = g.fleets.filter((f) => f.ships > 0 && !g.P(f.owner).away && (inFight.has(f) || (f.state !== 'home' && (over ? seen.has(f.id) : fight && (headed(fight, f) || fight.foes?.includes(f))) && Math.hypot(f.x - centre.x, f.y - centre.y) < SPACE.seen)));
      if (over && !monster.m && !f3.siege && near.length) {   // the open battle is over: the camera goes with who is left, the winners first
        const w = near.filter((f) => g.P(f.owner).team === won), q = (w.length ? w : near).reduce((a, b) => (g.worth(b) > g.worth(a) ? b : a)), k = 1 - Math.exp(-dt * 2.5);
        centre.x += (q.x - centre.x) * k; centre.y += (q.y - centre.y) * k;
      }
      let ships = 0; for (const f of near) ships += f.ships; const lod = ships > 160 ? 2 : ships > 70 && !isFine ? 1 : 0; whole0 = Math.max(0, Math.min(1, (ships - 160) / 740)); state.crowded = ships > 1200;
      if (litBy !== (extra.sunAt ? 1 : 0)) sky();   // switched on or off
      moveBands(fight, dt); extra.frame(dt);
      if (whole0) {   // the nearest first: domes and shells are for them when there are not enough for all
        let by = 0; const far = new Map(); for (const f of near) { const s = seen.get(f.id), d = s ? cam.position.distanceTo(s.pos) : 1e9; far.set(f, d); if (d < BY.far * 0.6) by += f.ships; } near.sort((a, b) => far.get(a) - far.get(b)); here = Math.max(0, Math.min(1, (by - BY.few) / (BY.many - BY.few)));
      } else here = 0;
      state.crowd = whole0; state.here = Math.min(whole0, here); for (const f of near) fleet(f, fight, dt, lod);
      rank();
      if (monster.m) beast({ ...monster.m, kind: monster.kind }, fight, dt); else if (f3.siege) mothership(f3.siege, fight, dt);
      let closest = 1e9; for (const s of seen.values()) closest = Math.min(closest, cam.position.distanceToSquared(s.pos)); extra.sound.hum(seen.size ? 1 / (1 + closest / 900) : 0);
      for (const [id, s] of seen) if (s.used !== T) {   // beaten: it blows up, its flagship goes down; called back or on its way: gone in a streak
        const beaten = s.was && !s.fled && s.crew && (s.f.ships <= 0 || s.f.state === 'home' || s.f.order?.kind === 'home'); if (beaten) doom(s);
        if (beaten && s.f.flag && s.boss >= 0) extra.fall({ k: s.boss, p: s.flag, dir: V(Math.cos(s.a), 0, Math.sin(s.a)), v: s.way, len: s.bossLen, c: s.c, lead: s.bossLen === SPACE.lead });
        if (!beaten) for (const p of s.at) { dot(p, zero, s.c, 0.4, 1); for (let i = 0; i < 4; i++) dot(p, V(s.v[0].x, 0.4, s.v[0].z).multiplyScalar(-30 - i * 16), s.c, 0.45, 0.24, 0, 1.2); }
        seen.delete(id);
      }
      goDown(dt);
      bolts = bolts.filter((b) => {
        b.t += dt; const k = Math.min(1, b.t / b.dur), to = b.to(), p = b.from.clone().lerp(to, k).addScaledVector(b.bow, Math.sin(k * Math.PI));
        if (b.trail && Math.random() > 0.7 * crowdAt(p)) dot(p, zero, b.c, 0.4, b.w * 3.4, 0, 0.8);
        dirV.copy(p).sub(b.last ?? b.from); if (dirV.lengthSq() < 1e-6) dirV.copy(to).sub(b.from); b.last = p; const thin = Math.max(0.3, Math.min(1, cam.position.distanceTo(p) / 48)); place(boltMesh, p, dirV, b.w * thin, b.w * thin, b.len * 0.5, C2.copy(b.c).lerp(WHITE, 0.5 * thin), 1.3);   // right before the camera a fine line, not a white slab
        if (k >= 1) { spark(to, b.c, b.hit); extra.hit(to, b.from, b.c, 0.8 + b.hit * 0.4); } return k < 1;
      });
      state.models = [...models.values()].filter((q) => q.n).length; state.lod = lod; state.kinds = new Set([...models].filter(([key, q]) => key >= 0 && q.n).map(([key]) => Math.floor(key / 8))).size;
      finish(); state.k = Math.min(1, state.k + dt / 1.8); camera.move(eye ?? dt, state.k, eye == null ? spin : 0); stars.position.copy(cam.position); stars.scale.setScalar(cam.far / 2000); drawArrows(dt); stage.draw(); if (gap && state.k >= 1) stage.judge(gap);
    },
    end(kind, team = null, best = null) {   // best: { hero: a fleet's id, fleets: the ids of all that are left }: they fly past, up to the hero
      won = team; calm(); if (best) party = { at: T, on: false, who: winners(best), colour: COL[teamOf(g.F(best.hero))] };
      stage.pixels = sharp;   // a battle too big for the phone took pixels away; who is left is drawn sharp again
      if (kind === 'monster' && !dead) { dead = T; for (let i = 0; i < 9; i++) boom(V(rnd(9), rnd(4), rnd(9)), 1.5 + Math.random() * 3, C2.set(MONSTER_COLOUR[monster.kind]).clone(), 34); } },
    flown: () => [...new Set([...models].filter(([key, q]) => key >= 0 && q.n).map(([key]) => Math.floor(key / 8)))],   // the numbers of the ships drawn just now (tests)
    shells: () => [...seen].filter(([, s]) => s.shell).map(([fid]) => fid),   // the Wards whose shell is drawn (tests)
    crowdAt: (fid) => crowdAt(seen.get(fid).pos),
    spots: () => [...seen].map(([fid, s]) => ({ fid, x: s.pos.x, y: s.pos.y, z: s.pos.z, a: s.a, out: !!s.pass, bx: s.base.x, bz: s.base.z, group: bandOf.get(fid)?.[0].id ?? null, prey: s.prey?.fid ?? null, lead: leads.has(fid) && whole(teamOf(s.f)) })),
    groups: () => bands.map((b) => ({ id: b.id, team: b.team, type: b.type, n: b.who.size, laid: b.laid, r: b.r, out: !!b.pass, x: b.pos.x, y: b.pos.y, z: b.pos.z, bx: b.base.x, by: b.base.y, bz: b.base.z })),
    labels() {
      const out = []; if (!stage.width) return out;
      for (const [fid, s] of seen) { t1.copy(s.pos).setY(s.pos.y + 3.4).project(cam); if (t1.z > 1 || Math.abs(t1.x) > 1.05 || Math.abs(t1.y) > 1.05) continue; out.push({ fid, pid: s.f.owner, ships: s.f.ships, team: g.P(s.f.owner).team, x: (t1.x + 1) / 2 * stage.width, y: (1 - t1.y) / 2 * stage.height, near: cam.position.distanceTo(s.pos), on: fid === (camera.fid ?? camera.mark), aim: (camera.fid ?? camera.mark) != null && s.pos === camera.target }); }
      return out.sort((a, b) => b.on - a.on || b.aim - a.aim || (b.pid === me) - (a.pid === me) || a.near - b.near);
    },
    within(box) { if (!free !== !box) camera.rest(!!box); free = box; },
    look: (fid) => camera.follow(fid), orbit: camera.orbit, zoom: camera.zoom,
  };
  return f3;
}
