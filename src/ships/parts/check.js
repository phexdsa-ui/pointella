// Looks over a designed ship (docs/ship-designer.md, "The check"): parts that stick in each other, or can't be seen at all.
// No DOM and no 3D library: the page shows what it finds, tools/ship-check.mjs prints the same.
//
//   checkShip(ship)   -> [finding] (src/studio/file.js), the worst first; at: { part, in, share }: the part's place in the list, the
//                     one it sticks in, and how much of its surface is in there (0 to 1)
//   HIDDEN, STUCK     from here on it counts as hidden, as stuck
import { finding } from '../../studio/file.js';
import { PARTS, layout, shapeOf } from './parts.js';

export const HIDDEN = 0.92, STUCK = 0.3;
const N = 26, POINTS = 160; // cells along a part's longest side; points on its surface

// A part as a solid, once a part: which cells of a grid lie inside it. A cell is inside when on two of the three axes the nearest
// face on both sides shows it its back; so an open bowl is empty, and shells that run into each other are one solid.
const SOLID = new Map();
function solid(id) {
  if (SOLID.has(id)) return SOLID.get(id);
  const m = shapeOf(id, { low: true }), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < m.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], m.p[i]); hi[i % 3] = Math.max(hi[i % 3], m.p[i]); }
  const cell = Math.max(...hi.map((v, k) => v - lo[k])) / N, n = hi.map((v, k) => Math.max(1, Math.ceil((v - lo[k]) / cell))), votes = new Uint8Array(n[0] * n[1] * n[2]), tris = [];
  for (let i = 0; i < m.i.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((q) => m.p.slice(m.i[i + q] * 3, m.i[i + q] * 3 + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const area = Math.hypot(...x); if (area > 1e-10) tris.push({ a, b, c, x, area });
  }
  for (let ax = 0; ax < 3; ax++) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, hits = Array.from({ length: n[u] * n[v] }, () => []);
    for (const { a, b, c, x } of tris) {
      if (Math.abs(x[ax]) < 1e-12) continue; const at = (k, p) => (p[k] - lo[k]) / cell - 0.5, cols = (k) => [Math.max(0, Math.ceil(Math.min(at(k, a), at(k, b), at(k, c)))), Math.min(n[k] - 1, Math.floor(Math.max(at(k, a), at(k, b), at(k, c))))], [u0, u1] = cols(u), [v0, v1] = cols(v);
      for (let i = u0; i <= u1; i++) for (let j = v0; j <= v1; j++) {
        const pu = lo[u] + (i + 0.5) * cell + 1e-6, pv = lo[v] + (j + 0.5) * cell + 1.7e-6, side = (p, q) => (q[u] - p[u]) * (pv - p[v]) - (q[v] - p[v]) * (pu - p[u]), s = [side(a, b), side(b, c), side(c, a)]; if (s.some((k) => k < 0) && s.some((k) => k > 0)) continue;
        hits[i * n[v] + j].push([a[ax] - (x[u] * (pu - a[u]) + x[v] * (pv - a[v])) / x[ax], x[ax] > 0]); // where along the axis, and whether the face looks up it
      }
    }
    for (let i = 0; i < n[u]; i++) for (let j = 0; j < n[v]; j++) {
      const H = hits[i * n[v] + j].sort((p, q) => p[0] - q[0]); let h = 0;
      for (let k = 0; k < n[ax]; k++) { const at = lo[ax] + (k + 0.5) * cell; while (h < H.length && H[h][0] <= at) h++; if (h > 0 && h < H.length && !H[h - 1][1] && H[h][1]) { const c = []; c[ax] = k; c[u] = i; c[v] = j; votes[(c[0] * n[1] + c[1]) * n[2] + c[2]]++; } }
    }
  }
  // points spread evenly over its surface
  const all = tris.reduce((s, t) => s + t.area, 0), points = []; let sum = 0, k = 0;
  for (const { a, b, c, area } of tris) { sum += area; while (k < POINTS && (k + 0.5) / POINTS * all <= sum) { const r = Math.sqrt((k * 0.618) % 1), q = (k * 0.7548) % 1; points.push(a.map((v, i) => v * (1 - r) + b[i] * r * (1 - q) + c[i] * r * q)); k++; } }
  const S = { lo, hi, cell, n, votes, points }; SOLID.set(id, S); return S;
}
const put = (m, p) => m.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + r[3]);
function undone(m) { // the way back: from the world into the part's own frame
  const [a, b, c] = m, d = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  const r = [[b[1] * c[2] - b[2] * c[1], a[2] * c[1] - a[1] * c[2], a[1] * b[2] - a[2] * b[1]], [b[2] * c[0] - b[0] * c[2], a[0] * c[2] - a[2] * c[0], a[2] * b[0] - a[0] * b[2]], [b[0] * c[1] - b[1] * c[0], a[1] * c[0] - a[0] * c[1], a[0] * b[1] - a[1] * b[0]]].map((q) => q.map((v) => v / d));
  return r.map((q) => [...q, -(q[0] * a[3] + q[1] * b[3] + q[2] * c[3])]);
}
function inside(S, p) { const c = p.map((v, k) => Math.floor((v - S.lo[k]) / S.cell)); return c.every((v, k) => v >= 0 && v < S.n[k]) && S.votes[(c[0] * S.n[1] + c[1]) * S.n[2] + c[2]] >= 2; }

export function checkShip(ship) {
  const all = layout(ship).map((e) => { const S = solid(e.part), pts = S.points.map((p) => put(e.m, p)), lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k]))); return { ...e, S, pts, lo, hi, back: undone(e.m) }; });
  const worst = new Map();
  for (const a of all) {
    const others = all.filter((b) => b !== a && a.lo.every((v, k) => v < b.hi[k] && a.hi[k] > b.lo[k])); if (!others.length) continue;
    const by = others.map(() => 0); let hid = 0; for (const p of a.pts) { let any = false; others.forEach((b, k) => { if (inside(b.S, put(b.back, p))) { by[k]++; any = true; } }); if (any) hid++; }
    // hidden: by all of them together. Stuck: in one it has nothing to do with; what sits on something reaches into it a little
    const k = by.indexOf(Math.max(...by)), n = ship.parts, kin = (q) => n[a.i].to === q.i || n[q.i].to === a.i, free = others.map((q, j) => (kin(q) ? 0 : by[j])), f = free.indexOf(Math.max(...free)), share = hid / a.pts.length;
    const F = share >= HIDDEN ? { part: a.i, in: others[k].i, share } : free[f] / a.pts.length >= STUCK ? { part: a.i, in: others[f].i, share: free[f] / a.pts.length } : null;
    if (F && F.share > (worst.get(a.i)?.share ?? 0)) worst.set(a.i, F);
  }
  const name = (i) => PARTS[ship.parts[i].part].title;
  const told = [...worst.values()].sort((a, b) => b.share - a.share).filter((F) => { const o = worst.get(F.in); return !(o && o !== F && o.in === F.part && (o.share > F.share || (o.share === F.share && o.part < F.part))); }); // two that stick in each other: once
  return told.map((F) => { const to = F.in === F.part ? 'its twin on the other side' : name(F.in); return finding('look', F.share >= HIDDEN ? `${name(F.part)} can't be seen, it is inside ${to}` : `${name(F.part)} sticks in ${to}, ${Math.round(F.share * 100)}% of it`, { ...F, share: Math.round(F.share * 100) / 100 }); });
}
