// Last Man Standing: the Mercs page (docs/lms/mercs.md). Phex: "you call them for a mission, they leave after
// (or get destroyed) and are 10 minutes gone to recover", "you can send them home at any time". Opened from
// your frame's ring (the merc disc) in a chill world. A night page in the map's place, like the Wing page:
// your crews (up to 3) with rank, rent left and what each does now; a ready crew's five mission keys, a crew
// on a mission's Send home, Dismiss (tap twice). In your own Aerie a second tab, the Merc dock: the day's six
// captains, rank, hours, the price from your own bank, Rent (mock: docs/mocks/lms/mercs.jpg, "Renting at the dock").
//
//   const mv = createMercView({ before, game, me, targetFor, hint, roster, wingLevel, colour })
//     targetFor(mission) -> { target } | { why }: what a mission goes for, from where you are (ui.js)
//     roster() -> [{ name, look }] x 6: today's captains (mercs.js rosterOf); wingLevel(): yours (an Ace needs 3)
//     goDock(): the hot link to the Merc dock (Phex: "mercs menu should get a hot link to the place"): your Aerie,
//       its station in view and this page on its Dock tab; null hides the link
//   mv.open(tab) ('mine' | 'dock') / mv.close() / mv.isOpen / mv.tab / mv.place(box) / mv.refresh()
import { MERC, MISSIONS, MISSION_NAMES, RANK_IDS, rentCost } from './mercs.js';
import { dotIcons, res } from '../../ui/icons.js';
import { drawMothership } from './looks.js';
import { shipArt } from './ship-art.js';
import { left as leftText } from '../../ui/text.js';

export const MISSION_ICON = Object.freeze({ hunt: 'target', guard: 'defend', escort: 'send', raid: 'alert', aid: 'help' });

export function createMercView({ before, game, me, targetFor, hint = () => {}, roster = () => [], wingLevel = () => 0, colour = () => '#5b8cff', goDock = null, doc = document }) {
  const el = doc.createElement('div'); el.id = 'mercs'; el.hidden = true;
  el.innerHTML = `<div class="mc-in pt-panel">
  <div class="mc-top"><i class="ti" data-ic="merc"></i><b class="mc-name">Mercs</b>
    <nav class="pt-tabs mc-tabs" role="tablist" hidden>
      <button class="pt-tab" role="tab" data-tab="dock" data-ic="merc-dock" title="The Merc dock: rent a crew"></button>
      <button class="pt-tab" role="tab" data-tab="mine" data-ic="merc" title="Your crews"><b></b></button>
    </nav>
    <span class="mc-n"></span><button class="pt-key mc-go" data-ic="merc-dock" title="Go to the Merc dock in your Aerie" hidden>Dock</button><button class="pt-key mc-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <div class="mc-rows"></div>
  <div class="mc-dock" hidden>
    <div class="mc-cap"></div>
    <div class="mc-side">
      <div class="mc-opt"><span class="pt-tag">Rank</span><span class="mc-ranks"></span></div>
      <div class="mc-opt"><span class="pt-tag">Hours</span><span class="mc-hours"></span><i class="ti mc-note" data-ic="time" title="Play time: it runs while you play, breaks too, not while you are away"></i></div>
      <div class="mc-opt mc-buy"><span class="mc-price" title="The price, from your own bank"></span><button class="pt-btn primary mc-rent"></button></div>
    </div>
  </div>
  <p class="mc-none" hidden><i class="ti big" data-ic="merc"></i><span>Rent crews at the Merc dock in your Aerie, up to ${MERC.crews}. It is one lane south of your home.</span></p>
  <p class="mc-why" aria-live="polite"></p>
</div>`;
  before.before(el);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  const $ = (s) => el.querySelector(s);
  const g = () => game(), pid = () => me();
  const key = (ic, title, fn, kind = '') => { const b = doc.createElement('button'); b.className = `pt-key ${kind}`; b.dataset.ic = ic; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); return b; };
  const why = (t) => { $('.mc-why').textContent = t || ''; };
  let armed = null;   // the crew whose Dismiss was tapped once
  let tab = 'mine', pick = { cap: 0, rank: 'veteran', hours: 1 };
  $('.mc-close').addEventListener('click', () => api.close());
  $('.mc-go').addEventListener('click', () => goDock?.());
  const atDock = () => { const G = g(); return !!G?.merc && G.dock != null && G.dock === G.P(pid())?.team; };
  const show = (t) => {
    tab = t === 'dock' && atDock() ? 'dock' : 'mine';
    for (const b of el.querySelectorAll('.mc-tabs .pt-tab')) { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    why(''); draw(true);
  };
  for (const b of el.querySelectorAll('.mc-tabs .pt-tab')) b.addEventListener('click', () => show(b.dataset.tab));

  // ---------- the Merc dock: today's captains, rank, hours, price, Rent ----------
  const chip = (text, on, fn, title = text, off = false) => { const b = doc.createElement('button'); b.className = `pt-chip${on ? ' on' : ''}`; b.innerHTML = text; b.title = title; b.setAttribute('aria-label', title); b.disabled = off; b.addEventListener('click', fn); return b; };
  let capsKey = '';
  function drawDock() {
    const G = g(), list = roster(), mine = new Set((G.merc.crews[pid()] ?? []).map((c) => c.name)), lv = wingLevel();
    if (pick.cap >= list.length) pick.cap = 0;
    const key = JSON.stringify([list.map((c) => c.name), [...mine], pick.cap, shipArt.ready]);
    if (key !== capsKey) {
      capsKey = key;
      $('.mc-cap').replaceChildren(...list.map((c, i) => {
        const b = doc.createElement('button'), had = mine.has(c.name);
        b.className = `mc-card${i === pick.cap ? ' on' : ''}${had ? ' had' : ''}`; b.dataset.cap = String(i);
        b.title = had ? `${c.name}: already yours` : `${c.name}: pick this captain`; b.setAttribute('aria-label', b.title);
        const cv = doc.createElement('canvas'); cv.width = 112; cv.height = 60; b.append(cv);
        const nm = doc.createElement('span'); nm.textContent = c.name; b.append(nm);
        const x = cv.getContext('2d'); drawMothership(x, 56, 30, 20, 1.3 + i, colour(), { look: c.look });
        b.addEventListener('click', () => { pick.cap = i; why(''); draw(true); });
        return b;
      }));
    }
    $('.mc-ranks').replaceChildren(...RANK_IDS.map((r) => {
      const rk = MERC.ranks[r], locked = rk.wing > lv;
      return chip(`${rk.name}${rk.wing ? ` <i class="ti" data-ic="wing"></i>lv ${rk.wing}` : ''}`, pick.rank === r, () => { if (locked) { why(`An Ace needs your Wing at level ${rk.wing}`); return; } pick.rank = r; why(''); draw(true); }, locked ? `${rk.name}: needs your Wing at level ${rk.wing}` : rk.name);
    }));
    if (MERC.ranks[pick.rank].wing > lv) pick.rank = 'veteran';
    $('.mc-hours').replaceChildren(...Object.keys(MERC.hours).map((h) => chip(`${h} h`, pick.hours === +h, () => { pick.hours = +h; why(''); draw(true); }, `${h} hours of play time`)));
    const cost = rentCost(pick.rank, pick.hours), me0 = G.P(pid()), short = Object.entries(cost).find(([k, n]) => (me0[k] ?? 0) < n);
    $('.mc-price').innerHTML = Object.entries(cost).map(([k, n]) => res(k, n)).join(' ');
    const c = list[pick.cap], full = (G.merc.crews[pid()] ?? []).length >= MERC.crews, had = c && mine.has(c.name);
    const rent = $('.mc-rent');
    rent.textContent = c ? `Rent ${c.name} · ${pick.hours} h` : 'Rent';
    rent.disabled = !c || full || had || !!short;
    rent.title = full ? `${MERC.crews} crews at most` : had ? `${c.name} is already yours` : short ? `Needs ${short[1]} ${short[0]}` : rent.textContent;
  }
  $('.mc-rent').addEventListener('click', () => {
    const c = roster()[pick.cap]; if (!c) return;
    const r = g().rentMerc(pid(), { name: c.name, look: c.look, rank: pick.rank, hours: pick.hours, wingLevel: wingLevel() });
    if (!r.ok) { why(r.why); return; }
    hint(`${c.name} is yours: call it from the Mine tab or your merc disc`, 2600); show('mine');
  });
  let shown = '';
  function call(c, mission) {
    const t = targetFor(mission);
    if (t.why) { why(t.why); return; }
    const r = g().callMerc(pid(), c.id, mission, t.target);
    if (!r.ok) { why(r.why); return; }
    why(''); hint(`${c.name}: ${MISSION_NAMES[mission]}`, 1800); draw(true);
  }
  function draw(force = false) {
    const G = g(); if (!G?.merc) return;
    const list = G.merc.crews[pid()] ?? [], dock = atDock();
    if (!dock && tab === 'dock') tab = 'mine';
    const me0 = G.P(pid());
    const sig = JSON.stringify([tab, dock, list.map((c) => [c.id, G.merc.state(c), c.mission?.kind, Math.ceil(c.left / 60), Math.ceil(Math.max(0, c.breakUntil - G.T)), armed === c.id]), tab === 'dock' && ['ore', 'energy', 'gas', 'crystal'].map((k) => Math.floor(me0?.[k] ?? 0))]);
    if (!force && sig === shown) return;
    shown = sig;
    $('.mc-n').textContent = `${list.length}/${MERC.crews}`;
    $('.mc-n').hidden = dock;
    $('.mc-tabs').hidden = !dock;
    $('.mc-go').hidden = dock || !goDock;   // at the dock its tab is the place; elsewhere the hot link takes you there
    $('.mc-tabs [data-tab="mine"] b').textContent = `${list.length}/${MERC.crews}`;
    for (const b of el.querySelectorAll('.mc-tabs .pt-tab')) { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    $('.mc-dock').hidden = tab !== 'dock';
    $('.mc-rows').hidden = tab === 'dock';
    if (tab === 'dock') { $('.mc-none').hidden = true; drawDock(); dotIcons(el); return; }
    $('.mc-none').hidden = list.length > 0;
    $('.mc-rows').replaceChildren(...list.map((c) => {
      const st = G.merc.state(c), row = doc.createElement('div');
      row.className = `mc-row ${st}`; row.dataset.crew = String(c.id);
      const rk = MERC.ranks[c.rank];
      row.innerHTML = `<span class="mc-chev">${'<i></i>'.repeat(rk.chev)}</span><span class="nm"></span>
        <span class="mc-left" title="Rent left (play time)"><i class="ti" data-ic="time"></i>${leftText(c.left)}</span>
        <span class="mc-st"></span><span class="mc-keys"></span>`;
      row.querySelector('.nm').textContent = `${c.name} · ${rk.name}`;
      const stEl = row.querySelector('.mc-st'), keys = row.querySelector('.mc-keys');
      if (st === 'mission') {
        stEl.innerHTML = `<i class="ti" data-ic="${MISSION_ICON[c.mission.kind]}"></i>${MISSION_NAMES[c.mission.kind]}`;
        keys.append(key('home', `Send ${c.name} home`, () => { const r = G.mercHome(pid(), c.id); why(r.ok ? '' : r.why); draw(true); }, 'mc-home'));
      } else if (st === 'break') {
        stEl.innerHTML = `<i class="ti" data-ic="wait"></i>back in ${leftText(c.breakUntil - G.T)}`;
        stEl.classList.add('wait');
      } else {
        stEl.textContent = 'Ready';
        for (const m of MISSIONS) {
          const b = key(MISSION_ICON[m], `${MISSION_NAMES[m]}: call ${c.name}`, () => call(c, m), `mc-m mc-${m}`);
          const t = targetFor(m); if (t.why) { b.classList.add('off'); b.title = `${MISSION_NAMES[m]}: ${t.why}`; }
          keys.append(b);
        }
      }
      keys.append(key('close', armed === c.id ? `Tap again to let ${c.name} go` : `Let ${c.name} go: half the unused rent back`, () => {
        if (armed !== c.id) { armed = c.id; why(`Tap again to let ${c.name} go`); draw(true); return; }
        armed = null; const r = G.dismissMerc(pid(), c.id); why(r.ok ? '' : r.why); draw(true);
      }, `danger mc-dismiss${armed === c.id ? ' on' : ''}`));
      return row;
    }));
    dotIcons(el);
  }
  let timer = 0;
  const api = {
    get isOpen() { return !el.hidden; },
    get tab() { return tab; },
    open(t) { el.hidden = false; armed = null; capsKey = ''; tab = t === 'dock' || (t == null && atDock() && !(g()?.merc.crews[pid()] ?? []).length) ? 'dock' : 'mine'; if (!atDock()) tab = 'mine'; why(''); draw(true); clearInterval(timer); timer = setInterval(() => draw(), 500); },
    close() { el.hidden = true; clearInterval(timer); },
    place(b) { const i = $('.mc-in'); Object.assign(i.style, { left: `${b.left}px`, top: `${b.top}px`, right: `${b.right}px`, bottom: `${b.bottom}px` }); },
    refresh: () => draw(true),
    el,
  };
  dotIcons(el);
  return api;
}
