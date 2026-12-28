// Solid shapes made by code for the station's rooms and furniture (docs/interior-designer.md). No three.js, so Node can build them too.
// A shape is { p, n, z, i }: places, normals, the zone of each corner (which colour it takes, ZONES) and triangles.
//
//   join([[shape, zone, { at, turn, k }], ...])   one shape of many; turn: degrees round x, y, z; k: larger all round
//   box(x, y, z, bevel)    lathe([[r, y], ...], n)   an outline from top to bottom turned round y    ball(r, n)    torus(R, r, n, m)
//   solid(points, faces)   flat faces, each turned away from the middle     sheet(outline, y)   a flat convex piece, seen from above
export const ZONES = ['dark', 'light', 'own', 'glow', 'black', 'gold', 'soft'], TAU = Math.PI * 2;

const make = () => ({ p: [], n: [], z: [], i: [] });
function face(o, pts, nrm) { // a convex flat face, its corners counter-clockwise as seen from outside
  const at = o.p.length / 3; for (const q of pts) { o.p.push(...q); o.n.push(...nrm); } for (let k = 1; k < pts.length - 1; k++) o.i.push(at, at + k, at + k + 1);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function solid(points, faces) {
  const o = make(), mid = [0, 1, 2].map((k) => points.reduce((s, q) => s + q[k], 0) / points.length);
  for (const f of faces) { let pts = f.map((k) => points[k]), n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); if (dot(n, sub(pts[0], mid)) < 0) { pts = pts.reverse(); n = n.map((x) => -x); } face(o, pts, n); }
  return o;
}

export function box(x, y, z, bevel = Math.min(x, y, z) * 0.16) {
  const h = [x / 2, y / 2, z / 2], b = Math.min(bevel, ...h.map((v) => v * 0.98)), pts = [], at = (sx, sy, sz, out) => { const s = [sx, sy, sz]; pts.push(s.map((q, k) => q * (k === out ? h[k] : h[k] - b))); return pts.length - 1; };
  const id = {}, S = [-1, 1]; for (const a of S) for (const c of S) for (const e of S) for (const out of [0, 1, 2]) id[`${a}${c}${e}${out}`] = at(a, c, e, out);
  const g = (a, c, e, out) => id[`${a}${c}${e}${out}`], faces = [];
  for (const s of S) { faces.push([g(s, -1, -1, 0), g(s, 1, -1, 0), g(s, 1, 1, 0), g(s, -1, 1, 0)], [g(-1, s, -1, 1), g(1, s, -1, 1), g(1, s, 1, 1), g(-1, s, 1, 1)], [g(-1, -1, s, 2), g(1, -1, s, 2), g(1, 1, s, 2), g(-1, 1, s, 2)]);
    for (const t of S) faces.push([g(s, t, -1, 0), g(s, t, 1, 0), g(s, t, 1, 1), g(s, t, -1, 1)], [g(s, -1, t, 0), g(s, 1, t, 0), g(s, 1, t, 2), g(s, -1, t, 2)], [g(-1, s, t, 1), g(1, s, t, 1), g(1, s, t, 2), g(-1, s, t, 2)]);
    for (const c of S) for (const e of S) faces.push([g(s, c, e, 0), g(s, c, e, 1), g(s, c, e, 2)]); }
  return solid(pts, faces);
}

// smooth: the outline is a curve, not flat bands
export function lathe(line, n = 28, { smooth = false } = {}) {
  const o = make(), N = line.slice(1).map(([r, y], k) => { const [r0, y0] = line[k], l = Math.hypot(r - r0, y - y0) || 1; return [(y0 - y) / l, (r - r0) / l]; });
  const mix = (a, b) => { const s = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...s) || 1; return [s[0] / l, s[1] / l]; };
  for (let k = 0; k < N.length; k++) { // from top to bottom: the way out is to the right of the line
    const top = smooth && k ? mix(N[k - 1], N[k]) : N[k], low = smooth && k < N.length - 1 ? mix(N[k], N[k + 1]) : N[k], at = o.p.length / 3;
    for (let j = 0; j <= n; j++) { const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a); for (const [[r, y], [nr, ny]] of [[line[k], top], [line[k + 1], low]]) { o.p.push(c * r, y, s * r); o.n.push(c * nr, ny, s * nr); } }
    for (let j = 0; j < n; j++) { const a = at + j * 2; if (line[k][0] > 1e-6) o.i.push(a, a + 2, a + 1); if (line[k + 1][0] > 1e-6) o.i.push(a + 1, a + 2, a + 3); }
  }
  return o;
}
export const ball = (r, n = 20) => { const m = Math.max(6, Math.round(n / 2)); return lathe(Array.from({ length: m + 1 }, (_, k) => [Math.sin(k / m * Math.PI) * r, Math.cos(k / m * Math.PI) * r]), n, { smooth: true }); };
export function torus(R, r, n = 40, m = 8) {
  const o = make(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * TAU, b = j / m * TAU, c = Math.cos(b); o.p.push((R + r * c) * Math.cos(a), r * Math.sin(b), (R + r * c) * Math.sin(a)); o.n.push(c * Math.cos(a), Math.sin(b), c * Math.sin(a)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; o.i.push(a, a + 1, b, a + 1, b + 1, b); } return o;
}
// a plate in the x, y plane with a curved outline: `inner` and `outer` are its two long edges from one end to the other, as many points each
export function plate(inner, outer, thick, bevel = Math.min(0.02, thick / 4)) {
  const o = make(), h = thick / 2, n = inner.length, rim = [...inner, ...outer.slice().reverse()], mid = rim.map((q, k) => { const a = rim[(k + rim.length - 1) % rim.length], b = rim[(k + 1) % rim.length], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1; return [q[0] - t[1] / l * bevel, q[1] + t[0] / l * bevel]; });
  const turn = rim.reduce((s, [x, y], k) => { const [a, b] = rim[(k + 1) % rim.length]; return s + x * b - a * y; }, 0) > 0 ? 1 : -1, small = turn > 0 ? mid : rim.map((q, k) => [2 * q[0] - mid[k][0], 2 * q[1] - mid[k][1]]), put = (pts, want) => { let m = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); if (dot(m, want) < 0) { pts = pts.slice().reverse(); m = m.map((x) => -x); } face(o, pts, m); };
  for (const s of [-1, 1]) { for (let k = 0; k < n - 1; k++) { const a = small[k], b = small[k + 1], c = small[rim.length - 2 - k], d = small[rim.length - 1 - k]; put([a, b, c, d].map(([x, y]) => [x, y, s * h]), [0, 0, s]); }
    rim.forEach((q, k) => { const r = rim[(k + 1) % rim.length], a = small[k], b = small[(k + 1) % rim.length], w = [(r[1] - q[1]) * turn, -(r[0] - q[0]) * turn]; put([[...q, s * (h - bevel)], [...r, s * (h - bevel)], [...b, s * h], [...a, s * h]], [w[0], w[1], s * Math.hypot(...w)]); }); }
  rim.forEach((q, k) => { const r = rim[(k + 1) % rim.length]; put([[...q, -h + bevel], [...r, -h + bevel], [...r, h - bevel], [...q, h - bevel]], [(r[1] - q[1]) * turn, -(r[0] - q[0]) * turn, 0]); });
  return o;
}
export const cyl = (r, h, n = 24, bevel = Math.min(r, h) * 0.12) => lathe([[0, h / 2], [r - bevel, h / 2], [r, h / 2 - bevel], [r, bevel - h / 2], [r - bevel, -h / 2], [0, -h / 2]], n);
export function sheet(outline, y = 0) { const o = make(); face(o, outline.map(([x, z]) => [x, y, z]).reverse(), [0, 1, 0]); if (area(outline) < 0) { o.i.reverse(); } return o; }
export const area = (line) => line.reduce((s, [x, z], k) => { const [a, b] = line[(k + 1) % line.length]; return s + x * b - a * z; }, 0) / 2;
// a standing strip along a line, seen from the side its normal points to: from [x, z] to [x, z], between two heights
export function strip(a, b, low, high) { const o = make(), n = unit([-(b[1] - a[1]), 0, b[0] - a[0]]); face(o, [[a[0], low, a[1]], [b[0], low, b[1]], [b[0], high, b[1]], [a[0], high, a[1]]], n); const [q, r, s] = [0, 3, 6].map((k) => o.p.slice(k, k + 3)); if (dot(cross(sub(r, q), sub(s, q)), n) < 0) o.i.reverse(); return o; }

export function join(list) {
  const o = make(); for (const [s, zone, { at = [0, 0, 0], turn = [0, 0, 0], k = 1 } = {}] of list) {
    const [cx, cy, cz] = turn.map((d) => Math.cos(d * Math.PI / 180)), [sx, sy, sz] = turn.map((d) => Math.sin(d * Math.PI / 180)), from = o.p.length / 3, z = ZONES.indexOf(zone); if (z < 0) throw new Error(`No such zone: ${zone}`);
    const rot = (x, y, w) => { let a = x * cz - y * sz, b = x * sz + y * cz, c = w; [b, c] = [b * cx - c * sx, b * sx + c * cx]; return [a * cy + c * sy, b, c * cy - a * sy]; }; // round z, then x, then y, as three.js' YXZ
    for (let q = 0; q < s.p.length; q += 3) { const [x, y, w] = rot(s.p[q], s.p[q + 1], s.p[q + 2]); o.p.push(x * k + at[0], y * k + at[1], w * k + at[2]); o.n.push(...rot(s.n[q], s.n[q + 1], s.n[q + 2])); o.z.push(z); }
    for (const x of s.i) o.i.push(x + from);
  }
  return o;
}
