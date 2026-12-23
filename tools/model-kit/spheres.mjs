// Builds the Orb fleet, the grey spheres, by code: no picture-to-model service (docs/ships.md, "The fleet"):
//
//   node tools/model-kit/spheres.mjs --modules <node_modules> <out folder> [<ship id> ...]
//   FULL=1 in front: the full set, 4K textures and rounder shapes; without it the light set, as before
//
// Writes <out>/<id>/<id>.glb (one mesh; 2K colour, relief and metal textures) and <id>-low.glb (few faces, sharp edges, for the dot
// highlights). Nose +z, up +y. Prints which end is wider: the entry's `front`. The same seed gives the same ship every time. <node_modules>: as for finish.mjs.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';

const args = process.argv.slice(2), at = args.indexOf('--modules'), NM = at >= 0 ? args.splice(at, 2)[1] : '';
const [OUT, ...PICK] = args;
if (!NM || !OUT) { console.error('usage: node tools/model-kit/spheres.mjs --modules <node_modules> <out folder> [<ship id> ...]'); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(join(NM, 'x.js')).resolve(name))); return name === 'sharp' ? x.default : x; };
const { Document, NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS, EXTTextureWebP } = await load('@gltf-transform/extensions');
const { meshopt } = await load('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await load('meshoptimizer'), sharp = await load('sharp');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, z) { // smooth, 0 to 1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), L = (s, t, w) => s + (t - s) * w;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), a), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c);
}
const cloud = (x, y, z) => noise(x, y, z) * 0.5 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.2;

// ---- the texture: two discs (the ball's upper and lower half), then tiles for the metal parts ----
const PX = 2048, S = process.env.FULL ? 2 : 1, TX = PX * S; // PX: the units the tiles are laid out in; TX: the texture's pixels
const TILE = { // x, y, w, h in pixels; parts keep a margin inside
  pipe: [0, 1024, 1024, 384], red: [1024, 1024, 512, 384], slate: [0, 1408, 1024, 384], works: [1024, 1408, 512, 384], dark: [1536, 1024, 256, 256], glow: [1792, 1024, 256, 256], city: [1536, 1280, 512, 384],
};
// The big plates of a half ball: where a point lies, and how far the nearest seam is (in radii)
function plates(x, y, z) {
  const lat = Math.asin(clamp(y, -1, 1)), lon = Math.atan2(x, z), side = Math.acos(clamp(Math.abs(x), 0, 1)); // side: angle from the ball's flank
  let id, d;
  const HATCH = 0.62, INNER = 0.36; // the half-round plate that stands on the belt, on each flank
  if (side < HATCH) { d = HATCH - side; if (side > INNER) { const a = Math.atan2(y, z), s = Math.PI / 5, k = Math.round(a / s); d = Math.min(d, side - INNER, Math.abs(a - k * s) * side + (k === 0 ? 9 : 0)); id = 40 + Math.floor(a / s) + 10 * (x > 0); } else { d = Math.min(d, INNER - side); id = 60 + (x > 0); } }
  else {
    d = side - HATCH;
    const bands = [0.4, 0.86, 1.3], b = bands.filter((v) => lat > v + 0.09 * Math.sin(lon * 2 + v * 5)).length, n = [9, 7, 4, 1][b];
    for (const v of bands) d = Math.min(d, Math.abs(lat - v - 0.09 * Math.sin(lon * 2 + v * 5)));
    if (n > 1) { const lean = [0.0, 0.5, -0.6][b], w = (lon + lean * (lat - 0.4) + b * 0.4) / TAU * n, f = w - Math.floor(w); d = Math.min(d, Math.min(f, 1 - f) * TAU / n * Math.cos(lat)); id = b * 12 + ((Math.floor(w) % n) + n) % n; } else id = 36;
  }
  return [id, d, lat, lon];
}
async function paint() {
  const buf = Buffer.alloc(TX * TX * 3), high = new Float32Array(TX * TX), kind = Buffer.alloc(TX * TX * 3); // colour; height for the relief; roughness (green) and metal (blue)
  const set = (i, r, g, b, h = 1, metal = 0.6, rough = 0.55) => { buf[i] = clamp(r, 0, 255); buf[i + 1] = clamp(g, 0, 255); buf[i + 2] = clamp(b, 0, 255); high[i / 3] = h; kind[i + 1] = clamp(rough) * 255; kind[i + 2] = clamp(metal) * 255; };
  for (let half = 0; half < 2; half++) for (let py = 0; py < 1024 * S; py++) for (let px = 0; px < 1024 * S; px++) {
    const u = ((px + 0.5) / S - 512) / 500, v = ((py + 0.5) / S - 512) / 500, r = Math.min(1.02, Math.hypot(u, v)), a = r * Math.PI / 2, s = r > 1e-4 ? Math.sin(a) / Math.hypot(u, v) : 0, x = u * s, z = v * s, y = Math.max(0, Math.cos(a));
    const [id, d, lat, lon] = plates(x, y, z), up = half === 0;
    const wear = cloud(x * 5 + 9, y * 5 + half * 7, z * 5), fine = noise(x * 90, y * 90, z * 90), run = noise(lon * 34, lat * 2.2, half * 5), tone = hash(id, 3, half + 1) - 0.5;
    let k = 1 + tone * 0.16 + (wear - 0.5) * 0.36 + (fine - 0.5) * 0.09 + (run - 0.5) * 0.2 * Math.cos(lat);
    // small plates inside the big ones, faint
    const cells = 13, row = Math.floor(lat * cells), ring = Math.max(3, Math.round(TAU * Math.cos((row + 0.5) / cells) * cells * 0.7)), w = (lon / TAU + 0.5) * ring + hash(row, 1, 2) * 3, fr = w - Math.floor(w), fl = lat * cells - row;
    const small = Math.min(Math.min(fr, 1 - fr) * TAU / ring * Math.cos(lat), Math.min(fl, 1 - fl) / cells);
    k *= (1 - 0.13 * (1 - step(0.0012, 0.0035, small))) * (0.97 + 0.06 * hash(row, Math.floor(w), 5));
    if (hash(row, Math.floor(w), 11) > 0.955 && fl > 0.42 && fl < 0.54 && fr > 0.25 && fr < 0.7) k *= 0.3; // a dark slit here and there
    k *= mix(0.3, 1, step(0.003, 0.0065, d)); if (d > 0.0065 && d < 0.0105) k *= 1.22; // the big seam and its worn lip
    if (d < 0.05) k *= 1 - 0.12 * (1 - d / 0.05) * wear;
    k *= mix(0.72, 1, step(0.05, 0.22, lat)); // grime above and below the belt
    const c = up ? [114, 120, 130] : [37, 40, 46], rust = up ? step(0.66, 0.78, wear + (run - 0.5) * 0.3) * 0.25 : 0;
    set((py * TX + px + half * 1024 * S) * 3, c[0] * k * (1 + rust * 0.25), c[1] * k * (1 - rust * 0.05), c[2] * k * (1 - rust * 0.25), step(0.0015, 0.0065, d) * 2.2 + step(0.001, 0.0035, small) * 0.5 + tone * 0.6 + fine * 0.12, up ? 0.62 - rust : 0.5, 0.42 + (wear - 0.5) * 0.5 + rust * 0.5);
  }
  const fill = ([X, Y, W, H], f) => { for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) set(((Y * S + y) * TX + X * S + x) * 3, ...f(x / S / W, y / S / H, x / S, y / S)); };
  const wrap = (u, s) => [Math.cos(u * TAU) * s, Math.sin(u * TAU) * s]; // around a pipe without a join
  const pipe = (col, rough) => (l, a, x, y) => { // l along, a around
    const [p, q] = wrap(a, 1.2), n = cloud(l * 14, p + 5, q + 5), f = noise(x * 0.6, y * 0.6, 1), seg = Math.floor(l * 11), e = Math.abs(l * 11 - Math.round(l * 11));
    let k = 0.78 + n * 0.5 + (f - 0.5) * 0.12 + (hash(seg, 4, 4) - 0.5) * 0.16; if (e < 0.03) k *= 0.45; else if (e < 0.05) k *= 1.2;
    const chip = rough ? step(0.56, 0.62, n + (f - 0.5) * 0.2) : 0; return [...col.map((c, i) => mix(c, [58, 58, 60][i], chip) * k), (e < 0.03 ? 0 : 1.4) + f * 0.12 - chip * 0.3, rough ? mix(0.15, 0.7, chip) : 0.75, rough ? 0.6 : 0.4 + n * 0.25];
  };
  fill(TILE.pipe, pipe([66, 70, 76], false)); fill(TILE.red, pipe([148, 52, 36], true));
  fill(TILE.slate, (l, a, x, y) => { const [p, q] = wrap(a, 2.4), n = cloud(p + 9, q + 9, l * 9), e = Math.abs(l * 16 - Math.round(l * 16)); let k = 0.74 + n * 0.5 + (noise(x * 0.7, y * 0.7, 2) - 0.5) * 0.1 + (hash(Math.floor(l * 16), 8, 1) - 0.5) * 0.12; if (e < 0.018) k *= 0.42; else if (e < 0.03) k *= 1.18; return [86 * k, 92 * k, 100 * k, (e < 0.018 ? 0 : 1.4) + n * 0.4, 0.65, 0.34 + n * 0.3]; });
  const R = random(5), bits = Array.from({ length: 420 }, () => [R(), R(), 0.01 + R() * 0.07, 0.01 + R() * 0.07, 0.45 + R() * 0.9]);
  const works = new Float32Array(512 * 384).fill(0.55); for (const [x, y, w, h, k] of bits) for (let j = Math.floor(y * 384); j < Math.min(384, (y + h) * 384); j++) for (let i = Math.floor(x * 512); i < Math.min(512, (x + w) * 512); i++) works[j * 512 + i] = j < y * 384 + 2 ? k * 1.35 : j > (y + h) * 384 - 2 ? k * 0.45 : k;
  fill(TILE.works, (l, a, x, y) => { const k = works[Math.floor(y) * 512 + Math.floor(x)] * (0.85 + noise(x * 0.3, y * 0.3, 3) * 0.3); return [66 * k, 70 * k, 76 * k, works[Math.floor(y) * 512 + Math.floor(x)] * 2.4, 0.7, 0.45]; });
  fill(TILE.city, (l, a, x, y) => { x = Math.floor(x); y = Math.floor(y); const cx = Math.floor(x / 5), cy = Math.floor(y / 7), on = x % 5 > 1 && y % 7 > 2 && x % 5 < 4 && y % 7 < 5, h = hash(cx, cy, 6), f = 0.8 + noise(x * 0.1, y * 0.1, 4) * 0.5; return on && h > 0.56 ? (h > 0.7 ? [214, 240, 255, 0.4, 0, 1] : [255, 222, 160, 0.4, 0, 1]) : [40 * f, 45 * f, 50 * f, 1, 0.5, 0.6]; });
  fill(TILE.dark, () => [16, 17, 20, 1, 0.2, 0.8]); fill(TILE.glow, () => [214, 240, 255, 1, 0, 1]);
  const relief = Buffer.alloc(TX * TX * 3), at = (x, y) => high[Math.min(TX - 1, Math.max(0, y)) * TX + Math.min(TX - 1, Math.max(0, x))];
  for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) { const n = norm([(at(x - 1, y) - at(x + 1, y)) * 0.55 * S, (at(x, y + 1) - at(x, y - 1)) * 0.55 * S, 1]); for (let k = 0; k < 3; k++) relief[(y * TX + x) * 3 + k] = Math.round((n[k] * 0.5 + 0.5) * 255); }
  const pack = (b, quality, size = TX) => sharp(b, { raw: { width: TX, height: TX, channels: 3 } }).resize(size).webp({ quality }).toBuffer(); // relief and metal stay 2K, as Sogni's full models have them: nine ships at 4K times three fill the memory
  return { colour: await pack(buf, 88), relief: await pack(relief, 90, PX), kind: await pack(kind, 85, PX) };
}

// ---- shapes ----
class Mesh {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  // a grid of points f(u, v) -> [position, normal]; uv(u, v) -> 0..1 inside a tile
  grid(nu, nv, f, uv) { if (!this.low && nu >= 8) { nu *= S; if (nv > 1) nv *= S; }
    const o = this.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, n] = f(i / nu, j / nv); this.p.push(...p); this.n.push(...n); this.t.push(...uv(i / nu, j / nv)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, e = c + 1; this.i.push(a, b, c, b, e, c); }
  }
  // what make() adds comes in turned (three rows), k times as large and moved
  put({ at = [0, 0, 0], k = 1, turn = AX }, make) {
    const o = this.p.length; make(this); const by = (v) => turn.map((q) => q[0] * v[0] + q[1] * v[1] + q[2] * v[2]);
    for (let i = o; i < this.p.length; i += 3) { const p = by(this.p.slice(i, i + 3)), n = by(this.n.slice(i, i + 3)); for (let q = 0; q < 3; q++) { this.p[i + q] = p[q] * k + at[q]; this.n[i + q] = n[q]; } }
  }
  // every face looks the way its corners' normals point; faces without an area go
  facing() {
    const P = (k) => this.p.slice(k * 3, k * 3 + 3), N = (k) => this.n.slice(k * 3, k * 3 + 3), out = [];
    for (let q = 0; q < this.i.length; q += 3) {
      const [a, b, c] = this.i.slice(q, q + 3), A = P(a), n = cross(P(b).map((v, k) => v - A[k]), P(c).map((v, k) => v - A[k])), l = Math.hypot(...n); if (l < 1e-10) continue;
      const w = [0, 1, 2].map((k) => N(a)[k] + N(b)[k] + N(c)[k]); out.push(...(n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0 ? [a, c, b] : [a, b, c]));
    }
    this.i = out;
  }
  // a profile [[radius, along], ...] turned about an axis through c; each piece has its own flat normals
  turned(prof, seg, c, dir, tile, { arc = TAU, start = 0, rep = 1 } = {}) {
    const d = norm(dir), s = norm(Math.abs(d[1]) > 0.9 ? cross(d, [1, 0, 0]) : cross([0, 1, 0], d)), t = cross(d, s);
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, a0, own] = prof[k], [r1, a1] = prof[k + 1], T = TILE[own ?? tile], len = Math.hypot(r1 - r0, a1 - a0) || 1, nr = (a1 - a0) / len, na = -(r1 - r0) / len, shift = hash(k, Math.round(c[0] * 1000), Math.round(c[1] * 1000)) * 0.5, span = clamp(len * 0.42 * rep, 0.02, 0.48);
      this.grid(seg, 1, (u, v) => { const g = start + u * arc, x = Math.cos(g), y = Math.sin(g), r = mix(r0, r1, v), a = mix(a0, a1, v); return [[0, 1, 2].map((q) => c[q] + (s[q] * x + t[q] * y) * r + d[q] * a), [0, 1, 2].map((q) => (s[q] * x + t[q] * y) * nr + d[q] * na)]; },
        (u, v) => inTile(T, shift + v * span, u));
    }
  }
  box(c, size, axes, tile) {
    const T = TILE[tile], s = hash(Math.round(c[0] * 997), Math.round(c[1] * 997), Math.round(c[2] * 997));
    for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
      const b = (a + 1) % 3, e = (a + 2) % 3, n = axes[a].map((v) => v * sg), o = [0.05 + s * 0.6, 0.05 + ((s * 7) % 1) * 0.6], w = clamp(size[b] * 1.6, 0.02, 0.3), h = clamp(size[e] * 1.6, 0.02, 0.3);
      this.grid(1, 1, (u, v) => [[0, 1, 2].map((q) => c[q] + axes[a][q] * sg * size[a] / 2 + axes[b][q] * (u - 0.5) * size[b] + axes[e][q] * (v - 0.5) * size[e]), n], (u, v) => inTile(T, o[0] + u * w, o[1] + v * h));
    }
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const inTile = ([X, Y, W, H], u, v) => [(X + 4 + clamp(u) * (W - 8)) / PX, (Y + 4 + clamp(v) * (H - 8)) / PX];
const BACK = [0, 0, -1];

// one long rod to the back: collars, a rust red length, an open end with a lit floor
function rod(m, x, y, z, len, r, { red = null, seg = 14, tip = 'open', R = Math.random, low = false } = {}) {
  if (low) { m.turned([[r, 0], [r, len], [1e-4, len]], 4, [x, y, z], BACK, 'pipe', { start: Math.PI / 4 }); return; }
  const p = [[r * 1.25, 0], [r * 1.25, 0.06], [r, 0.075]], cuts = red ? [[red[0], 'pipe'], [red[1], 'red']] : [];
  let a = 0.075; const collar = (z0, w, k) => { p.push([r, z0, 'pipe'], [r * k, z0], [r * k, z0 + w], [r, z0 + w]); };
  for (const [to, tile] of cuts) { p[p.length - 1][2] = tile; if (to < len - 0.1) { p.push([r, to - 0.012, tile], [r * 1.16, to - 0.012, 'pipe'], [r * 1.16, to + 0.012, 'pipe'], [r, to + 0.012, 'pipe']); a = to + 0.012; } }
  if (!low) for (let z0 = a + 0.12 + R() * 0.2; z0 < len - 0.16; z0 += 0.16 + R() * 0.3) collar(z0, 0.018 + R() * 0.05, 1.08 + R() * 0.16);
  p.push([r, len - 0.07], [r * 1.18, len - 0.07], [r * 1.18, len]);
  if (tip === 'open') p.push([r * 0.86, len, 'dark'], [r * 0.8, len - 0.05, 'glow'], [0.0001, len - 0.05]); else p.push([0.0001, len + r * 0.4]);
  m.turned(p, seg, [x, y, z], BACK, 'pipe', { rep: 1 });
}
function bundle(m, z, k, L, low, R) { // k: scale of the pack, L: its length
  const RODS = [ // x, y, radius, length, red from-to (shares of L)
    [0, 0.02, 0.092, 1, 0.3, 0.68], [-0.17, 0.05, 0.078, 0.9, 0.32, 0.64], [0.17, 0.05, 0.078, 0.93, 0.3, 0.66], [0, 0.2, 0.066, 0.8, 0.36, 0.6], [0, -0.17, 0.074, 0.86, 0.36, 0.56],
    [-0.15, -0.13, 0.055, 0.7], [0.15, -0.13, 0.055, 0.74], [-0.15, 0.2, 0.05, 0.62], [0.15, 0.2, 0.05, 0.66], [-0.3, 0, 0.046, 0.6], [0.3, 0, 0.046, 0.56], [-0.27, 0.14, 0.03, 0.78], [0.27, 0.14, 0.03, 0.72], [-0.26, -0.11, 0.028, 0.5], [0.26, -0.11, 0.028, 0.54],
  ];
  for (const [x, y, r, l, a, b] of low ? RODS.slice(0, 5) : RODS) rod(m, x * k, y * k, z, l * L, r * k, { red: a && [a * L, b * L], seg: low ? 6 : 16, tip: r > 0.06 ? 'open' : 'shut', R, low });
  for (const s of [1, -1]) { rod(m, 0, s * 0.42 * k, z, L * (s > 0 ? 0.74 : 0.7), 0.026 * k, { seg: low ? 5 : 10, tip: 'shut', R, low }); rod(m, 0, s * 0.42 * k, z, L * 0.26, 0.05 * k, { seg: low ? 5 : 12, tip: 'shut', R, low }); }
  if (!low) for (const f of [0.16, 0.28, 0.66]) { // frames that hold the pack
    const w = (f > 0.5 ? 0.42 : 0.62) * k, h = (f > 0.5 ? 0.34 : 0.5) * k; for (const s of [-1, 1]) { m.box([0, 0.02 * k + s * h / 2, z - f * L], [w, 0.03 * k, 0.05 * k], AX, 'works'); m.box([s * w / 2, 0.02 * k, z - f * L], [0.03 * k, h, 0.05 * k], AX, 'works'); }
  }
  if (!low) for (let i = 0; i < 150; i++) { const a = R() * TAU, q = 0.12 + R() * 0.2, f = R() ** 1.6 * 0.62; m.box([Math.cos(a) * q * k * 1.1, (Math.sin(a) * q * 0.75 + 0.02) * k, z - f * L], [0.02 + R() * 0.05, 0.02 + R() * 0.05, 0.04 + R() * 0.16].map((v) => v * k), AX, 'works'); }
}
const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

// The Geode: is this spot of the upper half broken out? A wide mouth over the belt at the bow and a split running up from
// it. Judged in blocks as large as a small plate, so the edge breaks along the plates.
const NB = 80, QB = 24, MOUTH = 1.3;
function broken(lon, lat) {
  const bi = Math.floor((lon / TAU + 1) * NB), bj = Math.floor(lat / (Math.PI / 2) * QB), o = ((bi % NB) + 0.5) / NB * TAU, x = Math.abs(o > Math.PI ? o - TAU : o), y = (bj + 0.5) / QB * Math.PI / 2, j = hash(bi % NB, bj, 21) - 0.5;
  return y < 0.66 * (1 - (x / MOUTH) ** 2) + j * 0.1 || (y < 1.12 + j * 0.2 && x < mix(0.17, 0.05, y / 1.12) + j * 0.05);
}
function openHull(m, low) {
  const N = low ? NB : NB * 2, Q = low ? QB : QB * 2, IN = 0.925, at = (i, j, r) => { const a = i / N * TAU, l = j / Q * Math.PI / 2; return [Math.sin(a) * Math.cos(l) * r, Math.sin(l) * r, Math.cos(a) * Math.cos(l) * r]; };
  const gone = (i, j) => j < Q && j >= 0 && broken((((i % N) + N) % N + 0.5) / N * TAU, (j + 0.5) / Q * Math.PI / 2);
  const disc = (i, j) => { const a = i / N * TAU, v = 1 - j / Q; return [(512 + Math.sin(a) * v * 500) / PX, (512 + Math.cos(a) * v * 500) / PX]; };
  const quad = (P, n, T) => { const k = m.p.length / 3; P.forEach((p, q) => { m.p.push(...p); m.n.push(...(typeof n === 'function' ? n(p) : n)); m.t.push(...T[q]); }); m.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const wall = (a, b, n) => { const s = hash(a[0], a[1], 9) * 0.8, W = TILE.works; quad([at(...a, 1), at(...b, 1), at(...b, IN), at(...a, IN)], n, [inTile(W, s, 0.1), inTile(W, s + 0.12, 0.1), inTile(W, s + 0.12, 0.35), inTile(W, s, 0.35)]); };
  for (let j = 0; j < Q; j++) for (let i = 0; i < N; i++) {
    if (gone(i, j)) continue;
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    quad(c.map((q) => at(...q, 1)), norm, c.map((q) => disc(...q)));
    if (!low) quad([...c].reverse().map((q) => at(...q, IN)), (p) => norm(p).map((v) => -v), [[0, 1], [1, 1], [1, 0], [0, 0]].map(([u, v]) => inTile(TILE.city, ((i % 20) + u) / 20, ((j % 16) + v) / 16)));
    const mid = at(i + 0.5, j + 0.5, 1), away = (q) => norm(q.map((v, k) => v - mid[k]));
    if (gone(i, j - 1)) wall(c[1], c[0], away(at(i + 0.5, j, 1))); if (gone(i, j + 1)) wall(c[3], c[2], away(at(i + 0.5, j + 1, 1)));
    if (gone(i - 1, j)) wall(c[0], c[3], away(at(i, j + 0.5, 1))); if (gone(i + 1, j)) wall(c[2], c[1], away(at(i + 1, j + 0.5, 1)));
  }
}
// what stands inside: a deck at the belt, streets of light and towers, taller towards the middle
function city(m, low) {
  const R = random(404), DECK = 0.055;
  m.turned([[0.985, DECK], [0.62, DECK], [0.6, DECK + 0.03], [0.3, DECK + 0.03], [0.28, DECK + 0.07], [1e-4, DECK + 0.07]], low ? 24 : 72, [0, 0, 0], [0, 1, 0], 'works');
  if (low) return;
  for (let k = -5; k <= 5; k++) { const a = k * 0.24, L = 0.62, q = 0.64; m.box([Math.sin(a) * q, DECK + 0.034, Math.cos(a) * q], [k ? 0.012 : 0.05, 0.012, L], [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]], 'glow'); }
  for (const q of [0.45, 0.68, 0.9]) for (let k = -14; k <= 14; k++) { const a = k * 0.1; m.box([Math.sin(a) * q, DECK + 0.03, Math.cos(a) * q], [q * 0.1, 0.014, 0.012], [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]], 'glow'); }
  for (let k = -3; k <= 3; k++) { const h = 0.62 - Math.abs(k) * 0.09; m.box([k * 0.13, DECK + h / 2, -0.1 + Math.abs(k) * 0.03], [0.02, h, 0.02], AX, 'glow'); m.box([k * 0.13 + 0.065, DECK + h * 0.42, -0.12], [0.09, h * 0.84, 0.05], AX, 'city'); } // the wall of lights at the back of the hall
  for (const h of [0.2, 0.36, 0.5]) m.turned([[0.9, h], [0.84, h], [0.84, h + 0.02], [0.9, h + 0.02]].map(([a, b]) => [a * Math.sqrt(1 - (b / 0.93) ** 2), b]), 40, [0, 0, 0], [0, 1, 0], 'works', { arc: 3.4, start: -1.7 }), m.turned([[0.838, h + 0.004], [0.838, h + 0.014]].map(([a, b]) => [a * Math.sqrt(1 - (b / 0.93) ** 2), -b]), 40, [0, 0, 0], [0, -1, 0], 'glow', { arc: 3.4, start: Math.PI - 1.7 }); // galleries along the back wall
  for (let i = 0; i < 620; i++) {
    const a = (R() - 0.5) * 3.1, q = 0.2 + R() ** 0.7 * 0.74, x = Math.sin(a) * q, z = Math.cos(a) * q, roof = Math.sqrt(Math.max(0, 0.86 - q * q)), w = 0.016 + R() * 0.04, h = Math.min(roof * 0.85, (0.025 + R() ** 4 * 0.5) * (1.3 - q)) + 0.015;
    if (Math.abs(((a / 0.24 + 50.5) % 1) - 0.5) * 0.24 * q < (Math.abs(a) < 0.12 ? 0.035 : 0.012) + w * 0.4) continue; // the streets stay free
    const X = [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]], d = w * (0.7 + R() * 0.6);
    m.box([x, DECK + h / 2, z], [w, h, d], X, 'city'); if (h > 0.12) { m.box([x, DECK + h + h * 0.12, z], [w * 0.6, h * 0.25, d * 0.6], X, 'city'); m.box([x, DECK + h * 1.36, z], [w * 0.14, h * 0.3, w * 0.14], X, 'slate'); }
  }
}
const geodeShip = (m, low) => sphereShip(m, low, true);
function sphereShip(m, low, open = false) { const R = ball(m, low, { open }); tail(m, low, R); }
function ball(m, low, { open = false, domes = true } = {}) { // the whole grey ball, radius 1, with its belt
  const R = random(77), N = low ? 40 : 160, Q = low ? 8 : 48;
  if (open) { openHull(m, low); city(m, low); }
  for (const s of open ? [-1] : [1, -1]) m.grid(N, Q, (u, v) => { const a = u * TAU, t = v * Math.PI / 2, n = [Math.sin(a) * Math.sin(t), s * Math.cos(t), Math.cos(a) * Math.sin(t)]; return [n, n]; },
    (u, v) => { const a = u * TAU; return [((s > 0 ? 0 : 1024) + 512 + Math.sin(a) * v * 500) / PX, (512 + Math.cos(a) * v * 500) / PX]; });
  // the belt: a slim pipe of machinery that sticks out a little
  const B = [[0.985, -0.05], [1.03, -0.056], [1.062, -0.036], [1.07, -0.008], [1.07, 0.012], [1.058, 0.036], [1.028, 0.05], [0.985, 0.046]];
  if (low) m.turned([[0.99, -0.05], [1.065, -0.04], [1.065, 0.036], [0.99, 0.046]], 64, [0, 0, 0], [0, 1, 0], 'slate'); else for (let i = 0; i < 24; i++) m.turned(B, 8, [0, 0, 0], [0, 1, 0], i % 5 === 3 ? 'works' : 'slate', { arc: TAU / 24, start: i * TAU / 24, rep: 3 });
  if (!low) for (let i = 0; i < 760; i++) { const a = R() * TAU, y = (R() - 0.5) * 0.1, r = 1.066 - Math.abs(y) * 0.55, o = [Math.sin(a), 0, Math.cos(a)], w = [Math.cos(a), 0, -Math.sin(a)]; m.box(o.map((v, q) => v * r + (q === 1 ? y : 0)), [0.012 + R() * 0.02, 0.01 + R() * 0.026, 0.012 + R() * 0.06], [o, [0, 1, 0], w], R() > 0.985 ? 'glow' : R() > 0.45 ? 'works' : 'slate'); }
  // domes in the shadow under the belt
  if (domes) for (let i = 0; i < 26; i++) { const a = (i + 0.5) / 26 * TAU; if (Math.cos(a) < -0.93) continue; const t = -0.125, c = [Math.sin(a) * Math.cos(t) * 0.985, Math.sin(t) * 0.985, Math.cos(a) * Math.cos(t) * 0.985]; const n = norm(c), q = low ? 1 : 5, D = 0.05;
    m.turned(Array.from({ length: q + 1 }, (_, k) => { const g = k / q * Math.PI / 2; return [Math.max(1e-4, Math.cos(g) * D), Math.sin(g) * D]; }), low ? 6 : 18, c, n, 'slate'); }
  return R;
}
// the socket on a ball's back and the rods that come out of it
function tail(m, low, R) {
  const z = -0.86, S = low ? 10 : 36; m.turned([[0.44, 0], [0.44, 0.1], [0.4, 0.13], [0.4, 0.17], [0.34, 0.19], [1e-4, 0.19]], S, [0, 0.01, z], BACK, 'works');
  if (!low) for (let i = 0; i < 130; i++) { const a = R() * TAU, q = 0.3 + R() * 0.15; m.box([Math.cos(a) * q, Math.sin(a) * q + 0.01, z - 0.06 - R() * 0.14], [0.03 + R() * 0.05, 0.03 + R() * 0.05, 0.05 + R() * 0.1], AX, R() > 0.5 ? 'works' : 'slate'); }
  bundle(m, z - 0.12, 0.92, 1.62, low, R);
}
function ringShip(m, low) {
  const R = random(31), r = 0.4, w = 0.105, t = 0.085, c = 0.02, z = 1.0; // the ring stands upright: its hole looks sideways
  const P = [[r - w + c, -t], [r + w - c, -t], [r + w, -t + c], [r + w, t - c], [r + w - c, t], [r - w + c, t], [r - w, t - c], [r - w, -t + c], [r - w + c, -t]];
  m.turned(P, low ? 28 : 112, [0, 0, z], [1, 0, 0], 'slate', { rep: 2.2 });
  for (const s of [-1, 1]) m.turned([[r - 0.045, t - 0.002], [r - 0.045, t + 0.012], [r + 0.045, t + 0.012], [r + 0.045, t - 0.002]].map(([a, b]) => [a, b]), low ? 24 : 96, [0, 0, z], [s, 0, 0], 'slate', { rep: 2 });
  if (!low) for (let i = 0; i < 90; i++) { const a = R() * TAU, s = R() < 0.5 ? -1 : 1, q = r + (R() - 0.5) * 0.07, o = [0, Math.sin(a), Math.cos(a)], e = [0, Math.cos(a), -Math.sin(a)]; m.box([s * (t + 0.012), o[1] * q, z + o[2] * q], [0.012 + R() * 0.012, 0.012 + R() * 0.02, 0.02 + R() * 0.05], [[1, 0, 0], o, e], R() > 0.5 ? 'works' : 'pipe'); }
  const seg = low ? 8 : 20;
  // the knob at the front, the beam through the hole, the cone behind it
  m.turned([[1e-4, -0.12], [0.03, -0.115], [0.05, -0.09], [0.055, -0.06], [0.04, -0.035], [0.04, -0.02], [0.075, -0.01], [0.075, 0.03], [0.05, 0.05], [0.05, 0.12]], seg, [0, 0, z + r + w - 0.0], BACK, 'slate');
  m.turned([[0.024, 0], [0.024, 2 * (r - w) + 0.04]], seg, [0, 0, z + r - w + 0.02], BACK, 'pipe'); for (const k of [-0.24, -0.08, 0.1, 0.25]) m.turned([[0.024, -0.02], [0.036, -0.02], [0.036, 0.02], [0.024, 0.02]], seg, [0, 0, z + k], BACK, 'works');
  m.turned([[0.03, -0.1], [0.09, -0.02], [0.14, 0.08], [0.165, 0.2], [0.165, 0.24], [0.2, 0.25], [0.2, 0.3], [0.17, 0.31], [0.17, 0.36], [1e-4, 0.36]], low ? 10 : 32, [0, 0, z - r + w], BACK, 'slate');
  if (!low) for (let i = 0; i < 70; i++) { const a = R() * TAU, q = 0.15 + R() * 0.05; m.box([Math.cos(a) * q, Math.sin(a) * q, z - r + w - 0.26 - R() * 0.14], [0.02 + R() * 0.03, 0.02 + R() * 0.03, 0.03 + R() * 0.08], AX, 'works'); }
  bundle(m, z - r + w - 0.3, 0.52, 1.75, low, R);
}

const FORE = [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]; // turned to the front
// a ring of the escort's kind: middle radius r, half width w, half depth t, its hole looking along axis
function ring(m, low, c, axis, r, w, t, R) {
  const e = Math.min(w, t) * 0.24, P = [[r - w + e, -t], [r + w - e, -t], [r + w, -t + e], [r + w, t - e], [r + w - e, t], [r - w + e, t], [r - w, t - e], [r - w, -t + e], [r - w + e, -t]];
  m.turned(P, low ? 28 : 112, c, axis, 'slate', { rep: 2.2 }); if (low) return;
  const d = norm(axis), s = norm(Math.abs(d[1]) > 0.9 ? cross(d, [1, 0, 0]) : cross([0, 1, 0], d)), q = cross(d, s);
  for (const g of [-1, 1]) m.turned([[r - w * 0.42, t], [r - w * 0.42, t + 0.012], [r + w * 0.42, t + 0.012], [r + w * 0.42, t]], 96, c, axis.map((v) => v * g), 'slate', { rep: 2 });
  for (let i = 0; i < 170; i++) { const a = R() * TAU, g = R() < 0.5 ? -1 : 1, k = r + (R() - 0.5) * w * 0.7, o = [0, 1, 2].map((n) => s[n] * Math.cos(a) + q[n] * Math.sin(a)), f = cross(d, o); m.box([0, 1, 2].map((n) => c[n] + o[n] * k + d[n] * g * (t + 0.012)), [0.012 + R() * 0.014, 0.012 + R() * 0.022, 0.02 + R() * 0.06], [d, o, f], R() > 0.5 ? 'works' : 'pipe'); }
}
// a piece of a ball's shell between two longitudes and latitudes, from radius IN to OUT, moved by at
function shell(m, low, [a0, a1], [l0, l1], IN, OUT, at = [0, 0, 0], inside = 'works') {
  const P = (a, l, r) => [Math.sin(a) * Math.cos(l) * r + at[0], Math.sin(l) * r + at[1], Math.cos(a) * Math.cos(l) * r + at[2]], n = (a, l) => [Math.sin(a) * Math.cos(l), Math.sin(l), Math.cos(a) * Math.cos(l)], up = (l0 + l1) / 2 >= 0;
  const nu = Math.max(2, Math.ceil((a1 - a0) / (low ? 0.3 : 0.08))), nv = Math.max(2, Math.ceil((l1 - l0) / (low ? 0.3 : 0.08)));
  m.grid(nu, nv, (u, v) => { const a = mix(a0, a1, u), l = mix(l0, l1, v); return [P(a, l, OUT), n(a, l)]; }, (u, v) => { const a = mix(a0, a1, u), k = clamp(1 - Math.abs(mix(l0, l1, v)) / (Math.PI / 2)); return [((up ? 0 : 1024) + 512 + Math.sin(a) * k * 500) / PX, (512 + Math.cos(a) * k * 500) / PX]; });
  m.grid(nu, nv, (u, v) => { const a = mix(a0, a1, u), l = mix(l0, l1, v); return [P(a, l, IN), n(a, l).map((q) => -q)]; }, (u, v) => inTile(TILE[inside], u, v));
  const W = (u, v) => inTile(TILE.works, u, 0.1 + v * 0.25), mid = n((a0 + a1) / 2, (l0 + l1) / 2), side = (q) => { const d = q[0] * mid[0] + q[1] * mid[1] + q[2] * mid[2]; return norm(q.map((v, i) => v - mid[i] * d)); };
  for (const l of [l0, l1]) m.grid(nu, 1, (u, v) => { const a = mix(a0, a1, u); return [P(a, l, mix(IN, OUT, v)), norm([-Math.sin(a) * Math.sin(l), Math.cos(l), -Math.cos(a) * Math.sin(l)]).map((q) => (l === l1 ? q : -q))]; }, W);
  for (const a of [a0, a1]) m.grid(nv, 1, (u, v) => [P(a, mix(l0, l1, u), mix(IN, OUT, v)), [Math.cos(a), 0, -Math.sin(a)].map((q) => (a === a1 ? q : -q))], W);
}
const greeble = (m, R, n, q0, q1, z0, z1, s = 1) => { for (let i = 0; i < n; i++) { const a = R() * TAU, q = mix(q0, q1, R()); m.box([Math.cos(a) * q, Math.sin(a) * q, mix(z0, z1, R())], [0.02 + R() * 0.05, 0.02 + R() * 0.05, 0.04 + R() * 0.1].map((v) => v * s), AX, R() > 0.5 ? 'works' : 'slate'); } };

// Destroyer (Lances): a small ball behind a long gun of rods that runs through a ring
function lanceShip(m, low) {
  const R = random(12);
  m.put({ k: 0.56 }, () => { ball(m, low); });
  m.put({ k: 0.62, at: [0, 0, 0.12] }, () => tail(m, low, R));
  m.put({ turn: FORE, at: [0, 0, 0.42] }, () => { const S = low ? 10 : 36; m.turned([[0.3, 0], [0.3, 0.1], [0.25, 0.16], [0.25, 0.24], [1e-4, 0.24]], S, [0, 0, 0], BACK, 'works'); if (!low) greeble(m, R, 90, 0.2, 0.3, -0.05, -0.24); bundle(m, -0.16, 0.6, 1.95, low, R); });
  ring(m, low, [0, 0, 1.4], [0, 0, 1], 0.42, 0.08, 0.1, R);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, o = [Math.cos(a), Math.sin(a), 0]; m.box(o.map((v, q) => v * 0.26 + (q === 2 ? 1.4 : 0)), [0.22, 0.05, 0.1], [o, [-o[1], o[0], 0], [0, 0, 1]], 'works'); }
}
// Shifter: two rings standing across each other round a small ball, one light and one dark
function shiftShip(m, low) {
  const R = random(23);
  m.put({ k: 0.4 }, () => { ball(m, low); });
  ring(m, low, [0, 0, 0], [1, 0, 0], 0.92, 0.1, 0.09, R); ring(m, low, [0, 0, 0], [0, 1, 0], 0.68, 0.09, 0.07, R);
  const seg = low ? 6 : 16; for (const g of [-1, 1]) { m.turned([[0.03, 0], [0.03, 0.62]], seg, [0, 0, g * 0.36], [0, 0, g], 'pipe'); m.turned([[0.03, 0], [0.03, 0.24]], seg, [g * 0.38, 0, 0], [g, 0, 0], 'red'); m.turned([[0.03, 0], [0.03, 0.46]], seg, [0, g * 0.38, 0], [0, g, 0], 'red'); }
  m.turned([[1e-4, -0.14], [0.05, -0.1], [0.06, -0.05], [0.09, -0.02], [0.09, 0.06]], seg, [0, 0, 1.04], BACK, 'slate');
  m.turned([[0.12, -0.14], [0.17, 0.0], [0.17, 0.06], [0.2, 0.07], [0.2, 0.14], [1e-4, 0.14]], low ? 10 : 32, [0, 0, -0.98], BACK, 'slate'); if (!low) greeble(m, R, 60, 0.14, 0.2, -1.04, -1.16, 0.7);
  bundle(m, -1.08, 0.5, 1.15, low, R);
}
// Piercer: one long steel spike through a small ball
function pierceShip(m, low) {
  const R = random(34), seg = low ? 6 : 28;
  m.put({ k: 0.4 }, () => { ball(m, low); });
  m.turned([[1e-4, -2.55], [0.035, -2.2], [0.075, -1.5], [0.075, -1.46, 'pipe'], [0.1, -1.45], [0.1, -1.36], [0.085, -1.35, 'red'], [0.105, -0.86], [0.13, -0.85, 'pipe'], [0.13, -0.76], [0.11, -0.75, 'pipe'], [0.13, -0.42], [0.2, -0.4], [0.24, -0.3]], seg, [0, 0, 0], BACK, 'slate');
  for (let i = 0; i < (low ? 0 : 6); i++) { const a = i * TAU / 6 + 0.3; m.put({ turn: FORE, at: [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.3] }, () => rod(m, 0, 0, 0, 0.75 + (i % 3) * 0.24, 0.022, { seg: 10, tip: 'shut', R })); }
  if (!low) greeble(m, R, 70, 0.12, 0.2, 0.34, 0.62, 0.7);
  m.put({ k: 0.46, at: [0, 0, 0.06] }, () => tail(m, low, R));
}
// Bulwark: the ball behind thick curved plates that stand off its hull
function guardShip(m, low) {
  const R = random(45); ball(m, low, { domes: false }); tail(m, low, R);
  for (const [l0, l1, n, w, from] of [[0.13, 0.56, 7, 0.6, 1.24], [0.62, 1.02, 5, 0.78, 1.18], [-0.56, -0.13, 7, 0.6, 1.24], [-1.02, -0.62, 5, 0.78, 1.18]]) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (w + 0.06); shell(m, low, [a - w / 2, a + w / 2], [l0, l1], from - 0.07, from); if (!low) { const l = (l0 + l1) / 2, o = [Math.sin(a) * Math.cos(l), Math.sin(l), Math.cos(a) * Math.cos(l)]; for (const e of [-1, 1]) { const t = [Math.cos(a), 0, -Math.sin(a)]; m.turned([[0.035, 0], [0.035, 0.26]], 10, o.map((v, q) => v * 0.95 + t[q] * e * 0.13), o, e > 0 ? 'red' : 'pipe'); } } }
  for (let i = -3; i <= 3; i++) shell(m, low, [i * 0.62 - 0.26, i * 0.62 + 0.26], [-0.075, 0.075], 1.12, 1.27, [0, 0, 0], 'dark'); // the belt's own plates
  if (!low) for (let i = -9; i <= 9; i++) { const a = i * 0.2, o = [Math.sin(a), 0, Math.cos(a)], t = [Math.cos(a), 0, -Math.sin(a)]; for (const y of [-0.1, 0.1]) m.box(o.map((v, q) => v * 1.12 + (q === 1 ? y : 0)), [0.02, 0.018, 0.14], [o, [0, 1, 0], t], 'glow'); }
}
// Jammer: half a ball, open to the front like a bowl, with a mast of rods in it
function jamShip(m, low) {
  const R = random(56), N = low ? 32 : 120, TOP = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]; // turns the ball's top to the back
  m.put({ turn: TOP }, () => {
    m.grid(N, low ? 6 : 36, (u, v) => { const a = u * TAU, t = v * Math.PI / 2, n = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)]; return [n, n]; }, (u, v) => { const a = u * TAU; return [(512 + Math.sin(a) * v * 500) / PX, (512 + Math.cos(a) * v * 500) / PX]; });
    if (!low) for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const a0 = i * TAU / 12 + 0.02, l0 = -1.5 + j * 0.37; m.grid(8, 6, (u, v) => { const a = a0 + u * (TAU / 12 - 0.04), l = -(l0 + v * 0.34), r = 0.9 - (j % 2) * 0.02; return [[Math.sin(a) * Math.cos(l) * r, Math.sin(l) * r, Math.cos(a) * Math.cos(l) * r], [-Math.sin(a) * Math.cos(l), -Math.sin(l), -Math.cos(a) * Math.cos(l)]]; }, (u, v) => inTile(TILE.slate, i / 12 + u / 14, 0.02 + j * 0.24 + v * 0.22)); }
    m.grid(N, low ? 4 : 24, (u, v) => { const a = u * TAU, t = v * Math.PI / 2, n = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)]; return [n.map((q) => q * 0.93), n.map((q) => -q)]; }, (u, v) => inTile(TILE.dark, u, v));
    m.turned([[0.86, 0.02], [0.86, -0.06], [1.05, -0.06], [1.075, -0.03], [1.075, 0.05], [1.0, 0.08]], low ? 32 : 120, [0, 0, 0], [0, 1, 0], 'slate', { rep: 2 });
    if (!low) { for (let i = 0; i < 420; i++) { const a = R() * TAU, o = [Math.sin(a), 0, Math.cos(a)], t = [Math.cos(a), 0, -Math.sin(a)], y = R() * 0.1 - 0.04; m.box(o.map((v, q) => v * 1.075 + (q === 1 ? y : 0)), [0.012 + R() * 0.02, 0.01 + R() * 0.026, 0.012 + R() * 0.07], [o, [0, 1, 0], t], R() > 0.5 ? 'works' : 'slate'); }
      for (const [q, w] of [[0.3, 0.012], [0.58, 0.012], [0.8, 0.014]]) { const y = Math.sqrt(0.87 ** 2 - q * q); m.turned([[q - w, y - 0.012], [q + w, y - 0.02]], 80, [0, 0, 0], [0, 1, 0], 'glow'); } }
  });
  m.put({ turn: FORE, at: [0, 0, -0.86] }, () => { bundle(m, 0, 0.5, 1.7, low, R); });
  m.put({ at: [0, 0, 1.0], k: 0.17 }, () => { ball(m, low, { domes: false }); }); // the sender at the mast's tip
  if (!low) for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6, f = [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.04], d = [-f[0], -f[1], 0.72], l = Math.hypot(...d); m.turned([[0.018, 0], [0.018, l]], 8, f, d, 'pipe'); }
  tail(m, low, R);
}
// Burster: a ball blown into eight pieces that hang round a burning core
function burstShip(m, low) {
  const R = random(67), D = 0.36;
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, o = norm([Math.sin(a), s * 0.75, Math.cos(a)]), k = D * (0.85 + hash(i, s, 3) * 0.4); shell(m, low, [a - Math.PI / 4 + 0.05, a + Math.PI / 4 - 0.05], s > 0 ? [0.06, 1.5] : [-1.5, -0.06], 0.84, 1, o.map((v) => v * k)); 
    if (!low) for (let g = 0; g < 26; g++) { const b = a + (R() - 0.5) * 1.3, l = s * (0.15 + R() * 1.0), n = [Math.sin(b) * Math.cos(l), Math.sin(l), Math.cos(b) * Math.cos(l)], w = 0.03 + R() * 0.09; m.box(n.map((v, q) => v * 0.8 + o[q] * k), [0.06 + R() * 0.08, w, w * 1.3], [n, norm(cross(n, [0.1, 1, 0.2])), norm(cross(n, norm(cross(n, [0.1, 1, 0.2]))))], 'works'); } }
  const q = low ? 1 : 0; m.grid(q ? 8 : 40, q ? 4 : 20, (u, v) => { const a = u * TAU, t = v * Math.PI, n = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)]; return [n.map((c) => c * 0.52), n]; }, (u, v) => inTile(TILE.glow, u, v));
  if (!low) for (let i = 0; i < 15; i++) for (let j = 0; j < 7; j++) { const a = (i + (j % 2) / 2) / 15 * TAU, l = (j - 3) * 0.4, w = 0.145 * Math.max(0.3, Math.cos(l)); if (hash(i, j, 40) > 0.24) shell(m, true, [a - w, a + w], [l - 0.15, l + 0.15], 0.52, 0.58); } // a cracked crust on the core
  m.turned([[1.3, -0.045], [1.37, -0.035], [1.37, 0.035], [1.3, 0.045]], low ? 48 : 120, [0, 0, 0], [0, 1, 0], 'slate', { rep: 2 }); m.turned([[1.3, -0.045], [1.3, 0.045]].reverse(), low ? 48 : 120, [0, 0, 0], [0, 1, 0], 'works');
  if (!low) for (let i = 0; i < 520; i++) { const a = R() * TAU, o = [Math.sin(a), 0, Math.cos(a)], t = [Math.cos(a), 0, -Math.sin(a)]; m.box(o.map((v, c) => v * 1.37 + (c === 1 ? (R() - 0.5) * 0.07 : 0)), [0.012 + R() * 0.02, 0.01 + R() * 0.026, 0.012 + R() * 0.06], [o, [0, 1, 0], t], R() > 0.5 ? 'works' : 'slate'); }
  const seg = low ? 5 : 12; for (const a of [0.0, Math.PI / 2, -Math.PI / 2]) m.turned([[0.045, 0], [0.045, 0.82]], seg, [Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], [Math.sin(a), 0, Math.cos(a)], 'red');
  m.turned([[0.16, 0], [0.2, 0.3], [0.2, 0.7]], low ? 8 : 28, [0, 0, -0.48], BACK, 'pipe'); m.put({ at: [0, 0, -0.3] }, () => tail(m, low, R));
}

const SHIPS = { 'orb-mothership': geodeShip, 'orb-cruiser': sphereShip, 'orb-destroyer': lanceShip, 'orb-dart': ringShip, 'orb-shift': shiftShip, 'orb-pierce': pierceShip, 'orb-guard': guardShip, 'orb-jam': jamShip, 'orb-burst': burstShip }, texture = await paint();
for (const [id, make] of Object.entries(SHIPS)) {
  if (PICK.length && !PICK.includes(id)) continue;
  fs.mkdirSync(join(OUT, id), { recursive: true });
  for (const low of [false, true]) {
    const m = new Mesh(); m.low = low; make(m, low); m.facing();
    let lo = 9, hi = -9; for (let i = 2; i < m.p.length; i += 3) { lo = Math.min(lo, m.p[i]); hi = Math.max(hi, m.p[i]); } const k = 1 / (hi - lo), mid = (hi + lo) / 2;
    const d = new Document(), b = d.createBuffer(), A = (type, arr) => d.createAccessor().setType(type).setArray(arr).setBuffer(b);
    const P = d.createPrimitive().setAttribute('POSITION', A('VEC3', Float32Array.from(m.p, (v, i) => (v - (i % 3 === 2 ? mid : 0)) * k))).setAttribute('NORMAL', A('VEC3', new Float32Array(m.n))).setIndices(A('SCALAR', new Uint32Array(m.i)));
    if (!low) {
      P.setAttribute('TEXCOORD_0', A('VEC2', new Float32Array(m.t))); d.createExtension(EXTTextureWebP).setRequired(true); const pic = (k) => d.createTexture(k).setImage(texture[k]).setMimeType('image/webp');
      P.setMaterial(d.createMaterial(id).setBaseColorTexture(pic('colour')).setNormalTexture(pic('relief')).setMetallicRoughnessTexture(pic('kind')).setMetallicFactor(1).setRoughnessFactor(1));
    }
    d.createScene().addChild(d.createNode(id).setMesh(d.createMesh(id).addPrimitive(P)));
    await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const f = join(OUT, id, `${id}${low ? '-low' : ''}.glb`); await io.write(f, d); const wide = (end) => { let a = 9, b = -9; for (let i = 0; i < m.p.length; i += 3) if (end * (m.p[i + 2] - mid) * k > 0.35) { a = Math.min(a, m.p[i]); b = Math.max(b, m.p[i]); } return b - a; }, q = wide(1) / wide(-1);
    console.log(f, m.i.length / 3, 'faces', Math.round(fs.statSync(f).size / 1024), 'KB', low ? '' : `front ${Math.abs(q - 1) < 0.1 ? 'round' : q > 1 ? 'wide' : 'narrow'} ${q.toFixed(2)}`);
  }
}
