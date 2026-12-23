// The model kit's maths (docs/model-kit.md): how a generated model lies, and how to stand it up. Plain functions
// over flat arrays of x y z, no libraries, so a test page can run them (tests/test-model-kit.html).
//
// A model made from one picture lies as that picture's camera saw it: tilted, its viewer at +z. frameOf finds
//   n  across (at a right angle to the mirror plane),  l  to the nose or the front,  u  up,  c  the middle
// and place() turns the model so that n lies along x, u along y and l along z.

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const less = (a, n) => { const k = dot(a, n); return a.map((v, i) => v - n[i] * k); }; // a without its part along n

// a repeatable pick of at most n points
export function sample(P, n) {
  const all = P.length / 3; if (all <= n) return Float64Array.from(P);
  const out = new Float64Array(n * 3); let s = 12345;
  for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) % 2147483648; const k = Math.floor(s / 2147483648 * all) * 3; out[i * 3] = P[k]; out[i * 3 + 1] = P[k + 1]; out[i * 3 + 2] = P[k + 2]; }
  return out;
}

export function middle(P) { const c = [0, 0, 0], n = P.length / 3; for (let i = 0; i < P.length; i++) c[i % 3] += P[i] / n; return c; }

// the direction the points spread most along (power iteration on their covariance)
export function longest(P) {
  const m = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) m[a * 3 + b] += P[i + a] * P[i + b];
  let v = [0.6, 0.5, 0.62]; for (let k = 0; k < 200; k++) v = unit([0, 1, 2].map((a) => m[a * 3] * v[0] + m[a * 3 + 1] * v[1] + m[a * 3 + 2] * v[2]));
  return v;
}

// Points in a grid of cells: near(x, y, z) is the distance to the nearest one, at most `cap`.
function grid(P, cap) {
  const cells = new Map(), key = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + (c + 512), at = (v) => Math.floor(v / cap);
  for (let i = 0; i < P.length; i += 3) { const k = key(at(P[i]), at(P[i + 1]), at(P[i + 2])); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(i); }
  return (x, y, z) => {
    let best = cap * cap; const X = at(x), Y = at(y), Z = at(z);
    for (let a = X - 1; a <= X + 1; a++) for (let b = Y - 1; b <= Y + 1; b++) for (let c = Z - 1; c <= Z + 1; c++) {
      const list = cells.get(key(a, b, c)); if (!list) continue;
      for (const i of list) { const d = (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2; if (d < best) best = d; }
    }
    return Math.sqrt(best);
  };
}

// The plane that mirrors the model onto itself best: { n, off, error }. P is centred, about 1 long.
export function mirrorPlane(P) {
  const near = grid(P, 0.05), few = sample(P, 700);
  const normal = (a, b) => [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
  const cost = ([a, b, o], q) => { const n = normal(a, b); let s = 0; for (let i = 0; i < q.length; i += 3) { const k = 2 * (q[i] * n[0] + q[i + 1] * n[1] + q[i + 2] * n[2] - o); s += near(q[i] - k * n[0], q[i + 1] - k * n[1], q[i + 2] - k * n[2]); } return s / (q.length / 3); };
  let best = null; // a coarse look all round, then the best one made finer
  for (let i = 0; i < 30; i++) for (let j = 0; j < 11; j++) { const x = [i / 30 * Math.PI, -0.9 + 1.8 * j / 10, 0], e = cost(x, few); if (!best || e < best.e) best = { x, e }; }
  const q = sample(P, 2500); best.e = cost(best.x, q);
  for (let step = [0.08, 0.08, 0.02]; step[0] > 0.0004;) {
    let moved = false;
    for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const x = [...best.x]; x[k] += s * step[k]; const e = cost(x, q); if (e < best.e) { best = { x, e }; moved = true; } }
    if (!moved) step = step.map((v) => v * 0.6);
  }
  return { n: normal(best.x[0], best.x[1]), off: best.x[2], error: best.e };
}

// Up for a thing that stands on the ground: the direction, between level and 60 degrees of camera pitch, that
// most of the surface's faces agree on. faces: [nx, ny, nz, area] each.
export function upOf(faces) {
  let best = null, all = 0; for (const f of faces) all += f[3];
  for (let d = 0; d < 60; d += 0.5) { const t = d * Math.PI / 180, u = [0, Math.cos(t), Math.sin(t)]; let s = 0, near = 0; for (const f of faces) { const k = Math.abs(dot(f, u)); if (k > 0.98) { s += f[3] * k ** 400; if (k > 0.996) near += f[3]; } } if (!best || s > best.s) best = { s, near, u, pitch: d }; }
  return { u: best.u, pitch: best.pitch, agree: best.near / all };
}

// kind: 'ship'   a mirror plane and a long hull: the nose is the long end nearer the viewer
//       'front'  stands on the ground, the same left and right: the mirror plane says which way is across
//       'round'  stands on the ground, round or with no mirror plane: only the camera's pitch is undone
export function frameOf(P, faces, kind) {
  const Q = sample(P, 6000), c = middle(Q); for (let i = 0; i < Q.length; i++) Q[i] -= c[i % 3];
  let size = 0; for (let i = 0; i < Q.length; i += 3) size = Math.max(size, Math.hypot(Q[i], Q[i + 1], Q[i + 2]) * 2);
  const S = Q.map((v) => v / size), notes = [];
  if (kind === 'ship') {
    const M = mirrorPlane(S); let l = longest(S), n = M.n, at = c.map((v, i) => v + n[i] * M.off * size);
    l = unit(less(l, n)); if (l[2] < 0) l = l.map((v) => -v);
    if (Math.abs(n[1]) > 0.7) { n = unit(cross(l, n)); at = c; notes.push('the mirror plane lay flat (a flat hull): the one at a right angle to it was taken'); }
    let u = cross(l, n); if (u[1] < 0) { u = u.map((v) => -v); }
    n = cross(u, l);
    return { n, u, l, c: at, error: M.error, notes };
  }
  const U = upOf(faces), u = U.u, view = unit(less([0, 0, 1], u)); let l = view, error = null;
  if (kind === 'front') {
    const M = mirrorPlane(S), n = unit(less(M.n, u)); error = M.error;
    l = cross(n, u); if (dot(l, view) < 0) l = l.map((v) => -v);
  }
  const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  if (U.agree < 0.08) notes.push('few faces agree on which way is up: look at the picture');
  return { n: cross(u, l), u, l, c: lo.map((v, i) => (v + hi[i]) / 2), error, pitch: U.pitch, notes };
}

export const place = (F, p) => { const q = [p[0] - F.c[0], p[1] - F.c[1], p[2] - F.c[2]]; return [dot(q, F.n), dot(q, F.u), dot(q, F.l)]; };

// How wide the first and the last 15% of a placed ship are, and what its entry's `front` says for them.
export function endsOf(P) {
  let a = 9e9, b = -9e9; for (let i = 2; i < P.length; i += 3) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); }
  const wide = (ok) => { let x0 = 9e9, x1 = -9e9; for (let i = 0; i < P.length; i += 3) if (ok(P[i + 2])) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); } return x1 - x0; };
  const front = wide((z) => z > b - (b - a) * 0.15), back = wide((z) => z < a + (b - a) * 0.15);
  return { front, back, says: Math.abs(front / back - 1) < 0.1 ? 'round' : front < back ? 'narrow' : 'wide' };
}

// How deep an engine nozzle at x, y goes: where its floor is (its glowing disc lies just behind that).
export function nozzleFloor(P, x, y, r) {
  const z = []; for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i] - x, P[i + 1] - y) < r * 0.92) z.push(P[i + 2]);
  if (!z.length) return null;
  z.sort((a, b) => a - b); return z[0] - 0.002;
}

/** A black hull with ember light in its gaps (the Thorn ships). c: r, g, b, r, g, b, ... of a texture, changed in place;
 *  answers the share that glows. gain: how much of its light the hull keeps, greyer. from: how red a spot must be to glow;
 *  duller red is hull. A pale spot is the white-hot middle of a light and glows too. bone: only a reddish one does, pale grey stays pale.
 *  glow: an array as long as c that gets only the light. */
export function ember(c, gain, { from = 34, bone = false, glow = null } = {}) {
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a))); let lit = 0;
  for (let i = 0; i < c.length; i += 3) {
    const r = c[i], g = c[i + 1], b = c[i + 2], next = Math.max(g, b), l = (r + g + b) / 3;
    const red = r > 1.45 * next ? ramp(r - next, from, from + 60) : 0, core = (r > 1.12 * next ? ramp(l, 105, 145) : bone ? 0 : ramp(l, 130, 165)) * (1 - red), k = red + core;
    const hot = core > red ? [200 + 55 * ramp(l, 105, 160), 34 + 110 * ramp(l, 160, 235), 14 + 46 * ramp(l, 180, 240)] : [r * 2 + 20, g * 0.8 + r * 0.12, b * 0.6];
    const dim = bone ? gain + (1 - gain) * ramp(l, 120, 180) : gain, soot = 0.6 * (1 - ramp(r - next, from / 2, from) * 0.6); if (k > 0.5) lit++;
    for (let j = 0; j < 3; j++) c[i + j] = Math.min(255, Math.round((l + (c[i + j] - l) * soot) * dim * (1 - k) + hot[j] * k));
    if (glow) for (let j = 0; j < 3; j++) glow[i + j] = Math.min(255, Math.round(hot[j] * k));
  }
  return lit / (c.length / 3);
}

/** Dark steel with violet light in its seams (the Dusk ships). c: r, g, b, r, g, b, ... of a texture, changed in place;
 *  answers the share that glows. gain: how much of its light the hull keeps; contrast: over 1 the dark plates go darker and the
 *  pale edges stay. from: how strong a violet must be to glow (0 to 1), lean: how much redder than green it must be.
 *  white: pale spots from this brightness on glow too (the white-hot middle of a light), 0 for none.
 *  glow: an array as long as c that gets only the light. A bright bluish edge goes neutral, so the team colour leaves it alone. */
export function violet(c, gain, { contrast = 1.2, from = 0.28, lean = 4, white = 0, glow = null } = {}) {
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a))); let lit = 0;
  for (let i = 0; i < c.length; i += 3) {
    const r = c[i], g = c[i + 1], b = c[i + 2], l = (r + g + b) / 3, low = Math.min(r, g, b);
    let k = Math.sqrt(ramp((b - g) / (b + 1), from, from + 0.2) * ramp(r - g, lean, lean + 10) * ramp(b, 35, 70)); if (white) k = Math.max(k, ramp(low, white, white + 15));
    const q = Math.min(1, b / 255 * 1.5 + 0.35), light = [128 * q, 52 * q, 235 * q], dim = gain * (l / 90 + 0.01) ** (contrast - 1), hull = [r, g, b].map((v) => Math.min(255, (l + (v - l) * 0.6) * dim));
    if (Math.max(...hull) > 110) hull[2] = Math.min(hull[2], hull[0], hull[1]);
    if (k > 0.5) lit++;
    for (let j = 0; j < 3; j++) { c[i + j] = Math.round(hull[j] * (1 - k) + light[j] * 0.4 * k); if (glow) glow[i + j] = Math.round(light[j] * k); }
  }
  return lit / (c.length / 3);
}

/** Red lacquered armour with black paint and bare steel (the Aexes ships). c: r, g, b, r, g, b, ... of a texture, changed in
 *  place; answers { red, steel }: how much each was lifted. Every model comes out of its
 *  picture in its own light: the middle of its red goes to `red`, its brightest bare metal (the 93rd of a hundred) to `steel`, so
 *  nine ships look like one fleet. Black paint stays black, orange furnace light gets
 *  stronger. Steel ends up without a blue tint, so the team colour leaves it alone. */
export function crimson(c, { red = 158, steel = 135 } = {}) {
  const smooth = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const redness = (i) => smooth((c[i] - Math.max(c[i + 1], c[i + 2])) / (c[i] + 1), 0.3, 0.6);
  const at = (list, q, none) => (list.length ? list.sort((a, b) => a - b)[Math.floor(list.length * q)] : none);
  const reds = [], greys = [], skip = 3 * Math.max(1, Math.floor(c.length / 3 / 120000));
  for (let i = 0; i < c.length; i += skip) { const k = redness(i), l = (c[i] + c[i + 1] + c[i + 2]) / 3; if (l < 12) continue; if (k > 0.9) reds.push(c[i]); else if (k < 0.1) greys.push(l); }
  const lift = red / at(reds, 0.5, red), top = at(greys, 0.93, steel);
  for (let i = 0; i < c.length; i += 3) {
    const fire = smooth((c[i + 1] - c[i + 2]) / (c[i] + 1), 0.26, 0.4) * smooth(c[i], 120, 190) > 0.5;
    if (fire) { c[i] = 255; c[i + 1] = Math.min(190, Math.round(c[i + 1] * 1.25)); c[i + 2] = 30; } else {
      const k = redness(i), l = (c[i] + c[i + 1] + c[i + 2]) / 3, x = Math.min(225, c[i] * lift), m = steel * Math.min(1.15, l / top) ** 1.3;
      c[i] = Math.round(k * x + (1 - k) * m); c[i + 1] = Math.round(k * x * 0.07 + (1 - k) * m); c[i + 2] = Math.round(k * x * 0.1 + (1 - k) * m);
    }
  }
  return { red: lift, steel: steel / top };
}

/** Keeps the side x > middle of a model and doubles it, so left and right match. at: { POSITION, NORMAL, TEXCOORD_0, ... }, the
 *  points' arrays (two numbers a point for TEXCOORD, else three); I: triangles. Answers new ones, the middle at x = 0. */
export function double(at, I, middle = 0) {
  const P = at.POSITION, now = new Map(), half = [], out = {};
  for (let i = 0; i < I.length; i += 3) if ((P[I[i] * 3] + P[I[i + 1] * 3] + P[I[i + 2] * 3]) / 3 > middle) for (let k = 0; k < 3; k++) { if (!now.has(I[i + k])) now.set(I[i + k], now.size); half.push(now.get(I[i + k])); }
  const n = now.size, all = new Uint32Array(half.length * 2); all.set(half);
  for (let i = 0; i < half.length; i += 3) all.set([half[i] + n, half[i + 2] + n, half[i + 1] + n], half.length + i); // the other way round, so it still faces out
  for (const [kind, a] of Object.entries(at)) {
    const w = kind.startsWith('TEXCOORD') ? 2 : 3, b = out[kind] = new Float32Array(n * 2 * w), flips = kind === 'POSITION' || kind === 'NORMAL';
    for (const [old, k] of now) for (let j = 0; j < w; j++) { const v = kind === 'POSITION' && !j ? Math.max(0, a[old * w + j] - middle) : a[old * w + j]; b[k * w + j] = v; b[(k + n) * w + j] = flips && !j ? -v : v; }
  }
  return { at: out, I: all };
}

/** Presses flat what sticks out where nothing should (legs under a hull, a made-up tail), in place: everything under
 *  `bottom`, and within 0.1 of the middle everything behind `back`, ends up almost level with it. No hole, unlike a cut.
 *  P, N: x y z, ... of the placed model and its normals. Answers how many points moved. */
export function press(P, N, bottom = -Infinity, back = -Infinity) {
  let n = 0;
  for (let i = 0; i < P.length; i += 3) for (const [a, edge] of [[1, bottom], [2, back]]) {
    if (P[i + a] >= edge || (a === 2 && Math.abs(P[i]) >= 0.1)) continue;
    P[i + a] = edge + (P[i + a] - edge) * 0.04; n++; if (N) for (let j = 0; j < 3; j++) N[i + j] = j === a ? -1 : 0;
  }
  return n;
}
