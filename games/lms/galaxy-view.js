// Last Man Standing: the galaxy view (step 1 of the chill galaxy, docs/lms/galaxy.md). It takes the
// map's place under the game's own HUD (Phex: "we want a consistant HUD just switch buttons"): the four
// arms as dots, the zones' walls as rings of dots, lanes as rows of dots, your home lit in your team's
// colour. Drag to look round, pinch or wheel to zoom, tap a system: its name and what it is show beside
// it on the map, no card. The HUD's buttons (ui.js) call home(), whole(), showRoute() and the visit.
//
//   const gv = createGalaxyView(host, gal, { team, before, onPick })
//   gv.open(id?)  gv.close()  gv.pick(id)  gv.goHome()  gv.whole()  gv.showRoute()  gv.at(id) -> [x, y]  gv.isOpen  gv.cam
//   online (step 2): gv.setTeam(t) your arm's home, gv.setHere(id) the system you are in ("You" is there, the
//   lanes count from there), gv.setPeople([[id, n], ...]) where people are: a mint ring of dots and the number,
//   gv.setOpened(set) the walls open for your team: drawn in mint (null: none shown as open)
//   gv.setKnown(set) discovery: only the systems your team has found show what they are (null: all, offline)

import { BRAND } from '../../ui/brand.js';
import { BARRIERS, ZONES, STARS, LAYOUTS, SPECIALS, armAngle, ARMS } from './galaxy.js';
import { TEAMS } from './rules.js';
import { dangerOf } from './zones.js';
import { gateOf, WALLS } from './walls.js';
import { ruinsOf } from './ancients.js';
import { STRUCT } from './build.js';

const C = BRAND.color, TAU = Math.PI * 2;
// the stars keep their own colours (game world, not UI)
export const STAR_COLOUR = { yellow: C['mood-amber'], red: C['mood-coral'], blue: C['mood-sky'], twin: C['dot-soft'], pulsar: C['mood-lilac'], hole: C['mood-rose'] };
const MAX_Z = 20;   // close enough to see a system's planets and moons
const WALL_COLOUR = { veil: C['mood-sky'], warden: C['mood-amber'], rift: C['mood-lilac'] };
const ZONE_NAME = Object.fromEntries(ZONES.map((z) => [z.id, z.name]));

export function createGalaxyView(host, gal, { team: team0 = 0, before = null, onPick } = {}) {
  let team = team0;
  const el = document.createElement('div'); el.id = 'galaxy'; el.hidden = true;
  el.innerHTML = '<canvas></canvas>';
  host.insertBefore(el, before);   // before the HUD, so the HUD stays on top
  const cv = el.querySelector('canvas'), main = cv.getContext('2d');
  let cx = main;   // where the dots go: the map, or for a moment the side board's preview
  // the side board (Phex: "put details on a side board with a system preview"): the picked system's preview, drawn
  // with the map's own dots, and what it is, at the right between the minimap and the skills; no words over the map
  const board = document.createElement('div'); board.className = 'pt-panel gal-board'; board.hidden = true;
  board.innerHTML = '<canvas class="gb-pre"></canvas><div class="gb-head"><b class="gb-name"></b><span class="gb-about"></span><span class="gb-lanes"></span></div><div class="gb-more"></div>';
  Object.assign(board.style, { position: 'absolute', padding: '10px 12px', display: 'grid', gridTemplateColumns: '84px 1fr', gap: '4px 10px', alignContent: 'start', overflow: 'hidden', touchAction: 'none' });
  el.append(board);
  const pre = board.querySelector('.gb-pre'), px2 = pre.getContext('2d');
  Object.assign(pre.style, { position: 'static', inset: 'auto', display: 'block', width: '84px', height: '84px', borderRadius: '50%', background: C['night-900'] });   // not the map's own canvas rule (#galaxy canvas fills the screen)
  Object.assign(board.querySelector('.gb-head').style, { display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px', minWidth: 0 });
  Object.assign(board.querySelector('.gb-name').style, { font: `400 15px/1.2 ${BRAND.font.display}`, color: C.ink, letterSpacing: '0.03em' });
  for (const k of ['.gb-about', '.gb-lanes']) Object.assign(board.querySelector(k).style, { font: `400 12px/1.3 ${BRAND.font.text}`, color: C['ink-muted'] });
  Object.assign(board.querySelector('.gb-more').style, { gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '3px', font: `400 12px/1.3 ${BRAND.font.text}` });
  for (const ev of ['pointerdown', 'pointerup', 'wheel']) board.addEventListener(ev, (e) => e.stopPropagation());
  let home = gal.homes[team] ?? gal.homes[0], here = home, people = new Map(), known = null, opened = null;
  const isKnown = (i) => !known || known.has(i);
  // one lane from a found system: seen from there, a dot without a name (choice)
  const sighted = (i) => isKnown(i) || gal.near[i].some((j) => known.has(j));
  const cam = { x: 0, y: 0, z: 1 };            // z: share of the shorter side the rim's radius fills / 0.46
  let W = 0, H = 0, dpr = 1, picked = -1, route = null, raf = 0, isOpen = false, ver = '', status = null;
  // dust along the arms, made once (only looks)
  const dust = []; { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const k = i % ARMS, rr = 0.08 + r() * 0.95, a = armAngle(k, rr) + (r() - 0.5) * 0.5 / Math.max(rr, 0.25); dust.push([Math.cos(a) * rr, Math.sin(a) * rr, r()]); } }
  const scale = () => Math.min(W, H) * 0.46 * cam.z;
  const at = (i) => { const s = gal.systems[i], k = scale(); return [W / 2 + (s.x - cam.x) * k, H / 2 + (s.y - cam.y) * k]; };
  const toG = (x, y) => { const k = scale(); return [cam.x + (x - W / 2) / k, cam.y + (y - H / 2) / k]; };
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  // Dots are batched: each colour and see-through step is one path and one fill, a few dozen fills a frame instead of
  // thousands of single draws, which the phone's Firefox could not keep up with (it flickered). Tiny dots are squares.
  // The arrays are kept from frame to frame, so drawing makes no garbage.
  // three layers, drawn in order: 0 under (dust, walls, lanes, orbits, belts, clouds), 1 the bodies (stars,
  // planets, discs), 2 on top (night sides, dark hearts, hot spots, rings, moons, marks, home and pick rings)
  const layers = [new Map(), new Map(), new Map()]; let layer = 0;
  const dot = (x, y, r, c, a = 1) => { const q = Math.round(a * 10); if (q <= 0) return; const m = layers[layer];
    let bc = m.get(c); if (!bc) { bc = Array.from({ length: 11 }, () => []); m.set(c, bc); } bc[q > 10 ? 10 : q].push(x, y, r); };
  const flush = () => { for (const m of layers) for (const [c, bc] of m) for (let q = 1; q <= 10; q++) { const l = bc[q]; if (!l.length) continue;
    cx.globalAlpha = q / 10; cx.fillStyle = c; cx.beginPath();
    for (let i = 0; i < l.length; i += 3) { const x = l[i], y = l[i + 1], r = l[i + 2]; if (r < 1.3) cx.rect(x - r, y - r, r * 2, r * 2); else { cx.moveTo(x + r, y); cx.arc(x, y, r, 0, TAU); } }
    cx.fill(); l.length = 0; } cx.globalAlpha = 1; layer = 0; };
  // what a system looks like up close, made once from its own seed (only looks: the real worlds come in a later step)
  const details = new Map();
  const detailOf = (s) => { let d = details.get(s.id); if (d) return d;
    let q = (s.seed >>> 0) % 2147483646 + 1; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const L = s.layout, n = s.heart ? 0 : L === 'lonely' ? 1 : L === 'crowded' ? 6 + Math.floor(rnd() * 3) : L === 'rubble' ? 2 : 3 + Math.floor(rnd() * 3);
    const look = L === 'frozen' ? [C['mood-sky'], '#dff4ff', C['mood-peri']] : L === 'molten' ? [C['mood-coral'], C['mood-amber'], C['mood-rose']] : [C['mood-mint'], C['mood-sky'], C['mood-amber'], C['mood-peri'], C['mood-coral'], C['mood-lilac']];
    const planets = []; for (let i = 0; i < n; i++) { const orb = L === 'lonely' ? 0.6 : 0.3 + 0.62 * (i + 0.5 + (rnd() - 0.5) * 0.4) / n;
      planets.push({ orb, size: L === 'lonely' ? 0.16 : 0.035 + rnd() * 0.05, col: look[Math.floor(rnd() * look.length)], a0: rnd() * TAU, sp: 0.25 / Math.sqrt(orb) * (rnd() < 0.15 ? -1 : 1),
        ringed: rnd() < 0.25, moons: Math.floor(rnd() * rnd() * 4) }); }
    const belts = L === 'double' ? [0.5, 0.8] : L === 'rubble' ? [0.45, 0.62, 0.78] : L === 'classic' || L === 'crowded' ? [0.55 + rnd() * 0.2] : L === 'frozen' ? [0.85] : [];
    const cloud = []; if (L === 'nebula' || s.heart) for (let i = 0; i < 70; i++) { const a = rnd() * TAU, rr = Math.sqrt(rnd()) * 0.95; cloud.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.75, rnd()]); }
    d = { planets, belts, cloud, tilt: 0.55 + rnd() * 0.3, spin: rnd() * TAU }; details.set(s.id, d); return d; };
  function drawSystem(s, x, y, r, R, c, t) {
    const d = detailOf(s), close = R > 22, closer = R > 55, tw = (i) => 0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.7 + s.id);
    layer = 0;
    // a nebula behind it
    if (d.cloud.length && R > 10) for (let i = 0; i < d.cloud.length; i += closer ? 1 : 3) { const [u, v, w] = d.cloud[i]; dot(x + u * R, y + v * R, 1 + w * (closer ? 2.4 : 1.2), w > 0.5 ? C['mood-lilac'] : C['mood-rose'], 0.12 + 0.12 * tw(i)); }
    // orbits, belts and planets, flattened a little so the system lies in a plane
    if (close) { const fa = Math.min(1, (R - 22) / 30), ky = d.tilt;
      for (const p of d.planets) { const n = Math.round(14 + p.orb * R * 0.5); for (let i = 0; i < n; i++) { const a = i / n * TAU; dot(x + Math.cos(a) * p.orb * R, y + Math.sin(a) * p.orb * R * ky, 0.6, C['dot-soft'], 0.18 * fa); } }
      for (const b of d.belts) { const n = Math.round(24 + b * R * 1.4); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.04 + (i * 7 % 5) * 0.02, j = 1 + ((i * 13) % 7 - 3) * 0.012;
        dot(x + Math.cos(a) * b * R * j, y + Math.sin(a) * b * R * ky * j, 0.7 + (i % 3) * 0.25, i % 4 ? '#9aa3c7' : C['mood-amber'], 0.55 * fa); } }
      for (const p of d.planets) { const a = p.a0 + t * p.sp * 0.3, px = x + Math.cos(a) * p.orb * R, py = y + Math.sin(a) * p.orb * R * ky, pr = Math.max(1.2, p.size * R);
        layer = 0; if (closer) halo(px, py, pr * 3, p.col, 0.35 * fa);
        layer = 1; dot(px, py, pr, p.col, fa);
        layer = 2; if (closer) { const sx = px - x, sy = py - y, l = Math.hypot(sx, sy) || 1; dot(px + sx / l * pr * 0.35, py + sy / l * pr * 0.35, pr * 0.75, C['night-900'], 0.5 * fa);   // its night side, away from the star
          if (p.ringed) for (let i = 0; i < 18; i++) { const b = i / 18 * TAU; dot(px + Math.cos(b) * pr * 1.9, py + Math.sin(b) * pr * 0.55, 0.7, '#e6dcc0', 0.7 * fa); }
          for (let m = 0; m < p.moons; m++) { const b = t * (0.9 + m * 0.4) + m * 2.1, mr = pr * (1.8 + m * 0.7); dot(px + Math.cos(b) * mr, py + Math.sin(b) * mr * 0.7, Math.max(0.8, pr * 0.22), '#c9cfe6', 0.85 * fa); } } } }
    // the star, by kind
    layer = 0; halo(x, y, r * 4.5, c, s.star === 'hole' ? 0.18 : 0.3); layer = 1;
    if (s.star === 'hole') {   // a dark heart with a turning disc of dots
      const n = closer ? 60 : close ? 36 : 14; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 1.2, rr = r * (1.6 + (i % 3) * 0.35); dot(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.38, i % 3 ? 0.8 : 1.2, i % 2 ? C['mood-rose'] : C['mood-amber'], 0.5 + 0.5 * tw(i)); }
      layer = 2; dot(x, y, r * 0.95, '#000', 1); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.7, C['mood-rose'], 0.9); }
    } else {
      dot(x, y, r, c, 1); layer = 2; dot(x - r * 0.25, y - r * 0.25, r * 0.45, '#fff', 0.55); layer = 1;   // a hot spot
      // its corona: twinkling dots round it, more when close
      const n = closer ? 28 : close ? 16 : 8; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.15, rr = r * (1.5 + 0.5 * tw(i)); dot(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 0.7, c, 0.35 + 0.5 * tw(i + 3)); }
      if (s.star === 'twin') { const a = t * 0.8 + d.spin, o = r * 1.6; dot(x + Math.cos(a) * o, y + Math.sin(a) * o, r * 0.65, C['mood-amber'], 1); dot(x + Math.cos(a) * o, y + Math.sin(a) * o, r * 0.3, '#fff', 0.5); }
      if (s.star === 'blue') { const ph = t * 0.5 + s.id * 0.37, f = ph % 1; if (f < 0.4) { const a = d.spin + Math.floor(ph) * 2.4, g = f / 0.4; for (let i = 1; i < 7; i++) dot(x + Math.cos(a) * r * (1 + i * 0.55 * g), y + Math.sin(a) * r * (1 + i * 0.55 * g), 1.1 - i * 0.1, C['mood-sky'], (1 - g) * (1 - i / 8)); } }   // a flare now and then
      if (s.star === 'pulsar') { const a = t * 2.2 + d.spin, len = closer ? R * 0.9 : close ? R * 0.7 : r * 6; for (const sg of [1, -1]) for (let i = 2; i < 16; i++) { const l = r + (len - r) * i / 15; dot(x + Math.cos(a) * l * sg, y + Math.sin(a) * l * sg, 0.9, C['mood-lilac'], 0.85 * (1 - i / 17)); } }
      if (s.star === 'red') dot(x, y, r * 0.6, C['mood-rose'], 0.25 + 0.2 * tw(1));
    }
    // the specials, told by a mark of dots
    layer = 2;
    if (s.special) { const sp = s.special, ro = r * 2.6 + (closer ? 6 : 0);
      if (sp === 'wormhole') for (let i = 0; i < (close ? 30 : 12); i++) { const a = i * 0.55 - t * 2, rr = ro * (0.3 + i / 30); dot(x + R * 0.55 + Math.cos(a) * rr * 0.6, y - R * 0.3 + Math.sin(a) * rr * 0.6, 0.8, C['mood-peri'], 1 - i / 32); }
      else if (sp === 'comets') for (let m = 0; m < (close ? 3 : 1); m++) { const a = t * 0.35 + m * 2.1 + d.spin, o = Math.max(ro, R * 0.7), px = x + Math.cos(a) * o, py = y + Math.sin(a) * o * 0.6; dot(px, py, 1.4, '#fff', 0.95);
        const ux = px - x, uy = py - y, l = Math.hypot(ux, uy) || 1; for (let i = 1; i < 9; i++) dot(px + ux / l * i * 2.2, py + uy / l * i * 2.2, 1.1 - i * 0.08, C['mood-sky'], 0.7 - i * 0.07); }
      else if (sp === 'nest') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + d.spin, p = 0.4 + 0.6 * tw(i); dot(x + Math.cos(a) * ro, y + Math.sin(a) * ro, 1 + p, C.bad, p); }
      else if (sp === 'haven') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 0.5; dot(x + Math.cos(a) * ro, y + Math.sin(a) * ro, i % 2 ? 0.8 : 1.3, C['mood-coral'], 0.8); }
      else if (sp === 'graveyard') for (let i = 0; i < (close ? 14 : 6); i++) { const a = d.spin + i * 2.4, rr = ro * (0.9 + (i % 4) * 0.25) + Math.sin(t * 0.4 + i) * 1.5; dot(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 0.9, '#8a8fa8', 0.7); }
      else if (sp === 'ruin') for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - t * 0.2, sx = x + Math.cos(a) * ro, sy = y + Math.sin(a) * ro; dot(sx, sy, 1.2, C['mood-amber'], 0.85); }
    }
  }
  // a soft glow as three see-through discs: no pictures drawn into the canvas. Glow pictures (drawImage of small
  // canvases) came out as big torn blobs every couple of seconds in the phone's Firefox (Phex's recording, PR 213)
  const halo = (x, y, rr, c, a) => { dot(x, y, rr, c, a * 0.12); dot(x, y, rr * 0.6, c, a * 0.22); dot(x, y, rr * 0.32, c, a * 0.4); };
  function render(now = performance.now()) {
    const t = now / 1000, k = scale(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = 1; cx.fillStyle = C['night-900']; cx.fillRect(0, 0, W, H);
    const ox = W / 2 - cam.x * k, oy = H / 2 - cam.y * k;
    for (const [x, y, s] of dust) dot(ox + x * k, oy + y * k, 0.8 + s * 0.6, s > 0.7 ? '#cfd8ff' : C['dot-soft'], 0.08 + 0.12 * s);
    // the walls between the zones: rings of dots
    // a wall your team opened: mint and calm (choice)
    for (const b of BARRIERS) { const open = opened?.has(b.id), n = Math.round(90 + b.r * 260); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.02 * (b.r < 0.3 ? -1 : 1); dot(ox + Math.cos(a) * b.r * k, oy + Math.sin(a) * b.r * k, 1.3, open ? C['mood-mint'] : WALL_COLOUR[b.id], open ? 0.3 : 0.25 + 0.3 * Math.sin(a * 7 + t) ** 2); } }
    // lanes
    const onRoute = new Set(); if (route) for (let i = 1; i < route.length; i++) onRoute.add(Math.min(route[i - 1], route[i]) * 1000 + Math.max(route[i - 1], route[i]));
    for (const [i, j] of gal.lanes) { const a = gal.systems[i], b = gal.systems[j], ax = ox + a.x * k, ay = oy + a.y * k, bx = ox + b.x * k, by = oy + b.y * k;
      if ((ax < -40 && bx < -40) || (ax > W + 40 && bx > W + 40) || (ay < -40 && by < -40) || (ay > H + 40 && by > H + 40)) continue;
      if (!isKnown(i) && !isKnown(j)) continue;   // undiscovered both ends: no lane yet
      const lit = onRoute.has(i * 1000 + j), n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (lit ? 6 : 8)));
      for (let q = 1; q < n; q++) dot(ax + (bx - ax) * q / n, ay + (by - ay) * q / n, lit ? 1.8 : 1.1, lit ? C.dot : C['dot-soft'], lit ? 0.95 : 0.35); }
    // systems: more dots and effects the closer you look (Phex: "using a bit more dots and effects", "getting more detailed when zooming in")
    const big = Math.max(1.4, Math.min(2.6, k / 200));   // bigger on phones: Phex could not make out the systems
    const R = Math.min(0.035 * k, 130);                    // a system's own room on screen, in px
    const starR = (s) => (s.heart ? 5 : s.star === 'blue' ? 2.6 : s.star === 'red' ? 1.8 : 2.2) * big * (R > 40 ? 1 + (R - 40) / 70 : 1);
    for (const s of gal.systems) { const x = ox + s.x * k, y = oy + s.y * k, m = Math.max(20, R * 1.2); if (x < -m || x > W + m || y < -m || y > H + m) continue;
      const c = STAR_COLOUR[s.star], r = starR(s);
      // not found yet (discovery): a grey dot, brighter one lane from a found system; no star, no details, no name
      if (!isKnown(s.id)) { layer = 1; const near = sighted(s.id); dot(x, y, r * (near ? 0.85 : 0.65), near ? C['ink-muted'] : C['dot-soft'], near ? 0.85 : 0.45);
        layer = 2; if (s.id === picked) { const pr = Math.max(13 + 2 * big, R * 1.08); for (let i = 0, n = Math.round(16 + pr / 4); i < n; i++) { const a = i / n * TAU + t * 0.6; dot(x + Math.cos(a) * pr, y + Math.sin(a) * pr, 1.6, C.dot, 1); } }
        continue; }
      drawSystem(s, x, y, r, R, c, t); layer = 2;
      const hr = Math.max(8 + 2 * big, R * 0.98), pr = Math.max(13 + 2 * big, R * 1.08);
      if (s.home != null) { const tc = TEAMS[s.home].color; for (let i = 0, n = Math.round(12 + hr / 4); i < n; i++) { const a = i / n * TAU - t * 0.4; dot(x + Math.cos(a) * hr, y + Math.sin(a) * hr, s.id === home ? 1.8 : 1.2, tc, s.id === home ? 1 : 0.6); } }
      if (s.id === picked) for (let i = 0, n = Math.round(16 + pr / 4); i < n; i++) { const a = i / n * TAU + t * 0.6; dot(x + Math.cos(a) * pr, y + Math.sin(a) * pr, 1.6, C.dot, 1); } }
    flush();
    cx.globalAlpha = 1; cx.font = `400 ${12}px ${BRAND.font.text}`; cx.textAlign = 'center';
    // where people are (online): a ring of mint dots round the system and how many (choice: mint, the brand's "people" mood)
    for (const [id, n] of people) { const [x, y] = at(id); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue; const pr = Math.max(11 + 2 * big, starR(gal.systems[id]) * 1.25);
      for (let i = 0, m = Math.round(10 + pr / 4); i < m; i++) { const a = i / m * TAU + t * 0.3; dot(x + Math.cos(a) * pr, y + Math.sin(a) * pr, 1.3, C['mood-mint'], 0.85); } }
    flush();
    cx.globalAlpha = 1; cx.textAlign = 'center';
    for (const [id, n] of people) { if (id === here) continue; const [x, y] = at(id); cx.font = `400 11px ${BRAND.font.display}`; cx.fillStyle = C['mood-mint']; cx.fillText(String(n), x, y - Math.max(14 + 2 * big, R + 6)); }
    cx.font = `400 ${12}px ${BRAND.font.text}`;
    const [hx, hy] = at(here); cx.fillStyle = TEAMS[team].color; cx.fillText(people.get(here) > 1 ? `You +${people.get(here) - 1}` : 'You', hx, hy - Math.max(16 + 2 * big, R + 8));
    if (picked >= 0) { const [px, py] = at(picked); cx.font = `400 12px ${BRAND.font.display}`; cx.fillStyle = C.ink; cx.fillText(nameOf(gal.systems[picked]), px, py + Math.max(26 + 2 * big, starR(gal.systems[picked]) * 2 + 20)); }   // its name only: the rest is on the side board
    drawBoard(t);
    if (ver) {   // under the minimap, right-aligned, in two short lines: clear of the skills and the chat (Phex's phone)
      const mm = document.getElementById('minimap')?.getBoundingClientRect(), parts = ver.split(' · '), x = mm?.width ? mm.right : W - 8, y = mm?.width ? mm.bottom + 16 : 20;
      cx.font = `400 10px ${BRAND.font.text}`; cx.textAlign = 'right'; cx.fillStyle = C['mood-amber']; cx.globalAlpha = 0.7;
      cx.fillText(parts.slice(0, 3).join(' · '), x, y); if (parts.length > 3) cx.fillText(parts.slice(3).join(' · '), x, y + 13);
      cx.globalAlpha = 1; cx.textAlign = 'left'; }
    if (known && !status?.()) {   // discovery: how much your team has found (choice: under the gauges, muted)
      cx.font = `400 12px ${BRAND.font.text}`; cx.textAlign = 'center'; cx.fillStyle = C['ink-muted']; cx.globalAlpha = 0.85;
      cx.fillText(`Your team has found ${known.size} of ${gal.systems.length} systems`, W / 2, Math.max(70, H * 0.2)); cx.globalAlpha = 1; cx.textAlign = 'left'; }
    if (status) { const text = status(); if (text) { cx.font = `400 13px ${BRAND.font.text}`; cx.textAlign = 'center'; const y = Math.max(70, H * 0.2), w = cx.measureText(text).width + 28;
      cx.globalAlpha = 0.75; cx.fillStyle = C['night-800']; cx.beginPath(); cx.roundRect(W / 2 - w / 2, y - 18, w, 26, 13); cx.fill();   // a night pill under it: readable over the arms
      cx.fillStyle = C['mood-amber']; cx.globalAlpha = 0.95;
      cx.fillText(text, W / 2, y); cx.globalAlpha = 1; cx.textAlign = 'left'; } }
    if (k > 420) { cx.fillStyle = C['ink-muted']; cx.font = `400 10px ${BRAND.font.text}`; for (const s of gal.systems) { if (s.id === picked || !isKnown(s.id)) continue; const [x, y] = at(s.id); if (x > 0 && x < W && y > 0 && y < H) cx.fillText(s.name, x, y + starR(s) * 1.7 + 12); } }
  }
  // the side board: placed each frame between the minimap (and the version under it) and the skills, at the right
  let boardFor = null;
  function drawBoard(t) {
    if (picked < 0 || !isOpen) { board.hidden = true; return; }
    const s = gal.systems[picked], key = `${picked}|${here}|${home}|${known?.size}|${opened?.size}`;
    if (boardFor !== key) {
      boardFor = key; const kn = isKnown(picked);
      board.querySelector('.gb-name').textContent = nameOf(s);
      board.querySelector('.gb-about').textContent = about(s);
      board.querySelector('.gb-lanes').textContent = lanesFromHome(picked);
      const more = board.querySelector('.gb-more'); more.replaceChildren();
      for (const [text, col] of [[kn ? dangerOf(s) : '', C['mood-amber']], [kn ? gateText(picked) : '', C['mood-sky']], [kn ? ruinText(picked) : '', C['mood-lilac']]]) {
        if (!text) continue; const l = document.createElement('span'); l.textContent = text; l.style.color = col; more.append(l); }
      more.hidden = !more.children.length;
    }
    board.hidden = false;
    const mm = document.getElementById('minimap')?.getBoundingClientRect(), sk = document.getElementById('skills')?.getBoundingClientRect();
    const right = mm?.width ? Math.max(8, W - mm.right) : 8, top = mm?.width ? mm.bottom + (ver ? 36 : 10) : 10, bottom = sk?.height ? sk.top - 10 : H - 10;
    const w = Math.min(280, W - right - 8);
    Object.assign(board.style, { right: `${right}px`, top: `${top}px`, width: `${w}px`, maxHeight: `${Math.max(96, bottom - top)}px` });
    // the preview: the system up close, drawn with the map's own dots into its little canvas
    const S = 84, d = Math.min(2, devicePixelRatio || 1);
    if (pre.width !== S * d) { pre.width = S * d; pre.height = S * d; }
    px2.setTransform(d, 0, 0, d, 0, 0); px2.globalAlpha = 1; px2.fillStyle = C['night-900']; px2.fillRect(0, 0, S, S);
    cx = px2; layer = 0;
    if (isKnown(picked)) drawSystem(s, S / 2, S / 2, s.heart ? 9 : 6, 60, STAR_COLOUR[s.star], t);
    else { dot(S / 2, S / 2, 3, C['ink-muted'], 0.8); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.3; dot(S / 2 + Math.cos(a) * 18, S / 2 + Math.sin(a) * 18, 1.2, C['dot-soft'], 0.5); } }   // not found yet: a grey dot in a ring
    flush(); cx = main;
  }
  // one loop while open; a resize draws at once, so the cleared canvas never shows (it flickered on phones)
  function draw(now) { render(now); if (isOpen) raf = requestAnimationFrame(draw); }
  // what a system is, for the line under its name on the map
  // a gate system: which wall, and how it opens (walls.js)
  const gateText = (i) => { const w = gateOf(gal, i); if (!w) return ''; return opened?.has(w) ? `${WALLS[w].name} gate · open for your team` : `${WALLS[w].name} gate · ${w === 'veil' ? 'build a veil anchor here' : w === 'warden' ? 'beat its Warden' : 'repair its ancient gate'}`; };
  // the core's ruins (ancients.js), step 4a
  const ruinText = (i) => { const r = ruinsOf(gal, i); return r.length ? `Ruins: ${r.map((k) => STRUCT[k].name.toLowerCase()).join(', ')} · repair them with crystal and antimatter` : ''; };
  const nameOf = (s) => (isKnown(s.id) ? s.name : 'Unknown system');
  const about = (s) => !isKnown(s.id) ? `${ZONE_NAME[s.zone]} · not found yet: jump there to find it` : s.heart ? 'The middle of the galaxy' : [STARS[s.star].name, LAYOUTS[s.layout].name, ZONE_NAME[s.zone], s.special && SPECIALS[s.special].name, s.landing && 'landing'].filter(Boolean).join(' · ');
  const lanesFromHome = (i) => (i === here ? (i === home ? 'Your home' : 'You are here') : here === home ? `${gal.path(home, i).length - 1} lanes from home` : `${gal.path(here, i).length - 1} lanes from here`);
  function pick(i) { picked = i; route = null; onPick?.(i); }
  // input: drag to pan, pinch or wheel to zoom, tap to pick
  const pts = new Map(); let moved = 0, pinch0 = null;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; } });
  cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; cam.z = Math.max(0.8, Math.min(MAX_Z, pinch0.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1, pinch0.d))); moved = 99; return; }
    moved += Math.abs(dx) + Math.abs(dy); const k = scale(); cam.x -= dx / k; cam.y -= dy / k; clampCam(); });
  const up = (e) => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; if (!p || moved > 8) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 24 * 24;
    for (const s of gal.systems) { const [sx, sy] = at(s.id), d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; best = s.id; } } pick(best); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(), [gx, gy] = toG(e.clientX - r.left, e.clientY - r.top);
    cam.z = Math.max(0.8, Math.min(MAX_Z, cam.z * Math.exp(-e.deltaY * 0.0015))); const [nx, ny] = toG(e.clientX - r.left, e.clientY - r.top); cam.x += gx - nx; cam.y += gy - ny; clampCam(); }, { passive: false });
  const clampCam = () => { cam.x = Math.max(-1.1, Math.min(1.1, cam.x)); cam.y = Math.max(-1.1, Math.min(1.1, cam.y)); };
  const fly = (x, y, z) => { cam.x = x; cam.y = y; cam.z = z; clampCam(); };
  addEventListener('resize', () => { if (isOpen) { size(); render(); } });
  const api = {
    version(t) { ver = t; },
    get ver() { return ver; },
    // what the map says under the picked system (drawn on the canvas, no card)
    get board() { return board; },
    get caption() { if (picked < 0) return null; const s = gal.systems[picked]; return { gate: isKnown(s.id) ? gateText(s.id) : '', ruins: isKnown(s.id) ? ruinText(s.id) : '', danger: isKnown(s.id) ? dangerOf(s) : '', name: nameOf(s), about: about(s), lanes: lanesFromHome(picked) }; },
    goHome() { const s = gal.systems[home]; fly(s.x, s.y, Math.max(cam.z, 6)); pick(home); },
    whole() { fly(0, 0, 1); },
    showRoute() { if (picked >= 0 && picked !== here) route = gal.path(here, picked); return route; },
    // a line in amber at the top (the connection, ui.js), from a function called every frame; null: none
    status(fn) { status = fn; },
    get statusText() { return status?.() ?? null; },
    setTeam(t) { team = t; home = gal.homes[t] ?? gal.homes[0]; },
    setHere(id) { if (gal.systems[id]) { here = id; route = null; } },
    setKnown(set) { known = set ?? null; },
    setOpened(set) { opened = set ?? null; },
    get opened() { return opened; },
    get known() { return known; },
    isKnown,
    setPeople(list) { people = new Map((list ?? []).filter(([id, n]) => gal.systems[id] && n > 0)); },
    get here() { return here; }, get people() { return people; },
    el, cam, get isOpen() { return isOpen; }, get picked() { return picked; }, get route() { return route; }, get home() { return home; }, at, pick,
    open(id = -1) { el.hidden = false; isOpen = true; size(); cancelAnimationFrame(raf); pick(id); draw(); },
    close() { el.hidden = true; isOpen = false; cancelAnimationFrame(raf); },
  };
  return api;
}
