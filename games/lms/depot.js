// Last Man Standing: the Depot (docs/lms/depot.md), one page for everything you own. Phex: "i guess we need a "depot" where players
// see what they got. extendible for future things. tabs and so on". It only shows: what a thing is for has its own place, one key away.
//
// A new kind of thing is one entry in KINDS, nothing else on the page changes:
//   { id, icon, name     its tab
//     about              a line under a picked thing
//     none               the words when you have none of it
//     key: { icon, word }   the way to where it is used; shown only when ui.js gives it one (go)
//     items(s)           what you have of it: [{ id, name, n (how many; shown from 2, or always with `sum`), icon | draw(g, w, h), note, col }],
//                        or null: this game doesn't have that kind (no tab) }
//   s is what ui.js's state() says: { bank: { ore: 120, ... } or null, treasures: { kraken: 2 } or null, looks (a collection, treasure.js),
//     crest (in a Wing: true), color, fleet, coins (Dot Coins, at the top right on every tab; null: none in this game) }
//
//   const dp = createDepot({ before, state, go })     go(kind id) -> what its key does, or null
//   dp.open(tab) / dp.close() / dp.isOpen / dp.tab / dp.show(tab) / dp.refresh()   refresh: what you have changed
import { LOOT, LOOT_IDS, JUNK, RARITY, DUST_PRICE, SURE, ownsGear } from './treasure.js';
import { drawLook } from './look-tile.js';
import { drawJunk, junkSheet } from './junk-art.js';
import { drawMonster, drawTreasure } from './monsters.js';
import { MONSTERS, MONSTER_IDS } from './rules.js';
import { hallArt } from './hall-models.js';
import { GEAR } from '../../src/chars/gear/gear.js';
import { BRAND } from '../../ui/brand.js';
import { RES_KEYS, SHAPES, dotIcon } from '../../ui/icons.js';
import { createWindow } from '../../ui/window.js';
import { num, short, t as txt } from '../../ui/text.js';

const FOR = { mothership: txt('For your mothership'), flagship: txt('For your flagship'), fleet: txt('For your fleets'), wing: txt('For your Wing\'s hall') };
const rarity = (r) => ({ rarity: txt(r), col: BRAND.color[RARITY[r].col] });
const worn = (c, L) => { const w = c.worn[L.slot]; return Array.isArray(w) ? w.includes(L.id) : w === L.id; };
export const KINDS = Object.freeze([
  { id: 'resources', icon: 'ore', name: txt('Resources'), about: txt('In your bank. It travels with you from system to system.'), none: txt('Your bank is empty. Send a fleet to gather.'), key: { icon: 'store', word: txt('Trading post') },
    items: (s) => s.bank && RES_KEYS.filter((k) => s.bank[k] >= 1).map((k) => ({ id: k, name: txt(SHAPES[k].name), n: Math.floor(s.bank[k]), sum: true, icon: k })) },
  { id: 'treasures', icon: 'treasure', name: txt('Treasures'), about: txt('Still shut. It opens at your Wing\'s hall, your mothership at the heart.'), none: txt('No treasures yet. Beat a monster to win one.'), key: { icon: 'hall', word: txt('Open them') },
    items: (s) => s.treasures && [...Object.keys(SURE), ...MONSTER_IDS].filter((k) => s.treasures[k] > 0).map((k) => ({ id: k, name: SURE[k] ?? MONSTERS[k].name, n: s.treasures[k], sum: true, ...(SURE[k] && rarity(k)),
      draw: (g, w, h) => { if (SURE[k]) { drawTreasure(g, w / 2, h / 2, h * 0.2, 1); return; } drawMonster(g, k, w / 2, h * 0.42, Math.min(w, h) * 0.17, 1.5); drawTreasure(g, w * 0.74, h * 0.74, h * 0.085, 1); } })) },
  { id: 'looks', icon: 'ships', name: txt('Looks'), about: txt('A copy of a look you have turns into dust.'), none: txt('No looks yet. They come out of treasures.'), key: { icon: 'inside', word: txt('To the Hangar') },
    items: (s) => [...(s.looks.dust ? [{ id: 'dust', name: txt('Dust'), n: s.looks.dust, sum: true, icon: 'glow', note: txt('{n} dust buys a look you pick', { n: DUST_PRICE }) }] : []),
      ...LOOT_IDS.filter((id) => LOOT[id].slot !== 'gear' && s.looks.owned[id]).map((id) => ({ id, name: LOOT[id].name, n: s.looks.owned[id], ...rarity(LOOT[id].rarity), on: worn(s.looks, LOOT[id]),
        note: FOR[LOOT[id].slot], draw: (g, w, h) => { g.translate(w / 2, h / 2); const k = Math.min(w / 80, h / 56); g.scale(k, k); g.translate(-40, -28); drawLook(g, 80, 56, LOOT[id], 2.4, s); } }))] },
  { id: 'gear', icon: 'outfit', name: txt('Gear'), about: txt('For your commander to wear.'), none: txt('No gear yet. It comes out of treasures.'), key: { icon: 'outfit', word: txt('Dress up') },
    items: (s) => Object.keys(GEAR).filter((k) => (k === 'banner' ? s.crest : ownsGear(s.looks, k))).map((k) => { const L = LOOT[`gear-${k}`]; return { id: k, name: GEAR[k].name, n: s.looks.owned[`gear-${k}`] ?? 1, icon: GEAR[k].icon, ...(L ? rarity(L.rarity) : {}) }; }) },
  { id: 'junk', icon: 'junk', name: txt('Junk'), about: txt('Out of a treasure. Worth nothing, unless somebody tells a good story about it.'), none: txt('No junk yet. Not everything in a treasure is valuable.'), key: { icon: 'relic', word: txt('Ivan sells it') },
    items: (s) => Object.values(JUNK).filter((j) => s.looks.junk?.[j.key]).map((j) => ({ id: j.key, name: j.name, n: s.looks.junk[j.key], draw: (g, w, h) => { const k = Math.min(w, h); drawJunk(g, j.key, (w - k) / 2, (h - k) / 2, k); } })) },
]);

export function createDepot({ before, state, go = () => null, kinds = KINDS, doc = document }) {
  const win = createWindow({ id: 'depot', before, doc, html: `<div class="dp-in pt-panel">
  <div class="dp-top"><i class="ti" data-ic="store"></i><b class="dp-title">Depot</b><span class="dp-coins"><i class="ti" data-ic="credit"></i><b></b></span><button class="pt-key dp-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <nav class="pt-tabs dp-tabs" role="tablist" aria-label="Depot"></nav>
  <div class="dp-body" role="tabpanel"><div class="dp-grid"></div><p class="dp-none"></p><div class="dp-side" aria-live="polite"></div></div>
</div>` });
  const { el, $, tag, wordKey } = win, tabs = new Map();
  let open = false, tab = kinds[0].id, picked = null, have = [], s = null, seen = 0;
  for (const k of kinds) { const b = tag('button', 'pt-tab'); b.type = 'button'; b.dataset.tab = k.id; b.dataset.ic = k.icon; b.title = k.name; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', k.name); b.append(tag('span', '', k.name), tag('b', '')); b.addEventListener('click', () => show(k.id)); $('.dp-tabs').append(b); tabs.set(k.id, b); }
  win.icons();
  const kind = () => kinds.find((k) => k.id === tab), count = (it) => (it.sum ? num(it.n) : `×${it.n}`);

  // a thing's picture: a dot icon, or drawn into a canvas once it has a size
  function picture(it, cls) {
    if (it.icon) { const i = tag('i', `${cls} ti`); i.dataset.ic = it.icon; return i; }
    const c = tag('canvas', cls); c.draw = it.draw; return c;
  }
  function paint() {
    for (const c of el.querySelectorAll('canvas.dp-pic')) { const w = c.clientWidth, h = c.clientHeight; if (!w || !h) continue; c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); c.draw(g, w, h); }
  }
  function fill() {
    s = state(); $('.dp-coins').hidden = s.coins == null; $('.dp-coins b').textContent = num(s.coins ?? 0); $('.dp-coins').title = txt('Dot Coins'); const K = kinds.map((k) => [k, k.items(s)]);
    if (!K.find(([k, list]) => k.id === tab && list)) tab = K.find(([, list]) => list)[0].id;
    for (const [k, list] of K) { const b = tabs.get(k.id), on = k.id === tab; b.hidden = !list; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); if (on) have = list; }
    const k = kind(); if (!have.some((x) => x.id === picked)) picked = have[0]?.id ?? null;
    const grid = $('.dp-grid'), top = grid.scrollTop; $('.dp-none').textContent = have.length ? '' : k.none; $('.dp-none').hidden = !!have.length; grid.hidden = !have.length;
    grid.replaceChildren(...have.map((it) => { const b = tag('button', 'dp-it'); b.type = 'button'; b.dataset.id = it.id; b.setAttribute('aria-label', `${it.name}, ${it.n}`); if (it.col) b.style.setProperty('--r', it.col);
      b.append(picture(it, 'dp-pic'), tag('span', 'nm', it.name)); if (it.sum || it.n > 1) b.append(tag('span', 'cnt', it.sum ? short(it.n) : `×${it.n}`)); b.addEventListener('click', () => { picked = it.id; side(); }); return b; }));
    side(); grid.scrollTop = top; paint();
  }
  function side() {
    const k = kind(), it = have.find((x) => x.id === picked), box = $('.dp-side'), run = go(k.id); box.replaceChildren(); box.hidden = !it && !(k.key && run);
    for (const b of el.querySelectorAll('.dp-it')) { const on = b.dataset.id === picked; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    if (it) {
      const words = tag('div', 'dp-words'), line = tag('span', 'dp-line'); words.append(tag('b', 'nm', it.name), line);
      if (it.sum || it.n > 1) line.append(tag('span', 'dp-n', count(it)));
      if (it.rarity) { const r = tag('span', 'dp-r', it.rarity); r.style.color = it.col; line.append(r); }
      if (it.on) line.append(tag('span', 'dp-on', txt('You wear it')));
      words.append(tag('p', '', it.note ?? k.about)); box.append(picture(it, 'dp-pic'), words);
    }
    if (k.key && run) box.append(wordKey(k.key.icon, k.key.word, k.key.word, () => { api.close(); run(); }, 'main dp-go'));
    win.icons(); paint();
  }
  function show(t) { if (tabs.has(t)) tab = t; picked = null; $('.dp-grid').scrollTop = 0; fill(); }
  $('.dp-close').addEventListener('click', () => api.close());
  el.addEventListener('click', (e) => { if (e.target === el) api.close(); });
  doc.defaultView.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) api.close(); });
  doc.defaultView.addEventListener('resize', () => open && paint());
  // a hall's heart or a ship whose model comes later: drawn again
  const watch = () => { if (!open) return; if (seen !== hallArt.version) { seen = hallArt.version; paint(); } setTimeout(watch, 500); };
  const api = {
    open(t = tab) { open = true; el.hidden = false; show(t); junkSheet().then(() => open && paint()).catch(() => {}); seen = hallArt.version; watch(); },
    close() { open = false; el.hidden = true; },
    refresh() { if (open) fill(); },
    get isOpen() { return open; }, get tab() { return tab; }, get picked() { return picked; }, show, el,
  };
  return api;
}
