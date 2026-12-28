// Builds the Orb fleet, the grey spheres, by code: no picture-to-model service (docs/ships.md, "The fleet"):
//
//   node tools/model-kit/spheres.mjs --modules <node_modules> <out folder> [<ship id> ...]
//   node tools/model-kit/spheres.mjs --modules <node_modules> --design <a ship's file from the Ship designer> <out folder> <ship id>
//   the same files for a ship put together and painted in games/ship-designer.html (docs/ship-designer.md)
//   FULL=1 in front: the full set, 4K textures and rounder shapes; without it the light set, as before
//
// Writes <out>/<id>/<id>.glb (one mesh; 2K colour, relief and metal textures) and <id>-low.glb (few faces, sharp edges, for the dot
// highlights). Nose +z, up +y. Prints which end is wider: the entry's `front`. The same seed gives the same ship every time. <node_modules>: as for finish.mjs.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { PX, TILE, TAU, clamp, mix, step, random, hash, norm, Mesh, geodeShip, sphereShip, lanceShip, ringShip, shiftShip, pierceShip, guardShip, jamShip, burstShip } from '../../src/ships/parts/shapes.js';
import { assemble } from '../../src/ships/parts/parts.js';
import { readShip } from '../../src/ships/parts/file.js';
import { AREAS, areaAt, linear, srgb, tint } from '../../src/ships/parts/paint.js';

const args = process.argv.slice(2), option = (name) => { const at = args.indexOf(name); return at >= 0 ? args.splice(at, 2)[1] ?? '' : null; }, NM = option('--modules'), FILE = option('--design');
const [OUT, ...PICK] = args;
const DESIGN = FILE ? readShip(fs.readFileSync(FILE, 'utf8')).ship ?? null : null;
if (FILE !== null && (!DESIGN || PICK.length !== 1 || !/^[a-z0-9-]+$/.test(PICK[0]))) { console.error('--design takes one ship\'s file and one ship id (a-z, 0-9, -)'); process.exit(1); }
if (!NM || !OUT) { console.error('usage: node tools/model-kit/spheres.mjs --modules <node_modules> <out folder> [<ship id> ...]'); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(join(NM, 'x.js')).resolve(name))); return name === 'sharp' ? x.default : x; };
const { Document, NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS, EXTTextureWebP } = await load('@gltf-transform/extensions');
const { meshopt } = await load('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await load('meshoptimizer'), sharp = await load('sharp');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

function noise(x, y, z) { // smooth, 0 to 1
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), L = (s, t, w) => s + (t - s) * w;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), a), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c);
}
const cloud = (x, y, z) => noise(x, y, z) * 0.5 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.2;

// ---- the texture: two discs (the ball's upper and lower half), then tiles for the metal parts ----
const S = process.env.FULL ? 2 : 1, TX = PX * S; // PX: the units the tiles are laid out in; TX: the texture's pixels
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
  if (DESIGN?.paint) { // the ship's own colours, as the page shows them
    const to = AREAS.map((a) => (DESIGN.paint[a] ? linear(DESIGN.paint[a]) : null)), light = Array.from({ length: 256 }, (_, v) => linear(`#${v.toString(16).padStart(2, '0').repeat(3)}`)[0]);
    for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) { const a = areaAt(x / S, y / S); if (a < 0 || !to[a]) continue; const i = (y * TX + x) * 3; tint([light[buf[i]], light[buf[i + 1]], light[buf[i + 2]]], a, to[a]).forEach((v, k) => { buf[i + k] = Math.round(srgb(v) * 255); }); }
  }
  const pack = (b, quality, size = TX) => sharp(b, { raw: { width: TX, height: TX, channels: 3 } }).resize(size).webp({ quality }).toBuffer(); // relief and metal stay 2K, as Sogni's full models have them: nine ships at 4K times three fill the memory
  return { colour: await pack(buf, 88), relief: await pack(relief, 90, PX), kind: await pack(kind, 85, PX) };
}

const SHIPS = DESIGN ? { [PICK[0]]: (m, low) => Object.assign(m, assemble(DESIGN, { low, fine: S })) } : { 'orb-mothership': geodeShip, 'orb-cruiser': sphereShip, 'orb-destroyer': lanceShip, 'orb-dart': ringShip, 'orb-shift': shiftShip, 'orb-pierce': pierceShip, 'orb-guard': guardShip, 'orb-jam': jamShip, 'orb-burst': burstShip }, texture = await paint();
for (const [id, make] of Object.entries(SHIPS)) {
  if (PICK.length && !PICK.includes(id)) continue;
  fs.mkdirSync(join(OUT, id), { recursive: true });
  for (const low of [false, true]) {
    const m = new Mesh({ low, fine: S }); make(m, low); if (!DESIGN) m.facing();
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
