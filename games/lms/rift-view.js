// Last Man Standing: drawing Rift Breach's map (rift.js) in Pointella dots, under the fleets:
// the band's edge, the HQ sections, the rift (a tear of lilac and rose dots) with its bridges,
// the anchors (their ring in the owner's colour, filling dots while being taken, level pips, the
// model up close: ship-art.js RIFT_PLACES, in dots (rift-art.js) until it is there), the HQs (shielded or breached, the capture arc), and the
// teleports' wormholes with their counters at both ends, seen by both teams
// (Phex: "visualised with a wormhole with countets and the stations materialising (animated at
// start and origin at the same time)"). docs/lms/rift-breach.md.
//
//   drawRift(ctx, g, v)       v: { S(x, y) -> [sx, sy], z, t, W, H }   (under the fleets)
//   drawWormholes(ctx, g, v)  (over the motherships)
//   RIFT_LOOK[look]           the ground's colours of a map's look (art: its own colours)

import { BRAND } from '../../ui/brand.js';
import { TEAMS } from './rules.js';
import { RIFT, riftXAt } from './rift.js';
import { riftModel } from './rift-art.js';
import { drawStructPic } from './struct-art.js';
import { drawPlace } from './looks.js';
import { TILT } from './ship-art.js';

const C = BRAND.color;
const TAU = Math.PI * 2;
const dotP = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
const teamCol = (t) => TEAMS[t]?.color ?? C['ink-muted'];
const rgbOf = (hex) => { const v = parseInt(hex.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const rgba = (hex, a) => { const [r, g, b] = rgbOf(hex); return `rgba(${r},${g},${b},${a})`; };
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// a map's look: the edge's and the tear's colours (choice, as in the maps mock)
export const RIFT_LOOK = Object.freeze({
  sand: { edge: '#d6b478', tear: ['#b388eb', '#ff4fa3'] },
  ice: { edge: '#9fd8ff', tear: ['#4fd1ff', '#b388eb'] },
  ember: { edge: '#ff7b54', tear: ['#ff7b54', '#ff4fa3'] },
  crystal: { edge: '#b388eb', tear: ['#b388eb', '#7b8cff'] },
});

export function drawRift(g, game, v) {
  const R = game.rift; if (!R) return;
  const m = R.map, { S, z, t, W, H: Ht } = v, half = m.L / 2, look = RIFT_LOOK[m.look] ?? RIFT_LOOK.sand;
  const on = (x, y, pad = 40) => x > -pad && y > -pad && x < W + pad && y < Ht + pad;
  const size = Math.max(1, Math.min(2.4, 22 * z));
  drawTerritory(g, game, v);
  // the band's edge: a line of dots in the look's colour
  g.fillStyle = rgba(look.edge, 0.55); g.beginPath();
  const step = Math.max(60, 9 / z);
  for (let x = -half; x <= half; x += step) for (const y of [-m.W / 2, m.W / 2]) { const [sx, sy] = S(x, y); if (on(sx, sy)) dotP(g, sx, sy, size); }
  for (let y = -m.W / 2; y <= m.W / 2; y += step) for (const x of [-half, half]) { const [sx, sy] = S(x, y); if (on(sx, sy)) dotP(g, sx, sy, size); }
  g.fill();
  // each HQ section's line: dots in its team's colour
  for (const h of m.hq) {
    const x = h.team === 0 ? -half + m.hqLen : half - m.hqLen;
    g.fillStyle = rgba(teamCol(h.team), 0.35); g.beginPath();
    for (let y = -m.W / 2; y <= m.W / 2; y += step * 1.6) { const [sx, sy] = S(x, y); if (on(sx, sy)) dotP(g, sx, sy, size * 0.8); }
    g.fill();
  }
  // the rift: a tear of dots that flicker and fall in, open at the bridges
  const open = (y) => m.bridges.some((b) => b != null && Math.abs(y - b) < 330);
  const ts = Math.max(18, 4 / z);
  for (let k = 0; k < 2; k++) {
    g.fillStyle = rgba(look.tear[k], 0.75); g.beginPath();
    for (let y = -m.W / 2, i = 0; y <= m.W / 2; y += ts, i++) {
      if (open(y)) continue;
      const x0 = riftXAt(m, y);
      for (let j = 0; j < 3; j++) {
        const u = H(i * 7 + j * 3 + k * 11), w = (u - 0.5) * 2 * (150 - j * 40), f = Math.sin(t * (1.5 + u) + i) * 0.5 + 0.5;
        const [sx, sy] = S(x0 + w * (0.6 + 0.4 * f), y + (H(i + j) - 0.5) * ts);
        if (on(sx, sy)) dotP(g, sx, sy, size * (1.3 - j * 0.3) * (0.7 + 0.5 * f));
      }
    }
    g.fill();
  }
  // the bridges: a deck of two rails of steel dots across the tear
  g.fillStyle = 'rgba(150,170,210,0.8)'; g.beginPath();
  for (const b of m.bridges) {
    if (b == null) continue;
    const x0 = riftXAt(m, b);
    for (const o of [-170, 170]) for (let x = -300; x <= 300; x += Math.max(24, 6 / z)) { const [sx, sy] = S(x0 + x, b + o); if (on(sx, sy)) dotP(g, sx, sy, size); }
  }
  g.fill();
  for (const a of m.anchors) drawAnchor(g, game, a, v, on, size);
  m.hq.forEach((h, i) => drawHq(g, game, h, R.st.hq[i], v, on, size));
}

// who owns what, at a glance (Phex: "it needs some serious coloring to show who owns it immediately"),
// kept to the sides (Phex: "the coloring on the battlefield has to stay at the sides. its too much"): a strip of
// colour along the band's top and bottom edges, fading in towards the field. Each HQ section's stretch in its
// team's colour (its back wall too); each held anchor colours the stretch of its column on the edge nearest
// its lane (a middle lane: both edges, half as strong), dimmer when cut off; an anchor being taken fills its
// stretch in the taker's colour. The field itself keeps its own ground. Art colours (brand.md).
export const TERRITORY = Object.freeze({ edge: 420, minPx: 12, hqA: 0.5, heldA: 0.55, cutA: 0.2, takeA: 0.4, span: 0.42 });
function drawTerritory(g, game, v) {
  const R = game.rift, m = R.map, { S, z } = v, half = m.L / 2, W2 = m.W / 2;
  const [bx0, by0] = S(-half, -W2), [bx1, by1] = S(half, W2);
  const deep = Math.max(TERRITORY.minPx, TERRITORY.edge * z);   // how far the strip reaches in, on screen
  g.save();
  g.beginPath(); g.rect(Math.min(bx0, bx1), by0, Math.abs(bx1 - bx0), by1 - by0); g.clip();
  g.globalCompositeOperation = 'lighter';
  // a stretch of an edge, x0..x1 in the world, side -1 the top, 1 the bottom
  const strip = (x0, x1, side, col, al) => {
    if (al <= 0.005) return;
    const [sa] = S(x0, 0), [sb] = S(x1, 0), lo = Math.min(sa, sb), w = Math.abs(sb - sa);
    if (lo > v.W || lo + w < 0) return;
    const ey = side < 0 ? by0 : by1, iy = ey - side * deep, gr = g.createLinearGradient(0, ey, 0, iy);
    gr.addColorStop(0, rgba(col, al)); gr.addColorStop(0.45, rgba(col, al * 0.45)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(lo, Math.min(ey, iy), w, deep);
  };
  // the HQ sections: both edges and the back wall
  for (const h of m.hq) {
    const x0 = h.team === 0 ? -half : half - m.hqLen, col = teamCol(h.team);
    for (const side of [-1, 1]) strip(x0, x0 + m.hqLen, side, col, TERRITORY.hqA);
    const [wx] = S(h.team === 0 ? -half : half, 0), [ix] = S(h.team === 0 ? -half + TERRITORY.edge : half - TERRITORY.edge, 0);
    const dir = Math.sign(ix - wx) || 1, gr = g.createLinearGradient(wx, 0, wx + dir * deep, 0);
    gr.addColorStop(0, rgba(col, TERRITORY.hqA)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(Math.min(wx, wx + dir * deep), by0, deep, by1 - by0);
  }
  // the anchors: the stretch of their column on the edge their lane is nearest
  const gap = m.colX.length > 1 ? Math.abs(m.colX[1] - m.colX[0]) : m.L / 7, span = gap * TERRITORY.span;
  for (const a of m.anchors) {
    const s = R.st.anchors[a.id], near = Math.abs(a.y) < m.W * 0.12 ? [-1, 1] : [Math.sign(a.y)], k = near.length > 1 ? 0.5 : 1;
    for (const side of near) {
      if (s.own != null) strip(a.x - span, a.x + span, side, teamCol(s.own), k * (R.cut(a.id) ? TERRITORY.cutA : TERRITORY.heldA * (0.85 + 0.05 * R.level(a.id))));
      if (s.by != null && s.prog > 0) { const f = Math.min(1, s.prog / (s.own == null ? 1 : 2)); strip(a.x - span * f, a.x + span * f, side, teamCol(s.by), k * TERRITORY.takeA); }
    }
  }
  g.restore();
}

// the dots of an arc round (sx, sy): from the top, clockwise, share f of the way
function arc(g, sx, sy, r, f, col, sz, n = 0) {
  n = n || Math.max(16, Math.min(160, Math.round(TAU * r / 9)));
  g.fillStyle = col; g.beginPath();
  for (let k = 0; k < n * f; k++) { const a = -Math.PI / 2 + k / n * TAU; dotP(g, sx + Math.cos(a) * r, sy + Math.sin(a) * r, sz); }
  g.fill();
}

// The anchor and the HQ in 3D (docs/lms/model-ships.md, "Rift Breach"), their ground in the middle of their ring; false while
// the model is not there. colour: the light round it. y0: how far the ground lies under the model's middle, in shares of half
export const drawRiftAnchor = (g, lv, x, y, half, colour, dir = 0.35) => drawPlace(g, `rift-anchor-${lv}`, x, y - half * 0.47, half, colour, dir);
export const drawRiftHq = (g, x, y, half, colour, dir = 0.26) => drawPlace(g, 'hq', x, y - half * 0.36, half, colour, dir);
// a shield over it: half a ball of dots, seen from the map's slant; broken: in pieces, with rose dots at the cracks
export function dome(g, x, y, r, size, t, broken = false, a0 = 0.5) {
  const n = Math.round(Math.max(90, Math.min(420, r * 3))), c = Math.cos(TILT), s = Math.sin(TILT), a = t * 0.05;
  for (const [col, want, alpha] of broken ? [[C['mood-sky'], 0, a0 * 0.8], [C['mood-rose'], 1, a0 * 1.4]] : [[C['mood-sky'], 0, a0]]) {
    g.fillStyle = rgba(col, Math.min(1, alpha)); g.beginPath();
    for (let i = 0; i < n; i++) {
      const h = (i + 0.5) / n, w = Math.sqrt(1 - h * h), q = i * 2.39996, crack = Math.sin(q * 3 + h * 7);
      if (broken && (crack > 0.1 || (crack > -0.15 ? 1 : 0) !== want)) continue;
      dotP(g, x + Math.cos(q + a) * w * r, y + (Math.sin(q + a) * w * c - h * s) * r, size);
    }
    g.fill();
  }
}

function drawAnchor(g, game, a, v, on, size) {
  const R = game.rift, s = R.st.anchors[a.id], { S, z, t } = v;
  const [sx, sy] = S(a.x, a.y), r = RIFT.ringR * z;
  if (!on(sx, sy, r + 60)) return;
  const cut = R.cut(a.id), lv = R.level(a.id), own = s.own;
  const col = own == null ? C['ink-muted'] : teamCol(own);
  // the model up close, a glowing crystal far out
  if (r > 34) {
    const w = r * 1.9;
    g.save(); if (cut) g.globalAlpha = 0.5;
    const there = drawRiftAnchor(g, lv, sx, sy, r, col);
    if (there && lv > 0) dome(g, sx, sy, r * 0.94, Math.max(0.7, size * 0.6), t, false, cut ? 0.2 : 0.38);   // from level 1 on a ward: taking it lasts longer
    g.restore();
    if (!there) drawStructPic(g, riftModel(`rb-anchor-${lv}`), `rb-anchor-${lv}|${col}`, sx - w / 2, sy - w / 2 - r * 0.15, w, t, { pitch: 0.5, zoom: 0.95, step: r > 110 ? 1 : r > 60 ? 2 : 3, team: rgbOf(col), dot: Math.max(0.8, w / 300) }, cut ? 0.5 : 1);
  } else {
    g.fillStyle = rgba('#b388eb', 0.9); g.beginPath(); dotP(g, sx, sy, Math.max(2, r * 0.28)); g.fill();
    g.fillStyle = rgba(col, 0.9); g.beginPath(); dotP(g, sx, sy, Math.max(1.2, r * 0.12)); g.fill();
  }
  // its ring: the owner's colour, solid and double, broken when cut off; a free one thin and grey
  const n = Math.max(14, Math.min(120, Math.round(TAU * r / 10)));
  g.fillStyle = rgba(col, cut ? 0.45 : own == null ? 0.5 : 1); g.beginPath();
  for (let k = 0; k < n; k++) { if (cut && k % 3 === 1) continue; const q = k / n * TAU + t * 0.08; dotP(g, sx + Math.cos(q) * r, sy + Math.sin(q) * r, own == null ? size : size * 1.6); }
  if (own != null && !cut) for (let k = 0; k < n; k++) { const q = (k + 0.5) / n * TAU - t * 0.05; dotP(g, sx + Math.cos(q) * (r - 3 * size), sy + Math.sin(q) * (r - 3 * size), size); }
  g.fill();
  // far out: a disc in the owner's colour, so a glance at the whole band shows the front
  if (r <= 34 && own != null) { g.fillStyle = rgba(col, cut ? 0.5 : 1); g.beginPath(); dotP(g, sx, sy, Math.max(3, r * 0.55)); g.fill(); }
  // being taken: filling dots in the taker's colour (an enemy's anchor first empties: the share over 2)
  if (s.by != null && s.prog > 0) arc(g, sx, sy, r + 3 * size + 3, Math.min(1, s.prog / (own == null ? 1 : 2)), teamCol(s.by), size * 1.5);
  // contested: an amber ring that pulses
  if (s.contested) { g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6); arc(g, sx, sy, r + 7 * size + 6, 1, C['mood-amber'], size); g.globalAlpha = 1; }
  // the level: three pips under the ring, grey when cut off (its level does nothing)
  for (let l = 0; l < 3; l++) {
    g.fillStyle = l < lv ? (cut ? C['ink-muted'] : col) : 'rgba(110,118,140,0.5)';
    g.beginPath(); dotP(g, sx + (l - 1) * Math.max(5, r * 0.16), sy + r + Math.max(7, r * 0.14), Math.max(1.6, size * 1.3)); g.fill();
  }
}

function drawHq(g, game, h, s, v, on, size) {
  const { S, z, t } = v, [sx, sy] = S(h.x, h.y), r = RIFT.hqR * z, col = teamCol(h.team);
  if (!on(sx, sy, r + 60)) return;
  if (r > 30) {
    const w = r * 2.1, kind = s.breached ? 'rb-hq-breached' : 'rb-hq';
    if (drawRiftHq(g, sx, sy, r * 0.95, col)) dome(g, sx, sy, r, Math.max(0.8, size * 0.7), t, s.breached, 0.45);
    else drawStructPic(g, riftModel(kind), `${kind}|${col}`, sx - w / 2, sy - w / 2 - r * 0.1, w, t * 0.6, { pitch: 0.45, zoom: 0.9, step: r > 100 ? 1 : r > 60 ? 2 : 4, team: rgbOf(col), dot: Math.max(0.8, w / 320) });
  } else {
    g.fillStyle = col; g.beginPath(); dotP(g, sx, sy, Math.max(3, r * 0.35)); g.fill();
  }
  // its ring; shielded a sky dome of dots round it, breached rose dots and the capture arc
  const n = Math.max(18, Math.min(160, Math.round(TAU * r / 10)));
  g.fillStyle = rgba(s.breached ? C['mood-rose'] ?? '#ff4fa3' : C['mood-sky'], s.breached ? 0.7 : 0.55); g.beginPath();
  for (let k = 0; k < n; k++) { if (s.breached && k % 4 === 2) continue; const q = k / n * TAU - t * 0.05; dotP(g, sx + Math.cos(q) * r, sy + Math.sin(q) * r, size); }
  g.fill();
  if (s.breached && s.prog > 0) arc(g, sx, sy, r + 4 * size + 3, s.prog, teamCol(1 - h.team), size * 1.6);
}

// the wormholes: at the start and at the landing at the same time, a spiral of dots turning in, a
// ring filling in the team's colour and the seconds left over it (Bungee); both teams see them
export function drawWormholes(g, game, v) {
  if (!game.rift) return;
  const { S, z, t, W, H: Ht } = v;
  for (const p of game.players) {
    const tp = p.tpTo; if (!tp) continue;
    const from = tp.from ?? tp.at - 6, f = Math.max(0, Math.min(1, (game.T - from) / Math.max(0.1, tp.at - from)));
    const col = teamCol(p.team), left = Math.max(0, Math.ceil(tp.at - game.T));
    for (const [x, y, out] of [[p.x, p.y, true], [tp.x, tp.y, false]]) {
      const [sx, sy] = S(x, y), r = Math.max(14, 200 * z);
      if (sx < -r - 60 || sy < -r - 60 || sx > W + r + 60 || sy > Ht + r + 60) continue;
      // the spiral: three arms of lilac and sky dots, turning (out: the ship streams in; in: it gathers)
      for (let arm = 0; arm < 3; arm++) {
        g.fillStyle = arm === 1 ? '#4fd1ff' : '#b388eb'; g.beginPath();
        for (let i = 0; i < 26; i++) {
          const u = i / 26, a = arm * TAU / 3 + u * 5 + t * (out ? 2.4 : -2.4), rr = r * (0.15 + 0.85 * u);
          dotP(g, sx + Math.cos(a) * rr, sy + Math.sin(a) * rr * 0.6, Math.max(1, (2.6 - u * 1.6) * Math.min(1.5, r / 40)));
        }
        g.fill();
      }
      // the mothership's dots: going at the start (fewer as it fills), coming at the landing (more)
      const k = out ? 1 - f : f;
      g.fillStyle = col; g.beginPath();
      for (let i = 0; i < 40 * k; i++) { const a = H(i + p.id) * TAU + t * 0.6, rr = r * 0.25 * H(i * 3 + 1); dotP(g, sx + Math.cos(a) * rr, sy + Math.sin(a) * rr * 0.6, Math.max(1, r / 50)); }
      g.fill();
      arc(g, sx, sy, r * 1.12, f, col, Math.max(1.4, r / 45));
      g.font = `400 ${Math.max(12, Math.min(34, r * 0.45))}px Bungee, Fredoka, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = col; g.fillText(String(left), sx, sy - r * 1.12 - Math.max(10, r * 0.25));
    }
  }
}
