// Last Man Standing: the Wing halls' pieces as solid models (docs/lms/wings.md, "The pieces in 3D"; Phex: "serious high quality
// models and textures"): nine hearts, ten works, four trophies, built by code in Blender (tools/blender/hall.py), made light by
// tools/model-kit/hall.mjs. They wear the Wing's two colours and its metal. The frame, member lights, team plate and sky stay
// dots (hall-art.js) and are drawn into the same picture, so what stands behind a piece is hidden by it.
//
//   drawHall(g, model, w, h, t, view)   as drawStruct (struct-art.js), for a hallModel or a pieceModel: with its pieces, or in dots
//                                       alone where there is no WebGL2
//   hallArt.has(id)     the piece is here; the first question fetches it ('heart-clock', 'work-yard', 'trophy-wreck')
//   hallArt.version     goes up when one arrives: make the model again (hall-art.js then leaves its dots out)
//   hallArt.fetch(id)   fetches it; resolves true when it is here
//   PIECES, MOVES       every piece; what turns in it (the packer keeps those parts apart)
//
// ?ships=0 leaves the halls in dots, like the ships.
import { eachDot, dotColour, drawStruct, ART_PAL } from './struct-art.js';
import { steady, steadyFetch } from '../../src/res/steady.js';
import { program } from '../../src/engine/program.js';

export const PIECES = Object.freeze(['forge', 'cage', 'binary', 'hole', 'crystal', 'clock', 'eye', 'maw', 'abyss'].map((k) => `heart-${k}`)
  .concat(['ringworld', 'swarm', 'yard', 'dish', 'spire', 'garden', 'statue', 'arch', 'archive', 'forge'].map((k) => `work-${k}`), ['banner', 'wreck', 'shard', 'vault'].map((k) => `trophy-${k}`)));

// a part's name (its start) -> how it moves: spin, turns a second in radians round its own upright; world: round the piece's
// instead; sway: to and fro by that much; bob: up and down along its own axis (x: outwards)
export const MOVES = {
  'heart-clock': { Wheel1: { spin: 0.25 }, Wheel2: { spin: -0.4 }, Wheel3: { spin: 0.6 }, Gear0: { spin: 0.5 }, Gear1: { spin: -0.8 }, Gear2: { spin: 0.8 }, Gear3: { spin: -0.6 }, Gear4: { spin: 1 }, Gear5: { spin: -1 }, Gear6: { spin: 0.7 }, Balance: { sway: 0.9, pace: 4 } },
  'heart-forge': { Shell: { spin: 0.12 }, Belt: { spin: -0.2 } },
  'heart-cage': { Bar: { spin: 0.2, world: true }, Belt: { spin: 0.2 } },
  'heart-binary': { Bar: { spin: 0.4 }, Stream: { spin: 0.4 }, Hoop: { spin: -0.15 } },
  'heart-hole': { Disc: { spin: -0.7 } },
  'heart-crystal': { Orbit: { spin: 0.5 }, Stone: { spin: -0.2 }, Seed: { spin: -0.2 } },
  'heart-eye': { Ball: { sway: 0.18, pace: 0.7, world: true }, Lids: { sway: 0.18, pace: 0.7, world: true } },
  'heart-maw': { Jaw: { bob: 0.05, pace: 1.6 } },
  'heart-abyss': { Arm: { spin: 0.16, world: true } },
  'work-ringworld': { Band: { spin: 0.2 }, Shades: { spin: -0.35 } },
  'work-swarm': { Mirror: { spin: 0.18, world: true }, Orbits: { spin: -0.25 } },
  'work-dish': { Bowl: { spin: 0.3, world: true } },
  'work-spire': { Lamp: { spin: 1.2 } },
  'work-statue': { Rings: { spin: 0.4 }, Ship: { spin: 0.5, world: true } },
  'work-arch': { Light: { spin: -0.8 } },
  'work-archive': { Orbit: { spin: 0.6 } },
  'work-forge': { Hammer: { bob: 0.07, pace: 5, x: true } },
  'trophy-shard': { Shard: { bob: 0.03, pace: 1.4 } },
};
export const moveOf = (id, name) => { const m = MOVES[id] ?? {}; return m[Object.keys(m).find((k) => name.startsWith(k))] ?? null; };

const METAL = { steel: [0.74, 0.82, 0.96], hull: [0.52, 0.60, 0.80], gold: [1, 0.80, 0.42], dark: [0.34, 0.38, 0.50] };   // over the brushed steel
const file = (n) => new URL(`../../src/builds/hall/${n}`, import.meta.url).href;
const pictureOf = (url) => steady(async () => { const p = new Image(); p.src = url; await p.decode(); return p; });

// ---------- the files (their layout: tools/model-kit/hall.mjs) ----------
export function readPiece(buffer, id = '') {
  const h = new Uint32Array(buffer, 0, 5);
  if (h[0] !== 0x314c4148) throw new Error(`${id}: not a hall piece`);
  const [, corners, far, near, words] = h, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, words))), at = 20 + words;
  return { ...head, corners, mesh: new Uint8Array(buffer, at, corners * 20), index: new Uint16Array(buffer, at + corners * 20, near + far), near, far };
}
const AGAIN_MS = 30000, here = new Map(), coming = new Map(); let looks = null, off = null;
const isOff = () => (off ??= (() => { try { return new URLSearchParams(location.search).get('ships') === '0'; } catch { return true; } })());
export const hallArt = {
  version: 0,
  has(id) { if (here.has(id) && desk !== false) return true; hallArt.fetch(id); return false; },
  fetch(id) {
    if (here.has(id)) return Promise.resolve(true);
    if (isOff() || desk === false || !PIECES.includes(id)) return Promise.resolve(false);
    if (!coming.has(id)) coming.set(id, (async () => {
      try {
        looks ??= Promise.all(['colours.webp', 'relief.webp'].map((n) => pictureOf(file(n)))); looks.catch(() => { looks = null; });
        const [r, pics] = await Promise.all([steadyFetch(file(`${id}.bin`)), looks]);
        if (!r.ok) throw new Error(`${r.status} ${id}.bin`);
        here.set(id, readPiece(await r.arrayBuffer(), id)); pictures = pics; hallArt.version++; return true;
      } catch (e) { console.warn('hall:', e?.message ?? e); setTimeout(() => coming.delete(id), AGAIN_MS); return false; }
    })());
    return coming.get(id);
  },
};
let pictures = null;

// ---------- drawing ----------
const PARTS = 16;
// the view of eachDot (struct-art.js): x to the right, y up, z away from you
const VIEW = `
uniform vec4 look;   // cos, sin of the yaw; cos, sin of the pitch
uniform vec4 fit;    // middle, and one unit's length, in shares of half the picture; w: 1 / its aspect
vec3 seen(vec3 p) { float x = p.x * look.x - p.z * look.y, z = p.x * look.y + p.z * look.x; return vec3(x, p.y * look.z - z * look.w, p.y * look.w + z * look.z); }`;
const VS = `#version 300 es
in vec3 pos; in float mat; in vec2 uv; in vec3 normal; in float part; in vec3 colour;
${VIEW}
uniform mat4 parts[${PARTS}]; uniform vec4 stand;   // where the piece stands; its size
uniform float wide;                                 // one texture unit in the file
out vec2 vUv; out vec3 vN; out vec3 vS; out vec3 vC; flat out int vM;
void main() {
  mat4 M = parts[int(part)]; vec3 p = seen((M * vec4(pos, 1.0)).xyz * stand.w + stand.xyz); float k = 3.2 / (3.2 + p.z);
  gl_Position = vec4(fit.x + p.x * fit.z * k * fit.w, fit.y + p.y * fit.z * k, clamp(p.z * 0.3, -0.99, 0.99), 1.0);
  vUv = uv * wide; vN = seen(mat3(M) * normal); vS = p; vC = colour; vM = int(mat + 0.5);
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 vUv; in vec3 vN; in vec3 vS; in vec3 vC; flat in int vM;
uniform sampler2DArray colours, relief;
uniform vec3 A, B, metal; uniform float time;
out vec4 o;
const vec3 L = normalize(vec3(-0.5, 0.65, -0.62)), RIM = normalize(vec3(0.75, 0.15, 0.6));
vec3 sky(vec3 r, float rough) {   // what a metal mirrors: a dark hall with a bright band overhead and a blue one behind
  float s = mix(0.08, 0.5, rough), up = smoothstep(-s, s, r.y - 0.35) * smoothstep(1.0 + s, 0.75 - s, r.y), low = smoothstep(s, -s, r.y + 0.1);
  return mix(vec3(0.10, 0.12, 0.18), vec3(1.15, 1.08, 1.0), up * (1.0 - rough * 0.35)) + vec3(0.10, 0.20, 0.45) * low * 0.7 + vec3(0.25, 0.42, 0.9) * pow(max(0.0, dot(r, RIM)), mix(12.0, 3.0, rough));
}
void main() {
  vec3 n = normalize(vN); if (n.z > 0.0) n = -n;
  if (vM >= 5) {   // what shines by itself: its picture gives the pattern, the Wing the colour
    vec3 e = vM == 6 ? texture(colours, vec3(vUv, 6.0)).rgb : texture(colours, vec3(vUv + time * 0.01, 5.0)).rgb; float l = dot(e, vec3(0.3, 0.5, 0.2)), rim = 1.0 + n.z;
    vec3 c = vM <= 7 ? A : vM <= 9 ? B : vM == 10 ? vec3(1.0, 0.36, 0.08) : vec3(1.0, 0.80, 0.48);
    if (vM == 8 || vM == 11) l = 0.62;
    vec3 r = c * (0.45 + 1.25 * l) + pow(l, 2.0) * 0.55 * (vM == 8 || vM == 11 ? 0.5 : 1.0); r *= 1.0 - rim * rim * 0.45;
    if (vM == 7) { float sp = pow(max(0.0, dot(reflect(vec3(0.0, 0.0, 1.0), n), L)), 60.0), a = 0.20 + 0.5 * pow(rim, 2.0) + l * 0.12; o = vec4(pow(c * (0.35 + l * 0.5 + rim * 0.4), vec3(1.0 / 2.2)) * a + sp * 0.7, min(1.0, a + sp * 0.7)); return; }
    o = vec4(pow(min(r, 1.0), vec3(1.0 / 2.2)), 1.0); return;
  }
  vec3 q = vec3(vUv, float(vM)), t = texture(colours, q).rgb, m = texture(relief, q).rgb;
  vec3 a = dFdx(vS), b = dFdy(vS); vec2 u = dFdx(vUv), v = dFdy(vUv);
  float det = u.x * v.y - v.x * u.y, s = det < 0.0 ? -1.0 : 1.0;
  vec3 T = (a * v.y - b * u.y) * s, Bi = (b * u.x - a * v.x) * s; float big = max(dot(T, T), dot(Bi, Bi));
  if (big > 0.0) { vec2 k = (m.rg * 2.0 - 1.0) * inversesqrt(big); n = normalize(n * 0.8 + T * k.x + Bi * k.y); }
  vec3 c = pow(t, vec3(2.2)) * vC; if (vM == 0) c *= metal;
  float rough = 1.0 - m.b, shiny = vM <= 1 ? 1.0 : vM == 2 ? 0.4 : 0.0, d = max(0.0, dot(n, L)), back = max(0.0, dot(n, RIM));
  vec3 r = reflect(vec3(0.0, 0.0, 1.0), n); float sp = pow(max(0.0, dot(r, L)), mix(70.0, 6.0, rough)) * mix(1.6, 0.25, rough), edge = pow(1.0 + n.z, 4.0);
  vec3 body = c * (0.22 + 0.14 * n.y + d * vec3(2.0, 1.86, 1.64) + back * vec3(0.3, 0.45, 0.9));
  vec3 seenIn = sky(r, rough) * mix(vec3(0.04), c * 1.7, shiny) + sp * mix(vec3(0.25), c * 1.6 + 0.05, shiny);
  vec3 f = body * (1.0 - shiny * 0.55) + seenIn + edge * 0.10 * sky(r, rough);
  if (vM == 2) f += pow(texture(colours, vec3(vUv, 7.0)).rgb, vec3(2.0)) * 2.2;   // lit windows
  f = f * (1.0 + f * 0.25) / (1.0 + f * 0.75);
  o = vec4(pow(min(f * 1.25, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;
// the dots, in the same picture: soft ones, added
const DVS = `#version 300 es
in vec4 at; in vec4 tint;   // x, y in shares of half the picture, how far away, how wide in px; colour and strength
out vec4 vT; void main() { gl_Position = vec4(at.xy, clamp(at.z * 0.3, -0.99, 0.99), 1.0); gl_PointSize = at.w; vT = tint; }`;
const DFS = `#version 300 es
precision mediump float; in vec4 vT; out vec4 o;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
  if (vT.a > 1.0) { float g = (1.0 - d) * (1.0 - d) * (vT.a - 2.0); o = vec4(vT.rgb * g, g * 0.5); return; }   // a piece's halo
  float a = d < 0.45 ? mix(1.0, 0.35, clamp((d - 0.18) / 0.27, 0.0, 1.0)) : 0.35 * (1.0 - d) / 0.55; a *= vT.a;
  o = vec4(mix(vT.rgb, vec3(1.0), clamp(1.0 - d / 0.18, 0.0, 1.0)) * a, a * 0.6); }`;

let desk = null;   // one WebGL2 canvas for all halls; false: there is none
function makeDesk() {
  if (desk !== null && !(desk && desk.gl.isContextLost())) return desk;
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return (desk = false);
    const p = program(gl, VS, FS), d = program(gl, DVS, DFS), U = (n) => gl.getUniformLocation(p, n);
    const layers = (pic, n) => {   // a strip of square pictures, one above the other
      const px = pic.width, tex = gl.createTexture(), cv = document.createElement('canvas'); cv.width = px; cv.height = px * n; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(px) + 1, gl.RGBA8, px, px, n);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, px, px, n, gl.RGBA, gl.UNSIGNED_BYTE, x.getImageData(0, 0, px, px * n).data); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const f = gl.getExtension('EXT_texture_filter_anisotropic'); if (f) gl.texParameterf(gl.TEXTURE_2D_ARRAY, f.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return tex;
    };
    desk = { c, gl, p, d, own: new Map(), colours: layers(pictures[0], 8), relief: layers(pictures[1], 5), at: new Float32Array(0),
      U: Object.fromEntries(['look', 'fit', 'parts', 'stand', 'wide', 'colours', 'relief', 'A', 'B', 'metal', 'time'].map((n) => [n, U(n)])), most: gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1], dots: gl.createBuffer(), dotVao: gl.createVertexArray() };
    gl.bindVertexArray(desk.dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, desk.dots);
    for (const [n, off2] of [['at', 0], ['tint', 16]]) { const a = gl.getAttribLocation(d, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 32, off2); }
    gl.bindVertexArray(null);
  } catch (e) { console.warn('hall:', e?.message ?? e); desk = false; }
  if (!desk) hallArt.version++;   // back to dots
  return desk;
}
function upload(id) {
  const { gl, p, own } = desk; if (own.has(id)) return own.get(id);
  const s = here.get(id), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, s.mesh, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.index, gl.STATIC_DRAW);
  for (const [n, size, type, norm, at] of [['pos', 3, gl.SHORT, true, 0], ['mat', 1, gl.SHORT, false, 6], ['uv', 2, gl.SHORT, true, 8], ['normal', 3, gl.BYTE, true, 12], ['part', 1, gl.BYTE, false, 15], ['colour', 3, gl.UNSIGNED_BYTE, true, 16]]) {
    const a = gl.getAttribLocation(p, n); if (a < 0) continue; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, type, norm, 20, at); }
  gl.bindVertexArray(null); own.set(id, vao); return vao;
}
// one part's place now: turned round an axis through a point, or moved along it; the file is one long in every direction, so `size` too
const M4 = new Float32Array(16 * PARTS);
function pose(s, id, t) {
  s.parts.forEach((q, i) => {
    const m = q.name ? moveOf(id, q.name) : null, o = i * 16; let a = 0, b = 0;
    if (m) { const w = Math.sin(t * (m.pace ?? 1) + (m.x ? i * 1.05 : 0)); a = (m.spin ?? 0) * t + (m.sway ?? 0) * w; b = (m.bob ?? 0) * (0.5 + 0.5 * w); }
    const [x, y, z] = m?.x ? q.out : m?.world ? [0, 1, 0] : q.up, c = Math.cos(a), n = Math.sin(a), k = 1 - c, at = m?.world ? [0, 0, 0] : q.at;
    const R = [c + x * x * k, y * x * k + z * n, z * x * k - y * n, x * y * k - z * n, c + y * y * k, z * y * k + x * n, x * z * k + y * n, y * z * k - x * n, c + z * z * k];
    for (let r = 0; r < 3; r++) { for (let col = 0; col < 3; col++) M4[o + col * 4 + r] = R[col * 3 + r] * s.size; M4[o + r * 4 + 3] = 0; M4[o + 12 + r] = at[r] - (R[r] * at[0] + R[3 + r] * at[1] + R[6 + r] * at[2]) + [x, y, z][r] * b; }
    M4[o + 15] = 1;
  });
  return M4.subarray(0, s.parts.length * 16);
}
const lin = (rgb) => rgb.map((v) => (v / 255) ** 2.2);
const HALO = /^heart-(?!eye|maw)|-(swarm|arch|ringworld)$/;   // what burns in its middle
const FAR_PX = 70;   // a piece narrower than that on the picture: its light mesh (choice)

export function drawHall(g, model, w, h, t, v = {}) {
  const flat = v;   // dots alone look the same from above and from below; solid pieces are seen from above
  v = { ...v, pitch: -(v.pitch ?? 0.32) };
  const at = (model.pieces ?? []).filter((p) => here.has(p.id));
  if (!at.length || !makeDesk()) return drawStruct(g, model, w, h, t, flat);
  const { c, gl, p, d, U } = desk, T = g.getTransform?.(), sharp = Math.min(3, Math.hypot(T?.a ?? 1, T?.b ?? 0)), scale = Math.min(sharp, 1280 / Math.max(w, h)), W = Math.max(8, Math.round(w * scale)), H = Math.max(8, Math.round(h * scale));
  if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
  gl.viewport(0, c.height - H, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, c.height - H, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const yaw = v.yaw ?? t * 0.35, pitch = v.pitch, unit = Math.min(w, h) * 0.4 * (v.zoom ?? 1), dy = (v.dy ?? 0) * h;
  gl.useProgram(p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, desk.relief); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, desk.colours); gl.uniform1i(U.colours, 0); gl.uniform1i(U.relief, 1);
  gl.uniform4f(U.look, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)); gl.uniform4f(U.fit, 0, -dy / h * 2, unit / h * 2, h / w); gl.uniform1f(U.time, t % 1000);
  for (const glass of [false, true]) {
    if (glass) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else gl.disable(gl.BLEND);
    for (const q of at) {
      const s = here.get(q.id), far = unit * q.k * 2 * scale < FAR_PX, [from, n, clear] = far ? [s.near, s.far, s.farGlass] : [0, s.near, s.nearGlass];
      const count = glass ? clear : n - clear; if (!count) continue;
      gl.bindVertexArray(upload(q.id)); gl.uniformMatrix4fv(U.parts, false, pose(s, q.id, t + q.k * 7)); gl.uniform1f(U.wide, s.uv);
      let [x, y, z] = q.p; if (q.spin) { const a = q.spin * t, ca = Math.cos(a), sa = Math.sin(a); [x, z] = [x * ca - z * sa, x * sa + z * ca]; }
      gl.uniform4f(U.stand, x, y, z, q.k); gl.uniform3fv(U.A, lin(ART_PAL[q.a] ?? ART_PAL.sky)); gl.uniform3fv(U.B, lin(ART_PAL[q.b] ?? ART_PAL.mint)); gl.uniform3fv(U.metal, METAL[q.metal] ?? METAL.steel);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, (from + (glass ? n - clear : 0)) * 2);
    }
  }
  // the dots among them, and a halo behind each piece in the Wing's colour
  if (desk.at.length < (model.n + at.length) * 8) desk.at = new Float32Array((model.n + at.length) * 8);
  let n = 0; const D = desk.at, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  for (const q of at) {
    if (!HALO.test(q.id)) continue;
    const [x, y, z] = q.p, X = x * cy - z * sy, Z0 = x * sy + z * cy, Z = y * sp + Z0 * cp, k = 3.2 / (3.2 + Z), col = ART_PAL[q.a] ?? ART_PAL.sky;
    D.set([X * unit * k / w * 2, ((y * cp - Z0 * sp) * unit * k - dy) / h * 2, Z, Math.min(desk.most, q.k * unit * k * 2.9 * scale), col[0] / 255, col[1] / 255, col[2] / 255, 2.42 + 0.06 * Math.sin(t * 2)], n); n += 8;
  }
  eachDot(model, w, h, t, v, (sx, sy, r, ci, a, z) => { const col = dotColour(ci, v.team); D[n] = sx / w * 2 - 1; D[n + 1] = 1 - sy / h * 2; D[n + 2] = z; D[n + 3] = Math.max(1, r * 2 * scale); D[n + 4] = col[0] / 255; D[n + 5] = col[1] / 255; D[n + 6] = col[2] / 255; D[n + 7] = a; n += 8; });
  gl.useProgram(d); gl.bindVertexArray(desk.dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, desk.dots); gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, n), gl.STREAM_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, n / 8);
  gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true);
  g.drawImage(c, 0, 0, W, H, 0, 0, w, h);
}
