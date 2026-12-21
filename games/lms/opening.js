// Last Man Standing: the chill opening scene (docs/lms/opening.md; Phex: "not a trailer only but an ingame
// opening scene"). The first time a player picks Chill it plays inside the game, in their own galaxy and their
// own home system, about 40 s: the galaxy, home, the arrival with the captain talking, gather, build, a pirate
// raid, a look further in, then the HUD comes back and it is their turn. Skip (bottom right) ends it at any
// moment; a tap anywhere else does nothing. The guide's Replay plays it again.
//
// The scene only looks: the drones, the convoy, the build site, the pirates and the fleet that chases them are
// drawn with the game's own drawing (build-view.js, eco-view.js, looks.js) but are not in the rules, so nothing
// is sent to a server and nothing is left in the world after (choice; Phex may want the station as a start gift).
// Offline the rules hold still while it plays (ui.js asks `holds`); online the world goes on.
//
//   const op = createOpening({ host, before, view: () => view, game: () => g, me: () => ME, galaxy, onEnd, store, slowFps })
//     galaxy: null (a chill world without the galaxy: the galaxy beats are left out) or
//             { gv, open(), close(), home, name(id) }   gv: the galaxy view (galaxy-view.js)
//   op.shouldPlay()     not seen yet on this device (localStorage lms.opening)
//   op.start()          play from the first beat (Replay too); op.skip() ends it now
//   op.frame(dt)        each frame, before the map is drawn: moves the camera, draws the staged parts
//   op.isOn  op.beat (the beat's id)  op.t (seconds into the beat)  op.holds (offline: rules hold still)
//   BEATS, beatsFor(hasGalaxy), OPENING

import { BRAND } from '../../ui/brand.js';
import { TEAMS } from './rules.js';
import { drawStructs, drawHaulers, drawPirates } from './build-view.js';
import { drawDeposit } from './eco-view.js';
import { drawShip } from './looks.js';
import { burst } from './battle-fx.js';
import { drawCaptain, CAPTAIN } from './captain-dots.js';

const C = BRAND.color, TAU = Math.PI * 2;
export const OPENING = Object.freeze({
  key: 'lms.opening',   // localStorage: '1' once seen (or skipped)
  slowFps: 30,          // a phone under this in the first 2 s jumps to the hand over (choice)
  fade: 0.6,            // the words' fade in and out, seconds
});

// The beats (choices: lengths, words, the captain's lines; Phex may change any of them). where: 'galaxy' beats
// play on the galaxy map, 'system' on the map of the home system.
export const BEATS = Object.freeze([
  { id: 'galaxy', len: 7, where: 'galaxy', words: ['400 star systems', 'One of them is yours'] },
  { id: 'home', len: 4, where: 'galaxy', words: ['{home}'] },
  { id: 'arrival', len: 5, where: 'system', say: 'Fuel\'s low, Commander. The belt out there has ore.' },
  { id: 'gather', len: 4, where: 'system', words: ['Gather'] },
  { id: 'build', len: 5, where: 'system', words: ['Build'] },
  { id: 'danger', len: 5, where: 'system', words: ['Pirates hunt the weak'] },
  { id: 'further', len: 5, where: 'galaxy', words: ['Further in, it gets hard'] },
  { id: 'hand', len: 5, where: 'system', words: ['Your turn'], say: 'Tap the belt to mine. I\'ll keep watch.' },
].map((b) => Object.freeze(b)));
export const beatsFor = (hasGalaxy) => BEATS.filter((b) => hasGalaxy || b.where !== 'galaxy');

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const lerp = (a, b, k) => a + (b - a) * k;
const camTo = (cam, a, b, k) => { cam.x = lerp(a.x, b.x, k); cam.y = lerp(a.y, b.y, k); cam.z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)); };

export function createOpening({ host = document.body, before = null, view, game, me, galaxy = null, onEnd = () => {}, store = globalThis.localStorage, slowFps = OPENING.slowFps } = {}) {
  // the layer: over the map and the galaxy, under the hall and the menus; it takes every touch so a tap on the
  // map gives no order while the scene plays. Only Skip answers.
  const el = document.createElement('div'); el.id = 'opening'; el.hidden = true;
  el.innerHTML = '<canvas class="op-stage"></canvas><div class="op-words"><b></b><span></span></div>' +
    '<div class="op-say pt-panel"><canvas class="op-face"></canvas><div><b class="op-who"></b><span class="op-line"></span></div></div>' +
    '<button id="opSkip" class="pt-btn" type="button">Skip</button>';
  host.insertBefore(el, before);
  const cv = el.querySelector('.op-stage'), ctx = cv.getContext('2d');
  const wordsEl = el.querySelector('.op-words'), sayEl = el.querySelector('.op-say'), face = el.querySelector('.op-face'), fctx = face.getContext('2d');
  el.querySelector('.op-who').textContent = CAPTAIN.name;
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'touchstart']) el.addEventListener(ev, (e) => { if (e.target.id !== 'opSkip') { e.stopPropagation(); if (ev === 'wheel') e.preventDefault(); } }, { passive: false });
  el.querySelector('#opSkip').addEventListener('click', (e) => { e.stopPropagation(); op.skip(); });

  let beats = [], i = -1, t = 0, on = false, from = null, to = null, stage = null, galOpen = false, firstT = 0, firstN = 0, slowChecked = false, W = 0, H = 0, dpr = 1;

  function size() {
    dpr = Math.min(2, globalThis.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    face.width = Math.round(64 * dpr); face.height = Math.round(77 * dpr);
  }
  addEventListener('resize', () => { if (on) size(); });

  // where the staged parts stand, round your mothership: the nearest deposit of the system (a made-up one when it
  // has none near), the build site on the other side, the pirates from further out
  function makeStage() {
    const g = game(), p = g.P(me());
    const deps = (g.deposits ?? []).filter((d) => d.kind !== 'energy').map((d) => ({ d, k: Math.hypot(d.x - p.x, d.y - p.y) })).sort((a, b) => a.k - b.k);
    const near = deps.find((e) => e.k > 300 && e.k < 1500)?.d;
    const ang = near ? Math.atan2(near.y - p.y, near.x - p.x) : -0.6;
    const dep = near ? { x: near.x, y: near.y, kind: near.kind, real: true } : { x: p.x + Math.cos(ang) * 800, y: p.y + Math.sin(ang) * 800, kind: 'ore', real: false };
    const site = { x: p.x + Math.cos(ang + 2.2) * 650, y: p.y + Math.sin(ang + 2.2) * 650 };
    const pir = { x: site.x + Math.cos(ang + 2.6) * 1400, y: site.y + Math.sin(ang + 2.6) * 1400 };
    return { team: p.team, ms: { x: p.x, y: p.y }, dep, site, pir, ang };
  }
  // the staged world at time t into beat id, as the game's drawing wants it ({ structs, haulers, pirates })
  function staged(id, k) {
    const s = stage, team = s.team, out = { structs: [], haulers: [], pirates: [], T: 0, M: () => null, pir: { p: () => null } };
    const at = (a, b, f) => ({ x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) });
    const head = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { hx: (b.x - a.x) / d, hy: (b.y - a.y) / d }; };
    if (id === 'gather' || id === 'build' || id === 'danger') {   // two drones shuttle between the belt and home
      for (let n = 0; n < 2; n++) {
        const ph = ((t * 0.35 + n * 0.5) % 1), out1 = ph < 0.5, f = ease(out1 ? ph * 2 : (1 - ph) * 2);
        const a = out1 ? s.ms : s.dep, b = out1 ? s.dep : s.ms, q = at(s.ms, s.dep, f);
        out.haulers.push({ id: -10 - n, kind: 'drone', team, x: q.x, y: q.y, load: { [s.dep.kind]: 1 }, ...head(a, b) });
      }
    }
    if (id === 'build') {   // a convoy flies to the dotted site, then it stands
      const built = k > 0.62, f = ease(Math.min(1, k / 0.6));
      out.structs.push({ id: -1, kind: 'station', team, x: s.site.x, y: s.site.y, hp: 600, built });
      if (!built) { const q = at(s.ms, s.site, f); out.haulers.push({ id: -20, kind: 'convoy', team, x: q.x, y: q.y, load: { ore: 1 }, ...head(s.ms, s.site) }); }
    }
    if (id === 'danger' || id === 'hand') out.structs.push({ id: -1, kind: 'station', team, x: s.site.x, y: s.site.y, hp: id === 'danger' ? 600 - 140 * Math.min(1, k * 2) : 460, built: true });
    if (id === 'danger') {   // two pirates come for the station; your fleet comes out and they run
      const come = ease(Math.min(1, k / 0.45)), run = ease(Math.max(0, (k - 0.55) / 0.45));
      for (let n = 0; n < 2; n++) {
        const side = { x: -Math.sin(s.ang) * 160 * (n ? 1 : -1), y: Math.cos(s.ang) * 160 * (n ? 1 : -1) };
        const near = { x: s.site.x + (s.pir.x - s.site.x) * 0.18 + side.x, y: s.site.y + (s.pir.y - s.site.y) * 0.18 + side.y };
        const far = { x: s.pir.x + side.x, y: s.pir.y + side.y };
        const q = run > 0 ? at(near, far, run) : at(far, near, come);
        out.pirates.push({ id: -30 - n, x: q.x, y: q.y, ...head(run > 0 ? near : far, run > 0 ? far : near), hp: 40 - 26 * run - (n ? 14 * run : 0), flee: run > 0, firing: come >= 1 && run === 0 ? -1 : null });
      }
    }
    return out;
  }
  // the fleet that chases them, drawn as ships in your colour
  function drawFleet(S, z, k) {
    const s = stage, go = ease(Math.max(0, (k - 0.35) / 0.45)), col = TEAMS[s.team]?.color ?? C.dot;
    if (go <= 0) return;
    const to = { x: lerp(s.site.x, s.pir.x, 0.22), y: lerp(s.site.y, s.pir.y, 0.22) }, x0 = lerp(s.ms.x, to.x, go), y0 = lerp(s.ms.y, to.y, go), hd = Math.atan2(to.y - s.ms.y, to.x - s.ms.x);
    for (let n = 0; n < 7; n++) {
      const r = n === 0 ? 0 : 40 + (n % 3) * 26, a = n * 2.4, [x, y] = S(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r);
      drawShip(ctx, x, y, Math.max(3, 22 * z), col, hd, 'dart');
    }
  }

  // the camera's end for a beat on the map of the system
  function sysCam(id) {
    const s = stage, v = view(), { W: w, H: h } = v.size, near = Math.min(w, h) / 1100;
    if (id === 'arrival') return { x: s.ms.x, y: s.ms.y, z: near * 1.2 };
    if (id === 'gather') { const d = Math.hypot(s.dep.x - s.ms.x, s.dep.y - s.ms.y); return { x: (s.ms.x + s.dep.x) / 2, y: (s.ms.y + s.dep.y) / 2, z: Math.max(near * 0.6, Math.min(near * 1.1, Math.min(w, h) / (d + 500))) }; }
    if (id === 'build') return { x: (s.site.x * 2 + s.ms.x) / 3, y: (s.site.y * 2 + s.ms.y) / 3, z: near * 1.05 };
    if (id === 'danger') return { x: lerp(s.site.x, s.pir.x, 0.12), y: lerp(s.site.y, s.pir.y, 0.12), z: near * 0.85 };
    return { x: s.ms.x, y: s.ms.y, z: near };   // the hand over: where focusHome puts it
  }
  // the camera's end for a beat on the galaxy map, in the galaxy view's turned frame
  function galCam(id) {
    const gv = galaxy.gv, keep = { ...gv.cam };
    if (id === 'galaxy') gv.look(galaxy.home, 3.2);
    else if (id === 'home') gv.look(galaxy.home, 18);
    else { gv.cam.x = 0; gv.cam.y = 0; gv.cam.z = 1.25; }   // further in: the core and its walls
    const end = { ...gv.cam }; Object.assign(gv.cam, keep); return end;
  }

  function enter(n) {
    i = n; t = 0;
    const b = beats[i];
    if (!b) { finish(); return; }
    if (b.where === 'galaxy') {
      if (!galOpen) { galaxy.open(); galOpen = true; }
      const gv = galaxy.gv;
      if (b.id === 'galaxy') { gv.cam.x = 0; gv.cam.y = 0; gv.cam.z = 0.9; }
      from = { ...gv.cam }; to = galCam(b.id);
    } else {
      if (galOpen) { galaxy.close(); galOpen = false; }
      const v = view();
      if (b.id === 'arrival') { v.cam.x = stage.ms.x; v.cam.y = stage.ms.y; v.cam.z = Math.max(v.minZ(), Math.min(v.size.W, v.size.H) / 1100 * 0.35); }
      from = { ...v.cam }; to = sysCam(b.id);
    }
    // the words
    const w = (b.words ?? []).map((s) => s.replace('{home}', galaxy?.name?.(galaxy.home) ?? 'Home'));
    wordsEl.querySelector('b').textContent = w[0] ?? '';
    wordsEl.querySelector('span').textContent = w[1] ?? '';
    wordsEl.dataset.has = w.length ? '1' : '';
    el.querySelector('.op-line').textContent = b.say ?? '';
    sayEl.hidden = !b.say;
    el.dataset.beat = b.id;
  }
  function finish() {
    if (!on) return;
    on = false; el.hidden = true; delete document.body.dataset.opening;
    if (galOpen) { galaxy.close(); galOpen = false; }
    try { store?.setItem(OPENING.key, '1'); } catch { /* private mode */ }
    const v = view(), s = stage;
    if (s && v) { v.cam.x = s.ms.x; v.cam.y = s.ms.y; v.cam.z = Math.min(v.size.W, v.size.H) / 1100; }
    onEnd();
  }

  const op = {
    get isOn() { return on; },
    get beat() { return on ? beats[i]?.id ?? null : null; },
    get t() { return t; },
    get beats() { return beats.map((b) => b.id); },
    get stage() { return stage; },
    get holds() { return on; },
    staged: (id, k) => staged(id, k),
    shouldPlay() { try { return store?.getItem(OPENING.key) !== '1'; } catch { return true; } },
    start() {
      if (!game()?.P?.(me())) return false;
      beats = beatsFor(!!galaxy?.gv); stage = makeStage();
      on = true; el.hidden = false; document.body.dataset.opening = ''; size();
      firstT = 0; firstN = 0; slowChecked = !slowFps;
      enter(0); return true;
    },
    skip() { finish(); },
    // dt in seconds. Returns true while the scene plays.
    frame(dt) {
      if (!on) return false;
      if (!slowChecked) { firstT += dt; firstN++; if (firstT >= 2) { slowChecked = true; if (firstN / firstT < slowFps && i < beats.length - 1) enter(beats.length - 1); } }
      t += dt;
      let b = beats[i];
      if (t >= b.len) { enter(i + 1); if (!on) return false; b = beats[i]; }
      const k = Math.min(1, t / b.len), kc = ease(Math.min(1, t / Math.min(b.len, 3.2)));
      if (b.where === 'galaxy') camTo(galaxy.gv.cam, from, to, kc);
      else camTo(view().cam, from, to, kc);
      // the words fade in and out; the second line comes a moment later
      const a = Math.min(1, t / OPENING.fade, (b.len - t) / OPENING.fade);
      wordsEl.style.opacity = String(Math.max(0, a));
      wordsEl.querySelector('span').style.opacity = String(Math.max(0, Math.min(1, (t - 1.4) / OPENING.fade)));
      sayEl.style.opacity = String(Math.max(0, a));
      // the stage
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (b.where === 'system') {
        const v = view(), z = v.cam.z, S = (x, y) => { const q = v.toScreen(x, y); return [q.x, q.y]; };
        const T = performance.now() / 1000, vv = { S, z, t: T, W, H };
        const fadeOut = b.id === 'hand' ? Math.max(0, 1 - t / 2) : 1;
        ctx.globalAlpha = fadeOut;
        if (b.id === 'arrival') { const [x, y] = S(stage.ms.x, stage.ms.y); burst(ctx, x, y, Math.min(1, t / 1.6), C['mood-sky'], 260 * z + 30, 40, 3); }
        if (!stage.dep.real && ['gather', 'build', 'danger'].includes(b.id)) { const [x, y] = S(stage.dep.x, stage.dep.y); drawDeposit(ctx, x, y, Math.max(3, 46 * z), stage.dep.kind, T, 1, 7); }
        const st = staged(b.id, k);
        drawStructs(ctx, st, vv);
        if (b.id === 'build' && k > 0.62) { const [x, y] = S(stage.site.x, stage.site.y); burst(ctx, x, y, Math.min(1, (k - 0.62) * b.len / 1.2), C['mood-sky'], 140 * z + 20, 30, 5); }
        drawHaulers(ctx, st, vv);
        if (b.id === 'danger') {
          drawPirates(ctx, st, vv);
          drawFleet(S, z, k);
        }
        ctx.globalAlpha = 1;
      }
      // the captain
      if (b.say) { fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.clearRect(0, 0, 64, 77); drawCaptain(fctx, 0, 0, 64, performance.now() / 1000, t > 0.4 && t < b.len - 0.6 ? 1 : 0); }
      return true;
    },
  };
  return op;
}
