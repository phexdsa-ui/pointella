// Last Man Standing: the Hangar (docs/lms/wings.md, step 4): the looks out of your treasures, to put on.
// A night page like the hall editor: what you wear drawn large on the left (upright: on top), the looks in
// tabs on the right: mothership, flagship, fleet, Wing. A tap wears a look (again: off); a look you don't
// have shows dim with its dust price, two taps buy it. Opening treasures is only at your Wing's hall.
// The last tab is your commander (commander-view.js): one of the characters, dressed (docs/gear.md).
//
//   const hg = createHangarView({ before, team, onChange })
//     team() -> [r, g, b] hex string of your team's colour; onChange(collection) after every change;
//     commander: commander-view.js's options (get, set, picture, crest), or nothing: no commander tab. Its gear is in the
//     collection too; the banner is yours while you are in a Wing (it has a crest)
//     ships: { team(), get(), set(fleet), draw(g, w, h, t, team, fleet) }: the row of your colour's three fleets, or nothing
//     onWear(slot, id) / onBuy(id): the change itself (online the server keeps the looks: step 4b)
//   hg.open(collection, tab) / hg.close() / hg.isOpen / hg.tab / hg.show(tab) / hg.col
import { LOOT, LOOT_IDS, RARITY, DUST_PRICE, wear, buyLoot, decoOf, ownsGear } from './treasure.js';
import { FLEETS, TEAM_FLEETS } from './fleets.js';
import { drawMothership, drawFlagship } from './looks.js';
import { drawMsDeco, drawCrown, drawTrail, drawGlow, DECO_RGB } from './deco.js';
import { pieceModel } from './hall-art.js';
import { drawStruct } from './struct-art.js';
import { BRAND } from '../../ui/brand.js';
import { dotIcons, ti } from '../../ui/icons.js';
import { createCommanderView } from './commander-view.js';

const C = BRAND.color;
const LOOK_TABS = ['mothership', 'flagship', 'fleet', 'wing'];
const TAB_ICON = { mothership: 'me', flagship: 'shift', fleet: 'ships', wing: 'hall', commander: 'outfit' };
const css = (k) => `rgb(${(DECO_RGB[k] ?? [143, 186, 255]).join(',')})`;

export function createHangarView({ before, team = () => C['mood-mint'], onChange = () => {}, onWear = () => {}, onBuy = () => {}, commander = null, ships = null, doc = document }) {
  const TABS = commander ? [...LOOK_TABS, 'commander'] : LOOK_TABS;
  const el = doc.createElement('div'); el.id = 'hangar'; el.hidden = true;
  el.innerHTML = `<div class="hg-view"><canvas class="hg-art"></canvas>
    <div class="hg-top"><i class="ti" data-ic="treasure"></i><b class="hg-dust"></b></div>
    <div class="hg-keys"><button class="pt-key hg-close" data-ic="back" title="Back" aria-label="Back"></button></div></div>
  <div class="hg-side pt-panel">
    <nav class="pt-tabs hg-tabs" role="tablist">${TABS.map((t) => `<button class="pt-tab" role="tab" data-tab="${t}" data-ic="${TAB_ICON[t]}" title="${t}"><b></b></button>`).join('')}</nav>
    <div class="hg-ships" role="radiogroup" aria-label="Your ships"></div>
    <div class="hg-grid"></div>
    <p class="hg-why" aria-live="polite"></p>
  </div>`;
  before.parentNode.insertBefore(el, before);
  const $ = (s) => el.querySelector(s);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  const cmd = commander ? createCommanderView({ view: $('.hg-view'), keys: $('.hg-keys'), side: $('.hg-side'), before: $('.hg-why'), say: (x) => say(x), doc, ...commander, shop: {
    owns: (g) => (g === 'banner' ? !!commander.crest?.() : ownsGear(col, g)), dust: () => col.dust,
    buy(g) { const r = buyLoot(col, `gear-${g}`); if (r.ok) { onBuy(`gear-${g}`); onChange(col); head(); } return r.ok; } } }) : null;
  dotIcons(el);
  let open = false, tab = 'mothership', col = null, armed = null, raf = 0;
  const say = (s) => { $('.hg-why').textContent = s; };

  function tap(id) {
    const L = LOOT[id];
    if (!col.owned[id]) {
      if (col.dust < DUST_PRICE) { say(`${DUST_PRICE} dust buys a look you pick`); armed = null; return; }
      if (armed !== id) { armed = id; say('Tap again to buy it with dust'); fill(); return; }
      armed = null; const r = buyLoot(col, id); say(r.ok ? '' : r.why); if (r.ok) onBuy(id); onChange(col); fill(); return;
    }
    armed = null;
    if (L.slot === 'wing') { say('In your hall\'s editor'); return; }
    wear(col, L.slot, id); say(''); onWear(L.slot, id); onChange(col); fill();
  }
  function worn(id) { const w = col.worn[LOOT[id].slot]; return Array.isArray(w) ? w.includes(id) : w === id; }
  const head = () => { $('.hg-dust').innerHTML = `${col.dust}<span class="k">/${DUST_PRICE}</span>`; };
  // your ships: the three fleets of your colour (fleets.js), on the tabs that show ships
  function fillShips() {
    const box = $('.hg-ships'); box.hidden = !ships || !['mothership', 'flagship', 'fleet'].includes(tab); if (box.hidden) return;
    const three = TEAM_FLEETS[ships.team()], now = ships.get();
    if (box.children.length !== three.length) box.replaceChildren(...three.map((_, i) => { const b = doc.createElement('button'); b.className = 'shipPick'; b.setAttribute('role', 'radio'); b.innerHTML = '<canvas></canvas><b></b>';
      b.addEventListener('click', () => { ships.set(TEAM_FLEETS[ships.team()][i]); fill(); }); return b; }));
    three.forEach((id, i) => { const b = box.children[i], on = id === now; b.dataset.fleet = id; b.title = `${FLEETS[id].name} ships`; b.querySelector('b').textContent = FLEETS[id].name; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
  }
  function drawShips(t) {
    const box = $('.hg-ships'); if (box.hidden) return;
    for (const b of box.children) { const cv = b.querySelector('canvas'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) continue;
      if (cv.width !== w * 2) { cv.width = w * 2; cv.height = h * 2; } const g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, w, h); ships.draw(g, w, h, t, ships.team(), b.dataset.fleet); }
  }
  function fill() {
    fillShips();
    const mine = tab === 'commander'; $('.hg-art').hidden = $('.hg-grid').hidden = mine; el.classList.toggle('cmd', mine); cmd?.show(open && mine);
    head();
    for (const b of el.querySelectorAll('.hg-tabs .pt-tab')) { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on));
      if (b.dataset.tab !== 'commander') b.querySelector('b').textContent = `${LOOT_IDS.filter((id) => LOOT[id].slot === b.dataset.tab && col.owned[id]).length}`; }
    const grid = $('.hg-grid'); grid.replaceChildren(); if (mine) { dotIcons(el); return; }
    for (const id of LOOT_IDS.filter((x) => LOOT[x].slot === tab)) {
      const L = LOOT[id], have = col.owned[id] ?? 0, b = doc.createElement('button');
      b.className = `hg-look r-${L.rarity}${have ? '' : ' no'}${have && worn(id) ? ' on' : ''}${armed === id ? ' armed' : ''}`; b.dataset.key = id;
      b.title = `${L.name} (${L.rarity})${have ? '' : `: ${DUST_PRICE} dust`}`; b.setAttribute('aria-label', b.title);
      b.style.setProperty('--r', C[RARITY[L.rarity].col] ?? C['ink-muted']); b.style.setProperty('--c', css(L.col));
      b.innerHTML = `<canvas></canvas><span class="dotc"></span>${have > 1 ? `<span class="cnt">×${have}</span>` : ''}${have ? '' : `<span class="cnt">${ti('treasure')}${DUST_PRICE}</span>`}`;
      b.addEventListener('click', () => tap(id)); grid.append(b);
      const cv = b.querySelector('canvas'); cv.width = 160; cv.height = 112; const g = cv.getContext('2d'); g.scale(2, 2);
      drawLook(g, 80, 56, L, 2.4);
    }
    dotIcons(el);
  }
  // one look alone on a tile
  function drawLook(g, w, h, L, t) {
    const tc = team(), x = w / 2, y = h / 2;
    if (L.slot === 'mothership') { drawMothership(g, x, y, 14, t, tc, { fleet: ships?.get() }); drawMsDeco(g, x, y, 14, t, { [L.part]: L.col }); }
    else if (L.slot === 'flagship') { drawFlagship(g, x, y + 6, 6, tc, -Math.PI / 2, 'guard', t, { fleet: ships?.get() }); drawCrown(g, x, y + 6, 6, -Math.PI / 2, t, L.col); }
    else if (L.slot === 'fleet') { for (let i = 0; i < 3; i++) { const sx = x - 18 + i * 18, sy = y + (i % 2) * 8; if (L.part === 'glow') drawGlow(g, sx, sy, 6, 0, L.col); else drawTrail(g, sx, sy, 6, 0, t, L.col, i); g.fillStyle = tc; g.beginPath(); g.arc(sx, sy, 2.6, 0, Math.PI * 2); g.fill(); } }
    else { const m = pieceModel(L.part === 'heart' ? 'heart' : 'dust', L.id.replace(/^(heart|dust)-/, ''), { a: L.col, b: 'ink' }); drawStruct(g, m, w, h, t, { yaw: 0.6, pitch: 0.4, zoom: 1.2, dot: 0.8 }); }
  }
  // what you wear, large
  function tick(t) {
    if (!open || tab === 'commander') return;
    const art = $('.hg-art'), r = art.getBoundingClientRect(), W = Math.round(r.width), Hh = Math.round(r.height); if (!W || !Hh) return;
    if (art.width !== W * 2) { art.width = W * 2; art.height = Hh * 2; }
    const g = art.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, Hh);
    const d = decoOf(col), tc = team(), R = Math.min(W, Hh) * 0.14, cx = W * 0.5, cy = Hh * 0.38;
    drawMothership(g, cx, cy, R, t, tc, { fleet: ships?.get() }); drawMsDeco(g, cx, cy, R, t, d.mothership);
    // the fleet under it, flying right, its flagship in the middle
    const fy = Hh * 0.78, s = Math.max(4, R * 0.22);
    for (let i = 0; i < 7; i++) { const x = W * 0.25 + i * W * 0.07, y = fy + Math.sin(t * 2 + i) * 3 + (i % 2) * s * 1.6;
      if (d.fleet.glow) drawGlow(g, x, y, s, 0, d.fleet.glow); if (d.fleet.trail) drawTrail(g, x, y, s, 0, t, d.fleet.trail, i);
      if (i === 3) { drawFlagship(g, x, y, s * 1.2, tc, 0, 'guard', t, { fleet: ships?.get() }); if (d.flagship.crown) drawCrown(g, x, y, s * 1.2, 0, t, d.flagship.crown); }
      else { g.fillStyle = tc; g.beginPath(); g.arc(x, y, s * 0.45, 0, Math.PI * 2); g.fill(); } }
  }
  const loop = (now) => { tick(now / 1000); if (open) drawShips(now / 1000); raf = open ? requestAnimationFrame(loop) : 0; };
  for (const b of el.querySelectorAll('.hg-tabs .pt-tab')) b.addEventListener('click', () => show(b.dataset.tab));
  $('.hg-close').addEventListener('click', () => api.close());
  function show(t) { tab = TABS.includes(t) ? t : 'mothership'; armed = null; say(''); fill(); }

  const api = {
    open(c, t = tab) { col = c; open = true; el.hidden = false; tab = TABS.includes(t) ? t : 'mothership'; armed = null; say(''); fill(); cmd?.refresh(); if (!raf) raf = requestAnimationFrame(loop); },
    close() { open = false; el.hidden = true; cmd?.show(false); },
    get isOpen() { return open; }, get tab() { return tab; }, get col() { return col; }, commander: cmd, show, el,
  };
  return api;
}
