// Last Man Standing: drawing the game on a 2D canvas, all of it dots.
// The ground is the Pointella playfield (games/playfield.js) laid over the
// whole round map: fleets part it as they fly, battles ring it, a mothership
// going down cracks it, double points throb it gold. Ships fly in their
// type's constellation and show their effect (Darts swarm, Lances charge and
// fire dotted volleys, Wards pulse a ring). Motherships are turning rings of
// dots, like the dice's dot looks; a shield is a dotted bubble, a beaten one
// burns.
//
//   const view = createView(canvas, game, { me })
//   view.cam = { x, y, z }        z: CSS px per world unit
//   view.frame(dt)                drains game.events into the field, draws
//   view.toWorld(sx, sy) / view.toScreen(wx, wy)
//   view.lens                     null, or the star system in 3D that lies under this canvas (system-3d.js, s3.lens): then all the sums above are its, and
//                                 only the marks are drawn here: aims, flags, fights, countdowns (docs/lms/system-3d.md)
//   view.selected                 Set of fleet ids drawn with the blue halo
//   view.field                    the playfield
//   view.fightMarks               the battle centres drawn this frame: [{ key, x, y }] on screen, for a tap (fights.js)
//   view.target                   { pid } or null: a mothership marked from a help ask,
//                                 amber rings round it and a dotted trail from yours

import { createPlayfield } from '../playfield.js';
import { longTag } from './wings.js';
import { TYPES, TEAMS, RULES, BONUS_KINDS, FLAGS, MONSTERS, effectAt, effectNow, hasFlag } from './rules.js';
import { BRAND } from '../../ui/brand.js';
import { glDots } from './gl-dots.js';
import { fleetShipOf, flagshipOf, loadShipArt, shipPainter } from './ship-art.js';
import { beltRock, drawSystem } from './stars.js';
import { worldPainter } from './world-gl.js';
import { skyPainter } from './sky-gl.js';
import { BELT_LOOK, SKIES, rockLook, skyFor, skyLook } from './system-looks.js';
import { drawSelected } from './planet-card.js';
import { drawDeposits, drawCargo } from './eco-view.js';
import { drawStructs, drawHaulers, drawPirates, drawPlan, drawNeeds } from './build-view.js';
import { drawRift, drawWormholes } from './rift-view.js';
import { drawAerie } from './aerie-art.js';
import { drawWhales } from './whales.js';
import { broken, fleetsNow } from './repair.js';
import { drawMonster, drawMonsterFar, drawTreasure, MONSTER_COLOUR } from './monsters.js';
import { titleOf } from './jobs.js';
import { BOSS, burst, drawMissiles, drawLance, drawHexShield, drawTracers, drawAttack, drawKin, drawCall } from './battle-fx.js';
import { fxPainter } from './fx-gl.js';
import { FX_SIZE, realAttack, realDeath, realHits, realIdle, realKin, realPlace, realRage, realReturn } from './monster-fx.js';
import { WAIT, hasUnique } from './staff.js';
import { drawMsDeco, drawCrown, drawTrail, drawGlow } from './deco.js';
import { rankOf } from './ranks.js';
import { drawHallSite } from './hall-site.js';
import { drawFair } from './fair-art.js';
import { FAIRS } from './fairs.js';
import { drawGuard } from './guard-view.js';
import { drawMothership, drawShip, drawShipHD, drawRock, drawBonus, drawPopcorn, drawSpikes, drawItem, drawFlagship, drawShield, drawShieldGone, formation, TEAM_LOOKS } from './looks.js';
import { drawIcon, BONUS_ICON } from '../../ui/icons.js';
import { clearOf, drawMark, fleetMarkR, shipMarkR } from './fleet-mark.js';
import { fightsOf, sidesOf } from './fights.js';
import { xyText } from './places.js';
import { t as txt, inLang } from '../../ui/text.js';

const C = BRAND.color;
const BLUE = C.dot;

const FIELD_SP0 = 110;   // the ground's dot spacing on the map of teams of four; it grows with the map, so the dots stay as many
// the loose items' colours
const ITEM_COLOUR = { fortify: C['mood-mint'], double: C['mood-amber'], mod: C['mood-lilac'] };   // the ground's dot spacing in world units
export const teamColor = (t) => TEAMS[t]?.color ?? C.ink;

export { formation };   // lives in looks.js now

export function createView(canvas, g, opts = {}) {
  const me = opts.me ?? 0;
  const R = g.R ?? RULES.mapR;
  // Rift Breach (rift-view.js): the band instead of the round map; Rose sees it mirrored, so every
  // player has their own HQ on the left (choice in docs/lms/rift-breach.md)
  const rift = g.rift?.map ?? null;
  const FX = rift && g.P(me)?.team === 1 ? -1 : 1;
  const FIELD_SP = rift ? 150 : FIELD_SP0 * R / RULES.mapR;
  // far out on a big map, everything is drawn as plain dots (LOD): hundreds of lit spheres would stall a phone
  const FACE_R = 20;   // a mothership at least this big on the screen: its commander's picture shows (choice)
  const LOD = 6;
  // opts.gl: a canvas under this one; its dots then go to the GPU (gl-dots.js), the rest stays on this 2D canvas
  const ctx2d = canvas.getContext('2d'), gd = opts.gl ? glDots(opts.gl) : null;
  const ctx = gd ? gd.wrap(ctx2d) : ctx2d;
  // the motherships in 3D; dots until their models are there, and if this phone can't draw them
  const ships3D = (ok) => { if (ok && gd && !gd.lost) try { gd.setShips(shipPainter(gd.gl)); gd.setFx(fxPainter(gd.gl)); } catch (e) { console.warn('ships:', e?.message ?? e); } };
  loadShipArt().then(ships3D);
  if (gd && !gd.lost && g.sys) gd.setWorlds(worldPainter);   // the star system's suns, planets and rocks; plain dots until its shaders are made
  if (gd && !gd.lost && g.sys) {   // the space behind it; opts.sky: another kind, or 'off'
    const star = g.sys.sun.kind, sky = g.sys.plan?.sky ?? skyFor(g.seed ?? 1, star); gd.setSky(skyPainter); gd.sky.set(opts.sky === 'off' ? null : skyLook(Object.hasOwn(SKIES, opts.sky ?? '') ? { ...sky, kind: opts.sky } : sky, star));
  }
  // where a mothership points: it turns towards the fleet it sent last and leans into the turn (Phex's clip of ships
  // that turn; only the look, no rule)
  const helms = new Map(), HELM = { rate: 1.6, ease: 2.2, lean: 0.35, watch: 2.5 };
  const steer = (q, dt, rate, ease) => {   // towards q.to, the short way round, easing in and out
    const d = Math.atan2(Math.sin(q.to - q.a), Math.cos(q.to - q.a)), want = Math.max(-rate, Math.min(rate, d * ease));
    q.v += (want - q.v) * Math.min(1, dt * 4 * Math.max(1, rate / HELM.rate)); q.a += q.v * dt;
  };
  // a flagship's bow follows its fleet's heading as smoothly
  const bows = new Map();
  function bowOf(f, head) {
    let q = bows.get(f.id);
    if (!q || T - q.T > 1) bows.set(f.id, q = { a: head, v: 0, T });
    const dt = Math.min(0.1, Math.max(0, T - q.T)); q.T = T; q.to = head;
    steer(q, dt, 5, 7);
    return q;
  }
  function helmOf(p) {
    let q = helms.get(p.id);
    if (!q) { const a = -0.6 + (p.id % 7) * 0.35; helms.set(p.id, q = { a, to: a, v: 0, T, out: new Map(p.fleets.map((f) => [f.id, f.state === 'home' ? 0 : -9])) }); }
    const dt = Math.min(0.1, Math.max(0, T - q.T)); q.T = T;
    for (const f of p.fleets) {
      if (f.state === 'home') { q.out.set(f.id, 0); continue; }
      const at = q.out.get(f.id); if (at === 0) q.out.set(f.id, T);
      if (at !== 0 && T - at > HELM.watch) continue;
      // just sent: where it is to go, or (after something that moves) where it flies
      if (Number.isFinite(f.order?.x)) q.to = Math.atan2(f.order.y - p.y, FX * (f.order.x - p.x)); else if (Math.hypot(f.hx, f.hy) > 0.1) q.to = Math.atan2(f.hy, FX * f.hx);
    }
    steer(q, dt, HELM.rate, HELM.ease);
    const h = { heading: q.a + Math.sin(T * 0.4 + p.id) * 0.05, bank: q.v * HELM.lean };
    view.shipSeen?.(p, h);   // the test listens
    return h;
  }
  // Rift Breach: the ground only over the band, not the square round it (two thirds of it was off the map and
  // stepped every frame anyway)
  const box = rift ? { x0: -rift.L / 2, y0: -rift.W / 2, x1: rift.L / 2, y1: rift.W / 2 } : { x0: -R, y0: -R, x1: R, y1: R };
  const field = createPlayfield({ ...box, spacing: FIELD_SP, level: opts.level ?? 'calm' });
  const inside = [];
  for (let i = 0; i < field.n; i++) if (rift ? g.rift.inBand(field.homeX[i], field.homeY[i], 20) : Math.hypot(field.homeX[i], field.homeY[i]) < R - 20) inside.push(i);
  // far out the ground's resting dots are thinned (LOD): every 2nd (or 4th) row and column, when they would sit
  // closer than FIELD_THIN px on screen; dots that are lit or moved are always drawn
  const FIELD_THIN = 3.2, grid = new Uint8Array(field.n);
  for (const i of inside) grid[i] = ((Math.round((field.homeX[i] - box.x0) / FIELD_SP) & 3) | ((Math.round((field.homeY[i] - box.y0) / FIELD_SP) & 3) << 2));
  // far out the ground's ripples are not worth their cost (LOD): with its dots under GROUND_FX_PX apart on screen,
  // battles, kills and wakes leave the ground still. Zoomed out on a 25-a-team map every ripple kept all ~8,800
  // ground dots springing, 40% of a frame at phone speed (docs/lms/performance.md)
  const GROUND_FX_PX = 8, NO_FX = { impact() {}, stream() {}, swirl() {}, crack() {}, burst() {}, wake() {}, trail() {} };
  const groundFx = () => FIELD_SP * P.z >= GROUND_FX_PX;
  const last = new Map();   // fleet id -> last position (for the wake)
  const marks = [];         // short-lived rings and streams drawn over the field: { x, y, t, life, color, kind }
  let W = 0, H = 0, dpr = 1, T = 0;
  const view = {
    fightMarks: [], lens: null,
    signs: [],   // what stands under worn structures of your team (build-view.js): [{ sid, x, y, w, h }]
    faces: [],   // the commanders' small pictures drawn this frame: [{ pid, x, y }]
    cam: { x: 0, y: 0, z: 0.2 }, selected: new Set(), field, marks, hover: null, planet: -1,   // planet: the selected body (planet-card.js)
    plan: null,   // the build ring's pick: { kind, x, y, team, bad, dep }, its range drawn round the spot (drawPlan)
    get size() { return { W, H }; },
  };
  const P = view.cam;
  view.flip = FX;   // -1: the rift seen mirrored (Rose), world x runs right to left on screen
  // h: how high it flies, map units; only the picture in 3D asks
  view.toWorld = (sx, sy) => (view.lens ? view.lens.ground(sx, sy) : { x: FX * (sx - W / 2) / P.z + P.x, y: (sy - H / 2) / P.z + P.y });
  view.toScreen = (wx, wy, h) => { if (view.lens) { const [x, y] = view.lens.at(wx, wy, h); return { x, y }; } return flat(wx, wy); };
  view.tapWorld = (sx, sy) => (view.lens ? view.lens.tap(sx, sy) : view.toWorld(sx, sy));   // what a tap there means
  const flat = (wx, wy) => ({ x: FX * (wx - P.x) * P.z + W / 2, y: (wy - P.y) * P.z + H / 2 });
  view.fit = () => { P.x = 0; P.y = 0; P.z = rift ? Math.min(W / (rift.L + 400), H / (rift.W + 400)) : Math.min(W, H) / (2 * R + 200); };
  view.minZ = () => (rift ? Math.min(W / (rift.L + 1200), H / (rift.W + 1200)) : Math.min(W, H) / (2 * R + 600));

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  view.resize = resize;
  resize();

  // the shield dome's moments: when it went up, where it was hit (Phex: the shield "really well visible - like a bubble")
  const shieldFx = new Map();
  const domeOf = (p) => { const fx = shieldFx.get(p.id); return { up: fx ? (T - fx.up) / 0.6 : 1, hits: (fx?.hits ?? []).map((h) => ({ a: h.a, age: T - h.t })), left: p.shieldUntil - g.T, gold: rankOf(p.staff, 'ship') >= 5 }; };
  const mark = (m) => { marks.push({ t: 0, life: 1, ...m }); if (marks.length > 120) marks.shift(); };

  // what happened -> the field and the marks
  function events() {
    const fl = groundFx() && !view.lens ? field : NO_FX;   // far out the ground stays still (below)
    for (const e of g.events) {
      // the ground and the marks are for what you can see: on a big map,
      // battles far off screen would keep every ground dot busy (LOD)
      if (e.type !== 'over' && e.x != null && !nearView(e.x, e.y) && !(e.fx != null && nearView(e.fx, e.fy))) continue;
      const col = e.team != null ? teamColor(e.team) : BLUE;
      switch (e.type) {
        case 'battle': fl.impact(e.x, e.y, 0.7, '#eaf0ff'); mark({ x: e.x, y: e.y, kind: 'ring', color: '#eaf0ff', r: 160, life: 0.8 }); break;
        case 'kill': fl.impact(e.x, e.y, Math.min(0.5, 0.15 + e.ships * 0.06), col); mark({ x: e.x, y: e.y, kind: 'pop', color: col, n: e.ships, life: 0.6, mult: e.mult, pts: e.pts }); break;
        case 'beaten': fl.stream(e.fx, e.fy, e.x, e.y, col, 0.9); mark({ x: e.fx, y: e.fy, kind: 'ring', color: C.bad, r: 90, life: 0.7 }); break;
        case 'retreatStart': mark({ x: e.x, y: e.y, kind: 'gather', color: col, life: RULES.retreatS, fid: e.fid }); break;
        case 'retreat': fl.stream(e.fx, e.fy, e.x, e.y, col, 0.8); fl.impact(e.x, e.y, 0.4, col); break;
        case 'teleport': fl.swirl(e.fx, e.fy, col, 1.2); fl.impact(e.x, e.y, 1, col); mark({ x: e.x, y: e.y, kind: 'ring', color: col, r: 260, life: 1 }); break;
        case 'teleportStart': fl.swirl(e.x, e.y, col, 0.6); break;
        case 'teleportStop': mark({ x: e.x, y: e.y, kind: 'ring', color: C['ink-muted'], r: 140, life: 0.6 }); break;
        case 'shield': fl.impact(e.x, e.y, 0.6, C['mood-sky']); shieldFx.set(e.pid, { up: T, hits: [] }); break;
        case 'shieldDown': shieldFx.delete(e.pid); mark({ x: e.x, y: e.y, kind: 'dome', broken: e.why === 'broken', pid: e.pid, life: e.why === 'broken' ? 1.4 : 0.8 }); break;
        case 'blocked': { const q = g.players.find((p) => p.shieldOn && Math.hypot(p.x - e.x, p.y - e.y) < RULES.msR + 140); if (q) { const fx = shieldFx.get(q.id) ?? { up: -9, hits: [] }; fx.hits = fx.hits.filter((h) => T - h.t < 1.4).concat({ a: Math.atan2(e.y - q.y, FX * (e.x - q.x)), t: T }).slice(-6); shieldFx.set(q.id, fx); } break; }
        case 'breaker': fl.stream(e.fx, e.fy, e.x, e.y, C['mood-coral'], 1); fl.impact(e.x, e.y, 0.9, C['mood-coral']); break;
        case 'msDown': fl.crack(e.x, e.y, C.bad); break;
        case 'burn': fl.impact(e.x, e.y, 0.8, C['mood-coral']); break;
        case 'double': if (g.P(e.pid).team === g.P(me).team) fl.burst(e.x, e.y, C['mood-amber']); else fl.impact(e.x, e.y, 0.8, C['mood-amber']); break;
        case 'fortify': fl.impact(e.x, e.y, 0.8, C['mood-mint']); break;
        case 'pickup': fl.swirl(e.x, e.y, col, 1); mark({ x: e.x, y: e.y, kind: 'ring', color: col, r: 140, life: 0.8 }); break;
        case 'bonusBack': fl.impact(e.x, e.y, 0.5, C['mood-amber']); break;
        case 'monsterFight': mark({ x: e.x, y: e.y, kind: 'ring', color: col, r: 80, life: 0.5 }); break;
        case 'whaleFed': { const o = g.P(e.pid); (view.fed ??= new Map()).set(e.id, { t0: T, kind: e.kind, from: { x: o.x, y: o.y } }); break; }
        case 'monsterDown': fl.burst(e.x, e.y, C['mood-amber']); mark({ x: e.x, y: e.y, kind: 'loot', color: C['mood-amber'], pts: e.pts, life: 1.8 }); break;
        case 'monsterBack': fl.impact(e.x, e.y, 0.9, MONSTER_COLOUR[e.kind] ?? C.bad); break;
        case 'family': fl.impact(e.x, e.y, 1, MONSTER_COLOUR[e.kind] ?? C.bad); mark({ x: e.x, y: e.y, kind: 'call', color: MONSTER_COLOUR[e.kind] ?? C.bad, words: BOSS[e.kind]?.call, life: 1.6 }); break;
        case 'kinDown': mark({ x: e.x, y: e.y, kind: 'burst', color: MONSTER_COLOUR[e.kind] ?? C.bad, life: 0.7 }); break;
        case 'rage': fl.crack(e.x, e.y, C.bad); mark({ x: e.x, y: e.y, kind: 'ring', color: C.bad, r: 320, life: 1 }); break;
        case 'familyGone': mark({ x: e.x, y: e.y, kind: 'ring', color: MONSTER_COLOUR[e.kind] ?? C.bad, r: RULES.kinR * 1.4, life: 0.9 }); break;
        case 'whole': if (g.P(e.pid).team === g.P(me).team) mark({ x: e.x, y: e.y, kind: 'whole', color: C['mood-mint'], n: e.n, life: 1.6 }); break;
        case 'boost': mark({ x: e.x, y: e.y, kind: 'ring', color: col, r: 60, life: 0.4 }); break;
        case 'help': mark({ x: e.x, y: e.y, kind: 'help', color: col, life: 2.5 }); break;
        case 'order': mark({ x: e.x, y: e.y, kind: 'ring', color: BLUE, r: 70, life: 0.5 }); break;
        // Rift Breach (rift.js)
        case 'anchorTaken': fl.burst(e.x, e.y, col); mark({ x: e.x, y: e.y, kind: 'ring', color: col, r: 420, life: 1.2 }); break;
        case 'riftShot': fl.stream(e.x, e.y, e.tx, e.ty, C['mood-amber'], 0.5); fl.impact(e.tx, e.ty, 0.3, C['mood-amber']); break;
        case 'hqBreached': fl.crack(e.x, e.y, C['mood-rose']); mark({ x: e.x, y: e.y, kind: 'ring', color: C['mood-rose'], r: 700, life: 1.5 }); break;
        case 'hqShielded': fl.impact(e.x, e.y, 1, C['mood-sky']); break;
        case 'msBack': fl.swirl(e.x, e.y, col, 1); break;
        case 'over': { const p = g.players.find((q) => q.team === e.winner); if (p) fl.burst(p.x, p.y, C['mood-amber']); break; }
        default: break;
      }
    }
    g.events.length = 0;
  }

  // ---------- drawing ----------
  const dotPath = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); };
  const S = (x, y, h) => view.lens ? view.lens.at(x, y, h) : [FX * (x - P.x) * P.z + W / 2, (y - P.y) * P.z + H / 2];
  const zAt = (x, y) => (view.lens ? view.lens.px(x, y) : P.z);   // a unit's px just there: in 3D what is far is small
  const onScreen = (sx, sy, m = 40) => sx > -m && sy > -m && sx < W + m && sy < H + m;
  const nearView = (x, y) => { const [sx, sy] = S(x, y); return W === 0 || onScreen(sx, sy, Math.max(300, 600 * P.z)); };
  const alpha = (hex, a) => { const v = parseInt(hex.slice(1), 16); return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`; };

  function drawField() {
    const { px, py, al, lit, lr, lg, lb } = field.out;
    const gap = FIELD_SP * P.z, thin = gap * 2 < FIELD_THIN ? 15 : gap < FIELD_THIN ? 5 : 0;   // a mask of the grid's low bits: 0 all, 5 every 2nd, 15 every 4th
    const r = Math.max(0.7, Math.min(2.2, FIELD_SP * P.z * 0.035)) * (thin === 15 ? 1.6 : thin ? 1.3 : 1);
    ctx.fillStyle = 'rgba(42,61,107,0.55)';
    ctx.beginPath();
    const hot = new Map();
    for (const i of inside) {
      const [sx, sy] = S(px[i], py[i]);
      if (!onScreen(sx, sy, 10)) continue;
      if (lit[i] > 0.03 || al[i] < 0.97) {
        if (al[i] < 0.03) continue;
        const L = Math.min(5, Math.round(lit[i] * 5)), A = Math.min(4, Math.round(al[i] * 4));
        const key = ((Math.round(lr[i] * 7) * 8 + Math.round(lg[i] * 7)) * 8 + Math.round(lb[i] * 7)) * 64 + L * 8 + A;
        let l = hot.get(key); if (!l) hot.set(key, (l = [])); l.push(sx, sy);
        continue;
      }
      if (thin && (grid[i] & thin)) continue;
      dotPath(sx, sy, r);
    }
    ctx.fill();
    for (const [key, l] of hot) {
      const A = (key & 7) / 4, L = ((key >> 3) & 7) / 5, c = key >> 6;
      const cr = (c >> 6) / 7, cg = ((c >> 3) & 7) / 7, cb = (c & 7) / 7, u = Math.min(1, L * 1.4 + (L > 0 ? 0.35 : 0));
      const rad = r * (1 + L * 1.4);
      ctx.fillStyle = `rgba(${Math.round((0.16 + (cr - 0.16) * u) * 255)},${Math.round((0.24 + (cg - 0.24) * u) * 255)},${Math.round((0.42 + (cb - 0.42) * u) * 255)},${(0.55 + L * 0.45) * A})`;
      ctx.beginPath();
      for (let k = 0; k < l.length; k += 2) dotPath(l[k], l[k + 1], rad);
      ctx.fill();
    }
  }

  function dottedCircle(x, y, r, color, { step = 14, size = 1.6, spin = 0, a = 1 } = {}) {
    if (view.lens) { view.lens.ring(x, y, r, color, { step, size, spin, a }); return; }
    const [sx, sy] = S(x, y), rr = r * P.z;
    if (!onScreen(sx, sy, rr + 20)) return;
    const n = Math.max(12, Math.min(260, Math.round((6.283 * rr) / step)));
    ctx.fillStyle = a < 1 ? alpha(color, a) : color;
    ctx.beginPath();
    for (let k = 0; k < n; k++) { const t = (k / n) * 6.283 + spin; dotPath(sx + Math.cos(t) * rr, sy + Math.sin(t) * rr, size); }
    ctx.fill();
  }
  function dottedLine(ax, ay, bx, by, color, { step = 10, size = 1.4, a = 1, off = 0 } = {}) {
    if (view.lens) { view.lens.line(ax, ay, bx, by, color, { step, size, a, off }); return; }
    const [x0, y0] = S(ax, ay), [x1, y1] = S(bx, by), l = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.min(300, Math.floor(l / step));
    ctx.fillStyle = a < 1 ? alpha(color, a) : color;
    ctx.beginPath();
    for (let k = 0; k <= n; k++) { const t = n ? ((k + off) % (n + 1)) / n : 0; dotPath(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, size); }
    ctx.fill();
  }

  function drawMap() {
    // chill: the star system under everything (stars.js): orbits, belt dust, sun, planets, comet
    if (g.sys) drawSystem(ctx, g, { S, z: P.z, T: g.T, t: T, W, H });
    if (g.sys && view.planet >= 0) drawSelected(ctx, g, view.planet, S, P.z, T, view.swept?.k === view.planet ? (performance.now() - view.swept.at) / 1000 : null);
    lap?.('system');
    if (rift) { drawRift(ctx, g, { S, z: P.z, t: T, W, H }); lap?.('rift'); }   // the band, the rift, anchors, HQs
    else dottedCircle(0, 0, R, C['rim-strong'], { step: 9, size: 1.6, spin: T * 0.01 });
    // the Aerie's great ring station and its Merc dock (aerie-art.js): in your team's Aerie only
    if (g.station) {
      drawAerie(ctx, g, { S, z: P.z, t: T, W, H });
      const [ax, ay] = S(g.station.x, g.station.y), ar = g.station.r * P.z;
      ctx.font = `400 ${Math.max(10, Math.min(16, ar * 0.12))}px Bungee, Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C['mood-sky'];
      ctx.fillText(txt('MERC DOCK'), ax + ar * 0.55, ay + ar * 0.45);
    }
    // no-teleport rings round the bonuses
    for (const z of g.zones) dottedCircle(z.x, z.y, z.r, C['mood-amber'], { step: 12, size: 1.2, a: 0.45, spin: -T * 0.05 });
    // rocks: lumpy lit Sand boulders (looks.js)
    // far out a rock is one plain dot: all of them in one path and one fill (Rift Breach's ridges are hundreds)
    const farRocks = new Map(), real = !!g.sys && !!ctx.glWorldsOn?.();   // real: in a star system they are lit by its star (world-gl.js)
    g.rocks.forEach((r, k) => {
      if (r.sun || r.edge || r.rift) return;   // the sun's core: drawn as the sun; the rift's edge and tear: by drawRift
      const q = r.belt ? g.sys.rideAt(r, g.T) : r;   // the belt turns smoothly here, in steps in the rules
      const [sx, sy] = S(q.x, q.y);
      if (!onScreen(sx, sy, r.r * P.z + 10)) return;
      if (real && r.r * P.z > 2) { beltRock(ctx, sx, sy, r.r * P.z, q.x, q.y, r.look ?? k + 1, rockLook(g.sys, r)); return; }
      const of = g.sys ? rockLook(g.sys, r) : BELT_LOOK.stone;
      if (r.r * P.z < LOD) { const l = farRocks.get(of) ?? []; if (!l.length) farRocks.set(of, l); l.push(sx, sy, Math.max(1.2, r.r * P.z)); return; }
      drawRock(ctx, sx, sy, r.r * P.z, T, r.look ?? k + 1, of === BELT_LOOK.stone ? null : of);
    });
    for (const [of, l] of farRocks) { ctx.fillStyle = of === BELT_LOOK.stone ? 'rgba(214,180,120,0.55)' : `rgba(${of.b.map((v, i) => Math.round((v + of.a[i]) * 127))},0.6)`; ctx.beginPath(); for (let i = 0; i < l.length; i += 3) dotPath(l[i], l[i + 1], l[i + 2]); ctx.fill(); }
    lap?.('rocks');
    if (g.sys) drawWhales(ctx, g, { S, z: P.z, t: T, W, H, fed: view.fed, pick: view.whale });   // under all that can be tapped
    if (g.eco) drawDeposits(ctx, g, { S, z: P.z, t: T, W, H });   // chill: what fleets mine (eco-view.js)
    view.signs.length = 0;
    if (g.bld) drawStructs(ctx, g, { S, z: P.z, t: T, W, H, me: opts.watch ? null : me, signs: view.signs });   // chill: sites and structures (build-view.js)
    if (g.toy) drawFair(ctx, g, { S, z: P.z, t: T, W, H, name: FAIRS[g.fair].name });   // a fair: its station or a big toy (fair-art.js)
    view.race?.draw(ctx, g, { S, z: P.z, t: T, W, H });   // the race for everybody, in the Racing fair's three colours (race-live.js)
    if (view.hall && g.sys) drawHallSite(ctx, g, view.hall, { S, z: P.z, t: T });   // a Wing hall place: the hall standing there (hall-site.js)
    if (g.bld && view.plan) view.planDrawn = drawPlan(ctx, g, { S, z: P.z, t: T, W, H }, view.plan);   // placing: its range
    // bonuses: a gem of turning dots
    for (const b of g.bonuses) {
      const [sx, sy] = S(b.x, b.y);
      if (!onScreen(sx, sy, 60)) continue;
      if (b.loose) {   // a loose item: a small orb, gone until it comes back elsewhere
        if (b.active && 22 * P.z < 3) { ctx.fillStyle = ITEM_COLOUR[b.kind]; ctx.beginPath(); dotPath(sx, sy, 2); ctx.fill(); }
        else if (b.active) drawItem(ctx, sx, sy, Math.max(6, 22 * P.z), T, b.kind === 'mod' ? b.mod : BONUS_ICON[b.kind], ITEM_COLOUR[b.kind]);
        continue;
      }
      const r = Math.max(8, 40 * P.z);
      if (40 * P.z < 4) {   // far out: an amber dot (a ring of colours for a team one)
        if (!b.active) continue;
        if (b.team) { ctx.fillStyle = C['mood-lilac']; ctx.beginPath(); dotPath(sx, sy, 4); ctx.fill(); }
        ctx.fillStyle = C['mood-amber']; ctx.beginPath(); dotPath(sx, sy, 2.6); ctx.fill();
        continue;
      }
      if (b.active) {
        drawBonus(ctx, sx, sy, r, T, BONUS_ICON[b.kind], { team: b.team });   // a Black hole gem (looks.js)
        if (b.team) {   // a team bonus: TEAM under it (its ring of mood dots is drawBonus's)
          ctx.font = `400 ${Math.max(9, r * 0.38)}px Bungee, Fredoka, system-ui`; ctx.fillStyle = C['mood-amber'];
          ctx.fillText('TEAM', sx, sy + r * 1.6);
        }
      } else {
        dottedCircle(b.x, b.y, 34, C['ink-muted'], { step: 8, size: 1, a: 0.4 });
        ctx.font = `500 ${Math.max(10, r * 0.6)}px Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C['ink-muted'];
        ctx.fillText(String(Math.max(0, Math.ceil(b.back - g.T))), sx, sy);
      }
    }
    drawMonsters();
    lap?.('items');
  }

  // space monsters (monsters.js): curled round their treasure; their eyes, arms and
  // beams go for the nearest fleet fighting them. Far out: a small glowing knot.
  const MON_R = 70;   // a monster's body, in world units
  const gaze = new Map();   // monster id -> where it looks, on the map: it turns there smoothly
  const fell = new Map();   // monster id -> how it was when last seen alive, and since when it is beaten: its death plays once
  function drawMonsters() {
    for (const m of g.monsters ?? []) {
      const [sx, sy] = S(m.x, m.y), r = MON_R * P.z;
      if (!onScreen(sx, sy, r * 4 + 40)) continue;
      if (!m.alive) {   // beaten: an empty lair and when it comes back
        const was = fell.get(m.id); if (was && was.end == null) was.end = T;
        if (was && T - was.end < 2.6 && r >= 8) realDeath(ctx, m.kind, sx, sy, r, was.dir, T - was.end);
        dottedCircle(m.x, m.y, MON_R * 1.4, C['ink-muted'], { step: 10, size: 1, a: 0.4, spin: T * 0.1 });
        if (r > 6 && !m.job) {
          ctx.font = `500 ${Math.max(10, r * 0.4)}px Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = C['ink-muted']; ctx.fillText(String(Math.max(0, Math.ceil(m.back - g.T))), sx, sy);
        }
        continue;
      }
      if (r < 8) { drawMonsterFar(ctx, m.kind, sx, sy, Math.max(3, r * 0.8), T); continue; }
      // what it goes for: a fleet fighting it, else one coming close, else a slow look round
      const rest = 1.15 + Math.sin(m.id * 2.7) * 0.7 + Math.sin(T * 0.23 + m.id) * (m.kind === 'spider' ? 0.12 : 0.4);   // towards you, a little to one side: it lives here
      let tx = sx + Math.cos(rest) * r * 4, ty = sy + Math.sin(rest) * r * 4;
      let best = 1e9, prey = null, gx, gy, calm = 1;
      for (const f of g.fleets) {
        if (f.ships <= 0 || f.state === 'home') continue;
        const d = Math.hypot(f.x - m.x, f.y - m.y) - (f.state === 'monster' && f.mon === m.id ? 1000 : 0);
        if (d < best && d < 600) { best = d; [tx, ty] = S(f.x, f.y); prey = f.state === 'monster' && f.mon === m.id ? f : null; }
      }
      { const look = gaze.get(m.id), [wx, wy] = [(tx - sx) / P.z, (ty - sy) / P.z], k = look ? 1 - Math.exp(-Math.min(0.1, Math.max(0, T - look.t)) * 5) : 1;
        const q = { x: look ? look.x + (wx - look.x) * k : wx, y: look ? look.y + (wy - look.y) * k : wy, calm: look ? look.calm + ((prey ? 0 : 1) - look.calm) * k : prey ? 0 : 1, t: T }; calm = q.calm; gaze.set(m.id, q); gx = sx + q.x * P.z; gy = sy + q.y * P.z; }
      const wyrm = m.kind === 'wyrm', mt = (T + m.id * 1.7) * (m.rage ? 1.8 : 1), col = MONSTER_COLOUR[m.kind] ?? C.bad;
      const hp = m.hp / g.monHp(m.kind, m);
      if (m.rage) { const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4); gr.addColorStop(0, alpha(C.bad, 0.22 + 0.08 * Math.sin(T * 8))); gr.addColorStop(1, alpha(C.bad, 0)); ctx.fillStyle = gr; ctx.beginPath(); dotPath(sx, sy, r * 4); ctx.fill(); }
      const mx = sx, my = wyrm ? sy : sy - r * 0.3, dir = Math.atan2(gy - my, gx - mx), half = r * FX_SIZE[m.kind] * (m.rage ? 1.06 : 1), clock = T + m.id * 1.7;
      if (fell.get(m.id)?.end != null) fell.set(m.id, { dir, from: T });   // back again
      else fell.set(m.id, { dir, from: fell.get(m.id)?.from ?? -9 });
      realPlace(ctx, m.kind, mx, my, half, dir, clock);
      if (m.rage) realRage(ctx, mx, my, half, clock);
      drawTreasure(ctx, sx, wyrm ? sy : sy + r * 1.6, Math.max(4, r * 0.35), mt);
      drawMonster(ctx, m.kind, sx, wyrm ? sy : sy - r * 0.3, (wyrm ? r * 0.75 : m.kind === 'maw' ? r * 1.3 : r) * (m.rage ? 1.06 : 1), mt, gx, gy, { rage: m.rage, calm });
      // its family round it (a chill boss fight), each going for a fleet
      const fighters = m.kin.length ? g.fleets.filter((f) => f.state === 'monster' && f.mon === m.id && f.ships > 0) : [];
      m.kin.forEach((k, i) => {
        const a = k.a + g.T * 0.3, [kx, ky] = S(m.x + Math.cos(a) * RULES.kinR, m.y + Math.sin(a) * RULES.kinR * 0.8), f = fighters[i % Math.max(1, fighters.length)];
        const [fx, fy] = f ? S(f.x, f.y) : [kx, ky + 40];
        if (!(r >= 8 && realKin(ctx, m.kind, kx, ky, r * 0.42, T + i * 1.3, Math.atan2(fy - ky, fx - kx)))) drawKin(ctx, m.kind, kx, ky, r * 0.42, T + i * 1.3, fx, fy);
        if (f && r >= 8 && (T * 0.7 + i * 0.37) % 1 > 0.6) { const u = ((T * 0.7 + i * 0.37) % 1 - 0.6) / 0.4; ctx.fillStyle = alpha(col, 1 - u); ctx.beginPath(); dotPath(kx + (fx - kx) * u, ky + (fy - ky) * u, 2); ctx.fill(); }
      });
      // its attack on the fleet it goes for
      if (prey && r >= 8) {
        realHits(ctx, mx, my, half, tx, ty, clock, prey.ships);
        if (!realAttack(ctx, m.kind, sx, sy - r * 0.3, r, tx, ty, mt)) drawAttack(ctx, m.kind, sx, sy - r * 0.3, r, tx, ty, mt);
      } else realIdle(ctx, m.kind, mx, my, half, dir, clock);
      { const f = (T - fell.get(m.id).from) / 1.8; if (f < 1) realReturn(ctx, m.kind, mx, my, half, f); }
      // a mission's monster (jobs.js): a ring of dots round it and its name, also while it is whole
      if (m.job) {
        const c = C[{ elite: 'mood-lilac', legend: 'mood-amber' }[m.job.tier] ?? 'mood-rose']; dottedCircle(m.x, m.y, MON_R * 2, c, { step: 12, size: 1.8, a: 0.8, spin: T * 0.15 });
        if (hp >= 0.999 && r >= 8) { ctx.font = `400 ${Math.max(10, Math.min(18, r * 0.3))}px Bungee, Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(titleOf(m.job), sx, sy - r * 2.8); }
      }
      // its health: a ring of dots under it once it is hurt; in a boss fight its phases marked at 1/3 and 2/3
      if (hp < 0.999) {
        const n = 30, boss = g.mode === 'chill';
        for (let i = 0; i < n; i++) {
          const a = Math.PI * 0.75 + i / (n - 1) * Math.PI * 1.5, on = i / (n - 1) <= hp;
          ctx.fillStyle = on ? alpha(C.bad, 0.95) : alpha(C['ink-muted'], 0.35);
          ctx.beginPath(); dotPath(sx + Math.cos(a) * r * 2.4, sy + Math.sin(a) * r * 2.4, Math.max(1.2, r * 0.05)); ctx.fill();
        }
        if (boss) {
          ctx.fillStyle = alpha(C.ink, 0.9);
          ctx.beginPath();
          for (const q of [1 / 3, 2 / 3]) { const a = Math.PI * 0.75 + q * Math.PI * 1.5; for (const d of [2.2, 2.6]) dotPath(sx + Math.cos(a) * r * d, sy + Math.sin(a) * r * d, Math.max(1, r * 0.035)); }
          ctx.fill();
          if (r >= 8 && BOSS[m.kind]) {
            ctx.font = `400 ${Math.max(10, Math.min(18, r * 0.3))}px Bungee, Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = m.rage ? C.bad : C.ink;
            const name = m.job ? titleOf(m.job) : BOSS[m.kind].name; ctx.fillText(m.rage ? txt('{name} · RAGE', { name }) : name, sx, sy - r * 2.8);
          }
        }
      }
    }
  }

  // a mothership docking: a ring of dots that fills in its minute; docked: a dotted link to its station and a quiet ring (staff.js)
  function drawDocks() {
    for (const p of g.players) {
      if (!p.docking && !p.docked) continue; const own = p.id === me, [sx, sy] = S(p.x, p.y); if (!onScreen(sx, sy, 200)) continue;
      const col = own ? C['mood-mint'] : teamColor(p.team), st = (g.structs ?? []).filter((s) => s.kind === 'station' && s.team === p.team && s.built).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      const k = p.docked ? 1 : 1 - p.docking.left / WAIT.dock, n = 48, r = Math.max(20, 96 * P.z), d = Math.max(1, 2.2 * Math.min(1, P.z * 2));
      for (const on of [true, false]) { ctx.fillStyle = on ? alpha(col, p.docked ? 0.6 : 0.95) : alpha(C['ink-muted'], 0.3); ctx.beginPath(); for (let i = 0; i < n; i++) if (i / n < k === on) { const a = -Math.PI / 2 + i / n * Math.PI * 2; dotPath(sx + Math.cos(a) * r, sy + Math.sin(a) * r, d); } ctx.fill(); }
      if (st && own) { const [tx, ty] = S(st.x, st.y), l = Math.hypot(tx - sx, ty - sy), m = Math.min(80, Math.floor((l - r) / 9)); ctx.fillStyle = alpha(col, 0.5); ctx.beginPath(); for (let i = 1; i < m; i++) { const q = (r + (i + (T * (p.docked ? 0.6 : 2)) % 1) * 9) / l; dotPath(sx + (tx - sx) * q, sy + (ty - sy) * q, d * 0.8); } ctx.fill(); }
    }
  }
  // what two of your crew see (staff.js): Farsight the three richest deposits and the best treasure, Mindcrown where enemy fleets are heading
  function drawSeen() {
    const p = g.P(me); if (!p?.staff || p.away) return;
    if (hasUnique(p, 'farsight')) {
      const best = [...(g.deposits ?? [])].filter((d) => d.amt > 1).sort((a, b) => b.amt - a.amt).slice(0, 3), prize = g.monsters.filter((m) => m.alive).sort((a, b) => (b.warden ? 1e6 : 0) + (MONSTERS[b.kind]?.pts ?? 0) - (a.warden ? 1e6 : 0) - (MONSTERS[a.kind]?.pts ?? 0))[0];
      for (const [q, r0] of [...best.map((d) => [d, 62]), ...(prize ? [[prize, 150]] : [])]) {
        const [sx, sy] = S(q.x, q.y), r = Math.max(14, r0 * P.z); if (!onScreen(sx, sy, r + 10)) continue;
        ctx.fillStyle = alpha(C['mood-amber'], 0.9); ctx.beginPath(); for (let c = 0; c < 4; c++) for (let i = -2; i <= 2; i++) { const a = Math.PI / 4 + c * Math.PI / 2 + i * 0.11 + Math.sin(T * 1.2) * 0.06; dotPath(sx + Math.cos(a) * r, sy + Math.sin(a) * r, i ? 1.3 : 2.2); } ctx.fill();   // four corners round it
      }
    }
    if (hasUnique(p, 'mindcrown')) for (const f of g.fleets) {
      if (f.state !== 'move' || f.ships <= 0 || !g.hostile(f.owner, me)) continue; const t = g.targetPos(f); if (!t) continue;
      const [ax, ay] = S(f.x, f.y), [bx, by] = S(t.x, t.y), l = Math.hypot(bx - ax, by - ay); if (l < 20 || (!onScreen(ax, ay, 60) && !onScreen(bx, by, 60))) continue;
      const n = Math.min(70, Math.floor(l / 12)); ctx.fillStyle = alpha(C['mood-coral'], 0.55); ctx.beginPath(); for (let i = 1; i < n; i++) { const k = (i + (T * 1.5) % 1) / n; dotPath(ax + (bx - ax) * k, ay + (by - ay) * k, 1.3); } ctx.fill();
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + T; dotPath(bx + Math.cos(a) * 12, by + Math.sin(a) * 12, 1.4); } ctx.fill();
    }
  }
  // a teleport on its way (Phex: "needs an appearing animation"): the mothership
  // forms at the new spot out of dots that gather in, a ring of dots counts the
  // charge down, and the fleets it brings get a dotted trail to it. Tap it to abort.
  function drawTeleports() {
    for (const p of g.players) {
      const t = p.tpTo;
      if (!t) continue;
      const [sx, sy] = S(t.x, t.y), r = Math.max(12, 62 * P.z);
      if (p.id !== me && !onScreen(sx, sy, r * 4)) continue;
      const col = teamColor(p.team), k = Math.max(0, Math.min(1, 1 - (t.at - g.T) / (t.from != null ? Math.max(0.1, t.at - t.from) : RULES.teleportDelay)));
      if (62 * P.z < LOD && p.id !== me) { dottedCircle(t.x, t.y, 120 * (1.4 - k), col, { step: 12, size: 1.2, spin: T * 3, a: 0.4 + 0.5 * k }); continue; }
      // dots gathering in from all round
      // (one colour: one path and one fill)
      ctx.fillStyle = alpha(col, 0.25 + 0.6 * k); ctx.beginPath();
      for (let i = 0; i < 48; i++) {
        const a = i * 2.39996 + T * 1.5, d = r * (1.2 + 3.2 * (1 - ((k + (i % 6) / 6) % 1)));
        dotPath(sx + Math.cos(a) * d, sy + Math.sin(a) * d, Math.max(1, r * 0.05));
      }
      ctx.fill();
      // the countdown: a ring of dots that fills (the filled ones, then the rest)
      const n = 36;
      for (const on of [true, false]) {
        ctx.fillStyle = on ? alpha(p.id === me ? BLUE : col, 0.95) : alpha(C['ink-muted'], 0.3); ctx.beginPath();
        for (let i = 0; i < n; i++) {
          if ((i / n < k) !== on) continue;
          const a = -Math.PI / 2 + i / n * Math.PI * 2;
          dotPath(sx + Math.cos(a) * r * 2.2, sy + Math.sin(a) * r * 2.2, Math.max(1.2, r * 0.06));
        }
        ctx.fill();
      }
      // the ghost of the mothership, more solid as it charges
      ctx.globalAlpha = 0.15 + 0.6 * k;
      drawMothership(ctx, sx, sy, r * (0.6 + 0.4 * k), T, col, { look: TEAM_LOOKS[p.team], hull: p.hull / RULES.hull, fleet: view.fleetOf?.(p.id), ...helmOf(p) });
      ctx.globalAlpha = 1;
      if (p.id === me) {
        for (const id of t.fids) { const f = g.F(id); if (f && f.state !== 'home') dottedLine(f.x, f.y, t.x, t.y, BLUE, { step: 18, size: 1.3, a: 0.45, off: (T * 2) % 1 }); }
        dottedLine(p.x, p.y, t.x, t.y, BLUE, { step: 14, size: 1.6, a: 0.6, off: (T * 2) % 1 });
        ctx.font = `400 ${Math.max(11, r * 0.4)}px Bungee, Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillStyle = C.ink; ctx.fillText(txt('{n} s · tap to stop', { n: Math.max(0, t.at - g.T).toFixed(1) }), sx, sy - r * 2.5);
      }
      // the old spot: the mothership charging, a swirl round it
      dottedCircle(p.x, p.y, 62 * (1.1 + 0.3 * Math.sin(T * 8)), col, { step: 9, size: 1.4, spin: T * 4, a: 0.3 + 0.5 * k });
    }
  }
  const MERC_CHEV = { rookie: 1, veteran: 2, ace: 3 };
  function mercMarks(p, crew, sx, sy, r) {
    const rank = MERC_CHEV[crew.rank] ?? 1;
    dottedCircle(p.x, p.y, 92, rank === 3 ? C['mood-amber'] : C['rim-strong'], { step: 9, size: 1.3, spin: T * 0.2, a: 0.75 });
    ctx.fillStyle = C['mood-amber']; ctx.beginPath();
    for (let k = 0; k < 6; k++) { const t = k / 6 * 6.283 + T * 0.2; dotPath(sx + Math.cos(t) * 92 * P.z, sy + Math.sin(t) * 92 * P.z, 2.2); }
    for (let k = 0; k < rank; k++) dotPath(sx + (k - (rank - 1) / 2) * 9, sy - r * 1.75 - 6, 2.6);
    ctx.fill();
    const o = g.P(p.merc.owner), d = o && !o.away ? Math.hypot(o.x - p.x, o.y - p.y) : 0;
    if (d > 600) {   // far from its renter: a tether of fading dots toward them
      for (let k = 1; k <= 10; k++) { const f = k / 10, [tx, ty] = S(p.x + (o.x - p.x) / d * 320 * f, p.y + (o.y - p.y) / d * 320 * f);
        ctx.fillStyle = alpha(C['dot-soft'], 0.8 * (1 - f)); ctx.beginPath(); dotPath(tx, ty, 2); ctx.fill(); }
    }
  }
  function drawMotherships() {
    view.faces.length = 0;
    for (const p of g.players) {
      if (p.away) continue;   // chill: an empty seat is not on the map
      const [sx, sy] = S(p.x, p.y);
      const r = Math.max(12, 62 * P.z);
      if (!onScreen(sx, sy, r * 4)) continue;
      const col = teamColor(p.team);
      const dead = p.defeated;
      if (62 * P.z < LOD && p.id !== me) {   // far out on a big map: a team disc, burning ones dim
        ctx.fillStyle = dead ? alpha(C['mood-coral'], 0.6) : col; ctx.beginPath(); dotPath(sx, sy, 3.5); ctx.fill();
        if (p.shieldOn) drawShield(ctx, sx, sy, 8, T, domeOf(p));
        continue;
      }
      // your own: the ring of blue dots with a wave running round (fleet-mark.js), as your fleets have
      if (p.id === me) drawMark(ctx, sx, sy, shipMarkR(P.z), T, { waves: 6 });
      // a lit sphere of dots with two orbit rings, in its team's die look (looks.js)
      drawMothership(ctx, sx, sy, r, T, col, { look: TEAM_LOOKS[p.team], hull: p.hull / RULES.hull, fleet: view.fleetOf?.(p.id), ...helmOf(p),
        state: broken(p) && p.fix < 5 ? 'burn' : !dead ? 'ok' : p.lastStand === 'spent' ? 'burn' : 'armed', shield: p.shieldOn && domeOf(p) });
      // looks out of treasures (treasure.js, deco.js; docs/lms/wings.md step 4): a halo, a pattern, sparks
      const deco = view.decoOf?.(p.id);
      if (deco?.mothership && !dead) drawMsDeco(ctx, sx, sy, r, T, deco.mothership);
      // fortify: mint dots round its fleets' home
      if (g.T < p.fortifyUntil) dottedCircle(p.x, p.y, 105, C['mood-mint'], { step: 7, size: 1.3, spin: T, a: 0.7 });
      // beaten: its one scoring fight still to come
      if (dead) {
        if (p.lastStand === 'armed' || p.lastStand === 'using') dottedCircle(p.x, p.y, 70, C['mood-amber'], { step: 10, size: 1.4, spin: T * 2, a: 0.5 + 0.4 * Math.sin(T * 6) });
      }
      // a merc (mercs.js): the contract band (steel dots, amber ticks), its rank's chevrons, a tether to its renter
      const crew = p.merc && p.merc.owner >= 0 ? g.merc?.crewOf(p.merc.owner, p.merc.crew) : null;
      if (crew) mercMarks(p, crew, sx, sy, r);
      // name
      ctx.font = `500 ${Math.max(10, Math.min(14, r * 0.42))}px Fredoka, system-ui`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = p.id === me ? C.ink : alpha(col, 0.9);
      const tag = p.id === me ? '' : view.tagOf?.(p.id);   // a Wing's tag before the name (docs/lms/wings.md)
      const owner = crew ? g.P(p.merc.owner) : null;
      ctx.fillText(p.id === me ? txt('You') : crew ? `${p.name} · ${owner.id === me ? txt('your crew') : txt('{name}\'s crew', { name: owner.name })}` : tag ? `[${longTag(p.team, tag)}] ${p.name}` : p.name, sx, sy + (p.id === me ? shipMarkR(P.z) + 7 : r * 1.6 + 2));
      // the commander someone shows (docs/gear.md): a small picture under their name, close enough to read it; ui.js opens it large on a tap
      const face = p.id !== me && !p.bot && r >= FACE_R ? view.faceOf?.(p.id) : null;
      if (face) {
        const y = sy + r * 1.6 + 2 + 18 + 16; view.faces.push({ pid: p.id, x: sx, y });
        ctx.save(); ctx.beginPath(); ctx.arc(sx, y, 15, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(face.img, sx - 15, y - 15, 30, 30); ctx.restore();
        ctx.fillStyle = face.color; ctx.beginPath(); for (let i = 0; i < 20; i++) dotPath(sx + Math.cos(i * Math.PI / 10) * 17.5, y + Math.sin(i * Math.PI / 10) * 17.5, 1.4); ctx.fill();
      }
    }
  }

  function drawBattles() {
    for (const b of g.battles) {
      dottedCircle(b.x, b.y, 115, '#eaf0ff', { step: 10, size: 1.3, spin: b.t * 0.7, a: 0.35 + 0.15 * Math.sin(b.t * 5) });
      // sparks
      const [sx, sy] = S(b.x, b.y);
      ctx.fillStyle = 'rgba(234,240,255,0.8)';
      ctx.beginPath();
      for (let k = 0; k < 10; k++) { const t = k * 2.4 + b.t * 3, d = (Math.sin(b.t * 7 + k * 5) * 0.5 + 0.5) * 70 * P.z; dotPath(sx + Math.cos(t) * d, sy + Math.sin(t) * d, 1.3); }
      ctx.fill();
      // a siege: the mothership's guns fire amber tracers at the fleets round it
      if (b.ms != null && P.z >= 0.12 && onScreen(sx, sy, 300)) {
        const q = g.P(b.ms);
        if (q.defeated) continue;
        const [qx, qy] = S(q.x, q.y);
        let k = 0;
        for (const f of g.fleets) if (f.battle === b.id && f.ships > 0 && g.P(f.owner).team !== q.team && k++ < 6) drawTracers(ctx, qx, qy, ...S(f.x, f.y), T, C['mood-amber'], Math.max(0.6, Math.min(1.4, P.z * 1.6)), f.id);
      }
    }
  }

  // the centre of every fight, over the ships (docs/lms/battles.md; Phex: "a clear battle center indicator which can be
  // selected"): crossed blades in a thin ring of dots that is split like the fight, by ships, in the teams' colours (a
  // monster's part is its health). In the open it stands on the centre, at a mothership or a monster above it. Far out only
  // your own fights have one, and of two that would touch, the nearer to you.
  const MARK_R = 17, MARK_GAP = 44;
  function drawFightMarks() {
    const out = view.fightMarks; out.length = 0;
    if (!g.battles.length && !g.fleets.some((f) => f.state === 'monster')) return;
    const mine = (q) => q.units.some((f) => f.owner === me) || q.ms?.id === me, home = g.P(me), far = 62 * P.z < LOD;
    const list = fightsOf(g).map((q) => ({ q, own: mine(q), d: Math.hypot(q.x - home.x, q.y - home.y) })).filter((o) => o.own || !far).sort((a, b) => b.own - a.own || a.d - b.d);
    for (const { q, own } of list) {
      const [x, cy] = S(q.x, q.y, 46), z = zAt(q.x, q.y), up = q.m ? Math.max(8, MON_R * z) * 2.8 + 32 : q.ms ? Math.max(12, 62 * z) * 1.7 + 24 : 0, y = cy - Math.min(170, up);
      if (!onScreen(x, y, MARK_R + 4) || out.some((o) => Math.hypot(o.x - x, o.y - y) < MARK_GAP)) continue;
      out.push({ key: q.key, x, y });
      ctx.fillStyle = 'rgba(5,7,15,0.62)'; ctx.beginPath(); dotPath(x, y, MARK_R - 1); ctx.fill();
      const n = 30, sides = sidesOf(g, q), kinds = q.m ? [{ c: MONSTER_COLOUR[q.m.kind], k: sides.at(-1).k }] : sides.map((s) => ({ c: teamColor(s.team), k: s.k }));
      const beat = 1 + 0.05 * Math.sin(T * 5), all = q.m ? [...kinds, { c: C['ink-muted'], k: 1 }] : kinds; let from = 0;
      for (const [j, { c, k }] of all.entries()) {
        const to = j === all.length - 1 ? n : Math.min(n, Math.round(from + k * n)); ctx.fillStyle = c; ctx.beginPath();
        for (let i = from; i < to; i++) { const a = -Math.PI / 2 + i / n * Math.PI * 2; dotPath(x + Math.cos(a) * MARK_R * beat, y + Math.sin(a) * MARK_R * beat, own ? 1.7 : 1.3); }
        ctx.fill(); from = to;
      }
      drawIcon(ctx, 'attack', x, y, 19, T);
    }
  }

  // what a fighting fleet shoots at, on screen: the mothership it besieges, the monster, or the
  // far side of its battle. Null when it isn't fighting, or too far out to show the shots.
  const fxScale = (sc) => Math.max(0.5, Math.min(1.4, sc * 1.6));
  function aimOf(f) {
    if (P.z < 0.12) return null;
    if (f.state === 'monster') { const m = g.M(f.mon); return m?.alive ? S(m.x, m.y) : null; }
    const b = f.battle && g.B(f.battle);
    if (!b) return null;
    if (b.ms != null) { const q = g.P(b.ms); if (q.team !== g.P(f.owner).team) return S(q.x, q.y); }
    return S(b.x + (b.x - f.x) * 0.6, b.y + (b.y - f.y) * 0.6);
  }

  function drawFleets() {
    const zr = Math.min(3, Math.max(1.3, 5 * P.z));   // plain dots and effect dots stay small when zoomed in
    for (const f of g.fleets) {
      if (f.ships <= 0) continue;
      const owner = g.P(f.owner);
      if (owner.away) continue;
      const col = teamColor(owner.team);
      const [sx, sy] = S(f.x, f.y);
      if (!onScreen(sx, sy, 80)) continue;
      const jammed = g.T < f.jamUntil;
      const fx = f.battle || f.state === 'monster' ? effectNow(f, g.T) : effectAt(f.type, T + f.idx * 0.7);
      const fight = !!f.battle;
      // 40 small Darts, 10 big Wards (RULES.size): a ship is drawn that much smaller or bigger, as in the 3D fight, and the Darts stand closer
      const n = Math.min(f.ships, g.capOf(f.type)), big = g.size[f.type] ** -0.6, near2 = Math.min(1, big), form = (i) => { const [x, y] = formation(f.type, i, n); return [x * near2, y * near2]; };
      const docked = f.state === 'home' && !f.battle;
      if (docked && broken(owner) && !fleetsNow(owner).includes(f)) continue;   // a wreck shows the one fleet that flies
      const sc = Math.max(P.z, 0.06) * (f.state === 'home' ? 0.45 : 1);
      const cos = FX * f.hx, sin = f.hy;
      // far out on a big map: a docked fleet is part of its mothership's disc, a flying one a single dot
      if (62 * P.z < LOD && f.owner !== me) {
        if (docked) continue;
        ctx.fillStyle = col; ctx.beginPath(); dotPath(sx, sy, f.battle ? 2.6 : 1.8); ctx.fill();
        continue;
      }
      // the order line (yours only)
      if (f.owner === me && f.state === 'move' && f.path?.length) {
        let ax = f.x, ay = f.y;
        for (const w of f.path) { dottedLine(ax, ay, w.x, w.y, BLUE, { step: 9, size: 1, a: 0.35, off: (T * 3) % 1 }); ax = w.x; ay = w.y; }
      }
      // your own fleets' mark: a ring of dots with a wave running round, white crests and points when selected
      // (fleet-mark.js); at home only then
      const mine = f.owner === me, picked = view.selected.has(f.id), markR = fleetMarkR(sc, docked);
      if (picked || (mine && !docked)) drawMark(ctx, sx, sy, markR, T, { on: picked, points: !docked });
      // ships: lit little bodies of dots once there is room (looks.js), plain dots when far out
      const ss = 5 * sc, head = Math.atan2(sin, cos), look3 = view.fleetOf?.(f.owner) ?? null;   // look3: the ships its player picked (fleets.js)
      // a treasure's fleet look (deco.js): a trail behind every ship, an engine glow
      // Legends (ranks.js), for everyone to see: that type of ship, or the flagship that leads it, leaves gold behind
      const worn = ss >= 3 && !docked ? view.decoOf?.(f.owner)?.fleet : null, st = ss >= 3 && !docked ? g.P(f.owner).staff : null, legend = st && (rankOf(st, f.type) >= 5 || rankOf(st, f.flag) >= 5), fdeco = legend ? { ...worn, trail: 'gold' } : worn;
      if (fdeco && (fdeco.trail || fdeco.glow)) for (let i = 0; i < n; i++) {
        const [lx, ly] = form(i), x = sx + (lx * cos - ly * sin) * sc * 1.4, y = sy + (lx * sin + ly * cos) * sc * 1.4;
        if (fdeco.glow) drawGlow(ctx, x, y, ss, head, fdeco.glow);
        if (fdeco.trail && f.state === 'move') drawTrail(ctx, x, y, ss, head, T, fdeco.trail, i);
      }
      ctx.fillStyle = col;
      ctx.beginPath();
      const near3 = ss >= 4 && !docked && fleetShipOf(col, f.type, look3) >= 0 ? [] : null;   // in 3D once there is room
      for (let i = 0; i < n; i++) {
        let [lx, ly] = form(i);
        let hd = head;
        if (f.type === 'dart' && fx.on) { lx += Math.sin(T * 23 + i * 1.7) * 5; ly += Math.cos(T * 19 + i * 2.3) * 5; hd += Math.sin(T * 9 + i) * 0.5; }
        if (f.type === 'ward') { const k = fx.on ? 1 + 0.25 * Math.sin(fx.k * Math.PI) : 1; lx *= k; ly *= k; hd = head + Math.atan2(ly, lx) + Math.PI / 2; }
        const x = sx + (lx * cos - ly * sin) * sc * 1.4, y = sy + (lx * sin + ly * cos) * sc * 1.4;
        if (near3) { drawShipHD(ctx, x, y, ss * 0.65 * big, col, hd, f.type, T, i, 'trail', look3); near3.push(x, y, hd); }
        else if (ss < 3 || docked) dotPath(x, y, zr * big ** 0.5);
        else if (ss >= 7) drawShipHD(ctx, x, y, ss * 0.6 * big, col, hd, f.type, T, i, null, look3);   // close in: the hi-res hull
        else drawShip(ctx, x, y, ss * big, col, hd, f.type);
      }
      if (near3) for (let i = 0; i < near3.length; i += 3) drawShipHD(ctx, near3[i], near3[i + 1], ss * 0.65 * big, col, near3[i + 2], f.type, T, i / 3, 'hull', look3);
      else ctx.fill();
      // the flagship: the fleet's modifier, in the middle of its ships (looks.js, formation)
      if (f.flag && (!docked || P.z > 0.25)) {
        const model = !docked && flagshipOf(col, f.flag, look3) >= 0;
        // in 3D it is drawn bigger than its fleet's ships, so it shows at normal zoom
        const fs = model ? Math.max(ss * 1.5, Math.min(7.5, P.z * 25)) : docked ? Math.min(ss, 3.9) : ss;   // docked: a bright dot
        const bow = model ? bowOf(f, head) : null;
        drawFlagship(ctx, sx, sy, fs, col, bow ? bow.a : head, f.flag, T, { fleet: look3, map: model, bank: bow ? bow.v * 0.25 : 0, bare: ss < 4 });
        const crown = !docked && ss >= 4 ? view.decoOf?.(f.owner)?.flagship?.crown : null;
        if (crown) drawCrown(ctx, sx, sy, fs, bow ? bow.a : head, T, crown);
      }
      if (docked) continue;   // at home: just the little constellation
      // its modifiers' icons when close enough to read: the flagship's, and a picked-up one
      if (P.z > 0.18) {
        // as coloured dot icons (icons.js; Phex: no glyphs), the picked-up one beside it
        const mod = hasFlag(f, f.mod, g.T) && f.mod !== f.flag && FLAGS[f.mod] ? f.mod : null, iy = sy + (mine ? clearOf(markR) + 7 : Math.max(18, 40 * sc));   // clear of your ring
        if (FLAGS[f.flag]) drawIcon(ctx, f.flag, mod ? sx - 8 : sx, iy, 15, T);
        if (mod) drawIcon(ctx, mod, sx + 8, iy, 15, T);
      }
      // jammed: its effect is off, a static of sky dots
      if (jammed) {
        ctx.fillStyle = alpha(C['mood-sky'], 0.6);
        ctx.beginPath();
        for (let k = 0; k < 8; k++) dotPath(sx + Math.sin(T * 31 + k * 7) * 26 * sc * 1.4, sy + Math.cos(T * 27 + k * 3) * 26 * sc * 1.4, zr * 0.6);
        ctx.fill();
      }
      // effects
      if (f.type === 'dart' && fx.on && (fight || f.state === 'move')) {
        ctx.fillStyle = alpha(col, 0.35);
        ctx.beginPath();
        for (let i = 0; i < n; i += 2) { const [lx, ly] = form(i); const x = sx + ((lx - 16) * cos - ly * sin) * sc * 1.4, y = sy + ((lx - 16) * sin + ly * cos) * sc * 1.4; dotPath(x, y, zr * 0.6); }
        ctx.fill();
      }
      if (f.type === 'lance') {
        // charge: the column's nose glows brighter; volley: a dotted beam into the fight
        const glow = fight ? (fx.on ? 1 : fx.k) : 0.2;
        ctx.fillStyle = alpha('#ffffff', 0.25 + 0.6 * glow);
        ctx.beginPath(); dotPath(sx + cos * 24 * sc * 1.4, sy + sin * 24 * sc * 1.4, zr * (1 + glow * 1.5)); ctx.fill();
        const aim = aimOf(f);
        if (aim) drawLance(ctx, sx + cos * 24 * sc * 1.4, sy + sin * 24 * sc * 1.4, aim[0], aim[1], T + f.id, fx.k, fx.on, C['mood-sky'], fxScale(sc));   // charge, then an energy burst
      }
      if (f.type === 'ward') {
        const rr = (14 + n * 0.9 + 10) * sc * 1.4 * (fx.on ? 1 + 0.3 * Math.sin(fx.k * Math.PI) : 1);
        if (fx.on && (fight || f.state === 'monster')) { drawSpikes(ctx, sx, sy, rr, Math.max(1.2, zr), T, Math.sin(fx.k * Math.PI)); drawHexShield(ctx, sx, sy, rr * 1.35, Math.sin(fx.k * Math.PI), C['mood-mint'], fxScale(sc)); }   // magnet fluid and a hex shield
        else {
          const m = 18;
          ctx.fillStyle = alpha(C['mood-sky'], fx.on ? 0.85 : 0.25);
          ctx.beginPath();
          for (let k = 0; k < m; k++) { const t = k / m * 6.283 + T * 0.8; dotPath(sx + Math.cos(t) * rr, sy + Math.sin(t) * rr, zr * 0.7); }
          ctx.fill();
        }
      }
      if (f.type === 'dart') { const aim = aimOf(f); if (aim) drawMissiles(ctx, sx, sy, aim[0], aim[1], T, col, fxScale(sc), f.id); }   // homing missiles
      if (g.T < f.overUntil) dottedCircle(f.x, f.y, 40, C['mood-amber'], { step: 6, size: 1, spin: T * 3, a: 0.6 });
      if (g.T < f.boostUntil) {
        ctx.fillStyle = alpha(col, 0.5);
        ctx.beginPath();
        for (let k = 1; k < 7; k++) dotPath(sx - cos * k * 9, sy - sin * k * 9, zr * (1 - k / 8));
        ctx.fill();
      }
      // retreating: dots pulled in, a countdown ring
      if (f.retreat > 0) {
        const left = f.retreat / RULES.retreatS, m = 16;
        ctx.fillStyle = col;
        ctx.beginPath();
        for (let k = 0; k < Math.ceil(m * left); k++) { const t = -Math.PI / 2 + k / m * 6.283; dotPath(sx + Math.cos(t) * 30, sy + Math.sin(t) * 30, 1.8); }
        ctx.fill();
      }
      // your fleets carry their number
      if (f.owner === me && f.state !== 'home') {
        ctx.font = '600 11px Fredoka, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C.ink;
        ctx.fillText(String(f.idx + 1), sx, sy - clearOf(markR) - 5);
      }
    }
  }

  function drawMarks(dt) {
    for (let k = marks.length - 1; k >= 0; k--) {
      const m = marks[k];
      m.t += dt;
      if (m.t >= m.life) { marks.splice(k, 1); continue; }
      const u = m.t / m.life;
      if (m.kind === 'ring') dottedCircle(m.x, m.y, m.r * (0.3 + u * 0.7), m.color, { step: 10, size: 1.6, a: 1 - u });
      if (m.kind === 'dome') { const [sx, sy] = S(m.x, m.y); if (onScreen(sx, sy, 300)) drawShieldGone(ctx, sx, sy, Math.max(62 * zAt(m.x, m.y) < LOD && m.pid !== me ? 8 : 12, 62 * zAt(m.x, m.y)), u, m.broken); }
      if (m.kind === 'call' || m.kind === 'burst') {   // a boss calls its family; one of them goes down
        const [sx, sy] = S(m.x, m.y);
        if (!onScreen(sx, sy, 300)) continue;
        if (m.kind === 'call') drawCall(ctx, sx, sy, Math.max(10, MON_R * zAt(m.x, m.y)), u, m.color, m.words);
        else burst(ctx, sx, sy, u, m.color, Math.max(14, RULES.kinR * zAt(m.x, m.y)), 24, 3);
        continue;
      }
      if (m.kind === 'help') dottedCircle(m.x, m.y, 90 + Math.sin(u * 18) * 20, m.color, { step: 8, size: 2, a: 1 - u });
      if (m.kind === 'gather') {
        const f = g.F(m.fid);
        if (f && f.retreat > 0) dottedCircle(f.x, f.y, 60 * (1 - u), m.color, { step: 6, size: 1.4, a: 0.8, spin: u * 9 });
      }
      if (m.kind === 'loot' || m.kind === 'whole') {   // a won treasure's points; ships back whole at home
        const [sx, sy] = S(m.x, m.y);
        if (!onScreen(sx, sy, 80)) continue;
        if (m.kind === 'loot') for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, d = 20 + u * 90; ctx.fillStyle = alpha(m.color, 1 - u); ctx.beginPath(); dotPath(sx + Math.cos(a) * d, sy + Math.sin(a) * d - u * 30, 2.2); ctx.fill(); }
        ctx.fillStyle = alpha(m.color, 1 - u * u);
        ctx.font = `400 ${m.kind === 'loot' ? 22 : 13}px Bungee, Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(m.kind === 'loot' ? (m.pts ? `+${m.pts}` : txt('Treasure!')) : txt('+{n} back', { n: m.n }), sx, sy - 30 - u * 40);
        continue;
      }
      if (m.kind === 'pop') {
        const [sx, sy] = S(m.x, m.y);
        if (!onScreen(sx, sy)) continue;
        drawPopcorn(ctx, sx, sy, Math.max(1.4, 5 * zAt(m.x, m.y)), u, m.color, m.n);   // a kill pops like popcorn
        ctx.fillStyle = alpha(m.color, 1 - u);
        if (m.pts && m.mult !== 1) {
          ctx.font = '400 13px Bungee, Fredoka, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(m.mult ? `+${m.pts}` : '+0', sx, sy - 14 - u * 16);
        }
      }
    }
  }

  // over the system in 3D: what the picture under this canvas has not. Its rings and ways go into the picture itself (view.lens.ring, .line)
  function overlay(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); view.faces.length = 0; view.signs.length = 0; const lens = view.lens, words = (size, base = 'middle') => { ctx.font = `500 ${size}px Fredoka, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = base; };
    for (const z of g.zones) dottedCircle(z.x, z.y, z.r, C['mood-amber'], { step: 12, size: 1.2, a: 0.45, spin: -T * 0.05 });
    if (view.planet >= 0 && g.sys.bodies[view.planet]) { const p = g.sys.at(view.planet); dottedCircle(p.x, p.y, Math.max(lens.bodyR(view.planet) * 1.3, 16 / zAt(p.x, p.y)), BLUE, { step: 11, size: 2.2, spin: T * 0.6 }); }
    if (g.bld && view.plan) view.planDrawn = drawPlan(ctx, g, { S, z: P.z, t: T, W, H, lens }, view.plan);
    if (g.bld) drawNeeds(ctx, g, { S, zAt, t: T, W, H, me, signs: view.signs, hidden: (x, y) => lens.hidden(x, y) });   // worn structures (own-things.md)
    for (const b of g.bonuses) {   // what it is, or when it comes back
      const z = zAt(b.x, b.y), [sx, sy] = S(b.x, b.y, 30); if (40 * z < 4 || !onScreen(sx, sy) || lens.hidden(b.x, b.y)) continue;
      if (b.active) drawIcon(ctx, b.kind === 'mod' ? b.mod : BONUS_ICON[b.kind], sx, sy, Math.max(13, Math.min(26, 40 * z)), T); else if (!b.loose) { words(11); ctx.fillStyle = C['ink-muted']; ctx.fillText(String(Math.max(0, Math.ceil(b.back - g.T))), sx, sy); }
    }
    for (const m of g.monsters ?? []) { if (m.alive) continue; const [sx, sy] = S(m.x, m.y), r = MON_R * zAt(m.x, m.y); if (r <= 6 || !onScreen(sx, sy)) continue; dottedCircle(m.x, m.y, MON_R * 1.4, C['ink-muted'], { step: 10, size: 1, a: 0.4 }); words(Math.max(10, Math.min(18, r * 0.4))); ctx.fillStyle = C['ink-muted']; ctx.fillText(String(Math.max(0, Math.ceil(m.back - g.T))), sx, sy); }
    for (const p of g.players) {
      if (p.away) continue; const t = p.id === me ? p.tpTo : null;
      if (t) { const [sx, sy] = S(t.x, t.y); dottedLine(p.x, p.y, t.x, t.y, BLUE, { step: 14, size: 1.6, a: 0.6, off: (T * 2) % 1 }); for (const id of t.fids) { const f = g.F(id); if (f && f.state !== 'home') dottedLine(f.x, f.y, t.x, t.y, BLUE, { step: 18, size: 1.3, a: 0.45, off: (T * 2) % 1 }); } ctx.font = '400 13px Bungee, Fredoka, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillStyle = C.ink; ctx.fillText(txt('{n} s · tap to stop', { n: Math.max(0, t.at - g.T).toFixed(1) }), sx, sy - Math.max(34, 110 * zAt(t.x, t.y))); }
      const r = 62 * zAt(p.x, p.y), face = p.id !== me && !p.bot && r >= FACE_R ? view.faceOf?.(p.id) : null; if (!face) continue;
      const [sx, y0] = S(p.x, p.y, 0), y = y0 + r * 1.3 + 20; if (!onScreen(sx, y) || lens.hidden(p.x, p.y)) continue; view.faces.push({ pid: p.id, x: sx, y });
      ctx.save(); ctx.beginPath(); ctx.arc(sx, y, 15, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(face.img, sx - 15, y - 15, 30, 30); ctx.restore(); ctx.fillStyle = face.color; ctx.beginPath(); for (let i = 0; i < 20; i++) dotPath(sx + Math.cos(i * Math.PI / 10) * 17.5, y + Math.sin(i * Math.PI / 10) * 17.5, 1.4); ctx.fill();
    }
    for (const f of g.fleets) {   // its modifiers, close enough to read
      if (f.ships <= 0 || f.state === 'home' || g.P(f.owner).away) continue; const z = zAt(f.x, f.y); if (z < 0.18) continue; const [sx, sy] = S(f.x, f.y, 46); if (!onScreen(sx, sy) || lens.hidden(f.x, f.y, 46)) continue;
      const mod = hasFlag(f, f.mod, g.T) && f.mod !== f.flag && FLAGS[f.mod] ? f.mod : null, iy = sy + Math.max(20, 74 * z); if (FLAGS[f.flag]) drawIcon(ctx, f.flag, mod ? sx - 8 : sx, iy, 15, T); if (mod) drawIcon(ctx, mod, sx + 8, iy, 15, T);
    }
    drawMarks(dt); drawFightMarks(); drawTarget(); drawForms(); view.flags?.(ctx, T); drawAim(); drawTpPreview();
  }

  view.frame = (dt) => {
    startLap();
    T += dt;
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) resize();
    if (gd) gd.off = !!view.lens;
    events();
    if (view.lens) { overlay(dt); lap?.('marks'); return; }
    for (const f of g.fleets) {
      const l = last.get(f.id);
      // only fleets on screen part the ground: at 100 a team over a thousand fly at once
      if (l && f.state === 'move' && dt > 0 && groundFx() && onScreen(...S(f.x, f.y), 60)) {
        const vx = (f.x - l.x) / dt, vy = (f.y - l.y) / dt;
        if (vx * vx + vy * vy > 100) {
          field.wake(f.x, f.y, vx, vy, 40);
          if (g.T < f.boostUntil) field.trail(f.x, f.y, f.x - l.x, f.y - l.y, teamColor(g.P(f.owner).team));
        }
      }
      if (l) { l.x = f.x; l.y = f.y; } else last.set(f.id, { x: f.x, y: f.y });
    }
    field.step(Math.min(dt, 0.05));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gd && !gd.lost) { ctx.clearRect(0, 0, W, H); gd.begin(W, H, dpr, C['night-900']); }   // the night is the GPU canvas's, under this one
    else { ctx.fillStyle = C['night-900']; ctx.fillRect(0, 0, W, H); }
    view.gl = !!gd && !gd.lost;
    if (view.gl && g.sys && gd.sky) gd.sky.view = { x: P.x / R, y: P.y / R, z: R * P.z * dpr };
    lap?.('ground');
    drawField(); lap?.('field');
    drawMap();
    drawBattles(); lap?.('battles');
    if (g.guard) drawGuard(ctx, g, { S, z: P.z, t: T, W, H });   // the Aerie Guard's patrols, under the people's ships
    drawMotherships(); lap?.('ms');
    drawTeleports(); drawDocks(); drawSeen();
    if (rift) drawWormholes(ctx, g, { S, z: P.z, t: T, W, H });   // both ends of every jump, for everyone
    lap?.('jumps');
    drawFleets(); lap?.('fleets');
    if (g.eco) drawCargo(ctx, g, { S, z: P.z, t: T, W, H });   // chill: mining beams and full holds
    if (g.bld) drawHaulers(ctx, g, { S, z: P.z, t: T, W, H });   // chill: convoys and drones
    if (g.pir) drawPirates(ctx, g, { S, z: P.z, t: T, W, H });   // chill: pirates
    lap?.('chill');
    drawMarks(dt); drawFightMarks(); lap?.('marks');
    drawTarget();
    drawForms();
    view.flags?.(ctx, T);   // flags on the map (marks-view.js)
    drawAim();
    drawTpPreview();
    if (view.gl) gd.end();
    lap?.('gpu');
  };
  // view.parts: a Map the frame adds its parts' ms to (?fps, fps.js), or null: no timing
  view.parts = null;
  let lap = null, lapT = 0;
  const startLap = () => { const m = view.parts; if (!m) { lap = null; return; } lapT = performance.now(); lap = (k) => { const t = performance.now(); m.set(k, (m.get(k) ?? 0) + t - lapT); lapT = t; }; };
  view.target = null;
  // the first tap of a send (Phex: "a quick double tap with visual pointella style feedback after the first
  // tap"): a dotted ring closes in on the spot and stays, turning, as long as its ring of discs is open (aim-ring.js), and
  // dots run from each picked fleet to it. view.aim = { x, y, t0 (s, performance.now), color, fids }
  view.aim = null;
  // a held teleport (ui.js teleportAt, Phex: "it needs a preview when hold"): view.tpPreview = { tx, ty (the
  // finger), x, y (where it lands), moved, wait } or { tx, ty, why }. The ghost of your mothership where it
  // lands in a ring of dots, dots from the finger when the spot was moved to a free one, the jump's seconds;
  // refused: a coral ring with a cross of dots under the finger, and why.
  view.tpPreview = null;
  function drawTpPreview() {
    const v = view.tpPreview, p = g.P(me); if (!v || !p) return;
    const r = Math.max(12, 62 * P.z), font = `400 ${Math.max(11, Math.min(16, r * 0.4))}px Bungee, Fredoka, system-ui`;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    if (v.why) {
      const [sx, sy] = S(v.tx, v.ty), col = C['mood-coral'];
      dottedCircle(v.tx, v.ty, Math.max(70, 24 / P.z), col, { step: 10, size: 1.6, spin: T, a: 0.85 });
      ctx.fillStyle = alpha(col, 0.9); ctx.beginPath();
      for (let k = -3; k <= 3; k++) { dotPath(sx + k * 5, sy + k * 5, 2); dotPath(sx + k * 5, sy - k * 5, 2); }
      ctx.fill();
      ctx.fillStyle = C.ink; ctx.fillText(inLang(v.why), sx, sy - Math.max(30, 70 * P.z));
      return;
    }
    const [sx, sy] = S(v.x, v.y);
    if (v.moved) dottedLine(v.tx, v.ty, v.x, v.y, BLUE, { step: 12, size: 1.4, a: 0.6, off: (T * 2) % 1 });
    dottedCircle(v.x, v.y, 120, BLUE, { step: 10, size: 1.8, spin: T * 2, a: 0.9 });
    ctx.globalAlpha = 0.55;
    if (!view.lens) drawMothership(ctx, sx, sy, r * 0.8, T, teamColor(p.team), { look: TEAM_LOOKS[p.team], hull: p.hull / RULES.hull, fleet: view.fleetOf?.(p.id), ...helmOf(p) });
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.ink; ctx.fillText(v.wait != null ? `${Math.round(v.wait)} s` : '', sx, sy - r * 2);
  }
  // formations of your team: a thin line of dots from the middle to each fleet (formation.js)
  function drawForms() {
    const team = g.P(me)?.team;
    for (const q of g.forms ?? []) if (q.team === team) for (const [id] of q.at) { const f = g.F(id); if (f?.form === q.id) dottedLine(q.x, q.y, f.x, f.y, C[q.rally == null ? 'mood-mint' : 'mood-lilac'], { step: 13, size: 1.3, a: 0.45, off: (T * 1.2) % 1 }); }
  }
  function drawAim() {
    const a = view.aim; if (!a) return;
    const age = performance.now() / 1000 - a.t0, u = Math.min(1, age / 0.45);
    const [sx, sy] = S(a.x, a.y), r = 64 - 30 * (1 - (1 - u) ** 2), n = 18, spin = u * 1.4 + age * 0.5;
    ctx.fillStyle = alpha(a.color, 0.95); ctx.beginPath();
    for (let k = 0; k < n; k++) { const t = k / n * 6.2832 + spin; dotPath(sx + Math.cos(t) * r, sy + Math.sin(t) * r, k % 3 === 0 ? 3.4 : 2.2); }
    dotPath(sx, sy, 4); ctx.fill();
    // where it is, in numbers, under the ring's widest (docs/lms/coordinates.md)
    ctx.font = '400 13px Bungee, Fredoka, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.ink; ctx.fillText(xyText(a.x, a.y), sx, sy + 70);
    ctx.fillStyle = alpha(a.color, 0.5); ctx.beginPath();
    for (const id of a.fids) {
      const f = g.F(id), o = f && (f.state === 'home' ? g.P(f.owner) : f); if (!o) continue;
      if (view.lens) { dottedLine(o.x, o.y, a.x, a.y, a.color, { step: 20, size: 1.8, a: 0.6, off: (age * 8) % 1 }); continue; }
      const [fx, fy] = S(o.x, o.y), d = Math.hypot(sx - fx, sy - fy), m = Math.min(40, Math.floor(d / 22));
      for (let k = 1; k < m; k++) { const v = ((k / m) + age * 0.35) % 1; dotPath(fx + (sx - fx) * v, fy + (sy - fy) * v, 1.8); }
    }
    ctx.fill();
  }
  // a marked mothership (a help ask's 🎯): amber rings that breathe, and a trail
  // of dots from your mothership to it
  function drawTarget() {
    const t = view.target && g.P(view.target.pid), m = g.P(me);
    if (!t) return;
    const col = C['mood-amber'];
    dottedCircle(t.x, t.y, 120 + Math.sin(T * 4) * 12, col, { step: 9, size: 2, spin: T * 0.8, a: 0.9 });
    dottedCircle(t.x, t.y, 160, col, { step: 14, size: 1.4, spin: -T * 0.5, a: 0.45 });
    if (m && t !== m) dottedLine(m.x, m.y, t.x, t.y, col, { step: 16, size: 1.5, a: 0.5, off: (T * 2) % 1 });
  }

  view.shieldFx = shieldFx; view.domeOf = domeOf;
  return view;
}
