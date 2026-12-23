// A sharp face on a full body: the large picture of the head is laid onto the front of the body's own head
// (docs/model-kit.md, "A sharp face on the body"). Nothing is cut off, the body stays whole.
//
//   node join.mjs body.glb head.png out.glb
//
// No library, no graphics card. It looks at the model's head from the front, finds where the picture lies on it (outline and
// brightness first, then brows, eyes and mouth), and gives the front of the head one picture of its own: the photo in the
// middle, the body's own colours towards the sides, so that no edge shows.

const COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, KIND = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array };

/** A .glb as Sogni makes them (one mesh, not packed): { g: its JSON, bin, at: { POSITION, NORMAL, TANGENT, TEXCOORD_0 }, index }. */
export function readGlb(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = v.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n))), bin = bytes.subarray(28 + n);
  const prims = (g.meshes ?? []).flatMap((m) => m.primitives); if (prims.length !== 1 || g.extensionsRequired?.length) throw new Error('only a model with one plain mesh can be joined');
  const get = (i) => { const a = g.accessors[i], b = g.bufferViews[a.bufferView], K = KIND[a.componentType], k = COMP[a.type], from = (b.byteOffset ?? 0) + (a.byteOffset ?? 0); if (!K || (b.byteStride && b.byteStride !== k * K.BYTES_PER_ELEMENT)) throw new Error('the numbers in the model are packed'); return new K(Uint8Array.from(bin.subarray(from, from + a.count * k * K.BYTES_PER_ELEMENT)).buffer); };
  return { g, bin, index: Uint32Array.from(get(prims[0].indices)), at: Object.fromEntries(Object.entries(prims[0].attributes).map(([k, i]) => [k, get(i)])) };
}

const join1 = (parts) => { const o = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o; };
/** Less alike than this (0 is the same, 1 has nothing in common) the picture is not the model's face. */
export const FITS = 0.88;
/** The colours of a .png (8 bits, as Sogni's are): { w, h, k: numbers a dot, data }. */
export function readPng(bytes, zlib) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), w = v.getUint32(16), h = v.getUint32(20), k = { 0: 1, 2: 3, 4: 2, 6: 4 }[bytes[25]], parts = [];
  if (bytes[24] !== 8 || !k || bytes[28]) throw new Error('this kind of .png is not read here');
  for (let i = 8; i < bytes.length;) { const n = v.getUint32(i); if (v.getUint32(i + 4) === 0x49444154) parts.push(bytes.subarray(i + 8, i + 8 + n)); i += n + 12; }
  const raw = zlib.inflateSync(join1(parts)), line = w * k, data = new Uint8Array(line * h);
  for (let y = 0, r = 0; y < h; y++) {
    const f = raw[r++], o = y * line;
    for (let x = 0; x < line; x++, r++) {
      const a = x >= k ? data[o + x - k] : 0, b = y ? data[o + x - line] : 0, c = x >= k && y ? data[o + x - line - k] : 0; let p = 0;
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1; else if (f === 4) { const q = a + b - c, da = Math.abs(q - a), db = Math.abs(q - b), dc = Math.abs(q - c); p = da <= db && da <= dc ? a : db <= dc ? b : c; }
      data[o + x] = raw[r] + p;
    }
  }
  return { w, h, k, data };
}
/** A .png of r, g, b dots. */
export function writePng(w, h, rgb, zlib) {
  const raw = new Uint8Array((w * 3 + 1) * h); for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  const chunk = (t, d) => { const o = new Uint8Array(d.length + 12), v = new DataView(o.buffer); v.setUint32(0, d.length); o.set(new TextEncoder().encode(t), 4); o.set(d, 8); v.setUint32(d.length + 8, zlib.crc32(o.subarray(4, d.length + 8))); return o; };
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head[8] = 8; head[9] = 2;
  return join1([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', new Uint8Array(0))]);
}
/** The square round the head in a picture of a whole figure on a plain ground: { x, y, side }. */
export function headIn({ w, h, k, data }) {
  const at = (x, y) => (y * w + x) * k, half = new Float32Array(h), mids = new Float32Array(h), q = k > 2 ? 1 : 0; let top = -1, low = 0;
  for (let y = 0; y < h; y++) { // the ground is what the row has at both edges
    const a = at(2, y), b = at(w - 3, y); let l = -1, r = -1, n = 0;
    for (let x = 3; x < w - 3; x++) { const o = at(x, y), t = x / w; let d = 0; for (let j = 0; j <= 2; j++) d += Math.abs(data[o + j * q] - (data[a + j * q] * (1 - t) + data[b + j * q] * t)); if (d > 75) { if (l < 0) l = x; r = x; n++; } }
    if (n > w * .015) { if (top < 0) top = y; low = y; half[y] = (r - l) / 2; mids[y] = (l + r) / 2; }
  }
  const tall = low - top; if (top < 0 || tall < h * .4) throw new Error('no figure found'); let wide = 0, x = 0, n = 0, neck = 0;
  for (let y = top; y < low && !neck; y++) { const d = (y - top) / tall; if (d < .1) { wide = Math.max(wide, half[y]); x += mids[y]; n++; } else if (half[y] > wide * 1.45) neck = y; }
  if (!neck || neck - top > tall * .45) throw new Error('no shoulders found'); const side = Math.round(Math.min(w, (neck - top) * 1.5));
  return { side, x: Math.round(Math.max(0, Math.min(w - side, x / n - side / 2))), y: Math.round(Math.max(0, top - side * .1)) };
}
/** That square of a .png as a picture of its own, 1024 x 1024. */
export function cropHead(bytes, zlib, size = 1024) {
  const p = readPng(bytes, zlib), c = headIn(p), out = new Uint8Array(size * size * 3), q = p.k > 2 ? 1 : 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = Math.min(p.w - 1.001, c.x + x * c.side / size), v = Math.min(p.h - 1.001, c.y + y * c.side / size), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = (j * p.w + i) * p.k, d = p.w * p.k;
    for (let e = 0; e < 3; e++) { const g = e * q; out[(y * size + x) * 3 + e] = (p.data[o + g] * (1 - a) + p.data[o + p.k + g] * a) * (1 - b) + (p.data[o + d + g] * (1 - a) + p.data[o + d + p.k + g] * a) * b; }
  }
  return writePng(size, size, out, zlib);
}
/** Where the shoulders start: the first height under the crown at which the body is much wider than the head. */
export function shoulders(body, { tall, top }) {
  const N = 200, half = new Float32Array(N); let mid = 0, n = 0; for (let i = 0; i < body.length; i += 3) if (body[i + 1] > top - tall * .08) { mid += body[i]; n++; } mid /= n;
  for (let i = 0; i < body.length; i += 3) { const k = Math.min(N - 1, Math.floor((top - body[i + 1]) / tall * N)); half[k] = Math.max(half[k], Math.abs(body[i] - mid)); }
  let wide = 0; for (let k = 0; k < N; k++) { if (k > N * .06 && half[k] > wide * 1.45) return top - tall * k / N; if (k < N * .4) wide = k <= N * .1 ? Math.max(wide, half[k]) : wide; } throw new Error('no shoulders found');
}

const soft = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** A model's picture, and its colour at a place 0..1: at(u, v, out). */
function pictureOf(m, ref, zlib) {
  const im = m.g.images[m.g.textures[ref.index].source], v = m.g.bufferViews[im.bufferView]; if (im.mimeType !== 'image/png') throw new Error('the model\'s pictures are not .png');
  return sampler(readPng(m.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), zlib));
}
const sampler = ({ w, h, k, data }) => (u, v, out) => {
  const q = k > 2 ? 1 : 0, x = Math.min(w - 1.001, Math.max(0, u * w - 0.5)), y = Math.min(h - 1.001, Math.max(0, v * h - 0.5)), i = x | 0, j = y | 0, a = x - i, b = y - j, c = (j * w + i) * k, d = c + w * k;
  for (let e = 0; e < 3; e++) { const g = e * q; out[e] = (data[c + g] * (1 - a) + data[c + k + g] * a) * (1 - b) + (data[d + g] * (1 - a) + data[d + k + g] * a) * b; }
};
const grey = (c, i = 0) => c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11;

/** The model from the front, `size` dots a side, in the square `box` { x0, y1, side }: depth, colour and how much each dot faces us. */
function seen({ at: { POSITION: P, NORMAL: N, TEXCOORD_0: U }, index: I }, colour, { x0, y1, side }, size) {
  const depth = new Float32Array(size * size).fill(-Infinity), rgb = new Float32Array(size * size * 3), face = new Float32Array(size * size), c = [0, 0, 0], k = size / side;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], d = I[t + 2]; if (P[a * 3 + 1] < y1 - side) continue;
    const ax = (P[a * 3] - x0) * k, bx = (P[b * 3] - x0) * k, dx = (P[d * 3] - x0) * k, ay = (y1 - P[a * 3 + 1]) * k, by = (y1 - P[b * 3 + 1]) * k, dy = (y1 - P[d * 3 + 1]) * k, D = (by - dy) * (ax - dx) + (dx - bx) * (ay - dy); if (Math.abs(D) < 1e-9) continue;
    const xe = Math.min(size - 1, Math.max(ax, bx, dx) - 0.5), ye = Math.min(size - 1, Math.max(ay, by, dy) - 0.5);
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, dy) - 0.5)); y <= ye; y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - 0.5)); x <= xe; x++) {
      const p = ((by - dy) * (x + 0.5 - dx) + (dx - bx) * (y + 0.5 - dy)) / D, q = ((dy - ay) * (x + 0.5 - dx) + (ax - dx) * (y + 0.5 - dy)) / D, r = 1 - p - q; if (p < 0 || q < 0 || r < 0) continue;
      const z = P[a * 3 + 2] * p + P[b * 3 + 2] * q + P[d * 3 + 2] * r, o = y * size + x; if (z <= depth[o]) continue; depth[o] = z; face[o] = N[a * 3 + 2] * p + N[b * 3 + 2] * q + N[d * 3 + 2] * r;
      colour(U[a * 2] * p + U[b * 2] * q + U[d * 2] * r, U[a * 2 + 1] * p + U[b * 2 + 1] * q + U[d * 2 + 1] * r, c); rgb[o * 3] = c[0]; rgb[o * 3 + 1] = c[1]; rgb[o * 3 + 2] = c[2];
    }
  }
  return { depth, rgb, face };
}
/** Each dot becomes the mean (or, with `least`, the smallest) of the `k` dots on each side, across and down. */
function spread(a, size, k, least = false) {
  for (const d of [1, size]) { const b = a.slice(); for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) { const o = d === 1 ? i * size + j : j * size + i; let q = least ? 1 : 0, n = 0; for (let e = Math.max(-k, -j); e <= Math.min(k, size - 1 - j); e++) { const z = b[o + e * d]; if (least) q = Math.min(q, z); else { q += z; n++; } } a[o] = least ? q : q / n; } }
  return a;
}
/** How far a dot of the photo is from its plain ground, which is read off both edges. */
const ground = (photo) => { const l = [0, 0, 0], r = [0, 0, 0]; return (u, v, c) => { photo(0.01, Math.min(v, 0.6), l); photo(0.99, Math.min(v, 0.6), r); let d = 0; for (let e = 0; e < 3; e++) d += Math.abs(c[e] - (l[e] * (1 - u) + r[e] * u)); return d; }; };
const spot = ([s, x, t, y], u, v) => [(u - 0.5) * s + 0.5 + x, (v - 0.5) * t + 0.5 + y];

/** Where the photo lies on the front view: { place: [width, x, height, y], off: 0 alike .. 1 nothing in common }. */
function lay(view, size, photo, headShare) {
  const c = [0, 0, 0], out = ground(photo), pts = []; for (let y = 0; y < size * (0.07 + headShare); y += 5) for (let x = 0; x < size; x += 5) { const o = y * size + x; pts.push([(x + 0.5) / size, (y + 0.5) / size, view.depth[o] > -Infinity ? 1 : 0, grey(view.rgb, o * 3)]); }
  const rough = (m) => { let n = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0, miss = 0; for (const q of pts) { const [u, v] = spot(m, q[0], q[1]); if (u < 0 || v < 0 || u > 1 || v > 1) { miss += q[2]; continue; } photo(u, v, c); const i = out(u, v, c) > 60 ? 1 : 0; if (i !== q[2]) miss++; if (i && q[2]) { const L = grey(c); n++; a += L; b += q[3]; aa += L * L; bb += q[3] ** 2; ab += L * q[3]; } } return n < 200 ? 9 : miss / pts.length * 3 + 1 - (ab - a * b / n) / Math.sqrt((aa - a * a / n) * (bb - b * b / n) + 1); };
  const climb = (cost, best, step) => { for (let st = step; st > 0.0004; st *= 0.6) for (let go = true, i = 0; go && i < 20; i++) { go = false; for (let a = 0; a < 4; a++) for (const w of [1, -1]) { const m = [...best[1]]; m[a] += w * st; if (a === 0) m[2] += w * st; if (Math.abs(m[2] / m[0] - 1) > 0.05) continue; const k = cost(m); if (k < best[0]) { best = [k, m]; go = true; } } } return best; };
  let first = [Infinity]; for (let s = 0.8; s <= 1.5; s += 0.05) for (let u = -0.12; u <= 0.121; u += 0.04) for (let v = -0.12; v <= 0.121; v += 0.04) { const m = [s, u, s, v], k = rough(m); if (k < first[0]) first = [k, m]; }
  first = climb(rough, first, 0.02)[1];
  // the details: brightness against its surroundings, in the middle of the head from the brow to the chin
  const G = 256, fine = (f) => { const a = new Float32Array(G * G); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) a[y * G + x] = f((x + 0.5) / G, (y + 0.5) / G); spread(a, G, 1); const b = spread(a.slice(), G, 9); return a.map((v, i) => Math.max(-25, Math.min(25, v - b[i]))); };
  const mine = fine((x, y) => { const o = Math.floor(y * size) * size + Math.floor(x * size); return view.depth[o] === -Infinity ? 128 : grey(view.rgb, o * 3); }), its = fine((x, y) => { photo(x, y, c); return grey(c); });
  const at = (a, u, v) => { const x = Math.min(G - 1.01, Math.max(0, u * G - 0.5)), y = Math.min(G - 1.01, Math.max(0, v * G - 0.5)), i = x | 0, j = y | 0, p = x - i, q = y - j, o = j * G + i; return (a[o] * (1 - p) + a[o + 1] * p) * (1 - q) + (a[o + G] * (1 - p) + a[o + G + 1] * p) * q; };
  const detail = (m) => { let ab = 0, aa = 0, bb = 0; for (let y = 0.067 + headShare * 0.15; y < 0.1 + headShare * 0.85; y += 1 / G) for (let x = 0.5 - headShare * 0.3; x < 0.5 + headShare * 0.3; x += 1 / G) { const [u, v] = spot(m, x, y), a = at(mine, x, y), b = at(its, u, v); ab += a * b; aa += a * a; bb += b * b; } return 1 - ab / Math.sqrt(aa * bb + 1); };
  let best = [Infinity]; for (let s = -0.12; s <= 0.121; s += 0.03) for (let u = -0.05; u <= 0.051; u += 0.0125) for (let v = -0.1; v <= 0.101; v += 0.0125) { const m = [first[0] + s, first[1] + u, first[0] + s, first[3] + v], k = detail(m); if (k < best[0]) best = [k, m]; }
  const [off, place] = climb(detail, best, 0.01); return { off, place };
}

/** The body with the photo on the front of its head: { glb, off, place, painted: how many triangles }. */
export function join(bodyBytes, photoBytes, zlib, S = 2048) {
  const B = readGlb(bodyBytes), P = B.at.POSITION, n = P.length / 3, mat = B.g.materials[0].pbrMetallicRoughness; if (!B.at.NORMAL || !B.at.TEXCOORD_0 || !mat?.baseColorTexture) throw new Error('the body has no colours');
  let top = -Infinity, low = Infinity; for (let i = 1; i < P.length; i += 3) { top = Math.max(top, P[i]); low = Math.min(low, P[i]); } const tall = top - low, y0 = shoulders(P, { tall, top }), side = (top - y0) * 1.5; let mid = 0, k = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > top - tall * 0.08) { mid += P[i]; k++; }
  const box = { x0: mid / k - side / 2, y1: top + side * 0.1, side }, colour = pictureOf(B, mat.baseColorTexture, zlib), photo = sampler(readPng(photoBytes, zlib)), { off, place } = lay(seen(B, colour, box, 700), 700, photo, (top - y0) / side);
  // one picture for the front of the head; `w` is how much of the photo shows
  const near = S / 2048, view = seen(B, colour, box, S), out = ground(photo), c = [0, 0, 0], w = new Float32Array(S * S), facing = spread(view.face, S, Math.round(16 * near)), unlike = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x; if (view.depth[o] === -Infinity) continue; const Y = (y + 0.5) / S, [u, v] = spot(place, (x + 0.5) / S, Y); if (u <= 0 || v <= 0 || u >= 1 || v >= 1) continue; photo(u, v, c); w[o] = soft((out(u, v, c) - 50) / 40) * soft((facing[o] - 0.1) / 0.4) * soft((box.y1 - Y * side - (y0 - tall * 0.02)) / (tall * 0.03)) * soft((1 - v) / 0.04); unlike[o] = Math.hypot(c[0] - view.rgb[o * 3], c[1] - view.rgb[o * 3 + 1], c[2] - view.rgb[o * 3 + 2]); }
  // below the chin the clothes start: there the photo stays off where it has another colour (a beard beside the collar)
  spread(unlike, S, Math.round(10 * near)); for (let y = Math.floor(S * (0.067 + (top - y0) / side * 0.9)); y < S; y++) for (let x = 0; x < S; x++) w[y * S + x] *= 1 - soft((unlike[y * S + x] - 80) / 50);
  spread(spread(w, S, Math.round(5 * near), true), S, Math.round(6 * near));
  const rough = mat.metallicRoughnessTexture ? seen(B, pictureOf(B, mat.metallicRoughnessTexture, zlib), box, S).rgb : null, rgb = new Uint8Array(S * S * 3), orm = new Uint8Array(S * S * 3), SKIN = [255, 170, 0];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, [u, v] = spot(place, (x + 0.5) / S, (y + 0.5) / S); photo(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)), c); for (let e = 0; e < 3; e++) { rgb[o * 3 + e] = view.rgb[o * 3 + e] * (1 - w[o]) + c[e] * w[o]; orm[o * 3 + e] = (rough ? rough[o * 3 + e] : SKIN[e]) * (1 - w[o]) + SKIN[e] * w[o]; } }
  // what lies at the front or close behind it (the folds round the eyes) wears it, all else keeps its own
  const wears = Uint8Array.from({ length: n }, (_, i) => { const x = Math.floor((P[i * 3] - box.x0) / side * S), y = Math.floor((box.y1 - P[i * 3 + 1]) / side * S), o = y * S + x; return x > 0 && y > 0 && x < S - 1 && y < S - 1 && P[i * 3 + 2] > view.depth[o] - tall * 0.012 && w[o] > 0.004 ? 1 : 0; });
  const front = [], rest = [], I = B.index; for (let t = 0; t < I.length; t += 3) (wears[I[t]] && wears[I[t + 1]] && wears[I[t + 2]] ? front : rest).push(I[t], I[t + 1], I[t + 2]);
  const flat = { POSITION: P, NORMAL: B.at.NORMAL, TEXCOORD_0: new Float32Array(n * 2) }; for (let i = 0; i < n; i++) { flat.TEXCOORD_0[i * 2] = (P[i * 3] - box.x0) / side; flat.TEXCOORD_0[i * 2 + 1] = (box.y1 - P[i * 3 + 1]) / side; }
  const a = writePng(S, S, rgb, zlib), b = writePng(S, S, orm, zlib), tex = (index) => ({ index, texCoord: 0 }), smooth = { magFilter: 9729, minFilter: 9729, wrapS: 33071, wrapT: 33071 };
  const skin = { bin: join1([a, b]), g: { materials: [{ pbrMetallicRoughness: { baseColorTexture: tex(0), metallicRoughnessTexture: tex(1) }, occlusionTexture: tex(1), doubleSided: true }], samplers: [smooth], textures: [{ source: 0, sampler: 0 }, { source: 1, sampler: 0 }], images: [0, 1].map((bufferView) => ({ mimeType: 'image/png', bufferView })), bufferViews: [{ byteOffset: 0, byteLength: a.length }, { byteOffset: a.length, byteLength: b.length }] } };
  return { glb: writeGlb([[B, only(B.at, rest)], [skin, only(flat, front)]]), off, place, painted: front.length / 3 };
}
/** These triangles and only the points they use. */
function only(at, I) {
  const used = new Int32Array(at.POSITION.length / 3).fill(-1), index = new Uint32Array(I.length); let n = 0; I.forEach((i, t) => { if (used[i] < 0) used[i] = n++; index[t] = used[i]; });
  const out = {}; for (const [k, a] of Object.entries(at)) { const w = a.length / used.length, o = new Float32Array(n * w); for (let i = 0; i < used.length; i++) if (used[i] >= 0) for (let j = 0; j < w; j++) o[used[i] * w + j] = a[i * w + j]; out[k] = o; }
  return { at: out, index };
}

/** Several meshes with their own pictures as one .glb: [[a model from readGlb, { at, index }], …]. */
export function writeGlb(parts) {
  const g = { asset: { version: '2.0', generator: 'Pointella model kit' }, scene: 0, scenes: [{ nodes: parts.map((_, i) => i) }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [], accessors: [], bufferViews: [], buffers: [] }, chunks = []; let size = 0;
  const view = (bytes, target) => { g.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: bytes.byteLength, ...(target && { target }) }); chunks.push(bytes); size += bytes.byteLength; const pad = -size & 3; if (pad) { chunks.push(new Uint8Array(pad)); size += pad; } return g.bufferViews.length - 1; };
  const raw = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  parts.forEach(([src, { at, index }], i) => {
    const tex0 = g.textures.length, img0 = g.images.length, sam0 = g.samplers.length, attributes = {};
    for (const [k, a] of Object.entries(at)) { const w = k === 'TANGENT' ? 4 : k === 'TEXCOORD_0' ? 2 : 3, acc = { bufferView: view(raw(a), 34962), componentType: 5126, count: a.length / w, type: `VEC${w}` }; if (k === 'POSITION') { acc.min = [Infinity, Infinity, Infinity]; acc.max = [-Infinity, -Infinity, -Infinity]; for (let j = 0; j < a.length; j++) { acc.min[j % 3] = Math.min(acc.min[j % 3], a[j]); acc.max[j % 3] = Math.max(acc.max[j % 3], a[j]); } } attributes[k] = g.accessors.push(acc) - 1; }
    const indices = g.accessors.push({ bufferView: view(raw(index), 34963), componentType: 5125, count: index.length, type: 'SCALAR' }) - 1;
    for (const im of src.g.images ?? []) { const v = src.g.bufferViews[im.bufferView]; g.images.push({ mimeType: im.mimeType, bufferView: view(src.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)) }); }
    g.samplers.push(...(src.g.samplers ?? [])); for (const t of src.g.textures ?? []) g.textures.push({ source: t.source + img0, ...(t.sampler !== undefined && { sampler: t.sampler + sam0 }) });
    const m = structuredClone(src.g.materials[0]); for (const o of [m.pbrMetallicRoughness, m]) for (const k in o ?? {}) if (k.endsWith('Texture')) o[k].index += tex0;
    m.name = i ? 'face' : 'body'; g.materials.push(m); g.meshes.push({ name: m.name, primitives: [{ attributes, indices, material: i }] }); g.nodes.push({ name: m.name, mesh: i });
  });
  g.buffers.push({ byteLength: size }); let json = new TextEncoder().encode(JSON.stringify(g)); if (json.length & 3) { const t = new Uint8Array((json.length + 3) & ~3).fill(32); t.set(json); json = t; }
  const out = new Uint8Array(28 + json.length + size), v = new DataView(out.buffer); [0x46546c67, 2, out.length, json.length, 0x4e4f534a].forEach((x, i) => v.setUint32(i * 4, x, true)); out.set(json, 20); v.setUint32(20 + json.length, size, true); v.setUint32(24 + json.length, 0x004e4942, true);
  let at = 28 + json.length; for (const c of chunks) { out.set(c, at); at += c.byteLength; } return out;
}

if (/join\.mjs$/.test(globalThis.process?.argv?.[1] ?? '')) {
  const fs = await import('node:fs'), zlib = await import('node:zlib'), [body, head, out] = process.argv.slice(2); if (!out) { console.error('node join.mjs body.glb head.png out.glb'); process.exit(1); }
  const r = join(fs.readFileSync(body), fs.readFileSync(head), zlib); fs.writeFileSync(out, r.glb); console.log(`${out}: the picture lies on ${r.painted} triangles, ${r.off.toFixed(2)} unlike${r.off > FITS ? ' (too much: is it the same face?)' : ''}`);
}
