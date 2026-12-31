// Clean eyes for a textured character (docs/characters.md, "The eyes"): generators smear them. Each eye gets its own finer spot in a free
// corner of the texture, with the skin round it as it was, and on it a white, an iris, a pupil and a lash line, fitted to the lids.
//
//   node eyes.mjs <in.glb> <out.glb> <face.js> <nose x,y> [r,g,b of the iris] [z: it faces +z, else +x as Tripo's] [thick] [shade]
//
// face.js: the character's own, its `eyes` marks measured first (Face tool, tests/face-shots.mjs). The nose as in views/face.json, ten tall.
// thick: how far modelled lashes stand up over the lid's edge (0.03 on Nova), painted dark so no old paint shows on them.
// With thick, lashes that fan out beside the eye are found by their shape (they stand off the skin) and painted dark as well.
// shade: how bright the skin is that covers left-over white round the eye; 0.5 fits smoky eyes, 0.85 plain skin.
// Copy it beside a node_modules that has @gltf-transform/core, /extensions, meshoptimizer and sharp.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const [, , IN, OUT, FACE, NOSE, IRIS = '78,106,122', FRONT = 'x', THICK = 0, SHADE = THICK > 0 ? 0.5 : 0.8] = process.argv, thick = +THICK, [NX, NY] = NOSE.split(',').map(Number), COL = IRIS.split(',').map(Number);
const marks = (await import(pathToFileURL(resolve(FACE)))).default.marks.eyes, eyes = marks.length > 1 ? marks : [marks[0], [-marks[0][0], marks[0][1], -marks[0][2], ...marks[0].slice(3)]];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(IN), node = doc.getRoot().listNodes().find((n) => n.getMesh()), M = node.getWorldMatrix(), p = node.getMesh().listPrimitives()[0], buffer = doc.getRoot().listBuffers()[0];
const P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), n = P.getCount(), e = [], I = Array.from(p.getIndices().getArray());
const at = new Float32Array(n * 3), uv = Array.from({ length: n * 2 }); // at: across (from the nose), up (from the nose), to the front, ten tall
for (let i = 0; i < n; i++) { P.getElement(i, e); const w = [0, 1, 2].map((k) => (M[k] * e[0] + M[4 + k] * e[1] + M[8 + k] * e[2] + M[12 + k]) * 10); at.set(FRONT === 'z' ? [w[0] - NX, w[1] - NY, w[2]] : [-w[2] - NX, w[1] - NY, w[0]], i * 3); U.getElement(i, e); uv[i * 2] = e[0]; uv[i * 2 + 1] = e[1]; }

const mat = p.getMaterial(), colour = mat.getBaseColorTexture(), shine = mat.getMetallicRoughnessTexture();
const open = async (t) => { const { data, info } = await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, was: Buffer.from(data), N: info.width }; };
const C = await open(colour), S = shine && await open(shine), N = C.N;
const read = (T, u, v, k) => { const x = Math.max(0, Math.min(T.N - 1.001, u * T.N - 0.5)), y = Math.max(0, Math.min(T.N - 1.001, v * T.N - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = (j * T.N + i) * 3 + k, w = T.N * 3; return (T.was[o] * (1 - a) + T.was[o + 3] * a) * (1 - b) + (T.was[o + w] * (1 - a) + T.was[o + w + 3] * a) * b; };

// where the texture is free: small squares no triangle touches
const Q = 512, q = N / Q, full = new Uint8Array(Q * Q);
for (let t = 0; t < I.length; t += 3) { const v = [0, 1, 2].map((k) => [uv[I[t + k] * 2] * Q, uv[I[t + k] * 2 + 1] * Q]), xs = v.map((x) => x[0]), ys = v.map((x) => x[1]), m = Math.max(2, Math.ceil(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 2));
  for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const k = m - i - j, x = Math.floor((v[0][0] * i + v[1][0] * j + v[2][0] * k) / m), y = Math.floor((v[0][1] * i + v[1][1] * j + v[2][1] * k) / m); if (x >= 0 && y >= 0 && x < Q && y < Q) full[y * Q + x] = 1; } }
const free = (w, h) => { for (let y = 0; y + h <= Q; y++) next: for (let x = 0; x + w <= Q; x++) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (full[(y + j) * Q + x + i]) { x += i; continue next; } for (let j = 0; j < h; j++) full.fill(1, (y + j) * Q + x, (y + j) * Q + x + w); return [x, y]; } return null; };

const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, noise = (a, s) => { const f = Math.sin(a * 127.1 + s * 311.7) * 43758.5453; return f - Math.floor(f); };
// one eye's paint at a place on the face: [r, g, b, how much of it, how rough]
function painter([ix, iy, ox, oy, up, low]) {
  const wide = Math.abs(ox - ix), dir = Math.sign(ox - ix), mid = (iy + oy) / 2, r = wide * 0.215, cx = (ix + ox) / 2 - dir * wide * 0.01, cy = Math.max(low + r * 0.98, (up + low) / 2 + r * 0.06);
  const line = (t) => iy + (oy - iy) * t, bow = (t) => Math.pow(Math.max(0, 4 * t * (1 - t)), 0.72), px = wide / 90;
  const paint = (x, y) => {
    const t = (x - ix) / (ox - ix), top = line(t) + (up - mid) * bow(t), bot = line(t) + (low + wide * 0.05 - mid) * bow(t), /* a little over the mark: the lid comes down to the mark, and nothing white looks out under it */ inn = t > 0.02 && t < 0.97 ? smooth(-px, px * 1.6, top - y) * smooth(-px, px * 1.6, y - bot) : 0;
    const lash = t > -0.02 && t < 1.05 ? Math.exp(-(((y - top - px * 0.8) / (px * (2.4 + 2 * Math.max(0, t)))) ** 2)) * smooth(-0.02, 0.25, t) * (1 - smooth(0.97, 1.05, t)) * 0.9 : 0, rim = t > 0 && t < 1 ? Math.exp(-(((y - bot + px * 0.6) / (px * 2)) ** 2)) * 0.45 * smooth(0, 0.2, t) * (1 - smooth(0.9, 1, t)) : 0;
    const d = Math.hypot(x - cx, y - cy) / r, a = Math.atan2(y - cy, x - cx), side = Math.abs(t - 0.5) * 2;
    let c = [158, 146, 139].map((v, k) => v * (1 - 0.42 * side ** 1.8) - (k ? 14 * smooth(0.6, 1, side) : 0)); // the white, darker and a little redder to the corners
    if (t < 0.12) c = c.map((v, k) => mix([138, 90, 82][k], v, smooth(0.02, 0.12, t))); // the inner corner's pink
    const f = 0.82 + 0.36 * (0.5 * noise(Math.floor((a + 7) * 14), 1) + 0.5 * noise(Math.floor((a + 7) * 31), 2)), glow = 1 + 0.32 * smooth(0.2, -0.9, Math.sin(a)), ring = 1 - 0.7 * smooth(0.68, 1, d);
    const iris = COL.map((v, k) => (mix(v, [150, 138, 108][k], 0.22 * (1 - smooth(0.4, 0.62, d)))) * f * glow * ring), pupil = 1 - smooth(0.36, 0.43, d);
    c = c.map((v, k) => mix(v, mix(iris[k], 7, pupil), 1 - smooth(0.92, 1.1, d)));
    const shade = 1 - 0.62 * (1 - smooth(0, wide * 0.2, top - y)); c = c.map((v) => v * shade); // the upper lid's shadow
    const spark = 1 - smooth(0.07, 0.16, Math.hypot(x - cx + r * 0.3, y - cy - r * 0.34) / r); c = c.map((v) => mix(v, 215, spark * 0.8));
    const l = (t + 0.05) / 1.17, over = l > 0 && l < 1 ? iy + (oy - iy) * l + (up + thick - mid) * Math.pow(4 * l * (1 - l), 0.5) : -9, shelf = thick && over > -9 && y > top - px ? (1 - smooth(-px, px * 2.5, y - over)) * smooth(0, 0.12, l) * mix(0.94, 0.8, smooth(0.15, 0.8, (y - top) / thick)) : 0;
    const dark = Math.max(lash, rim, shelf) * (1 - inn * 0.35), cover = inn + (1 - inn) * dark, k = inn / (cover || 1); // outside the lids only the lashes, over the skin
    return [mix(26, c[0] * (1 - dark), k), mix(18, c[1] * (1 - dark), k), mix(16, c[2] * (1 - dark), k), cover, mix(0.55, 0.2, inn)];
  };
  paint.under = (x, y) => { const t = (x - ix) / (ox - ix); return thick ? (line(t) + (low + wide * 0.05 - mid) * bow(t) - y) * (t > 0 && t < 1 ? 1 : -1) : -1; }; // how far under the lower lid's edge
  paint.along = (x) => { const t = (x - ix) / (ox - ix); return smooth(0, 0.16, t) * (1 - smooth(0.9, 1, t)); };
  return paint;
}

// lashes that fan out beside the eye: the slope of the face is taken out (a smooth surface through the skin round the eye's outer end), what then lies over something else is lash
if (thick) { let dots = 0; for (const E of eyes) { const dir = Math.sign(E[2] - E[0]), ox = E[2], oy = E[3], put = (i) => { const x = (at[i * 3] - ox) * dir, y = at[i * 3 + 1] - oy; return [1, x, y, x * x, x * y, y * y]; };
  const box = (i, a, b, c, d) => { const x = (at[i * 3] - ox) * dir, y = at[i * 3 + 1] - oy; return x > a && x < b && y > c && y < d && at[i * 3 + 2] > 0.2; }, A = Array.from({ length: 6 }, () => Array(7).fill(0));
  for (let t = 0; t < I.length; t += 3) { const [i, j, k] = I.slice(t, t + 3); if (![i, j, k].every((q) => box(q, -0.03, 0.13, -0.09, 0.12) && !box(q, -0.2, 0.075, -0.03, 0.07))) continue; // a big triangle counts for more: the skin has few, lashes many
    const w = Math.abs((at[j * 3] - at[i * 3]) * (at[k * 3 + 1] - at[i * 3 + 1]) - (at[k * 3] - at[i * 3]) * (at[j * 3 + 1] - at[i * 3 + 1])); for (const q of [i, j, k]) { const v = put(q); for (let a = 0; a < 6; a++) { for (let b = 0; b < 6; b++) A[a][b] += w * v[a] * v[b]; A[a][6] += w * v[a] * at[q * 3 + 2]; } } }
  for (let a = 0; a < 6; a++) { let b = a; for (let k = a; k < 6; k++) if (Math.abs(A[k][a]) > Math.abs(A[b][a])) b = k; [A[a], A[b]] = [A[b], A[a]]; for (let k = 0; k < 6; k++) if (k !== a) { const f = A[k][a] / A[a][a]; for (let j = a; j < 7; j++) A[k][j] -= f * A[a][j]; } }
  const flat = new Map(); for (let i = 0; i < n; i++) if (box(i, -0.055, 0.09, -0.045, 0.085)) flat.set(i, [at[i * 3], at[i * 3 + 1], at[i * 3 + 2] - put(i).reduce((z, v, k) => z + v * A[k][6] / A[k][k], 0)]);
  const off = (i) => { if (!flat.has(i) || !(box(i, -0.04, 0.075, -0.001, 0.06) || box(i, 0.02, 0.075, -0.02, 0.01))) return 0; const [x, y, z] = flat.get(i); let low = z; for (const v of flat.values()) if (v[2] < low && Math.hypot(v[0] - x, v[1] - y) < 0.013) low = v[2]; return z - low; }, size = [0, 0];
  for (let t = 0; t < I.length; t += 3) { const z = [0, 1, 2].map((k) => off(I[t + k])); if (Math.max(...z) < 0.01) continue; size[0]++; const a = [0, 1, 2].map((k) => [uv[I[t + k] * 2] * N, uv[I[t + k] * 2 + 1] * N]), det = (a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * (a[1][1] - a[0][1]); if (Math.abs(det) < 1e-9) continue;
    for (let y = Math.floor(Math.min(...a.map((v) => v[1])) - 1); y <= Math.max(...a.map((v) => v[1])) + 1; y++) for (let x = Math.floor(Math.min(...a.map((v) => v[0])) - 1); x <= Math.max(...a.map((v) => v[0])) + 1; x++) {
      const X = x + 0.5 - a[0][0], Y = y + 0.5 - a[0][1], b = (X * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * Y) / det, c = ((a[1][0] - a[0][0]) * Y - X * (a[1][1] - a[0][1])) / det; if (Math.max(0, -b, -c, b + c - 1) * Math.sqrt(Math.abs(det)) > 1) continue;
      const k = smooth(0.006, 0.014, z[0] * (1 - b - c) + z[1] * b + z[2] * c), o = (y * N + x) * 3; [26, 18, 16].forEach((v, j) => { C.data[o + j] = Math.min(C.data[o + j], mix(C.data[o + j], v, k)); }); size[1]++; } }
  dots += size[1]; } C.was = Buffer.from(C.data); console.log(dots, 'dots of lashes beside the eyes'); }

const kinds = p.listSemantics(), extra = [], W = thick ? 0.25 : 0.2, H = thick ? 0.13 : 0.1; let moved = 0, count = n;
for (const E of eyes) {
  const mx = (E[0] + E[2]) / 2, my = (E[4] + E[5]) / 2, inside = (i) => Math.abs(at[i * 3] - mx) < W / 2 && Math.abs(at[i * 3 + 1] - my) < H / 2 && at[i * 3 + 2] > 0.3; // the eye and a little skin
  const T = []; for (let t = 0; t < I.length; t += 3) if (inside(I[t]) && inside(I[t + 1]) && inside(I[t + 2])) T.push(t); if (!T.length) throw new Error('no skin at the eye: is the nose right, and the side it faces?');
  let w = 0, spot = null, h; for (w = 40; w >= 12 && !spot; w -= 2) { h = Math.ceil(w * H / W) + 1; spot = free(w + 2, h + 2); } if (!spot) throw new Error('no free room in the texture'); w += 2; // small squares wide
  const x0 = (spot[0] + 1) * q, y0 = (spot[1] + 1) * q, fine = w * q / W, to = (i) => [x0 + (at[i * 3] - mx + W / 2) * fine, y0 + (my + H / 2 - at[i * 3 + 1]) * fine], paint = painter(E);
  // the old picture carried over, each dot from the place on the face it lies on; two dots over the edge, so nothing else bleeds in
  const done = new Map(); for (const t of T) { const tri = [0, 1, 2].map((k) => I[t + k]), a = tri.map(to), det = (a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * (a[1][1] - a[0][1]); if (Math.abs(det) < 1e-9) continue;
    for (let y = Math.floor(Math.min(...a.map((v) => v[1])) - 3); y <= Math.max(...a.map((v) => v[1])) + 3; y++) for (let x = Math.floor(Math.min(...a.map((v) => v[0])) - 3); x <= Math.max(...a.map((v) => v[0])) + 3; x++) {
      const X = x + 0.5 - a[0][0], Y = y + 0.5 - a[0][1], b = (X * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * Y) / det, c = ((a[1][0] - a[0][0]) * Y - X * (a[1][1] - a[0][1])) / det, off = Math.max(0, -b, -c, b + c - 1) * Math.sqrt(Math.abs(det)), key = y * N + x;
      if (off > 4 || (done.has(key) && done.get(key).off <= off)) continue; const s = Math.max(0, Math.min(1, b)), r = Math.max(0, Math.min(1 - s, c)), l = 1 - s - r; done.set(key, { off, x, y, u: uv[tri[0] * 2] * l + uv[tri[1] * 2] * s + uv[tri[2] * 2] * r, v: uv[tri[0] * 2 + 1] * l + uv[tri[1] * 2 + 1] * s + uv[tri[2] * 2 + 1] * r }); } }
  const wet = new Map(), grey = (c) => { const hi = Math.max(...c); return smooth(70, 110, hi) * (1 - smooth(0.22, 0.34, (hi - Math.min(...c)) / (hi || 1))); }; // the old eye's white where skin should be
  const skin = [0, 0, 0]; let some = 0; for (const { u, v } of done.values()) { const c = [0, 1, 2].map((k) => read(C, u, v, k)); if (Math.max(...c) > 60 && Math.max(...c) - Math.min(...c) > 0.36 * Math.max(...c)) { c.forEach((x, k) => { skin[k] += x; }); some++; } } skin.forEach((x, k) => { skin[k] = some ? x / some * +SHADE : 0; });
  const was = new Map(); for (const [key, { u, v }] of done) was.set(key, [0, 1, 2].map((k) => read(C, u, v, k))); // under modelled lower lids the colour comes from the liner a little lower: Tripo's painted white hangs over them
  const soft = (x, y) => { const c = [0, 0, 0]; let m = 0; for (let i = -14; i <= 14; i += 2) for (let j = -2; j <= 2; j += 2) { const v = was.get((y + j) * N + x + i); if (v) { v.forEach((q, k) => { c[k] += q; }); m++; } } return m ? c.map((q) => q / m) : null; };
  for (const { x, y, u, v } of done.values()) { if (x < 0 || y < 0 || x >= N || y >= N) continue; let sum = [0, 0, 0, 0, 0]; for (const a of [0.17, 0.5, 0.83]) for (const b of [0.17, 0.5, 0.83]) { const c = paint((x + a - x0) / fine + mx - W / 2, my + H / 2 - (y + b - y0) / fine); for (let k = 0; k < 3; k++) sum[k] += c[k] * c[3]; sum[3] += c[3]; sum[4] += c[4] * c[3]; }
    const k = sum[3] / 9, o = (y * N + x) * 3, below = paint.under((x + 0.5 - x0) / fine + mx - W / 2, my + H / 2 - (y + 0.5 - y0) / fine), place = (x + 0.5 - x0) / fine + mx - W / 2, low = below > 0 && below < 0.036 ? soft(x, y + Math.round((0.034 - below) * fine)) : null, own = [0, 1, 2].map((j) => read(C, u, v, j)), old = low ? own.map((v, j) => mix(v, low[j], (1 - smooth(0.026, 0.036, below)) * paint.along(place))) : own, g0 = some ? grey(old) : 0, under = old.map((v, j) => mix(v, skin[j], g0)); for (let j = 0; j < 3; j++) C.data[o + j] = mix(under[j], sum[3] ? sum[j] / sum[3] : 0, k);
    if (S) { const g = Math.floor(y * S.N / N) * S.N + Math.floor(x * S.N / N), z = wet.get(g) ?? { n: 0, r: 0, m: 0 }; z.n++; z.r += mix(read(S, u, v, 1), (sum[3] ? sum[4] / sum[3] : 0) * 255, k); z.m += read(S, u, v, 2) * (1 - k); wet.set(g, z); } }
  for (const [g, z] of wet) S.data.set([255, z.r / z.n, z.m / z.n], g * 3);
  const twin = new Map(); for (const t of T) for (let k = 0; k < 3; k++) { const i = I[t + k]; if (!twin.has(i)) { twin.set(i, count++); extra.push({ i, uv: to(i).map((x) => x / N) }); } I[t + k] = twin.get(i); } moved += T.length;
  console.log(`eye at ${mx.toFixed(3)}: ${T.length} triangles, ${(fine * Math.abs(E[2] - E[0])).toFixed(0)} dots wide`);
}
for (const s of kinds) { const A = p.getAttribute(s), k = A.getElementSize(), Raw = s === 'TEXCOORD_0' ? Float32Array : A.getArray().constructor, old = A.getArray(), a = new Raw(count * k);
  if (s === 'TEXCOORD_0') a.set(uv); else a.set(old); extra.forEach((x, j) => { for (let c = 0; c < k; c++) a[(n + j) * k + c] = s === 'TEXCOORD_0' ? x.uv[c] : old[x.i * k + c]; });
  p.setAttribute(s, doc.createAccessor().setType(A.getType()).setArray(a).setNormalized(s === 'TEXCOORD_0' ? false : A.getNormalized()).setBuffer(buffer)); if (!A.listParents().some((x) => x.propertyType === 'Primitive')) A.dispose(); }
p.getIndices().setArray(new Uint32Array(I));
const save = async (t, T) => t.setImage(await sharp(T.data, { raw: { width: T.N, height: T.N, channels: 3 } }).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer()).setMimeType('image/jpeg');
await save(colour, C); if (S) await save(shine, S); await io.write(OUT, doc); console.log(`${moved} triangles moved to their own spot`);
