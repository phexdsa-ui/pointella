// Last Man Standing: drawing what teams build in the chill world (build.js) in
// Pointella dots: a structure is a lit disc in its team's colour with a mood dot
// for its kind and a ring of dots; a site is a dotted outline that waits for its
// convoy; convoys and drones are small dot ships with a trail; a turret firing
// at a monster sends a line of dots. And the build bar's HTML.
//
//   drawStructs(ctx, g, v)    v: { S(x, y) -> [sx, sy], z, t, W, H, team }   (under the fleets)
//                             v.me: the seat looking on: what its team's worn structures need stands under them (docs/lms/own-things.md),
//                             and v.signs gets each sign's place { sid, x, y, w, h } (view.signs, a tap opens its page)
//   drawHaulers(ctx, g, v)    (over the fleets)
//   drawPirates(ctx, g, v)    pirates: rose dot raiders with a health ring, their fire
//   buildPills(p, bank)       the build bar: one pill a kind, with its cost
//   reachOf(kind)             { r, word } the area a kind acts on (turret, bastion: fire; drill: mining), or null
//   drawPlan(ctx, g, v, plan) while placing (the build ring): the picked kind's range round its spot, your team's
//                             others of that kind with theirs (dimmer), a drill's deposit; plan { kind, x, y, team, bad, dep }
//   KIND_COLOUR[kind]

import { BRAND } from '../../ui/brand.js';
import { TEAMS } from './rules.js';
import { STRUCT, STRUCT_IDS, kOf, worn } from './build.js';
import { RES_COLOUR } from './eco-view.js';
import { ti, drawIcon } from '../../ui/icons.js';
import { res } from './words.js';
import { drawBuildModel, drawRimShip } from './looks.js';
import { dotP, TAU } from '../../src/core/paint2d.js';
import { t as txt } from '../../ui/text.js';

const C = BRAND.color;
export const KIND_COLOUR = Object.freeze({ station: C['mood-sky'], solar: C['mood-amber'], reactor: C['mood-coral'], turret: C['mood-rose'] ?? C['mood-coral'], drill: C['mood-amber'], portal: C['mood-lilac'], shipyard: C['mood-mint'], anchor: C['mood-sky'], gateway: C['mood-lilac'], forge: C['mood-rose'] ?? C['mood-coral'], beacon: C['mood-amber'], bastion: C['mood-mint'], network: C.dot, rig: C['mood-amber'], dock: C['mood-sky'], grid: C['mood-rose'] ?? C['mood-coral'] });
// how worn a structure is: the colour of its ring (docs/lms/own-things.md; Phex: "need to be clearly visualised")
export const WORN_COLOUR = Object.freeze({ fine: C['mood-mint'], half: C['mood-amber'], save: C['mood-coral'], rep: C['mood-sky'] });
const RING = 36, SHOW = 0.97;   // dots round it; the ring shows from this much health down (choice)
function drawWorn(g, s, x, y, r, t, flat = true) {
  const K = kOf(s), k = Math.max(0, Math.min(1, s.hp / K.hp)), w = s.rep > 0 ? 'rep' : worn(s), col = WORN_COLOUR[w], rr = r * 1.25, d = Math.max(0.9, r * 0.05);
  if (w === 'half' || w === 'save') {   // dimmer, and sparks that fly off it
    if (flat) { g.globalAlpha = w === 'save' ? 0.5 : 0.35; g.fillStyle = C['night-900']; g.beginPath(); dotP(g, x, y, r * 1.02); g.fill(); }
    const n = w === 'save' ? 10 : 3;
    for (let i = 0; i < n; i++) { const u = (t * 0.45 + i * 0.618) % 1, a = i * 2.4 + Math.floor(t * 0.45 + i * 0.618) * 1.7, q = r * (0.2 + u * 0.95); g.globalAlpha = (1 - u) * 0.95; g.fillStyle = i % 3 === 0 ? C.ink : i % 3 === 1 ? C['mood-amber'] : C['mood-coral']; g.beginPath(); dotP(g, x + Math.cos(a) * q, y + Math.sin(a) * q - u * r * 0.25, Math.max(0.8, r * 0.05 * (1 - u * 0.5))); g.fill(); }
  }
  const on = Math.max(1, Math.round(RING * k)), blink = w === 'save' ? 0.45 + 0.55 * (Math.sin(t * 7) > -0.2 ? 1 : 0) : 1;
  for (let i = 0; i < RING; i++) { const a = -Math.PI / 2 + i / RING * TAU; g.globalAlpha = i < on ? blink : 0.3; g.fillStyle = i < on ? col : C['ink-muted']; g.beginPath(); dotP(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr, i < on ? d : d * 0.6); g.fill(); }
  if (w === 'rep') for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + t * 2.2 - i * 0.13; g.globalAlpha = 1 - i * 0.18; g.fillStyle = C.ink; g.beginPath(); dotP(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr, d * (1.3 - i * 0.12)); g.fill(); }
  g.globalAlpha = 1;
  return w;
}
// its icon as a picture: the map's dots are drawn on the GPU under this canvas, the sign stands on it
const signIcons = new Map();
function signIcon(key) {
  let c = signIcons.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = 54; drawIcon(c.getContext('2d'), key, 27, 27, 48, 0); signIcons.set(key, c); }
  return c;
}
// the sign under it: an icon and a few words, in the ring's colour
function drawSign(g, s, x, y, r, t, w, mine, take, signs) {
  if (w === 'fine' || r < (w === 'save' ? 9 : 14)) return;
  const word = w === 'rep' ? `0:${String(Math.ceil(s.rep)).padStart(2, '0')}` : w === 'half' ? txt('Half speed') : take ? txt('Save it, keep it') : mine ? txt('Repair it') : txt('Save it');
  g.font = `600 12px ${BRAND.font.text}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const wd = g.measureText(word).width + 37, h = 24, x0 = x - wd / 2, y0 = y + r * 1.25 + 8;
  g.globalAlpha = 0.92; g.fillStyle = C['night-800'] ?? C['night-900']; g.beginPath(); g.roundRect(x0, y0, wd, h, h / 2); g.fill();
  g.globalAlpha = 1; g.strokeStyle = WORN_COLOUR[w]; g.lineWidth = 1.5; g.stroke();
  g.drawImage(signIcon(w === 'save' ? 'alert' : 'repair'), x0 + 7, y0 + 3, 18, 18);
  g.fillStyle = C.ink; g.fillText(word, x0 + 27, y0 + h / 2 + 0.5);
  signs?.push({ sid: s.id, x: x0, y: y0, w: wd, h });
}
// over the system in 3D (view.js overlay): the same ring and sign on the spot; v.zAt(x, y): pixels a unit there
export function drawNeeds(g, game, v) {
  const me = game.P(v.me);
  for (const s of game.structs ?? []) {
    if (!s.built || !(s.hp < kOf(s).hp * SHOW || s.rep > 0) || v.hidden(s.x, s.y)) continue;
    const [x, y] = v.S(s.x, s.y), r = kOf(s).r * v.zAt(s.x, s.y); if (r < 5 || x < -60 || y < -60 || x > v.W + 60 || y > v.H + 60) continue;
    const w = drawWorn(g, s, x, y, r, v.t, false);
    if (me?.team === s.team) drawSign(g, s, x, y, r, v.t, w, s.owner === v.me, !!game.bld?.canTake?.(v.me, s), v.signs);
  }
}
const teamCol = (t) => TEAMS[t]?.color ?? C.dot;

// which way a building looks: station and dock turn slowly, a turret and a grid to what they last shot at, the others
// stand still, their fronts towards you
const FACE = { drill: 0.5, turret: -0.6, grid: 0.6, reactor: 0.4, network: 0.3, forge: 0.5, beacon: 0.5, anchor: 0.3 }, aims = new Map();
export function faceOf(s, game, t) {
  if (s.kind === 'station' || s.kind === 'dock') return t * 0.12;
  if (s.kind === 'turret' || s.kind === 'grid') {
    const m = s.shot != null ? game.M?.(s.shot) : s.shotP != null ? game.pir?.p(s.shotP) : null;
    if (m) aims.set(s.id, Math.atan2(m.y - s.y, m.x - s.x));
    return aims.get(s.id) ?? FACE[s.kind];
  }
  return FACE[s.kind] ?? 1.2;
}
export function drawStructs(g, game, v) {
  const { S, z, t, W, H } = v, me = v.me != null ? game.P?.(v.me) : null;
  // the core's ruins (ancients.js): broken rings of grey dots, a dim mark of what they were; gone once a team works on one
  for (const ru of game.ruins ?? []) {
    if ((game.structs ?? []).some((s) => s.kind === ru.kind && s.x === ru.x && s.y === ru.y)) continue;
    const K = STRUCT[ru.kind], [x, y] = S(ru.x, ru.y), r = Math.max(6, K.r * z);
    if (x < -r - 40 || y < -r - 40 || x > W + r + 40 || y > H + r + 40) continue;
    for (let i = 0; i < 28; i++) { if (i % 7 === 3 || i % 11 === 5) continue; const a = i / 28 * TAU, rr = r * (1 + 0.08 * Math.sin(i * 2.3));
      g.fillStyle = 'rgba(159,176,212,0.5)'; g.beginPath(); dotP(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr, Math.max(1, r * 0.06)); g.fill(); }
    g.fillStyle = KIND_COLOUR[ru.kind]; g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 1.5); g.beginPath(); dotP(g, x, y, Math.max(2, r * 0.22)); g.fill(); g.globalAlpha = 1;
  }
  // a suppression network's cage (docs/lms/planets.md): a turning ring of blue dots round its planet, sparks along
  // the link to the pylons; dark (no power): dim and still
  for (const s of game.structs ?? []) {
    if (s.kind !== 'network' || !s.built || s.on == null || !game.sys) continue;
    const o = game.sys.bodies[s.on], q = game.sys.at(s.on), [px, py] = S(q.x, q.y), [x, y] = S(s.x, s.y), rr = Math.max(10, o.r * z * 1.25), n = 36, lit = !s.dark;
    g.fillStyle = lit ? C.dot : C['ink-muted'];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + (lit ? t * 0.4 : 0); g.globalAlpha = lit ? 0.5 + 0.5 * Math.max(0, Math.sin(a * 3 - t * 4)) : 0.35; g.beginPath(); dotP(g, px + Math.cos(a) * rr, py + Math.sin(a) * rr, Math.max(1, rr * 0.025)); g.fill(); }
    if (lit) for (let i = 0; i < 5; i++) { const k = (t * 1.5 + i / 5) % 1; g.globalAlpha = 0.8; g.beginPath(); dotP(g, x + (px - x) * k, y + (py - y) * k, Math.max(1, 3 * z)); g.fill(); }
    g.globalAlpha = 1;
  }
  for (const s of game.structs ?? []) {
    const K = kOf(s), [x, y] = S(s.x, s.y), r = Math.max(5, K.r * z);
    if (x < -r - 40 || y < -r - 40 || x > W + r + 40 || y > H + r + 40) continue;
    const kc = KIND_COLOUR[s.kind], tc = teamCol(s.team);
    if (!s.built) {   // a site: a dotted outline, its dots chasing round while the convoy comes
      const n = 20;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + t * 0.6, on = (i + Math.floor(t * 6)) % 4 === 0;
        g.fillStyle = on ? kc : 'rgba(159,176,212,0.45)';
        g.beginPath(); dotP(g, x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(1, r * 0.07)); g.fill();
      }
      g.fillStyle = kc; g.globalAlpha = 0.5; g.beginPath(); dotP(g, x, y, Math.max(1.5, r * 0.18)); g.fill(); g.globalAlpha = 1;
      if (s.fixAt != null && K.fix) {   // an ancient one under repair: how far, as dots in the team's colour
        const m = 24, done = Math.max(0, Math.min(1, 1 - (s.fixAt - game.T) / K.fix));
        for (let i = 0; i < Math.round(m * done); i++) { const a = -Math.PI / 2 + i / m * TAU; g.fillStyle = tc; g.beginPath(); dotP(g, x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, Math.max(1, r * 0.06)); g.fill(); }
      }
      continue;
    }
    const model = r >= 9 && drawBuildModel(g, s.kind, x, y, r, tc, faceOf(s, game, t), !(s.hp < K.hp * SHOW));   // in 3D (docs/lms/model-ships.md)
    if (!model) {   // no model yet, or far out: a lit disc in the team's colour, a ring of kind-coloured dots, a mood dot in the middle
    const q = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    q.addColorStop(0, tc); q.addColorStop(1, 'rgba(10,14,30,0.9)');
    g.fillStyle = q; g.beginPath(); dotP(g, x, y, r * 0.72); g.fill();
    const n = s.kind === 'portal' ? 24 : 14, spin = s.kind === 'portal' ? t * 1.4 : s.kind === 'solar' ? t * 0.3 : 0;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + spin;
      g.fillStyle = kc; g.beginPath(); dotP(g, x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(1, r * (s.kind === 'portal' ? 0.05 : 0.08))); g.fill();
    }
    g.fillStyle = kc; g.beginPath(); dotP(g, x, y, Math.max(1.5, r * 0.2)); g.fill();
    }
    if (s.kind === 'drill' && s.store > 0) {   // what it dug, as an arc of dots
      const m = 10;
      for (let i = 0; i < m * Math.min(1, s.store / K.store); i++) { const a = -Math.PI / 2 + i / m * Math.PI; g.fillStyle = RES_COLOUR.ore; g.beginPath(); dotP(g, x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3, Math.max(1, r * 0.06)); g.fill(); }
    }
    if ((s.kind === 'turret' || s.kind === 'bastion' || s.kind === 'grid') && s.shot != null) {   // firing at a monster: a line of dots
      const m = game.M?.(s.shot);
      if (m?.alive && Math.hypot(m.x - s.x, m.y - s.y) < K.range) {
        const [mx, my] = S(m.x, m.y);
        for (let i = 0; i < 6; i++) { const k = (t * 2 + i / 6) % 1; g.fillStyle = kc; g.beginPath(); dotP(g, x + (mx - x) * k, y + (my - y) * k, Math.max(1, 5 * z)); g.fill(); }
      }
      s.shot = null;
    }
    if ((s.kind === 'turret' || s.kind === 'bastion' || s.kind === 'grid') && s.shotP != null) {   // firing at a pirate
      const p = game.pir?.p(s.shotP);
      if (p) { const [px, py] = S(p.x, p.y); for (let i = 0; i < 6; i++) { const k = (t * 2.5 + i / 6) % 1; g.fillStyle = kc; g.beginPath(); dotP(g, x + (px - x) * k, y + (py - y) * k, Math.max(1, 5 * z)); g.fill(); } }
      s.shotP = null;
    }
    if (s.hp < K.hp * SHOW || s.rep > 0) {   // worn or hurt: what is left as a ring of dots, and what it needs
      const w = drawWorn(g, s, x, y, r, t);
      if (me && me.team === s.team) drawSign(g, s, x, y, r, t, w, s.owner === me.id, !!game.bld?.canTake?.(me.id, s), v.signs);
    }
    const lv = s.lv ?? 1, nl = s.up ?? lv;
    if (s.built && nl > 1) {   // its level: amber dots over it (levels.md), the one on its way blinking
      const d = Math.max(1.5, r * 0.09), y0 = y - r * 1.45;
      for (let i = 0; i < nl; i++) { g.globalAlpha = i < lv ? 1 : 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 6)); g.fillStyle = C['mood-amber']; g.beginPath(); dotP(g, x + (i - (nl - 1) / 2) * d * 3, y0, d); g.fill(); }
      g.globalAlpha = 1;
    }
  }
}

export function drawHaulers(g, game, v) {
  const { S, z, t } = v;
  for (const h of game.haulers ?? []) {
    const [x, y] = S(h.x, h.y), hx = h.hx ?? 1, hy = h.hy ?? 0, col = h.kind === 'convoy' ? teamCol(h.team) : RES_COLOUR[Object.keys(h.load)[0]] ?? RES_COLOUR.ore;
    const ships = h.kind === 'convoy' ? 3 : 1, s = Math.max(2, 16 * z);
    if (h.kind === 'convoy' && z > 0.2) {   // three haulers in 3D, one behind the other (choice: their size)
      const half = Math.max(8, 30 * z), dir = Math.atan2(hy, hx); let there = true;
      for (let k = 2; k >= 0; k--) there = there && drawRimShip(g, 'hauler', x - hx * half * 2.4 * (k - 1), y - hy * half * 2.4 * (k - 1) * 0.85, half, col, dir);
      if (there) continue;
    }
    for (let k = 0; k < ships; k++) {
      const ox = x - hx * s * 1.6 * k + -hy * s * (k - 1) * 0.8, oy = y - hy * s * 1.6 * k + hx * s * (k - 1) * 0.8;
      for (let i = 1; i < 4; i++) { g.fillStyle = `rgba(159,176,212,${0.35 - i * 0.08})`; g.beginPath(); dotP(g, ox - hx * s * i * 0.9, oy - hy * s * i * 0.9, Math.max(0.8, s * 0.18)); g.fill(); }
      g.fillStyle = col; g.beginPath(); dotP(g, ox, oy, Math.max(1.2, s * 0.42)); g.fill();
    }
    if (h.kind === 'convoy') { g.fillStyle = C['mood-amber']; g.beginPath(); dotP(g, x + Math.sin(t * 5) * 0.5, y, Math.max(1, s * 0.2)); g.fill(); }
  }
}

// pirates: a small wedge of rose dots with a dark core, a health ring, dots of fire at their prey
export function drawPirates(g, game, v) {
  const { S, z, t } = v, rose = C['mood-rose'];
  for (const p of game.pirates ?? []) {
    const [x, y] = S(p.x, p.y), s = Math.max(3, 30 * z), hx = p.hx ?? 1, hy = p.hy ?? 0;
    const pts = [[1.2, 0], [-0.6, 0.7], [-0.6, -0.7], [-0.1, 0.35], [-0.1, -0.35], [0.5, 0]];
    const half = Math.max(11, 45 * z), model = z > 0.2 && drawRimShip(g, 'raider', x, y, half, rose, Math.atan2(hy, hx)), ring = model ? Math.max(s * 1.5, half * 1.2) : s * 1.5;
    if (!model) for (const [a, b] of pts) { g.fillStyle = rose; g.beginPath(); dotP(g, x + (hx * a - hy * b) * s, y + (hy * a + hx * b) * s, Math.max(1, s * 0.2)); g.fill(); }
    if (!model) { g.fillStyle = '#05070f'; g.beginPath(); dotP(g, x, y, Math.max(0.8, s * 0.16)); g.fill(); }
    if (p.flee) { for (let i = 1; i < 4; i++) { g.fillStyle = `rgba(255,79,163,${0.4 - i * 0.1})`; g.beginPath(); dotP(g, x - hx * s * (1 + i * 0.6), y - hy * s * (1 + i * 0.6), Math.max(0.8, s * 0.12)); g.fill(); } }
    const m = 10, left = Math.max(0, p.hp / 40);
    for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + i / m * TAU; g.fillStyle = i / m < left ? 'rgba(255,79,163,0.85)' : 'rgba(159,176,212,0.25)'; g.beginPath(); dotP(g, x + Math.cos(a) * ring, y + Math.sin(a) * ring, Math.max(0.8, s * 0.08)); g.fill(); }
    if (p.firing != null) {
      const o = game.haulers.find((h) => h.id === p.firing) ?? game.structs.find((q) => q.id === p.firing);
      if (o) { const [ox, oy] = S(o.x, o.y); for (let i = 0; i < 4; i++) { const k = (t * 3 + i / 4) % 1; g.fillStyle = rose; g.beginPath(); dotP(g, x + (ox - x) * k, y + (oy - y) * k, Math.max(1, 4 * z)); g.fill(); } }
    }
  }
}

// the range of effect a kind has (Phex: "when placing mines and turrets alike, its necessary to see their range of
// effect"): guns fire within range (monsters and pirates alike, pirates.js uses the same numbers), a drill takes
// the nearest ore, ice or gas deposit within near
export function reachOf(kind) {
  const K = STRUCT[kind];
  if (!K) return null;
  if (K.range) return { r: K.range, word: txt('fire range') };
  if (kind === 'drill') return { r: K.near, word: txt('mining reach') };
  return null;
}
// a range as dots: a faint disc for the area, a ring of dots on its edge spaced by screen pixels, so it reads the
// same at every zoom (choice: no lines, as everywhere in the game)
function rangeDots(g, x, y, rr, col, a, spin, fill) {
  if (fill) { g.globalAlpha = fill; g.fillStyle = col; g.beginPath(); dotP(g, x, y, rr); g.fill(); }
  const n = Math.max(16, Math.min(360, Math.round(TAU * rr / 11)));
  g.globalAlpha = a; g.fillStyle = col; g.beginPath();
  for (let i = 0; i < n; i++) { const q = i / n * TAU + spin; dotP(g, x + Math.cos(q) * rr, y + Math.sin(q) * rr, i % 4 === 0 ? 2.2 : 1.5); }
  g.fill(); g.globalAlpha = 1;
}
export function drawPlan(g, game, v, plan) {
  const reach = plan && reachOf(plan.kind);
  if (!reach) return false;
  const { S, z, t } = v, kc = KIND_COLOUR[plan.kind], bad = C['mood-coral'];
  if (v.lens) {   // in 3D: the same rings on the floor
    for (const s of game.structs ?? []) if (s.kind === plan.kind && s.team === plan.team) v.lens.ring(s.x, s.y, reach.r, kc, { step: 11, size: 1.5, a: 0.3, spin: -t * 0.05 });
    const col = plan.bad ? bad : kc; v.lens.ring(plan.x, plan.y, reach.r, col, { step: 9, size: 1.9, a: 1, spin: t * 0.08 });
    if (plan.dep) { v.lens.ring(plan.dep.x, plan.dep.y, 70, col, { step: 12, size: 1.8, spin: -t * 0.8 }); v.lens.line(plan.x, plan.y, plan.dep.x, plan.dep.y, col, { a: 0.7 }); }
    return true;
  }
  // your team's others of this kind, with their ranges, dimmer: how the new one covers next to them
  for (const s of game.structs ?? []) {
    if (s.kind !== plan.kind || s.team !== plan.team) continue;
    const [x, y] = S(s.x, s.y);
    rangeDots(g, x, y, reach.r * z, kc, 0.3, -t * 0.05, 0);
  }
  const [x, y] = S(plan.x, plan.y), col = plan.bad ? bad : kc;
  rangeDots(g, x, y, reach.r * z, col, 0.85, t * 0.08, 0.07);
  if (plan.dep) {   // the deposit this drill would take: a ring of dots round it, a line of dots to it
    const [dx, dy] = S(plan.dep.x, plan.dep.y), dr = Math.max(8, 70 * z), m = 16;
    g.fillStyle = col;
    for (let i = 0; i < m; i++) { const q = i / m * TAU - t * 0.8; g.globalAlpha = 0.5 + 0.4 * (i % 4 === 0); g.beginPath(); dotP(g, dx + Math.cos(q) * dr, dy + Math.sin(q) * dr, 1.8); g.fill(); }
    const l = Math.hypot(dx - x, dy - y), k = Math.floor(l / 10);
    g.globalAlpha = 0.6;
    for (let i = 1; i < k; i++) { g.beginPath(); dotP(g, x + (dx - x) * i / k, y + (dy - y) * i / k, 1.2); g.fill(); }
    g.globalAlpha = 1;
  }
  return true;
}

const costText = (c) => Object.entries(c).map(([k, n]) => res(k, n)).join(' ');
// gate: the system's gate (g.gate): a kind that needs one shows only there
export function buildPills(p, bank, gate = null, ruins = []) {
  return STRUCT_IDS.filter((k) => !STRUCT[k].planet && (!STRUCT[k].gate || STRUCT[k].gate === gate) && (!STRUCT[k].ruin || ruins.some((r) => r.kind === k))).map((k) => {
    const K = STRUCT[k], from = K.one ? bank : p, can = Object.entries(K.cost).every(([r, n]) => (from[r] ?? 0) >= n);
    return `<button class="pt-chip bk${can ? '' : ' short'}" data-kind="${k}" title="${K.name}: ${K.about}${K.one ? txt(' (the team bank pays)') : ''}">${ti(`st-${k}`)} ${K.name} <small>${costText(K.cost)}</small></button>`;
  }).join('');
}
