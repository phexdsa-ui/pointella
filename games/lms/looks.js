// Last Man Standing: the high-res looks (Phex 2026-12-15, "highres next", from the
// mock-ups canvas). Everything is still dots, but lit: each dot is shaded by
// which way it faces a light from the upper left, with a white glint where it
// catches it. The teams wear the dice's animated looks.
//
//   drawMothership(g, x, y, R, t, colour, { look, hull, state, shield, fleet })   fleet: the ships its player picked (fleets.js)
//       look: TEAM_LOOKS[team] ('bloom' | 'mimic' | 'clockwork' | 'poison')
//       hull 0..1, state 'ok' | 'armed' (just beaten) | 'burn' (spent), shield: true
//   drawShip(g, x, y, s, colour, heading, kind)       one lit ship of dots
//   drawRock(g, x, y, R, t, seed)                      a lumpy lit Sand boulder
//   drawBonus(g, x, y, R, t, icon, { team, active })   a Black hole gem, the prize in its eye (icon: a key of icons.js)
//   drawItem(g, x, y, R, t, icon, colour)             a loose item: a bobbing lit orb with its icon
//   drawShipHD(g, x, y, s, colour, dir, kind, t, i, part, fleet)    a hi-res ship: a lit hull of 100-200 dots, an engine glow
//   drawFlagship(g, x, y, s, colour, dir, flag, t)     a flagship's own hull and its modifier, alive
//   drawFleetPreview(g, w, h, t, type, flag, colour)   a whole fleet with its flagship (the setup's tiles)
//   formation(type, i, n), FEW, FLAG_COLOUR, hull(kind)
//   drawPopcorn(g, x, y, s, u, colour, n)              a kill's puff, u 0..1 through it
//   drawBolt(g, ax, ay, bx, by, s, t, colour)          the Lances' volley: a forked bolt of dots
//   drawSpikes(g, x, y, r, s, t, k)                    the Wards' magnet fluid round a ring
//   sphereFor(R)                                       how many dots a sphere of R px gets (detail by size)
// Units are the canvas's (CSS px). No state beyond caches of points.

import { BRAND } from '../../ui/brand.js';
import { drawIcon, SHAPES } from '../../ui/icons.js';
import { ROOM, TILT, beastModel, buildModel, fleetShipOf, dartOf, flagshipOf, riftArt, rimShip, shipArt, shipOf, shipPicture } from './ship-art.js';
import { dotP, fib, glow, H, hex, mix, rgba, TAU } from '../../src/core/paint2d.js';
import { t as txt } from '../../ui/text.js';

const C = BRAND.color;
export const TEAM_LOOKS = Object.freeze(['bloom', 'mimic', 'clockwork', 'poison']);
export const LOOK_NAMES = Object.freeze({ bloom: txt('Bloom'), mimic: txt('Mimic'), clockwork: txt('Clockwork'), poison: txt('Poison cloud'), frost: txt('Frost'), ember: txt('Ember') });

const NIGHT = hex(C['night-900']), WHITE = [255, 255, 255];
const L = (() => { const v = [-0.55, -0.6, 0.58], l = Math.hypot(...v); return v.map((x) => x / l); })();

const SPHERES = { 60: fib(60), 220: fib(220), 520: fib(520) };
export const sphereFor = (R) => (R < 16 ? 60 : R < 42 ? 220 : 520);

const light = (n) => Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);   // L points up-left, toward the viewer
// a lit dot: shaded by its normal n, a glint where the light catches it
export function litDot(g, x, y, r, base, n, extra = 0) {
  const d = BATCH ? Math.round(light(n) * 32) / 32 : light(n);   // batched: the light in 32 steps, so dots share a colour
  const c = mix(mix(NIGHT, base, 0.18 + 0.82 * Math.min(1, d + extra)), WHITE, Math.pow(d, 18) * 0.9);
  const a = 0.55 + 0.45 * (n[2] * 0.5 + 0.5), glint = r > 1.6 && Math.pow(d, 22) > 0.25;
  if (BATCH) {   // collected: see-through in eighths, so dots share a fill
    bput(rgba(c, Math.round(a * 8) / 8), x, y, r);
    if (glint) BATCH.glints.push(x - r * 0.25, y - r * 0.25, r * 0.45);
    return;
  }
  g.fillStyle = rgba(c, a);
  g.beginPath(); dotP(g, x, y, r); g.fill();
  if (glint) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); dotP(g, x - r * 0.25, y - r * 0.25, r * 0.45); g.fill(); }
}
// Batching (performance.md): between dotsBegin() and dotsEnd(g), litDot collects its dots by colour and
// dotsEnd draws each colour as one path and one fill, the glints last, on top. A mothership's ~600 dots
// took ~600 fills; batched they take a few dozen. Dots of one batch lose their order among each other,
// so a caller that draws back to front ends a batch at each depth band.
let BATCH = null;
const BUCKETS = new Map();
export const dotsPut = (style, x, y, r) => bput(style, x, y, r);   // one dot into the open batch (dotsBegin)
const bput = (style, x, y, r) => { let l = BUCKETS.get(style); if (!l) BUCKETS.set(style, (l = [])); l.push(x, y, r); };
export function dotsBegin() { BATCH = { glints: [] }; }
export function dotsEnd(g) {
  if (!BATCH) return;
  const fill = (style, l) => { if (!l.length) return; g.fillStyle = style; g.beginPath(); for (let i = 0; i < l.length; i += 3) dotP(g, l[i], l[i + 1], l[i + 2]); g.fill(); l.length = 0; };
  for (const [style, l] of BUCKETS) fill(style, l);
  fill('rgba(255,255,255,.95)', BATCH.glints);
  if (BUCKETS.size > 400) BUCKETS.clear();   // the colours change with the light: keep the map from growing
  BATCH = null;
}
const crack = (s) => Math.abs(Math.sin(s[0] * 9 + s[1] * 5) * Math.cos(s[2] * 7 - s[1] * 3)) < 0.12;

// ---------- motherships ----------
// a beaten one's embers: a few while it smoulders, a fire once it burns (inside a batch: dotsBegin)
function embers(g, x, y, R, t, state) {
  const n = state === 'burn' ? 60 : 14;
  for (let i = 0; i < n; i++) {
    const u = (t * 0.4 + H(i)) % 1, ex = x + (H(i * 7) - 0.5) * R * 1.2 + Math.sin(t * 2 + i) * R * 0.1, ey = y + R * 0.3 - u * R * (state === 'burn' ? 2.2 : 1.2);
    bput(rgba(hex(u < 0.35 ? C['mood-amber'] : u < 0.7 ? C['mood-coral'] : C.bad), Math.round((1 - u) * (state === 'burn' ? 0.95 : 0.5) * 16) / 16), ex, ey, Math.max(0.8, R * 0.04 * (1 - u * 0.7)));
  }
  dotsEnd(g); dotsBegin();
  if (state === 'burn') glow(g, x, y + R * 0.1, R * 1.2, hex(C['mood-coral']), 0.18 + 0.08 * Math.sin(t * 5));
}
// its hull: an arc of dots at its left, k times R from the middle, `flat` as high as wide (inside a batch);
// front: only its half towards you, false: only the far one
function hullArc(x, y, R, hull, k, flat = 1, front = null) {
  const n = R < 16 ? 20 : 40;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 0.62 + i / (n - 1) * Math.PI * 0.76, s = Math.sin(a);
    if (front !== null && (s > 0) !== front) continue;
    bput(i / (n - 1) < hull ? (hull < 0.3 ? C.bad : C['mood-mint']) : C.rim, x + Math.cos(a) * R * k, y + s * R * k * flat, Math.max(0.8, R * 0.022) * (flat < 1 ? 1.3 : 1));
  }
}
// one in 3D (ship-art.js), seen from a slant, with a ring of dots in the team colour lying round it, since a hull keeps
// its own colours. On the GPU's dots (gl-dots.js glShip) in its place among them, on a plain 2D canvas as a picture.
// The map says where it points (o.heading, o.bank); in the menus it turns slowly to show itself. (choices: the sizes, the ring)
export const MODEL_R = 1.5;   // half a hull's length, in R
const FLAT = Math.cos(TILT);
function drawModelShip(g, x, y, R, t, colour, k, o) {
  const base = hex(colour), dead = (o.state ?? 'ok') !== 'ok', half = R * MODEL_R;
  const ship = { k, heading: o.heading ?? t * 0.35 - 0.6, bank: o.bank ?? 0, rgb: base, dead };
  // the ring's far half goes behind the ship, its near half in front
  const n = R < 16 ? 26 : 56, ring = (front) => {
    dotsBegin();
    for (let i = 0; i < n; i++) {
      if (dead && H(i) < 0.4) continue;   // a broken ring
      const a = i / n * TAU - t * 0.12, s = Math.sin(a), u = ((a % TAU) + TAU) % TAU;
      if ((s > 0) !== front || (o.hull != null && !dead && Math.abs(u - Math.PI) < Math.PI * 0.4)) continue;   // the hull's arc has the left
      bput(rgba(base, (dead ? 0.35 : i % 4 ? 0.7 : 1) * (0.75 + 0.25 * s)), x + Math.cos(a) * R * RING, y + s * R * RING * FLAT, Math.max(0.8, R * (i % 4 ? 0.024 : 0.038)));
    }
    if (!dead && o.hull != null) hullArc(x, y, R, o.hull, RING, FLAT, front);
    dotsEnd(g);
  };
  glow(g, x, y, R * 2.1, dead ? hex(C['mood-coral']) : base, dead ? 0.12 : 0.2);
  ring(false);
  putShip(g, ship, x, y, half);
  ring(true);
  if (dead) { dotsBegin(); embers(g, x, y, R, t, o.state); dotsEnd(g); }
  if (o.shield) drawShield(g, x, y, R, t, typeof o.shield === 'object' ? o.shield : {});
}
const RING = 1.72;
// a 3D ship, half its length `half`: among the GPU's dots, or as a picture on a plain 2D canvas
function putShip(g, ship, x, y, half) {
  if (g.glShips?.()) { g.glShip(ship, x, y, half); return; }
  const w = half * ROOM, c = shipPicture(ship, w * 2 * Math.min(2, globalThis.devicePixelRatio || 1));
  if (c) { g.imageSmoothingEnabled = true; g.drawImage(c, x - w, y - w, w * 2, w * 2); }
}
// In 3D from its model once that is there (ship-art.js, docs/lms/model-ships.md), in its team's faction; until
// then, with ?ships=0 and in any other colour the lit sphere of dots in the team's die look.
export function drawMothership(g, x, y, R, t, colour, o = {}) {
  const k = shipArt.ready ? shipOf(colour, o.fleet) : -1;
  if (k >= 0) return drawModelShip(g, x, y, R, t, colour, k, o);
  const base = hex(colour), look = o.look ?? 'bloom', state = o.state ?? 'ok', dead = state !== 'ok';
  const pts = SPHERES[sphereFor(R)], tt = dead ? t * 0.3 : t;
  glow(g, x, y, R * 2.1, dead ? hex(C['mood-coral']) : base, dead ? 0.1 : 0.12);
  const ay = tt * 0.35, ca = Math.cos(ay), sa = Math.sin(ay), cx = Math.cos(-0.35), sx = Math.sin(-0.35);
  const open = look === 'mimic' && !dead ? Math.max(0, Math.sin(t * 1.4)) ** 3 * 0.35 : 0;
  const items = [];
  for (let i = 0; i < pts.length; i++) {
    const s = pts[i];
    let p = [s[0] * ca + s[2] * sa, s[1], -s[0] * sa + s[2] * ca];
    p = [p[0], p[1] * cx - p[2] * sx, p[1] * sx + p[2] * cx];
    if (open && p[0] > 0.2) {   // the mimic's jaw
      if (Math.abs(p[1]) < open * (p[0] - 0.2) * 3) continue;
      p = [p[0], p[1] + Math.sign(p[1] || 1) * open * p[0] * 0.4, p[2]];
    }
    let c = base, lift = 0;
    if (dead) { if (crack(s)) { c = mix(hex(C['mood-amber']), hex(C['mood-coral']), 0.5 + 0.5 * Math.sin(t * 4 + i)); lift = state === 'burn' ? 0.8 : 0.5; } else c = [40, 34, 44]; }
    else if (look === 'clockwork') c = i % 9 === 0 ? hex(C['mood-amber']) : hex(C['mood-coral']);
    else if (look === 'poison' && H(i) > 0.8) c = mix(hex(C['mood-mint']), WHITE, 0.3 * (0.5 + 0.5 * Math.sin(t * 3 + i)));
    items.push([p[2], 0, p, c, lift]);
  }
  // two orbit rings, passing in front and behind
  const rings = [[1.0, 0.5, R < 16 ? 30 : 64, 0.7], [1.22, -0.35, R < 16 ? 36 : 88, -0.45]];
  rings.forEach(([rr, tilt, n, spd], k) => {
    const ct = Math.cos(tilt - 0.21), st = Math.sin(tilt - 0.21);
    for (let i = 0; i < n; i++) {
      if (dead && H(i + k * 99) < 0.35) continue;   // a broken ring
      const a = i / n * TAU + tt * spd, px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
      const p = [px, -pz * st, pz * ct];
      const big = look === 'clockwork' && k === 0 && !dead ? (i % 5 < 3 ? 1.35 : 0.5) : 1;
      items.push([p[2], 1, p, k ? mix(base, hex(C.ink), 0.35) : base, big, a]);
    }
  });
  items.sort((a, b) => a[0] - b[0]);
  if (look === 'clockwork' && !dead) {   // gear teeth tick round it
    const tick = Math.floor(t * 2) + Math.min(1, (t * 2 % 1) * 5), n = R < 16 ? 12 : 24;
    dotsBegin();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + tick * TAU / n;
      for (let j = 0; j < 3; j++) bput(j === 2 ? C['mood-amber'] : C['mood-coral'], x + Math.cos(a) * R * (1.5 + j * 0.07), y + Math.sin(a) * R * (1.5 + j * 0.07), Math.max(0.8, R * 0.03));
    }
    dotsEnd(g);
  }
  const core = R * 0.62, dr = Math.max(0.8, R * (pts.length > 300 ? 0.034 : pts.length > 100 ? 0.05 : 0.08));
  // back to front in three depth bands, each band's dots batched by colour (dotsBegin)
  let band = -1;
  for (const it of items) {
    const p = it[2], b = it[0] < -0.33 ? 0 : it[0] < 0.33 ? 1 : 2;
    if (b !== band) { dotsEnd(g); dotsBegin(); band = b; }
    if (it[1] === 0) litDot(g, x + p[0] * core, y + p[1] * core, dr * (0.75 + 0.25 * p[2]), it[3], p, it[4]);
    else litDot(g, x + p[0] * R, y + p[1] * R, Math.max(0.7, R * 0.026) * (0.8 + 0.2 * p[2]) * it[4], it[3], [Math.cos(it[5]) * 0.6, -0.5, p[2] * 0.6 + 0.4]);
  }
  dotsEnd(g);

  // the look's own air, embers and hull: batched by colour (dotsBegin)
  dotsBegin();
  if (!dead && look === 'bloom') {
    const ph = (t * 0.35) % 1, op = Math.sin(Math.min(1, ph * 1.6) * Math.PI / 2), fade = 1 - Math.max(0, ph - 0.7) * 3;
    for (let k = 0; k < 7; k++) {
      const a0 = k / 7 * TAU + t * 0.2;
      for (let j = 0; j < 9; j++) {
        const a = a0 + (j - 4) * 0.07 * op, d = R * (0.66 + op * 0.5 - Math.abs(j - 4) * 0.02);
        bput(rgba(hex(j % 3 === 0 ? C['mood-amber'] : C['mood-rose']), 0.9 * fade), x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(0.8, R * 0.03));
      }
    }
  }
  if (!dead && look === 'poison') {
    for (let i = 0; i < (R < 16 ? 24 : 70); i++) {
      const u = (t * 0.08 + H(i)) % 1, a = H(i * 3) * TAU + t * 0.3 + u * 2, d = R * (0.7 + u * 1.3);
      bput(rgba(hex(i % 4 ? C['mood-mint'] : C['mood-lilac']), Math.round(8 * Math.sin(u * Math.PI)) / 16), x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + u * R * 0.3, Math.max(0.8, R * (0.03 + u * 0.05)));
    }
  }
  if (open > 0.02) {
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { bput(C.paper, x + R * (0.25 + i * 0.05), y + s * (open * i * 0.075 * R + R * 0.02), Math.max(0.7, R * 0.025)); }
    dotsEnd(g); dotsBegin();
    glow(g, x + R * 0.4, y, R * 1.2 * open, hex(C['mood-rose']), 0.4);
  }
  if (dead) embers(g, x, y, R, t, state);
  else if (o.hull != null) hullArc(x, y, R, o.hull, 1.45);
  dotsEnd(g);
  if (o.shield) drawShield(g, x, y, R, t, typeof o.shield === 'object' ? o.shield : {});
}

// the shield: a honeycomb dome (Phex picked look B from the mock canvas): hexagons of dots over
// the dome, brighter towards its edge, a band of light scanning across, and a bright rim of dots.
// R is the mothership's radius; the dome is 1.75 R. o: { up 0..1 (going up), hits [{ a, age }]
// (a = the screen angle it was hit from, age in s), left (s to go: it flickers in its last 5) }.
// Zoomed out it keeps fewer, bigger hexagons and its rim, so it still reads at a glance.
const HONEY = {};
function honeyDots(step) {
  if (HONEY[step]) return HONEY[step];
  const out = [];
  for (let j = -Math.ceil(1 / (step * 0.866)); j * step * 0.866 <= 1; j++) for (let i = -Math.ceil(1 / step) - 1; i * step <= 1 + step; i++) {
    const cx0 = (i + (j & 1 ? 0.5 : 0)) * step, cy0 = j * step * 0.866;
    for (let k = 0; k < 6; k++) for (let q = 0; q < 3; q++) {
      const a1 = k * Math.PI / 3 + Math.PI / 6, a2 = a1 + Math.PI / 3, f = q / 3, rr = step * 0.55;
      const u = cx0 + (Math.cos(a1) * (1 - f) + Math.cos(a2) * f) * rr, v = cy0 + (Math.sin(a1) * (1 - f) + Math.sin(a2) * f) * rr;
      if (u * u + v * v <= 0.985) out.push([u, v, 1 - Math.sqrt(1 - u * u - v * v)]);
    }
  }
  return (HONEY[step] = out);
}
export function drawShield(g, x, y, R, t, o = {}) {
  const up = o.up ?? 1, k = 1 + Math.sin(Math.min(1, up) * Math.PI * 1.5) * Math.exp(-up * 3) * 0.3;
  const D = R * 1.75 * Math.min(1, up * 1.6) * k;            // the dome's radius in px
  if (D < 1) return;
  let a0 = Math.min(1, up * 1.4);
  if (o.left != null && o.left < 5) a0 *= Math.sin(t * 28) > 0 ? 0.85 : 0.3 + 0.4 * (o.left / 5);
  const sky = hex(C[o.gold ? 'mood-amber' : 'mood-sky']);   // gold: a Legend's (ranks.js)
  glow(g, x, y, D * 1.3, sky, 0.14 * a0);
  const hits = (o.hits ?? []).filter((h) => h.age < 1.4);
  if (D >= 14) {
    const dots = honeyDots(D < 40 ? 0.34 : D < 90 ? 0.22 : 0.16), r = Math.max(0.7, D * (D < 40 ? 0.03 : 0.014));
    const scanY = Math.sin(t * 0.9) * 1.1;
    for (const [u, v, rim] of dots) {
      const scan = Math.exp(-((v - scanY) ** 2) / 0.02);
      let hit = 0;
      for (const h of hits) { const d = Math.hypot(u - Math.cos(h.a), v - Math.sin(h.a)); hit += Math.exp(-((d - h.age * 1.6) ** 2) / 0.03) * (1 - h.age / 1.4); }
      const c = mix(sky, WHITE, Math.min(1, scan * 0.6 + hit * 0.8));
      g.fillStyle = rgba(c, a0 * Math.min(1, 0.14 + rim * 0.75 + scan * 0.9 + hit));
      g.beginPath(); dotP(g, x + u * D, y + v * D, r * (1 + rim + scan * 0.8 + hit)); g.fill();
    }
  }
  // the rim: a ring of dots, brightest where the light comes from and running round
  const n = D < 14 ? 28 : D < 40 ? 64 : 160;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, sh = 0.55 + 0.45 * Math.sin(a * 3 - t * 2);
    let hit = 0; for (const h of hits) { const d = Math.abs(Math.atan2(Math.sin(a - h.a), Math.cos(a - h.a))); hit += Math.exp(-(d * d) / 0.08) * (1 - h.age / 1.4); }
    g.fillStyle = rgba(mix(sky, WHITE, Math.min(1, hit)), a0 * Math.min(1, sh + hit));
    g.beginPath(); dotP(g, x + Math.cos(a) * D, y + Math.sin(a) * D, Math.max(0.9, D * (D < 40 ? 0.045 : 0.022)) * (1 + hit)); g.fill();
  }
}
// the dome bursting into dots (o.broken: a ✸ broke it, coral cracks first) or fading out; u 0..1 of its life
export function drawShieldGone(g, x, y, R, u, broken) {
  const D = R * 1.75, sky = hex(C['mood-sky']), coral = hex(C['mood-coral']);
  const dots = honeyDots(D < 40 ? 0.34 : 0.22), r = Math.max(0.8, D * 0.016);
  if (broken && u < 0.3) {
    const k = u / 0.3;
    for (let c = 0; c < 7; c++) {
      let a = c * 0.9 + 0.3, px = x + Math.cos(a) * D * 0.2, py = y + Math.sin(a) * D * 0.2;
      for (let s = 0; s < 22 * k; s++) { a += (Math.sin(c * 31 + s * 12.9898) % 1) * 0.9; px += Math.cos(a) * D * 0.04; py += Math.sin(a) * D * 0.04; if (Math.hypot(px - x, py - y) > D) break; g.fillStyle = rgba(coral, 1); g.beginPath(); dotP(g, px, py, r * 1.3); g.fill(); }
    }
    return;
  }
  const k = broken ? (u - 0.3) / 0.7 : u;
  dots.forEach(([dx, dy], i) => {
    if (i % 3) return;
    const sp = broken ? 1 + k * (0.6 + (i * 0.618) % 1) : 1 + k * 0.15;
    g.fillStyle = rgba(broken && i % 2 ? coral : sky, (1 - k) * 0.8);
    g.beginPath(); dotP(g, x + dx * D * sp, y + dy * D * sp + (broken ? k * k * D * 0.3 : 0), r); g.fill();
  });
}

// ---------- ships ----------
const SHIP = {
  dart: [[1.2, 0], [0.4, 0.35], [0.4, -0.35], [-0.4, 0.7], [-0.4, -0.7], [-0.2, 0]],
  lance: [[1.4, 0], [0.7, 0], [0, 0], [-0.7, 0], [0.2, 0.3], [0.2, -0.3]],
  ward: [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]],
};
// s: the ship's size in px; below about 3 px it is one plain dot
export function drawShip(g, x, y, s, colour, heading, kind) {
  const base = typeof colour === 'string' ? hex(colour) : colour;
  if (s < 3) { g.fillStyle = rgba(base); g.beginPath(); dotP(g, x, y, Math.max(1, s * 0.45)); g.fill(); return; }
  const c = Math.cos(heading), sn = Math.sin(heading), r = s * (kind === 'ward' ? 0.26 : 0.3);
  for (const [px, py] of SHIP[kind] ?? SHIP.dart) litDot(g, x + (px * c - py * sn) * s, y + (px * sn + py * c) * s, r, base, [px * 0.5, py * 0.5, 0.7]);
}

// the Lances' volley: a forked bolt of dots from a to b
export function drawBolt(g, ax, ay, bx, by, s, t, colour = C['mood-amber']) {
  const n = Math.max(6, Math.min(60, Math.round(Math.hypot(bx - ax, by - ay) / Math.max(2, s * 1.8))));
  const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1, seed = Math.floor(t * 20);
  let jx = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    jx += (H(i + seed) - 0.5) * s * 1.6;
    jx *= 0.85;
    g.fillStyle = i % 3 ? C.ink : colour;
    g.beginPath(); dotP(g, ax + (bx - ax) * u + nx / nl * jx, ay + (by - ay) * u + ny / nl * jx, Math.max(0.8, s * 0.55)); g.fill();
  }
  glow(g, bx, by, s * 6, hex(C.ink), 0.45);
}
// the Wards' magnet fluid: spikes rise round a ring of radius r; k 0..1 how high
export function drawSpikes(g, x, y, r, s, t, k) {
  const n = 40, sky = hex(C['mood-sky']);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + t * 0.4, spike = Math.max(0.08, Math.max(0, Math.sin(i * 1.3 + t * 3)) * k);
    for (let j = 0; j < 4; j++) litDot(g, x + Math.cos(a) * (r + j * s * 1.4 * spike), y + Math.sin(a) * (r + j * s * 1.4 * spike), Math.max(0.7, s * (0.6 - j * 0.1)), sky, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.6], 0.2);
  }
}
// a kill: popcorn, a puff of dots that hops and fades (u 0..1)
export function drawPopcorn(g, x, y, s, u, colour, n = 1) {
  const hop = Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) * s * 6, k = Math.min(12, 5 + n * 2);
  for (let i = 0; i < k; i++) {
    const a = i / k * TAU + n, r = s * (0.6 + u * 2.6);
    g.fillStyle = rgba(hex(i % 3 ? C.paper : colour), 1 - u * 0.85);
    g.beginPath(); dotP(g, x + Math.cos(a) * r, y - hop + Math.sin(a) * r, Math.max(0.7, s * (0.6 + 0.3 * (1 - u)))); g.fill();
  }
}

// ---------- sprites ----------
// A still picture (a rock's body) is drawn once per size into a small canvas
// and stamped after that: 520 lit dots a rock a frame was most of a big
// map's drawing. Sizes step by about 9%, so zooming reuses them; the oldest
// go when there are too many.
const sprites = new Map();
export const SPRITE_MAX = 96;
export const spriteCount = () => sprites.size;
const newCanvas = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
function stamp(g, key, x, y, R, pad, paint) {
  const k = g.getTransform ? g.getTransform().a || 1 : 1;
  const Rq = 2 ** (Math.round(Math.log2(R) * 8) / 8), half = Rq * pad;
  const id = `${key}|${Rq.toFixed(2)}|${k}`;
  let c = sprites.get(id);
  if (c) { sprites.delete(id); sprites.set(id, c); }   // most recent last
  else {
    const px = Math.max(2, Math.ceil(half * 2 * k));
    c = newCanvas(px, px);
    const cg = c.getContext('2d');
    cg.setTransform(k, 0, 0, k, 0, 0);
    paint(cg, half, half, Rq);
    sprites.set(id, c);
    if (sprites.size > SPRITE_MAX) sprites.delete(sprites.keys().next().value);
  }
  const h = R * pad;
  g.drawImage(c, x - h, y - h, h * 2, h * 2);
}

// ---------- rocks and bonuses ----------
const rocks = new Map();   // seed -> its points (a lumpy sphere)
export function drawRock(g, x, y, R, t, seed = 1, of = null) {   // of: one of BELT_LOOK (system-looks.js), else sand
  const key = of ? `${seed} ${of.b}` : seed; let pts = rocks.get(key);
  if (!pts) {
    pts = SPHERES[520].map((s, i) => {
      const bump = 1 + 0.14 * Math.sin(s[0] * 5 + s[1] * 3 + seed) * Math.cos(s[2] * 4 - seed) + 0.06 * H(i + seed * 7);
      return [s[0] * bump * 1.12, s[1] * bump * 0.82, s[2] * bump, mix(of ? of.a.map((v) => v * 255) : hex(C['mood-amber']), of ? of.b.map((v) => v * 255) : [232, 184, 90], H(i * 3 + seed))];
    });
    rocks.set(key, pts);
  }
  if (R < 6) { g.fillStyle = of ? rgba(of.b.map((v) => v * 255), 0.6) : 'rgba(232,184,90,.6)'; g.beginPath(); dotP(g, x, y, R); g.fill(); return; }
  if (g.glDot && g.glOn()) rockDots(g, x, y, R, pts, seed, key);
  else stamp(g, `rock${key}`, x, y, R, 1.3, (cg, cx0, cy0, Rq) => rockBody(cg, cx0, cy0, Rq, pts, seed));
  if (R > 20) for (let i = 0; i < 10; i++) { const u = (t * 0.3 + H(i + seed)) % 1; g.fillStyle = rgba(of ? of.haze.map((v) => v * 255) : hex(C['mood-amber']), (1 - u) * 0.5); g.beginPath(); dotP(g, x + (H(i * 3 + seed) - 0.5) * R * 1.6, y + R * 0.6 + u * R * 0.4, Math.max(0.6, R * 0.02)); g.fill(); }
}

// On the map's GPU dots (gl-dots.js) a rock's dots go straight there, worked out once per rock: the pictures
// (stamp) cost Phex's phone 120 ms a frame in Rift Breach's ridges (?fps: "rocks 120"), drawImage of ~100 pictures
// made on another canvas. Every dot, as in the picture (fewer dots on small rocks looked blotchy).
const rockLit = new Map();   // seed (and colour) -> [dx, dy, [r, g, b, a], glint] per dot, back to front, dx and dy in units of R
function rockDots(g, x, y, R, pts, seed, key) {
  let d = rockLit.get(key);
  if (!d) {
    d = [];
    rockBody(null, 0, 0, 1, pts, seed, (dx, dy, n, c) => {
      const L0 = light(n), k = mix(mix(NIGHT, c, 0.18 + 0.82 * Math.min(1, L0)), WHITE, Math.pow(L0, 18) * 0.9);
      d.push([dx, dy, [k[0] | 0, k[1] | 0, k[2] | 0, 0.55 + 0.45 * (n[2] * 0.5 + 0.5)], Math.pow(L0, 22) > 0.25]);
    });
    rockLit.set(key, d);
  }
  const r = Math.max(0.8, R * 0.042);
  for (const q of d) {
    const px = x + q[0] * R, py = y + q[1] * R;
    g.glDot(px, py, r, q[2]);
    if (q[3] && r > 1.6) g.glDot(px - r * 0.25, py - r * 0.25, r * 0.45, GLINT);
  }
}
const GLINT = [255, 255, 255, 0.95];
// a rock's still body: its lit dots, back to front (each: (dx, dy, normal, colour) to each, when given)
function rockBody(g, x, y, R, pts, seed, each) {
  const a = seed * 1.7, ca = Math.cos(a), sa = Math.sin(a), cx = Math.cos(-0.4), sx = Math.sin(-0.4);
  const out = pts.map((q) => { let p = [q[0] * ca + q[2] * sa, q[1], -q[0] * sa + q[2] * ca]; p = [p[0], p[1] * cx - p[2] * sx, p[1] * sx + p[2] * cx]; return [p, q[3]]; });
  out.sort((m, n) => m[0][2] - n[0][2]);
  for (const [p, c] of out) { const l = Math.hypot(...p) || 1; if (p[2] < -0.3) continue; const n = [p[0] / l, p[1] / l, p[2] / l]; if (each) each(p[0], p[1], n, c); else litDot(g, x + p[0] * R, y + p[1] * R, Math.max(0.8, R * 0.042), c, n); }
}

// a bonus: a Black hole, dots spiralling into a dark gem with the prize in its eye
export function drawBonus(g, x, y, R, t, icon, o = {}) {
  const peri = hex(C['mood-peri']), sky = hex(C['mood-sky']), amber = hex(C['mood-amber']);
  if (o.active === false) return;
  const n = R < 12 ? 40 : 140;
  for (let i = 0; i < n; i++) {
    const u = (t * 0.25 + H(i)) % 1, a = H(i * 3) * TAU + u * 7, d = R * 1.6 * (1 - u) * (0.25 + 0.75 * H(i * 7));
    g.fillStyle = rgba(mix(peri, sky, u), Math.min(1, u * 3) * (1 - u * 0.4));
    g.beginPath(); dotP(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, Math.max(0.7, R * 0.03 * (1 + u))); g.fill();
  }
  g.fillStyle = C['night-900']; g.beginPath(); dotP(g, x, y, R * 0.55); g.fill();
  const m = R < 12 ? 16 : 30;
  for (let i = 0; i < m; i++) { const a = i / m * TAU - t * 2; g.fillStyle = rgba(amber, 0.5 + 0.5 * Math.sin(a * 3 + t * 4)); g.beginPath(); dotP(g, x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, Math.max(0.7, R * 0.05)); g.fill(); }
  glow(g, x, y, R * 0.5, amber, 0.55);
  if (o.team) {   // a team bonus: a ring of the four teams' mood dots
    const moods = [C['mood-mint'], C['mood-rose'], C['mood-amber'], C['mood-lilac']];
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU - t; g.fillStyle = moods[k % 4]; g.beginPath(); dotP(g, x + Math.cos(a) * R * 1.05, y + Math.sin(a) * R * 1.05, Math.max(1, R * 0.08)); g.fill(); }
  }
  // the prize in its eye: a coloured dot icon by key (icons.js), a glyph only for something not in the list
  if (SHAPES[icon]) { drawIcon(g, icon, x, y, Math.max(12, R * 0.85), t); return; }
  g.fillStyle = C['mood-amber']; g.font = `600 ${Math.max(10, R * 0.7)}px Fredoka, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(icon, x, y + 1);
}

// a loose item: a small lit orb of dots that bobs, with its icon (one-use skill charges, modifiers)
export function drawItem(g, x, y, R, t, icon, colour) {
  const base = hex(colour), yy = y + Math.sin(t * 2.2 + x * 0.01) * R * 0.15, spin = t * 0.8;
  glow(g, x, yy, R * 1.7, base, 0.28);
  for (const p of SPHERES[60]) {
    const c = Math.cos(spin), s = Math.sin(spin), px = p[0] * c + p[2] * s, pz = -p[0] * s + p[2] * c;
    if (pz < -0.2) continue;
    litDot(g, x + px * R, yy + p[1] * R, Math.max(0.7, R * 0.11), base, [px, p[1], pz]);
  }
  if (SHAPES[icon]) { g.fillStyle = rgba(hex(C['night-900']), 0.75); g.beginPath(); dotP(g, x, yy, R * 0.62); g.fill(); drawIcon(g, icon, x, yy, Math.max(11, R * 1.05), t); return; }   // on a dark eye, so an icon of the orb's colour reads
  g.fillStyle = C.ink; g.font = `600 ${Math.max(9, R * 0.95)}px Fredoka, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(icon, x, yy + R * 0.05);
}

// ---------- hi-res ships and flagships (Phex: "give fleets and flagships a highres version") ----------
// Where ship i of n sits in its fleet's constellation (forward is +x), in world units; [0, 0] is its flagship's place. Phex, 2026-12-30: "the
// flagship in the center like with the wards". So all three leave room in the middle, and fill from the inside out: a fleet that loses
// ships stays closed round its flagship, and nobody changes places (but the Wards, who close their ring).
const DARTS = [], LANCES = [];
// Darts, an arrowhead: triangles round each other, 18 ships, then 26, then 36, ... each from its tip along both edges, then its back row from
// the middle and the corners in. The flagship is a row ahead of the exact middle, where its wings and its engines are clear
function dartShell(s) {
  const rows = 3 * s + 4, at = (row, col) => DARTS.push([(2 * s + 1 - row) * 8, col * 8]), end = (rows - 1) / 2;
  at(0, 0);
  for (let r = 1; r < rows - 1; r++) { at(r, r / 2); at(r, -r / 2); }
  at(rows - 1, 0);
  for (let c = end; c >= 1; c--) { at(rows - 1, c); at(rows - 1, -c); }
}
// Lances, a block four wide: the eight round the flagship, the corners beside them, then row by row ahead and behind
function lanceRow(k) { for (const y of [3.5, 10.5]) for (const x of [k * 8 + 4, -k * 8 - 4]) LANCES.push([x, y], [x, -y]); }
export function formation(type, i, n) {
  if (type === 'dart') { for (let s = 1; DARTS.length <= i; s++) if (s > DARTS.shells) { dartShell(s); DARTS.shells = s; } return DARTS[i]; }
  if (type === 'lance') { while (LANCES.length <= i) lanceRow(++LANCES.rows); return LANCES[i]; }
  const a = (i / Math.max(1, n)) * Math.PI * 2, r = 10 + n * 0.7;   // a ring
  return [Math.cos(a) * r, Math.sin(a) * r];
}
DARTS.shells = 0; LANCES.rows = 1; LANCES.push([12, 3.5], [12, -3.5], [4, 10.5], [4, -10.5], [-4, 10.5], [-4, -10.5], [-12, 3.5], [-12, -3.5], [12, 10.5], [12, -10.5], [-12, 10.5], [-12, -10.5]);
// how many ships a small picture of a fleet shows: closed round the middle
export const FEW = Object.freeze({ dart: 18, lance: 8, ward: 7 });
// the colour of each modifier's effect
export const FLAG_COLOUR = Object.freeze({ shift: C['mood-lilac'], pierce: C.paper ?? '#f4f8ff', guard: C['mood-mint'], jam: C['mood-sky'], burst: C['mood-amber'] });

// A hull is a cloud of surface points [x, y, nx, ny, nz] in ship units, nose along +x, z toward the viewer.
const hullCache = {};
export function hull(kind) {
  if (hullCache[kind]) return hullCache[kind];
  const out = [];
  const ell = (n, sx, sy, sz, ox = 0, oy = 0) => { for (const q of fib(n)) { if (q[2] < -0.1) continue; const nx = q[0] / sx, ny = q[1] / sy, nz = q[2] / sz, l = Math.hypot(nx, ny, nz); out.push([ox + q[0] * sx, oy + q[1] * sy, nx / l, ny / l, nz / l]); } };
  // a swept wing as tidy rows of dots
  const wing = (rows, len, span, x0, gap = 0.16) => { for (let r = 0; r <= rows; r++) { const u = r / rows, w = span * u, m = Math.max(1, Math.round(w / gap)); for (let k = 0; k <= m; k++) { const v = k / m * 2 - 1, l = Math.hypot(v * 0.35, 0.94); out.push([x0 - u * len, v * w, 0, v * 0.35 / l, 0.94 / l]); } } };
  if (kind === 'dart') { wing(6, 1.0, 0.7, 0.3); ell(70, 0.95, 0.2, 0.28, 0.1); }
  else if (kind === 'lance') { ell(150, 1.5, 0.26, 0.26); ell(30, 0.22, 0.42, 0.2, -0.9, 0); }
  else if (kind === 'ward') { ell(170, 0.85, 0.85, 0.32); ell(40, 0.32, 0.32, 0.35); }
  else if (kind === 'shift') ell(260, 1.2, 0.7, 0.45);
  else if (kind === 'pierce') { wing(5, 0.7, 0.55, -0.7, 0.14); ell(220, 2.2, 0.24, 0.24); }
  else if (kind === 'guard') ell(300, 1.0, 1.0, 0.55);
  else if (kind === 'jam') { ell(200, 0.95, 0.95, 0.18); ell(40, 0.18, 0.18, 0.6); }
  else if (kind === 'burst') ell(280, 0.85, 0.85, 0.85);
  out.sort((a, b) => a[4] - b[4]);   // back to front
  return (hullCache[kind] = out);
}
export function drawHull(g, x, y, s, base, dir, kind, tint = null, dot = 0.075) {
  const c = Math.cos(dir), sn = Math.sin(dir), r = s * dot;
  for (const p of hull(kind)) litDot(g, x + (p[0] * c - p[1] * sn) * s, y + (p[0] * sn + p[1] * c) * s, r * (0.75 + 0.35 * p[4]), tint ? tint(p) : base, [p[2] * c - p[3] * sn, p[2] * sn + p[3] * c, p[4]]);
}
// one hi-res ship: its 3D model (ship-art.js), washed in the team colour, or a lit hull of dots; an engine glow behind
// it. part: 'trail' or 'hull' alone, so a fleet's trails go first and its 3D ships are laid down in one go
export function drawShipHD(g, x, y, s, colour, dir, kind, t, i = 0, part = null, fleet = null) {
  const base = typeof colour === 'string' ? hex(colour) : colour, sky = hex(C['mood-sky']), c = Math.cos(dir), sn = Math.sin(dir), k3 = fleetShipOf(colour, kind, fleet);
  const back = kind === 'ward' ? 0 : k3 >= 0 ? 1.9 : kind === 'lance' ? 1.3 : 0.9;
  if (back && part !== 'hull') {
    glow(g, x - c * back * s, y - sn * back * s, s * 0.7, sky, 0.35 + 0.2 * Math.sin(t * 20 + i));
    for (let k = 1; k < 4; k++) { g.fillStyle = rgba(sky, 0.5 - k * 0.12); g.beginPath(); dotP(g, x - c * (back + k * 0.35) * s, y - sn * (back + k * 0.35) * s, s * 0.09 * (1 - k / 5)); g.fill(); }
  }
  if (part === 'trail') return;
  if (k3 >= 0) putShip(g, { k: k3, heading: dir, rgb: base }, x, y, s * 2);
  else drawHull(g, x, y, s, base, dir, kind);
}
// a racer (race-live.js): a fleet's Dart in any colour, half its length `half`; a lit hull of dots while its model is not there
export function drawRacer(g, fleet, x, y, half, colour, dir, t, i = 0) {
  const k = dartOf(fleet), rgb = hex(colour), c = Math.cos(dir), s = Math.sin(dir);
  glow(g, x - c * half, y - s * half, half * 0.6, rgb, 0.5 + 0.2 * Math.sin(t * 20 + i));
  if (k >= 0) putShip(g, { k, heading: dir, rgb }, x, y, half); else drawHull(g, x, y, half * 0.6, rgb, dir, 'dart');
}
// a convoy's hauler or a pirate raider in 3D, half its length `half`; false while its model is not there
export function drawRimShip(g, id, x, y, half, colour, dir) {
  const k = rimShip(id);
  if (k < 0) return false;
  putShip(g, { k, heading: dir, rgb: hex(colour) }, x, y, half);
  return true;
}

// a monster or a whale in 3D (ship-art.js BEASTS), half its length `half`, moving by phase; colour: the light on its edges;
// false while its model is not there
export function drawBeast(g, id, x, y, half, colour, dir, phase, halo = 0.2, dead = false, calm = 1) {
  const k = beastModel(id);
  if (k < 0) return false;
  glow(g, x, y, half * 1.15, hex(colour), halo);
  putShip(g, { k, heading: dir, rgb: hex(colour), phase, dead, calm }, x, y, half);
  return true;
}

// a building in 3D, r its size on the map: the model in its team's glow, a ring of dots in the team colour round it
// (ring false: left out, for the health marks); false while there is no model of its kind
export function drawBuildModel(g, kind, x, y, r, colour, dir, ring = true) {
  const k = buildModel(kind), base = hex(colour);
  if (k < 0) return false;
  glow(g, x, y, r * 1.6, base, 0.3);
  if (ring) {
    g.fillStyle = rgba(base, 0.9); g.beginPath();
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; dotP(g, x + Math.cos(a) * r * 1.12, y + Math.sin(a) * r * 1.12, Math.max(0.8, r * 0.035)); }
    g.fill();
  }
  putShip(g, { k, heading: dir, rgb: base }, x, y, r * 1.06);
  return true;
}

// what stands in the galaxy and no team builds (ship-art.js PLACES: the Aerie; RIFT_PLACES) in 3D, half its length `half`, in its own light;
// false while its model is not there
export function drawPlace(g, id, x, y, half, colour, dir) {
  const k = Math.max(buildModel(id), riftArt(id));
  if (k < 0) return false;
  glow(g, x, y, half * 1.3, hex(colour), 0.22);
  putShip(g, { k, heading: dir, rgb: hex(colour) }, x, y, half);
  return true;
}

// a flagship and its modifier, alive. s: its size in px. s < 4: a bright dot
export function drawFlagship(g, x, y, s, colour, dir, flag, t, o = {}) {
  const base = typeof colour === 'string' ? hex(colour) : colour, acc = hex(FLAG_COLOUR[flag] ?? C.ink), c = Math.cos(dir), sn = Math.sin(dir), W = [255, 255, 255];
  const k3 = flagshipOf(colour, flag, o.fleet);
  if (k3 >= 0 && (o.map || s >= 4)) {   // from its 3D model (ship-art.js), half its length twice s; its modifier's dots over it
    glow(g, x, y, s * 2.6, base, 0.3);
    putShip(g, { k: k3, heading: dir, bank: o.bank ?? 0, rgb: base }, x, y, s * 2);
    if (o.bare) return;
  } else if (s < 4) { g.fillStyle = rgba(mix(base, W, 0.45)); g.beginPath(); dotP(g, x, y, Math.max(1.6, s * 0.55)); g.fill(); return; }
  else glow(g, x, y, s * 2.4, acc, 0.18);
  const hull = k3 >= 0 ? () => {} : drawHull;   // the dot hull only while there is no model
  const dot = (px, py, r, col, a = 1) => { g.fillStyle = rgba(col, a); g.beginPath(); dotP(g, px, py, r); g.fill(); };
  if (flag === 'shift') {          // two halves trade colours; a ring of arrow dots turns one way, then back
    const k = 0.5 + 0.5 * Math.sin(t * 1.6), flip = Math.sin(t * 0.8) > 0 ? 1 : -1;
    hull(g, x, y, s, base, dir, 'shift', (p) => (p[1] > 0 ? mix(base, acc, k) : mix(acc, base, k)));
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU + flip * t * 1.4, big = i % 6 === 0;
      dot(x + Math.cos(a) * s * 1.7, y + Math.sin(a) * s * 1.7, s * (big ? 0.1 : 0.05), acc, big ? 1 : 0.55);
      if (big) for (let j = 1; j < 3; j++) { const b = a - flip * j * 0.09; dot(x + Math.cos(b) * s * 1.7, y + Math.sin(b) * s * 1.7, s * 0.06 * (1 - j / 3), acc); }
    }
  } else if (flag === 'pierce') {  // a needle; a beam of dots runs ahead and punches through a shield arc
    hull(g, x, y, s, base, dir, 'pierce', (p) => (p[0] > 1.7 ? W : base));
    const u = (t * 0.9) % 1;
    for (let i = 0; i < 26; i++) { const d = 2.3 + i * 0.22, a = Math.max(0, 1 - Math.abs(i / 26 - u) * 4); if (a > 0) dot(x + c * d * s, y + sn * d * s, s * 0.08 * (0.6 + a), mix(acc, W, 0.5), a); }
    const ax = x + c * s * 6, ay = y + sn * s * 6, sky = hex(C['mood-sky']);
    for (let i = 0; i < 22; i++) { const a = dir + Math.PI + (i / 21 - 0.5) * 1.6; if (Math.abs(i / 21 - 0.5) < 0.12 && u > 0.55) continue; dot(ax + Math.cos(a) * s * 1.2, ay + Math.sin(a) * s * 1.2, s * 0.06, sky, 0.7); }
    if (u > 0.55) for (let i = 0; i < 8; i++) { const a = dir + (H(i) - 0.5) * 1.4, d = (u - 0.55) * s * 6 * (0.5 + H(i * 3)); dot(ax - c * s * 1.2 + Math.cos(a) * d, ay - sn * s * 1.2 + Math.sin(a) * d, s * 0.05, sky, 1 - (u - 0.55) * 2); }
  } else if (flag === 'guard') {   // a dome under hex plates of dots; a hit lights a plate and slides off
    hull(g, x, y, s, base, dir, 'guard');
    const hit = (t * 0.7) % 1, side = Math.floor(t * 0.7) % 6;
    for (let k = 0; k < 6; k++) {
      const a0 = k / 6 * TAU + Math.PI / 6, a1 = (k + 1) / 6 * TAU + Math.PI / 6, lit = k === side ? Math.max(0, 1 - hit * 2.5) : 0;
      for (let i = 0; i < 9; i++) { const u = i / 9, px = Math.cos(a0) * (1 - u) + Math.cos(a1) * u, py = Math.sin(a0) * (1 - u) + Math.sin(a1) * u; litDot(g, x + px * s * 1.55, y + py * s * 1.55, s * (0.07 + lit * 0.05), mix(acc, W, lit), [px * 0.5, py * 0.5, 0.7], lit); }
      if (lit > 0) { const m = (a0 + a1) / 2; for (let j = 0; j < 6; j++) { const d = 1.8 + hit * 3 + j * 0.2, b = m + (j - 2.5) * 0.12; dot(x + Math.cos(b) * s * d, y + Math.sin(b) * s * d, s * 0.04, W, lit); } }
    }
  } else if (flag === 'jam') {     // a dish with a mast; waves of dots ripple out ahead
    hull(g, x, y, s, base, dir, 'jam');
    for (let w = 0; w < 3; w++) {
      const u = (t * 0.6 + w / 3) % 1, R = s * (1.2 + u * 3.4);
      for (let i = 0; i < 60; i++) { const a = dir + (i / 59 - 0.5) * 1.5, rr = R + Math.sin(i * 0.9 + t * 8) * s * 0.12; dot(x + Math.cos(a) * rr, y + Math.sin(a) * rr, s * 0.05, acc, (1 - u) * 0.8); }
    }
  } else {                         // burst: a core that swells, then throws shards out in two splashes
    const p = (t % 2) / 2, swell = p < 0.6 ? p / 0.6 : 1 - (p - 0.6) / 0.4;
    hull(g, x, y, s * (0.9 + 0.15 * swell), base, dir, 'burst', (q) => mix(base, acc, Math.max(0, q[4]) * swell));
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * 0.5; for (let j = 0; j < 3; j++) litDot(g, x + Math.cos(a) * s * (1 + j * 0.22), y + Math.sin(a) * s * (1 + j * 0.22), s * (0.09 - j * 0.02), acc, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.5]); }
    if (p > 0.6) { const u = (p - 0.6) / 0.4; for (const side of [-0.5, 0.5]) for (let i = 0; i < 9; i++) { const a = dir + side + (H(i + side * 9) - 0.5) * 0.4, d = s * (1.4 + u * 4.5 * (0.6 + 0.4 * H(i))); dot(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 0.07 * (1 - u * 0.5), mix(acc, W, 0.3), 1 - u); } }
  }
}

// A whole fleet as it will fly, its flagship in it: the setup's tiles and preview.
// The effect loops on its own clock (on: the effect's visible part).
export function drawFleetPreview(g, w, h, t, type, flag, colour, n = FEW[type], fleet = null) {
  const on = type === 'dart' ? (t % 4) > 2.6 : type === 'lance' ? (t % 3.5) > 2.7 : (t % 3) < 1;
  const sc = Math.min(w, h) / (type === 'ward' ? 50 : type === 'dart' ? 62 : 44), dir = Math.sin(t * 0.5) * 0.12;
  const x = w / 2 + (type === 'dart' ? sc * 2 : 0), y = h / 2, c = Math.cos(dir), s = Math.sin(dir);
  const amber = hex(C['mood-amber']);
  for (let i = 0; i < n; i++) {
    let [lx, ly] = formation(type, i, n);
    let hd = dir;
    if (type === 'dart' && on) { lx += Math.sin(t * 17 + i * 1.7) * 3; ly += Math.cos(t * 13 + i * 2.3) * 3; hd += Math.sin(t * 9 + i) * 0.45; }
    if (type === 'ward') { const k = on ? 1 + 0.15 * Math.sin(t * 6) : 1; lx *= k * 1.05; ly *= k * 1.05; }
    if (type === 'lance') lx *= 1.25;
    const X = x + (lx * c - ly * s) * sc, Y = y + (lx * s + ly * c) * sc;
    if (type === 'dart' && on) for (let k = 1; k < 6; k++) { g.fillStyle = rgba(amber, 0.35 - k * 0.06); g.beginPath(); dotP(g, X - Math.cos(hd) * k * sc * 2, Y - Math.sin(hd) * k * sc * 2, sc * 0.5 * (1 - k / 7)); g.fill(); }
    drawShipHD(g, X, Y, sc * (type === 'ward' ? 2.4 : 2.6), colour, hd, type, t, i, null, fleet);
  }
  drawFlagship(g, x, y, sc * (type === 'ward' ? 5 : 4.5), colour, dir, flag, t, { fleet });
}
