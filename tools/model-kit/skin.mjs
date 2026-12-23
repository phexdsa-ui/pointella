// One skin for a whole fleet, whatever shade each model came in (the Reef ships, docs/ships.md; finish.mjs --skin):
// dark pewter plates, a violet and teal sheen that drifts over the hull (baked into the colour from where each point lies
// on the ship), mother-of-pearl and aqua lights, which are bright and bluish, so they take the team colour on the pages.
// Test: tests/test-model-kit.html.
const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, t) => a + (b - a) * t;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k); let v = 0;
  for (let n = 0; n < 8; n++) { const p = n & 1, q = (n >> 1) & 1, r = n >> 2; v += hash(i + p, j + q, k + r) * (p ? a : 1 - a) * (q ? b : 1 - b) * (r ? c : 1 - c); }
  return v;
}
const lum = (p) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
const NONE = -9, KEEP = 1, SPOT = 2, PEARL = -1, SEAMS = -3; // what a place asks for

/** What each spot of a texture shows of the ship, as a map of size x size spots with two numbers each: the sheen there
 *  (0 to 1) and what the place asks for. parts: [{ P, U, I }], the points, texture places and triangles of the placed model.
 *  where: conditions on x, y, z as text (this is our own command line, not a stranger's): keep, spot, pearl, seams. */
export function placeMap(parts, { keep = '0', spot = '0', pearl = '0', seams = '0' } = {}, size = 1024) {
  const asks = new Function('x', 'y', 'z', `return (${keep}) ? ${KEEP} : (${spot}) ? ${SPOT} : (${pearl}) ? ${PEARL} : (${seams}) ? ${SEAMS} : 0`), T = new Float32Array(size * size * 2).fill(NONE);
  for (const { P, U, I } of parts) {
    const n = P.length / 3, sheen = new Float32Array(n), ask = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; // the same left and right
      sheen[i] = noise(x * 9 + 3, y * 9 + 7, z * 6 + 11) * 0.7 + noise(x * 21, y * 21, z * 17) * 0.3; ask[i] = +asks(P[i * 3], y, z); }
    for (let i = 0; i < I.length; i += 3) {
      const q = [I[i], I[i + 1], I[i + 2]], u = q.map((k) => U[k * 2] * size), v = q.map((k) => U[k * 2 + 1] * size), s = (sheen[q[0]] + sheen[q[1]] + sheen[q[2]]) / 3, a = ask[q[0]]; // one corner's ask: a mean of two asks is a third one
      for (let y = Math.max(0, Math.floor(Math.min(...v)) - 1); y <= Math.min(size - 1, Math.max(...v) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...u)) - 1); x <= Math.min(size - 1, Math.max(...u) + 1); x++) { T[(y * size + x) * 2] = s; T[(y * size + x) * 2 + 1] = a; }
    }
  }
  return T;
}

/** Repaints a texture in place. c: r, g, b, r, g, b, ...; w, h its size; T: placeMap's answer, `size` spots wide. Answers how
 *  light the hull was and how much of the texture is a light.
 *  mean how light the hull ends up, sat how much of its own colour stays, sheen how strong the violet and teal;
 *  a light: at least `lit` saturated and `bright`, its blue over its green by no more than `aqua`; rich: more colour in the kept parts */
export function pewter(c, w, h, T, { mean = 0.24, sat = 0.55, sheen = 0.26, aqua = 0.12, lit = 0.3, bright = 0.42, rich = 1 } = {}) {
  const n = c.length / 3, size = Math.sqrt(T.length / 2);
  const glowOf = (r, g, b) => { const hi = Math.max(g, b), s = hi ? (hi - r) / hi : 0; return cl((s - lit) / 0.12) * cl((hi - bright) / 0.1) * cl((aqua - (b - g)) / 0.06 + 0.5); };
  let sum = 0, count = 0, glows = 0;
  for (let i = 0; i < c.length; i += 3) { const l = (c[i] + c[i + 1] + c[i + 2]) / 765; if (l > 0.02 && glowOf(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255) < 0.5) { sum += l; count++; } } // the unused black does not count
  const hull = sum / count, power = Math.log(mean) / Math.log(hull);
  for (let i = 0; i < n; i++) {
    const own = [c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255], l = (own[0] + own[1] + own[2]) / 3;
    const k = (Math.floor((Math.floor(i / w) * size) / h) * size + Math.floor(((i % w) * size) / w)) * 2, ask = T[k + 1] === NONE ? 0 : T[k + 1], s = T[k] === NONE ? 0.5 : T[k];
    const stays = ask === KEEP ? 1 : 0, glow = ask === SEAMS ? cl((0.13 - l) / 0.06) : ask === SPOT ? cl((l - 0.42) / 0.12) : glowOf(...own) * (1 - stays); if (glow > 0.5) glows++;
    const y = l ** power, f = l > 0 ? y / l : 0, strength = sheen * (1 - 0.6 * cl((y - 0.5) / 0.25)), vi = cl((s - 0.5) / 0.16) * strength, te = cl((0.4 - s) / 0.14) * strength * 0.7;
    let p = own.map((v) => (l + (v - l) * sat) * f);
    p = [p[0] * mix(1, 0.92, vi) * mix(1, 0.6, te) + 0.03 * vi, p[1] * mix(1, 0.66, vi) * mix(1, 1.06, te), p[2] * mix(1, 1.5, vi) * mix(1, 1.18, te) + 0.05 * vi];
    if (ask === PEARL) { const q = Math.min(1, 0.3 + 1.15 * Math.sqrt(l)); p = [0.86 - 0.05 * te, 0.8 - 0.06 * vi, 0.78 + 0.1 * (vi + te)].map((v) => v * q); }
    const light = [0.25, 0.95, 1].map((v) => v * cl((ask === SEAMS ? 1 : 0.35) + l)), kept = own.map((v) => (l + (v - l) * rich) * (rich > 1 ? 0.82 : 1));
    // bright and bluish means a light to the pages, which give it the team colour: a bright plate loses its blue, a bright kept part its brightness
    const shines = cl((lum(p) - 0.5) / 0.12); p[2] = mix(p[2], Math.min(p[2], p[0]), shines);
    if (kept[2] > kept[0]) { const dim = Math.min(1, 0.62 / lum(kept)); for (let j = 0; j < 3; j++) kept[j] *= dim; }
    for (let j = 0; j < 3; j++) c[i * 3 + j] = 255 * cl(mix(mix(p[j], light[j], glow), kept[j], stays));
  }
  return { hull, lights: glows / n };
}

/** The same metal for every ship of the fleet: roughness (green) a little lower but never a mirror, metalness (blue) between
 *  110 and 174. c: r, g, b, ... of the file's metal texture, changed in place. */
export function pewterMetal(c) { for (let i = 0; i < c.length; i += 3) { c[i + 1] = Math.max(70, c[i + 1] * 0.85); c[i + 2] = 110 + c[i + 2] * 0.25; } }
