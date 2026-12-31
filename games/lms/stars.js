// Last Man Standing: drawing the chill world's star system (games/lms/system.js) in
// Pointella dots: the sun, planets and moons lit from the sun, the comet and its tail,
// orbits as faint dotted rings and the belt's drifting dust. Phex 2026-12-15: "real
// sun colors are fine", so the sun glows amber and coral (the one glow that is not blue).
//
//   drawSystem(ctx, g, v)   v: { S(x, y) -> [sx, sy], z (px per world unit), T (game time),
//                                t (page seconds), W, H }; draws under everything else
// On the map's GPU canvas (gl-dots.js) the bodies are the real things built out of dots (world-gl.js, Phex's pick of
// 2026-12-28), with rubble and dust in the belts and two tails on the comet; without a GPU, and until its shaders are
// made, the plain dot spheres below.
//   beltRock(ctx, sx, sy, r, x, y, seed, look)   one of the belt's rocks at (sx, sy) on the screen, (x, y) in the world: its light comes from there; look: one of BELT_LOOK
//   drawSun(ctx, x, y, r, t), drawPlanet(ctx, x, y, r, t, look, lx, ly, o), drawComet(...)
// Units are the canvas's (CSS px). The only state: the dust's fixed spots.

import { BRAND } from '../../ui/brand.js';
import { KINDS } from '../../src/engine/worlds.js';
import { cos, sin } from './system.js';
import { BELT_LOOK, COMET_LOOK, HOLE_SIZE, SUNS, WORLD, beltLook, cometLook, moonSeed, planetSeed, starKind } from './system-looks.js';
import { dotsBegin, dotsEnd, dotsPut } from './looks.js';
import { dotP, fib, glow, H, hex, mix, rgba, TAU } from '../../src/core/paint2d.js';

const C = BRAND.color;
const NIGHT = hex(C['night-900']), WHITE = [255, 255, 255];
export const LOOK = {
  coral: hex(C['mood-coral']), mint: hex(C['mood-mint']), peri: hex(C['mood-peri']), sky: hex(C['mood-sky']),
  lilac: hex(C['mood-lilac']), amber: hex(C['mood-amber']), rose: hex(C['mood-rose']), ink: hex(C.ink),
};
const SUN = hex(C['mood-amber']), FLARE = hex(C['mood-coral']);
const PTS = { 60: fib(60), 220: fib(220), 520: fib(520) };
const ptsFor = (r) => (r < 14 ? PTS[60] : r < 60 ? PTS[220] : PTS[520]);

// a sphere of dots, turning; lit from (lx, ly) (the way to the sun), or glowing from inside
function sphere(g, x, y, r, col, t, lx, ly, o = {}) {
  if (r < 3) { g.fillStyle = rgba(col, 0.95); g.beginPath(); dotP(g, x, y, Math.max(1.2, r)); g.fill(); return; }
  const sp = t * (o.spin ?? 0.25), cs = Math.cos(sp), sn = Math.sin(sp);
  const L = o.self ? null : [lx * 0.8, ly * 0.8, 0.45], small = r < 14;
  dotsBegin();
  for (const p of ptsFor(r)) {
    const X = p[0] * cs + p[2] * sn, Z = -p[0] * sn + p[2] * cs, Y = p[1];
    if (Z < -0.15) continue;
    let d = Math.round((L ? Math.max(0, X * L[0] + Y * L[1] + Z * L[2]) : 0.55 + 0.45 * Z) * 32) / 32;   // the light in 32 steps: dots share a colour (batched)
    let c = mix(NIGHT, col, 0.12 + 0.88 * d);
    if (o.band) { const b = Math.sin(Y * 9 + Math.sin(X * 3 + t * 0.3)) * 0.5 + 0.5; c = mix(c, o.band, Math.round(b * 0.35 * d * 16) / 16); }
    if (o.flare) { const f = Math.pow(Math.max(0, Math.sin(X * 7 + t * 1.3) * Math.sin(Y * 5 - t * 0.9)), 4); c = mix(c, FLARE, Math.round(f * 0.8 * 16) / 16); }
    c = mix(c, WHITE, Math.pow(d, 14) * 0.6);
    // batched by colour (looks.js dotsBegin): see-through in eighths
    dotsPut(rgba(c, Math.round((0.35 + 0.65 * (Z * 0.5 + 0.5)) * 8) / 8), x + X * r, y + Y * r, r * (small ? 0.11 : r < 60 ? 0.065 : 0.045) * (0.7 + 0.3 * Z));
  }
  dotsEnd(g);
}

// a galaxy system's star by its kind (system-plan.js, the galaxy map's colours): core and flare colours
const STAR_COLS = { yellow: [SUN, FLARE], red: [hex(C['mood-rose'] ?? C['mood-coral']), hex(C['mood-coral'])], blue: [hex(C['mood-sky']), hex(C['mood-peri'])],
  pulsar: [mix(hex(C['mood-lilac']), WHITE, 0.5), hex(C['mood-lilac'])] };
export const sunColour = (kind) => (STAR_COLS[kind] ?? STAR_COLS.yellow)[0];
export function drawSun(g, x, y, r, t, kind = 'yellow') {
  if (kind === 'twin') {   // two suns round each other
    const a = t * 0.25, o = r * 0.95;
    drawSun(g, x + Math.cos(a) * o * 0.6, y + Math.sin(a) * o * 0.6, r * 0.75, t, 'yellow');
    drawSun(g, x - Math.cos(a) * o, y - Math.sin(a) * o, r * 0.5, t + 3, 'red');
    return;
  }
  if (kind === 'hole') {   // a dark heart with a turning disc of dots, its light bent round it
    const LIL = hex(C['mood-lilac']), ROSE = hex(C['mood-rose'] ?? C['mood-coral']);
    glow(g, x, y, r * 4, LIL, 0.14);
    for (let i = 0; i < 160; i++) {
      const band = i % 4, a = i / 160 * TAU * 3 + t * (0.6 - band * 0.1), rr = r * (1.35 + band * 0.35 + 0.05 * Math.sin(i));
      g.fillStyle = rgba(i % 3 ? ROSE : SUN, 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(a * 2 + t)));
      g.beginPath(); dotP(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.42, Math.max(0.8, r * 0.035)); g.fill();
    }
    g.fillStyle = 'rgb(1,1,3)'; g.beginPath(); dotP(g, x, y, r); g.fill();
    g.fillStyle = rgba(ROSE, 0.8); g.beginPath();
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; dotP(g, x + Math.cos(a) * r * 1.03, y + Math.sin(a) * r * 1.03, Math.max(0.8, r * 0.03)); }
    g.fill();
    return;
  }
  const [CORE, FL] = STAR_COLS[kind] ?? STAR_COLS.yellow;
  if (kind === 'pulsar') {   // two beams of dots turning round it
    const a = t * 1.6;
    g.fillStyle = rgba(FL, 0.8); g.beginPath();
    for (const sg of [1, -1]) for (let i = 1; i < 26; i++) { const l = r * (1.2 + i * 0.45); dotP(g, x + Math.cos(a) * l * sg, y + Math.sin(a) * l * sg, Math.max(1, r * 0.08 * (1 - i / 30))); }
    g.fill();
  }
  glow(g, x, y, r * 4.2, FL, 0.18);
  glow(g, x, y, r * 2.2, CORE, 0.35);
  if (r > 6) for (let k = 0; k < 5; k++) {   // flares: arcs of dots that rise and fall
    const a = k / 5 * TAU + t * 0.07, top = 1.3 + 0.25 * Math.sin(t * 0.8 + k * 2);
    g.fillStyle = rgba(FL, 0.7);
    g.beginPath();
    for (let j = 0; j < 10; j++) {
      const u = Math.sin(j / 9 * Math.PI), aa = a + u * 0.35, d = r + (r * top - r) * u * 1.4;
      dotP(g, x + Math.cos(aa) * d, y + Math.sin(aa) * d, Math.max(1, r * 0.05));
    }
    g.fill();
  }
  sphere(g, x, y, r, CORE, t, 0, 0, { self: true, flare: true, spin: 0.05 });
}

export function drawPlanet(g, x, y, r, t, look, lx, ly, o = {}) {
  const col = LOOK[look] ?? LOOK.ink;
  const ring = (front) => {
    if (!o.ringed || r < 4) return;
    g.fillStyle = rgba(LOOK.lilac, front ? 0.85 : 0.35);
    g.beginPath();
    for (let i = 0; i < 90; i++) { const b = i / 90 * TAU; if ((Math.sin(b) > 0) === front) dotP(g, x + Math.cos(b) * r * 1.75, y + Math.sin(b) * r * 0.55, Math.max(0.8, r * 0.03)); }
    g.fill();
  };
  ring(false);
  sphere(g, x, y, r, col, t, lx, ly, { band: o.ringed ? LOOK.lilac : null, spin: o.ringed ? 0.4 : 0.25 });
  ring(true);
}

// the comet: a lit head and a tail of dots pointing away from the sun
export function drawComet(g, x, y, r, t, ux, uy, len, of = COMET_LOOK.ice) {
  const plain = of === COMET_LOOK.ice, col = plain ? LOOK.sky : of.gas.map((v) => v * 255), body = plain ? LOOK.ink : of.b.map((v) => v * 255);
  if (of.tail[0] > 0.1) for (let i = 0; i < 40; i++) {
    const u = i / 40, w = (H(i * 7 + Math.floor(t * 8)) - 0.5) * len * 0.18 * u;
    g.fillStyle = rgba(col, (1 - u) * 0.8);
    g.beginPath(); dotP(g, x + ux * len * u - uy * w, y + uy * len * u + ux * w, Math.max(0.8, (1 - u) * r * 0.5)); g.fill();
  }
  sphere(g, x, y, Math.max(2.5, r), body, t, -ux, -uy);
}

// ---------- the real ones, on the GPU canvas ----------
function realSun(g, x, y, r, t, kind) {
  const one = (px, py, pr, k, seed) => g.glWorld({ x: px, y: py, r: pr, kind: starKind(k), seed, col: SUNS[k] ?? SUNS.yellow, lx: 0, ly: 0 });
  if (kind !== 'twin') { one(x, y, r * (kind === 'hole' ? HOLE_SIZE : 1), kind, 0); return; }
  const a = t * 0.25, c = Math.cos(a) * r, s = Math.sin(a) * r;   // two suns round each other, the lower one in front
  const two = [[x + c * 0.62, y + s * 0.62, r * 0.75, 'yellow', 0], [x - c * 0.95, y - s * 0.95, r * 0.5, 'red', 1]];
  if (two[0][1] > two[1][1]) two.reverse(); for (const o of two) one(...o);
}
export function beltRock(g, sx, sy, r, x, y, seed, of = BELT_LOOK.stone) { const l = Math.hypot(x, y) || 1; g.glRock({ x: sx, y: sy, r, seed: H(seed), a: of.a, b: of.b, n: of.n, lx: -x / l, ly: -y / l }); }
// its core (a broken one in four), a gas tail straight away from the star and a dust tail that stays behind on its way (bx, by); an asteroid has no gas and little dust
const WHOLE = [[0, 0, 1]], BROKEN = [[0.5, -1.2, 0.25], [-0.9, 1.15, 0.42], [1.35, 0.5, 0.5], [0, 0, 0.8]];
function realComet(g, x, y, r, t, ux, uy, bx, by, len, of) {
  const rgb = (c) => c.map((v) => v * 255), GAS = rgb(of.gas), DUSTY = rgb(of.dust), parts = of === COMET_LOOK.twin ? BROKEN : WHOLE;
  for (let i = 0; i < 460; i++) {
    const strong = Math.min(1.3, of.tail[1 - i % 2] * (i % 2 ? 1 : 1.25)); if (strong < 0.05) continue;
    const gas = i % 2, s = (H(i * 1.7) + t * (gas ? 0.09 : 0.045)) % 1, l = len * s * (gas ? 1 : 0.75), side = (H(i * 2.9) + H(i * 4.3) - 1) * (r * 0.8 + len * s * (gas ? 0.05 : 0.12)), bend = gas ? 0 : len * 0.5 * s * s;
    g.glGlow(x + ux * l - uy * side + bx * bend, y + uy * l + ux * side + by * bend, Math.max(1.2, r * 0.13 * (1 - s) + len * 0.0045 * (0.5 + s)), gas ? GAS : DUSTY, 0.75 * strong * Math.pow(1 - s, 1.3));
  }
  for (let i = 0; i < 40; i++) { const a = H(i * 5.1) * TAU, d = r * (0.9 + H(i * 3.3) * 1.1); g.glGlow(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.3, GAS, 0.3 * Math.min(1, of.tail[0])); }   // gas round it
  for (const [px, py, k] of parts) g.glRock({ x: x + px * r, y: y + py * r, r: r * k, seed: 0.37 + k * 0.21, a: of.a, b: of.b, n: of.n, lx: -ux, ly: -uy });
}
// the belt's smaller rocks, where the rules have none: only to look at. Fixed spots that turn with their band and leave its gaps free
// a spot beside one of the rocks of a belt of another shape, so the small stuff follows it; far: how far off
function beside(sys, i, far) { const l = sys.rocks, n = l.findIndex((r) => !r.belt), o = l[Math.floor(H(i * 4.7 + 9) * n)]?.belt; if (!o) return null; const d = o.d + (H(i * 6.1) + H(i * 8.9) - 1) * 210 * far * sys.k; return { b: o.b, a: o.a + (H(i * 3.9) - 0.5) * 360 * far * sys.k / o.d, d }; }
const RUBBLE = 900;
let rubble = null;
export function rubbleFor(sys) {
  if (rubble?.sys === sys) return rubble;
  const pts = [], n = Math.round(RUBBLE * beltLook(sys).more[0]);
  for (let i = 0; i < n; i++) {
    if (sys.shape) { const o = beside(sys, i, 1); if (o) pts.push({ b: o.b, a: o.a, d: o.d, r: (i % 3 ? 8 + H(i * 2.3) * 12 : 20 + H(i * 2.3) * 26) * sys.k, seed: i }); continue; }
    const b = i % 2, band = sys.bands[b], a = H(i * 4.7 + 9) * TAU, u = H(i * 6.1) + H(i * 8.9) - 1;
    if (band.gaps.some((q) => Math.abs(((a - q + Math.PI * 3) % TAU) - Math.PI) < band.gapHalf)) continue;
    pts.push({ b, a, d: band.d + u * 210 * sys.k, r: (i % 3 ? 8 + H(i * 2.3) * 12 : 20 + H(i * 2.3) * 26) * sys.k, seed: i });
  }
  return (rubble = { sys, pts });
}

// the belt's dust: fixed spots that turn with their band, a little faster than its rocks
const DUST = 1400;
let dust = null;
function dustFor(sys) {
  if (dust?.sys === sys) return dust;
  const pts = [], n = Math.round(DUST * Math.min(2, beltLook(sys).more[1]));
  for (let i = 0; i < n; i++) {
    if (sys.shape) { const o = beside(sys, i, 1.6); if (o) pts.push({ b: o.b, a: o.a, d: o.d, z: H(i * 7.7) }); continue; }
    const b = i % 2, band = sys.bands[b];
    pts.push({ b, a: H(i * 3.1) * TAU, d: band.d + (H(i * 5.3) - 0.5) * 300 * sys.k, z: H(i * 7.7) });
  }
  return (dust = { sys, pts });
}

export function drawSystem(g, game, v) {
  const sys = game.sys;
  if (!sys) return;
  const { S, z, T, t, W, H: Hh } = v;
  const on = (sx, sy, m) => sx > -m && sy > -m && sx < W + m && sy < Hh + m;
  const [ox, oy] = S(0, 0);
  const real = !!g.glWorldsOn?.();
  // orbits: faint dotted rings round the sun (moons round their planet)
  sys.update(T);
  g.fillStyle = 'rgba(159,176,212,0.2)';
  g.beginPath();
  for (const o of sys.bodies) {
    if (o.kind !== 'planet') continue;
    const rr = o.orb * z, n = Math.max(24, Math.min(360, Math.round(TAU * rr / 18)));
    for (let k = 0; k < n; k++) { const a = k / n * TAU, sx = ox + Math.cos(a) * rr, sy = oy + Math.sin(a) * rr; if (on(sx, sy, 4)) dotP(g, sx, sy, 1.1); }
  }
  g.fill();
  // the belt's dust
  const d = dustFor(sys), made = beltLook(sys);
  g.fillStyle = made === BELT_LOOK.stone ? 'rgba(190,170,130,0.5)' : rgba(made.haze.map((c) => 30 + c * 200), 0.5);
  g.beginPath();
  const dr = real ? Math.max(0.6, Math.min(2, 9 * z)) : Math.max(0.6, 14 * z);
  for (const p of d.pts) {
    const a = p.a + sys.bandTurn(p.b, T) + t * 0.004 * (1 - p.z * 0.5);
    const [sx, sy] = S(Math.cos(a) * p.d, Math.sin(a) * p.d);
    if (on(sx, sy, 4)) dotP(g, sx, sy, dr * (0.7 + p.z * 0.8));
  }
  g.fill();
  if (real) {   // the rubble between its rocks: far out plain dots, all of them one fill
    g.fillStyle = rgba(made.b.map((c) => c * 200), 0.8); g.beginPath();
    for (const p of rubbleFor(sys).pts) {
      const a = p.a + sys.bandTurn(p.b, T), x = Math.cos(a) * p.d, y = Math.sin(a) * p.d, [sx, sy] = S(x, y), r = p.r * z;
      if (!on(sx, sy, r + 4)) continue;
      if (r > 2) beltRock(g, sx, sy, r, x, y, p.seed, made); else dotP(g, sx, sy, Math.max(0.6, r));
    }
    g.fill();
  }
  // the sun
  // a nebula (a galaxy system's plan): faint lilac and rose dots over the room
  if (sys.plan?.cloud?.length) for (const [u, v, w2] of sys.plan.cloud) { const [sx, sy] = S(u * sys.R * 0.92, v * sys.R * 0.92); if (!on(sx, sy, 60)) continue;
    g.fillStyle = rgba(w2 > 0.5 ? LOOK.lilac : LOOK.rose, 0.08 + 0.06 * Math.sin(t * 0.5 + u * 9)); g.beginPath(); dotP(g, sx, sy, Math.max(2, 260 * z * (0.5 + w2))); g.fill(); }
  if (on(ox, oy, sys.sun.r * z * 12)) (real ? realSun : drawSun)(g, ox, oy, sys.sun.r * z, t, sys.sun.kind);
  // which way the comet flies: its dust stays behind
  let back = [0, 0];
  if (real) { const c = { ...sys.at(sys.comet) }; sys.update(T + 4); const n = sys.at(sys.comet), l = Math.hypot(n.x - c.x, n.y - c.y) || 1; back = [(c.x - n.x) / l, (c.y - n.y) / l]; sys.update(T); }
  // planets, moons, the comet
  let nth = 0;
  sys.bodies.forEach((o, i) => {
    const p = sys.at(i), [sx, sy] = S(p.x, p.y), r = o.r * z;
    if (o.kind === 'planet') nth++;
    if (!on(sx, sy, r * 2.5 + 40 + (o.kind === 'comet' ? 900 : 0))) return;
    const l = Math.hypot(p.x, p.y) || 1, lx = -p.x / l, ly = -p.y / l;
    if (o.kind === 'comet' && real) { realComet(g, sx, sy, Math.max(3, r * 1.3), t, -lx, -ly, ...back, Math.max(24, Math.min(900, 9e6 / l) * z), cometLook(sys)); return; }
    if (o.kind === 'comet') { drawComet(g, sx, sy, Math.max(3, r), t, -lx, -ly, Math.max(24, Math.min(900, 9e6 / l) * z), cometLook(sys)); return; }
    const [kind, col] = WORLD[o.look] ?? WORLD.ink;
    if (real) g.glWorld({ x: sx, y: sy, r: Math.max(o.kind === 'moon' ? 1.6 : 2.4, r), kind: KINDS[kind], seed: o.kind === 'moon' ? moonSeed(o.orb / sys.k) : planetSeed(nth, o.r / sys.k), ring: o.ringed, col, lx, ly });
    else drawPlanet(g, sx, sy, Math.max(o.kind === 'moon' ? 1.6 : 2.4, r), t + i, o.look, lx, ly, { ringed: o.ringed });
    if (o.kind === 'planet' && r > 10) {
      g.font = `500 ${Math.max(11, Math.min(16, r * 0.3))}px Fredoka, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = rgba(LOOK.ink, 0.75); g.fillText(o.name, sx, sy - r - 14);
    }
  });
}

// the minimap's star system: the sun, the belt as a faint ring, planets as dots of their colour
//   X(x), Y(y): world to minimap pixels; s: minimap px per world unit; k: device pixels per css px
export function drawSystemMini(c, game, X, Y, s, k) {
  const sys = game.sys;
  if (!sys) return;
  const dot = (x, y, rad, col, a = 1) => { c.globalAlpha = a; c.fillStyle = rgba(col); c.beginPath(); c.arc(x, y, rad * k, 0, TAU); c.fill(); };
  const made = beltLook(sys), ring = made === BELT_LOOK.stone ? [190, 170, 130] : made.haze.map((c) => 60 + c * 180), rr = sys.belt.mid * s * k, n = Math.max(24, Math.round(rr / k * 1.2));
  if (sys.shape) for (let i = 0, l = sys.rocks, step = Math.max(1, Math.round(sys.rocks.length / 110)); i < l.length; i += step) { const o = l[i].belt; if (!o) break; const a = o.a + sys.bandTurn(o.b, game.T); dot(X(Math.cos(a) * o.d), Y(Math.sin(a) * o.d), 0.55, ring, 0.7); }
  else for (let i = 0; i < n; i++) { const a = i / n * TAU; dot(X(0) + Math.cos(a) * rr, Y(0) + Math.sin(a) * rr, 0.6, ring, 0.6); }
  const sc = sys.sun.kind === 'hole' ? hex(C['mood-lilac']) : sunColour(sys.sun.kind);
  c.shadowColor = rgba(sc); c.shadowBlur = 6 * k;
  dot(X(0), Y(0), Math.max(2.4, sys.sun.r * s), sys.sun.kind === 'hole' ? [1, 1, 3] : sc, 1);
  c.shadowBlur = 0;
  sys.bodies.forEach((o, i) => {
    if (o.kind === 'moon') return;
    const p = sys.at(i);
    dot(X(p.x), Y(p.y), o.kind === 'comet' ? 0.9 : Math.max(1.2, o.r * s), LOOK[o.look] ?? LOOK.ink, 0.9);
  });
  c.globalAlpha = 1;
}
