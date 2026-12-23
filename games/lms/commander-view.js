// Last Man Standing: the Hangar's commander tab (docs/gear.md): who you are, drawn large at the left, and at the
// right the ten names, a tab for each place a piece can go, the pieces, and the colours. A tap on a name makes that
// one your commander; a tap on a piece puts it on (again: off). The picture key puts them in your frame.
// three.js and the character (about 5 MB) load only when the tab is opened (src/chars/gear/stage.js).
//
//   const cv = createCommanderView({ view, keys, side, before, say, get, set, picture, crest })
//     view, keys, side, before: the Hangar's picture box, its keys, its panel, and what the controls go in front of
//     get() -> the commander (commander.js), set(cmd) after every change; picture(canvas or null) your frame's
//     picture, new or none; crest() -> your Wing's crest for the banner, or null
//   cv.show(on), cv.stage (null until opened), cv.slot, cv.who
import { GEAR, SCHEMES, GLOWS, SLOT_TABS, gearFor, slotsOf, toggleGear } from '../../src/chars/gear/gear.js';
import { COMMANDERS, nameOf, outfitFor } from './commander.js';
import { dotIcon } from './icons.js';

export function createCommanderView({ view, keys, side, before, say = () => {}, get, set, picture = () => {}, crest = () => null, doc = document }) {
  const make = (cls, parent, ref = null) => { const e = doc.createElement('div'); e.className = cls; e.hidden = true; parent.insertBefore(e, ref); return e; };
  const pic = make('hg-stage', view, view.firstChild), load = make('hg-load', view);
  load.innerHTML = `<span class="hg-steps">${'<i></i>'.repeat(12)}</span><span class="hg-msg" aria-live="polite"></span>`;
  const names = make('hg-names', side, before), slots = make('pt-tabs stack hg-slots', side, before), grid = make('hg-grid hg-gear', side, before);
  names.setAttribute('role', 'group'); names.setAttribute('aria-label', 'Your commander'); slots.setAttribute('role', 'tablist');
  const key = (cls, word, icon, data, tap) => {
    const b = doc.createElement('button'), s = doc.createElement('span'); b.type = 'button'; b.className = cls; Object.assign(b.dataset, data); s.textContent = word; b.append(s); b.setAttribute('aria-label', word);
    if (icon) dotIcon(b, icon); b.addEventListener('click', tap); return b;
  };
  const lit = (b, on, tab = false) => { b.classList.toggle('on', on); b.setAttribute(tab ? 'aria-selected' : 'aria-pressed', String(on)); };
  const face = key('pt-key hg-face', 'In my frame', 'pick', {}, () => { const c = get(), on = !(c.picture && c.who); keepIt({ ...c, who: who(), picture: on }); if (on) shoot(); else picture(null); });
  face.hidden = true; keys.append(face);

  let on = false, stage = null, making = null, slot = null, shown = null, timer = 0;
  const who = () => get().who ?? COMMANDERS[0];
  function keepIt(c) { set(c); fill(); }
  // your frame's picture, once the look has settled
  function shoot() { clearTimeout(timer); timer = setTimeout(() => { if (!get().picture || stage?.who !== get().who || stage.busy) return; const p = stage.portrait(192); if (p) picture(p); }, 150); }

  function wear(next) {
    const c = get(), id = who(); keepIt({ ...c, who: id, outfits: { ...c.outfits, [id]: next } });
    if (stage?.who === id) stage.dress(outfitFor(get(), id)).then(shoot, fail);
  }
  function fail(e) { load.hidden = false; load.classList.add('bad'); load.querySelector('.hg-msg').textContent = stage?.failed ? 'This phone cannot show them in 3D. Your choices are kept.' : `Could not load ${nameOf(who())}. Tap the name to try again.`; cv.error = String(e?.message ?? e); }
  function step(k, text) {
    load.hidden = k >= 1; load.classList.remove('bad'); load.querySelector('.hg-msg').textContent = text;
    [...load.querySelectorAll('i')].forEach((d, i) => d.classList.toggle('on', i < Math.round(k * 12)));
  }
  async function bring() { // the one chosen, onto the stage
    const id = who(); if (shown === id && !cv.error) return; shown = id; cv.error = null; step(0.02, `Getting ${nameOf(id)}…`);
    try {
      making ??= import('../../src/chars/gear/stage.js').then((m) => m.createStage({ host: pic, onStep: step }));
      try { stage = await making; } catch (e) { making = null; throw e; }
      if (!on || shown !== id) return;
      stage.run(); if (await stage.show(id, outfitFor(get(), id), { crest: crest() })) { await stage.dress(outfitFor(get(), id)); shoot(); } // (a tap while it loaded)
    } catch (e) { if (on && shown === id) fail(e); }
  }

  for (const id of COMMANDERS) names.append(key('pt-key', nameOf(id), null, { who: id }, () => { const c = get(); keepIt({ ...c, who: id }); bring(); }));
  function fill() {
    const id = who(), o = outfitFor(get(), id), tabs = [...slotsOf(id), 'colours'];
    for (const b of names.children) lit(b, b.dataset.who === id);
    lit(face, get().picture);
    if (!tabs.includes(slot)) slot = tabs[0];
    slots.replaceChildren(...tabs.map((s) => { const b = key('pt-tab', ...(SLOT_TABS[s] ?? ['Colours', 'paint']), { slot: s }, () => { slot = s; fill(); }); b.setAttribute('role', 'tab'); lit(b, s === slot, true);
      b.classList.toggle('worn', o.gear.some((g) => GEAR[g].slot === s) || (s === 'colours' && (o.scheme !== 'original' || o.glow !== 'scheme'))); return b; }));
    const dot = (word, col, data, isOn, next) => { const b = key('pt-key', word, null, data, () => wear(next)), i = doc.createElement('i'); i.style.color = col; b.prepend(i); lit(b, isOn); return b; };
    grid.replaceChildren(...(slot === 'colours'
      ? [...Object.entries(SCHEMES).map(([k, S]) => dot(S.name, S.dot, { scheme: k }, o.scheme === k, { ...o, scheme: k })),
        ...Object.entries(GLOWS).map(([k, G]) => dot(G.dot ? `${G.name} glow` : 'Suit\'s glow', G.dot ?? 'var(--ink-muted)', { glow: k }, o.glow === k, { ...o, glow: k }))]
      : gearFor(id).filter((g) => GEAR[g].slot === slot).map((g) => { const b = key('pt-key', GEAR[g].name, GEAR[g].icon, { gear: g }, () => wear(toggleGear(id, outfitFor(get(), id), g))); lit(b, o.gear.includes(g)); return b; })));
  }

  const cv = {
    error: null, get stage() { return stage; }, get slot() { return slot; }, get who() { return who(); },
    show(next) {
      if (next === on) return; on = next;
      for (const e of [pic, names, slots, grid, face]) e.hidden = !on;
      if (on) { say(''); fill(); bring(); names.querySelector('.on')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }); }
      else { load.hidden = true; clearTimeout(timer); stage?.stop(); stage?.free(); shown = null; }
    },
  };
  return cv;
}
