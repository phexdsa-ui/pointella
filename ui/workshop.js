// What a workshop does: one thing with the whole screen, its tools in a ring, a shelf of pictures, a plan (ui/workshop.css;
// docs/ui-patterns.md, "A workshop"). The Ship designer and the Character designer are built from it.
//
//   disc(button, word, icon, go, data)   a round button with its word under it
//   tile(cls, name, data, go)            a picture to pick: <canvas>, <b> name, <em> a small line (yours to fill); cls 'tile' or 'card'
//   createTools({ box, page, list, title, dial, ready })   the ring round the part in hand
//     list()    [{ word, icon, go, data, on }]     title()   [name, number] in its middle
//     dial      { now(), grab(), set(f), drop() }  now(): null (no dial), or { word, f, zero, say }: f and zero (as it always is) 0..1 over 300 degrees
//     tools.show(on), .again() (pops in anew), .shown
//     tools.draw(now, { x, y }, { w, h, away })   every frame: round that point of a picture w x h, whole on it
//   createLift({ shelf, sheet, ghost, pick, begin, move, drop, ready })   a thing lifted off the shelf with a finger; along the shelf it scrolls
//     pick(button) -> id   begin(id, canvas)   move(id, x, y) -> can it be let go here (where it floats, on the page)   drop(id, good)
//     lift.just   it was let go this moment: the click that follows is not a tap
//   createPictures({ engine, take, size })   pictures of things to pick, drawn by the page's own engine before its real picture, one a frame
//     pics.picture(canvas, key, what)   what is taken once a key; pics.waiting, pics.next() (in the page's frame, before it draws), pics.clear()
//     take(what, dots) -> { scene, at, r, from?, bright?, undo? }   what to look at: a ball round `at`; dots: the size scale for dots in it
//   cardLine(dot, stage, card, side, ends, on)   the plan's line of dots from a card to the nearest of `ends` on its side; dot(x, y, r, alpha)
import * as THREE from 'three';
import { dotIcon } from '../games/lms/icons.js';
import { BRAND } from './brand.js';
import { addHalo, drawHalo, ringAngle, ringAt, ringDisc } from './ring.js';
import { lit } from './viewer.js';

export function disc(b, word, icon, go, data = {}) {
  if (b.tagName === 'BUTTON') b.type = 'button';
  const s = b.ownerDocument.createElement('span'); s.textContent = word; b.append(s); b.setAttribute('aria-label', word); dotIcon(b, icon); if (go) b.onclick = go; Object.assign(b.dataset, data); return b;
}

export function tile(cls, name, data, go) {
  const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('b'), em = document.createElement('em');
  b.type = 'button'; b.className = cls; n.style.fontWeight = 500; n.textContent = name; Object.assign(b.dataset, data); b.append(c, n, em); b.onclick = go; return b;
}

const SPAN = 300, RADIUS = 104, HALF = RADIUS + 28 + 6, HALO = { S: 330, r: RADIUS, n: 44, fade: [0.2, 0.5, 0.62], rings: [0.8, 1.36], spin: [0.2, -0.15], alpha: [0.25, 0.2] };
const low = () => (innerWidth > innerHeight && innerHeight <= 560 ? 20 : 134); // the bar of discs under it, and the words over that
export function createTools({ box, page, list, title, dial, ready = () => true }) {
  const halo = addHalo(box), mid = document.createElement('div'); mid.className = 'mid'; box.append(mid);
  box.insertAdjacentHTML('beforeend', '<svg id="dial" viewBox="-80 -80 160 160" role="slider" tabindex="0"><circle r="60"/></svg>');
  const wheel = box.lastElementChild; let is = '', held = null, placed = false;
  const words = () => { const b = document.createElement('b'), [name, much] = title(), d = dial.now(); b.textContent = name; mid.replaceChildren(b, much); if (d) { wheel.setAttribute('aria-label', d.word); wheel.setAttribute('aria-valuetext', d.say); wheel.setAttribute('aria-valuenow', Math.round(d.f * 100)); } };
  const T = {
    shown: false, get held() { return !!held; }, again() { is = ''; },
    show(on) {
      T.shown = on; box.hidden = !on; page.classList.toggle('ringed', on); if (!on) { is = ''; placed = false; return; }
      const all = list(), now = all.map((l) => l.word).join(); wheel.style.display = dial.now() ? '' : 'none';
      if (now !== is) { is = now; for (const b of box.querySelectorAll('.pt-disc')) b.remove(); all.forEach((l, i) => { const b = disc(ringDisc(i, all.length), l.word, l.icon, null, l.data); b.classList.toggle('over', Math.sin(ringAngle(i, all.length)) < -0.9); box.append(b); }); }
      box.querySelectorAll('.pt-disc').forEach((b, i) => { b.onclick = () => { if (ready()) all[i].go(); }; lit(b, all[i].on); }); words();
    },
    draw(now, p, { w, h, away = false }) {
      box.classList.toggle('away', away);
      if (p && (!held || !placed)) { placed = true; ringAt(box, p, { left: Math.min(HALF, w / 2), right: Math.max(w - HALF, w / 2), top: HALF + 66, bottom: Math.max(HALF + 66, h - HALF - low()) }); } // under a finger on the dial it stands still
      drawHalo(halo, now / 1000, { ...HALO, under: dots });
    },
  };
  function dots(x, S) { // the dial, on the halo under its drifting dots
    const d = dial.now(); if (!d) return; const n = 41, at = (q, r = 60) => { const a = (q - 0.5) * SPAN * Math.PI / 180; return [S / 2 + Math.sin(a) * r, S / 2 - Math.cos(a) * r]; };
    x.fillStyle = BRAND.color.dot; for (let i = 0; i < n; i++) { const q = i / (n - 1), on = q >= Math.min(d.f, d.zero) - 0.004 && q <= Math.max(d.f, d.zero) + 0.004; x.globalAlpha = on ? 1 : 0.3; x.beginPath(); x.arc(...at(q), on ? 2.8 : 1.8, 0, 7); x.fill(); }
    x.globalAlpha = 0.9; x.beginPath(); x.arc(...at(d.zero, 74), 1.8, 0, 7); x.fill(); x.globalAlpha = 1; x.shadowColor = BRAND.color.dot; x.shadowBlur = 12; x.beginPath(); x.arc(...at(d.f), 10, 0, 7); x.fill(); x.shadowBlur = 0;
  }
  const hold = (x) => Math.max(0, Math.min(1, x)), angle = (e) => { const r = box.getBoundingClientRect(); return hold(Math.atan2(e.clientX - r.left, r.top - e.clientY) * 180 / Math.PI / SPAN + 0.5); };
  wheel.addEventListener('pointerdown', (e) => { if (!ready() || held || !dial.now()) return; held = { id: e.pointerId, f: angle(e) }; try { wheel.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } dial.grab(); dial.set(held.f); words(); });
  wheel.addEventListener('pointermove', (e) => { if (held?.id !== e.pointerId) return; const f = angle(e); if (Math.abs(f - held.f) > 0.5) return; /* over the gap: it stays at its end */ held.f = f; dial.set(f); words(); });
  for (const end of ['pointerup', 'pointercancel']) wheel.addEventListener(end, (e) => { if (held?.id !== e.pointerId) return; held = null; dial.drop(); });
  wheel.addEventListener('keydown', (e) => { const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!by || !dial.now() || !ready()) return; e.preventDefault(); dial.grab(); dial.set(hold(dial.now().f + by * 0.02)); dial.drop(); });
  return T;
}

export function createLift({ shelf, sheet, ghost, pick, begin, move, drop, ready = () => true }) {
  const OVER = 46, pic = ghost.querySelector('canvas'); let up = null, letGo = -1e9; // OVER: px it floats over the finger
  shelf.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b && ready() && !up) up = { id: e.pointerId, what: pick(b), x: e.clientX, y: e.clientY, on: false, good: false }; });
  shelf.addEventListener('pointermove', (e) => {
    if (up?.id !== e.pointerId) return; const dx = e.clientX - up.x, dy = e.clientY - up.y, beside = sheet.offsetLeft > 0, off = beside ? -dx : -dy, along = Math.abs(beside ? dy : dx); // beside: the sheet stands at the right
    if (!up.on) { if (along > 10 && along >= off) { up = null; return; } if (off <= 10) return; up.on = true; try { shelf.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } begin(up.what, pic); ghost.hidden = false; }
    const x = e.clientX, y = e.clientY - OVER; Object.assign(ghost.style, { left: `${x}px`, top: `${y}px` }); up.good = !!move(up.what, x, y); ghost.classList.toggle('far', !up.good);
  });
  for (const end of ['pointerup', 'pointercancel']) shelf.addEventListener(end, (e) => { if (up?.id !== e.pointerId) return; const u = up; up = null; ghost.hidden = true; if (!u.on) return; letGo = performance.now(); drop(u.what, end === 'pointerup' && u.good); });
  return { get just() { return performance.now() - letGo < 80; } };
}

export function cardLine(dot, stage, card, side, ends, on) {
  const o = stage.getBoundingClientRect(), box = card.parentElement.getBoundingClientRect(), r = card.getBoundingClientRect(), y = (r.top + r.bottom) / 2, left = side === 'left'; if (y < box.top || y > box.bottom || !ends.length) return; // scrolled out of its column
  const from = [(left ? r.right + 4 : r.left - 4) - o.left, y - o.top], to = ends.reduce((a, b) => ((left ? b.x < a.x : b.x > a.x) ? b : a)), n = Math.max(2, Math.round(Math.hypot(to.x - from[0], to.y - from[1]) / 8));
  for (let k = 0; k <= n; k++) dot(from[0] + (to.x - from[0]) * k / n, from[1] + (to.y - from[1]) * k / n, k === n ? 3.5 : 1.5, on ? 1 : 0.65);
}

export function createPictures({ engine, take, size = 184 }) {
  const eye = new THREE.PerspectiveCamera(32, 1, 0.1, 400), HALF = Math.tan(16 * Math.PI / 180), FROM = new THREE.Vector3(0.63, 0.39, 0.67), taken = new Map(); let queue = [];
  return {
    get waiting() { return queue.length; }, clear() { taken.clear(); queue = []; },
    picture(c, key, what) {
      c.width = c.height = size; c.shows = key; const done = (pic) => { if (c.shows === key) { const g = c.getContext('2d'); g.clearRect(0, 0, size, size); g.drawImage(pic, 0, 0); } };
      if (taken.has(key)) return done(taken.get(key)); const q = queue.find((x) => x.key === key); if (q) q.to.push(done); else queue.push({ key, what, to: [done] });
    },
    next() {
      const q = queue.shift(); if (!q) return; const T = take(q.what, engine.height * engine.pixels / (2 * HALF));
      eye.aspect = engine.width / engine.height; eye.updateProjectionMatrix(); eye.position.copy(T.from ?? FROM).normalize().multiplyScalar(T.r / (HALF * Math.min(1, eye.aspect))).add(T.at); eye.lookAt(T.at); eye.updateMatrixWorld(); engine.draw(T.scene, eye);
      const from = engine.three.domElement, n = Math.min(from.width, from.height), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.filter = `brightness(${T.bright ?? 1})`; x.drawImage(from, (from.width - n) / 2, (from.height - n) / 2, n, n, 0, 0, size, size);
      T.undo?.(); taken.set(q.key, c); for (const f of q.to) f(c);
    },
  };
}
