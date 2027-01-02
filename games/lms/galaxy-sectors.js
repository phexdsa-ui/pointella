// The galaxy as a tactical map: which piece of it belongs to which sector (docs/galaxy-designer.md, "Tactical"). No page and no drawing in here.
//
//   wholeMap(gal, shape)        the whole galaxy: a sector for each of the 17 regions (REGIONS, galaxy-shape.js)
//   areaMap(gal, shape, id)     one region from near: its own sectors A, B, C ... an island has seven
//     both give { mid: [x, y], rings, spokes, step, cells, sectors }
//       cells     rings x spokes numbers, from the middle out: the sector's place in the list, or -1 where nothing is
//       sectors   { id, code, name, kind, k, ids, special, at }   ids: its systems; at: where its letter stands
//   sectorAt(map, [x, y])       the sector there, or -1
//   plotAt(map, gal, [x, y])    the system whose own ground that is: the nearest of the same sector, or -1
//   plotRuns(map, gal, gap)     the same borders as lines; outlines(map): the border round each sector (the game's map draws with these)
//   plotLines(map, gal, gap)    the borders between those grounds inside each sector, as points gap apart: [x, y, x, y, ...]
//
// A map is cut like a dartboard: rings round its middle and spokes. Borders run along those, so they are arcs and rays with steps in them,
// and a system always counts to the piece it lies in. Everything follows from where the systems are: a galaxy shaped by hand has its map too.
import { REGIONS, regionMid, regionName, regionOf } from './galaxy-shape.js';
import { FAIRS } from './fairs.js';
import { LETTER } from './places.js';   // the teams' letters, as in a system's number

const TAU = Math.PI * 2;
const PARTS = { island: [3, 4], core: [2, 3], front: [2, 3], wild: [0, 3], fair: [0, 3] };   // how many sectors lie inside, how many round them
export const codeOf = (r) => (r.kind === 'core' ? 'C' : r.kind === 'fair' ? 'F' + FAIRS[r.k].id[0].toUpperCase() : r.kind === 'front' ? LETTER[r.k] + LETTER[(r.k + 1) % 4] : LETTER[r.k] + (r.kind === 'wild' ? 'W' : ''));

const polar = (map, [x, y]) => { const u = x - map.mid[0], v = y - map.mid[1], a = Math.atan2(v, u) / TAU; return [Math.floor(Math.hypot(u, v) / map.step), Math.floor((a - Math.floor(a)) * map.spokes) % map.spokes]; };
export const middleOf = (map, ring, spoke) => { const r = (ring + 0.5) * map.step, a = (spoke + 0.5) / map.spokes * TAU; return [map.mid[0] + Math.cos(a) * r, map.mid[1] + Math.sin(a) * r]; };
export function sectorAt(map, p) { const [r, s] = polar(map, p); return r < map.rings ? map.cells[r * map.spokes + s] : -1; }

// single teeth and holes go, unless a system lies in them
function calm(map, fixed) {
  const { rings, spokes, cells } = map, get = (r, s) => (r < 0 ? cells[(s + spokes / 2) % spokes] : r >= rings ? -1 : cells[r * spokes + (s + spokes) % spokes]);
  for (let turn = 0; turn < 3; turn++) for (let r = 0; r < rings; r++) for (let s = 0; s < spokes; s++) { const i = r * spokes + s; if (fixed[i]) continue; const by = [get(r - 1, s), get(r + 1, s), get(r, s - 1), get(r, s + 1)], most = by.find((v) => by.filter((w) => w === v).length >= 3); if (most !== undefined) cells[i] = most; }
}
// a notch in an edge, up to three pieces wide with the same sector on both sides, is filled: edges stay long arcs
function close(map) { const { rings, spokes, cells } = map, was = cells.slice(); for (let r = 2; r < rings; r++) for (let s = 0; s < spokes; s++) { if (was[r * spokes + s] >= 0) continue; const see = (d) => { for (let k = 1; k <= 3; k++) { const v = was[r * spokes + (s + d * k + spokes) % spokes]; if (v >= 0) return [v, k]; } return [-1, 9]; }, [a, i] = see(-1), [b, j] = see(1); if (a >= 0 && a === b && i + j <= 4) cells[r * spokes + s] = a; } }
function finish(map, gal, list) {
  const { rings, spokes, cells } = map; for (const s of list) { const i = sectorAt(map, [s.x, s.y]); if (i >= 0) { map.sectors[i].ids.push(s.id); if (s.special || s.prize) map.sectors[i].special++; } }
  map.sectors.forEach((o, k) => { let x = 0, y = 0, n = 0; const own = []; for (let r = 0; r < rings; r++) for (let s = 0; s < spokes; s++) if (cells[r * spokes + s] === k) { const p = middleOf(map, r, s), w = r + 0.5; own.push(p); x += p[0] * w; y += p[1] * w; n += w; } if (!n) return; const free = (p) => Math.min(map.step * 1.6, ...o.ids.map((id) => Math.hypot(gal.systems[id].x - p[0], gal.systems[id].y - p[1]))), cost = (p) => Math.hypot(p[0] - x / n, p[1] - y / n) - (map.step < 0.05 ? free(p) * 1.5 : 0); o.at = own.reduce((b, p) => (cost(p) < cost(b) ? p : b)); }); // near the middle of the sector, and from near off the stars
  return map;
}
const live = (gal) => gal.systems.filter((s) => s.own == null);   // a Wing's own hall is no place of the map

export function wholeMap(gal, shape = null) {
  const map = { mid: [0, 0], rings: 19, spokes: 60, step: 0.06, cells: null, sectors: REGIONS.map((r) => ({ ...r, code: codeOf(r), name: regionName(r.id, shape), ids: [], special: 0, at: regionMid(r.id, shape) })) }, S = live(gal), of = Object.fromEntries(REGIONS.map((r, i) => [r.id, i])), who = S.map((s) => of[regionOf(s)]);
  const { rings, spokes } = map, cells = map.cells = new Int8Array(rings * spokes).fill(-1), fixed = new Uint8Array(cells.length), votes = new Map();
  S.forEach((s, i) => { const [r, a] = polar(map, [s.x, s.y]); if (r >= rings) return; const c = r * spokes + a, v = votes.get(c) ?? votes.set(c, new Map()).get(c); v.set(who[i], (v.get(who[i]) ?? 0) + 1); });
  for (let r = 0; r < rings; r++) for (let a = 0; a < spokes; a++) {
    const c = r * spokes + a, v = votes.get(c); if (v) { fixed[c] = 1; cells[c] = [...v].reduce((b, o) => (o[1] > b[1] ? o : b))[0]; continue; }
    const [x, y] = middleOf(map, r, a); let best = 0.085 ** 2, k = -1; for (let i = 0; i < S.length; i++) { const d = (S[i].x - x) ** 2 + (S[i].y - y) ** 2; if (d < best) { best = d; k = who[i]; } } cells[c] = k;
  }
  close(map); calm(map, fixed); return finish(map, gal, S);
}

export function areaMap(gal, shape, id) {
  const region = REGIONS.find((r) => r.id === id), S = live(gal).filter((s) => regionOf(s) === id), mid = regionMid(id, shape), far = S.map((s) => Math.hypot(s.x - mid[0], s.y - mid[1])), R = Math.max(0.03, ...far), rings = 14, spokes = 48, step = R * 1.12 / 12;
  const map = { mid, rings, spokes, step, cells: new Int8Array(rings * spokes).fill(-1), sectors: [], all: S.map((s) => s.id) }, [inside, round] = PARTS[region.kind], sorted = [...far].sort((a, b) => a - b), split = inside ? Math.max(3, Math.round(sorted[Math.floor(S.length * inside / (inside + round))] / step)) : 0;
  // every ring of sectors is cut where each piece gets as many systems as the next one, from the side that looks to the galaxy's middle on
  const from = Math.atan2(-mid[1], -mid[0]) || 0, cuts = (list, n) => { const a = list.map((s) => { const x = (Math.atan2(s.y - mid[1], s.x - mid[0]) - from) / TAU; return (x - Math.floor(x)) * spokes; }).sort((p, q) => p - q), out = [0]; for (let i = 1; i < n; i++) out.push(Math.max(out[i - 1] + 3, Math.min(spokes - 3 * (n - i), Math.round(((a[Math.floor(a.length * i / n) - 1] ?? i / n * spokes) + (a[Math.floor(a.length * i / n)] ?? i / n * spokes)) / 2)))); return out; };
  const near = S.filter((_, i) => far[i] < split * step), out = S.filter((_, i) => far[i] >= split * step), A = inside ? cuts(near, inside) : [], B = cuts(out, round), start = Math.round((from / TAU) * spokes), part = (list, a) => { let k = 0; while (k + 1 < list.length && a >= list[k + 1]) k++; return k; };
  for (let i = 0; i < inside + round; i++) map.sectors.push({ id: `${id}.${i}`, code: String.fromCharCode(65 + i), name: `Sector ${String.fromCharCode(65 + i)}`, kind: region.kind, k: region.k, ids: [], special: 0, at: mid });
  const reach = Math.max(step * 1.9, R * (region.kind === 'fair' ? 0.42 : 0.2)), fixed = new Uint8Array(map.cells.length); for (const s of S) { const [r, a] = polar(map, [s.x, s.y]); if (r < rings) fixed[r * spokes + a] = 1; }
  for (let r = 0; r < rings; r++) for (let a = 0; a < spokes; a++) { const c = r * spokes + a, [x, y] = middleOf(map, r, a); if (!fixed[c] && r >= 2 && !S.some((s) => Math.hypot(s.x - x, s.y - y) < reach)) continue; const t = ((a - start) % spokes + spokes) % spokes, o = part(B, t), edge = split + (inside && round > 2 ? [0, 1, 0, -1][o % 4] : 0); map.cells[c] = inside && r < edge ? part(A, t) : inside + o; }
  close(map); calm(map, fixed); return finish(map, gal, S);
}

// Inside a sector every system has its own ground: all that is nearer to it than to another system of that sector.
export function plotAt(map, gal, p) { const o = map.sectors[sectorAt(map, p)]; let best = Infinity, id = -1; for (const i of o?.ids ?? []) { const s = gal.systems[i], d = (s.x - p[0]) ** 2 + (s.y - p[1]) ** 2; if (d < best) { best = d; id = i; } } return id; }
export function plotLines(map, gal, gap) { const out = []; borders(map, gal, gap, (k, dots) => { for (const d of dots) if (d) out.push(d[0], d[1]); }); return out; }
export function plotRuns(map, gal, gap, known = null) { // known: only the grounds of these systems; the same borders as lines, for each sector [x, y, x, y, ...]: from, to, from, to
  const out = map.sectors.map(() => []);
  borders(map, gal, gap, (k, dots, hx, hy) => { let from = null, last = null; for (const d of [...dots, null]) { if (d) { from ??= d; last = d; } else if (from) { out[k].push(from[0] - hx, from[1] - hy, last[0] + hx, last[1] + hy); from = null; } } }, known); return out;
}
// the border of each sector as closed ways round it: [[[x, y], ...], ...] for each
export function outlines(map) {
  const { rings, spokes, step, mid, cells } = map, get = (r, s) => (r < 0 ? cells[(s + spokes / 2) % spokes] : r >= rings ? -1 : cells[r * spokes + (s + spokes) % spokes]), FINE = 3;
  return map.sectors.map((_, k) => { const next = new Map(), edge = (a, b) => { const key = a[0] ? a[0] * spokes + a[1] % spokes : 0; if (!next.has(key)) next.set(key, []); next.get(key).push([a, b]); }; // corners: [ring, spoke]
    for (let r = 0; r < rings; r++) for (let s = 0; s < spokes; s++) { if (cells[r * spokes + s] !== k) continue; const e = (s + 1) % spokes; if (get(r + 1, s) !== k) edge([r + 1, s], [r + 1, e]); if (get(r, s + 1) !== k) edge([r + 1, e], [r, e]); if (r && get(r - 1, s) !== k) edge([r, e], [r, s]); if (get(r, s - 1) !== k) edge([r, s], [r + 1, s]); }
    const loops = [], put = (l, r, s) => { const a = s / spokes * TAU; l.push([mid[0] + Math.cos(a) * r * step, mid[1] + Math.sin(a) * r * step]); };
    for (const list of next.values()) while (list.length) { const loop = []; let e = list.pop(); while (e) { const [a, b] = e; put(loop, a[0], a[1]); if (a[0] === b[0] && a[0]) { const d = ((b[1] - a[1] + spokes * 1.5) % spokes) - spokes / 2; for (let i = 1; i < FINE; i++) put(loop, a[0], a[1] + d * i / FINE); } e = next.get(b[0] ? b[0] * spokes + b[1] % spokes : 0)?.pop(); } loops.push(loop); }
    return loops; });
}
function borders(map, gal, gap, put, known = null) {
  const R = map.rings * map.step;
  map.sectors.forEach((o, k) => { const S = o.ids.map((id) => gal.systems[id]);
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { if (known && !known.has(S[i].id) && !known.has(S[j].id)) continue; // on the line between two, the stretch no third one is nearer to
      const a = S[i], b = S[j], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l = Math.hypot(b.x - a.x, b.y - a.y); if (!l) continue; const ux = (a.y - b.y) / l, uy = (b.x - a.x) / l; let lo = -2 * R, hi = 2 * R;
      for (const c of S) { if (c === a || c === b) continue; const q = ((c.x - mx) ** 2 + (c.y - my) ** 2 - l * l / 4) / 2, w = (c.x - mx) * ux + (c.y - my) * uy; if (Math.abs(w) < 1e-9) { if (q < 0) lo = hi; } else if (w > 0) hi = Math.min(hi, q / w); else lo = Math.max(lo, q / w); if (lo >= hi) break; }
      if (hi - lo < gap / 2) continue; const n = Math.max(1, Math.round((hi - lo) / gap)), dots = [], h = (hi - lo) / n / 2; for (let e = 0; e < n; e++) { const v = lo + (2 * e + 1) * h, x = mx + ux * v, y = my + uy * v; dots.push(sectorAt(map, [x, y]) === k ? [x, y] : null); } put(k, dots, ux * h, uy * h);
    } });
}
