// Last Man Standing: the start of Chill on the screen, repairing your mothership (docs/lms/repair-start.md). The rules (repair.js)
// say which step you are at; this shows it: the crew's card with the line, the task and the dots of the way, a dotted ring round
// what to tap next, and the page's buttons waking one after another (hud.css: body[data-fix="<scene>"]).
//
//   const rv = createRepairView({ host, game, me, view, gal, here, building, voice, ... })   ui.js has the list
//   rv.start()       a new player: their ship becomes the wreck (again in the online game when it takes over from the offline one)
//   rv.wanted()      new on this device: neither this nor the old opening scene seen
//   rv.frame(now)    each frame: the scene, the ring, the speaker's mouth
//   rv.scene         core ore hangar power raid bridge jump done, or null
//   rv.leading       the camera is showing where to build: { x, y }, or null
//   rv.mend() / rv.skip()   the card's keys; with leave (the start again, practice.js) Skip and Close call it, and the last card waits for that
//   sceneOf(p)       the scene of a player
import { STEP, FIX, broken, fleetsNow, oreRock as rockFor } from './repair.js';
import { REPAIR_LINES } from '../../src/story/repair-lines.js';
import { drawPortrait, CAST, PW, PH } from './cast-dots.js';
import { BRAND } from '../../ui/brand.js';
import { drawIcon } from '../../ui/icons.js';
import { drawPlaceRing, pointOut } from '../../src/engine/point-out.js';
import { t } from '../../ui/text.js';

export const REPAIR_KEY = 'lms.repair';   // localStorage: '1' once done, skipped or not for this player
export const SCENES = Object.freeze(Object.keys(REPAIR_LINES));
const ROOM = { hangar: 'hangar', bridge: 'bridge' }, SEE_S = 2.4, END_S = 9, FW = 56, FH = Math.round(FW * PH / PW), MARK = 132;
export function sceneOf(p) {
  if (!broken(p)) return null;
  if (p.fix === STEP.hangar) return p.ore >= FIX.cost[STEP.hangar] ? 'hangar' : 'ore';
  return { [STEP.core]: 'core', [STEP.power]: 'power', [STEP.raid]: 'raid', [STEP.bridge]: 'bridge', [STEP.jump]: 'jump' }[p.fix];
}
// the system the whales went to: the nearest one a lane goes to, in the same zone where there is one
export function whaleSystem(gal, here) {
  const a = gal?.systems[here]; if (!a) return -1;
  const far = (s) => Math.hypot(s.x - a.x, s.y - a.y), list = (gal.near[here] ?? []).map((id) => gal.systems[id]).filter((s) => s.hall == null && s.own == null && s.aerie == null);
  return list.sort((x, y) => (y.zone === a.zone) - (x.zone === a.zone) || far(x) - far(y) || x.id - y.id)[0]?.id ?? -1;
}

export function createRepairView({ host = document.body, game, me, view, running, gal = () => null, here = () => -1, building = () => ({}), voice = () => null, door, openRoom, openGal, closeGal, focusHome, onChange = () => {}, leave = null, store = globalThis.localStorage } = {}) {
  const doc = host.ownerDocument, win = doc.defaultView, $ = (id) => doc.getElementById(id), still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const card = doc.createElement('section'); card.id = 'repairCard'; card.className = 'pt-panel'; card.hidden = true; card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<canvas></canvas><div class="rp-text"><b></b><span></span><em></em><div class="rp-dots" aria-hidden="true"></div></div><div class="rp-keys"><button class="pt-btn primary" id="repairGo" type="button" hidden></button><button class="pt-btn" id="repairSkip" type="button"></button></div>';
  const ring = doc.createElement('canvas'); ring.id = 'repairMark'; ring.hidden = true; ring.setAttribute('aria-hidden', 'true'); host.append(ring, card);
  const face = card.querySelector('canvas'), q = (s) => card.querySelector(s), dpr = Math.min(2, win.devicePixelRatio || 1);
  face.width = Math.round(FW * dpr); face.height = Math.round(FH * dpr); ring.width = ring.height = MARK * dpr;
  for (let i = 0; i < 7; i++) q('.rp-dots').append(doc.createElement('i'));
  let want = false, asked = null, askedAt = 0, scene = null, was = null, said = null, saidAt = 0, turn = 0, until = 0, skipped = false, after = null, spot = null, spotAt = 0, faceAt = 0, looked = false, paid = false;
  const seen = (k) => { try { return store?.getItem(k); } catch { return null; } }, done = () => { want = false; try { store?.setItem(REPAIR_KEY, '1'); } catch { /* no storage: the server knows */ } };
  const P = () => game()?.P(me()), shown = (el) => !!el && el.getClientRects().length > 0 && win.getComputedStyle(el).visibility !== 'hidden';
  const speak = (who, text) => { const n = ++turn; said?.stop?.(); said = null; saidAt = performance.now(); voice()?.play(who, text)?.then((l) => { if (n === turn && l) said = l; else l?.stop(); }).catch(() => {}); };

  function task(p) {   // the blue line: what to do now
    const [, , words] = REPAIR_LINES[scene];
    if (scene === 'ore') return p.fleets[0].state === 'home' ? t(words) : t('Your fleet brings {n} ore', { n: FIX.cost[STEP.hangar] });
    if (scene === 'power') { const n = FIX.array.ore; if (lead) return t('Your solar array goes here'); return game().fix.starter(me()) ? t('A convoy brings the solar array') : p.ore < n ? t('Send your fleet for ore: {have} of {n}', { have: Math.floor(p.ore), n }) : t('Build a solar array near your ship'); }
    if (scene === 'jump' && gal()?.isOpen) return gal().picked === whales() ? t('Press Jump') : t('Tap the marked system: the whales went there');
    return t(words);
  }
  const whales = () => whaleSystem(game().galaxy?.gal, here());
  function show(next, p) {
    scene = next; until = next === 'done' ? performance.now() + END_S * 1000 : 0; after = null;
    if (next) doc.body.dataset.fix = next; else delete doc.body.dataset.fix;
    card.hidden = !next; if (!next) { turn++; said?.stop?.(); said = null; ring.hidden = true; lead = null; onChange(null); return; }
    const [who, text] = REPAIR_LINES[next]; card.dataset.scene = next;
    q('b').textContent = next === 'done' ? t('She flies again') : CAST[who]?.name ?? who; q('b').style.color = CAST[who]?.tint ?? ''; q('span').textContent = t(text);
    [...q('.rp-dots').children].forEach((d, i) => { const k = SCENES.indexOf(next); d.className = i < k ? 'on' : i === k ? 'now' : ''; });
    $('repairSkip').textContent = next === 'done' ? t('Close') : t('Skip'); speak(who, text);
    // the one fleet you have is in hand all the time; when she flies again, all of them
    view().selected.clear(); for (const f of fleetsNow(p)) if (f.ships > 0) view().selected.add(f.id); lead = null;
    if (next === 'core') { closeGal(); focusHome(); openRoom(null); } else if (next === 'done') { closeGal(); door.close(); focusHome(); }
    if (roomOf(next)) { go = null; if (!gal()?.isOpen) focusHome(); }   // your ship in the middle: its key is Inside then
    if (next === 'ore' || (next === 'power' && p.ore < FIX.array.ore)) look(oreRock(p)); else if (next === 'raid') { const l = raiders()[1] ?? raiders()[0]; look(l && { x: l.tx, y: l.ty }); }
    onChange(next);
  }
  // the map moves so that your ship and what this step is about are both on the screen, clear of the card and the buttons
  let go = null;
  function look(o) {
    const p = P(), v = view(), { W, H } = v.size; if (!p || !o) return; const top = 60, low = Math.max(top + 120, (card.getBoundingClientRect().top || H) - 40), wide = W > H ? W - 300 : W - 150, high = low - top;
    const z = Math.max(v.minZ(), Math.min(W, H) / 2600, Math.min(Math.min(W, H) / 1100, wide / (Math.abs(o.x - p.x) + 260), high / (Math.abs(o.y - p.y) + 260)));
    go = { k: still ? 1 : 0, from: { ...v.cam }, to: { x: (o.x + p.x) / 2, y: (o.y + p.y) / 2 - (((top + low) / 2 - H / 2) / z), z } };
  }
  function glide(now) {
    if (!go) return; const c = view().cam; if (go.last && (Math.abs(c.x - go.last.x) > 0.5 || Math.abs(c.y - go.last.y) > 0.5)) { go = null; return; }   // the player took the map in hand
    go.k = Math.min(1, go.k + Math.min(0.1, (now - (go.at ?? now)) / 1000) / 0.9); go.at = now; const e = go.k * go.k * (3 - 2 * go.k), f = go.from, q = go.to;
    c.x = f.x + (q.x - f.x) * e; c.y = f.y + (q.y - f.y) * e; c.z = Math.exp(Math.log(f.z) + (Math.log(q.z) - Math.log(f.z)) * e); go.last = { x: c.x, y: c.y }; if (go.k >= 1) go = null;
  }
  // where to build: the camera flies to the place, stays while the ring marks it, and comes back to your ship with the place in sight
  let lead = null;
  function pointAt(p) {
    const c = view().cam, was = { ...c }; look(p); if (!go) return; const to = go.to; go = null;
    Object.assign(c, to); spot = null; spotAt = 0; const s = arraySpot(p); Object.assign(c, was); if (!s) { look(p); return; }
    const z = Math.min(to.z * 2.2, 1.6), off = (p.y - to.y) * to.z; look(s); Object.assign(to, go.to); go = null;   // off: the middle of the free part of the screen, in px; then back to where ship and spot are both seen
    lead = { x: s.x, y: s.y, t: 0, from: was, there: { x: s.x, y: s.y - off / z, z }, to };
  }
  function leadOn(now) {
    if (!lead) return; const c = view().cam, l = lead; if (l.last && (Math.abs(c.x - l.last.x) > 0.5 || Math.abs(c.y - l.last.y) > 0.5)) { lead = null; return; }   // the player took the map in hand
    l.t += Math.min(0.1, (now - (l.at ?? now)) / 1000); l.at = now; const m = pointOut(l.t, still ? { go: 0, back: 0 } : {}), turned = l.turned ||= l.t > 0 && m.k >= 1, a = turned ? l.to : l.from, b = l.there;
    c.x = a.x + (b.x - a.x) * m.k; c.y = a.y + (b.y - a.y) * m.k; c.z = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * m.k); l.last = { x: c.x, y: c.y }; l.mark = m.mark; if (m.over) { lead = null; spot = { x: l.x, y: l.y, shown: true }; }
  }
  const raiders = () => game().pirates.filter((x) => x.for === me());
  // a free spot for the first array beside your ship: one on the screen if there is one, else the nearest (the camera then shows it)
  function arraySpot(p) {
    if (lead) return lead;
    const now = performance.now(); if (spot && now - spotAt < 700) return spot; spotAt = now;
    const { W, H } = view().size, low = H > W ? card.getBoundingClientRect().top : H - 60, free = (x, y) => !game().bld.spot(me(), 'solar', x, y).why, ok = (x, y) => { const s = view().toScreen(x, y); return s.x > 90 && s.x < W - 130 && s.y > (H > W ? 210 : 90) && s.y < low - 30 && free(x, y); };
    if (spot && (spot.shown ? free : ok)(spot.x, spot.y)) return spot; spot = null;   // the one the camera showed stays the one
    for (const good of [ok, free]) for (const r of [290, 340, 420, 520, 640, 800]) for (let k = 0; k < 16 && !spot; k++) { const a = -Math.PI / 2 + k / 16 * Math.PI * 2, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (good(x, y)) spot = { x, y }; }
    return spot;
  }
  let rock = null, rockAt = -1e9;   // looked for once a second: the ring must not jump while you aim
  const oreRock = (p) => { const now = performance.now(); if (now - rockAt > 1000 || !game().deposits.includes(rock)) { rock = rockFor(game(), p); rockAt = now; } return rock; };
  // what the ring goes round: a button of the page, or a place on the map: { x, y, r }
  function target(p) {
    const on = (el) => { if (!shown(el)) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(r.width, r.height) / 2 + 9 }; };
    const place = (o, r) => { if (!o) return null; const s = view().toScreen(o.x, o.y), z = view().cam.z; return { x: s.x, y: s.y, r: Math.max(24, Math.min(58, r * z)) }; };
    const home = () => on($('cam-inside')) ?? on($('cam-home')), idle = fleetsNow(p).some((f) => f.ships > 0 && f.state === 'home'), G = gal();
    if (door.isOpen) return null;   // the rooms' page rings its own core
    if (lead) return { ...place(lead, 150), icon: 'st-solar', mark: lead.mark };
    const go = scene !== 'power' || p.ore < FIX.array.ore ? on(doc.querySelector('#aring[data-kind="aim"] .main:not(:disabled)')) : null; if (go && !G?.isOpen) return go;   // the spot is tapped: its ring asks what to do there
    if (scene !== 'jump' && G?.isOpen) return on($('cam-galaxy'));
    switch (scene) {
      case 'core': case 'hangar': case 'bridge': return home();
      case 'ore': return p.fleets[0].state === 'home' ? place(oreRock(p), 130) : null;
      case 'power': {
        if (game().fix.starter(me())) return null; if (p.ore < FIX.array.ore) return idle ? place(oreRock(p), 130) : null;
        const b = building(); if (!b.on) return on($('sk-build')); if (!b.open) return place(arraySpot(p), 60);
        return on(doc.querySelector(b.kind === 'solar' ? '#bring .mid' : '#bring [data-kind="solar"]'));
      }
      case 'raid': { const l = raiders(); return l.length && idle ? place(l[Math.floor(l.length / 2)], 200) : null; }
      case 'jump': { if (!G?.isOpen) return on($('cam-galaxy')); const id = whales(); if (G.picked === id && id >= 0) return on($('gk-visit')); if (id < 0) return null; const [x, y] = G.at(id); return { x, y, r: 26 }; }
      default: return null;
    }
  }
  function drawRing(p, now) {
    const at = target(p); ring.hidden = !at; rv.target = at; if (!at) return;
    at.x = Math.max(30, Math.min(win.innerWidth - 30, at.x)); at.y = Math.max(30, Math.min(win.innerHeight - 30, at.y));   // off the screen: at its edge, on that side
    ring.style.transform = `translate(${Math.round(at.x - MARK / 2)}px, ${Math.round(at.y - MARK / 2)}px)`;
    const c = ring.getContext('2d'), s = still ? 0 : now / 1000, r = Math.min(MARK / 2 - 6, at.r + (still ? 0 : 3 * Math.sin(s * 4)));
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, MARK, MARK); c.globalAlpha = 1;
    drawPlaceRing(c, MARK / 2, MARK / 2, r, s, { colour: BRAND.color['dot-soft'] ?? BRAND.color.dot, glow: BRAND.color.dot, mark: at.mark ?? 1 });
    if (at.icon) { c.globalAlpha = at.mark ?? 1; drawIcon(c, at.icon, MARK / 2, MARK / 2, r * 1.15, s); c.globalAlpha = 1; }   // what goes there
  }
  function drawFace(now) {
    if (now - faceAt < 40) return; faceAt = now;
    const [who] = REPAIR_LINES[scene], c = face.getContext('2d'), talking = said ? !said.done() : now - saidAt < 2200; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, FW, FH);
    drawPortrait(c, who, 0, 0, FW, now / 1000, talking ? 1 : 0, said && talking ? said.level() : null);
  }
  const rv = {
    target: null,
    wanted: () => seen(REPAIR_KEY) !== '1' && seen('lms.opening') !== '1',
    start() { want = true; skipped = false; },
    get scene() { return scene; }, get leading() { return lead && { x: lead.x, y: lead.y }; }, get card() { return card; },
    mend() { return game().mend(me()); },
    skip() { if (leave) { leave(); return; } if (scene === 'done') { done(); show(null); return; } skipped = true; done(); door.close(); game().mendSkip(me()); },
    // what the rooms' page is told: which step, so it shows what is still broken
    get told() { const p = P(); return broken(p) ? p.fix : null; },
    frame(now) {
      const g = game(), p = P(); if (!running() || g?.mode !== 'chill' || !p || p.away) { if (scene) show(null); return; }
      if (want && p.fix == null) { if (p.xp > 0) done(); else if (asked !== g || now - askedAt > 3000) { asked = g; askedAt = now; g.wreck(me()); } }
      if (broken(p)) {
        const next = sceneOf(p); door.fix?.(p.fix);
        if (after && now > after) { after = null; door.close(); focusHome(); }
        // a repair is seen first, in the room it was made in; then the map again
        if (door.isOpen && was !== null && p.fix > was && !after) after = now + SEE_S * 1000;
        if (next !== scene && !after && !skipped) show(next, p);
      } else {
        if (scene && scene !== 'done') { door.fix?.(null); if (skipped) { show(null); focusHome(); } else { done(); if (door.isOpen && !after) after = now + SEE_S * 1000; if (!after || now > after) show('done', p); } }
        if (scene === 'done' && now > until && !leave) show(null);
      }
      was = p.fix; if (!scene) return;
      const go = $('repairGo'), step = scene === 'hangar' || scene === 'bridge' ? FIX.cost[p.fix] : null, pay = !after && step != null && door.isOpen;
      if (go.hidden === pay) go.hidden = !pay; if (pay) { const w = t('Repair: {n} ore', { n: step }); if (go.textContent !== w) go.textContent = w; go.disabled = p.ore < step; }
      const w = task(p); if (q('em').textContent !== w) q('em').textContent = w;
      const G = gal(), near = scene === 'jump' && !!G?.isOpen; if (near && !looked && whales() >= 0) G.look(whales(), 16); looked = near;   // the galaxy opens far out: straight to the system meant
      if (scene !== 'power' || p.ore < FIX.array.ore) paid = false; else if (!paid && !door.isOpen && !G?.isOpen && !after) { paid = true; if (!game().fix.starter(me())) pointAt(p); }   // enough: the camera shows where the array goes
      glide(now); leadOn(now); drawRing(p, now); drawFace(now);
    },
  };
  $('repairGo').addEventListener('click', () => { rv.mend(); }); $('repairSkip').addEventListener('click', () => rv.skip());
  return rv;
}
export const roomOf = (scene) => ROOM[scene] ?? null;
