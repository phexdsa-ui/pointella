// A sharp face on a full body: the large picture of the head is laid onto the front of the body's own head
// (docs/model-kit.md, "A sharp face on the body"). Nothing is cut off, the body stays whole.
//
//   node join.mjs body.glb head.png out.glb [picture.png]
//
// No library, no graphics card. It looks at the model with the camera Sogni built it for, stands it in the picture it was made
// from (picture.png, else the best of those beside the body), finds the photo's eyes, nose and mouth in that picture, and gives the
// front of the head one picture of its own: the photo in the middle, the body's own colours towards the sides, so that no edge shows.

const COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, KIND = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array };

/** A .glb as Sogni makes them (one mesh, not packed): { g: its JSON, bin, at: { POSITION, NORMAL, TANGENT, TEXCOORD_0 }, index }. */
export function readGlb(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = v.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n))), bin = bytes.subarray(28 + n);
  const prims = (g.meshes ?? []).flatMap((m) => m.primitives); if (prims.length !== 1 || g.extensionsRequired?.length) throw new Error('only a model with one plain mesh can be joined');
  const get = (i) => { const a = g.accessors[i], b = g.bufferViews[a.bufferView], K = KIND[a.componentType], k = COMP[a.type], from = (b.byteOffset ?? 0) + (a.byteOffset ?? 0); if (!K || (b.byteStride && b.byteStride !== k * K.BYTES_PER_ELEMENT)) throw new Error('the numbers in the model are packed'); return new K(Uint8Array.from(bin.subarray(from, from + a.count * k * K.BYTES_PER_ELEMENT)).buffer); };
  return { g, bin, index: Uint32Array.from(get(prims[0].indices)), at: Object.fromEntries(Object.entries(prims[0].attributes).map(([k, i]) => [k, get(i)])) };
}

const join1 = (parts) => { const o = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o; };
/** Less alike than this (0 is the same, 1 has nothing in common) the photo and the body's picture are not the same face: same ones had .01 to .43, others .71 and more. */
export const FITS = 0.6;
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
/** How much of a spot of the photo is the head (1) or its plain ground (0). Ground is what looks like the photo's edges and reaches them: grey eyes, a grey beard or a shine on the skin stay head. */
function cutOut(photo, G = 512) {
  const l = [0, 0, 0], r = [0, 0, 0], c = [0, 0, 0], like = new Uint8Array(G * G), is = new Float32Array(G * G).fill(1), todo = [];
  for (let y = 0; y < G; y++) { const v = (y + 0.5) / G; photo(0.01, Math.min(v, 0.6), l); photo(0.99, Math.min(v, 0.6), r); for (let x = 0; x < G; x++) { const u = (x + 0.5) / G; let d = 0; photo(u, v, c); for (let e = 0; e < 3; e++) d += Math.abs(c[e] - (l[e] * (1 - u) + r[e] * u)); like[y * G + x] = d < 55 ? 1 : 0; } }
  const go = (o) => { if (like[o] && is[o]) { is[o] = 0; todo.push(o); } }; for (let i = 0; i < G; i++) { go(i); if (i < G * 0.6) { go(i * G); go(i * G + G - 1); } }
  while (todo.length) { const o = todo.pop(), x = o % G; if (x) go(o - 1); if (x < G - 1) go(o + 1); if (o >= G) go(o - G); if (o < G * G - G) go(o + G); }
  spread(is, G, 1); return (u, v) => is[Math.min(G - 1, Math.max(0, Math.floor(v * G))) * G + Math.min(G - 1, Math.max(0, Math.floor(u * G)))];
}
const spot = ([s, x, t, y], u, v) => [(u - 0.5) * s + 0.5 + x, (v - 0.5) * t + 0.5 + y];

/** Two places after each other: first `a`, then `b`. */
const after = (a, b) => [a[0] * b[0], a[1] * b[0] + b[1], a[2] * b[2], a[3] * b[2] + b[3]];
/** Down the hill from `best` [cost, place] in ever smaller steps; the picture is never pulled more than 5% out of shape. */
const climb = (cost, best, step) => { for (let st = step; st > 0.0004; st *= 0.6) for (let go = true, i = 0; go && i < 20; i++) { go = false; for (let a = 0; a < 4; a++) for (const w of [1, -1]) { const m = [...best[1]]; m[a] += w * st; if (a === 0) m[2] += w * st; if (Math.abs(m[2] / m[0] - 1) > 0.05) continue; const k = cost(m); if (k < best[0]) { best = [k, m]; go = true; } } } return best; };
/** The details of a picture, `G` dots a side: its brightness against its surroundings. */
const details = (f, G, near, far) => { const a = new Float32Array(G * G); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) a[y * G + x] = f((x + 0.5) / G, (y + 0.5) / G); spread(a, G, near); const b = spread(a.slice(), G, far); return a.map((v, i) => Math.max(-25, Math.min(25, v - b[i]))); };
/** How unlike two pictures' details are with `b` at a place, in the middle of the head from the brow to the chin: 0 the same .. 1 nothing in common. */
const unlikeness = (a, b, G, headShare) => {
  const pts = []; for (let y = 0.067 + headShare * 0.15; y < 0.1 + headShare * 0.85; y += 1 / G) for (let x = 0.5 - headShare * 0.3; x < 0.5 + headShare * 0.3; x += 1 / G) pts.push([x, y, a[Math.floor(y * G) * G + Math.floor(x * G)]]);
  return (m) => { let ab = 0, aa = 0, bb = 0, sa = 0, sb = 0; for (const [x, y, p] of pts) { const [u, v] = spot(m, x, y); if (u < 0 || v < 0 || u > 1 || v > 1) return 2; const X = Math.min(G - 1.01, Math.max(0, u * G - 0.5)), Y = Math.min(G - 1.01, Math.max(0, v * G - 0.5)), i = X | 0, j = Y | 0, e = X - i, f = Y - j, o = j * G + i, q = (b[o] * (1 - e) + b[o + 1] * e) * (1 - f) + (b[o + G] * (1 - e) + b[o + G + 1] * e) * f; ab += p * q; aa += p * p; bb += q * q; sa += p; sb += q; } const n = pts.length; return 1 - (ab - sa * sb / n) / Math.sqrt((aa - sa * sa / n) * (bb - sb * sb / n) + 1); };
};
/** Where the photo lies on another picture of the same head, tried at every size and spot: coarse features first, then the fine ones. */
function match(pic, photo, headShare) {
  const c = [0, 0, 0], f = (p) => (u, v) => { p(u, v, c); return grey(c); }, C = 64, G = 256, coarse = unlikeness(details(f(pic), C, 1, 5), details(f(photo), C, 1, 5), C, headShare), fine = unlikeness(details(f(pic), G, 1, 9), details(f(photo), G, 1, 9), G, headShare), found = [];
  for (let s = 0.6; s <= 1.61; s += 0.05) for (let u = -0.16; u <= 0.161; u += 0.016) for (let v = -0.24; v <= 0.241; v += 0.016) { const m = [s, u, s, v]; found.push([coarse(m), m]); }
  found.sort((a, b) => a[0] - b[0]); const few = []; for (const q of found) { if (few.length === 6) break; if (few.every((o) => Math.hypot(o[1][0] - q[1][0], o[1][1] - q[1][1], o[1][3] - q[1][3]) > 0.06)) few.push(q); }
  return few.map(([, m]) => { const at = climb(coarse, [coarse(m), m], 0.01)[1]; return climb(fine, [fine(at), at], 0.008); }).sort((a, b) => a[0] - b[0])[0];
}

/** Where a face is dark (+) and light (-), in distances between the pupils from the middle between them: [x, y, wide, high, how much]. */
const FACE = [[0, 0, 0.16, 0.07, 1], [0, 0, 0.07, 0.08, 0.6], [0.02, -0.34, 0.22, 0.06, 0.8], [0.02, 0.36, 0.22, 0.12, -0.5]].flatMap(([x, y, ...r]) => [[-0.5 - x, y, ...r], [0.5 + x, y, ...r]]).concat([[0, 0.1, 0.13, 0.35, -0.6], [0, 0.72, 0.17, 0.05, 0.5], [0, 1.08, 0.3, 0.05, 0.7], [0, 0.88, 0.2, 0.06, -0.3], [0, -0.6, 0.6, 0.15, -0.3]]);
/** The two eyes in a sharp picture of a head whose crown is at 0.067 and whose neck ends `share` below: { sure, x, y, apart } in 0..1, or null when they can't be seen (a visor, dark glasses). */
export function eyesIn(photo, share, G = 256) {
  const c = [0, 0, 0], H = share * G, a = details((x, y) => { photo(x, y, c); return grey(c); }, G, 1, Math.round(H * 0.06)), pts = []; let best = null;
  for (let y = -0.75; y <= 1.3; y += 0.07) for (let x = -0.95; x <= 0.951; x += 0.07) { let v = 0; for (const [u, w, p, q, f] of FACE) v += f * Math.exp(-(((x - u) / p) ** 2) - ((y - w) / q) ** 2); pts.push([x, y, -v]); }
  const mean = pts.reduce((m, p) => m + p[2], 0) / pts.length, size = Math.sqrt(pts.reduce((m, p) => m + (p[2] - mean) ** 2, 0)); for (const p of pts) p[2] = (p[2] - mean) / size;
  const like = (x, y, apart) => { let ab = 0, bb = 0, sb = 0; for (const [u, v, f] of pts) { const X = Math.round(x + u * apart), Y = Math.round(y + v * apart), q = X < 0 || Y < 0 || X >= G || Y >= G ? 0 : a[Y * G + X]; ab += f * q; bb += q * q; sb += q; } return ab / Math.sqrt(bb - sb * sb / pts.length + 1); };
  for (let apart = H * 0.13; apart < H * 0.36; apart *= 1.05) for (let y = G * 0.067 + H * 0.3; y < G * 0.067 + H * 0.65; y += 1.5) for (let x = G / 2 - H * 0.1; x < G / 2 + H * 0.1; x += 1.5) { const sure = like(x, y, apart); if (!best || sure > best.sure) best = { sure, x, y, apart }; }
  const { sure, x, y } = best, X = (x + 0.5) / G, Y = (y + 0.5) / G, A = best.apart / G; if (sure < 0.25) return null;
  // the pupils themselves: the darkest two spots close by
  const dark = (u, v) => { let m = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { photo(u + i * A * 0.025, v + j * A * 0.025, c); m += grey(c); } return m / 25; };
  let at = [Infinity, A, Y]; for (let d = -0.12; d <= 0.241; d += 0.02) for (let v = -0.1; v <= 0.101; v += 0.02) { const a = A * (1 + d), m = dark(X - a / 2, Y + v * A) + dark(X + a / 2, Y + v * A) + 60 * (Math.abs(d) + Math.abs(v)); if (m < at[0]) at = [m, a, Y + v * A]; }
  // the skin between and over them is that of the nose: not so under a visor
  const tone = (u, v) => { photo(u, v, c); const n = c[0] + c[1] + c[2] + 1; return [c[0] / n, c[1] / n, n]; }, nose = tone(X, Y + A * 0.45), bare = ([u, v]) => { const t = tone(X + u * A, Y + v * A); return Math.hypot(t[0] - nose[0], t[1] - nose[1]) < 0.09 && t[2] > nose[2] * 0.4; };
  return [[-0.08, 0], [0.08, 0], [0, -0.2], [-0.05, -0.32], [0.05, -0.32], [-0.5, 0.35], [0.5, 0.35]].every(bare) ? { sure, x: X, y: at[2], apart: at[1] } : null;
}
/** The body with calm skin round both eyes: Sogni makes the lids thick rolls, and the photo on top brings its own. The large shape stays, what is finer than a lid goes. */
export function calmEyes(B, P, depth, S, { x0, y1, side }, { x, y, apart }, tall) {
  const n = P.length / 3, O = B.at.POSITION.slice(), N = B.at.NORMAL.slice(), px = side / S, A = apart * S, k = Math.max(1, Math.round(A * 0.14)), w = Math.ceil(A * 0.76) + 3 * k + 2, W = 2 * w + 1, d = CAMERA * tall, flat = new Uint8Array(n);
  for (const s of [-1, 1]) {
    const cx = Math.round((x + s * apart / 2) * S), cy = Math.round((y + 0.05 * apart) * S), was = new Float32Array(W * W), get = (a, i, j) => a[Math.min(W - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
    let mid = -Infinity; for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) mid = Math.max(mid, depth[(cy + j) * S + cx + i] ?? -Infinity);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) was[j * W + i] = Math.max(mid - tall * 0.05, depth[(cy + j - w) * S + cx + i - w] ?? -Infinity);
    const calm = was.slice(); for (let i = 0; i < 3; i++) spread(calm, W, k);
    const mask = (i, j) => 1 - soft((Math.hypot((i - w) / (A * ((i - w) * s > 0 ? 0.76 : 0.47)), (j - w) / (A * 0.58)) - 0.6) / 0.4), now = was.map((z, o) => z + (calm[o] - z) * mask(o % W, Math.floor(o / W)));
    const between = (a, u, v) => { const i = Math.floor(u), j = Math.floor(v), e = u - i, f = v - j; return (get(a, i, j) * (1 - e) + get(a, i + 1, j) * e) * (1 - f) + (get(a, i, j + 1) * (1 - e) + get(a, i + 1, j + 1) * e) * f; };
    for (let i = 0; i < n; i++) {
      const u = (P[i * 3] - x0) / px - 0.5 - cx + w, v = (y1 - P[i * 3 + 1]) / px - 0.5 - cy + w; if (u < 0 || v < 0 || u > W - 1 || v > W - 1) continue; const m = mask(u, v); if (m <= 0) continue;
      const z = P[i * 3 + 2], old = between(was, u, v), on = old + (between(calm, u, v) - old) * m, deep = z < old - tall * 0.012; if (deep && z < on - tall * 0.002) continue;
      // back along its line of sight, so the photo stays where it is on it; what lies deeper stays under it
      const to = deep ? on - tall * 0.002 : z + (between(calm, u, v) - z) * m, f = (d - to) / d; O[i * 3] = P[i * 3] * f; O[i * 3 + 1] = P[i * 3 + 1] * f; O[i * 3 + 2] = to;
      if (deep) continue; flat[i] = m > 0.3 ? 1 : 0;
      const a = -(between(now, u + 1, v) - between(now, u - 1, v)) / (2 * px), b = (between(now, u, v + 1) - between(now, u, v - 1)) / (2 * px), l = Math.hypot(a, b, 1), g = soft(m * 2), q = [0, 1, 2].map((e) => N[i * 3 + e] * (1 - g) + [a, b, 1][e] / l * g), h = Math.hypot(...q) || 1; for (let e = 0; e < 3; e++) N[i * 3 + e] = q[e] / h;
    }
  }
  // a fold pressed flat has a side that looks inwards, at the same depth as the skin: that one goes
  const I = B.index, keep = [], turn = (t) => { const [a, b, c] = [I[t], I[t + 1], I[t + 2]]; return flat[a] && flat[b] && flat[c] ? (P[b * 3] - P[a * 3]) * (P[c * 3 + 1] - P[a * 3 + 1]) - (P[c * 3] - P[a * 3]) * (P[b * 3 + 1] - P[a * 3 + 1]) : 0; };
  let front = 0; for (let t = 0; t < I.length; t += 3) front += turn(t); for (let t = 0; t < I.length; t += 3) if (turn(t) * front >= 0) keep.push(I[t], I[t + 1], I[t + 2]);
  return { ...B, index: new Uint32Array(keep), at: { ...B.at, POSITION: O, NORMAL: N } };
}

/** The model as the picture saw it: Sogni builds it for a camera about 1.7 figures in front of its middle, so what is nearer is larger. */
export const CAMERA = 1.7;
const through = (P, tall) => { const o = new Float32Array(P.length), d = CAMERA * tall; for (let i = 0; i < P.length; i += 3) { const f = d / (d - P[i + 2]); o[i] = P[i] * f; o[i + 1] = P[i + 1] * f; o[i + 2] = P[i + 2]; } return o; };
/** Where the whole figure stands in its picture, by its outline down to the knees: { off: part of the dots that differ, place: picture = middle + model * size }. */
function stand(P, { w, h, k, data }) {
  const Q = 4, W = Math.floor(w / Q), H = Math.floor(h / Q), fig = new Uint8Array(W * H), q = k > 2 ? 1 : 0; let top = -Infinity, low = Infinity, t0 = H, b0 = 0; for (let i = 1; i < P.length; i += 3) { top = Math.max(top, P[i]); low = Math.min(low, P[i]); }
  for (let y = 0; y < H; y++) { const a = (y * Q + 2) * w, l = (a + 2) * k, r = (a + w - 3) * k; for (let x = 0; x < W; x++) { const o = (a + x * Q + 2) * k, t = x / W; let d = 0; for (let e = 0; e <= 2; e++) d += Math.abs(data[o + e * q] - (data[l + e * q] * (1 - t) + data[r + e * q] * t)); if (d > 75) { fig[y * W + x] = 1; t0 = Math.min(t0, y); b0 = y; } } }
  const N = 400, side = (top - low) * 1.02, x0 = -side / 2, y1 = top + side * 0.01, own = new Uint8Array(N * N), pts = []; if (b0 - t0 < H * 0.3) throw new Error('no figure found in the body\'s picture');
  for (let i = 0; i < P.length; i += 3) { const x = Math.floor((P[i] - x0) / side * N), y = Math.floor((y1 - P[i + 1]) / side * N); if (x >= 0 && y >= 0 && x < N && y < N) own[y * N + x] = 1; }
  closed(own, N); for (let y = 0; y < N * 0.72; y += 2) for (let x = 0; x < N; x += 2) pts.push([x0 + (x + 0.5) / N * side, y1 - (y + 0.5) / N * side, own[y * N + x]]);
  const cost = ([s, x, t, y]) => { let miss = 0; for (const [a, b, c] of pts) { const u = Math.floor(x * W + a * s * W), v = Math.floor(y * H - b * t * W); if ((u >= 0 && v >= 0 && u < W && v < H ? fig[v * W + u] : 0) !== c) miss++; } return miss / pts.length; };
  const s = (b0 - t0) / (top - low) / W, m = [s, 0.5, s, (t0 + top * s * W) / H], [off, [a, x, t, y]] = climb(cost, [cost(m), m], 0.03); return { off, at: (X, Y) => [x + X * a, y - Y * t * W / H] };
}
/** Small holes between the points of a figure are closed. */
function closed(a, N) { const b = a.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const o = y * N + x; if (!b[o] && ((b[o - 1] && b[o + 1]) || (b[o - N] && b[o + N]))) a[o] = 1; } }

/** The body with the colours of its head moved to the photo's, all the way round: null when its picture can't be changed. */
function recolour(B, V, view, w, S, photo, { x0, y1, side }, y0, zlib) {
  const mat = B.g.materials[0], tex = B.g.textures[mat.pbrMetallicRoughness.baseColorTexture.index], im = B.g.images[tex.source], bv = B.g.bufferViews[im.bufferView]; if ((mat.alphaMode ?? 'OPAQUE') !== 'OPAQUE') return null;
  const src = readPng(B.bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength), zlib), { w: W, h: H, k, data } = src, q = k > 2 ? 1 : 0, P = V.at.POSITION, U = V.at.TEXCOORD_0, I = V.index, n = P.length / 3, c = [0, 0, 0], known = [];
  // what the photo changed, spot by spot on the front
  const step = Math.max(1, Math.round(S / 72)); for (let y = step >> 1; y < S; y += step) for (let x = step >> 1; x < S; x += step) { const o = y * S + x; if (w[o] < 0.9) continue; photo(o, c); known.push([x0 + (x + 0.5) / S * side, y1 - (y + 0.5) / S * side, view.depth[o], view.rgb[o * 3], view.rgb[o * 3 + 1], view.rgb[o * 3 + 2], c[0], c[1], c[2]]); }
  if (known.length < 50) return null; const K = Float32Array.from(known.flat()), move = new Float32Array(n * 3), at = pictureOf(B, mat.pbrMetallicRoughness.baseColorTexture, zlib), s2 = 1 / (side * 0.3) ** 2, z2 = 1 / (side * 0.15) ** 2, c2 = 1 / 28 ** 2, D = new Float32Array(known.length);
  for (let i = 0; i < n; i++) {
    const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2]; if (Y < y0 - side * 0.04) continue; at(U[i * 2], U[i * 2 + 1], c); let min = Infinity;
    for (let j = 0, o = 0; j < D.length; j++, o += 9) { D[j] = ((K[o] - X) ** 2 + (K[o + 1] - Y) ** 2) * s2 + (K[o + 2] - Z) ** 2 * z2 + ((K[o + 3] - c[0]) ** 2 + (K[o + 4] - c[1]) ** 2 + (K[o + 5] - c[2]) ** 2) * c2; if (D[j] < min) min = D[j]; }
    let a = 0, r = 0, g = 0, b = 0; for (let j = 0, o = 0; j < D.length; j++, o += 9) { const d = D[j] - min; if (d > 6) continue; const f = Math.exp(-d); a += f; r += f * (K[o + 6] - K[o + 3]); g += f * (K[o + 7] - K[o + 4]); b += f * (K[o + 8] - K[o + 5]); }
    const f = soft((Y - y0 + side * 0.04) / (side * 0.08)) / a; move[i * 3] = r * f; move[i * 3 + 1] = g * f; move[i * 3 + 2] = b * f;
  }
  const out = new Uint8Array(W * H * 3), done = new Uint8Array(W * H); for (let o = 0; o < W * H; o++) for (let e = 0; e < 3; e++) out[o * 3 + e] = data[o * k + e * q];
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], d = I[t + 2]; if (P[a * 3 + 1] < y0 - side * 0.04 && P[b * 3 + 1] < y0 - side * 0.04 && P[d * 3 + 1] < y0 - side * 0.04) continue;
    const ax = U[a * 2] * W, ay = U[a * 2 + 1] * H, bx = U[b * 2] * W, by = U[b * 2 + 1] * H, dx = U[d * 2] * W, dy = U[d * 2 + 1] * H, A = (by - dy) * (ax - dx) + (dx - bx) * (ay - dy); if (Math.abs(A) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, dy) - 1.5)); y <= Math.min(H - 1, Math.max(ay, by, dy) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, dx) - 1.5)); x <= Math.min(W - 1, Math.max(ax, bx, dx) + 1); x++) {
      const o = y * W + x; if (done[o] === 2) continue; let l = ((by - dy) * (x + 0.5 - dx) + (dx - bx) * (y + 0.5 - dy)) / A, m = ((dy - ay) * (x + 0.5 - dx) + (ax - dx) * (y + 0.5 - dy)) / A, r = 1 - l - m; const inside = l >= 0 && m >= 0 && r >= 0; if (!inside && done[o]) continue;
      if (!inside) { l = Math.max(0, l); m = Math.max(0, m); r = Math.max(0, r); const z = l + m + r; l /= z; m /= z; r /= z; } done[o] = inside ? 2 : 1;
      for (let e = 0; e < 3; e++) out[o * 3 + e] = Math.max(0, Math.min(255, data[o * k + e * q] + move[a * 3 + e] * l + move[b * 3 + e] * m + move[d * 3 + e] * r));
    }
  }
  const png = writePng(W, H, out, zlib), g = structuredClone(B.g), end = (B.bin.length + 3) & ~3, bin = new Uint8Array(end + png.length); bin.set(B.bin); bin.set(png, end); g.images[tex.source].bufferView = g.bufferViews.push({ buffer: 0, byteOffset: end, byteLength: png.length }) - 1; return { ...B, g, bin };
}
/** The body with the photo on the front of its head: { glb, off: how unlike the photo and the picture are, place, stands, painted: how many triangles }.
 *  `picture` is the one the body was made from: it shows where on the model the face is, so nothing is guessed from the model's own blurred face. */
export function join(bodyBytes, photoBytes, pictureBytes, zlib, S = 2048) {
  let B = readGlb(bodyBytes), O = B.at.POSITION; const n = O.length / 3, mat = B.g.materials[0].pbrMetallicRoughness; if (!B.at.NORMAL || !B.at.TEXCOORD_0 || !mat?.baseColorTexture) throw new Error('the body has no colours');
  let top = -Infinity, low = Infinity; for (let i = 1; i < O.length; i += 3) { top = Math.max(top, O[i]); low = Math.min(low, O[i]); } const tall = top - low; let P = through(O, tall), V = { at: { ...B.at, POSITION: P }, index: B.index };
  top = -Infinity; for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]); const y0 = shoulders(P, { tall, top }), side = (top - y0) * 1.5, share = (top - y0) / side; let mid = 0, k = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > top - tall * 0.08) { mid += P[i]; k++; }
  const box = { x0: mid / k - side / 2, y1: top + side * 0.1, side }, colour = pictureOf(B, mat.baseColorTexture, zlib), photo = sampler(readPng(photoBytes, zlib)), raw = readPng(pictureBytes, zlib), whole = sampler(raw), stands = stand(P, raw);
  const [l, u] = stands.at(box.x0, box.y1), [r, d] = stands.at(box.x0 + side, box.y1 - side), pic = (x, y, c) => whole(l + x * (r - l), u + y * (d - u), c), M = 300, small = seen(V, colour, box, M), own = (x, y, c) => { const o = Math.min(M - 1, Math.max(0, Math.floor(y * M))) * M + Math.min(M - 1, Math.max(0, Math.floor(x * M))); for (let e = 0; e < 3; e++) c[e] = small.depth[o] === -Infinity ? 128 : small.rgb[o * 3 + e]; };
  // the model's own brow, eyes and mouth may move the picture a little on it, never far
  const t = [0, 0, 0], G = 256, light = (f) => details((x, y) => { f(x, y, t); return grey(t); }, G, 1, 9), alike = unlikeness(light(own), light(pic), G, share), near1 = (m) => (Math.max(Math.abs(m[0] - 1), Math.abs(m[2] - 1), Math.abs(m[1]) * 4, Math.abs(m[3]) * 2) > 0.06 ? 9 : alike(m)), on = climb(near1, [near1([1, 0, 1, 0]), [1, 0, 1, 0]], 0.01)[1];
  const [off, lies] = match(pic, photo, share), place = after(on, lies);
  // one picture for the front of the head; `w` is how much of the photo shows
  const near = S / 2048, eyes = eyesIn((x, y, c) => photo(...spot(place, x, y), c), share); let view = seen(V, colour, box, S);
  if (eyes && off <= FITS) { B = calmEyes(B, P, view.depth, S, box, eyes, tall); O = B.at.POSITION; P = through(O, tall); V = { at: { ...B.at, POSITION: P }, index: B.index }; view = seen(V, colour, box, S); }
  const head = cutOut(photo), c = [0, 0, 0], w = new Float32Array(S * S), facing = spread(view.face, S, Math.round(16 * near)), unlike = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x; if (view.depth[o] === -Infinity) continue; const Y = (y + 0.5) / S, [u, v] = spot(place, (x + 0.5) / S, Y); if (u <= 0 || v <= 0 || u >= 1 || v >= 1) continue; photo(u, v, c); w[o] = soft((head(u, v) - 0.3) / 0.6) * soft((facing[o] - 0.1) / 0.4) * soft((box.y1 - Y * side - (y0 - tall * 0.02)) / (tall * 0.03)) * soft((1 - v) / 0.04); unlike[o] = Math.hypot(c[0] - view.rgb[o * 3], c[1] - view.rgb[o * 3 + 1], c[2] - view.rgb[o * 3 + 2]); }
  // below the chin the clothes start: there the photo stays off where it has another colour (a beard beside the collar)
  const tone = (a, i) => { const n = Math.hypot(a[i], a[i + 1], a[i + 2]) + 1; return [a[i] / n, a[i + 1] / n, a[i + 2] / n]; }, cheeks = (get) => { const m = [0, 0, 0]; for (let y = 0.45; y < 0.7; y += 0.01) for (let x = -0.12; x <= 0.12; x += 0.01) { get(0.5 + x * share, 0.067 + y * share, t); for (let e = 0; e < 3; e++) m[e] += t[e]; } return tone(m, 0); };
  const skinB = cheeks(own), skinP = cheeks((x, y, c) => photo(...spot(place, x, y), c)), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let y = Math.floor(S * 0.4); y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x; if (!w[o] || far(tone(view.rgb, o * 3), skinB) > 0.1) continue; photo(...spot(place, (x + 0.5) / S, (y + 0.5) / S), c); if (far(tone(c, 0), skinP) < 0.22) unlike[o] = 0; }
  spread(unlike, S, Math.round(10 * near)); const chin = Math.floor(S * (0.067 + (top - y0) / side * 0.9)), shut = new Uint8Array(S * S), todo = [];
  // only clothes that reach the picture's edge: a spot with photo all round it is a flaw on the neck, and the photo covers it
  const go = (o) => { if (!shut[o] && unlike[o] > 80) { shut[o] = 1; todo.push(o); } }; for (let y = chin; y < S; y++) { go(y * S); go(y * S + S - 1); } for (let x = 0; x < S; x++) go(S * S - S + x);
  while (todo.length) { const o = todo.pop(), x = o % S; if (x) go(o - 1); if (x < S - 1) go(o + 1); if (o >= S * (chin + 1)) go(o - S); if (o < S * S - S) go(o + S); }
  for (let o = chin * S; o < S * S; o++) if (shut[o]) w[o] *= 1 - soft((unlike[o] - 80) / 50);
  spread(spread(w, S, Math.round(5 * near), true), S, Math.round(6 * near));
  // the sides and the back take the photo's colours too: what the photo changed at the nearest spot of the same colour, it changes there
  const around = recolour(B, V, view, w, S, (o, c) => photo(...spot(place, (o % S + 0.5) / S, (Math.floor(o / S) + 0.5) / S), c), box, y0, zlib); if (around) view = seen(V, pictureOf(around, mat.baseColorTexture, zlib), box, S);
  const rough = mat.metallicRoughnessTexture ? seen(V, pictureOf(B, mat.metallicRoughnessTexture, zlib), box, S).rgb : null, rgb = new Uint8Array(S * S * 3), orm = new Uint8Array(S * S * 3), SKIN = [255, 170, 0];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, [u, v] = spot(place, (x + 0.5) / S, (y + 0.5) / S); photo(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)), c); for (let e = 0; e < 3; e++) { rgb[o * 3 + e] = view.rgb[o * 3 + e] * (1 - w[o]) + c[e] * w[o]; orm[o * 3 + e] = (rough ? rough[o * 3 + e] : SKIN[e]) * (1 - w[o]) + SKIN[e] * w[o]; } }
  // what lies at the front or close behind it (the folds round the eyes) wears it, all else keeps its own
  const wears = Uint8Array.from({ length: n }, (_, i) => { const x = Math.floor((P[i * 3] - box.x0) / side * S), y = Math.floor((box.y1 - P[i * 3 + 1]) / side * S), o = y * S + x; return x > 0 && y > 0 && x < S - 1 && y < S - 1 && w[o] > 0.004 && P[i * 3 + 2] > view.depth[o] - tall * (0.012 + 0.03 * w[o]) ? 1 : 0; });
  const front = [], rest = [], I = B.index; for (let t = 0; t < I.length; t += 3) (wears[I[t]] && wears[I[t + 1]] && wears[I[t + 2]] ? front : rest).push(I[t], I[t + 1], I[t + 2]);
  const flat = { POSITION: O, NORMAL: B.at.NORMAL, TEXCOORD_0: new Float32Array(n * 2) }; for (let i = 0; i < n; i++) { flat.TEXCOORD_0[i * 2] = (P[i * 3] - box.x0) / side; flat.TEXCOORD_0[i * 2 + 1] = (box.y1 - P[i * 3 + 1]) / side; }
  const a = writePng(S, S, rgb, zlib), b = writePng(S, S, orm, zlib), tex = (index) => ({ index, texCoord: 0 }), smooth = { magFilter: 9729, minFilter: 9729, wrapS: 33071, wrapT: 33071 };
  const skin = { bin: join1([a, b]), g: { materials: [{ pbrMetallicRoughness: { baseColorTexture: tex(0), metallicRoughnessTexture: tex(1) }, occlusionTexture: tex(1), doubleSided: true }], samplers: [smooth], textures: [{ source: 0, sampler: 0 }, { source: 1, sampler: 0 }], images: [0, 1].map((bufferView) => ({ mimeType: 'image/png', bufferView })), bufferViews: [{ byteOffset: 0, byteLength: a.length }, { byteOffset: a.length, byteLength: b.length }] } };
  return { glb: writeGlb([[around ?? B, only(B.at, rest)], [skin, only(flat, front)]]), off, place, on, stands: stands.off, eyes, painted: front.length / 3 };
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

/** The picture a body was made from, out of several: the one its outline stands in best. */
export function madeFrom(bodyBytes, pictures, zlib) {
  const { at: { POSITION: O } } = readGlb(bodyBytes); let top = -Infinity, low = Infinity; for (let i = 1; i < O.length; i += 3) { top = Math.max(top, O[i]); low = Math.min(low, O[i]); } const P = through(O, top - low);
  return pictures.map((p) => { try { return [stand(P, readPng(p, zlib)).off, p]; } catch { return [9, p]; } }).sort((a, b) => a[0] - b[0])[0]?.[1];
}

if (/join\.mjs$/.test(globalThis.process?.argv?.[1] ?? '')) {
  const fs = await import('node:fs'), path = await import('node:path'), zlib = await import('node:zlib'), [body, head, out, given] = process.argv.slice(2); if (!out) { console.error('node join.mjs body.glb head.png out.glb [the picture the body was made from]'); process.exit(1); }
  const dir = path.dirname(body), found = given ? [given] : fs.readdirSync(dir).filter((f) => /^(picture-.*|chosen)\.png$/.test(f)).map((f) => path.join(dir, f)); if (!found.length) { console.error('Which picture was the body made from? Give it as the fourth name.'); process.exit(1); }
  const bytes = fs.readFileSync(body), all = found.map((f) => fs.readFileSync(f)), picture = all.length > 1 ? madeFrom(bytes, all, zlib) : all[0], r = join(bytes, fs.readFileSync(head), picture, zlib);
  console.log(`picture of the body: ${found[all.indexOf(picture)]}\noutline ${(r.stands * 100).toFixed(1)}% off, photo ${r.off.toFixed(2)} unlike, moved ${r.on.map((x) => x.toFixed(3)).join(' ')}`);
  if (r.off > FITS) { console.error('The photo is not the same face as the picture, so nothing was made.'); process.exit(1); }
  fs.writeFileSync(out, r.glb); console.log(`${out}: the photo lies on ${r.painted} triangles, ${r.eyes ? 'the lids are smoothed' : 'no eyes found, so the lids stay as they are'}`);
  const { viewPage } = await import('./character.mjs').catch(() => ({})), page = out.replace(/\.glb$/, '') + '.html'; if (viewPage) { fs.writeFileSync(page, viewPage(path.basename(out), Buffer.from(r.glb).toString('base64'))); console.log(`look: ${page}`); }
}
