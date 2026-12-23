// The Relic ships from the generated models (docs/model-kit.md, docs/ships.md):
//
//   node tools/model-kit/relic.mjs --modules <node_modules> <raw.glb> <ship> <out folder> [--full]
//
// <ship>: an entry of RELIC (mothership, cruiser, ...). Writes relic-<ship>.glb (300 000 faces, 2K) and relic-<ship>-low.glb
// (about 20 000 faces, only its shape, for the highlights). --full: every face and a 4K colour, no low file (for renders).
//
// finish.mjs does this for other ships; these need more: bronze plates over dark gunmetal, told apart by how warm a spot
// is, and lamps built as shapes of their own, since the generator tears or loses a light that lies behind something.
// Their only light is the team's: bright and bluish in the texture, which teamPaint (src/ships/load-ship.js) colours.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { frameOf, place } from './geometry.mjs';

// Where the lights are, in the placed model (x across, y up, z to the front; the ship about 1 long):
//   orbs     [x, y, z, radius, half length] a glowing lens, ball or beam
//   engines  [x, y, radius] seen from behind (look.mjs draws the back with a grid); how deep one sits is measured
//   rim      a row of small lamps along the outer edge; rimY: at this height, where a groove runs, not on the widest spot
//   flat     what hangs lower than this is pressed flat (legs the generator made up)
//   glass    dark balls with light running through them, not balls of light
const RELIC = {
  mothership: { rim: true, flat: -0.1, engines: [[0.155, -0.002, 0.022], [-0.15, -0.011, 0.022], [0.169, 0.086, 0.012], [-0.178, 0.064, 0.012]] },
  cruiser: { rim: true, flat: -0.04, engines: [[0.086, 0.063, 0.013], [-0.044, 0.063, 0.013]] },
  destroyer: { rim: true, rimY: 0.005, engines: [[0.005, 0.04, 0.036], [0.002, -0.057, 0.038], [0.155, 0.024, 0.027], [-0.14, 0.006, 0.028]] },
  dart: { engines: [[-0.004, -0.053, 0.05]] },
  shift: { engines: [[0, -0.049, 0.017]] },
  pierce: { rim: true, orbs: [[0, 0.032, 0.2, 0.015, 0.16], [0, 0.055, 0.06, 0.03, 0.032], [0, 0.034, 0.475, 0.012, 0.014]], engines: [[0.146, 0.054, 0.032], [-0.13, 0.044, 0.032], [0.064, 0.008, 0.016], [-0.057, 0.016, 0.016]] },
  guard: { rim: true, rimY: -0.02, engines: [[0.192, 0.011, 0.034], [-0.213, 0.005, 0.034], [0.058, -0.05, 0.025], [-0.072, -0.044, 0.025], [0.085, -0.178, 0.024], [-0.096, -0.178, 0.024]] },
  jam: { rim: true, glass: true, orbs: [[0, -0.011, -0.06, 0.2265, 0.2265]] },
  burst: { rim: true, orbs: [[0.006, 0.004, -0.024, 0.05, 0.036], [0.003, 0.002, 0.065, 0.04, 0.034], [0.003, 0.001, 0.138, 0.034, 0.03], [0.062, 0.053, -0.33, 0.042, 0.006], [-0.056, 0.028, -0.33, 0.042, 0.006]] },
};
const GAIN = 1.25; // how much brighter the bronze gets
const LIGHT = [170, 232, 255]; // what teamPaint takes for a light

const args = process.argv.slice(2), FULL = args.includes('--full'); if (FULL) args.splice(args.indexOf('--full'), 1);
const at = args.indexOf('--modules'), NM = at >= 0 ? args.splice(at, 2)[1] : null, [RAW, SHIP, OUT] = args, S = RELIC[SHIP];
if (!NM || !S || !OUT) { console.error(`usage: node tools/model-kit/relic.mjs --modules <node_modules> <raw.glb> <${Object.keys(RELIC).join('|')}> <out folder> [--full]`); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(join(NM, 'x.js')).resolve(name))); return name === 'sharp' ? x.default : x; };
const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { flatten, join: joinMeshes, prune, weld, simplify, simplifyPrimitive, meshopt } = await load('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await load('meshoptimizer'), sharp = await load('sharp');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

const d = await io.read(RAW); await d.transform(flatten(), joinMeshes());
const root = d.getRoot(), hull = root.listMeshes().flatMap((m) => m.listPrimitives());
const faces = (p) => p.getIndices().getCount() / 3;
const eachPoint = (fn) => { const v = []; for (const p of hull) { const P = p.getAttribute('POSITION'); for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); fn(v, i, P); } } };

// 1. Upright, nose to +z (geometry.mjs), and what hangs under it pressed flat
{
  const pts = []; eachPoint((v) => pts.push(v[0], v[1], v[2]));
  const F = frameOf(Float64Array.from(pts), [], 'ship'), turnOnly = { ...F, c: [0, 0, 0] }, v = [];
  console.log('left and right differ by', F.error.toFixed(4), F.notes.join(' '));
  for (const p of hull) for (const name of ['POSITION', 'NORMAL', 'TANGENT']) {
    const a = p.getAttribute(name); if (!a) continue;
    for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); const w = place(name === 'POSITION' ? F : turnOnly, v.slice(0, 3)); a.setElement(i, name === 'TANGENT' ? [...w, v[3]] : w); }
  }
  if (S.flat != null) eachPoint((w, i, P) => { if (w[1] < S.flat) { w[1] = S.flat + (w[1] - S.flat) * 0.08; P.setElement(i, w); } });
}
let z0 = Infinity, z1 = -Infinity; eachPoint((v) => { z0 = Math.min(z0, v[2]); z1 = Math.max(z1, v[2]); });

// 2. Bronze where a spot is warm, dark gunmetal elsewhere, its bluish lights as clean patches; relief and metal kept
for (const m of root.listMaterials()) {
  const W = FULL ? 4096 : 2048, k = W / 2048, raw = { width: W, height: W, channels: 3 }, one = { ...raw, channels: 1 };
  const read = (t) => sharp(Buffer.from(t.getImage())).removeAlpha().resize(W).raw().toBuffer();
  const jpeg = async (b, quality, w = W) => new Uint8Array(await sharp(b, { raw }).resize(w).jpeg({ quality, chromaSubsampling: '4:4:4' }).toBuffer());
  const soft = (b, r, med) => { let s = sharp(b, { raw: one }); if (med) s = s.median(med); return s.blur(r).extractChannel(0).raw().toBuffer(); };
  const colour = m.getBaseColorTexture(), metal = m.getMetallicRoughnessTexture(), relief = m.getNormalTexture();
  const c = await read(colour), q = await read(metal), warm = Buffer.alloc(W * W), blue = Buffer.alloc(W * W);
  for (let i = 0, e = 0; i < c.length; i += 3, e++) {
    const l = 0.3 * c[i] + 0.59 * c[i + 1] + 0.11 * c[i + 2];
    warm[e] = 255 * ease(-4, 22, c[i] - c[i + 2]); blue[e] = 255 * ease(10, 34, c[i + 2] - c[i]) * ease(55, 105, l);
  }
  const bronze = await soft(warm, k, k > 1 ? 7 : 5), near = await soft(blue, 7 * k);
  for (let i = 0, e = 0; i < c.length; i += 3, e++) {
    const b = bronze[e] / 255, w = near[e] / 255, lit = Math.max((blue[e] / 255) * ease(0.12, 0.3, w), ease(0.38, 0.5, w)); // specks go, holes in a lens fill
    const l = 0.3 * c[i] + 0.59 * c[i + 1] + 0.11 * c[i + 2], warmed = [l * 0.46 + c[i] * 0.66, l * 0.37 + c[i + 1] * 0.56, l * 0.24 + c[i + 2] * 0.5];
    for (let j = 0; j < 3; j++) c[i + j] = clamp(lerp(b * warmed[j] * GAIN + (1 - b) * l * [0.62, 0.66, 0.74][j], LIGHT[j], lit), 0, 255);
    q[i] = 255; q[i + 1] = clamp(lerp(90, 60, b) + 0.35 * q[i + 1], 0, 255); q[i + 2] = (1 - lit) * lerp(200, 245, b); // no shade, rough, metal
  }
  colour.setImage(await jpeg(c, 88)).setMimeType('image/jpeg'); metal.setImage(await jpeg(q, 82, 1024)).setMimeType('image/jpeg');
  if (relief) relief.setImage(new Uint8Array(await sharp(Buffer.from(relief.getImage())).removeAlpha().resize(2048).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer())).setMimeType('image/jpeg');
  m.setMetallicFactor(1).setRoughnessFactor(1).setOcclusionTexture(null).setEmissiveTexture(null).setEmissiveFactor([0, 0, 0]);
}

// 3. The lamps: [x, y, z, radius, half length, small]
const lamps = [...(S.orbs ?? [])];
for (const [x, y, r] of S.engines ?? []) { // the disc goes where the nozzle's floor is: the nearest points seen from behind, a quarter of the way in
  const cells = new Map();
  eachPoint((v) => { const a = v[0] - x, b = v[1] - y; if (a * a + b * b > r * r * 0.7) return; const key = `${Math.floor(a / r * 6)},${Math.floor(b / r * 6)}`; if (!(cells.get(key) < v[2])) cells.set(key, v[2]); });
  const z = [...cells.values()].sort((a, b) => a - b); if (!z.length) throw new Error(`no hull behind the engine at ${x},${y}`);
  lamps.push([x, y, z[Math.floor(z.length * 0.25)], r, 0.005]);
}
if (S.rim) {
  const N = 80, slice = (z) => clamp(Math.floor((z - z0) / (z1 - z0) * N), 0, N - 1), sides = [-1, 1].map(() => Array.from({ length: N }, () => []));
  eachPoint((v) => { if (S.rimY == null || Math.abs(v[1] - S.rimY) < 0.01) sides[v[0] < 0 ? 0 : 1][slice(v[2])].push([Math.abs(v[0]), v[1]]); });
  sides.forEach((slices, s) => {
    const edge = slices.map((a) => { // how wide the ship is there, and at what height
      if (!a.length) return null; a.sort((p, q) => q[0] - p[0]); const x = a[Math.floor(a.length * 0.004)][0];
      return [x, S.rimY ?? median(a.filter((p) => p[0] > x - 0.012).map((p) => p[1]))];
    });
    for (let z = z0 + 0.02; z < z1 - 0.09; z += 0.016) { // only where the edge runs on smoothly: no lamp floats beside a tip
      const i = slice(z), near = [-2, -1, 0, 1, 2].map((e) => edge[clamp(i + e, 0, N - 1)]); if (near.includes(null)) continue;
      const [x, y] = edge[i]; if (x < 0.1 || Math.abs(y - median(near.map((p) => p[1]))) > 0.012 || Math.abs(x - median(near.map((p) => p[0]))) > (S.rimY == null ? 0.02 : 0.03)) continue;
      lamps.push([(s ? 1 : -1) * (x - 0.0005), y, z, 0.0032, 0.0045, true]);
    }
  });
}
{ // their texture: a storm of light with dark veins (glass: dark, with light running through it); its first rows plain light, for the small ones
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (v) => v * v * (3 - 2 * v), a = f(x - X), b = f(y - Y), row = (j, k) => lerp(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), a); return lerp(lerp(row(0, 0), row(1, 0), b), lerp(row(0, 1), row(1, 1), b), f(z - Z)); };
  const cloud = (x, y, z) => { let s = 0, a = 0.5; for (let k = 0; k < 5; k++) { s += a * noise(x, y, z); x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 11; a *= 0.5; } return s / 0.97; };
  const W = 1024, H = 512, px = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H * Math.PI, z = -Math.cos(v), u = x / W * 2 * Math.PI + z * 2.6, X = Math.cos(u) * Math.sin(v) * 3 + 9, Y = Math.sin(u) * Math.sin(v) * 3 + 9, Z = z * 1.6 + 9;
    const a = cloud(X, Y, Z), b = cloud(X + 4, Y + 2, Z + 7), n = cloud(X + 2.6 * a, Y + 2.6 * b, Z + 1.5 * a), ridge = 1 - Math.abs(2 * cloud(X * 1.6 + 2 * b, Y * 1.6 + 2 * a, Z * 1.4) - 1);
    const small = y < 14, hot = small ? 0 : clamp(ease(0.86, 0.99, ridge) * 0.9 + ease(0.6, 0.74, n));
    const dark = small ? 0 : (1 - hot) * (S.glass ? ease(0.9, 0.72, ridge) * ease(0.66, 0.52, n) * 0.94 : ease(0.43, 0.33, n) * 0.85);
    for (let j = 0; j < 3; j++) px[(y * W + x) * 3 + j] = lerp(lerp(LIGHT[j], [8, 12, 20][j], dark), [255, 253, 248][j], hot);
  }
  const P = [], N = [], U = [], I = [];
  for (const [ox, oy, oz, r, half, small] of lamps) {
    const first = P.length / 3, K = small ? 10 : 48, J = small ? 6 : 24;
    for (let j = 0; j <= J; j++) for (let i = 0; i <= K; i++) {
      const a = i / K * 2 * Math.PI, s = Math.sin(j / J * Math.PI), z = -Math.cos(j / J * Math.PI), n = [Math.cos(a) * s / r, Math.sin(a) * s / r, z / half], l = Math.hypot(...n);
      P.push(ox + Math.cos(a) * s * r, oy + Math.sin(a) * s * r, oz + z * half); N.push(...n.map((v) => v / l)); U.push(...(small ? [0.5, 0.012] : [i / K, j / J]));
      if (i < K && j < J) { const e = first + j * (K + 1) + i; I.push(e, e + 1, e + K + 1, e + 1, e + K + 2, e + K + 1); }
    }
  }
  const buffer = root.listBuffers()[0], acc = (type, a) => d.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  const image = new Uint8Array(await sharp(px, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 86, chromaSubsampling: '4:4:4' }).toBuffer());
  const mat = d.createMaterial('lamps').setMetallicFactor(0).setRoughnessFactor(0.9).setBaseColorTexture(d.createTexture('lamps').setImage(image).setMimeType('image/jpeg'));
  root.listMeshes()[0].addPrimitive(d.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint32Array(I))).setAttribute('POSITION', acc('VEC3', new Float32Array(P))).setAttribute('NORMAL', acc('VEC3', new Float32Array(N))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(U))));
}

// 4. Out: the ship, and its shape alone for the highlights
await d.transform(weld());
if (!FULL) for (const p of hull) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: Math.min(1, 300000 / hull.reduce((s, x) => s + faces(x), 0)), error: 0.001 });
await d.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
fs.mkdirSync(OUT, { recursive: true });
const file = join(OUT, `relic-${SHIP}${FULL ? '-full' : ''}.glb`); await io.write(file, d);
console.log(file, hull.reduce((s, p) => s + faces(p), 0), 'faces', lamps.length, 'lamps', (fs.statSync(file).size / 1e6).toFixed(1), 'MB');
if (!FULL) {
  const low = await io.read(file);
  for (const m of low.getRoot().listMeshes()) for (const p of m.listPrimitives()) { if (p.getMaterial()?.getName() === 'lamps') { p.dispose(); continue; } p.setMaterial(null); for (const name of p.listSemantics()) if (name !== 'POSITION') p.setAttribute(name, null); }
  await low.transform(prune(), weld()); const n = low.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + faces(p), 0);
  await low.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, 20000 / n), error: 0.02 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(join(OUT, `relic-${SHIP}-low.glb`), low);
}
