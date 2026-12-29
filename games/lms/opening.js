// Last Man Standing: the chill opening scene (docs/lms/opening.md; Phex: "not a trailer only but an ingame
// opening scene"). The first time a player picks Chill it plays inside the game, in their own galaxy and their
// own home system, about 46 s: the galaxy, home, the arrival, gather, build, pirates warping in, a look further in,
// then the HUD comes back and it is their turn. The cast talks in a chat at the top (portraits of dots, cast-dots.js). Skip (bottom right) ends it at any
// moment; a tap anywhere else does nothing. The guide's Replay plays it again.
//
// The scene only looks: the drones, the convoy, the build site, the pirates and the fleet that chases them are
// drawn with the game's own drawing (build-view.js, eco-view.js, looks.js) but are not in the rules, so nothing
// is sent to a server and nothing is left in the world after (choice; Phex may want the station as a start gift).
// Offline the rules hold still while it plays (ui.js asks `holds`); online the world goes on.
//
//   const op = createOpening({ host, before, view: () => view, game: () => g, me: () => ME, galaxy, onEnd, store, slowFps, voice, gesture })
//     voice: the characters' voices (src/chars/voice.js createVoice) or null: each chat line is said in its speaker's
//            voice, the portrait's mouth opens with its loudness
//     three: the live 3D (opening-3d.js createOpening3d) or null: the cast's models and the new ships load first, on the
//            start card with a bar of dots (Phex: "a full asset loading bar so it aint laging after starting"), and the
//            scene begins once they are ready (at most OPENING.loadMax s; a slow phone drops them later); each one drawn in 3D as soon as it
//            is ready, in 2D before (Phex picked "Live 3D in the game")
//     gesture(): called on the tap that begins it (full screen and sound need a tap; Phex: "has to enter full screen
//            mode first")
//     galaxy: null (a chill world without the galaxy: the galaxy beats are left out) or
//             { gv, open(), close(), home, name(id) }   gv: the galaxy view (galaxy-view.js)
//   op.shouldPlay()     not seen yet on this device (localStorage lms.opening)
//   op.start({ wait })  play from the first beat (Replay too); wait: first a "Tap to begin" card (no tap came
//                       before it, as on the chill link): the tap calls gesture() and the scene begins
//   op.begin()          that tap (while the live 3D loads: it begins once loaded); op.waiting while the card shows,
//                       op.loading while its bar fills; op.skip() ends it now
//   op.frame(dt)        each frame, before the map is drawn: moves the camera, draws the staged parts
//   op.isOn  op.beat (the beat's id)  op.t (seconds into the beat)  op.holds (offline: rules hold still)
//   BEATS, beatsFor(hasGalaxy), OPENING

import { BRAND } from '../../ui/brand.js';
import { TEAMS } from './rules.js';
import { drawStructs, drawHaulers, drawPirates } from './build-view.js';
import { drawDeposit } from './eco-view.js';
import { drawShip } from './looks.js';
import { burst } from './battle-fx.js';
import { drawPortrait, CAST, PW, PH } from './cast-dots.js';
import { OPENING_CHAT } from './opening-lines.js';
import { SHIPS_3D } from './opening-3d.js';
import { t as txt } from '../../ui/text.js';

const C = BRAND.color, TAU = Math.PI * 2;
export const OPENING = Object.freeze({
  key: 'lms.opening',   // localStorage: '1' once seen (or skipped)
  slowFps: 30,          // a phone under this in the first 2 s jumps to the hand over (choice)
  loadMax: 90,          // seconds the start card waits for the live 3D at most; then it begins with what is ready (choice)
  fade: 0.6,            // the words' fade in and out, seconds
  cut: [0.35, 0.45],    // a switch between the galaxy map and your system: seconds of dark before and after it (choice;
                        // Phex: "switches nit smooth": the map's change, and the work it takes, happen in the dark)
});

// The beats (choices: lengths, words, who says what; Phex may change any of them). where: 'galaxy' beats play on
// the galaxy map, 'system' on the map of the home system. chat (opening-lines.js): [seconds into the beat, who, line]:
// the cast talks in a chat at the top (Phex: "showing off our characters. some chat. and like when pirates emerge").
export const BEATS = Object.freeze([
  { id: 'galaxy', len: 7, where: 'galaxy', words: [txt('400 star systems'), txt('One of them is yours')] },
  { id: 'home', len: 4, where: 'galaxy', words: ['{home}'] },
  { id: 'arrival', len: 6, where: 'system' },
  { id: 'gather', len: 5, where: 'system', words: [txt('Gather')] },
  { id: 'build', len: 5, where: 'system', words: [txt('Build')] },
  { id: 'danger', len: 8, where: 'system', words: [txt('Pirates hunt the weak')] },
  { id: 'further', len: 6, where: 'galaxy', words: [txt('Further in, it gets hard')] },
  { id: 'hand', len: 5, where: 'system', words: [txt('Your turn')] },
].map((b) => Object.freeze(OPENING_CHAT[b.id] ? { ...b, chat: OPENING_CHAT[b.id] } : b)));
const LOAD_DOTS = 24;   // the start card's loading bar: a row of dots lit as the models load (dots instead of lines)
export const CHAT_SHOWN = 2;   // lines in the chat at once, the newest at the bottom (choice)
export const TALK_S = 2.2;     // how long a speaker's mouth moves after the line comes
export const beatsFor = (hasGalaxy) => BEATS.filter((b) => hasGalaxy || b.where !== 'galaxy');
// what the live 3D loads, in the order the beats need it: a beat's ships, then its speakers
export function loadOrder(beats) {
  const out = [], seen = new Set(), add = (k, id) => { if (!seen.has(k + id)) { seen.add(k + id); out.push([k, id]); } };
  for (const b of beats) {
    if (b.id === 'build') add('ship', SHIPS_3D.convoy);
    if (b.id === 'danger') { for (const id of SHIPS_3D.pirates) add('ship', id); add('ship', SHIPS_3D.fleet); }
    for (const [, who] of b.chat ?? []) add('head', who);
  }
  return out;
}

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const lerp = (a, b, k) => a + (b - a) * k;
const camTo = (cam, a, b, k) => { cam.x = lerp(a.x, b.x, k); cam.y = lerp(a.y, b.y, k); cam.z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k)); };

export function createOpening({ host = document.body, before = null, view, game, me, galaxy = null, onEnd = () => {}, store = globalThis.localStorage, slowFps = OPENING.slowFps, voice = null, three = null, gesture = () => {} } = {}) {
  // the layer: over the map and the galaxy, under the hall and the menus; it takes every touch so a tap on the
  // map gives no order while the scene plays. Only Skip answers.
  const el = document.createElement('div'); el.id = 'opening'; el.hidden = true;
  el.innerHTML = '<canvas class="op-stage"></canvas><div class="op-words"><b></b><span></span></div>' +
    '<div class="op-fade"></div><div class="op-chat"></div>' +
    '<div class="op-begin"><small>' + txt('a Pointella game') + '</small><b>Last Man Standing</b><span>' + txt('Chill') + '</span>' +
    '<div class="op-load" hidden><div class="op-bar">' + '<i></i>'.repeat(LOAD_DOTS) + '</div><em></em></div>' +
    '<button id="opBegin" class="pt-btn primary" type="button">' + txt('Tap to begin') + '</button></div>' +
    '<button id="opSkip" class="pt-btn" type="button">' + txt('Skip') + '</button>';
  host.insertBefore(el, before);
  const cv = el.querySelector('.op-stage'), ctx = cv.getContext('2d');
  three?.attach(el, el.querySelector('.op-chat'));   // the live 3D's canvas: over the stage and the chat, under the card and Skip
  const wordsEl = el.querySelector('.op-words'), chatEl = el.querySelector('.op-chat'), fadeEl = el.querySelector('.op-fade');
  // the chat: one row a line, a portrait, the name in the speaker's colour, the line
  let lines = [];   // [{ who, text, at, row, cx }] the ones on screen, oldest first
  let said = 0;     // the lines of this beat already in the chat
  const FW = 56, FH = Math.round(FW * PH / PW);
  function say(who, text) {
    const row = document.createElement('div'); row.className = 'op-ln pt-panel'; row.dataset.who = who;
    row.innerHTML = '<canvas></canvas><div><b></b><span></span></div>';
    const c = row.querySelector('canvas'); c.width = Math.round(FW * dpr); c.height = Math.round(FH * dpr);
    row.querySelector('b').textContent = CAST[who]?.name ?? who; row.querySelector('b').style.color = CAST[who]?.tint ?? C.dot;
    row.querySelector('span').textContent = txt(text);
    chatEl.append(row);
    const line = { who, text, at: T, row, cx: c.getContext('2d'), said: null, n: ++lineN };
    lines.push(line);
    voice?.play(who, text).then((l) => { if (l && on && lines.includes(line)) line.said = l; else l?.stop(); }).catch(() => {});
    while (lines.length > CHAT_SHOWN) lines.shift().row.remove();
    paint(line, 0);
  }
  // a portrait: the model's head when the live 3D has it (drawn by it in the portrait's spot, with the stage's
  // ships, in one go: headsNow), else the dots
  let headsNow = [];
  function paint(line, talk, level = null) {
    const g = line.cx;
    if (three?.head(line.who) === 'ready') {
      if (line.row.dataset.look !== '3d') { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); line.row.dataset.look = '3d'; }
      const sd = line.said, at = sd ? sd.said() * line.text.length : (T - line.at) * 15;
      headsNow.push({ who: line.who, line: line.n, talk: { talking: talk > 0, text: line.text, at, level: sd ? level : null, mouth: sd?.mouth?.() ?? null },
        frame: g.canvas.getBoundingClientRect(), row: line.row.getBoundingClientRect(), dim: line !== lines[lines.length - 1] });
      return;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, FW, FH);
    line.row.dataset.look = 'dots';
    drawPortrait(g, line.who, 0, 0, FW, T, talk, level);
  }
  // the live 3D's frame: the ships it can draw and the heads; returns the ship keys it drew
  function draw3d(list = []) {
    if (!three) return new Set();
    try { const out = three.draw({ ships: list, heads: headsNow, W, H, dt: frameDt }); return out.ships; } catch { three.clear(); return new Set(); }
  }
  let frameDt = 0, lit = 1;
  let lineN = 0;
  let T = 0;   // seconds since the scene started (the chat's clock)
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'touchstart']) el.addEventListener(ev, (e) => { if (e.target.id !== 'opSkip') { e.stopPropagation(); if (ev === 'wheel') e.preventDefault(); } }, { passive: false });
  el.querySelector('#opSkip').addEventListener('click', (e) => { e.stopPropagation(); op.skip(); });
  // while the card shows, a tap anywhere but Skip begins (full screen, sound); later a tap only wakes the sound
  el.addEventListener('click', (e) => { if (e.target.id === 'opSkip') return; if (waiting) op.begin(); else voice?.unlock(); });
  const beginEl = el.querySelector('.op-begin'), loadEl = el.querySelector('.op-load'), barDots = [...el.querySelectorAll('.op-bar i')], goBtn = el.querySelector('#opBegin');
  let waiting = false, loading = false, armed = false, loadAt = 0;
  // the live 3D's loading on the start card (Phex: "can we do a full asset loading bar so it aint laging after starting?"):
  // the scene begins once every model is ready; a tap meanwhile (full screen, sound) begins it then
  function showLoad() {
    const p = three?.progress ?? { k: 1, done: true };
    if (loading && (p.done || (performance.now() - loadAt) / 1000 >= OPENING.loadMax)) loading = false;
    loadEl.hidden = !loading && !(p.k > 0 && p.k < 1);
    const lit = Math.round((loading ? p.k : 1) * LOAD_DOTS); barDots.forEach((d, n) => d.classList.toggle('on', n < lit));
    loadEl.querySelector('em').textContent = loading ? txt('Loading the cast and ships{more}{more2}', { more: p.now ? ` · ${p.now}` : '', more2: p.of ? txt(' · {n} of {of}', { n: Math.min(p.n + 1, p.of), of: p.of }) : '' }) : txt('Ready');
    goBtn.textContent = loading && armed ? txt('Starting when loaded') : txt('Tap to begin');
    goBtn.classList.toggle('primary', !(loading && armed));
    el.dataset.loading = loading ? '1' : '';
    if (!loading && armed && waiting) go();
  }
  function go() { waiting = false; beginEl.hidden = true; delete el.dataset.loading; }

  let slow = false, beats = [], i = -1, t = 0, on = false, from = null, to = null, stage = null, galOpen = false, firstT = 0, firstN = 0, slowChecked = false, W = 0, H = 0, dpr = 1;

  function size() {
    dpr = Math.min(2, globalThis.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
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
      const come = ease(Math.min(1, k / 0.45)), run = ease(Math.max(0, (k - 0.62) / 0.38));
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
  // the fleet that chases them, ships in your colour: [{ key, x, y, hd }] on screen
  function fleetOf(S, k) {
    const s = stage, go = ease(Math.max(0, (k - 0.52) / 0.3));
    if (go <= 0) return [];
    const to = { x: lerp(s.site.x, s.pir.x, 0.22), y: lerp(s.site.y, s.pir.y, 0.22) }, x0 = lerp(s.ms.x, to.x, go), y0 = lerp(s.ms.y, to.y, go), hd = Math.atan2(to.y - s.ms.y, to.x - s.ms.x);
    const out = [];
    for (let n = 0; n < 7; n++) { const r = n === 0 ? 0 : 40 + (n % 3) * 26, a = n * 2.4, [x, y] = S(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r); out.push({ key: 'fleet' + n, x, y, hd }); }
    return out;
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
    const w = (b.words ?? []).map((s) => s.replace('{home}', galaxy?.name?.(galaxy.home) ?? txt('Home')));
    wordsEl.querySelector('b').textContent = w[0] ?? '';
    wordsEl.querySelector('span').textContent = w[1] ?? '';
    wordsEl.dataset.has = w.length ? '1' : '';
    said = 0;
    el.dataset.beat = b.id;
  }
  function finish() {
    if (!on) return;
    on = false; waiting = false; loading = false; armed = false; el.hidden = true; delete document.body.dataset.opening; voice?.stop(); three?.dispose();   // the models' memory back to the game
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
    get waiting() { return on && waiting; },
    get voice() { return voice; },
    get three() { return three; },
    get loading() { return on && loading; },
    begin() {
      if (!on || !waiting) return;
      if (!armed) { armed = true; try { gesture(); } catch { /* */ } voice?.unlock(); }
      if (loading) showLoad(); else go();
    },
    start({ wait = false } = {}) {
      if (!game()?.P?.(me())) return false;
      beats = beatsFor(!!galaxy?.gv); stage = makeStage();
      on = true; el.hidden = false; document.body.dataset.opening = ''; size();
      lines = []; chatEl.replaceChildren(); T = 0;
      if (three) { const team = TEAMS[stage.team]?.color ?? C.dot;   // the ships it will fly, made and readied while loading
        three.plan([{ key: 'convoy', ship: SHIPS_3D.convoy, team }, ...SHIPS_3D.pirates.map((ship, n) => ({ key: 'pir' + n, ship, team: null })),
          ...Array.from({ length: 7 }, (_, n) => ({ key: 'fleet' + n, ship: SHIPS_3D.fleet, team }))]); }
      three?.preload(loadOrder(beats));   // the live 3D: all of it before the scene begins, in the order the beats need it
      loading = !!three && !three.progress.done; loadAt = performance.now(); armed = !wait;   // from a tap (Start, Replay): it begins by itself once loaded
      waiting = !!wait || loading; beginEl.hidden = !waiting; if (!wait) voice?.unlock();
      if (waiting) showLoad();
      firstT = 0; firstN = 0; slowChecked = !slowFps; slow = false;
      enter(0); return true;
    },
    skip() { finish(); },
    // dt in seconds. Returns true while the scene plays.
    frame(dt) {
      if (!on) return false;
      if (waiting) showLoad();
      if (waiting) { wordsEl.style.opacity = '0'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); three?.clear(); return true; }   // the card: nothing moves until the tap
      if (!slowChecked) { firstT += dt; firstN++; if (firstT >= 2) { slowChecked = true; if (firstN / firstT < slowFps && i < beats.length - 1) { slow = true; three?.dispose(); enter(beats.length - 1); } } }
      t += dt;
      let b = beats[i];
      if (t >= b.len) { enter(i + 1); if (!on) return false; b = beats[i]; }
      const k = Math.min(1, t / b.len), kc = ease(Math.min(1, t / Math.min(b.len, 3.2)));
      if (b.where === 'galaxy') camTo(galaxy.gv.cam, from, to, kc);
      else camTo(view().cam, from, to, kc);
      // a switch between the galaxy map and your system: through a moment of dark
      const nx = beats[i + 1], into = i > 0 && beats[i - 1].where !== b.where, out = nx && nx.where !== b.where;
      const dark = Math.max(into ? 1 - t / OPENING.cut[1] : 0, out ? 1 - (b.len - t) / OPENING.cut[0] : 0);
      lit = 1 - Math.max(0, Math.min(1, dark)); fadeEl.style.opacity = String(1 - lit);   // the chat stays; the 3D ships fade with the map (lit)
      // the words fade in and out; the second line comes a moment later
      const a = Math.min(1, t / OPENING.fade, (b.len - t) / OPENING.fade);
      wordsEl.style.opacity = String(Math.max(0, a));
      wordsEl.querySelector('span').style.opacity = String(Math.max(0, Math.min(1, (t - 1.4) / OPENING.fade)));
      // the chat: this beat's lines at their times; the newest speaker's mouth moves for a moment
      T += dt;
      while (b.chat && said < b.chat.length && t >= b.chat[said][0]) { const [, who, text] = b.chat[said++]; say(who, text); }
      headsNow = []; frameDt = dt;
      for (const ln of lines) {
        const live = three?.head(ln.who) === 'ready';   // a 3D head moves all the time (blinks, breath); dots only while talking
        if (ln.said) { const done = ln.said.done(); paint(ln, done ? 0 : 1, done ? 0 : ln.said.level()); if (done) { ln.said = null; ln.at = -99; } continue; }   // its voice: the mouth by its loudness
        const age = T - ln.at; if (live || age < TALK_S + 0.2) paint(ln, ln === lines[lines.length - 1] && age < TALK_S && ln.at > -99 ? 1 : 0, null);
      }
      // the stage
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (b.where !== 'system') draw3d();
      if (b.where === 'system') {
        const v = view(), z = v.cam.z, S = (x, y) => { const q = v.toScreen(x, y); return [q.x, q.y]; };
        const T = performance.now() / 1000, vv = { S, z, t: T, W, H };
        const fadeOut = b.id === 'hand' ? Math.max(0, 1 - t / 2) : 1;
        ctx.globalAlpha = fadeOut;
        if (b.id === 'arrival') { const [x, y] = S(stage.ms.x, stage.ms.y); burst(ctx, x, y, Math.min(1, t / 1.6), C['mood-sky'], 260 * z + 30, 40, 3); }
        if (!stage.dep.real && ['gather', 'build', 'danger'].includes(b.id)) { const [x, y] = S(stage.dep.x, stage.dep.y); drawDeposit(ctx, x, y, Math.max(3, 46 * z), stage.dep.kind, T, 1, 7); }
        const st = staged(b.id, k);
        // the new ships in live 3D where they are ready (opening-3d.js); what it did not draw stays in 2D below
        const team = TEAMS[stage.team]?.color ?? C.dot, fleet = b.id === 'danger' ? fleetOf(S, k) : [], want = [];
        for (const hl of st.haulers) if (hl.kind === 'convoy') { const [x, y] = S(hl.x, hl.y); want.push({ key: 'convoy', ship: SHIPS_3D.convoy, team, x, y, hd: Math.atan2(hl.hy, hl.hx), len: Math.max(40, 150 * z), alpha: fadeOut }); }
        st.pirates.forEach((p, n) => { const [x, y] = S(p.x, p.y); want.push({ key: 'pir' + n, ship: SHIPS_3D.pirates[n % SHIPS_3D.pirates.length], team: null, x, y, hd: Math.atan2(p.hy, p.hx), len: Math.max(34, (n ? 110 : 150) * z), alpha: Math.min(1, b.id === 'danger' ? k / 0.12 : 1) }); });
        for (const f of fleet) want.push({ ...f, ship: SHIPS_3D.fleet, team, len: Math.max(22, 70 * z) });
        let drawn = new Set(); const pirAll = st.pirates;
        for (const w of want) w.alpha = (w.alpha ?? 1) * lit;
        drawn = draw3d(want);
        st.haulers = st.haulers.filter((hl) => !(hl.kind === 'convoy' && drawn.has('convoy')));
        st.pirates = st.pirates.filter((p, n) => !drawn.has('pir' + n));
        drawStructs(ctx, st, vv);
        if (b.id === 'build' && k > 0.62) { const [x, y] = S(stage.site.x, stage.site.y); burst(ctx, x, y, Math.min(1, (k - 0.62) * b.len / 1.2), C['mood-sky'], 140 * z + 20, 30, 5); }
        drawHaulers(ctx, st, vv);
        if (b.id === 'danger') {
          if (k < 0.15) for (const p of pirAll) { const [x, y] = S(p.x, p.y); burst(ctx, x, y, k / 0.15, C['mood-rose'], 90 * z + 14, 24, p.id); }   // they warp in at the edge
          drawPirates(ctx, st, vv);
          for (const f of fleet) if (!drawn.has(f.key)) drawShip(ctx, f.x, f.y, Math.max(3, 22 * z), team, f.hd, 'dart');
        }
        ctx.globalAlpha = 1;
      }
      // the captain
      return true;
    },
  };
  return op;
}
