// Last Man Standing: the counters at the top, gauge rings (Phex picked B from the
// "Resource counters" mock: "no texts. using the colors for the primary numbers?
// alliance values beneath - both right side aligned").
//
// Each counter is a ring of dots round a dot icon, your number in its colour beside
// it, your team's small under it, both right-aligned. The ring fills:
//   ships     toward the next ships that come (+40 every 2 minutes)
//   treasures always full
//   ore, ice, gas, energy   your share of your team's bank (choice)
//
// They sit between the avatar frame and the minimap and scale to fit (Phex: "make
// sure it fits between avatar and map and scales in size. it may wrap in two lines
// but not more. and when wrapping it doesnt get more space, it gets smaller
// animated"): one line if that is biggest, else two lines, never more; the whole
// block scales down, with a transition, instead of taking more room.
//
//   const gauges = createGauges(box)
//   gauges.set(key, me, team, fill)   key: ships, treasure, ore, ice, gas, energy, crystal, antimatter (these two hidden while 0)
//   gauges.check()                    after the sets: lays out again when the sizes changed
//   gauges.fit()                      lay out again (resize, HUD moved)
//   gauges.layout                     { lines, scale } after the last fit
import { dotIcon } from '../../ui/icons.js';
import { BRAND } from '../../ui/brand.js';
import { short, t as txt } from '../../ui/text.js';

const B = BRAND.color;
export const GAUGE_COLOUR = Object.freeze({ ships: B['dot-soft'], treasure: B['mood-amber'], ore: B['mood-amber'], ice: B['mood-sky'], gas: B['mood-lilac'], energy: B['mood-coral'], crystal: B['mood-mint'], antimatter: B['mood-rose'] });
const NAME = { ships: txt('Ships in reserve'), treasure: txt('Treasures you found'), ore: txt('Ore'), ice: txt('Ice'), gas: txt('Gas'), energy: txt('Energy'), crystal: txt('Crystal'), antimatter: txt('Antimatter') };
const KEYS = ['ships', 'treasure', 'ore', 'ice', 'gas', 'energy', 'crystal', 'antimatter'];
// the galaxy's rare resources show only once you or your team hold some (the galaxy thread's step 3a)
const RARE = new Set(['crystal', 'antimatter']);
const ID = { ships: 'reserve', treasure: 'found' };
const DOTS = 20, TAU = Math.PI * 2;

// a ring of dots in a canvas, k (0..1) of it lit; the points under the clock and the profile have the same one (points-view.js, profile.js)
export function dotRing(cv, k, col, dots = DOTS) {
  const w = cv.clientWidth;
  if (!w) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr)) { cv.width = cv.height = Math.round(w * dpr); }
  const g = cv.getContext('2d'), r = w / 2 - 2.2;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, w);
  const on = Math.round(k * dots);
  for (let i = 0; i < dots; i++) {
    const a = -Math.PI / 2 + i / dots * TAU, lit = i < on;
    g.globalAlpha = lit ? 1 : 0.35; g.fillStyle = lit ? col : B['rim-strong'];
    g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, lit ? 1.7 : 1.2, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

export function createGauges(box) {
  const inner = document.createElement('div'); inner.className = 'gin'; box.append(inner);
  const rows = [document.createElement('div'), document.createElement('div')]; for (const r of rows) { r.className = 'grow'; inner.append(r); }
  const items = {};
  for (const k of KEYS) {
    const el = document.createElement('span'); el.className = 'gg'; el.dataset.k = k; if (ID[k]) el.id = ID[k]; else el.dataset.res = k;
    el.style.setProperty('--c', GAUGE_COLOUR[k]);
    el.innerHTML = '<span class="gring"><canvas></canvas><span class="gic"></span></span><span class="gnum"><b></b><small></small></span>';
    dotIcon(el.querySelector('.gic'), k);
    if (RARE.has(k)) el.hidden = true;
    rows[0].append(el);
    items[k] = { el, cv: el.querySelector('canvas'), b: el.querySelector('b'), small: el.querySelector('small'), fill: -1, sig: '' };
  }
  let sig = '', layout = { lines: 1, scale: 1 };
  const ring = (it) => dotRing(it.cv, it.fill, GAUGE_COLOUR[it.el.dataset.k]);
  function set(k, me, team, fill) {
    const it = items[k]; if (!it) return;
    if (RARE.has(k)) { const none = !(me > 0) && !(team > 0); if (it.el.hidden !== none) it.el.hidden = none; if (none) return; }
    const a = short(me, { from: 10000 }), b = team == null ? '' : short(team, { from: 10000 });
    if (it.b.textContent !== a) it.b.textContent = a;
    if (it.small.textContent !== b) it.small.textContent = b;
    it.el.title = `${NAME[k]}: ${Math.floor(me)}${team == null ? '' : txt(', your team\'s {team}', { team: Math.floor(team) })}`;
    const f = Math.max(0, Math.min(1, fill ?? 1));
    if (Math.round(f * DOTS) !== Math.round(it.fill * DOTS)) { it.fill = f; ring(it); }
  }
  // once per update: lay out again only when a number got longer or shorter or a counter came or went
  function check() {
    const s = KEYS.map((x) => items[x].b.textContent.length + ':' + items[x].small.textContent.length + ':' + (items[x].el.offsetParent ? 1 : 0)).join();
    if (s !== sig) { sig = s; fit(); }
  }
  // the room: right of the avatar frame and its discs, left of the minimap and its discs, as tall as the frame
  function room() {
    const r = (id) => document.getElementById(id)?.getBoundingClientRect();
    const tile = r('cam-me'), mm = r('minimap'), top = r('top');
    if (!tile?.width || !mm?.width) return null;
    let y0 = tile.top; const y1 = tile.bottom;
    if (top?.height) y0 = Math.max(y0, top.bottom + 4);   // under the clock and the teams when they show
    const over = (q) => q && q.width && q.top < y1 && q.bottom > y0;
    let left = tile.right, right = mm.left;
    for (const id of ['cam-full', 'cam-help']) { const q = r(id); if (over(q)) left = Math.max(left, q.right); }
    for (const id of ['sk-view', 'cam-3d', 'cam-target']) { const q = r(id); if (over(q)) right = Math.min(right, q.left); }
    return { x: left + 8, y: y0, w: right - left - 16, h: y1 - y0 };
  }
  function fit() {
    const R = room(); if (!R || R.w <= 0) return;
    box.style.left = R.x + 'px'; box.style.top = R.y + 'px'; box.style.width = R.w + 'px'; box.style.height = R.h + 'px';
    const all = KEYS.map((k) => items[k].el); for (const el of all) rows[0].append(el);
    const shown = all.filter((el) => el.offsetParent);
    if (!shown.length) return;
    // two looks: the numbers beside the ring, or under it (narrower, for a narrow room); one line or two.
    // One line wins while it stays fairly big (Phex: "when wrapping it doesnt get more space, it gets smaller")
    let one = null, two = null;
    for (const under of [false, true]) {
      box.classList.toggle('under', under);
      const gap = under ? 6 : 8, ws = shown.map((el) => el.offsetWidth), h = Math.max(...shown.map((el) => el.offsetHeight));
      const sum = (a) => a.reduce((x, y) => x + y, 0) + gap * Math.max(0, a.length - 1);
      const o1 = { under, lines: 1, at: -1, width: sum(ws), scale: Math.min(1, R.w / sum(ws), R.h / h) };
      if (!one || o1.scale > one.scale + 0.02) one = o1;
      for (let k = 1; k < shown.length; k++) {   // two lines: the split that gives the biggest size
        const w = Math.max(sum(ws.slice(0, k)), sum(ws.slice(k))), o2 = { under, lines: 2, at: k, width: w, scale: Math.min(1, R.w / w, R.h / (2 * h + 4)) };
        if (!two || o2.scale > two.scale + 0.02 || (Math.abs(o2.scale - two.scale) <= 0.02 && Math.abs(2 * k - shown.length) < Math.abs(2 * two.at - shown.length))) two = o2;
      }
    }
    const best = !two || one.scale >= 0.75 || one.scale >= two.scale ? one : two;   // one counter alone (Rift Breach: ships only) has no two-line split
    box.classList.toggle('under', best.under);
    if (best.lines === 2) for (const el of shown.slice(best.at)) rows[1].append(el);
    inner.style.width = best.width + 2 + 'px';
    const s = best.scale, x = (R.w - best.width * s) / 2;   // no floor: a floor let big numbers run onto the minimap on a small phone
    inner.style.transform = `translateX(${x.toFixed(1)}px) scale(${s.toFixed(3)})`;
    layout = { lines: best.lines, scale: s, under: best.under };
  }
  // the top bar can grow after the first fit (Old files · reload, ui/fresh.js; the teams): fit again then
  if (typeof ResizeObserver === 'function') { const top = document.getElementById('top'); if (top) new ResizeObserver(() => requestAnimationFrame(fit)).observe(top); }
  document.fonts?.ready.then(() => fit());   // the numbers' font may come after the first fit: measure again
  document.fonts?.addEventListener?.('loadingdone', () => fit());
  addEventListener('resize', () => requestAnimationFrame(fit));
  return { set, check, fit, items, get layout() { return layout; } };
}
