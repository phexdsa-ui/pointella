// One figure out of two of Sogni's models: the full body, with its blurry small head cut off, and the same person's head
// as a model of its own on top (docs/model-kit.md, "A sharp head on the body").
//
//   node join.mjs body.glb head.glb out.glb
//
// No library, no graphics: it reads the two files, lays the head over the body's own head, cuts both where they lie closest
// together at the neck, and bends the head's edge onto the body there. The pictures on them are kept as they are.

const COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, KIND = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array };

/** A .glb as Sogni makes them (one mesh, not packed): { g: its JSON, bin, at: { POSITION, NORMAL, TANGENT, TEXCOORD_0 }, index }. */
export function readGlb(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = v.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n))), bin = bytes.subarray(28 + n);
  const prims = (g.meshes ?? []).flatMap((m) => m.primitives); if (prims.length !== 1 || g.extensionsRequired?.length) throw new Error('only a model with one plain mesh can be joined');
  const get = (i) => { const a = g.accessors[i], b = g.bufferViews[a.bufferView], K = KIND[a.componentType], k = COMP[a.type], from = (b.byteOffset ?? 0) + (a.byteOffset ?? 0); if (!K || (b.byteStride && b.byteStride !== k * K.BYTES_PER_ELEMENT)) throw new Error('the numbers in the model are packed'); return new K(Uint8Array.from(bin.subarray(from, from + a.count * k * K.BYTES_PER_ELEMENT)).buffer); };
  return { g, bin, index: Uint32Array.from(get(prims[0].indices)), at: Object.fromEntries(Object.entries(prims[0].attributes).map(([k, i]) => [k, get(i)])) };
}

/** The nearest of many points: near(x, y, z, limit) gives its number (or -1), `near.d` how far it is. */
export function finder(P, size) {
  const cells = new Map(), c = (x) => Math.floor(x / size) + 512, key = (i, j, k) => (i * 1024 + j) * 1024 + k;
  for (let i = 0; i < P.length; i += 3) { const k = key(c(P[i]), c(P[i + 1]), c(P[i + 2])), a = cells.get(k); if (a) a.push(i); else cells.set(k, [i]); }
  const near = (x, y, z, limit = size * 6) => {
    let best = limit * limit, at = -1; const ci = c(x), cj = c(y), ck = c(z), top = Math.ceil(limit / size);
    for (let r = 0; r <= top && (r - 1) * size < Math.sqrt(best); r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const edge = Math.abs(i) === r || Math.abs(j) === r;
      for (let k = -r; k <= r; k += edge || !r ? 1 : 2 * r) for (const q of cells.get(key(ci + i, cj + j, ck + k)) ?? []) { const d = (P[q] - x) ** 2 + (P[q + 1] - y) ** 2 + (P[q + 2] - z) ** 2; if (d < best) { best = d; at = q / 3; } }
    }
    near.d = Math.sqrt(best); return at;
  };
  return near;
}
const some = (P, want, ok) => { const all = []; for (let i = 0; i < P.length; i += 3) if (ok(P[i], P[i + 1], P[i + 2])) all.push(i); const out = [], step = Math.max(1, all.length / want); for (let k = 0; k < all.length; k += step) { const i = all[Math.floor(k)]; out.push(P[i], P[i + 1], P[i + 2]); } return new Float32Array(out); };
const topOf = (P) => { let t = -Infinity; for (let i = 1; i < P.length; i += 3) if (P[i] > t) t = P[i]; return t; };

/** A place: size s, nod a, moved by x, y, z. The head's own middle is its turning point. */
export const move = ([s, x, y, z, a], p, q, r) => { const c = Math.cos(a), n = Math.sin(a); return [s * p + x, s * (c * q - n * r) + y, s * (n * q + c * r) + z]; };

/** Where the head goes: the size, nod and place at which it lies closest over the head the body has. */
export function fit(body, head) {
  const top = topOf(body), topH = topOf(head); let low = Infinity; for (let i = 1; i < body.length; i += 3) low = Math.min(low, body[i]);
  const tall = top - low, zone = top - tall * .2, B = some(body, 60000, (x, y) => y > zone), H = some(head, 60000, () => true), nearB = finder(B, tall * .006);
  // compared from the crown down to the chin: below, the two may be dressed differently
  const cost = (m, many) => {
    const [s] = m, sb = many.b, sh = many.h, deep = top - Math.min(tall * .15, s * (topH - many.lowH)) ; let sum = 0, n = 0; const cap = tall * .02;
    for (let i = 0; i < sh.length; i += 3) { const [x, y, z] = move(m, sh[i], sh[i + 1], sh[i + 2]); if (y < deep) continue; nearB(x, y, z, cap); sum += nearB.d; n++; }
    const c = Math.cos(m[4]), k = Math.sin(m[4]);
    for (let i = 0; i < sb.length; i += 3) { if (sb[i + 1] < deep) continue; const x = (sb[i] - m[1]) / s, y = (sb[i + 1] - m[2]) / s, z = (sb[i + 2] - m[3]) / s; many.nearH(x, c * y + k * z, c * z - k * y, cap / s); sum += many.nearH.d * s; n++; }
    return n ? sum / n / tall : 1;
  };
  let lowH = Infinity; for (let i = 1; i < head.length; i += 3) lowH = Math.min(lowH, head[i]);
  const mid = (P, a) => { let lo = Infinity, hi = -Infinity; for (let i = a; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return (lo + hi) / 2; };
  const crown = some(body, 4000, (x, y) => y > top - tall * .08), bx = mid(crown, 0), bz = mid(crown, 2), nearH = finder(H, (topH - lowH) * .02);
  const rough = { b: some(body, 700, (x, y) => y > zone), h: some(head, 700, () => true), nearH, lowH }, fine = { b: some(body, 4000, (x, y) => y > zone), h: some(head, 4000, () => true), nearH, lowH };
  let all = [];
  for (let k = .1; k <= .34; k += .01) { const s = tall * k / (topH - lowH), c = some(head, 2000, (x, y) => y > topH - tall * .08 / s), m = [s, bx - s * mid(c, 0), top - s * topH, bz - s * mid(c, 2), 0]; all.push([cost(m, rough), m]); }
  all = all.sort((a, b) => a[0] - b[0]).slice(0, 4);
  const climb = ([c0, m0], many, step, end) => { let m = m0, c = many === rough ? c0 : cost(m, many); for (let k = step; k > end; k *= .6) for (let moved = true, i = 0; moved && i < 12; i++) { moved = false; const u = [m[0] * k * 2, tall * k * .2, tall * k * .2, tall * k * .2, k * 2]; for (let a = 0; a < 5; a++) for (const w of [1, -1]) { const t = [...m]; t[a] += w * u[a]; if (a === 0) t[2] -= w * u[0] * topH; if (Math.abs(t[4]) > .4) continue; const d = cost(t, many); if (d < c) { m = t; c = d; moved = true; } } } return [c, m]; };
  all = all.map((x) => climb(x, rough, .05, .004)).sort((a, b) => a[0] - b[0]);
  const [off, place] = climb(all[0], fine, .008, .0004); return { place, off, tall, top };
}

const join1 = (parts) => { const o = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o; };
/** Two heads further apart than this (share of the height) are not the same head. */
export const FITS = .012;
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
/** The colour a model has at its point i, or null when its picture is of another kind. */
function colours(m, zlib) {
  const t = m.g.materials[0].pbrMetallicRoughness?.baseColorTexture, im = t && m.g.images[m.g.textures[t.index].source]; if (im?.mimeType !== 'image/png') return () => null;
  const v = m.g.bufferViews[im.bufferView], p = readPng(m.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), zlib), U = m.at.TEXCOORD_0, step = p.k > 2 ? 1 : 0;
  return (i) => { const x = Math.min(p.w - 1, Math.max(0, Math.floor(U[i * 2] * p.w))), y = Math.min(p.h - 1, Math.max(0, Math.floor(U[i * 2 + 1] * p.h))), o = (y * p.w + x) * p.k; return [p.data[o], p.data[o + step], p.data[o + 2 * step]]; };
}

/** Where the shoulders start: the first height under the crown at which the body is much wider than the head. */
export function shoulders(body, { tall, top }) {
  const N = 200, half = new Float32Array(N); let mid = 0, n = 0; for (let i = 0; i < body.length; i += 3) if (body[i + 1] > top - tall * .08) { mid += body[i]; n++; } mid /= n;
  for (let i = 0; i < body.length; i += 3) { const k = Math.min(N - 1, Math.floor((top - body[i + 1]) / tall * N)); half[k] = Math.max(half[k], Math.abs(body[i] - mid)); }
  let wide = 0; for (let k = 0; k < N; k++) { if (k > N * .06 && half[k] > wide * 1.45) return top - tall * k / N; if (k < N * .4) wide = k <= N * .1 ? Math.max(wide, half[k]) : wide; } throw new Error('no shoulders found');
}

/** The cut: a line once round the neck, `at(x, z)` is its height in that direction. In each direction it wants to run where the
 *  figure is narrowest between head and shoulders (under the chin or the beard, over the collar, under the hair) and where the
 *  two models are alike in place and colour; from one direction to the next it may only climb a little. */
export function neck(B, head, H, f, zlib) {
  const { tall, top } = f, P = B.at.POSITION, y0 = shoulders(P, f), AROUND = 48, N = 60, hi = y0 + tall * .075, step = tall * .14 / N, cap = tall * .02;
  let x0 = 0, n = 0, za = Infinity, zb = -Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > top - tall * .08) { x0 += P[i]; n++; za = Math.min(za, P[i + 2]); zb = Math.max(zb, P[i + 2]); } x0 /= n; const z0 = (za + zb) / 2;
  const turn = (x, z) => (Math.atan2(z - z0, x - x0) / (Math.PI * 2) + 1) % 1 * AROUND, row = (y) => Math.floor((hi - y) / step), far = [P, head].map(() => new Float32Array(AROUND * N)), ids = [];
  [P, head].forEach((A, m) => { for (let i = 0; i < A.length; i += 3) { const k = row(A[i + 1]); if (k < 0 || k >= N) continue; if (!m) ids.push(i / 3); const c = Math.floor(turn(A[i], A[i + 2])) * N + k; far[m][c] = Math.max(far[m][c], Math.hypot(A[i] - x0, A[i + 2] - z0)); } });
  const near = finder(Float32Array.from(ids.flatMap((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]])), tall * .004), cb = colours(B, zlib), ch = colours(H, zlib), sum = new Float32Array(AROUND * N), num = new Uint32Array(AROUND * N);
  for (let i = 0; i < head.length; i += 3) {
    const y = head[i + 1], k = row(y); if (k < 0 || k >= N) continue; const j = near(head[i], y, head[i + 2], cap), c = Math.floor(turn(head[i], head[i + 2])) * N + k; let d = 1;
    if (j >= 0) { const a = cb(ids[j]), b = ch(i / 3); d = a && b ? Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 150) : 0; } sum[c] += (near.d / cap + d) / 2; num[c]++;
  }
  const cost = new Float32Array(AROUND * N); let some = 0;
  for (let a = 0; a < AROUND; a++) { let thin = Infinity, end = 0; for (let k = 0; k < N; k++) if (far[1][a * N + k]) end = k; for (let k = 0; k < N; k++) { const r = Math.max(far[0][a * N + k], far[1][a * N + k]); if (r) thin = Math.min(thin, r); } for (let k = 0; k < N; k++) { const c = a * N + k, r = Math.max(far[0][c], far[1][c]); if (k <= end) { cost[c] = (r - thin) / tall * 90 + (num[c] ? sum[c] / num[c] : .6); some++; } else cost[c] = 9; } }
  if (some < AROUND * N / 5) throw new Error('the head does not reach down to the neck');
  // the cheapest closed line: from each start height once round (the best start is found from a first open round)
  const round = (k0) => { let c = Float64Array.from({ length: N }, (_, k) => (k0 < 0 || k === k0 ? cost[k] : 1e9)); const from = []; for (let a = 1; a <= AROUND; a++) { const e = new Float64Array(N).fill(1e9), w = new Int16Array(N); for (let k = 0; k < N; k++) for (let j = Math.max(0, k - 4); j <= Math.min(N - 1, k + 4); j++) { const v = c[j] + (k - j) ** 2 * .02 + (a < AROUND ? cost[a * N + k] : 0); if (v < e[k]) { e[k] = v; w[k] = j; } } c = e; from.push(w); } return { c, from }; };
  const open = round(-1); let k0 = 0; for (let k = 0; k < N; k++) if (open.c[k] < open.c[k0]) k0 = k; for (let a = AROUND - 1; a >= 0; a--) k0 = open.from[a][k0];
  const shut = round(k0), line = new Float32Array(AROUND); let k = k0; for (let a = AROUND - 1; a >= 0; a--) { k = shut.from[a][k]; line[a] = hi - (k + .5) * step; }
  const smooth = line.map((_, a) => (line[(a + AROUND - 1) % AROUND] + 2 * line[a] + line[(a + 1) % AROUND]) / 4);
  const at = (x, z) => { const t = turn(x, z) - .5 + AROUND, a = Math.floor(t), w = t - a; return smooth[a % AROUND] * (1 - w) + smooth[(a + 1) % AROUND] * w; };
  return { at, front: smooth[AROUND / 4], back: smooth[AROUND * 3 / 4], off: shut.c[k0] / AROUND, line: smooth };
}
const soft = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Only the triangles for which keep(x, y, z of its middle) is true, and only the points they use. */
function trimmed(at, index, keep) {
  const P = at.POSITION, used = new Int32Array(P.length / 3).fill(-1), I = []; let n = 0;
  for (let t = 0; t < index.length; t += 3) if (keep(...[0, 1, 2].map((a) => (P[index[t] * 3 + a] + P[index[t + 1] * 3 + a] + P[index[t + 2] * 3 + a]) / 3))) for (let j = 0; j < 3; j++) { const i = index[t + j]; if (used[i] < 0) used[i] = n++; I.push(used[i]); }
  const out = {}; for (const [k, a] of Object.entries(at)) { const w = a.length / used.length, o = new Float32Array(n * w); for (let i = 0; i < used.length; i++) if (used[i] >= 0) for (let j = 0; j < w; j++) o[used[i] * w + j] = a[i * w + j]; out[k] = o; }
  return { at: out, index: Uint32Array.from(I) };
}

/** Both as one .glb: { glb, off (how far the two heads lie apart, share of the height), place, cut }. */
export function join(bodyBytes, headBytes, zlib) {
  const B = readGlb(bodyBytes), H = readGlb(headBytes), f = fit(B.at.POSITION, H.at.POSITION), { place, tall, top } = f, P = H.at.POSITION, turn = [1, 0, 0, 0, place[4]];
  for (let i = 0; i < P.length; i += 3) P.set(move(place, P[i], P[i + 1], P[i + 2]), i);
  for (const [k, w] of [['NORMAL', 3], ['TANGENT', 4]]) { const a = H.at[k]; if (a) for (let i = 0; i < a.length; i += w) a.set(move(turn, a[i], a[i + 1], a[i + 2]), i); }
  const cut = neck(B, P, H, f, zlib), over = tall * .0012, band = tall * .012, h = trimmed(H.at, H.index, (x, y, z) => y > cut.at(x, z) - over);
  // the head's edge is bent onto the body, less and less upwards
  const Q = h.at.POSITION, bodyAt = B.at.POSITION, ring = []; for (let i = 0; i < bodyAt.length; i += 3) if (Math.abs(bodyAt[i + 1] - cut.at(bodyAt[i], bodyAt[i + 2])) < band * 2) ring.push(i / 3);
  const near = finder(Float32Array.from(ring.flatMap((i) => [bodyAt[i * 3], bodyAt[i * 3 + 1], bodyAt[i * 3 + 2]])), tall * .003);
  for (let i = 0; i < Q.length; i += 3) {
    const w = 1 - soft((Q[i + 1] - cut.at(Q[i], Q[i + 2])) / band); if (w <= 0) continue; const j = near(Q[i], Q[i + 1], Q[i + 2], tall * .008); if (j < 0) continue;
    // only in or out, along the body's surface it would crumple
    const r = ring[j] * 3, m = [B.at.NORMAL?.[r] ?? 0, B.at.NORMAL?.[r + 1] ?? 0, B.at.NORMAL?.[r + 2] ?? 0], d = [0, 1, 2].reduce((n, a) => n + (bodyAt[r + a] - Q[i + a]) * m[a], 0); for (let a = 0; a < 3; a++) Q[i + a] += d * m[a] * w;
  }
  const b = trimmed(B.at, B.index, (x, y, z) => y < cut.at(x, z) + over);
  return { glb: writeGlb([[B, b], [H, h]]), off: f.off, place, cut };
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
    m.name = i ? 'head' : 'body'; g.materials.push(m); g.meshes.push({ name: m.name, primitives: [{ attributes, indices, material: i }] }); g.nodes.push({ name: m.name, mesh: i });
  });
  g.buffers.push({ byteLength: size }); let json = new TextEncoder().encode(JSON.stringify(g)); if (json.length & 3) { const t = new Uint8Array((json.length + 3) & ~3).fill(32); t.set(json); json = t; }
  const out = new Uint8Array(28 + json.length + size), v = new DataView(out.buffer); [0x46546c67, 2, out.length, json.length, 0x4e4f534a].forEach((x, i) => v.setUint32(i * 4, x, true)); out.set(json, 20); v.setUint32(20 + json.length, size, true); v.setUint32(24 + json.length, 0x004e4942, true);
  let at = 28 + json.length; for (const c of chunks) { out.set(c, at); at += c.byteLength; } return out;
}

if (/join\.mjs$/.test(globalThis.process?.argv?.[1] ?? '')) {
  const fs = await import('node:fs'), zlib = await import('node:zlib'), [body, head, out] = process.argv.slice(2); if (!out) { console.error('node join.mjs body.glb head.glb out.glb'); process.exit(1); }
  const r = join(fs.readFileSync(body), fs.readFileSync(head), zlib); fs.writeFileSync(out, r.glb); console.log(`${out}: the heads lie ${(r.off * 100).toFixed(2)} % of the height apart, the cut goes from ${r.cut.back.toFixed(3)} at the nape to ${r.cut.front.toFixed(3)} under the chin`);
}
