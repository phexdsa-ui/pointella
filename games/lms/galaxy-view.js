// Last Man Standing: the galaxy view (step 1 of the chill galaxy, docs/lms/galaxy.md). It takes the
// map's place under the game's own HUD (Phex: "we want a consistant HUD just switch buttons"): the four
// arms as dots, the zones' walls as rings of dots, lanes as rows of dots, your home lit in your team's
// colour. Drag to look round, pinch or wheel to zoom, tap a system: its name and what it is show beside
// it on the map, no card. The HUD's buttons (ui.js) call home(), whole(), showRoute() and the visit.
//
//   const gv = createGalaxyView(host, gal, { team, before, onPick, onShare, onLayer, onFail, gl })   onLayer(l): what is drawn changed; onFail(): no 3D here; gl: on the GPU where it is there (all but the texts);
//                                                        onShare(id): a system's number tapped on the board
//   gv.open(id?)  gv.close()  gv.pick(id)  gv.goHome()  gv.whole()  gv.showRoute()  gv.at(id) -> [x, y]  gv.isOpen  gv.cam
//   online (step 2): gv.setTeam(t) your arm's home, gv.setHere(id) the system you are in ("You" is there, the
//   lanes count from there), gv.setPeople([[id, n], ...]) where people are: a mint ring of dots and the number,
//   gv.setOpened(set) the walls open for your team: drawn in mint (null: none shown as open)
//   gv.setWar(w)      step 4b: { war, prizes } (net.war): prizes in their holder's colour, the war score on the board
//   gv.setHalls(list) the Wing halls on your island (docs/lms/wings.md step 3): [[sys, tag, name], ...]; a place shows its tag
//   gv.setLayer(l)    'grid' (as it starts), 'sectors' or 'stars' (LAYERS): the tactical map (galaxy-tactical.js) with the systems' borders, without, not at all
//                     '3d': the galaxy in 3D, only to look at (galaxy-3d.js, loaded then); a system picked from outside, or closing, goes back to the flat map
//   gv.setStyle(l)    how suns, planets and the sky look (GALAXY_LOOKS): 'neon' (as it starts) or 'real'; also in 3D. Without a GPU all of it is dots
//   gv.deep           that 3D picture, for tests
//   gv.region         the region seen from near, cut into its own sectors; gv.enter('island0') goes in
//   gv.setLit(on)    a beacon lights the core for your team: no points there
//   gv.ways          the ways into the dark [{ from, to, x, y }]; gv.sighted(id): known, or the end of one
//   gv.setKnown(set) discovery: only the systems you know are on the map, and the ways into the dark from them (null: all, offline)

import { findRoom } from './galaxy-room.js';
import { hudParts } from './hud.js';
import { BRAND } from '../../ui/brand.js';
import { ZONES, STARS, SPECIALS, ARMS, ISLAND, FRONT, CORE, WILD, FRONT_STRETCH, islandAt, islandAngle, frontAt, frontAngle, wildAt, shapeAt } from './galaxy.js';
import { longTag } from './wings.js';
import { TEAMS } from './rules.js';
import { dangerOf, playOf } from './zones.js';
import { RES_COLOUR } from './eco-view.js';
import { dotIcon, dotSign } from '../../ui/icons.js';
import { gateOf, WALLS } from './walls.js';
import { ruinsOf } from './ancients.js';
import { planOf, planetR } from './system-plan.js';
import { STRUCT } from './build.js';
import { DISCOVER, nextTo, ferryOf, teleportOf } from './travel.js';
import { FAIRS, fairName } from './fairs.js';
import { drawBulbs } from './fair-art.js';
import { sectorCodes } from './places.js';
import { createSectorBoard, zoomFor } from './galaxy-tactical.js';
import { glDots, parseColour } from './gl-dots.js';
import { worldPainter } from './world-gl.js';
import { skyPainter } from './sky-gl.js';
import { BELT_NAMES, REF_R } from './system.js';
import { beltSpots } from './belt-shapes.js';
import { BELT_LOOK, HOLE_SIZE, SUNS, WORLD, moonSeed, planetSeed, skyLook, starKind } from './system-looks.js';
import { KINDS } from '../../src/engine/worlds.js';
import { t as txt, tn as txn, lower, translate } from '../../ui/text.js';

export const LAYERS = ['grid', 'sectors', 'stars', '3d'];   // the tactical map with every system's border, with its sectors only, the galaxy's stars alone, all of it in 3D

// how it looks (docs/lms/galaxy.md, "Neon and Realistic"; Phex: "neon and realistic. make a setup switch"): the Galaxy designer's two styles. ball: from how large on that is, px; orbit, belt: what goes round it, and how strong; lane: how bright the lanes are; sky: what lies behind it all
export const GALAXY_LOOKS = Object.freeze({
  neon: { neon: 1, ball: [3, 1.4], orbit: [[0.45, 0.65, 1], 0.17], belt: [[0.8, 0.62, 0.4], 0.2], lane: 0.35, sky: skyLook({ kind: 'nebula', seed: 21, hue: 0.62, hue2: 0.83, much: 0.36, dots: 0.8, stars: 0.7 }, 'blue') },
  real: { neon: 0, ball: [1.5, 0.8], orbit: [[0.62, 0.72, 0.95], 0.2], belt: [[0.75, 0.66, 0.54], 0.22], lane: 0.26, sky: skyLook({ kind: 'nebula', seed: 21, hue: 0.8, hue2: 0.52, much: 0.6, stars: 1.2 }, 'blue') },
});

const C = BRAND.color, TAU = Math.PI * 2;
// the stars keep their own colours (game world, not UI)
export const STAR_COLOUR = { yellow: C['mood-amber'], red: C['mood-coral'], blue: C['mood-sky'], twin: C['dot-soft'], pulsar: C['mood-lilac'], hole: C['mood-rose'] };
const MAX_Z = 20;   // close enough to see a system's planets and moons
const WALL_COLOUR = { veil: C['mood-sky'], warden: C['mood-amber'], rift: C['mood-lilac'] };
const ZONE_NAME = Object.fromEntries(ZONES.map((z) => [z.id, z.name]));

export function createGalaxyView(host, gal, { team: team0 = 0, before = null, onPick, onShare = () => {}, onLayer = () => {}, onFail = () => {}, gl: onGpu = false } = {}) {
  let team = team0, race = null;
  const el = document.createElement('div'); el.id = 'galaxy'; el.hidden = true;
  el.innerHTML = '<canvas></canvas>';
  host.insertBefore(el, before);   // before the HUD, so the HUD stays on top
  const cv = el.querySelector('canvas'), main = cv.getContext('2d');
  // its dots and sectors on the GPU, on a canvas under it; the texts stay on this one. A phone can take the GPU away (another app in front):
  // then a new canvas is made, a few times, before all of it goes to 2D
  let gd = null, pen = main, since = 0, tries = onGpu ? 6 : 0; el.style.isolation = 'isolate';
  function gpu() {
    if (gd && !gd.lost) return; if (gd) { if (tries && performance.now() - since > 10000) tries = 5;   // it ran well for a while: that was the phone, not the drawing
      gd.canvas.remove(); gd = null; pen = cx = main; }
    while (!gd && tries > 0) { tries--; const c = document.createElement('canvas'); c.className = 'gal-gl'; c.style.cssText = 'z-index:-1;width:100%;height:100%;pointer-events:none';
      try { gd = glDots(c); if (gd?.gl.isContextLost()) gd = null; if (gd) { gd.setWorlds((g) => worldPainter(g, { dots: false })); gd.setSky(skyPainter); paintLook(); } } catch { gd = null; } if (gd) { since = performance.now(); el.append(c); pen = cx = gd.wrap(main); } else break; }
  }
  let look = 'neon'; function paintLook() { if (gd?.worldArt) { gd.worldArt.neon = GALAXY_LOOKS[look].neon; gd.sky.set(GALAXY_LOOKS[look].sky); } cardFor = ''; }
  let cx = main;   // where the dots go: the map, or for a moment the side board's preview
  // the side board (Phex: "put details on a side board with a system preview"; then "that one should also follow the
  // sideboard logic we just make for structures ... its lots of text and no serious info with visuals"): the picked
  // system's preview drawn with the map's own dots, a little galaxy that shows where it lies, its name and what it is
  // in one short line, then pictures and numbers: lanes, monsters, pirates, deposits, its wall's gate, its ruins.
  // Words only in each picture's title. On its side it stands at the right, upright it is the bottom half (built.md).
  const board = document.createElement('div'); board.className = 'pt-panel gal-board'; board.hidden = true;
  board.innerHTML = '<canvas class="gb-pre"></canvas><canvas class="gb-where"></canvas><div class="gb-head"><b class="gb-name"></b><button class="at gb-at" title="Put it in the chat"></button><span class="gb-about"></span></div><div class="gb-stats"></div><div class="gb-rows"></div>'; translate(board);
  Object.assign(board.style, { position: 'absolute', padding: '10px 12px', display: 'grid', gap: '8px 10px', alignContent: 'start', overflow: 'hidden auto', touchAction: 'pan-y' });
  el.append(board);
  const pre = board.querySelector('.gb-pre'), px2 = pre.getContext('2d', { willReadFrequently: true }), where = board.querySelector('.gb-where'), wx = where.getContext('2d', { willReadFrequently: true });
  for (const c of [pre, where]) Object.assign(c.style, { position: 'static', inset: 'auto', display: 'block', background: C['night-900'] });   // not the map's own canvas rule (#galaxy canvas fills the screen)
  Object.assign(pre.style, { gridArea: 'pre', width: '100%', borderRadius: '16px' });
  Object.assign(where.style, { gridArea: 'where', width: '44px', height: '44px', borderRadius: '50%', alignSelf: 'center' });
  Object.assign(board.querySelector('.gb-head').style, { gridArea: 'head', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px', minWidth: 0 });
  Object.assign(board.querySelector('.gb-name').style, { font: `400 16px/1.2 ${BRAND.font.display}`, color: C.ink, letterSpacing: '0.03em' });
  Object.assign(board.querySelector('.gb-about').style, { font: `400 12px/1.3 ${BRAND.font.text}`, color: C['ink-muted'] });
  Object.assign(board.querySelector('.gb-stats').style, { gridArea: 'stats', display: 'flex', flexWrap: 'wrap', gap: '8px 14px', alignItems: 'center' });
  Object.assign(board.querySelector('.gb-rows').style, { gridArea: 'rows', display: 'flex', flexDirection: 'column', gap: '8px' });
  for (const ev of ['pointerdown', 'pointerup', 'wheel']) board.addEventListener(ev, (e) => e.stopPropagation());
  const codes = sectorCodes(gal);   // the systems' sector numbers (docs/lms/coordinates.md)
  board.querySelector('.gb-at').addEventListener('click', () => { if (picked >= 0) onShare(picked); });
  let home = gal.homes[team] ?? gal.homes[0], here = home, people = new Map(), known = null, lit = false, opened = null, war = null, halls = new Map();
  const isKnown = (i) => !known || known.has(i);
  // Phex 2027-01-02: "I actually wouldnt even show systems which are not discovered personally". So one you do not know is nowhere; where
  // a lane leads on from one you know it goes into the dark, and its end is what you tap to follow it (choice: DARK of the way)
  const DARK = 0.5, sighted = (i) => isKnown(i) || (!hidden(i) && nextTo(gal, isKnown, i)), hidden = (i) => gal.systems[i].own != null && gal.systems[i].own !== team;
  const endOf = (from, to) => { const a = gal.systems[from], b = gal.systems[to]; return { x: a.x + (b.x - a.x) * DARK, y: a.y + (b.y - a.y) * DARK }; };
  let darkWays = null, waysFor = -1;   // [{ from, to, x, y }]: every way into the dark
  const waysNow = () => { if (darkWays && waysFor === (known?.size ?? 0)) return darkWays; waysFor = known?.size ?? 0; return (darkWays = !known ? [] : gal.lanes.flatMap(([i, j]) => (isKnown(i) === isKnown(j) || hidden(i) || hidden(j) ? [] : [isKnown(i) ? { from: i, to: j, ...endOf(i, j) } : { from: j, to: i, ...endOf(j, i) }]))); };
  const spot = (i) => (isKnown(i) ? gal.systems[i] : waysNow().find((w) => w.to === i) ?? gal.systems[i]);   // where it is on the map
  const cam = { x: 0, y: 0, z: 1 };            // z: share of the shorter side the rim's radius fills / 0.46
  let W = 0, H = 0, dpr = 1, picked = -1, route = null, raf = 0, isOpen = false, ver = '', status = null, tact = LAYERS[0], glide = null;
  const sectors = createSectorBoard(gal), seen = () => { const k = scale(); return { ox: room.x - cam.x * k, oy: room.y - cam.y * k, k, sc, ss, dpr, x: cam.x * sc + cam.y * ss, y: cam.y * sc - cam.x * ss, z: cam.z, W, H }; };
  // dust, made once (only looks): each island in its own way, in its team's colour (the islands mock: dust lanes,
  // a nebula rift, a bar, an empty oval field; choice), a haze over each battle zone, a glow round the core
  // the outlines the systems were scattered in (gal.shapes, Phex: "the circles look dumb"): a template point (u, v),
  // + u towards the middle, put in its place; `edge(kind, k, m, n)`: n points round island / front / core k, m out
  const shapes = gal.shapes, putAt = (cx0, cy0, a, u, v) => { const c = Math.cos(a + TAU / 2), sn = Math.sin(a + TAU / 2); return [cx0 + u * c - v * sn, cy0 + u * sn + v * c]; };
  const edge = (kind, k, m, n) => { const out = [];
    for (let i = 0; i < n; i++) { const th = i / n * TAU, c = Math.cos(th), sn = Math.sin(th);
      if (kind === 'island') { const r = ISLAND.size * shapeAt(shapes.island, th) + m, [x0, y0] = islandAt(k); out.push(putAt(x0, y0, islandAngle(k), c * r, sn * r)); }
      else if (kind === 'front') { const f = shapeAt(shapes.front, th), [x0, y0] = frontAt(k); out.push(putAt(x0, y0, frontAngle(k), c * (FRONT.size * FRONT_STRETCH.x * f + m), sn * (FRONT.size * FRONT_STRETCH.y * f + m))); }
      else if (kind === 'wild') { const f = shapeAt(shapes.wild, th), [x0, y0] = wildAt(k); out.push(putAt(x0, y0, islandAngle(k), c * (WILD.len * f + m), sn * (WILD.wide * f + m))); }
      else { const r = CORE.size * shapeAt(shapes.core, th) + m; out.push([c * r, sn * r]); } }
    return out; };
  // a point in the template inside the outline (share m of it)?
  const inIsland = (u, v, m) => Math.hypot(u, v) <= m * ISLAND.size * shapeAt(shapes.island, Math.atan2(v, u));
  let rift = null, fairRims = null; const chain = (pts, gap) => { const out = []; let left = 0; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], l = Math.hypot(bx - ax, by - ay); if (!l) continue; for (; left < l; left += gap) out.push([ax + (bx - ax) * left / l, ay + (by - ay) * left / l]); left -= l; } return out; };   // points as far apart all the way round
  const dust = []; { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = () => (r() + r() + r() - 1.5) / 1.5;
    for (let k = 0; k < ARMS; k++) {
      const [cx0, cy0] = islandAt(k), a0 = islandAngle(k), col = TEAMS[k].color, R0 = ISLAND.size;
      // u, v about the centre in the galaxy's frame; kept only inside the island's outline
      const put = (u, v, w) => { const c = Math.cos(a0 + TAU / 2), sn = Math.sin(a0 + TAU / 2), tu = u * c + v * sn, tv = -u * sn + v * c; if (inIsland(tu, tv, 1.04)) dust.push([cx0 + u, cy0 + v, w, col]); };
      for (let i = 0; i < 700; i++) {
        if (k === 0) { const arm = i % 2, rr = 0.02 + r() * R0, a = arm * Math.PI + rr * 14 + g() * 0.35; put(Math.cos(a) * rr, Math.sin(a) * rr, r()); }
        else if (k === 1) { const c = i % 5, ca = c / 5 * TAU + 0.7, cr = R0 * (0.25 + (c % 3) * 0.2), a = r() * TAU, d = Math.abs(g()) * 0.06; put(Math.cos(ca) * cr + Math.cos(a) * d, Math.sin(ca) * cr + Math.sin(a) * d, r()); }
        else if (k === 2) { const u = g() * R0 * 0.95, v = g() * 0.03, b = a0 + 0.6; put(u * Math.cos(b) - v * Math.sin(b), u * Math.sin(b) + v * Math.cos(b), r()); }
        else { const c = i % 3, ca = c / 3 * TAU + 0.4, a = r() * TAU, d = Math.sqrt(r()); put(Math.cos(ca) * R0 * 0.45 + Math.cos(a) * 0.065 * d, Math.sin(ca) * R0 * 0.45 + Math.sin(a) * 0.04 * d, r() * 0.8); }
      }
      for (let i = 0; i < 160; i++) { const [fx, fy] = frontAt(k), a = r() * TAU, d = Math.abs(g()) * shapeAt(shapes.front, a), [x, y] = putAt(fx, fy, frontAngle(k), Math.cos(a) * d * FRONT.size * FRONT_STRETCH.x, Math.sin(a) * d * FRONT.size * FRONT_STRETCH.y);
        dust.push([x, y, r() * 0.7, i % 2 ? TEAMS[k].color : TEAMS[(k + 1) % ARMS].color]); }
    }
    // each team's wilds: a thin haze in its colour along the way in
    for (let k = 0; k < ARMS; k++) for (let i = 0; i < 120; i++) { const [wx, wy] = wildAt(k), a = r() * TAU, d = Math.abs(g()) * shapeAt(shapes.wild, a), [x, y] = putAt(wx, wy, islandAngle(k), Math.cos(a) * d * WILD.len, Math.sin(a) * d * WILD.wide);
      dust.push([x, y, r() * 0.6, TEAMS[k].color]); }
    for (let i = 0; i < 500; i++) { const a = r() * TAU, d = Math.pow(r(), 1.6) * CORE.size * shapeAt(shapes.core, a); dust.push([Math.cos(a) * d, Math.sin(a) * d, r(), r() < 0.5 ? '#ffe2b0' : '#cfd8ff']); } }
  // where the whole galaxy lies: in the free room between the buttons, the counters, the texts and the card (galaxy-room.js). It moves
  // there softly when the card opens or closes
  const room = { x: 0, y: 0, k: 1 }; let goal = null, roomKey = '', lookedAt = 0, eased = 0, shape = null, shapeFor = -1, notes = [];
  const scale = () => room.k * cam.z;
  function placeRoom(now, atOnce) {
    if (atOnce || now - lookedAt > 200) { lookedAt = now;
      if (shapeFor !== team) { shapeFor = team; shape = [...gal.systems.filter((q) => q.own == null || q.own === team).map((q) => V(q.x, q.y))]; for (const o of sectors.regions) sectors.rim(o).forEach(([x, y], i) => { if (i % 2 === 0) shape.push(V(x, y)); }); }
      const over = ['open chat', 'planet card', 'place card', 'opening skip'], boxes = hudParts().filter((p) => !over.includes(p.name)).map((p) => p.r); const sk = document.getElementById('cams')?.getBoundingClientRect(); if (sk?.width && boxes.length) boxes.push(sk);
      notes = notesNow(); const tight = notes.some((n) => boxes.some((b) => b.left < n.right && b.right > n.left && b.top < n.bottom && b.bottom > n.top - 4));
      if (tight) notes = notes.filter((n) => !n.ver);   // no room on a small phone: the version steps aside (the start screen has it too)
      boxes.push(...notes);
      const key = `${W}|${H}|${team}|${boxes.map((b) => [b.left, b.top, b.right, b.bottom].map((n) => Math.round(n / 3)).join()).join(';')}`;
      if (key !== roomKey) { roomKey = key; const most = Math.min(W, H) * 0.46; goal = findRoom({ W, H, boxes, shape, most });
        // a window so small that the card leaves the map too little: then the card may lie over it (choice)
        if (goal.k < most / 2 && !board.hidden) { const r = board.getBoundingClientRect(); goal = findRoom({ W, H, boxes: boxes.filter((b) => b.left !== r.left || b.top !== r.top), shape, most }); } }
    }
    const e = atOnce ? 1 : 1 - Math.exp(-Math.min(100, now - eased) / 80); eased = now; for (const q of ['x', 'y', 'k']) room[q] = Math.abs(goal[q] - room[q]) < 0.3 ? goal[q] : room[q] + (goal[q] - room[q]) * e;
  }
  // the map turns so your team's island is always at the bottom (Phex: "can the galaxy be turned so your team is always in
  // focus"); the camera works in the turned frame, V turns a galaxy point into it
  let sc = 1, ss = 0; const turn = () => { const a = TAU / 4 - islandAngle(team); sc = Math.cos(a); ss = Math.sin(a); };
  const V = (x, y) => [x * sc - y * ss, x * ss + y * sc];
  turn();
  const at = (i) => onMap(spot(i)), onMap = (s) => { const k = scale(), [x, y] = V(s.x, s.y); return [room.x + (x - cam.x) * k, room.y + (y - cam.y) * k]; };
  const toG = (x, y) => { const k = scale(); return [cam.x + (x - room.x) / k, cam.y + (y - room.y) / k]; };
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  // Dots are batched: each colour and see-through step is one path and one fill, a few dozen fills a frame instead of
  // thousands of single draws, which the phone's Firefox could not keep up with (it flickered). Tiny dots are squares.
  // The arrays are kept from frame to frame, so drawing makes no garbage.
  // three layers, drawn in order: 0 under (dust, walls, lanes, orbits, belts, clouds), 1 the bodies (stars,
  // planets, discs), 2 on top (night sides, dark hearts, hot spots, rings, moons, marks, home and pick rings)
  const layers = [new Map(), new Map(), new Map()]; let layer = 0, dim = 1;   // dim: what is drawn now steps back (the tactical map, a region from near)
  const dot = (x, y, r, c, a = 1) => { const q = Math.round(a * dim * 10); if (q <= 0) return; const m = layers[layer];
    let bc = m.get(c); if (!bc) { bc = Array.from({ length: 11 }, () => []); m.set(c, bc); } bc[q > 10 ? 10 : q].push(x, y, r); };
  // the real suns and worlds of a frame (GALAXY_LOOKS): they lie over the first layer, under the marks
  const glows = [], ways = [], worlds = [];
  const flush = () => { layers.forEach((m, n) => { if (n === 1 && worlds.length + glows.length + ways.length) bodies(); for (const [c, bc] of m) for (let q = 1; q <= 10; q++) { const l = bc[q]; if (!l.length) continue;
    if (cx.glDot) { const rgb = parseColour(c); cx.globalAlpha = q / 10; for (let i = 0; i < l.length; i += 3) cx.glDot(l[i], l[i + 1], l[i + 2] < 1.3 ? l[i + 2] * 1.13 : l[i + 2], rgb); l.length = 0; continue; }   // 1.13: as much light as the square
    cx.globalAlpha = q / 10; cx.fillStyle = c; cx.beginPath();
    for (let i = 0; i < l.length; i += 3) { const x = l[i], y = l[i + 1], r = l[i + 2]; if (r < 1.3) cx.rect(x - r, y - r, r * 2, r * 2); else { cx.moveTo(x + r, y); cx.arc(x, y, r, 0, TAU); } }
    cx.fill(); l.length = 0; } }); cx.globalAlpha = 1; layer = 0; };
  const bodies = () => { cx.globalAlpha = 1; for (const o of ways) cx.glWay(o); for (const [x, y, r, rgb, a] of glows) cx.glGlow(x, y, r, rgb, a); for (const o of worlds) cx.glWorld(o); glows.length = ways.length = worlds.length = 0; };
  // what a system looks like up close, made once from its own seed (only looks: the real worlds come in a later step)
  const details = new Map();
  // the plan of its inside (system-plan.js): the same the world is built from, in the map's colours
  const LOOK_COL = { mint: C['mood-mint'], sky: C['mood-sky'], amber: C['mood-amber'], peri: C['mood-peri'], coral: C['mood-coral'], lilac: C['mood-lilac'], rose: C['mood-rose'] ?? C['mood-coral'], ink: '#dff4ff' };
  const detailOf = (s) => { let d = details.get(s.id); if (d) return d;
    const P = planOf(s);
    d = { ...P, rings: P.belts.map((at, i) => ({ ...beltCols(at, P.made.belts[i]), spots: i ? null : beltSpots(P.shape, P.shapeSeed, at * 0.92 * REF_R, 1, 150) })), planets: P.planets.map((p) => ({ ...p, col: LOOK_COL[p.look] ?? C.ink })) }; details.set(s.id, d); return d; };
  // a belt in the colours of what it is made of; of stone as it always was. glow: its haze (none: the map's own)
  function beltCols(at, kind) { const l = BELT_LOOK[kind], css = (c, k) => `rgb(${c.map((v) => Math.round(v * k))})`; return kind === 'stone' ? { at, glow: null, dots: ['#a89a86', '#6f675e'], plain: ['#9aa3c7', C['mood-amber']] } : { at, glow: l.haze, dots: [css(l.b, 215), css(l.a, 170)], plain: [css(l.a, 230), css(l.b, 250)] }; }
  const bright = (rgb) => rgb.map((v) => v * 255), GLOW = Object.fromEntries(Object.keys(SUNS).map((k) => [k, { neon: parseColour(STAR_COLOUR[k]).slice(0, 3), real: bright(SUNS[k]) }]));
  // the star and what goes round it, as they would really be, or in Neon (world-gl.js): the same worlds as inside the system
  function drawReal(s, x, y, r, R, t) {
    if (tact === 'stars') r *= 0.36 + 0.64 * Math.max(0, Math.min(1, (R - 8) / 30));   // from afar the stars alone would melt into one light
    const d = detailOf(s), L = GALAXY_LOOKS[look], ky = d.tilt, ball = Math.max(0, Math.min(1, (r - L.ball[0]) / L.ball[1])), sun = SUNS[s.star], front = [];
    if (ball < 1) { const g = GLOW[s.star][look], k = (1 - ball) * dim; glows.push([x, y, r * 6, g, 0.28 * k], [x, y, Math.max(2.2, r * 2.6), g, k]); }   // from afar: a point of light
    if (R > 22) { const fa = Math.min(1, (R - 22) / 30) * dim;
      if (d.cloud.length) for (let i = 0; i < 14; i++) { const [u, v, w] = d.cloud[i * 5]; layer = 0; cx.glMist(x + u * R * 0.9, y + v * R * 0.9, R * (0.3 + w * 0.3), w > 0.5 ? [150, 90, 255] : [255, 90, 160], 0.13 * fa); }
      ways.push({ x, y, r: R * 1.05, ky, kind: 2, k: 0.34 * fa, col: sun });
      d.planets.forEach((p, i) => { ways.push({ x, y, r: p.orb * R, ky, kind: 0, k: L.orbit[1] * fa, seed: (i * 0.37 + s.id * 0.11) % 1, col: L.orbit[0] });
        const a = p.a0 + t * p.sp * 0.3, dx = Math.cos(a) * p.orb * R, dy = Math.sin(a) * p.orb * R * ky, pr = Math.max(1.2, p.size * R), l = Math.hypot(dx, dy) || 1, px = x + dx, py = y + dy, [kind, col] = WORLD[p.look] ?? WORLD.ink, to = { lx: -dx / l, ly: -dy / l, lit: fa };
        if (pr < 1.7) { layer = 1; dot(px, py, pr, p.col, fa / dim); return; }
        const put = (o) => (o.y < y ? worlds : front).push(o); put({ x: px, y: py, r: pr, kind: KINDS[kind], seed: planetSeed(i + 1, planetR(p.size)), ring: p.ringed, col, ...to });
        for (let m = 0; m < p.moons; m++) { const b = t * (0.9 + m * 0.4) + m * 2.1, far = pr * ((p.ringed ? 2.6 : 1.8) + m * 0.7), mr = pr * 0.22, mx = px + Math.cos(b) * far, my = py + Math.sin(b) * far * 0.7; if (mr > 1.5) put({ x: mx, y: my, r: mr, kind: KINDS.rock, seed: moonSeed(i * 9 + m), col: WORLD.ink[1], ...to }); else { layer = 2; dot(mx, my, Math.max(0.8, mr), '#c9cfe6', 0.85 * fa / dim); } } });
      for (const { at: b, glow, dots, spots } of d.rings) { ways.push({ x, y, r: b * R, ky, kind: 1, k: L.belt[1] * fa, seed: s.id % 7, col: glow ?? L.belt[0] }); layer = 0; if (spots) { const few = R < 60 ? 2 : 1; for (let i = 0; i < spots.length; i += few) { const a = spots[i][0] + t * 0.04, q = b * R * spots[i][1]; dot(x + Math.cos(a) * q, y + Math.sin(a) * q * ky, 0.5 + (i % 4) * 0.22, dots[i % 3 ? 0 : 1], 0.8 * fa / dim); } continue; } const n = Math.round(24 + b * R * 1.4); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.04 + (i * 7 % 5) * 0.02, j = 1 + ((i * 13) % 7 - 3) * 0.02; dot(x + Math.cos(a) * b * R * j, y + Math.sin(a) * b * R * ky * j, 0.5 + (i % 4) * 0.22, dots[i % 3 ? 0 : 1], 0.75 * fa / dim); } }
    }
    if (ball > 0) { const one = (dx, dy, q, k) => worlds.push({ x: x + dx, y: y + dy, r: r * q, kind: starKind(k), seed: s.id % 9, col: SUNS[k], lx: 0, ly: 0, lit: ball * dim });
      if (s.star === 'twin') { const a = t * 0.25 + d.spin, u = Math.cos(a) * r, v = Math.sin(a) * r, two = [[u * 0.62, v * 0.62, 0.75, 'yellow'], [-u * 0.95, -v * 0.95, 0.5, 'red']]; if (v > 0) two.reverse(); for (const o of two) one(...o); } else one(0, 0, s.star === 'hole' ? HOLE_SIZE : 1, s.star); }
    worlds.push(...front);
  }
  const real = () => !!cx.glWorldsOn?.();
  function drawSystem(s, x, y, r, R, c, t, calm = false) {
    const d = detailOf(s), close = R > 22, closer = R > 55, tw = (i) => 0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.7 + s.id);
    if (real()) drawReal(s, x, y, r, R, t); else { layer = 0;
    // a nebula behind it
    if (d.cloud.length && R > 10) for (let i = 0; i < d.cloud.length; i += closer ? 1 : 3) { const [u, v, w] = d.cloud[i]; dot(x + u * R, y + v * R, 1 + w * (closer ? 2.4 : 1.2), w > 0.5 ? C['mood-lilac'] : C['mood-rose'], 0.12 + 0.12 * tw(i)); }
    // orbits, belts and planets, flattened a little so the system lies in a plane
    if (close) { const fa = Math.min(1, (R - 22) / 30), ky = d.tilt;
      for (const p of d.planets) { const n = Math.round(14 + p.orb * R * 0.5); for (let i = 0; i < n; i++) { const a = i / n * TAU; dot(x + Math.cos(a) * p.orb * R, y + Math.sin(a) * p.orb * R * ky, 0.6, C['dot-soft'], 0.18 * fa); } }
      for (const { at: b, plain, spots } of d.rings) { if (spots) { for (let i = 0; i < spots.length; i += 2) { const a = spots[i][0] + t * 0.04, q = b * R * spots[i][1]; dot(x + Math.cos(a) * q, y + Math.sin(a) * q * ky, 0.7 + (i % 3) * 0.25, plain[i % 4 ? 0 : 1], 0.6 * fa); } continue; } const n = Math.round(24 + b * R * 1.4); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.04 + (i * 7 % 5) * 0.02, j = 1 + ((i * 13) % 7 - 3) * 0.012;
        dot(x + Math.cos(a) * b * R * j, y + Math.sin(a) * b * R * ky * j, 0.7 + (i % 3) * 0.25, plain[i % 4 ? 0 : 1], 0.55 * fa); } }
      for (const p of d.planets) { const a = p.a0 + t * p.sp * 0.3, px = x + Math.cos(a) * p.orb * R, py = y + Math.sin(a) * p.orb * R * ky, pr = Math.max(1.2, p.size * R);
        layer = 0; if (closer) halo(px, py, pr * 3, p.col, 0.35 * fa);
        layer = 1; dot(px, py, pr, p.col, fa);
        layer = 2; if (closer) { const sx = px - x, sy = py - y, l = Math.hypot(sx, sy) || 1; dot(px + sx / l * pr * 0.35, py + sy / l * pr * 0.35, pr * 0.75, C['night-900'], 0.5 * fa);   // its night side, away from the star
          if (p.ringed) for (let i = 0; i < 18; i++) { const b = i / 18 * TAU; dot(px + Math.cos(b) * pr * 1.9, py + Math.sin(b) * pr * 0.55, 0.7, '#e6dcc0', 0.7 * fa); }
          for (let m = 0; m < p.moons; m++) { const b = t * (0.9 + m * 0.4) + m * 2.1, mr = pr * (1.8 + m * 0.7); dot(px + Math.cos(b) * mr, py + Math.sin(b) * mr * 0.7, Math.max(0.8, pr * 0.22), '#c9cfe6', 0.85 * fa); } } } }
    // the star, by kind
    layer = 0; halo(x, y, r * (calm ? 5.5 : 4.5), c, s.star === 'hole' ? 0.18 : calm ? 0.5 : 0.3); layer = 1;
    if (s.star === 'hole') {   // a dark heart with a turning disc of dots
      const n = closer ? 60 : close ? 36 : 14; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 1.2, rr = r * (1.6 + (i % 3) * 0.35); dot(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.38, i % 3 ? 0.8 : 1.2, i % 2 ? C['mood-rose'] : C['mood-amber'], 0.5 + 0.5 * tw(i)); }
      layer = 2; dot(x, y, r * 0.95, '#000', 1); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.7, C['mood-rose'], 0.9); }
    } else {
      dot(x, y, r, c, 1); layer = 2; dot(x - r * 0.25, y - r * 0.25, r * 0.45, '#fff', 0.55); layer = 1;   // a hot spot
      // its corona: twinkling dots round it, more when close
      const n = closer ? 28 : close ? 16 : calm ? 0 : 8; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.15, rr = r * (1.5 + 0.5 * tw(i)); dot(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 0.7, c, 0.35 + 0.5 * tw(i + 3)); }
      if (s.star === 'twin') { const a = t * 0.8 + d.spin, o = r * 1.6; dot(x + Math.cos(a) * o, y + Math.sin(a) * o, r * 0.65, C['mood-amber'], 1); dot(x + Math.cos(a) * o, y + Math.sin(a) * o, r * 0.3, '#fff', 0.5); }
      if (s.star === 'blue') { const ph = t * 0.5 + s.id * 0.37, f = ph % 1; if (f < 0.4) { const a = d.spin + Math.floor(ph) * 2.4, g = f / 0.4; for (let i = 1; i < 7; i++) dot(x + Math.cos(a) * r * (1 + i * 0.55 * g), y + Math.sin(a) * r * (1 + i * 0.55 * g), 1.1 - i * 0.1, C['mood-sky'], (1 - g) * (1 - i / 8)); } }   // a flare now and then
      if (s.star === 'pulsar') { const a = t * 2.2 + d.spin, len = closer ? R * 0.9 : close ? R * 0.7 : r * 6; for (const sg of [1, -1]) for (let i = 2; i < 16; i++) { const l = r + (len - r) * i / 15; dot(x + Math.cos(a) * l * sg, y + Math.sin(a) * l * sg, 0.9, C['mood-lilac'], 0.85 * (1 - i / 17)); } }
      if (s.star === 'red') dot(x, y, r * 0.6, C['mood-rose'], 0.25 + 0.2 * tw(1));
    } }
    // the specials, told by a mark of dots; a battle zone's prize system by five amber dots going round (choice)
    layer = 2;
    if (s.prize) { const h = war?.prizes.get(s.id), pc = h >= 0 ? TEAMS[h].color : C['mood-amber'], ro = r * 3.2 + (closer ? 6 : 0) + 3; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - t * 0.8; dot(x + Math.cos(a) * ro, y + Math.sin(a) * ro, 1.7, pc, 0.95); } }   // held: in the holder's colour (step 4b)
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
    if (glide) { const u = Math.max(0, Math.min(1, (now - glide.t) / 420)), e = u * u * (3 - 2 * u); cam.x = glide.x + (glide.to.x - glide.x) * e; cam.y = glide.y + (glide.to.y - glide.y) * e; cam.z = glide.z * (glide.to.z / glide.z) ** e; if (u >= 1) glide = null; }
    if (picked >= 0 && tooFar(picked)) pick(-1);
    if (cam.z < AFAR) inPart = '';
    placeRoom(now, !goal); const t = now / 1000, k = scale(); gpu(); if (gd) drawCard(now); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = 1; if (gd) { cx.clearRect(0, 0, W, H); gd.begin(W, H, dpr, C['night-900']); } else { cx.fillStyle = C['night-900']; cx.fillRect(0, 0, W, H); }
    const ox = room.x - cam.x * k, oy = room.y - cam.y * k; if (gd) gd.sky.view = { x: cam.x, y: cam.y, z: k * dpr };
    const slabs = tact !== 'stars'; if (slabs && gd) try { sectors.paint(gd.gl, seen(), tact === 'grid', cv.width, cv.height); } catch (e) { if (!gd.gl.isContextLost()) { tries = 0; console.warn(e); } gd.lost = true; }
    else if (slabs) sectors.draw(cx, seen(), tact === 'grid');   // under all the dots
    else for (const [x0, y0, s, c] of dust) { const [x, y] = V(x0, y0); dot(ox + x * k, oy + y * k, 0.8 + s * 0.6, s > 0.8 ? '#cfd8ff' : c, 0.06 + 0.12 * s); }
    // the walls, as dots; a wall open for you: mint and calm (choice). Each island's border in its team's colour
    // (no one else jumps in), the ion veil across it, the Warden line round its two gates, the gravity rift round the core
    // a wall along an outline: dots that breathe, walking slowly round
    const along = (pts, col, a0, spin) => { const n = pts.length, sh = ((t * spin * n) % n + n) % n;
      for (let i = 0; i < n; i++) { const p = pts[Math.floor(i + sh) % n], [x0, y0] = V(p[0], p[1]); dot(ox + x0 * k, oy + y0 * k, 1.3, col, a0 * (0.55 + 0.45 * Math.sin(i / n * TAU * 7 + t) ** 2)); } };
    const ringAt = (gx, gy, rr, col, a0, n, spin) => { const [x0, y0] = V(gx, gy); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * spin; dot(ox + (x0 + Math.cos(a) * rr) * k, oy + (y0 + Math.sin(a) * rr) * k, 1.3, col, a0 * (0.55 + 0.45 * Math.sin(a * 7 + t) ** 2)); } };
    const wallCol = (w) => (opened?.has(w) ? C['mood-mint'] : WALL_COLOUR[w]), wallA = (w) => (opened?.has(w) ? 0.35 : 0.6);
    const afar = slabs && cam.z < 1.7;   // the whole galaxy in sectors stays calm: the veils and the gates' rings show from near (choice)
    for (let q = 0; q < ARMS; q++) {
      const [gx0, gy0] = islandAt(q), ia = islandAngle(q), up = ISLAND.size * shapeAt(shapes.island, TAU / 4) * 0.98, dn = ISLAND.size * shapeAt(shapes.island, -TAU / 4) * 0.98;
      if (!slabs) along(edge('island', q, 0.022, Math.round(120 + ISLAND.size * k / 6)), TEAMS[q].color, 0.5, q % 2 ? 0.002 : -0.002);
      if (!slabs) along(edge('wild', q, 0.018, Math.round(40 + WILD.len * k / 3)), TEAMS[q].color, 0.35, q % 2 ? 0.003 : -0.003);   // the team's wilds: its own, thinner
      if (afar) continue;
      // the ion veil: across the island, from edge to edge, between its home side and its gate side
      const n = Math.max(12, Math.round((up + dn) * k / 5));
      for (let i = 0; i <= n; i++) { const v = -dn + i / n * (up + dn), [gx, gy] = putAt(gx0, gy0, ia, 0, v), [x, y] = V(gx, gy); dot(ox + x * k, oy + y * k, 1.3, wallCol('veil'), wallA('veil') * (0.6 + 0.4 * Math.sin(i + t * 2) ** 2)); }
      for (const gid of gal.islands?.[q]?.gates ?? []) { if (!isKnown(gid)) continue; const s0 = gal.systems[gid]; ringAt(s0.x, s0.y, 0.032, wallCol('warden'), wallA('warden'), 18, 0.3); }
    }
    // the fairs: a chain of coloured lights that run round each, no team's own (fairs.js)
    fairRims ??= gal.fairs.map((_, q) => chain(sectors.rim(`fair${q}`), 0.026)); for (const l of fairRims) drawBulbs((x, y, r, c, a) => dot(ox + x * k, oy + y * k, r, c, a), l.map(([x, y]) => V(x, y)), t, Math.max(1.3, Math.min(3, k / 260)));
    along(slabs ? rift ??= sectors.rim('core') : edge('core', 0, 0.025, Math.round(90 + CORE.size * k / 3)), wallCol('rift'), wallA('rift'), -0.003);
    // lanes
    const onRoute = new Set(); if (route) for (let i = 1; i < route.length; i++) onRoute.add(Math.min(route[i - 1], route[i]) * 1000 + Math.max(route[i - 1], route[i]));
    const neon = real() && look === 'neon', laneA = real() ? GALAXY_LOOKS[look].lane : 0.35;   // in Neon a light runs along each lane
    for (const [i, j] of gal.lanes) { const a = gal.systems[i], b = gal.systems[j], [au, av] = V(a.x, a.y), [bu, bv] = V(b.x, b.y), ax = ox + au * k, ay = oy + av * k, bx = ox + bu * k, by = oy + bv * k;
      if ((ax < -40 && bx < -40) || (ax > W + 40 && bx > W + 40) || (ay < -40 && by < -40) || (ay > H + 40 && by > H + 40)) continue;
      if (!isKnown(i) || !isKnown(j)) continue;   // the ways into the dark come after
      const lit = onRoute.has(i * 1000 + j); dim = slabs && !lit ? Math.max(sectors.dim(i, cam.z), sectors.dim(j, cam.z)) : 1; const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (lit ? 6 : 8)));
      for (let q = 1; q < n; q++) dot(ax + (bx - ax) * q / n, ay + (by - ay) * q / n, lit ? 1.8 : 1.1, lit ? C.dot : C['dot-soft'], lit ? 0.95 : neon ? laneA + 0.6 * (((q / n - t * 0.12 + i * 0.37) % 1 + 1) % 1) ** 9 : laneA); }
    for (const w of waysNow()) { const a = gal.systems[w.from], [au, av] = V(a.x, a.y), [bu, bv] = V(w.x, w.y), ax = ox + au * k, ay = oy + av * k, bx = ox + bu * k, by = oy + bv * k; if (bx < -40 || bx > W + 40 || by < -40 || by > H + 40) continue;
      dim = slabs && w.to !== picked ? sectors.dim(w.from, cam.z) : 1; const n = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) / 8)), on = w.to === picked;
      for (let q = 1; q < n; q++) dot(ax + (bx - ax) * q / n, ay + (by - ay) * q / n, on ? 1.6 : 1.1, on ? C.dot : C['dot-soft'], (on ? 0.95 : 0.4) * (1 - 0.6 * q / n));
      if (k > 300) { const r = on ? 7 : 4.5; for (let q = 0; q < 8; q++) { const a = q / 8 * TAU + t * 0.5; dot(bx + Math.cos(a) * r, by + Math.sin(a) * r, 1.1, on ? C.dot : C['ink-muted'], 0.35 + 0.35 * Math.sin(t * 2 + w.to) ** 2); } } }
    dim = 1;
    // systems: more dots and effects the closer you look (Phex: "using a bit more dots and effects", "getting more detailed when zooming in")
    const big = Math.max(1.4, Math.min(2.6, k / 200)) * (slabs ? 0.72 + 0.28 * Math.min(1, Math.max(0, (k - 200) / 400)) : 1);   // bigger on phones: Phex could not make out the systems
    const R = Math.min(0.035 * k, 130);                    // a system's own room on screen, in px
    // in the sectors a star is a small light, as in the designer, so every system's border shows; it grows to its size as you come close
    const lite = slabs ? 0.45 + 0.55 * Math.max(0, Math.min(1, (R - 30) / 50)) : 1;
    const starR = (s) => lite * (s.heart ? 5 : s.star === 'blue' ? 2.6 : s.star === 'red' ? 1.8 : 2.2) * big * (R > 40 ? 1 + (R - 40) / 70 : 1);
    for (const s of gal.systems) { if (s.own != null && s.own !== team) continue;   // another team's own-hall system: never shown
      const [u0, v0] = V(s.x, s.y), x = ox + u0 * k, y = oy + v0 * k, m = Math.max(20, R * 1.2); if (x < -m || x > W + m || y < -m || y > H + m) continue;
      if (!isKnown(s.id)) continue;
      const c = STAR_COLOUR[s.star], r = starR(s); dim = slabs && s.id !== here && s.id !== picked ? sectors.dim(s.id, cam.z) : 1;
      drawSystem(s, x, y, r, R, c, t, slabs && R < 30); layer = 2;
      const hr = Math.max(8 + 2 * big, R * 0.98), pr = Math.max(13 + 2 * big, R * 1.08);
      if (s.home != null) { const tc = TEAMS[s.home].color; for (let i = 0, n = Math.round(12 + hr / 4); i < n; i++) { const a = i / n * TAU - t * 0.4; dot(x + Math.cos(a) * hr, y + Math.sin(a) * hr, s.id === home ? 1.8 : 1.2, tc, s.id === home ? 1 : 0.6); } }
      // the Aerie (layout 5): a great ring station, two slow rings of the face's blue, wider than a home's (choice)
      if (s.aerie != null) for (const [rr, sz, sp] of [[hr * 1.25, 1.5, 0.15], [hr * 0.8, 1.1, -0.25]]) for (let i = 0, n = Math.round(14 + rr / 3); i < n; i++) { const a = i / n * TAU + t * sp; dot(x + Math.cos(a) * rr, y + Math.sin(a) * rr, sz, i % 4 ? C.dot : TEAMS[s.aerie].color, s.aerie === team ? 1 : 0.5); }
      // a Wing hall place (layout 6): a square of dots, gold for the top 3, the team's colour for the rest, dim while empty (choice)
      if (s.hall != null || s.own != null) { const c = s.own != null || s.hall > 3 ? TEAMS[s.arm]?.color ?? C.dot : C['mood-amber'], full = s.own != null || halls.has(s.id), q = hr * 0.9;
        if (full || !afar) for (let i = 0; i < 16; i++) { const e = i % 4 / 4, side = i >> 2, sx = [-1 + 2 * e, 1, 1 - 2 * e, -1][side], sy = [-1, -1 + 2 * e, 1, 1 - 2 * e][side]; dot(x + sx * q, y + sy * q, full ? 1.4 : 1, c, full ? 0.95 : 0.45); } }
      // a fair's hub: a ring of its lights
      if (s.fair != null && s.spot === 0) { const n = Math.max(12, Math.min(40, Math.round(hr * 1.1))); drawBulbs(dot, Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * hr * 1.1, y + Math.sin(i / n * TAU) * hr * 1.1]), t, R > 40 ? 2.2 : 1.3); }
      if (s.id === picked) for (let i = 0, n = Math.round(16 + pr / 4); i < n; i++) { const a = i / n * TAU + t * 0.6; dot(x + Math.cos(a) * pr, y + Math.sin(a) * pr, 1.6, C.dot, 1); } }
    // the race for everybody (race-live.js): its course in the three systems, each racer a light on it, and its jumps between them
    if (race?.looks) { layer = 2; dim = 1; const on = (id, p) => { const [x, y] = at(id), q = Math.max(R * 0.9, 7); return [x + p.x * q, y + p.y * q]; };
      if (R > 22) race.ids.forEach((id, i) => { const c = [C.dot, C['mood-mint'], C['mood-coral']][i]; for (const p of race.course(i, R > 60 ? 90 : 40)) { const [x, y] = on(id, p); dot(x, y, R > 60 ? 1.3 : 0.9, c, 0.5); } });
      for (const j of race.jumps()) { const a = at(j.from), b = at(j.to); for (let i = 0; i <= 14; i++) { const q = i / 14, near = Math.max(0, 1 - Math.abs(q - j.k * 1.2) * 3); dot(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, 1 + 2.4 * near, j.colour, (1 - j.k) * (0.35 + 0.65 * near)); } }
      for (const m of race.marks()) { const [x, y] = on(m.sys, m), s = Math.max(1.7, Math.min(5, R / 16)); dot(x, y, s * 1.9, m.colour, 0.3); dot(x, y, s, m.colour, 1); } }
    dim = 1; flush(); if (slabs) sectors.labels(cx, seen(), { isKnown, all: !known, war, you: at(here) });
    cx.globalAlpha = 1; cx.font = `400 ${12}px ${BRAND.font.text}`; cx.textAlign = 'center';
    // where people are (online): a ring of mint dots round the system and how many (choice: mint, the brand's "people" mood)
    for (const [id, n] of people) { if (!isKnown(id)) continue; const [x, y] = at(id); if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue; const pr = Math.max(11 + 2 * big, starR(gal.systems[id]) * 1.25);
      for (let i = 0, m = Math.round(10 + pr / 4); i < m; i++) { const a = i / m * TAU + t * 0.3; dot(x + Math.cos(a) * pr, y + Math.sin(a) * pr, 1.3, C['mood-mint'], 0.85); } }
    flush();
    cx.globalAlpha = 1; cx.textAlign = 'center';
    for (const [id, n] of people) { if (id === here || !isKnown(id)) continue; const [x, y] = at(id); cx.font = `400 11px ${BRAND.font.display}`; cx.fillStyle = C['mood-mint']; cx.fillText(String(n), x, y - Math.max(14 + 2 * big, R + 6)); }
    cx.font = `400 ${12}px ${BRAND.font.text}`;
    const [hx, hy] = at(here), you = people.get(here) > 1 ? txt('You +{n}', { n: people.get(here) - 1 }) : txt('You'), yy = hy - Math.max(16 + 2 * big, R + 8); if (slabs) { cx.strokeStyle = C['night-900']; cx.lineWidth = 3; cx.strokeText(you, hx, yy); } cx.fillStyle = TEAMS[team].color; cx.fillText(you, hx, yy);
    if (picked >= 0 && !afar && isKnown(picked)) { const [px, py] = at(picked); cx.font = `400 12px ${BRAND.font.display}`; cx.fillStyle = C.ink; cx.fillText(`${nameOf(gal.systems[picked])} ${codes[picked]}`, px, py + Math.max(26 + 2 * big, starR(gal.systems[picked]) * 2 + 20)); }   // its name and number only: the rest is on the side board
    drawBoard(t);
    // the version, how much your team has found, the connection: short lines at the bottom left, over the chat or the card, clear of the map
    for (const n of notes) { cx.font = `400 ${n.px}px ${BRAND.font.text}`; cx.textAlign = 'left'; if (n.pill) { cx.globalAlpha = 0.85; cx.fillStyle = C['night-800']; cx.beginPath(); cx.roundRect(n.left, n.top, n.right - n.left, n.bottom - n.top, 13); cx.fill(); }
      cx.globalAlpha = n.a; cx.fillStyle = n.col; cx.fillText(n.pill ? status?.() ?? n.text : n.text, n.left + (n.pill ? 12 : 0), n.bottom - (n.pill ? 8 : 4)); cx.globalAlpha = 1; }
    // close enough: each system's name and number
    if (k > (slabs ? 620 : 420)) { const written = slabs ? sectors.taken(seen()) : []; cx.fillStyle = C['ink-muted']; cx.font = `400 10px ${BRAND.font.text}`; for (const s of gal.systems) { if (s.id === picked || !isKnown(s.id) || (s.own != null && s.own !== team)) continue; if (slabs && sectors.dim(s.id, cam.z) < 1) continue; const [x, y] = at(s.id), name = `${s.name} ${codes[s.id]}`, ty = y + starR(s) * 1.7 + 12; if (x <= 0 || x >= W || y <= 0 || y >= H) continue;
      if (slabs) { const w = 3 + name.length * 2.7; if (written.some(([u, v, q]) => Math.abs(u - x) < w + q && Math.abs(v - ty) < 11)) continue; written.push([x, ty, w]); }   // no name on another one: come closer for the rest
      cx.fillText(name, x, ty); } }
    gd?.end();
  }
  // one picture and its number, in a colour; its words are its title (read out, shown on a long press)
  const cell = (icon, text, col, title, sign) => {
    const c = document.createElement('span'); c.className = 'gb-stat'; c.title = title; c.setAttribute('aria-label', title); c.dataset.icon = icon;
    Object.assign(c.style, { display: 'inline-flex', alignItems: 'center', gap: '4px', font: `400 15px/1 ${BRAND.font.display}`, color: col, whiteSpace: 'nowrap' });
    const i = document.createElement('i'); i.title = title; Object.assign(i.style, { display: 'inline-block', width: '28px', height: '28px', flex: 'none' }); c.append(i);
    if (text) { const b = document.createElement('b'); b.textContent = text; b.style.fontWeight = '400'; c.append(b); }
    c.paint = () => { const cv = dotIcon(i, icon); Object.assign(cv.style, { position: 'static', inset: 'auto', width: '100%', height: '100%', display: 'block' }); if (sign) dotSign(i, sign); };
    return c;
  };
  const opener = { veil: 'st-anchor', warden: 'monster', rift: 'st-gateway' };
  function fillBoard() {
    const s = gal.systems[picked], kn = isKnown(picked), p = kn ? playOf(s) : null;
    board.querySelector('.gb-name').textContent = nameOf(s); board.querySelector('.gb-at').textContent = codes[picked]; board.querySelector('.gb-at').hidden = !kn;
    board.querySelector('.gb-about').textContent = about(s);
    const stats = board.querySelector('.gb-stats'), rows = board.querySelector('.gb-rows'), made = [];
    stats.replaceChildren(); rows.replaceChildren();
    const put = (box, c) => { box.append(c); made.push(c); return c; };
    if (!kn) {   // a way into the dark: what following it costs (travel.js DISCOVER)
      const free = lit && s.zone === 'core', cost = free ? 0 : DISCOVER.ep; put(stats, cell('ep', String(cost), C['mood-peri'], free ? txt('Your team\'s beacon lights the core: discovering it takes no points') : txt('Discovering it takes {n} exploration points', { n: cost })));
      rows.hidden = true; return made;
    }
    // where you stand to it
    if (picked === here) put(stats, cell(picked === home ? 'home' : 'me', '', C['mood-mint'], lanesFromHome(picked)));
    else if (teleportOf(gal, here, picked)) put(stats, cell('teleport', '0', C.dot, txt('The Aerie\'s teleporter: there at once, for nothing')));
    else if (ferryOf(gal, here, picked)) put(stats, cell('teleport', '0', C.dot, txt('The ferry: there at once, for nothing')));
    else if (!gal.path(here, picked)) put(stats, cell('aerie', '', C['dot-soft'], lanesFromHome(picked)));
    else put(stats, cell('send', String(gal.path(here, picked).length - 1), C['dot-soft'], lanesFromHome(picked)));
    if (picked === home && picked !== here) put(stats, cell('home', '', TEAMS[team].color, txt('Your home')));
    if (s.aerie === team) put(stats, cell('merc', '', C.dot, txt('Your Aerie: rent mercs at its Merc dock')));
    if (s.hall != null) { const h = halls.get(s.id); put(stats, cell('hall', `#${s.hall}`, s.hall <= 3 ? C['mood-amber'] : TEAMS[s.arm].color, h ? txt('Place {hall}: [{tag}] {name}', { hall: s.hall, tag: longTag(s.arm, h.tag), name: h.name }) : txt('Place {hall}: empty. The {n} Wings with the most points have their halls on these places', { hall: s.hall, n: 15 }))); }
    if (s.own != null) put(stats, cell('hall', '', TEAMS[s.arm].color, txt('Your Wing\'s hall stands here when it has no place in the top 15')));
    if (s.arm >= 0 && s.arm !== team) put(stats, cell('gate', '', TEAMS[s.arm].color, txt('{name}\'s island: no jumping in, meet them in a battle zone', { name: TEAMS[s.arm].name }), 'nope'));
    // step 4b (war.js): where people fight, who holds a prize
    if (s.fair != null) put(stats, cell(FAIRS[s.fair].icon, '', C['mood-amber'], `${fairName(s)}: ${FAIRS[s.fair].about}`));
    if (s.zone === 'inner' || s.zone === 'core') put(stats, cell('attack', '', C['mood-coral'], s.zone === 'core' ? txt('Battles between teams: ships lost here are gone for good') : txt('Battles between teams: ships lost here come home in 10 minutes')));
    if (kn && s.prize) { const h = war?.prizes.get(s.id) ?? -1;
      put(stats, h >= 0 ? cell('treasure', '+10%', TEAMS[h].color, txt('Held by {name}: +10% mining for them. A team alone here for 3 minutes takes it', { name: TEAMS[h].name }))
        : cell('treasure', '+10%', C['mood-amber'], txt('Nobody holds it: a team alone here for 3 minutes takes it, +10% mining for that team'))); }
    const pn = people.get(picked) ?? 0; if (pn) put(stats, cell('group', String(pn), C['mood-mint'], txn(pn, '{n} player here', '{n} players here')));
    if (p) {   // what its zone and special do (zones.js): monsters, pirates, the deposits it adds
      const more = p.monN > 1 ? ` +${Math.round(p.monN * 100 - 100)}%` : '';
      put(stats, p.monN ? cell('monster', `×${p.monHp}${more}`, C['mood-coral'], txt('Monsters {monHp}x as tough{more}', { monHp: p.monHp, more: more ? txt(', {list} more of them', { list: more.trim() }) : '' }))
        : cell('monster', '', C['ink-muted'], txt('Calm: no monsters'), 'nope'));   // the Aerie
      put(stats, p.pirates ? cell('pirates', `×${p.pirates}${p.raidN ? ` +${p.raidN}` : ''}`, C['mood-rose'], txt('Pirates raid {pirates}x as often{more}', { pirates: p.pirates, more: p.raidN ? txt(', {raidN} more in each raid', { raidN: p.raidN }) : '' }))
        : cell('pirates', '', C['ink-muted'], txt('Safe: no pirates'), 'nope'));
      for (const [k, n] of Object.entries(p.deposits)) put(stats, cell(k, `+${n}`, RES_COLOUR[k], txn(n, '{n} more {k} deposit', '{n} more {k} deposits', { k: txt(k) })));
    }
    const line = () => { const r = document.createElement('div'); r.className = 'gb-row'; Object.assign(r.style, { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 9px' }); rows.append(r); return r; };
    const w = kn ? gateOf(gal, picked) : null;
    if (w) {   // a gate of a wall: which wall, open for your team or what opens it
      const r = line(); r.title = gateText(picked);
      const wc = put(r, cell('gate', WALLS[w].name, WALL_COLOUR[w], gateText(picked))); wc.style.font = `500 14px/1 ${BRAND.font.text}`;
      put(r, opened?.has(w) ? cell('send', '', C['mood-mint'], w === 'warden' ? txt('Open for you') : txt('Open for your team')) : cell(opener[w], '', C['mood-amber'], gateText(picked)));
    }
    const ru = kn ? ruinsOf(gal, picked) : [];
    if (ru.length) {   // the core's ruins (ancients.js): each kind with how many, then what their repair costs in rare resources
      const r = line(); r.title = ruinText(picked); const n = {}, cost = {};
      for (const k of ru) { n[k] = (n[k] ?? 0) + 1; for (const [res, v] of Object.entries(STRUCT[k].cost)) cost[res] = (cost[res] ?? 0) + v; }
      for (const [k, m] of Object.entries(n)) put(r, cell(`st-${k}`, m > 1 ? `×${m}` : '', C['mood-lilac'], `${STRUCT[k].name}: ${STRUCT[k].about}`));
      for (const res of ['crystal', 'antimatter']) if (cost[res]) put(r, cell(res, String(cost[res]), RES_COLOUR[res], txt('{cost} {what} to repair them all', { cost: cost[res], what: txt(res) })));
    }
    if (war) {   // the war score, every team (step 4b)
      const r = line(); r.title = txt('War score: 1 a prize held an hour, 5 a mothership beaten in a battle zone, 10 in the core');
      for (const t of TEAMS) put(r, cell('attack', String(war.war[t.id] ?? 0), t.color, txt('{name}: war score {war}', { name: t.name, war: war.war[t.id] ?? 0 }))).dataset.war = t.id;
    }
    rows.hidden = !rows.children.length;
    return made;
  }
  // a little galaxy: the zones' rings, the picked system lit, you in mint
  let nameFit = '';
  function drawWhere() {
    const S = 44, d = Math.min(2, devicePixelRatio || 1); if (where.width !== S * d) { where.width = S * d; where.height = S * d; }
    wx.setTransform(d, 0, 0, d, 0, 0); wx.clearRect(0, 0, S, S);
    const s = gal.systems[picked], k = 20, ring = (r, col, a) => { const n = Math.max(6, Math.round(r * k * 1.2)); wx.fillStyle = col; wx.globalAlpha = a; for (let i = 0; i < n; i++) { const t = i / n * TAU; wx.beginPath(); wx.arc(S / 2 + Math.cos(t) * r * k, S / 2 + Math.sin(t) * r * k, 0.8, 0, TAU); wx.fill(); } };
    const blob = (pts, col, a) => { wx.fillStyle = col; wx.globalAlpha = a; for (const [x, y] of pts) { const [u, v] = V(x, y); wx.beginPath(); wx.arc(S / 2 + u * k, S / 2 + v * k, 0.8, 0, TAU); wx.fill(); } };
    for (let q = 0; q < ARMS; q++) { const mine = s.arm === q && (s.zone === 'rim' || s.zone === 'outer'); blob(edge('island', q, 0, 13), TEAMS[q].color, mine ? 1 : 0.35); }
    for (let q = 0; q < ARMS; q++) { const mine = s.zone === 'inner' && s.front === q; blob(edge('front', q, 0, 8), C.ink, mine ? 0.9 : 0.25); }
    for (let q = 0; q < ARMS; q++) { const mine = s.zone === 'wild' && s.arm === q; blob(edge('wild', q, 0, 5), TEAMS[q].color, mine ? 1 : 0.3); }
    blob(edge('core', 0, 0, 9), C['mood-coral'], s.zone === 'core' ? 0.9 : 0.3);
    const pin = (i, r, col) => { const q = gal.systems[i]; wx.globalAlpha = 1; wx.fillStyle = col; wx.beginPath(); wx.arc(S / 2 + V(q.x, q.y)[0] * k, S / 2 + V(q.x, q.y)[1] * k, r, 0, TAU); wx.fill(); };
    if (here !== picked) pin(here, 1.6, C['mood-mint']);
    pin(picked, 2.6, isKnown(picked) ? STAR_COLOUR[s.star] : C['ink-muted']);
    wx.globalAlpha = 1;
  }
  // placed each frame: on its side at the right between the top and the skills, upright the bottom half
  let snugFor = '', fitFor = '', boardFor = null, cells = [], warKey = 0;
  function drawBoard(t) {
    if (picked < 0 || !isOpen) { board.hidden = true; return; }
    const s = gal.systems[picked], key = `${picked}|${here}|${home}|${known?.size}|${opened?.size}|${people.get(picked) ?? 0}|${warKey}`, wasHidden = board.hidden;
    if (boardFor !== key) { boardFor = key; cells = fillBoard(); drawWhere(); }
    board.hidden = false;
    if (wasHidden || cells.some((c) => !c.painted)) for (const c of cells) if (c.isConnected) { c.paint(); c.painted = true; }
    const rect = (id) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r?.width ? r : null; };
    const mm = rect('minimap'), comp = rect('compass'), column = comp && comp.width < 80, row = ['cams', column ? '' : 'compass', 'camsFold'].map(rect).filter(Boolean), sk = row.length ? { top: Math.min(...row.map((r) => r.top)) } : null, keys = rect('skills'), chat = rect('chatBar'), gz = counters(), up = H > W * 1.1;
    let top, bottom, low = false, PH = 0; const headEl = board.querySelector('.gb-head');
    if (up) {
      // upright: right over the row of places, beside the map's keys, as tall as it has to be and never more than the lower half
      const left = keys ? Math.round(keys.right + 10) : 8; top = Math.round(H / 2); bottom = Math.min(sk ? sk.top : H, chat && chat.top > top ? chat.top : H) - 8; const as = `${boardFor}|${W}|${H}`; if (snugFor === as && picked >= 0 && board.scrollHeight > board.clientHeight + 2) { const a = board.querySelector('.gb-about'), less = about(gal.systems[picked], false); if (a.textContent !== less) a.textContent = less; } /* still too much: its belt goes unsaid, the picture shows it */ if (snugFor !== as && !wasHidden && fitFor === as && board.scrollHeight > board.clientHeight + 2) snugFor = as; fitFor = as; /* a lot to say: a smaller picture */ low = bottom - top < 170 || snugFor === as; PH = low ? 56 : H < 800 ? 84 : 96;
      Object.assign(board.style, { left: `${left}px`, right: `${column ? Math.round(W - comp.left + 10) : 8}px`, width: 'auto', top: 'auto', bottom: `${Math.round(H - bottom)}px`, maxHeight: `${Math.max(120, bottom - top)}px`, gap: low ? '4px 10px' : '10px 12px', padding: low ? '5px 10px' : '12px', gridTemplateColumns: `${PH}px minmax(0, 1fr)`,
        gridTemplateAreas: '"pre head" "stats stats" "rows rows"' });   // the picture with the name beside it, the numbers over the whole width under both
      Object.assign(headEl.style, { flexFlow: 'row wrap', justifyContent: 'flex-start', alignContent: 'center', alignItems: 'center', gap: low ? '2px 8px' : '5px 8px' }); headEl.firstChild.style.flexBasis = '100%';
      board.querySelector('.gb-stats').style.gap = low ? '4px 14px' : '8px 14px';
      Object.assign(where.style, { gridArea: 'pre', width: low ? '22px' : '32px', height: low ? '22px' : '32px', placeSelf: 'end', margin: '3px' });   // where it lies: in the picture's corner
    } else {
      const right = mm ? Math.max(8, W - mm.right) : 8, clear = Math.max(0, ...['cam-me', 'cam-full', 'cam-help'].map((id) => rect(id)?.right ?? 0)) + 8, bw = Math.max(190, Math.min(300, W * 0.4, W - right - clear));   // never on your frame and its buttons (a narrow window)
      top = mm ? mm.top : 10; if (gz && gz.right > W - right - bw) top = Math.max(top, gz.bottom + 6);   // below the counters where they reach over
      bottom = sk ? sk.top - 10 : H - 10;
      PH = Math.round(Math.max(64, Math.min(112, (bottom - top) - 230)));
      Object.assign(headEl.style, { flexFlow: 'column', justifyContent: 'center', alignContent: '', alignItems: '', gap: '2px' }); headEl.firstChild.style.flexBasis = ''; Object.assign(where.style, { gridArea: 'where', width: '44px', height: '44px', placeSelf: 'center auto', margin: 0 });
      Object.assign(board.style, { gap: '8px 10px', padding: '10px 12px', left: 'auto', right: `${right}px`, width: `${bw}px`, top: `${top}px`, bottom: 'auto', maxHeight: `${Math.max(120, bottom - top)}px`,
        gridTemplateColumns: '44px minmax(0, 1fr)', gridTemplateAreas: '"pre pre" "where head" "stats stats" "rows rows"' });
    }
    // a long name gets smaller until it fits
    const nm = board.querySelector('.gb-name'), room = `${picked}|${nm.textContent}|${board.clientWidth}|${up}`;
    if (nameFit !== room && nm.clientWidth) { nameFit = room; let px = 16; do nm.style.fontSize = `${px}px`; while (nm.scrollWidth > nm.clientWidth && --px >= 9); }
    // the preview: the system up close, drawn with the map's own dots into its canvas
    const PW = Math.max(60, Math.round(pre.clientWidth || 120)), d = Math.min(2, devicePixelRatio || 1), k = Math.min(PW, PH) / 84;
    if (pre.width !== PW * d || pre.height !== PH * d) { pre.width = PW * d; pre.height = PH * d; pre.style.height = `${PH}px`; }
    if (real() && isKnown(picked)) { card = { s, PW, PH, d, k }; return; }   // drawn on the GPU, before the next frame
    card = null; cardFor = '';
    px2.setTransform(d, 0, 0, d, 0, 0); px2.globalAlpha = 1; px2.fillStyle = C['night-900']; px2.fillRect(0, 0, PW, PH);
    cx = px2; layer = 0;
    if (isKnown(picked)) drawSystem(s, PW / 2, PH / 2, (s.heart ? 9 : 6) * k, 60 * k, STAR_COLOUR[s.star], t);
    else { dot(PW / 2, PH / 2, 3, C['ink-muted'], 0.8); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.3; dot(PW / 2 + Math.cos(a) * 18 * k, PH / 2 + Math.sin(a) * 18 * k, 1.2, C['dot-soft'], 0.5); } }   // not found yet: a grey dot in a ring
    flush(); cx = pen;
  }
  // the card's picture in the map's look, some fifteen times a second. Another system's never stands there: it is night until its own has come
  let card = null, cardFor = '', cardAt = 0;
  function drawCard(now) {
    const o = board.hidden || !real() ? null : card, key = o ? `${o.s.id}|${o.PW}|${o.PH}|${look}` : ''; if (now - cardAt < 66 && key === cardFor) return;
    const night = () => { if (!o || key === cardFor) return; px2.setTransform(1, 0, 0, 1, 0, 0); px2.globalAlpha = 1; px2.fillStyle = C['night-900']; px2.fillRect(0, 0, pre.width, pre.height); }; night();
    if (!gd.aside(px2, o?.PW, o?.PH, o?.d, C['night-900'], o && (() => { const { s, PW, PH, d, k } = o; cx.setTransform(d, 0, 0, d, 0, 0); dim = 1; drawSystem(s, PW / 2, PH / 2, (s.heart ? 9 : 6) * k, 60 * k, STAR_COLOUR[s.star], now / 1000); flush(); }))) return;
    night(); cardFor = key; cardAt = now;
  }
  // one loop while open; a resize draws at once, so the cleared canvas never shows (it flickered on phones)
  function draw(now) { if (tact === '3d') show3d(now); else render(now); if (isOpen) raf = requestAnimationFrame(draw); }
  // in 3D (Phex: "just add it to the existing view toggle button"). It opens as a fight's View does (docs/lms/battles.md, "The freeze on View")
  let g3 = null, making = null, up3 = false, flat = LAYERS[0]; const wait3 = document.createElement('p'); wait3.className = 'fp-wait'; wait3.setAttribute('role', 'status');
  const doing = (what) => { try { window.Android?.doing?.(what); } catch { /* an older app */ } }, least = () => Math.min(W, H);
  async function open3d() {
    pick(-1); inPart = ''; glide = null; board.hidden = true; up3 = false; el.append(wait3); el.classList.add('deep', 'coming'); wait3.textContent = txt('Flying in…'); doing('3D galaxy: loading');
    try {
      making ??= import('./galaxy-3d.js').then((m) => m.createGalaxy3d({ host: el, before: wait3, gal, zone: sectors.zone, frame: sectors.frame, nameOf: (s) => (isKnown(s.id) ? nameOf(s) : '') }));
      g3 = await making; if (tact !== '3d' || !isOpen || up3) return; doing('3D galaxy: setting up');
      g3.show(() => ({ team, here, home, known, people, look }), { x: cam.x * sc + cam.y * ss, y: cam.y * sc - cam.x * ss, span: least() / scale() }); up3 = true; wait3.textContent = '';
    } catch (e) { console.warn('galaxy in 3D:', e?.message ?? e); making = null; if (tact === '3d') { setLayer(flat); onFail(); } }
  }
  function show3d(now) { if (!up3) return; if (g3.frames < 3) doing(`3D galaxy: frame ${g3.frames + 1}`); g3.draw(now ?? performance.now()); if (g3.frames === 3) { doing('3D galaxy: running'); el.classList.remove('coming'); } }
  function shut3d() { if (up3) { const p = g3.spot; [cam.x, cam.y] = V(p.x, p.y); cam.z = Math.max(0.8, Math.min(MAX_Z, least() / (p.span * room.k))); clampCam(); } up3 = false; el.classList.remove('deep', 'coming'); wait3.textContent = ''; doing('the map'); }
  function setLayer(l) {
    const was = tact; tact = LAYERS.includes(l) ? l : LAYERS[0]; if (tact !== '3d') flat = tact;
    if (tact === '3d' && !isOpen) tact = flat; else if (tact === '3d' && was !== '3d') open3d(); else if (was === '3d' && tact !== '3d') { shut3d(); lookedAt = 0; }
    onLayer(tact);
  }
  // what a system is, for the line under its name on the map
  // a gate system: which wall, and how it opens (walls.js)
  const gateText = (i) => { const w = gateOf(gal, i); if (!w) return ''; return opened?.has(w) ? w === 'warden' ? txt('{name} gate · open for you', { name: WALLS[w].name }) : txt('{name} gate · open for your team', { name: WALLS[w].name }) : txt('{name} gate · {more}', { name: WALLS[w].name, more: w === 'veil' ? txt('build a veil anchor here') : w === 'warden' ? txt('beat its Warden') : txt('repair its ancient gate') }); };
  // the core's ruins (ancients.js), step 4a
  const ruinText = (i) => { const r = ruinsOf(gal, i); return r.length ? txt('Ruins: {list} · repair them with crystal and antimatter', { list: r.map((k) => lower(STRUCT[k].name)).join(', ') }) : ''; };
  const nameOf = (s) => (!isKnown(s.id) ? txt('Unknown system') : s.own != null ? txt('Your hall') : s.hall != null ? (halls.has(s.id) ? `[${longTag(s.arm, halls.get(s.id).tag)}]` : txt('Hall place {hall}', { hall: s.hall })) : s.name);
  // the counters as drawn (their box is taller than the rings that show)
  const counters = () => { let r = null; for (const e of document.querySelectorAll('#gauges [data-res]:not([hidden])')) { const q = e.getBoundingClientRect(); if (!q.width) continue;
    r = r ? { left: Math.min(r.left, q.left), right: Math.max(r.right, q.right), bottom: Math.max(r.bottom, q.bottom) } : { left: q.left, right: q.right, bottom: q.bottom }; } return r; };
  // the lines of text and where they stand
  function notesNow() {
    const out = [], says = status?.(), foot = Math.min(...['chatBar', 'chat', ...(H > W ? ['cams', 'compass'] : ['skills'])].map((id) => [id, document.getElementById(id)?.getBoundingClientRect()]).filter(([id, r]) => r?.width && (id !== 'compass' || r.width > 80)).map(([, r]) => r).map((r) => r.top), !board.hidden && H > W * 1.1 ? board.getBoundingClientRect().top : H, H);
    let y = foot - 8; const line = (text, px, col, a, pill, isVer) => { main.font = `400 ${px}px ${BRAND.font.text}`; const h = pill ? 26 : px + 5, left = Math.max(12, notesLeft()); out.push({ text, px, col, a, pill, ver: isVer, left, right: left + main.measureText(text).width + (pill ? 24 : 0), top: y - h, bottom: y }); y -= h; };
    if (says) line(says, 13, C['mood-amber'], 0.95, true); else if (known) line(txt('You know {n} of {n2} systems', { n: known.size, n2: gal.systems.filter((q) => !hidden(q.id)).length }), 12, C['ink-muted'], 0.95);
    if (ver) { const bits = ver.split(' · '), at = bits.length > 3 ? 3 : bits.length; if (bits.length > at) line(bits.slice(at).join(' · '), 10, C['mood-amber'], 0.6, false, true); line(bits.slice(0, at).join(' · '), 10, C['mood-amber'], 0.6, false, true); }
    return out;
  }
  const notesLeft = () => (H > W && document.getElementById('skills')?.getBoundingClientRect().right + 8 || parseFloat(getComputedStyle(document.getElementById('hud') ?? document.body).paddingLeft) || 0) + 4;
  // one short line: star, zone, special (the layout is in the preview; the rest are pictures)
  const place = (s) => (s.arm >= 0 ? (s.zone === 'wild' ? txt('{name} wilds', { name: TEAMS[s.arm].name }) : txt('{name} island', { name: TEAMS[s.arm].name })) : s.fair != null ? fairName(s) : ZONE_NAME[s.zone]);
  const about = (s, belt = true) => !isKnown(s.id) ? txt('A way into the dark: follow it to discover what is there') : s.heart ? txt('The middle of the galaxy') : s.aerie != null ? txt('{name} Aerie · the Merc dock', { name: TEAMS[s.aerie].name }) : s.hall != null ? txt('Wing hall place {hall}{more}', { hall: s.hall, more: halls.has(s.id) ? ` · ${halls.get(s.id).name}` : txt(' · empty') }) : s.own != null ? txt('Your Wing\'s own hall') : [STARS[s.star].name, place(s), belt && BELT_NAMES[planOf(s).made.belts[0]], s.special && SPECIALS[s.special].name, s.landing && txt('Landing'), s.prize && txt('Prize')].filter(Boolean).join(' · ');
  const lanesFromHome = (i) => (i === here ? (i === home ? txt('Your home') : txt('You are here')) : !gal.path(here, i) ? (gal.systems[i].fair != null ? txt('By the free ferry from your Aerie') : txt('By the ferry, over your Aerie')) : here === home ? txt('{n} lanes from home', { n: gal.path(home, i).length - 1 }) : txt('{n} lanes from here', { n: gal.path(here, i).length - 1 }));
  function pick(i) { picked = i; route = null; onPick?.(i); }
  // input: drag to pan, pinch or wheel to zoom, a tap goes one step closer
  const AFAR = 1.7, CLOSE = 14, DEEPER = 1.15;   // CLOSE: a system with its planets
  const pts = new Map(); let moved = 0, pinch0 = null;
  cv.addEventListener('pointerdown', (e) => { glide = null; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; } });
  cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; cam.z = Math.max(0.8, Math.min(MAX_Z, pinch0.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1, pinch0.d))); moved = 99; return; }
    moved += Math.abs(dx) + Math.abs(dy); const k = scale(); cam.x -= dx / k; cam.y -= dy / k; clampCam(); });
  const up = (e) => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; if (!p || moved > 8) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; tapAt(x, y); };
  // every tap goes one step closer (Phex: "touches should zoom in and not select"): the region, its sector, then the system, whose card opens
  // with it. Beside the map it closes the card
  // A system is picked only in the sector you went into: a tap on another one still in view goes there first (Phex: "it does select planets
  // instead of zooming in sections"). So close that a few systems fill the screen, there are no sectors to choose from
  let inPart = '';
  function tapAt(x, y) {
    const v = seen(), id = sectors.ground(v, x, y) ?? (cam.z < AFAR ? sectors.hit(v, x, y) : null); if (!id) { pick(-1); return; } if (cam.z < AFAR) { enter(id); return; }
    const o = sectors.part(v, x, y), own = zoomFor(sectors.frame(id).r), z = Math.min(11, Math.max(own * 1.5, o ? zoomFor(o.r) : 0));
    const key = o?.id ?? id, near = cam.z >= Math.max(z * 0.8, own * DEEPER);
    if (!near || (inPart !== key && cam.z < Math.min(CLOSE * 0.95, Math.max(CLOSE * 0.7, z * 1.6)))) { inPart = key; if (picked >= 0) pick(-1); const [gx, gy] = toG(x, y); const deep = near && cam.z > z; glideTo(o && !deep ? o : { x: gx * sc + gy * ss, y: gy * sc - gx * ss }, deep ? cam.z * 1.3 : z); return; }
    let best = -1, bd = 24 * 24; const may = (q, id) => { const [sx, sy] = onMap(q), d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; best = id; } };
    for (const s of gal.systems) if (isKnown(s.id) && !hidden(s.id)) may(s, s.id); for (const w of waysNow()) may(w, w.to);
    if (best < 0) { best = sectors.plot(v, x, y); if (best >= 0 && (!isKnown(best) || hidden(best))) best = -1; } pick(best); if (best >= 0) glideTo(spot(best), Math.max(cam.z, CLOSE));
  }
  // nothing is picked while the map is not deeper than a whole region (Phex: "if the zoom is not deeper than the zone zone dont select systems
  // please"): not by a tap, not when the map opens, and what was picked is let go on the way out
  const inView = (i) => { const [x, y] = at(i); return x > 0 && x < W && y > 0 && y < H; };
  const tooFar = (i) => { const to = glide?.to.z ?? cam.z, id = sectors.zone(gal.systems[i]); return Math.max(to, cam.z) <= (id ? zoomFor(sectors.frame(id).r) : 2.4) * DEEPER; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
  cv.addEventListener('wheel', (e) => { e.preventDefault(); glide = null; const r = cv.getBoundingClientRect(), [gx, gy] = toG(e.clientX - r.left, e.clientY - r.top);
    cam.z = Math.max(0.8, Math.min(MAX_Z, cam.z * Math.exp(-e.deltaY * 0.0015))); const [nx, ny] = toG(e.clientX - r.left, e.clientY - r.top); cam.x += gx - nx; cam.y += gy - ny; clampCam(); }, { passive: false });
  const clampCam = () => { cam.x = Math.max(-1.1, Math.min(1.1, cam.x)); cam.y = Math.max(-1.1, Math.min(1.1, cam.y)); };
  const fly = (x, y, z) => { glide = null; cam.x = x; cam.y = y; cam.z = z; clampCam(); };
  // into a region: it fills the screen between the HUD's buttons, cut into its own sectors
  function enter(id) { if (picked >= 0) pick(-1); const f = sectors.frame(id); glideTo(f, zoomFor(f.r)); }
  function glideTo(p, z) { const [x, y] = V(p.x, p.y); glide = { t: performance.now(), x: cam.x, y: cam.y, z: cam.z, to: { x, y, z } }; }
  addEventListener('resize', () => { if (isOpen) { size(); lookedAt = 0; if (tact !== '3d') render(); } });
  const api = {
    version(t) { ver = t; },
    get ver() { return ver; },
    // what the map says under the picked system (drawn on the canvas, no card)
    get board() { return board; },
    codes,
    nameFor: (id) => (isKnown(id) ? nameOf(gal.systems[id]) : ''),   // '' while you do not know it: its number says enough
    planOf: (id) => detailOf(gal.systems[id]),   // what the map draws inside a system (system-plan.js)
    get caption() { if (picked < 0) return null; const s = gal.systems[picked]; return { gate: isKnown(s.id) ? gateText(s.id) : '', ruins: isKnown(s.id) ? ruinText(s.id) : '', danger: isKnown(s.id) ? dangerOf(s) : '', name: nameOf(s), about: about(s), lanes: lanesFromHome(picked) }; },
    goHome() { if (up3) { g3.go(home); return; } const s = gal.systems[home], [x, y] = V(s.x, s.y); fly(x, y, Math.max(cam.z, 6)); pick(home); },
    whole() { if (up3) { g3.whole(); return; } inPart = ''; fly(0, 0, 1); },
    look(id, z = cam.z) { if (tact === '3d') setLayer(flat); const s = spot(id), [x, y] = V(s.x, s.y); fly(x, y, z); },   // the camera on a system (the map is turned)
    showRoute() { if (picked >= 0 && picked !== here) route = gal.path(here, picked); return route; },
    // a line in amber at the top (the connection, ui.js), from a function called every frame; null: none
    status(fn) { status = fn; },
    get statusText() { return status?.() ?? null; },
    setTeam(t) { team = t; darkWays = null; home = gal.homes[t] ?? gal.homes[0]; turn(); },
    setHere(id) { if (gal.systems[id]) { here = id; route = null; } },
    setStyle(l) { look = Object.hasOwn(GALAXY_LOOKS, l ?? '') ? l : 'neon'; paintLook(); }, get style() { return look; },
    setLayer, get layer() { return tact; }, get flat() { return flat; }, get deep() { return up3 ? g3 : null; }, get region() { return tact === 'stars' || tact === '3d' ? null : sectors.region; }, enter(id) { if (tact === '3d') setLayer(flat); enter(id); }, get room() { return { ...room, goal, notes }; }, get sectors() { return sectors; }, seen,
    setKnown(set, l = false) { known = set ?? null; lit = l; darkWays = null; sectors.setKnown(known); if (picked >= 0 && !sighted(picked)) pick(-1); },
    sighted, get ways() { return waysNow(); }, setLit(on) { lit = on; warKey++; },
    setOpened(set) { opened = set ?? null; },
    setRace(r) { race = r; },   // the race for everybody (race-live.js)
    setWar(w) { war = w ?? null; warKey++; },
    setHalls(list) { warKey++; halls = new Map((list ?? []).filter((e) => Array.isArray(e) && gal.systems[e[0]]?.hall != null).map(([id, tag, name]) => [id, { tag: String(tag), name: String(name) }])); },
    get halls() { return halls; },
    get opened() { return opened; },
    get known() { return known; },
    isKnown,
    setPeople(list) { people = new Map((list ?? []).filter(([id, n]) => gal.systems[id] && n > 0)); },
    get here() { return here; }, get people() { return people; },
    el, cam, get gpu() { return gd; }, get isOpen() { return isOpen; }, get picked() { return picked; }, get route() { return route; }, get home() { return home; }, at, pick(i) { if (i >= 0 && !sighted(i)) i = -1; if (tact === '3d' && i >= 0) setLayer(flat); pick(i); if (i >= 0 && (tooFar(i) || !inView(i))) { const s = spot(i), [x, y] = V(s.x, s.y); fly(x, y, tooFar(i) ? CLOSE : cam.z); } },   // from outside: the map goes there
    get atHome() { if (tact === '3d' || picked !== home || (tact !== 'stars' && cam.z < AFAR)) return false; const [x, y] = at(home); return x > 0 && x < W && y > 0 && y < H; },   // your home is what you look at
    open(id = -1) { el.hidden = false; isOpen = true; goal = null; roomKey = ''; size(); cancelAnimationFrame(raf); placeRoom(performance.now(), true); pick(id >= 0 && !tooFar(id) && inView(id) ? id : -1); draw(); },   // picked at once only when you look at it from near
    close() { if (tact === '3d') setLayer(flat); el.hidden = true; isOpen = false; cancelAnimationFrame(raf); },
  };
  return api;
}
