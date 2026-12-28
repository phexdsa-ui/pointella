// A station drawn from an interior (rooms.js): solid rooms and furniture, with the dots on them (docs/interior-designer.md).
//
//   const station = createStation({ scene, around })      around: the texture polished things mirror, or null
//                                                             warm(objects): makes the shaders of what is new ready before it shows (glow.warm), or none
//     station.set(interior)             built anew where it changed
//     station.level = 6                 what opens later: lines and dots only (station.ghosts true, in the tool) or not there
//     station.focus('bridge')           that room is solid, the rest goes; null: the whole ship. Smoothly, in update()
//     station.hold({ room, i })         that thing glows; station.wrong: a set of 'room i' that glow red
//     station.update(dt, seconds)       every frame       station.scale(px)   the drawing's height in px over 2 tan(half the view angle)
//     station.hit(ray)                  { room, i } or { room } or null      station.floor(ray, room)   [x, z] on that room's floor
//     station.place(room, [x, y, z])    a Vector3 in the ship      station.middle({ room, i })   the middle of a thing
//     station.people                    the crew (people.js): .load() brings them
//     station.piece(part, colour)       one thing on its own, for a picture: a Group
import * as THREE from 'three';
import { edgeLines } from '../chars/sample.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { PARTS } from './parts.js';
import { createPeople } from './people.js';
import { LEVELS, AREAS, HALL, HUB, RIM, RING, ROOMS, layer, open, pipesOf, roomOpen } from './rooms.js';
import { GOLD, createUpgrades, powerAt } from './upgrades.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { box, cyl, join, lathe, sheet, strip, torus, TAU, ZONES } from './solids.js';

const DECK = -0.42, HULL = RIM, RAIL = HUB.rail;
const geometry = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3)); g.setAttribute('aZone', new THREE.Float32BufferAttribute(s.z, 1)); g.setAttribute('aIn', new THREE.Float32BufferAttribute(s.w ?? new Float32Array(s.z.length * 2), 2)); g.setIndex(s.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---- one skin for everything solid: each zone its colour; `show` 0..1 lets it go in dots, like a printed picture
const COLOURS = ['#1b2338', '#8a9cc0', '#408cff', '#8fbaff', '#0b0f1c', '#e0b25a'];
function skin(shared, { plates = 0, envMap = null } = {}) {
  const u = { uCols: { value: COLOURS.map((c) => new THREE.Color(c)) }, uShow: { value: 1 }, uHeld: { value: 0 }, uWrong: { value: 0 }, uPlates: { value: plates }, uPx: shared.uPx, uTime: shared.uTime, uMirror: shared.uMirror, uMirrorM: shared.uMirrorM };
  const m = new THREE.MeshStandardMaterial({ envMap, envMapIntensity: 1.1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `attribute float aZone; attribute vec2 aIn; varying float vZone, vIn; varying vec3 vAt, vOn; varying vec4 vMir; uniform mat4 uMirrorM;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vZone = aZone; vAt = position; vOn = normal; vMir = uMirrorM * modelMatrix * vec4(position, 1.0); vIn = aIn == vec2(0.0) ? 1.0 : dot(normalize((modelMatrix * vec4(aIn.x, 0.0, aIn.y, 0.0)).xz), normalize(cameraPosition.xz - (modelMatrix * vec4(position, 1.0)).xz)) * 5.0;');
    sh.fragmentShader = `uniform vec3 uCols[6]; uniform float uShow, uHeld, uWrong, uPlates, uPx, uTime; uniform sampler2D uMirror; varying float vZone, vIn; varying vec3 vAt, vOn; varying vec4 vMir;
      float grid(vec2 p, float step, float r) { vec2 q = p / step; float w = max(fwidth(q.x), fwidth(q.y)); vec2 f = fract(q) - 0.5; float far = smoothstep(0.2, 0.55, w); return mix(1.0 - smoothstep(r - w, r + w, length(f)), 3.14159 * r * r, far); }
      // the deck's dots: from far away every second one goes, softly, so what is left is never finer than the picture's pixels
      float deck(vec2 p, float step) { float k = max(0.0, log2(max(max(fwidth(p.x), fwidth(p.y)) / step, 1e-5) * 9.0)), a = floor(k), s = step * exp2(a), w = max(fwidth(p.x), fwidth(p.y)); vec2 f = fract(p / s) - 0.5, g = fract(p / (2.0 * s)) - 0.5; float r = max(0.05, 0.9 * w / s), q = max(0.05, 0.45 * w / s); return mix(1.0 - smoothstep(r - w / s, r + w / s, length(f)), 1.0 - smoothstep(q - 0.5 * w / s, q + 0.5 * w / s, length(g)), k - a) * (a > 0.0 ? 0.6 : 1.0); }
      float onSkin(vec3 p, vec3 n, float step, float r) { vec3 a = abs(n); return a.y > a.x && a.y > a.z ? grid(p.xz, step, r) : a.x > a.z ? grid(p.zy, step, r) : grid(p.xy, step, r); }
      \n${sh.fragmentShader}`
      .replace('#include <color_fragment>', `int zone = int(vZone + 0.5);
        float show = uShow * clamp(vIn, 0.0, 1.0); /* a wall between the eye and the room lets go */ if (zone == 3) { if (show < 0.02) discard; } /* thin lights grow dim instead: in dots they would sparkle */ else if (show < 0.995) { vec2 c = mod(gl_FragCoord.xy, 5.0 * uPx) - 2.5 * uPx; if (show <= 0.0 || length(c) > show * 3.7 * uPx) discard; }
        bool ground = uPlates > 0.0 && zone == 0 && vOn.y > 0.9; float seam = 0.0;
        vec3 body = zone == 0 ? uCols[0] * 0.4 + 0.009 : zone == 1 ? uCols[1] * 0.6 + 0.03 : zone == 2 ? mix(vec3(0.012, 0.015, 0.024), uCols[2], uPlates > 0.0 ? 0.3 : 0.05) : zone == 5 ? uCols[5] : zone == 6 ? mix(vec3(0.02, 0.022, 0.028), uCols[2], 0.05) : vec3(0.004);
        diffuseColor.rgb = body;
        if (uPlates > 0.0 && zone == 0) { vec2 q = vAt.xz / uPlates, f = abs(fract(q) - 0.5); vec2 w = fwidth(q); vec2 on = smoothstep(vec2(0.487) - max(w, 0.005), vec2(0.487) + max(w, 0.005), f) * min(vec2(1.0), 0.026 / max(w, 0.026)); seam = max(on.x, on.y); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = zone == 0 ? (uPlates > 0.0 ? 0.16 : 0.34) + 0.4 * seam : zone == 1 ? 0.3 : zone == 2 ? 0.2 : zone == 5 ? 0.3 : zone == 6 ? 0.52 : zone == 4 ? 0.08 : 0.7;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = zone == 0 && uPlates == 0.0 ? 0.6 : zone == 1 ? 0.95 : zone == 5 ? 0.9 : 0.1;')
      .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(2.5)); // a glint on an edge no bigger than a pixel must not outshine the rest\n#include <opaque_fragment>')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n if (ground) { reflectedLight.indirectSpecular *= 0.12; reflectedLight.directSpecular *= 0.02; }')
      .replace('#include <emissivemap_fragment>', `float face = abs(dot(normalize(vNormal), normalize(vViewPosition)));
        if (zone == 3) totalEmissiveRadiance += show * mix(uCols[3], vec3(0.75, 0.88, 1.0), 0.45) * (1.05 + 0.12 * sin(uTime * 1.7 + vAt.x + vAt.z));
        if (zone == 2) totalEmissiveRadiance += uCols[2] * (0.42 * onSkin(vAt, vOn, 0.075, 0.2) * (0.35 + 0.65 * smoothstep(0.0, 2.6, vAt.y)) + 0.004);
        if (zone == 6) totalEmissiveRadiance += uCols[2] * 0.3 * onSkin(vAt, vOn, 0.052, 0.17);
        if (zone == 1 && uPlates == 0.0) totalEmissiveRadiance += uCols[3] * 0.05 * onSkin(vAt, vOn, 0.07, 0.2);
        if (ground) { vec2 at = vMir.xy / vMir.w; vec3 back = texture2D(uMirror, at).rgb; float fres = 0.32 + 0.6 * pow(1.0 - face, 3.0); if (vAt.y > -0.05) totalEmissiveRadiance += back * fres * (1.0 - 0.6 * seam); totalEmissiveRadiance += uCols[3] * (0.4 * deck(vAt.xz, 0.3) + 0.01 * seam); }
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2); totalEmissiveRadiance += uHeld * (vec3(0.01, 0.04, 0.1) + vec3(0.1, 0.35, 0.8) * rim) + uWrong * (vec3(0.12, 0.02, 0.02) + vec3(0.9, 0.22, 0.16) * rim);`);
  };
  m.customProgramCacheKey = () => 'station'; return m;
}
const tint = (m, own, glow) => { const c = m.userData.u.uCols.value; c[2].set(own).lerp(new THREE.Color('#9ad0ff'), 0.12); c[3].set(glow ?? own).lerp(new THREE.Color('#9ad0ff'), 0.6); };

// ---- one kind of dot for all: round, soft, added up; a light runs up through them now and then
function dotSkin(shared, { size = 0.09, twinkle = 0.2, own = null, wall = 0 } = {}) { // wall 1: dots round a room, those between the eye and the room let go
  return new THREE.ShaderMaterial({ uniforms: { uCol: { value: own ?? new THREE.Color() }, uShow: { value: 1 }, uSize: { value: size }, uTwinkle: { value: twinkle }, uWall: { value: wall }, uScale: shared.uScale, uTime: shared.uTime, uScan: shared.uScan, uMin: shared.uPx },
    vertexShader: `uniform vec3 uCol; uniform float uWall, uShow, uSize, uTwinkle, uScale, uTime, uScan, uMin; attribute vec4 aCol; varying vec3 vCol;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0), mv = viewMatrix * w; gl_Position = projectionMatrix * mv; float s = aCol.a, d = (w.y - uScan) / 0.35, band = exp(-d * d) * 0.55;
        float px = uSize * mix(0.7, 1.3, s) * (1.0 + band * 0.5) * uScale / -mv.z, small = min(px / (1.6 * uMin), 1.0); gl_PointSize = clamp(px, 1.6 * uMin, 18.0 * uMin);
        vCol = mix(uCol * aCol.rgb, vec3(1.0), band * 0.5) * (1.0 - uTwinkle * small * (0.5 + 0.5 * sin(uTime * (2.0 + 5.0 * s) + s * 40.0))) * small * small * uShow * (1.0 + band) * (1.0 - uWall * 0.95 * smoothstep(-0.15, 0.3, dot(normalize(mat3(modelMatrix) * position), normalize(cameraPosition - modelMatrix[3].xyz)))); }`,
    fragmentShader: 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * (1.0 - d * d); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
}
class Dots { // gathered, then one Points
  constructor() { this.p = []; this.c = []; }
  add(x, y, z, k = 1, c = null) { this.p.push(x, y, z); this.c.push((c?.r ?? 1) * k, (c?.g ?? 1) * k, (c?.b ?? 1) * k, rnd()); }
  row(a, b, step = 0.2, k = 1) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step)); for (let i = 0; i <= n; i++) this.add(...a.map((v, q) => v + (b[q] - v) * i / n), k); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 4)); g.computeBoundingSphere(); return g; }
}
const lineSkin = () => { const m = new LineMaterial({ color: '#ffffff', linewidth: 1.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); return m; };
function lined(g, angle = 38) { const z = g.attributes.aZone.array, ix = g.index.array, keep = []; for (let k = 0; k < ix.length; k += 3) if (z[ix[k]] !== 6 && z[ix[k]] !== 3 && z[ix[k]] !== 4) keep.push(ix[k], ix[k + 1], ix[k + 2]); const h = g.clone(); h.setIndex(keep); const e = new THREE.EdgesGeometry(h, angle), l = new LineSegmentsGeometry().fromEdgesGeometry(e); return l; }
const hexes = { amber: new THREE.Color('#ffb347'), mint: new THREE.Color('#5ef0a0'), rose: new THREE.Color('#ff4fa3'), sun: new THREE.Color('#ffd166'), lilac: new THREE.Color('#b388eb'), ice: new THREE.Color('#9ad0ff'), ink: new THREE.Color('#eaf0ff') };
const shell = (n, f) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; f(Math.cos(a) * r, y, Math.sin(a) * r, i); } };

const TEAM_LIGHT = ['#5ef0a0', '#ff4fa3', '#ffd166', '#b388eb'].map((c) => new THREE.Color(c));
// the dots that move with a thing: made once a kind
const FX = {
  galaxy: () => { // the game's own galaxy (seed 1, the one the players are in): every system where it is, its lanes, a haze round them
    const d = new Dots(), G = buildGalaxy(1), K = 1.45, team = TEAM_LIGHT, col = (s) => (s.arm >= 0 ? team[s.arm] : s.zone === 'core' ? hexes.ink : hexes.ice), at = (s) => [s.x * K, Math.sin(s.seed % 97) * 0.02, s.y * K];
    for (const [i, j] of G.lanes) { const a = at(G.systems[i]), b = at(G.systems[j]), n = Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.022); for (let k = 1; k < n; k++) d.add(...a.map((v, q) => v + (b[q] - v) * k / n), 0.13, hexes.ice); }
    for (const s of G.systems) { const [x, y, z] = at(s), c = col(s); d.add(x, y, z, 2.4, c); for (let k = 0; k < 5; k++) { const a = rnd() * TAU, r = 0.055 * Math.sqrt(rnd()); d.add(x + Math.cos(a) * r, y + (rnd() - 0.5) * 0.05, z + Math.sin(a) * r, 0.24, c); } }
    for (let k = 0; k < 90; k++) { const a = k * 2.39996, r = 0.05 * Math.sqrt(k / 90); d.add(Math.cos(a) * r, 0.02, Math.sin(a) * r, 1.2, hexes.ink); } return d.geometry(); },
  drops: () => { const d = new Dots(); for (let i = 0; i < 260; i++) { const a = rnd() * TAU, r = rnd() * 0.45; d.add(Math.cos(a) * r, rnd() * 3, Math.sin(a) * r, 1, [hexes.sun, hexes.ice, hexes.mint][i % 3]); } return d.geometry(); },
  plasma: () => { const d = new Dots(); for (let i = 0; i < 1500; i++) { const y = 0.8 + 2.75 * rnd(), arm = i % 3, a = arm * TAU / 3 + y * 2.6 + (rnd() - 0.5) * 0.9, r = i % 5 ? 0.66 * Math.sqrt(0.25 + 0.75 * rnd()) : 0.14; d.add(Math.cos(a) * r, y, Math.sin(a) * r, 0.5 + 0.9 * rnd()); } for (let k = 0; k < 220; k++) { const a = k * 2.39996, r = 0.72 * Math.sqrt(k / 220); d.add(Math.cos(a) * r, 3.56, Math.sin(a) * r, 1.5); } return d.geometry(); },
  board: () => { // what the terminal's glass shows, and the picture standing behind it
    const d = new Dots(), c = Math.cos(0.21), q = Math.sin(0.21), on = (x, z, k = 0.8, col = null) => d.add(0.08 + x * c, 0.985 - x * q, z, k, col);
    for (let k = 0; k < 64; k++) { const a = k / 64 * TAU; on(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.9); if (k % 2) on(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.6); } for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) for (let j = 0; j < 8 - ((i * 5) % 4); j++) on(-0.19 + i * 0.07, s * (0.3 + j * 0.045), i === 2 ? 1.2 : 0.55, i === 2 ? hexes.amber : null); }
    for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { const z = (i / 25 - 0.5) * 1.3, wave = 4 + 3 * Math.sin(i * 0.5) * Math.cos(i * 0.17); if (Math.abs(j - wave) > 0.6 && j > 1 && (i + j) % 3) continue; d.add(-0.4 - 0.1 * Math.cos(z * 2.2) , 1.12 + j * 0.055, z, Math.abs(j - wave) <= 0.6 ? 1.3 : 0.32); } return d.geometry(); },
  core: () => { const d = new Dots(); shell(700, (x, y, z, i) => { const r = 1.02 + 0.22 * ((i * 0.618) % 1); d.add(x * r, y * r, z * r, 0.7); }); return d.geometry(); },
  globe: () => { const d = new Dots(); shell(420, (x, y, z, i) => d.add(x * 0.6, y * 0.6, z * 0.6, i % 7 ? 0.45 : 1.3, i % 7 ? null : hexes.ink)); return d.geometry(); },
  port: () => { const d = new Dots(); for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 90) * 0.58; d.add(0.12, Math.cos(a) * r, Math.sin(a) * r, 0.4 + ((i * 0.37) % 1), hexes.ink); } return d.geometry(); },
};

// ---- the rooms' own shapes. Walls are drawn from inside only: the one nearest to the eye is just its dots
function roomShape(R) {
  const list = [], line = R.line, n = line.length, big = line.map(([x, z]) => { const k = 1 + 0.3 / R.reach; return [x * k, z * k]; }), roundRoom = n > 20, d = new Dots();
  list.push([sheet(big, 0), 'dark']); for (let i = 0; i < n; i++) { const a = big[i], b = big[(i + 1) % n]; list.push([strip(b, a, DECK, 0), 'light']); }
  const front = (x) => (R === ROOMS.bridge && x > -1.6) || (R === ROOMS.hangar && x > R.reach - 0.05), wall = [];
  line.forEach((a, i) => { const b = line[(i + 1) % n], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, door = mx < -R.reach * 0.9 && Math.abs(mz) < 1.4, open = R === ROOMS.hangar ? mx > R.reach - 0.1 : front(mx), L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], low = R.dome ? R.high : open ? 0.5 : R.high;
    const way = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], add = (...x) => { while (x.length < 3) x.push(undefined); wall.push([...x, ...way]); }; const inn = ([x, z], by) => { const k = 1 - by / R.reach; return [x * k, z * k]; };
    const piece = (u, v, y0, y1) => { add(strip(at(u), at(v), y0, y1), 'own'); };
    if (door && roundRoom) return; // a round room leaves out the short walls at its door
    if (door) { const g = 1.15 / L; piece(0, 0.5 - g, 0, low); piece(0.5 + g, 1, 0, low); piece(0.5 - g, 0.5 + g, 2.7, low); } else piece(0, 1, 0, low);
    if (!door) { add(strip(inn(a, 0.06), inn(b, 0.06), 0.12, 0.2), 'glow'); if (!open) { add(strip(inn(a, 0.05), inn(b, 0.05), low - 0.36, low - 0.28), 'glow'); add(strip(inn(a, 0.04), inn(b, 0.04), low * 0.42, low * 0.46), 'light'); } }
    const posts = roundRoom ? (i % 4 === 0 ? [0] : []) : L > 3 ? Array.from({ length: Math.round(L / 2.2) + 1 }, (_, k) => k / Math.round(L / 2.2)).filter((u) => !(door && Math.abs(u - 0.5) * L < 1.3)) : [0, 1];
    for (const u of posts) { const [x, z] = inn(at(u), 0.12), turn = -Math.atan2(z, x) * 180 / Math.PI, flat = roundRoom ? turn : Math.round(Math.atan2(-(b[0] - a[0]), b[1] - a[1]) * 180 / Math.PI) * -1, high = R.high; add(box(0.26, high, open ? 0.14 : 0.34, 0.05), 'light', { at: [x, high / 2, z], turn: [0, flat, 0] }); }
  });
  { const t = R.reach - 0.02; for (const s of [-1, 1]) list.push([box(0.42, 2.8, 0.3, 0.07), 'light', { at: [-t, 1.4, s * 1.3] }], [box(0.08, 2.3, 0.05, 0.02), 'glow', { at: [-t, 1.35, s * 1.13] }]); list.push([box(0.42, 0.34, 2.9, 0.07), 'light', { at: [-t, 2.9, 0] }]); } // the door's frame, whole from both sides
  if (R === ROOMS.hangar) { for (let x = -R.reach + 0.6; x <= R.reach; x += 3) { for (let k = -1; k < 1; k += 0.5) d.row([x, R.high, k * R.reach], [x, R.high, (k + 0.5) * R.reach], 0.22, 0.5); } list.push([box(0.5, 0.3, 2 * R.reach - 2.6, 0.08), 'light', { at: [R.reach - 0.1, 0.15, 0] }], [box(0.12, 0.05, 2 * R.reach - 3.4, 0.02), 'glow', { at: [R.reach - 0.1, 0.32, 0] }]); }
  const W = join(wall.map(([a, b, c]) => [a, b, c])), ways = wall.flatMap(([a, , , x, z]) => Array.from({ length: a.p.length / 3 }, () => [x, z])).flat(), L = join(list), n0 = L.p.length / 3;
  return { solid: { p: L.p.concat(W.p), n: L.n.concat(W.n), z: L.z.concat(W.z), w: new Array(n0 * 2).fill(0).concat(ways), i: L.i.concat(W.i.map((k) => k + n0)) }, dots: d.geometry() };
}
const inside = (line, x, z, gap) => line.every((a, i) => { const b = line[(i + 1) % line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return ((x - a[0]) * -(b[1] - a[1]) + (z - a[1]) * (b[0] - a[0])) / l > gap; });
function airDots(id) { // the bridge's window, the hangar's force field, the dome
  const R = ROOMS[id], d = new Dots(); if (id === 'bridge') for (let i = 0; i < 1900; i++) { const a = (rnd() - 0.5) * Math.PI * 1.1; d.add(Math.cos(a) * 7.15, 0.55 + rnd() * (R.high - 0.6), Math.sin(a) * 7.15, 0.12 + 0.2 * rnd()); }
  if (id === 'hangar') for (let i = 0; i < 1300; i++) d.add(R.reach - 0.02, 0.35 + rnd() * (R.high - 0.4), (rnd() - 0.5) * (2 * R.reach - 2.6), 0.45 + 0.6 * rnd());
  if (id === 'observ') { shell(4400, (x, y, z) => { if (y > 0.16) d.add(x * R.reach, y * R.reach, z * R.reach, 0.5); }); for (let k = 0; k < 8; k++) for (let i = 8; i <= 46; i++) { const a = k / 8 * TAU, e = i / 46 * TAU / 4; d.add(Math.cos(a) * Math.cos(e) * R.reach, Math.sin(e) * R.reach, Math.sin(a) * Math.cos(e) * R.reach, 0.85); } for (let i = 0; i < 460; i++) { const y = 0.18 + rnd() * 0.8, r = Math.sqrt(1 - y * y), a = rnd() * TAU; d.add(Math.cos(a) * r * 6.4, y * 6.4, Math.sin(a) * r * 6.4, 0.5 + rnd() * 1.1, hexes.ink); } }
  return d.p.length ? d.geometry() : null;
}
function hullShape() {
  const d = new Dots(), list = [[lathe([[0, DECK], [HULL - 0.5, DECK], [HULL, DECK - 0.4], [HULL, DECK - 1.0], [HULL - 1.2, DECK - 1.5], [HULL - 5, DECK - 2.7], [HULL - 13, DECK - 4.2], [5, DECK - 5], [4.4, DECK - 6], [0, DECK - 6]], 90), 'dark'], [torus(HULL, 0.09, 120, 6), 'glow', { at: [0, DECK - 0.7, 0] }], [torus(HULL - 4, 0.12, 100, 6), 'light', { at: [0, DECK - 2.45, 0] }]];
  const at = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r], deg = (a) => -a * 180 / Math.PI, { inner, outer } = HUB;
  list.push([lathe([[inner, 0], [outer, 0], [outer, DECK], [inner, DECK], [inner, 0]], 80), 'dark'], [torus((inner + outer) / 2, 0.035, 90, 6), 'glow', { at: [0, 0.0, 0] }]);
  for (const r of [inner, outer]) list.push([torus(r, 0.1, 90, 8), 'light', { at: [0, 0.06, 0] }], [torus(r, 0.06, 90, 8), 'light', { at: [0, RAIL, 0] }]);
  for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU; for (const r of [inner, outer]) { list.push([box(0.11, RAIL, 0.11, 0.03), 'light', { at: at(a, r, RAIL / 2), turn: [0, deg(a), 0] }]); d.row(at(a, r, 0), at(a, r, RAIL), 0.3, 0.6); } }
  for (let i = 0; i < 170; i++) for (const r of [inner, outer]) d.add(...at(i / 170 * TAU, r, 0.17), 0.5);
  for (const R of Object.values(ROOMS)) { const from = outer - 0.05, to = RING - R.reach - 0.1, m = (from + to) / 2, l = to - from; list.push([box(l, -DECK, 2.2, 0.04), 'dark', { at: at(R.ang, m, DECK / 2 + 0.005), turn: [0, deg(R.ang), 0] }]); }
  list.push([lathe([[0, 0.3], [2.8, 0.3], [3.1, 0], [3.1, DECK]], 48), 'dark'], [torus(2.7, 0.05, 60, 6), 'glow', { at: [0, 0.32, 0] }], [cyl(1.15, 5.8, 32, 0.12), 'own', { at: [0, 3.2, 0] }], ...[0.9, 2.3, 3.7, 5.1].map((y) => [torus(1.2, 0.1, 44, 8), 'light', { at: [0, y, 0] }]), ...Array.from({ length: 6 }, (_, k) => [box(0.06, 5.1, 0.16, 0.02), 'glow', { at: at(k / 6 * TAU, 1.16, 3.1), turn: [0, deg(k / 6 * TAU), 0] }]), [torus(0.7, 0.06, 32, 6), 'glow', { at: [0, 6.12, 0] }]);
  for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * TAU; list.push([box(0.42, 0.26, 2.6, 0.08), 'light', { at: at(a, HULL - 0.8, DECK + 0.1), turn: [0, deg(a), 0] }], [box(0.05, 0.12, 2.0, 0.02), 'glow', { at: at(a, HULL - 0.56, DECK + 0.12), turn: [0, deg(a), 0] }]); }
  shell(5200, (x, y, z) => { if (y * 7 > 3 || y < -0.2) return; d.add(x * (HULL + 0.8), y * 7 - 0.5, z * (HULL + 0.8), 0.6); });
  for (let i = 0; i < 260; i++) { const a = i / 260 * TAU; d.add(...at(a, HULL - 0.5, DECK + 0.03), 0.6); }
  return { solid: join(list), dots: d.geometry() };
}

export function createStation({ scene, around = null, still = false, mirror = null, warm }) {
  const shared = { uTime: { value: 0 }, uScale: { value: 400 }, uScan: { value: -9 }, uPx: { value: 1 }, uMirror: mirror?.uMirror ?? { value: null }, uMirrorM: mirror?.uMirrorM ?? { value: new THREE.Matrix4() } }, root = new THREE.Group(), MADE = new Map(), made = (key, f) => { if (!MADE.has(key)) MADE.set(key, f()); return MADE.get(key); };
  scene.add(root);
  const shapeOf = (id) => made(`shape ${id}`, () => { const solid = geometry(PARTS[id].shape()); return { solid, dots: lined(solid) }; }), movesOf = (id) => made(`moves ${id}`, () => (PARTS[id].moves ?? []).map((m) => { const solid = geometry(m.shape()), d = new Dots(), p = solid.attributes.position; for (let i = 0; i < p.count; i += 3) d.add(p.getX(i) * 1.004, p.getY(i) * 1.02, p.getZ(i) * 1.004, 0.4); return { ...m, solid, dots: d.geometry() }; }));
  const fxOf = (id) => made(`fx ${id}`, FX[id]);

  function thing(part, colour, glow) { // { group, mats: solid skins, dots: dot skins, spins, fx }
    const P = PARTS[part], S = shapeOf(part), group = new THREE.Group(), T = { group, mats: [], dots: [], spins: [], fx: [], part, meshes: [] };
    const m = skin(shared, { envMap: around }), d = dotSkin(shared); T.mats.push(m); T.dots.push(d); const mesh = new THREE.Mesh(S.solid, m); T.meshes.push(mesh); const ls = lineSkin(); T.lines = [ls]; group.add(mesh, new LineSegments2(S.dots, ls)); if (P.glass) { const g = new THREE.Mesh(made(`glass ${part}`, () => { const s = P.glass(); return geometry({ ...s, z: new Array(s.p.length / 3).fill(0) }); }), new THREE.MeshStandardMaterial({ color: '#05070c', roughness: 0.04, metalness: 0, envMap: around, envMapIntensity: 1.6, transparent: true, opacity: 0.3, depthWrite: false })); g.renderOrder = 1; group.add(g); T.glass = g; }
    for (const mv of movesOf(part)) { const g = new THREE.Group(), o = new THREE.Mesh(mv.solid, m); g.position.set(...mv.at); g.rotation.order = 'YXZ'; g.add(o, new THREE.Points(mv.dots, d)); group.add(g); T.spins.push({ g, ...mv }); T.meshes.push(o); }
    for (const id of P.fx ?? []) { const s = dotSkin(shared, { size: id === 'galaxy' ? 0.03 : id === 'board' ? 0.034 : 0.07, twinkle: 0.35 }), o = new THREE.Points(fxOf(id), s); s.userData.own = id !== 'galaxy' && id !== 'drops'; group.add(o); T.fx.push({ id, o, s }); T.dots.push(s); }
    recolour(T, colour, glow); return T;
  }
  function recolour(T, colour, glow) { const own = colour ?? PARTS[T.part].own; for (const l of T.lines) { l.userData.base = new THREE.Color(own).lerp(new THREE.Color('#9ad0ff'), 0.35).multiplyScalar(0.17); l.color.copy(l.userData.base); } for (const m of T.mats) tint(m, own, glow ?? own); T.dots.forEach((d) => d.uniforms.uCol.value.set(d.userData.own === false ? '#ffffff' : own)); }

  // ---- what never moves
  const parts = { hall: null, rooms: {} }; // each { group, mats, dots, show, items }
  { const S = hullShape(), group = new THREE.Group(), m = skin(shared, { plates: 1.7, envMap: around }), d = dotSkin(shared, { size: 0.13 }); group.add(new THREE.Mesh(geometry(S.solid), m), new THREE.Points(S.dots, d)); root.add(group); parts.hall = { group, mats: [m], dots: [d], skin: m, dot: d, show: 1, items: [] }; }
  for (const [id, R] of Object.entries(ROOMS)) {
    const S = roomShape(R), group = new THREE.Group(), m = skin(shared, { plates: 1.2, envMap: around }), d = dotSkin(shared, { size: 0.1 }), air = airDots(id), box3 = new THREE.Mesh(new THREE.CylinderGeometry(R.reach, R.reach, 3, 16)); group.position.set(R.x, 0, R.z); group.rotation.y = -R.ang;
    const mesh = new THREE.Mesh(geometry(S.solid), m); group.add(mesh, new THREE.Points(S.dots, d)); const dots = [d]; let win = null; if (air) { win = dotSkin(shared, { size: 0.07, twinkle: 0.45, wall: 1 }); group.add(new THREE.Points(air, win)); dots.push(win); }
    box3.position.y = 1.5; box3.visible = false; group.add(box3); root.add(group); parts.rooms[id] = { group, mats: [m], dots, skin: m, dot: d, win, show: 1, items: [], whole: box3, pipes: [] };
  }
  const people = createPeople({ root, around, still, warm }); // the crew: people.load() brings them

  const upgrades = createUpgrades({ root, skinOf: (list) => new THREE.Mesh(geometry(join(list)), skin(shared, { envMap: around })), dotsOf: (fill, size, twinkle) => { const d = new Dots(); fill((...a) => d.add(...a)); return new THREE.Points(d.geometry(), dotSkin(shared, { size, twinkle, own: new THREE.Color() })); } }); // the ship itself grows with its level

  // ---- what the interior says
  let now = null, level = LEVELS, ghosts = true, focus = null, held = null, wrong = new Set(); const paint = (id) => ({ ...(ROOMS[id] ?? HALL).paint, ...(id === 'hall' ? now?.hall : now?.rooms[id])?.paint });
  const isOn = (id, it) => roomOpen(id, level) && open(it, level), OFF = { floor: '#0c0e13', trim: '#2b313d', walls: '#12151c', light: '#2a323f', dots: '#2c3543', win: '#1b222d', line: '#5c6880', thing: '#39445a' }; // a room that is not open yet: switched off
  function colours(id, at_once = true) { // what each should look like; a new level gets there softly
    const p = paint(id), hall = id === 'hall', P = hall ? parts.hall : parts.rooms[id], off = !hall && !roomOpen(id, level), own = (hall ? now?.hall : now?.rooms[id])?.paint, col = (x) => new THREE.Color(x), W = P.want = off ? { c: [OFF.floor, OFF.trim, OFF.walls, OFF.light].map(col), dot: col(OFF.dots), win: col(OFF.win) } : { c: [p.floor, level >= 15 && !own?.trim ? GOLD : p.trim, p.walls, p.light].map(col), dot: col(p.light).lerp(col('#8fbaff'), 0.35), win: col(p.light) };
    if (hall) { const k = powerAt(level); W.c[0].copy(col(p.walls)).lerp(col(p.floor), 0.6).multiplyScalar(0.45); if (level < 3) W.c[1].multiplyScalar(0.4); W.c[3].multiplyScalar(k); W.dot.multiplyScalar(k); upgrades.set(level, { light: p.light, trim: p.trim }); }
    P.turning = at_once ? 0 : 1.6; if (at_once) toward(P, 1);
  }
  function toward(P, k) { const c = P.skin.userData.u.uCols.value; P.want.c.forEach((x, i) => c[i].lerp(x, k)); P.dot.uniforms.uCol.value.lerp(P.want.dot, k); P.win?.uniforms.uCol.value.lerp(P.want.win, k); }
  function shade(T, off) { // a thing that is not open yet has no colour of its own
    T.off = off; if (!off) recolour(T, T.colour); else { for (const l of T.lines) { l.userData.base = new THREE.Color(OFF.line).multiplyScalar(0.18); l.color.copy(l.userData.base); } for (const d of T.dots) d.uniforms.uCol.value.set(OFF.thing); } for (const f of T.fx) f.o.visible = !off;
  }
  function pose(T, it) { const lift = PARTS[it.part].lift ?? 0; T.group.position.set(it.at[0], lift, it.at[1]); T.group.rotation.y = (it.turn ?? 0) * Math.PI / 180; T.group.scale.setScalar(it.size ?? 1); }
  const v = new THREE.Vector3(), w = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function pipes(id) { // from each tank's side to its smelter
    const P = parts.rooms[id], items = now.rooms[id].items; for (const p of P.pipes) P.group.remove(p.o); P.pipes = pipesOf(items).map(([a, b]) => {
      const A = items[a], B = items[b], ka = A.size ?? 1, kb = B.size ?? 1, far = Math.hypot(B.at[0] - A.at[0], B.at[1] - A.at[1]) || 1, dir = [(B.at[0] - A.at[0]) / far, (B.at[1] - A.at[1]) / far]; v.set(A.at[0] + dir[0] * 1.2 * ka, 3.3 * ka, A.at[1] + dir[1] * 1.2 * ka); w.set(B.at[0] - dir[0] * 0.75 * kb, 2.5 * kb, B.at[1] - dir[1] * 0.75 * kb);
      const l = Math.max(0.1, v.distanceTo(w)), g = made('pipe', () => { const solid = geometry(join([[cyl(0.13, 1, 14, 0.001), 'light']])), d = new Dots(); for (let k = 0; k < 90; k++) { const a = k * 2.4; d.add(Math.cos(a) * 0.15, k / 90 - 0.5, Math.sin(a) * 0.15, 0.8); } return { solid, dots: d.geometry() }; }), o = new THREE.Group(), m = skin(shared, { envMap: around }), d = dotSkin(shared, { size: 0.06 }); d.uniforms.uCol.value.set(A.colour ?? PARTS.tank.own); o.add(new THREE.Mesh(g.solid, m), new THREE.Points(g.dots, d)); o.position.lerpVectors(v, w, 0.5); o.quaternion.setFromUnitVectors(UP, w.clone().sub(v).normalize()); o.scale.set(1, l, 1); P.group.add(o); return { o, m, d, of: [a, b] };
    });
  }
  function drop(T, P) { P.group.remove(T.group); for (const m of [...T.mats, ...T.dots, ...T.lines, ...(T.glass ? [T.glass.material] : [])]) m.dispose(); }
  const stationView = {
    root, shared, get level() { return level; }, set level(x) { if (x === level) return; level = x; if (now) { for (const id of ['hall', ...Object.keys(ROOMS)]) colours(id, still); people.set(now, level); } }, get ghosts() { return ghosts; }, set ghosts(x) { ghosts = x; }, get wrong() { return wrong; }, set wrong(x) { wrong = x; },
    set(interior) {
      now = interior; colours('hall');
      for (const id of Object.keys(ROOMS)) { colours(id); const P = parts.rooms[id], items = interior.rooms[id].items;
        while (P.items.length > items.length) drop(P.items.pop(), P);
        items.forEach((it, i) => { let T = P.items[i]; if (T && T.part !== it.part) { drop(T, P); T = null; } if (!T) { T = P.items[i] = thing(it.part, it.colour); T.show = 1; P.group.add(T.group); } if (T.colour !== it.colour) { recolour(T, it.colour); T.off = null; } T.colour = it.colour; T.it = it; pose(T, it); }); pipes(id); }
      people.set(interior, level);
    },
    focus(room, at_once = false) { focus = room; if (at_once) for (const [id, P] of [['hall', parts.hall], ...Object.entries(parts.rooms)]) P.show = !focus || id === focus ? 1 : 0; }, hold(x) { held = x; },
    scale(px, pixels = 1) { shared.uScale.value = px; shared.uPx.value = pixels; people.scale(px); },
    update(dt, t) {
      shared.uTime.value = t; shared.uScan.value = focus && !still ? -1 + ((t * 0.3) % 1.6) * 8 : -9; const k = 1 - Math.exp(-dt * 5);
      const set = (P, solid, faint) => { for (const m of P.mats) m.userData.u.uShow.value = solid; for (const d of P.dots) d.uniforms.uShow.value = faint; };
      for (const [id, P] of [['hall', parts.hall], ...Object.entries(parts.rooms)]) {
        if (P.turning > 0) { P.turning -= dt; toward(P, P.turning > 0 ? k : 1); } const to = !focus || id === focus ? 1 : 0; P.show += (to - P.show) * k; if (Math.abs(to - P.show) < 0.004) P.show = to; const faint = P.show; set(P, P.show, faint); P.group.children.forEach((o) => { if (o.isMesh && o !== P.whole) o.visible = P.show > 0.01; });
        P.items.forEach((T, i) => { const is = isOn(id, T.it), want = is ? 1 : 0; if (T.off !== !is) shade(T, !is); T.show += (want - T.show) * k; if (Math.abs(want - T.show) < 0.004) T.show = want; const solid = P.show * T.show; T.group.visible = T.show > 0.01 || ghosts; const dim = faint * (T.show + (1 - T.show) * (ghosts ? 0.45 : 0)); for (const l of T.lines) l.color.copy(l.userData.base).multiplyScalar(dim); if (T.glass) { T.glass.visible = solid > 0.01; T.glass.material.opacity = 0.3 * solid; } set(T, solid, dim); for (const o of T.meshes) o.visible = solid > 0.01; const me = held?.room === id && held.i === i; T.mats[0].userData.u.uHeld.value = me ? 0.8 + 0.2 * Math.sin(t * 4) : 0; T.mats[0].userData.u.uWrong.value = ghosts && wrong.has(`${id} ${i}`) ? 0.8 : 0;
          const q = still ? 0 : t; for (const s of T.spins) s.g.rotation.set(s.tilt * Math.PI / 180, q * s.speed, 0); for (const f of T.fx) moveFx(f, q); });
        for (const p of P.pipes ?? []) { const s = Math.min(...p.of.map((i) => P.items[i].show)); p.m.userData.u.uShow.value = P.show * s; p.d.uniforms.uShow.value = faint * s; p.o.children[0].visible = P.show * s > 0.01; }
      }
      upgrades.update(dt, t, parts.hall.show, { still });
      people.update(dt, Object.fromEntries([['hall', parts.hall.show], ...Object.entries(parts.rooms).map(([id, P]) => [id, P.show])]));
    },
    hit(ray, inRoom = focus) {
      root.updateMatrixWorld(); let best = null; const all = inRoom ? [inRoom] : Object.keys(ROOMS);
      if (inRoom) for (const id of all) parts.rooms[id].items.forEach((T, i) => { if (!ghosts && !isOn(id, T.it)) return; const h = ray.intersectObjects(T.meshes, false)[0]; if (h && (!best || h.distance < best.d)) best = { d: h.distance, room: id, i }; });
      else for (const id of all) { const o = parts.rooms[id].whole, h = ray.intersectObject(o, false)[0]; if (h && (!best || h.distance < best.d)) best = { d: h.distance, room: id }; }
      return best && { room: best.room, ...(best.i === undefined ? {} : { i: best.i }) };
    },
    floor(ray, room, y = 0) { const p = new THREE.Vector3(), g = parts.rooms[room].group; if (!ray.ray.intersectPlane(new THREE.Plane(UP, -y), p)) return null; g.updateMatrixWorld(); g.worldToLocal(p); return [p.x, p.z]; },
    place(room, [x, y, z], to = new THREE.Vector3()) { const g = parts.rooms[room].group; g.updateMatrixWorld(); return g.localToWorld(to.set(x, y, z)); },
    middle({ room, i }, to = new THREE.Vector3()) { const it = now.rooms[room].items[i], P = PARTS[it.part]; return stationView.place(room, [it.at[0], (P.lift ?? 0) + (P.on === 'wall' ? 0 : P.high * (it.size ?? 1) / 2), it.at[1]], to); },
    piece(part, colour) { const T = thing(part, colour); for (const m of T.mats) m.userData.u.uShow.value = 1; for (const s of T.spins) s.g.rotation.set(s.tilt * Math.PI / 180, 0.5, 0); for (const f of T.fx) moveFx(f, 0.6); return T.group; },
    around(tex) { around = tex; people.around(tex); root.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material.envMap = tex; } }); },
    parts, people, upgrades,
  };
  function moveFx({ id, o }, t) {
    if (id === 'galaxy') { o.position.y = 1.95; o.rotation.set(0, 0, 0.5); o.rotateY(t * 0.12); } else if (id === 'drops') { o.position.y = 3.2 + ((t * 0.6) % 1) - 0.5; o.rotation.y = t * 0.8; }
    else if (id === 'plasma') o.rotation.y = t * 0.5;
    else if (id === 'core') { o.position.y = 3; o.rotation.set(Math.sin(t * 0.3) * 0.4, t * 0.5, 0); } else if (id === 'globe') { o.position.y = 1.32; o.rotation.set(0.3, t * 0.3, 0); }
  }
  return stationView;
}
// ---- the light a station is seen in: soft, and long bright strips for the black glass and the metal to mirror
export function lightStation(scene) { scene.add(new THREE.HemisphereLight(0xb8ccff, 0x0a0d16, 0.8)); const sun = new THREE.DirectionalLight(0xdfe9ff, 2); sun.position.set(-4, 8, 5); scene.add(sun); return scene; }
export function stationSurroundings() {
  const S = new THREE.Scene(), strip = (w, h, at, colour, strong) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(strong), side: THREE.DoubleSide })); m.position.set(...at); m.lookAt(0, 0, 0); S.add(m); };
  strip(14, 1.2, [0, 9, -7], '#dfeaff', 7); strip(14, 1, [-6, 7, 9], '#a9c6ff', 5); strip(1, 9, [11, 3, 1], '#cfe2ff', 5); strip(1, 9, [-11, 3, -4], '#8fb4ff', 5); strip(0.6, 9, [5, 3, -11], '#ffffff', 6); strip(0.6, 9, [-4, 3, 11], '#cfe2ff', 4); strip(9, 9, [0, 14, 0], '#5a6c96', 1);
  S.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), new THREE.MeshBasicMaterial({ color: '#0a0f1c', side: THREE.BackSide }))); S.dispose = () => S.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return S;
}
export { AREAS, ZONES, layer };
