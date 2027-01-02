// Last Man Standing: the ships in real 3D (docs/lms/model-ships.md; Phex: "can we plan to switch ingame ships to
// models?", one faction a team, then "Go straight to 3D"). Light versions of the ship models (src/ships/game/, made by
// tools/model-kit/game.mjs), drawn with plain WebGL2: seen from a slant while the map stays flat, lit from the upper
// left, their glowing parts in the team colour. Three meshes a ship, the fewest triangles for the smallest.
//
//   loadShipArt({ fleetsOnly })   starts loading (once); true when the ships are ready, false when they stay dots;
//                          fleetsOnly: without the Rim's ships, buildings and beasts (the battle simulator)
//   shipArt.ready          false until then, with ?ships=0, and when a file did not load: looks.js draws the dot ships
//   shipArt.all            settles when all others are there too (they load after the motherships)
//   shipArt.n, shipArt.of  how many of those are there, for a loading bar
//   loadFleet(team, fleet) a picked fleet's nine; settles when they are there
//   loadHigh(team, fleet, on)   its flagships and small ships six times finer, for the 3D fight's the Details slider (fight-3d.js; the map
//                          never draws them); on(): after each. True when all eight came. src/ships/game-high/, only in the repo:
//                          the site and the apps get them when they are asked for (docs/resources.md)
//   highShip(k)            ship number k in that quality, or null
//   shipOf(colour, fleet)  a team colour -> its mothership's number (TEAMS' order), -1 for any other colour; fleet: the one
//                          its player picked (fleets.js), loaded the first time it is asked for, the team's usual one until then
//   fleetThere(team, fleet)   that fleet's mothership is there (asks for it)
//   flagshipOf(colour, flag, fleet)   its flagship's number; -1 for another colour and until that model is loaded
//   fleetShipOf(colour, type, fleet)  its Dart's, Lance's or Ward's number, likewise
//   dartOf(fleet)          any fleet's Dart in any colour, asked for when it is first drawn (the race, race-live.js)
//   rimShip(id)            the convoys' 'hauler' and the pirates' 'raider', likewise
//   buildModel(kind)       a building's (BUILD_IDS) or a place's (PLACES: the Aerie), likewise
//   riftArt(id)            a Rift Breach place's (RIFT_PLACES), loaded the first time it is asked for; -1 until then
//   beastModel(id)         a monster's or a whale's (BEASTS), likewise
//   FACTIONS               the usual fleet of each team, by team id
//   shipPainter(gl)        draws ships with that WebGL2 context: { sheet(list), draw(...) }, below
//   shipPicture(ship, px)  one ship as a square canvas px wide, for 2D canvases (null without WebGL2); use it at once,
//                          the next call may draw over it
// A ship to draw: { k, heading, bank, rgb: [r, g, b], dead }; heading 0 flies right, bank rolls it about its nose. A beast
// also takes phase: how far through its movement it is, in radians; its body bends by it (BEASTS).
import { FLAG_IDS, TEAMS } from './rules.js';
import { FLEETS, TEAM_FLEETS, fleetOk } from './fleets.js';
import { steady, steadyFetch } from '../../src/res/steady.js';
import { keepFetch, repoRoot } from '../../src/res/keep.js';
import { readLight } from '../../src/ships/light-mesh.js';
import { BEASTS, movedGLSL, lidsGLSL } from '../../src/beasts/beasts.js';
import { program } from '../../src/engine/program.js';

export const FACTIONS = Object.freeze(TEAM_FLEETS.map(([id]) => ({ id, ...FLEETS[id] })));   // the fleet each team flies until its player picks another
export const TILT = 0.72;      // how far from straight above, in radians (choice)
export const ROOM = 1.25;      // a ship's square is this much wider than the ship: what leans towards you looks bigger
export const lodFor = (half) => (half > 80 ? 0 : half > 26 ? 1 : 2);   // by half its length in device px
export const shipArt = { ready: false, ships: [], all: null, n: 0, of: 0, got: 0 };   // ships: in LIST's order; got: how many picked ones came later
// every ship: the motherships, each team's flagships (FLAG_IDS' order), each team's Dart, Lance and Ward, the Rim's, the buildings
const FLAGS0 = FACTIONS.length, FLEET0 = FLAGS0 * (1 + FLAG_IDS.length), TYPES3 = ['dart', 'lance', 'ward'], RIM0 = FLEET0 + FLAGS0 * TYPES3.length;
export const BUILD_IDS = Object.freeze(['station', 'turret', 'portal', 'drill', 'solar', 'reactor', 'shipyard', 'anchor', 'network', 'rig', 'dock', 'grid', 'gateway', 'forge', 'beacon', 'bastion']);
export const PLACES = Object.freeze(['aerie']);   // what stands in the galaxy and no team builds; each with a relief and lights of its own, like a beast
export const LIT_BUILDS = Object.freeze(['station', 'turret', 'portal', 'drill', 'solar', 'reactor', 'shipyard', 'network', 'dock', 'grid']);   // built by code (tools/blender/builds.py): a relief and lights of their own too
const LIST = [...FACTIONS.map((f) => f.ms), ...FACTIONS.flatMap((f) => FLAG_IDS.map((id) => `${f.flags}-${id}`)), ...FACTIONS.flatMap((f) => f.fleet), 'hauler', 'raider', ...BUILD_IDS, ...PLACES, ...Object.keys(BEASTS)];
const BUILD0 = RIM0 + 2, BEAST0 = BUILD0 + BUILD_IDS.length + PLACES.length, MOVES = Object.values(BEASTS), OWN = new Set(['portal', 'anchor', 'gateway', 'network', ...PLACES].map((id) => LIST.indexOf(id, BUILD0)));   // their energy keeps its own colours

// the fleets a player can pick besides those four: nine each (mothership, flagships, Dart, Lance, Ward), each ship loaded the first time it is to be drawn
const EXTRA = Object.keys(FLEETS).filter((id) => !FACTIONS.some((f) => f.id === id)), EXTRA0 = LIST.length, NINE = 1 + FLAG_IDS.length + TYPES3.length;
for (const id of EXTRA) { const f = FLEETS[id]; LIST.push(f.ms, ...FLAG_IDS.map((x) => `${f.flags}-${x}`), ...f.fleet); }
// Rift Breach's anchor by level and its headquarters: likewise only when they are to be drawn; the anchor's four share their pictures
export const RIFT_PLACES = Object.freeze(['rift-anchor-0', 'rift-anchor-1', 'rift-anchor-2', 'rift-anchor-3', 'hq']);
const RIFT0 = LIST.length; LIST.push(...RIFT_PLACES);
const pictureName = (id) => (RIFT_PLACES.includes(id) ? id.replace(/-\d$/, '') : id);
export const shipId = (k) => LIST[k] ?? null;   // its model's name (tests)
const roleOf = (k) => (k < FLAGS0 ? 'ms' : k < FLEET0 ? 'flag' : k < RIM0 ? 'small' : k < BUILD0 ? 'rim' : k < EXTRA0 || k >= RIFT0 ? '' : (k - EXTRA0) % NINE === 0 ? 'ms' : (k - EXTRA0) % NINE <= FLAG_IDS.length ? 'flag' : 'small');

const COLOURS = TEAMS.map((t) => t.color.toLowerCase());
const teamOf = (colour) => (typeof colour === 'string' ? COLOURS.indexOf(colour.toLowerCase()) : -1);
// the number in the picked fleet when the team may fly it and its model is there; until then `usual`, the team's own
function picked(team, fleet, role, usual) {
  const e = fleet === 'guard' ? EXTRA.indexOf('regal') : fleet && fleetOk(team, fleet) ? EXTRA.indexOf(fleet) : -1;   // the Aerie Guard flies Regal in every team (guard-view.js)
  if (e < 0) return usual;
  const n = EXTRA0 + e * NINE + role;
  if (shipArt.ships[n]) return n;
  fetchShip(n); return usual;
}
export const shipOf = (colour, fleet = null) => { const k = teamOf(colour); return k < 0 ? -1 : picked(k, fleet, 0, k); };
// a fleet's mothership is there to be shown (asks for it)
export const fleetThere = (team, fleet) => shipArt.ready && (fleet === FACTIONS[team].id || picked(team, fleet, 0, -1) >= 0);
export function flagshipOf(colour, flag, fleet = null) {
  const k = teamOf(colour), i = FLAG_IDS.indexOf(flag), n = FLAGS0 + k * FLAG_IDS.length + i;
  return k >= 0 && i >= 0 && shipArt.ships[n] ? picked(k, fleet, 1 + i, n) : -1;
}
export function fleetShipOf(colour, type, fleet = null) {
  const k = teamOf(colour), i = TYPES3.indexOf(type), n = FLEET0 + k * TYPES3.length + i;
  return k >= 0 && i >= 0 && shipArt.ships[n] ? picked(k, fleet, 1 + FLAG_IDS.length + i, n) : -1;
}
// any fleet's Dart, in whatever team (the racers, race-live.js); asks for it, -1 until it is there
export function dartOf(fleet) {
  const t = FACTIONS.findIndex((f) => f.id === fleet), e = EXTRA.indexOf(fleet), n = t >= 0 ? FLEET0 + t * TYPES3.length : e >= 0 ? EXTRA0 + e * NINE + 1 + FLAG_IDS.length : -1;
  if (n >= 0 && !shipArt.ships[n]) fetchShip(n); return shipArt.ships[n] ? n : -1;
}
export function buildModel(kind) { const n = LIST.indexOf(kind, BUILD0); return shipArt.ships[n] ? n : -1; }
export function riftArt(id) { const n = LIST.indexOf(id, RIFT0); if (n >= 0 && !shipArt.ships[n]) fetchShip(n); return shipArt.ships[n] ? n : -1; }
export function beastModel(id) { const n = LIST.indexOf(id, BEAST0); return shipArt.ships[n] ? n : -1; }
export function rimShip(id) { const n = LIST.indexOf(id, RIM0); return shipArt.ships[n] ? n : -1; }

export const readShip = readLight;   // a mesh file
const asked = () => { try { return new URLSearchParams(location.search).get('ships') !== '0'; } catch { return false; } };
const file = (n) => new URL(`../../src/ships/game/${n}`, import.meta.url).href;
const pictureOf = (url) => steady(async () => { const p = new Image(); p.src = url; await p.decode(); return p; });
async function load(id) {
  const [r, picture, relief] = await Promise.all([steadyFetch(file(`${id}.bin`)), pictureOf(file(`${pictureName(id)}.webp`)), Object.hasOwn(BEASTS, id) || PLACES.includes(id) || RIFT_PLACES.includes(id) || LIT_BUILDS.includes(id) ? pictureOf(file(`${pictureName(id)}-relief.webp`)) : null]);
  if (!r.ok) throw new Error(`${r.status} ${id}.bin`);
  return { ...readShip(await r.arrayBuffer()), picture, relief };
}
const AGAIN_MS = 30000, coming = new Map();   // one that did not load is tried again after a while (choice)
function fetchShip(n) {
  if (!shipArt.ready) return null;
  if (coming.has(n)) return coming.get(n);
  const job = load(LIST[n]).then((s) => { shipArt.ships[n] = s; shipArt.got++; }, (e) => { console.warn('ships:', e?.message ?? e); setTimeout(() => coming.delete(n), AGAIN_MS); });
  coming.set(n, job); return job;
}
export async function loadFleet(team, fleet) {
  if (!await loadShipArt()) return;
  const e = fleetOk(team, fleet) ? EXTRA.indexOf(fleet) : -1;
  if (e >= 0) await Promise.all(Array.from({ length: NINE }, (_, i) => fetchShip(EXTRA0 + e * NINE + i)));
}
// the finer ones, one job a ship; one that did not come is asked for again the next time
const high = new Map(), highJobs = new Map();
export const highShip = (k) => high.get(k) ?? null;
async function fetchHigh(k) {
  const at = `${repoRoot(new URL('../../', import.meta.url).href)}src/ships/game-high/${LIST[k]}`;
  const [mesh, skin] = await Promise.all(['bin', 'webp'].map(async (x) => { const r = await keepFetch(`${at}.${x}`); if (!r.ok) throw new Error(`${r.status} high ${LIST[k]}.${x}`); return x === 'bin' ? r.arrayBuffer() : r.blob(); }));
  const url = URL.createObjectURL(skin); try { high.set(k, { ...readShip(mesh), picture: await pictureOf(url) }); } finally { URL.revokeObjectURL(url); }
}
export async function loadHigh(team, fleet, on = () => {}) {
  const e = fleetOk(team, fleet) ? EXTRA.indexOf(fleet) : -1, flags = FLAG_IDS.length;
  const own = e >= 0 ? Array.from({ length: NINE - 1 }, (_, i) => EXTRA0 + e * NINE + 1 + i) : [...FLAG_IDS.map((_, i) => FLAGS0 + team * flags + i), ...TYPES3.map((_, i) => FLEET0 + team * TYPES3.length + i)];
  const got = await Promise.all(own.map((k) => {
    if (!highJobs.has(k)) highJobs.set(k, fetchHigh(k).then(() => true, (err) => { console.warn('ships:', err?.message ?? err); highJobs.delete(k); return false; }));
    return highJobs.get(k).then((ok) => { on(); return ok; });
  }));
  return got.every(Boolean);
}
let loading = null;
export function loadShipArt({ fleetsOnly = false } = {}) {
  const to = fleetsOnly ? RIM0 : EXTRA0;
  return (loading ??= !asked() ? Promise.resolve(false) : (async () => {
    const there = (s) => { shipArt.n++; return s; }; shipArt.of = to;
    shipArt.ships = await Promise.all(FACTIONS.map((f) => load(f.ms).then(there)));
    // the others one by one as they come; one that does not load stays dots
    shipArt.all = Promise.all(LIST.slice(FLAGS0, to).map((id, i) =>
      load(id).then((s) => { shipArt.ships[FLAGS0 + i] = s; }, (e) => console.warn('ships:', e?.message ?? e)).then(there)));
    return (shipArt.ready = true);
  })().catch((e) => { console.warn('ships:', e?.message ?? e); if (fleetsOnly) loading = null; return false; }));   // the simulator asks again with the next fight
}

const VS = `#version 300 es
in vec4 pos;               // nose +x, up +y, right-hand side +z; w: an engine's glow
in vec2 uv;
in vec3 normal;
uniform vec4 turn;         // cos, sin of the heading; cos, sin of the bank
uniform vec2 tilt;         // cos, sin
uniform vec4 place;        // middle and half its length, in shares of the target; w: 1 or -1, which way is down
out vec2 vUv; out vec3 vN; out vec3 vP; out vec3 vS; out float vGlow;
vec3 seen(vec3 p) {        // to right, down, towards you
  p = vec3(p.x, p.y * turn.z - p.z * turn.w, p.y * turn.w + p.z * turn.z);
  vec2 g = vec2(p.x * turn.x - p.z * turn.y, p.x * turn.y + p.z * turn.x);
  return vec3(g.x, g.y * tilt.x - p.y * tilt.y, g.y * tilt.y + p.y * tilt.x);
}
uniform float aspect;
uniform vec4 bend;         // how it moves, how far through it, by how much, how calm it is (src/beasts/beasts.js)
${movedGLSL}
void main() {
  vec3 p = seen(moved(pos.xyz, bend)); float near = 1.0 / (1.0 - p.z * 0.16);
  vec2 q = place.xy + p.xy * near * place.z * vec2(1.0, aspect);
  gl_Position = vec4(q.x * 2.0 - 1.0, (q.y * 2.0 - 1.0) * place.w, -p.z * 0.6, 1.0);
  vUv = uv; vN = seen(normal); vP = pos.xyz; vS = p; vGlow = pos.w > 0.0 ? 1.0 : 0.0;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vN; in vec3 vP; in vec3 vS; in float vGlow;
uniform sampler2D colours;
uniform sampler2D relief;  // a beast's fine relief (r, g) and shine (b); what shines by itself (a: 1 none, 0.5 all of it)
uniform float fine;        // 1: it has that
uniform vec3 gain;         // small ships a little brighter, to be read; how much of the team colour is on the hull; 1: its lights keep their own
uniform vec4 team;         // its colour; a: beaten
uniform vec4 bend;
${lidsGLSL}
out vec4 o;
const vec3 L = normalize(vec3(-0.55, -0.6, 0.58)), H = normalize(L + vec3(0.0, 0.0, 1.0));
void main() {
  vec3 c = lids(texture(colours, vUv).rgb, vP, bend), n = normalize(vN);
  if (n.z < 0.0) n = -n;   // the inside, seen through a gap
  float shine = 0.0, lit = 0.0;
  if (fine > 0.5) {        // the relief lies along the texture: which way that runs here, from the pixels beside this one
    vec4 m = texture(relief, vUv); vec3 a = dFdx(vS), b = dFdy(vS); vec2 u = dFdx(vUv), v = dFdy(vUv);
    float det = u.x * v.y - v.x * u.y, s = det < 0.0 ? -1.0 : 1.0; shine = m.b; lit = clamp(2.0 - 2.0 * m.a, 0.0, 1.0);
    vec3 T = (a * v.y - b * u.y) * s, B = (b * u.x - a * v.x) * s; float big = max(dot(T, T), dot(B, B));
    if (big > 0.0) { vec2 q = (m.rg * 2.0 - 1.0) * inversesqrt(big); n = normalize(n * 0.8 + T * q.x - B * q.y); }
  }
  if (fine > 0.5) c = mix(c, team.rgb * max(c.g, 0.75), (1.0 - gain.z) * smoothstep(0.05, 0.14, min(c.g, c.b) - c.r));   // a teal or blue line of light on a building is its team's (violet and amber ones stay)
  float d = max(0.0, dot(n, L)), lum = dot(c, vec3(0.3, 0.59, 0.11)), k = 0.34 + 0.95 * d, sp = pow(max(0.0, dot(n, H)), 28.0 + shine * 30.0) * (0.22 + shine * 0.6), side = 1.0 - max(0.0, n.z);
  float glow = max(vGlow, smoothstep(0.42, 0.7, lum) * smoothstep(0.07, 0.19, c.b - c.r));
  vec3 r = mix(c * k + sp + side * side * 0.3 * team.rgb, mix(team.rgb * 1.25, c * 1.5, gain.z), glow);
  r = mix(r, team.rgb * (dot(r, vec3(0.3, 0.59, 0.11)) * 1.5 + 0.12), gain.y) * gain.x;
  r = mix(r, c * (0.6 + 1.0 * n.z) + sp, lit);
  if (team.a > 0.5) {
    float crack = abs(sin(vP.x * 23.0 + sin(vP.z * 15.0) * 3.0) * sin(vP.z * 20.0 + vP.y * 9.0));
    r = crack < 0.05 ? vec3(1.0, 0.52, 0.28) : vec3((lum * k + sp) * 0.45);
  }
  o = vec4(min(r, 1.0), 1.0);
}`;

export function shipPainter(gl) {
  const p = program(gl, VS, FS);
  const U = Object.fromEntries(['turn', 'tilt', 'place', 'aspect', 'team', 'gain', 'bend', 'colours', 'relief', 'fine'].map((n) => [n, gl.getUniformLocation(p, n)])), A = (n) => gl.getAttribLocation(p, n);
  const own = [], up = (k) => (own[k] ??= upload(shipArt.ships[k]));   // on the graphics card the first time it is drawn
  function upload(s) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, s.mesh, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.index, gl.STATIC_DRAW);
    for (const [n, size, type, off] of [['pos', 4, gl.SHORT, 0], ['uv', 2, gl.UNSIGNED_SHORT, 8], ['normal', 3, gl.BYTE, 12]]) { gl.enableVertexAttribArray(A(n)); gl.vertexAttribPointer(A(n), size, type, true, 16, off); }
    gl.bindVertexArray(null);
    const onCard = (picture) => {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return tex;
    };
    return { vao, tex: onCard(s.picture), relief: s.relief ? onCard(s.relief) : null };
  }
  // many ships: x, y, half in px of a W x H target, whose first row is at the top (flip: for a canvas's own picture)
  function draw(list, W, H, flip = false) {
    gl.useProgram(p); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(U.tilt, Math.cos(TILT), Math.sin(TILT)); gl.uniform1f(U.aspect, W / H); gl.uniform1i(U.colours, 0); gl.uniform1i(U.relief, 1);
    for (const s of list) {
      const h = s.heading ?? 0, b = s.bank ?? 0, l = shipArt.ships[s.k].lods[lodFor(s.half)], o = up(s.k);
      gl.bindVertexArray(o.vao); if (o.relief) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.relief); gl.activeTexture(gl.TEXTURE0); } gl.bindTexture(gl.TEXTURE_2D, o.tex);
      gl.uniform1f(U.fine, o.relief ? 1 : 0);
      gl.uniform4f(U.turn, Math.cos(h), Math.sin(h), Math.cos(b), Math.sin(b)); gl.uniform4f(U.place, s.x / W, s.y / H, s.half / W, flip ? -1 : 1);
      const role = roleOf(s.k); gl.uniform3f(U.gain, role === 'ms' ? 1 : role || s.k >= RIFT0 ? 1.35 : 1.05, role === 'small' ? 0.55 : role === 'rim' ? 0.3 : role === 'flag' && s.k >= EXTRA0 ? 0.22 : 0, OWN.has(s.k) || s.k >= RIFT0 || (s.k >= BEAST0 && s.k < EXTRA0) ? 1 : 0);
      const m = MOVES[s.k - BEAST0]; gl.uniform4f(U.bend, m?.bend ?? 0, s.phase ?? 0, m?.by ?? 0, s.calm ?? 1);
      gl.uniform4f(U.team, s.rgb[0] / 255, s.rgb[1] / 255, s.rgb[2] / 255, s.dead ? 1 : 0);
      gl.drawElements(gl.TRIANGLES, l.n, gl.UNSIGNED_SHORT, l.from * 2);
    }
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
  }
  // all ships of a frame on one sheet, smooth-edged, each in a square of its own: the map then lays each in its place
  // among its dots (gl-dots.js), see-through where it should be. Sets s.cell = [u0, v0, u1, v1]; returns the texture.
  const MAX = 2048; let S = null;
  function sheet(list) {
    let scale = 1, size;
    const pack = () => {   // rows, tallest first
      let x = 0, y = 0, row = 0, w = 0;
      for (const s of [...list].sort((a, b) => b.half - a.half)) {
        const c = Math.min(MAX, Math.ceil(s.half * scale * ROOM * 2) + 2);
        if (x + c > MAX) { x = 0; y += row; row = 0; }
        s.at = [x, y, c]; x += c; row = Math.max(row, c); w = Math.max(w, x);
      }
      return [w, y + row];
    };
    while ((size = pack())[1] > MAX) scale *= 0.8;
    if (!S || S.w < size[0] || S.h < size[1]) {
      const up = (v, was) => Math.max(was ?? 0, Math.min(MAX, Math.ceil(v / 256) * 256)), w = up(size[0], S?.w), h = up(size[1], S?.h);
      if (S) { gl.deleteFramebuffer(S.many); gl.deleteFramebuffer(S.one); gl.deleteRenderbuffer(S.colour); gl.deleteRenderbuffer(S.depth); gl.deleteTexture(S.tex); }
      const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = (f) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); return r; };
      S = { w, h, colour: rb(gl.RGBA8), depth: rb(gl.DEPTH_COMPONENT16), many: gl.createFramebuffer(), one: gl.createFramebuffer(), tex: gl.createTexture() };
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.many); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, S.colour); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, S.depth);
      gl.bindTexture(gl.TEXTURE_2D, S.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.tex, 0);
    }
    const { w, h } = S;
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.many); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    draw(list.map((s) => { const [x, y, c] = s.at; s.cell = [(x + 1) / w, (y + 1) / h, (x + c - 1) / w, (y + c - 1) / h]; return { ...s, x: x + c / 2, y: y + c / 2, half: (c - 2) / 2 / ROOM }; }), w, h);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.one); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return S.tex;
  }
  return { draw, sheet };
}

// for 2D canvases (menus, the guide, Watch, ?gl=0): small ones are kept, by heading in 128 steps
let desk = null; const kept = new Map(), TURN = Math.PI * 2;
export function shipPicture(ship, px) {
  if (desk === null) {
    desk = false;
    try { const c = document.createElement('canvas'), gl = c.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true }); if (gl) desk = { c, gl, painter: shipPainter(gl) }; } catch (e) { console.warn('ships:', e?.message ?? e); }
  }
  if (!desk || desk.gl.isContextLost()) return null;
  const small = px <= 96 && ship.phase == null;   // one that moves looks different each time
  px = Math.min(1024, small ? Math.ceil(px / 16) * 16 : Math.ceil(px));
  let { heading = 0 } = ship, key = '';
  if (small) {
    const step = ((Math.round(heading / TURN * 128) % 128) + 128) % 128; heading = step / 128 * TURN; key = `${ship.k} ${px} ${step} ${ship.dead ? 1 : 0} ${ship.rgb}`;
    const had = kept.get(key); if (had) return had;
  }
  const { c, gl, painter } = desk;
  if (c.width !== px) c.width = c.height = px;
  gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  painter.draw([{ ...ship, bank: small ? 0 : ship.bank, heading, x: px / 2, y: px / 2, half: px / 2 / ROOM }], px, px, true);
  if (!small) return c;
  const copy = document.createElement('canvas'); copy.width = copy.height = px; copy.getContext('2d').drawImage(c, 0, 0);
  if (kept.size > 600) kept.clear();
  kept.set(key, copy);
  return copy;
}
