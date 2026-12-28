// Small models of the rigged characters, for places with many people at once (docs/characters.md, "Small models"):
//   node src/chars/cast/bake-small.mjs --modules <node_modules> [id ...]        no id: everyone in SMALL and SMALL_TOO (rigged.js)
// Takes models/<id>/<id>-tex.glb and writes models/<id>/<id>-small.glb: the same shape and place with about 12000 triangles and a
// picture of 1024 pixels, a tenth of the download. The large models' pictures lie in thousands of scraps, which fewer triangles would
// smear, so the small one gets a picture of its own, coloured from the large one's surface. No bones in it: buildTextured ties it to the skeleton like the large one.
// <node_modules>, outside the repo: npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { RIGGED, SMALL, SMALL_TOO } from './rigged.js';

const FACES = 12000, PIXELS = 1024;
const args = process.argv.slice(2), m = args.indexOf('--modules'), NM = m < 0 ? null : args.splice(m, 2)[1];
if (!NM) { console.error('usage: node src/chars/cast/bake-small.mjs --modules <node_modules> [id ...]'); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(join(NM, 'x.js')).resolve(name))); return name === 'sharp' ? x.default : x; };
const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions'), { dequantize, meshopt, prune } = await load('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await load('meshoptimizer'), sharp = await load('sharp');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
for (const id of args.length ? args : [...SMALL, ...SMALL_TOO]) {
  const dir = join(fileURLToPath(new URL('./models/', import.meta.url)), id), d = await io.read(join(dir, RIGGED[id].texture)), out = join(dir, `${id}-small.glb`);
  await d.transform(dequantize()); const prims = d.getRoot().listMeshes().flatMap((x) => x.listPrimitives()), p = prims[0]; if (prims.length !== 1) throw new Error(`${id}: ${prims.length} meshes, made for one`);
  const P = new Float32Array(p.getAttribute('POSITION').getArray()), N = new Float32Array(p.getAttribute('NORMAL').getArray()), U = new Float32Array(p.getAttribute('TEXCOORD_0').getArray()), I = new Uint32Array(p.getIndices().getArray()), mat = p.getMaterial(), pic = mat.getBaseColorTexture();
  const { data: px, info } = await sharp(pic.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), wrap = (v) => v - Math.floor(v), tint = mat.getBaseColorFactor();
  const colour = (u, v) => { const o = (Math.min(info.height - 1, Math.floor(wrap(v) * info.height)) * info.width + Math.min(info.width - 1, Math.floor(wrap(u) * info.width))) * 3; return [px[o] * tint[0], px[o + 1] * tint[1], px[o + 2] * tint[2]]; };
  // 1. what colour the surface has where: a point in each corner and in the middle of each triangle, in a grid of boxes
  const n = P.length / 3, faces = I.length / 3, lo = [Infinity, Infinity, Infinity], hi = lo.map((v) => -v); for (let i = 0; i < n * 3; i++) { const k = i % 3; lo[k] = Math.min(lo[k], P[i]); hi[k] = Math.max(hi[k], P[i]); }
  const spots = new Float32Array((n + faces) * 3), paint = new Uint8Array((n + faces) * 3), ways = new Float32Array((n + faces) * 3); spots.set(P); ways.set(N); for (let i = 0; i < n; i++) paint.set(colour(U[i * 2], U[i * 2 + 1]), i * 3);
  for (let t = 0; t < faces; t++) { const [a, b, c] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], o = (n + t) * 3; for (let k = 0; k < 3; k++) { spots[o + k] = (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3; ways[o + k] = (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]) / 3; } paint.set(colour((U[a * 2] + U[b * 2] + U[c * 2]) / 3, (U[a * 2 + 1] + U[b * 2 + 1] + U[c * 2 + 1]) / 3), o); }
  const box = Math.max(...sub(hi, lo)) / 160, boxes = new Map(), boxOf = (x, y, z) => (Math.floor((x - lo[0]) / box) * 512 + Math.floor((y - lo[1]) / box)) * 512 + Math.floor((z - lo[2]) / box);
  for (let i = 0; i < n + faces; i++) { const k = boxOf(spots[i * 3], spots[i * 3 + 1], spots[i * 3 + 2]); if (!boxes.has(k)) boxes.set(k, []); boxes.get(k).push(i); }
  const nearest = (q, way) => { let best = -1, far = Infinity; for (let r = 1; r < 6 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) for (const i of boxes.get(boxOf(q[0] + a * box, q[1] + b * box, q[2] + c * box)) ?? []) { const o = i * 3, l = (spots[o] - q[0]) ** 2 + (spots[o + 1] - q[1]) ** 2 + (spots[o + 2] - q[2]) ** 2; if (l < far && ways[o] * way[0] + ways[o + 1] * way[1] + ways[o + 2] * way[2] > 0) { far = l; best = i; } } return best; }; // the side that looks the same way: not the lining of a coat
  // 2. fewer triangles: corners in one place count as one, whatever their place in the picture; form and colour borders are kept
  const same = new Map(), at = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]}`; if (!same.has(k)) same.set(k, i); at[i] = same.get(k); }
  const A = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { A[i * 6 + k] = N[i * 3 + k]; A[i * 6 + 3 + k] = paint[i * 3 + k] / 255; }
  const [left] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 6, [0.1, 0.1, 0.1, 0.12, 0.12, 0.12], null, FACES * 3, 1, ['Permissive', 'Prune']), small = left.map((i) => at[i]), count = small.length / 3;
  const S = new Float32Array(n * 3); for (let t = 0; t < count; t++) { const v = [0, 1, 2].map((k) => small[t * 3 + k]), [a, b, c] = v.map((i) => P.subarray(i * 3, i * 3 + 3)), u = sub(b, a), w = sub(c, a), q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of v) for (let k = 0; k < 3; k++) S[i * 3 + k] += q[k]; } // soft light over the new form
  for (let i = 0; i < n; i++) { const l = Math.hypot(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) S[i * 3 + k] /= l; }
  // 3. a new picture: each two triangles a tile of their own, side by side with those near them, coloured from the surface
  const near = Array.from({ length: count }, (_, t) => { let key = 0; for (let b = 9; b >= 0; b--) for (let k = 0; k < 3; k++) { const v = (P[small[t * 3] * 3 + k] + P[small[t * 3 + 1] * 3 + k] + P[small[t * 3 + 2] * 3 + k]) / 3; key = key * 2 + ((Math.floor((v - lo[k]) / (hi[k] - lo[k] + 1e-9) * 1023) >> b) & 1); } return [key, t]; }).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const side = Math.ceil(Math.sqrt(Math.ceil(count / 2))), tile = Math.floor(PIXELS / side), img = Buffer.alloc(PIXELS * PIXELS * 3), pos = new Float32Array(count * 9), nor = new Float32Array(count * 9), uv = new Float32Array(count * 6), inner = tile - 3;
  near.forEach((t, m) => {
    const cell = m >> 1, up = m & 1; let cx = cell % side, cy = Math.floor(cell / side); if (cy & 1) cx = side - 1 - cx; // rows there and back
    const v = [0, 1, 2].map((k) => small[t * 3 + k]), X = cx * tile, Y = cy * tile, spot = up ? [[inner + 1.5, inner + 1.5], [1.5 + 0.8, inner + 1.5], [inner + 1.5, 1.5 + 0.8]] : [[1, 1], [inner + 0.2, 1], [1, inner + 0.2]];
    v.forEach((i, k) => { pos.set(P.subarray(i * 3, i * 3 + 3), (m * 3 + k) * 3); nor.set(S.subarray(i * 3, i * 3 + 3), (m * 3 + k) * 3); uv.set([(X + spot[k][0]) / PIXELS, (Y + spot[k][1]) / PIXELS], (m * 3 + k) * 2); });
    const [a, b, c] = spot, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), way = [0, 1, 2].map((k) => S[v[0] * 3 + k] + S[v[1] * 3 + k] + S[v[2] * 3 + k]);
    for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) {
      if ((x + y + 1 > tile) !== !!up) continue; // the tile's own half
      let g = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + 0.5 - a[1])) / D, h = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / D; g = Math.max(0, Math.min(1, g)); h = Math.max(0, Math.min(1, h)); if (g + h > 1) { const s = g + h; g /= s; h /= s; }
      const q = [0, 1, 2].map((k) => P[v[0] * 3 + k] * (1 - g - h) + P[v[1] * 3 + k] * g + P[v[2] * 3 + k] * h), i = nearest(q, way), o = ((Y + y) * PIXELS + X + x) * 3; if (i >= 0) for (let k = 0; k < 3; k++) img[o + k] = paint[i * 3 + k];
    }
  });
  const buffer = d.getRoot().listBuffers()[0], put = (name, type, array) => p.setAttribute(name, d.createAccessor().setType(type).setArray(array).setBuffer(buffer)); for (const name of p.listSemantics()) p.setAttribute(name, null);
  put('POSITION', 'VEC3', pos); put('NORMAL', 'VEC3', nor); put('TEXCOORD_0', 'VEC2', uv); p.setIndices(d.createAccessor().setType('SCALAR').setArray(Uint32Array.from({ length: count * 3 }, (_, i) => i)).setBuffer(buffer));
  mat.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(0.75).setBaseColorFactor([1, 1, 1, 1]);
  pic.setImage(new Uint8Array(await sharp(img, { raw: { width: PIXELS, height: PIXELS, channels: 3 } }).webp({ quality: 86 }).toBuffer())).setMimeType('image/webp');
  d.createExtension(ALL_EXTENSIONS.find((X) => X.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true);
  await d.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(out, d);
  console.log(id, `${faces} -> ${count} triangles,`, `${Math.round(fs.statSync(out).size / 1000)} kB`);
}
