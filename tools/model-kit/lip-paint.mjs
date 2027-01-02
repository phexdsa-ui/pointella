// Moves the painted lips onto the modelled ones: Tripo sometimes paints the line between the lips a little too high or low, and then there are two lines.
//
//   node lip-paint.mjs <in.glb> <out.glb> <nose x,y> <seam y of the shape> <seam y of the paint> [how far the paint lies to the side] [lower edge of the painted upper lip] [x,y,radius;...]
//
// The last one is for a mouth painted open on closed lips: over the seam the paint comes from there, so the teeth between are gone.
// The spots are blemishes elsewhere on the face: each takes its colour from the other side of it.
//
// Heights from the nose, ten tall, read off two pictures of the mouth (shape in grey, and in colour). Faces +x, as Tripo's. Nothing is made anew:
// the face is laid out flat as it looks from the front, and each dot round the mouth takes its colour from a little further up or down on it.
// Copy it beside a node_modules that has @gltf-transform/core, /extensions, meshoptimizer and sharp.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const [, , IN, OUT, NOSE, SEAM, PAINT, SIDE = 0, UPPER = PAINT, SPOTS = ''] = process.argv, [NX, NY] = NOSE.split(',').map(Number), seam = +SEAM, up = +PAINT - seam, side = +SIDE, over = +UPPER - seam, spots = SPOTS.split(';').filter(Boolean).map((s) => s.split(',').map(Number));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(IN), node = doc.getRoot().listNodes().find((n) => n.getMesh()), M = node.getWorldMatrix(), p = node.getMesh().listPrimitives()[0], P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices().getArray(), n = P.getCount(), e = [];
const at = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { P.getElement(i, e); const w = [0, 1, 2].map((k) => (M[k] * e[0] + M[4 + k] * e[1] + M[8 + k] * e[2] + M[12 + k]) * 10); at.set([-w[2] - NX, w[1] - NY, w[0]], i * 3); U.getElement(i, e); uv.set(e.slice(0, 2), i * 2); }
const tex = p.getMaterial().getBaseColorTexture(), { data, info: { width: N } } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), was = Buffer.from(data);
const X0 = -0.3, Y0 = seam - 0.25, W = 0.6, H = Math.max(0.45, ...spots.map(([, b, r]) => b + r + 0.02 - seam + 0.25)), K = 3000, w = W * K, h = H * K, flat = new Float32Array(w * h * 3), deep = new Float32Array(w * h).fill(-9), smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const read = (A, wide, high, x, y, k) => { x = Math.max(0, Math.min(wide - 1.001, x - 0.5)); y = Math.max(0, Math.min(high - 1.001, y - 0.5)); const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = (j * wide + i) * 3 + k; return (A[o] * (1 - a) + A[o + 3] * a) * (1 - b) + (A[o + wide * 3] * (1 - a) + A[o + wide * 3 + 3] * a) * b; };
const T = []; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]]; if (v.every((i) => at[i * 3] > X0 && at[i * 3] < X0 + W && at[i * 3 + 1] > Y0 && at[i * 3 + 1] < Y0 + H && at[i * 3 + 2] > 0.2)) T.push(v); }
// every dot of a triangle laid out by `place`, with its three shares; `edge`: that many dots further out
function dots(v, place, edge, f) { const a = v.map(place), det = (a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * (a[1][1] - a[0][1]); if (Math.abs(det) < 1e-9) return; const low = (k) => Math.floor(Math.min(...a.map((x) => x[k])) - edge), top = (k) => Math.ceil(Math.max(...a.map((x) => x[k])) + edge);
  for (let y = low(1); y <= top(1); y++) for (let x = low(0); x <= top(0); x++) { const X = x + 0.5 - a[0][0], Y = y + 0.5 - a[0][1], b = (X * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * Y) / det, c = ((a[1][0] - a[0][0]) * Y - X * (a[1][1] - a[0][1])) / det, off = Math.max(0, -b, -c, b + c - 1) * Math.sqrt(Math.abs(det)); if (off <= edge) f(x, y, [1 - b - c, b, c], off); } }
const sum = (A, wide, v, s, k) => v.reduce((r, i, j) => r + A[i * wide + k] * s[j], 0);
for (const v of T) dots(v, (i) => [(at[i * 3] - X0) * K, (at[i * 3 + 1] - Y0) * K], 0.7, (x, y, s) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const o = y * w + x, z = sum(at, 3, v, s, 2); if (z <= deep[o]) return; deep[o] = z; for (let k = 0; k < 3; k++) flat[o * 3 + k] = read(was, N, N, sum(uv, 2, v, s, 0) * N, sum(uv, 2, v, s, 1) * N, k); });
const best = new Map(); let moved = 0;
for (const v of T) dots(v, (i) => [uv[i * 2] * N, uv[i * 2 + 1] * N], 3, (x, y, s, off) => { const o = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || (best.has(o) && best.get(o) <= off)) return; best.set(o, off);
  const X = sum(at, 3, v, s, 0), Y = sum(at, 3, v, s, 1), k = (1 - smooth(0.17, 0.27, Math.abs(X))) * smooth(seam - 0.18, seam - 0.06, Y) * (1 - smooth(seam + 0.06, seam + 0.14, Y));
  const spot = Math.max(0, ...spots.map(([a, b, r]) => 1 - smooth(r * 0.6, r, Math.hypot(X - a, Y - b)))); if (spot > 0) { for (let q = 0; q < 3; q++) data[o * 3 + q] = data[o * 3 + q] * (1 - spot) + read(flat, w, h, (-X - X0) * K, (Y - Y0) * K, q) * spot; return; } if (k <= 0) return;
  const fx = Math.floor((X + side * k - X0) * K - 0.5), fy = Math.floor((Y + (up + (over - up) * smooth(seam - 0.001, seam + 0.009, Y)) * k - Y0) * K - 0.5); if ([0, 1, w, w + 1].some((j) => !(deep[fy * w + fx + j] > -9))) return; // nothing laid out there: leave the dot as it is, or it turns black
  for (let q = 0; q < 3; q++) data[o * 3 + q] = read(flat, w, h, (X + side * k - X0) * K, (Y + (up + (over - up) * smooth(seam - 0.001, seam + 0.009, Y)) * k - Y0) * K, q); moved++; });
tex.setImage(await sharp(data, { raw: { width: N, height: N, channels: 3 } }).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer()).setMimeType('image/jpeg'); await io.write(OUT, doc); console.log(`${T.length} triangles round the mouth, ${moved} dots moved`);
