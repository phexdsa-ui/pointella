// Last Man Standing: the Hangar's commander tab (docs/gear.md): who you are, drawn large at the left, and at the
// right the names, a tab for each place a piece can go, the pieces, and the colours. A tap on a name makes that
// one your commander; a tap on a piece puts it on (again: off). A piece that is not yours is dim: a tap tries it on and
// says how to get it, a second one buys it with dust or takes it off again. The picture key puts them in your frame,
// where others see them too.
// three.js and the character (about 5 MB) load only when the tab is opened (src/chars/gear/stage.js).
//
//   const cv = createCommanderView({ view, keys, side, before, say, get, set, picture, crest, shop })
//     view, keys, side, before: the Hangar's picture box, its keys, its panel, and what the controls go in front of
//     get() -> the commander (commander.js), set(cmd) after every change; picture(canvas or null) your frame's
//     picture, new or none; crest() -> your Wing's crest for the banner, or null
//     shop: { owns(piece), dust(), buy(piece) -> true when it is yours now }
//   cv.show(on), cv.refresh() (your pieces changed), cv.trying (the piece tried on, or null), cv.stage (null until opened), cv.slot, cv.who
import { GEAR, SCHEMES, GLOWS, SLOT_TABS, gearFor, slotsOf, toggleGear } from '../../src/chars/gear/gear.js';
import { COMMANDERS, nameOf, outfitFor, owned } from './commander.js';
import { DUST_PRICE, LOOT, RARITY, gearFrom } from './treasure.js';
import { BRAND } from '../../ui/brand.js';
import { dotIcon, dotIcons, ti } from '../../ui/icons.js';
import { t as txt } from '../../ui/text.js';

export function createCommanderView({ view, keys, side, before, say = () => {}, get, set, picture = () => {}, crest = () => null, shop, doc = document }) {
  const make = (cls, parent, ref = null) => { const e = doc.createElement('div'); e.className = cls; e.hidden = true; parent.insertBefore(e, ref); return e; };
  const pic = make('hg-stage', view, view.firstChild), load = make('hg-load', view);
  load.innerHTML = `<span class="hg-steps">${'<i></i>'.repeat(12)}</span><span class="hg-msg" aria-live="polite"></span>`;
  const names = make('hg-names', side, before), slots = make('pt-tabs stack hg-slots', side, before), grid = make('hg-grid hg-gear', side, before);
  names.setAttribute('role', 'group'); names.setAttribute('aria-label', txt('Your commander')); slots.setAttribute('role', 'tablist');
  const key = (cls, word, icon, data, tap) => {
    const b = doc.createElement('button'), s = doc.createElement('span'); b.type = 'button'; b.className = cls; Object.assign(b.dataset, data); s.textContent = word; b.append(s); b.setAttribute('aria-label', word);
    if (icon) dotIcon(b, icon); b.addEventListener('click', tap); return b;
  };
  const lit = (b, on, tab = false) => { b.classList.toggle('on', on); b.setAttribute(tab ? 'aria-selected' : 'aria-pressed', String(on)); };
  const face = key('pt-key hg-face', txt('In my frame'), 'pick', {}, () => { const c = get(), on = !(c.picture && c.who); untry(); keepIt({ ...c, who: who(), picture: on }); if (on) shoot(); else picture(null); });
  face.hidden = true; keys.append(face);

  let on = false, stage = null, making = null, slot = null, shown = null, timer = 0, trying = null;
  const who = () => get().who ?? COMMANDERS[0], wears = (id) => owned(id, outfitFor(get(), id), shop.owns);   // what is not yours comes off
  const look = (id) => (trying ? toggleGear(id, wears(id), trying) : wears(id));   // what the stage shows
  function keepIt(c) { set(c); fill(); }
  // your frame's picture, once the look has settled
  function shoot() { clearTimeout(timer); timer = setTimeout(() => { if (trying || !get().picture || stage?.who !== get().who || stage.busy) return; const p = stage.portrait(192); if (p) picture(p); }, 150); }

  // a piece that is not yours: tried on, never kept
  const put = () => { if ((stage?.who ?? stage?.coming) === who()) return stage.dress(look(who())).then(shoot, fail); };
  function untry() { if (!trying) return; trying = null; say(''); put(); }
  function tapGear(g) {
    const id = who();
    if (shop.owns(g)) { wear(toggleGear(id, wears(id), g)); return; }
    const can = !!LOOT[`gear-${g}`] && shop.dust() >= DUST_PRICE;
    if (trying === g) { if (can && shop.buy(g)) { trying = null; say(txt('{name} is yours', { name: GEAR[g].name })); wear(toggleGear(id, wears(id), g), true); } else untry(); fill(); return; }
    trying = g; put(); fill();
    say(`${gearFrom(g, nameOf(id))}${LOOT[`gear-${g}`] ? can ? txt('. Tap again to buy it for {n} dust', { n: DUST_PRICE }) : txt(', or for {n} dust', { n: DUST_PRICE }) : ''}`);
  }
  function wear(next, keepWord = false) {
    trying = null; if (!keepWord) say('');
    const c = get(), id = who(); keepIt({ ...c, who: id, outfits: { ...c.outfits, [id]: next } });
    put();
  }
  function fail(e) { load.hidden = false; load.classList.add('bad'); load.querySelector('.hg-msg').textContent = stage?.failed ? txt('This phone cannot show them in 3D. Your choices are kept.') : txt('Could not load {name}. Tap the name to try again.', { name: nameOf(who()) }); cv.error = String(e?.message ?? e); }
  function step(k, text) {
    load.hidden = k >= 1; load.classList.remove('bad'); load.querySelector('.hg-msg').textContent = text;
    [...load.querySelectorAll('i')].forEach((d, i) => d.classList.toggle('on', i < Math.round(k * 12)));
  }
  async function bring() { // the one chosen, onto the stage
    const id = who(); if (shown === id && !cv.error) return; shown = id; cv.error = null; step(0.02, txt('Getting {name}…', { name: nameOf(id) }));
    try {
      making ??= import('../../src/chars/gear/stage.js').then((m) => m.createStage({ host: pic, onStep: step }));
      try { stage = await making; } catch (e) { making = null; throw e; }
      if (!on || shown !== id) return;
      stage.run(); if (await stage.show(id, look(id), { crest: crest() })) { await stage.dress(look(id)); shoot(); } // (a tap while it loaded)
    } catch (e) { if (on && shown === id) fail(e); }
  }

  for (const id of COMMANDERS) names.append(key('pt-key', nameOf(id), null, { who: id }, () => { const c = get(); trying = null; say(''); keepIt({ ...c, who: id }); bring(); }));
  function fill() {
    const id = who(), o = wears(id), tabs = [...slotsOf(id), 'colours'];
    for (const b of names.children) lit(b, b.dataset.who === id);
    lit(face, get().picture);
    if (!tabs.includes(slot)) slot = tabs[0];
    slots.replaceChildren(...tabs.map((s) => { const b = key('pt-tab', ...(SLOT_TABS[s] ?? [txt('Colours'), 'paint']), { slot: s }, () => { slot = s; untry(); fill(); }); b.setAttribute('role', 'tab'); lit(b, s === slot, true);
      b.classList.toggle('worn', o.gear.some((g) => GEAR[g].slot === s) || (s === 'colours' && (o.scheme !== 'original' || o.glow !== 'scheme'))); return b; }));
    const dot = (word, col, data, isOn, next) => { const b = key('pt-key', word, null, data, () => wear(next)), i = doc.createElement('i'); i.style.color = col; b.prepend(i); lit(b, isOn); return b; };
    grid.replaceChildren(...(slot === 'colours'
      ? [...Object.entries(SCHEMES).map(([k, S]) => dot(S.name, S.dot, { scheme: k }, o.scheme === k, { ...o, scheme: k })),
        ...Object.entries(GLOWS).map(([k, G]) => dot(G.dot ? txt('{name} glow', { name: G.name }) : txt('Suit\'s glow'), G.dot ?? 'var(--ink-muted)', { glow: k }, o.glow === k, { ...o, glow: k }))]
      : gearFor(id).filter((g) => GEAR[g].slot === slot).map((g) => { const b = key('pt-key', GEAR[g].name, GEAR[g].icon, { gear: g }, () => tapGear(g)), L = LOOT[`gear-${g}`], mine = shop.owns(g);
        lit(b, o.gear.includes(g)); b.classList.toggle('no', !mine); b.classList.toggle('trying', trying === g);
        if (L) b.style.setProperty('--r', BRAND.color[RARITY[L.rarity].col]);
        if (!mine) { b.setAttribute('aria-label', txt('{name}, not yours yet', { name: GEAR[g].name })); if (L) b.insertAdjacentHTML('beforeend', `<b class="cnt">${ti('treasure')}${DUST_PRICE}</b>`); }
        return b; })));
    dotIcons(grid);
  }

  const cv = {
    error: null, get stage() { return stage; }, get slot() { return slot; }, get who() { return who(); }, get trying() { return trying; },
    refresh() { if (!on) return; if (trying && shop.owns(trying)) { trying = null; say(''); } fill(); put(); },
    show(next) {
      if (next === on) return; on = next;
      for (const e of [pic, names, slots, grid, face]) e.hidden = !on;
      if (on) { say(''); fill(); bring(); names.querySelector('.on')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }); }
      else { trying = null; load.hidden = true; clearTimeout(timer); stage?.stop(); stage?.free(); shown = null; }
    },
  };
  return cv;
}
