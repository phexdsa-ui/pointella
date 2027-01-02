// The tactical map in the game (docs/lms/galaxy.md, "The tactical map"): the galaxy map's sectors, drawn under its dots. What belongs to
// which sector comes from galaxy-sectors.js, the same as in the Galaxy designer (games/galaxy-designer/tactical.js draws it there in 3D).
//
//   const board = createSectorBoard(gal)
//     board.draw(cx, v, grid)      the slabs and their borders; v: { ox, oy, k, sc, ss, dpr, x, y, z } (the view of galaxy-view.js: where the
//                                  middle is, pixels for one unit, how it is turned, what it looks at); grid: with the fine borders of the systems
//     board.paint(gl, v, grid, W, H)   the same on the GPU (galaxy-gl.js), W, H: the canvas in pixels
//     board.labels(cx, v, o)       letters, how many systems, special places; o: { isKnown, all, war, you }: you: where "You" stands
//     board.hit(v, x, y)           the region whose letter is at that point of the screen, or null
//     board.setKnown(set)          only the systems in it have their ground drawn (null: all); it may grow
//     board.region                 the region that is seen from near, cut into its own sectors, or null
//     board.dim(id, z)             how bright a system is: those outside the region that is looked at step back
//     board.frame(id)              { x, y, r }: the middle of a region and how far it reaches
//     board.part(v, x, y)          the sector of a region at that point: { x, y, r } as frame(), or null
//     board.zone(s)                the region a system lies in, or null
//     board.plot(v, x, y)          the system on whose ground that point is, or -1
//     board.regions                their names
//     board.rim(id)                the points of a region's border
//
// Lines and fills only: no pictures and no blur, which tore on phones (PR 213). Each shape is made once and kept.
import { BRAND } from '../../ui/brand.js';
import { TEAMS } from './rules.js';
import { FAIRS } from './fairs.js';
import { parseColour } from './gl-dots.js';
import { sectorPainter } from './galaxy-gl.js';
import { areaMap, outlines, plotAt, plotRuns, sectorAt, wholeMap } from './galaxy-sectors.js';

const C = BRAND.color, CORE_COLOUR = '#ffb36b', NEAR = [1.7, 2.3]; // from which zoom to which the near map takes over
const SPECIAL = { haven: C['mood-coral'], nest: C['mood-coral'], ruin: C['mood-amber'], graveyard: '#c9cfe6', wormhole: C['mood-peri'], comets: C['mood-sky'] };
const coloursOf = (o) => (o.kind === 'core' ? [CORE_COLOUR] : o.kind === 'fair' ? [C['dot-soft']] : o.kind === 'front' ? [TEAMS[o.k].color, TEAMS[(o.k + 1) % 4].color] : [TEAMS[o.k].color]);

export const zoomFor = (r) => Math.max(2.4, Math.min(8, 0.4 / 0.46 / r));   // how near a piece of that size fills the screen

export function createSectorBoard(gal) {
  let whole = null, region = null, inside = null, known = null, painter = null; const areas = new Map();
  // the shapes of a map, in the galaxy's own units
  function cut(map, space, size) {
    const loops = outlines(map), runs = plotRuns(map, gal, map.step * 0.1, known), n0 = known?.size, far = (map.rings + 1) * map.step;
    const parts = map.sectors.map((o, i) => { const edge = new Path2D(), fine = new Path2D(); for (const l of loops[i]) { l.forEach(([x, y], n) => (n ? edge.lineTo(x, y) : edge.moveTo(x, y))); edge.closePath(); } for (let n = 0; n < runs[i].length; n += 4) { fine.moveTo(runs[i][n], runs[i][n + 1]); fine.lineTo(runs[i][n + 2], runs[i][n + 3]); } return { o, edge, fine, dots: new Path2D(), skin: [], runs: runs[i], loops: loops[i], cols: coloursOf(o), ink: null }; });
    for (let x = -far; x < far; x += space) for (let y = -far; y < far; y += space) { const u = map.mid[0] + x, v = map.mid[1] + y, i = sectorAt(map, [u, v]); if (i >= 0) { parts[i].dots.rect(u - size / 2, v - size / 2, size, size); parts[i].skin.push(u, v); } }
    return { map, parts, size, space, n0 };
  }
  // one more system known: the same map with its ground
  const fresh = (c) => { if (c.n0 === known?.size) return c; painter?.slab.forget(c); return cut(c.map, c.space, c.size); };
  const all = () => (whole = whole ? fresh(whole) : cut(wholeMap(gal), 0.024, 0.0046));
  const area = (id) => { if (areas.has(id)) areas.set(id, fresh(areas.get(id))); else { const m = areaMap(gal, null, id); areas.set(id, cut(m, m.step * 0.62, m.step * 0.075)); } return areas.get(id); };
  // a battle zone goes from the colour of one team to the other's
  const across = (p) => { const at = p.zone ?? p.o.at, a = Math.atan2(at[1], at[0]), dx = -Math.sin(a) * 0.05, dy = Math.cos(a) * 0.05; return [[at[0] - dx, at[1] - dy], [at[0] + dx, at[1] + dy]]; };
  const inkOf = (cx, p) => { if (p.ink) return p.ink; if (p.cols.length < 2) return (p.ink = p.cols[0]); const [from, to] = across(p), g = cx.createLinearGradient(...from, ...to); g.addColorStop(0.2, p.cols[0]); g.addColorStop(0.8, p.cols[1]); return (p.ink = g); };
  const near = (z) => { const u = Math.max(0, Math.min(1, (z - NEAR[0]) / (NEAR[1] - NEAR[0]))); return u * u * (3 - 2 * u); };
  const screen = (v, [x, y]) => [v.ox + (x * v.sc - y * v.ss) * v.k, v.oy + (x * v.ss + y * v.sc) * v.k];
  const point = (v, x, y) => { const u = (x - v.ox) / v.k, w = (y - v.oy) / v.k; return [u * v.sc + w * v.ss, -u * v.ss + w * v.sc]; };   // a place on the screen, in the galaxy's units
  function slab(cx, p, v, a, grid, close) {
    const px = 1 / v.k, ink = inkOf(cx, p), line = (path, w, alpha) => { cx.lineWidth = w * px; cx.globalAlpha = alpha * a; cx.stroke(path); }; cx.strokeStyle = cx.fillStyle = ink;
    cx.globalAlpha = 0.13 * a; cx.fill(p.edge, 'evenodd'); cx.globalAlpha = (close ? 0.3 : 0.26) * a * Math.max(0, Math.min(1, (9 - v.z) / 4)); if (cx.globalAlpha > 0.01) cx.fill(p.dots);
    if (grid) { if (close) { cx.lineCap = 'round'; cx.setLineDash([0, 4.6 * px]); line(p.fine, 2, 0.95); cx.setLineDash([]); cx.lineCap = 'butt'; } else line(p.fine, 1, 0.8); }
    line(p.edge, 8, 0.1); line(p.edge, 4.5, 0.2); line(p.edge, 1.7, 0.95);
  }
  // what is to be drawn now: one(cut map, which sector, how strong, with the systems' borders, from near)
  function each(v, grid, one) {
    const f = near(v.z), cut = all(), { map, parts } = cut; if (f > 0) { const i = sectorAt(map, [v.x, v.y]); if (i >= 0) region = map.sectors[i].id; } else region = null;
    parts.forEach((p, i) => { const a = p.o.id === region ? 1 - f : 1 - 0.65 * f; if (a > 0.02) one(cut, i, a, grid && f < 0.5, false); });
    if (region) { const zone = map.sectors.find((o) => o.id === region).at, own = area(region); own.parts.forEach((p, i) => { p.zone = zone; one(own, i, f, grid, true); }); }
  }
  const sizeOf = (id) => { const { map } = area(id); return (map.rings - 2) * map.step; };
  // which letters stand where on the screen, and how large
  function letters(v) {
    const f = near(v.z), out = [];
    for (const p of all().parts) { if (!p.o.ids.length) continue; const small = p.o.kind === 'wild' || p.o.kind === 'fair', big = Math.max(small ? 10 : 14, Math.min(small ? 20 : 38, v.k * (small ? 0.05 : p.o.kind === 'front' ? 0.075 : 0.11))); out.push({ p, small, big, a: 1 - f, at: screen(v, p.o.at) }); }
    // a zone's sectors have their letters while you see it whole, however small it is (Phex: "there are just some islands without a sector")
    const own = region && zoomFor(sizeOf(region)), fade = region ? Math.max(0, Math.min(1, (own * 2 - v.z) / (own * 0.7))) : 0;
    if (region && f > 0) for (const p of area(region).parts) out.push({ p, small: false, big: Math.max(15, Math.min(34, v.k * area(region).map.step * 2)), a: f * fade, at: screen(v, p.o.at), close: true });
    return out;
  }
  return {
    get region() { return region; },
    setKnown(set) { if (set === known) return; known = set; for (const c of [whole, ...areas.values()]) if (c) painter?.slab.forget(c); whole = null; areas.clear(); },
    dim(id, z) { if (!region) return 1; const o = all().map.sectors.find((s) => s.id === region); inside ??= new Map(all().map.sectors.map((s) => [s.id, new Set(s.ids)])); return inside.get(o.id).has(id) ? 1 : 1 - 0.75 * near(z); },
    frame(id) { const { map } = area(id); return { x: map.mid[0], y: map.mid[1], r: sizeOf(id) }; },
    get regions() { return all().parts.filter((p) => p.o.ids.length).map((p) => p.o.id); },
    rim: (id) => all().parts.find((p) => p.o.id === id).loops.flat(),
    draw(cx, v, grid) {
      cx.save(); cx.setTransform(v.dpr * v.k * v.sc, v.dpr * v.k * v.ss, -v.dpr * v.k * v.ss, v.dpr * v.k * v.sc, v.dpr * v.ox, v.dpr * v.oy); cx.lineJoin = 'round';
      each(v, grid, (cut, i, a, lines, close) => slab(cx, cut.parts[i], v, a, lines, close));
      cx.restore(); cx.globalAlpha = 1;
    },
    paint(gl, v, grid, W, H) {
      if (painter?.gl !== gl) painter = { gl, slab: sectorPainter(gl) };
      each(v, grid, (cut, i, a, lines, close) => { const p = cut.parts[i], [from, to] = p.cols.length > 1 ? across(p) : []; painter.slab(cut, i, v, { a, grid: lines, close, inks: p.cols.map((c) => parseColour(c).slice(0, 3).map((n) => n / 255)), from, to, W, H }); });
    },
    labels(cx, v, { isKnown, all: every, war, you }) {
      cx.textAlign = 'center';
      // a letter that would lie on "You" moves up, over it
      for (const { p, small, big, a, at: [x, y0] } of letters(v)) { if (a < 0.03) continue; const y = you && Math.abs(you[0] - x) < big + 12 && Math.abs(you[1] - 14 - y0 - big * 0.4) < big + 10 ? you[1] - 36 - big * 1.3 : y0; const { o } = p, word = o.kind === 'fair' && !o.id.includes('.') ? FAIRS[o.k].name : o.code, found = every ? o.ids.length : o.ids.filter(isKnown).length;
        cx.globalAlpha = 0.95 * a; cx.lineJoin = 'round'; cx.strokeStyle = C['night-900']; cx.lineWidth = 3.5; cx.font = `400 ${big}px ${BRAND.font.display}`; cx.fillStyle = p.cols.length > 1 ? C.ink : p.cols[0]; cx.strokeText(word, x, y + big * 0.35); cx.fillText(word, x, y + big * 0.35);
        if (small && (v.k < 420 || o.kind === 'fair' && !o.id.includes('.')) || !found && !p.close) continue; const n = Math.max(11, big * 0.42), text = every ? String(o.ids.length) : `${found}/${o.ids.length}`, ty = y + big * 0.35 + n * 1.2; cx.font = `500 ${n}px ${BRAND.font.text}`; cx.fillStyle = C.ink; cx.strokeText(text, x, ty); cx.fillText(text, x, ty); if (small) continue;
        const S = o.ids.filter(isKnown).map((id) => gal.systems[id]).filter((s) => s.special || s.prize); S.forEach((s, i) => { const h = war?.prizes.get(s.id); cx.fillStyle = s.prize ? (h >= 0 ? TEAMS[h].color : C['mood-amber']) : SPECIAL[s.special] ?? C.ink; cx.beginPath(); cx.arc(x + (i - (S.length - 1) / 2) * 7, ty + 8, 2.1, 0, Math.PI * 2); cx.fill(); }); }
      cx.globalAlpha = 1;
    },
    ink: (v) => Math.min(1, ...letters(v).filter((l) => l.close).map((l) => l.a)),   // how strong the letters of the open zone's sectors stand there
    taken: (v) => letters(v).filter((l) => l.close && l.a > 0.05).map(({ at: [x, y], big }) => [x, y + big * 0.5, big * 0.7]),   // where the letters stand: no names there
    hit(v, x, y) { if (near(v.z) > 0.5) return null; let best = null, bd = Infinity; for (const { p, big, at } of letters(v)) { const d = Math.hypot(at[0] - x, at[1] + big * 0.2 - y); if (d < Math.max(16, big * 0.75) && d < bd) { bd = d; best = p.o.id; } } return best; },
    ground(v, x, y) { const i = sectorAt(all().map, point(v, x, y)); return i < 0 ? null : all().map.sectors[i].id; },
    part(v, x, y) { const id = this.ground(v, x, y), i = id ? sectorAt(area(id).map, point(v, x, y)) : -1; if (i < 0) return null; const l = area(id).parts[i].loops.flat(), X = l.map((q) => q[0]), Y = l.map((q) => q[1]), mx = (Math.min(...X) + Math.max(...X)) / 2, my = (Math.min(...Y) + Math.max(...Y)) / 2; return { id: `${id}.${i}`, x: mx, y: my, r: Math.max(...l.map(([a, b]) => Math.hypot(a - mx, b - my))) }; },
    zone(s) { const i = sectorAt(all().map, [s.x, s.y]); return i < 0 ? null : all().map.sectors[i].id; },
    plot(v, x, y) { const id = this.ground(v, x, y); return id ? plotAt(area(id).map, gal, point(v, x, y)) : -1; },
  };
}
