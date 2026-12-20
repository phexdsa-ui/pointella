// Last Man Standing: the Mercs page (docs/lms/mercs.md). Phex: "you call them for a mission, they leave after
// (or get destroyed) and are 10 minutes gone to recover", "you can send them home at any time". Opened from
// your frame's ring (the merc disc) in a chill world. A night page in the map's place, like the Wing page:
// your crews (up to 3) with rank, rent left and what each does now; a ready crew's five mission keys, a crew
// on a mission's Send home, Dismiss (tap twice).
//
//   const mv = createMercView({ before, game, me, targetFor, hint })
//     targetFor(mission) -> { target } | { why }: what a mission goes for, from where you are (ui.js)
//   mv.open() / mv.close() / mv.isOpen / mv.place(box) / mv.refresh()
import { MERC, MISSIONS, MISSION_NAMES, fmtLeft } from './mercs.js';
import { dotIcons } from './icons.js';

export const MISSION_ICON = Object.freeze({ hunt: 'target', guard: 'defend', escort: 'send', raid: 'alert', aid: 'help' });

export function createMercView({ before, game, me, targetFor, hint = () => {}, doc = document }) {
  const el = doc.createElement('div'); el.id = 'mercs'; el.hidden = true;
  el.innerHTML = `<div class="mc-in pt-panel">
  <div class="mc-top"><i class="ti" data-ic="merc"></i><b class="mc-name">Mercs</b><span class="mc-n"></span><button class="pt-key mc-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <div class="mc-rows"></div>
  <p class="mc-none" hidden><i class="ti big" data-ic="merc"></i><span>Rent crews at the Merc dock in the Aerie, up to ${MERC.crews}.</span></p>
  <p class="mc-why" aria-live="polite"></p>
</div>`;
  before.before(el);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  const $ = (s) => el.querySelector(s);
  const g = () => game(), pid = () => me();
  const key = (ic, title, fn, kind = '') => { const b = doc.createElement('button'); b.className = `pt-key ${kind}`; b.dataset.ic = ic; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); return b; };
  const why = (t) => { $('.mc-why').textContent = t || ''; };
  let armed = null;   // the crew whose Dismiss was tapped once
  $('.mc-close').addEventListener('click', () => api.close());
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
    const list = G.merc.crews[pid()] ?? [];
    const sig = JSON.stringify(list.map((c) => [c.id, G.merc.state(c), c.mission?.kind, Math.ceil(c.left / 60), Math.ceil(Math.max(0, c.breakUntil - G.T)), armed === c.id]));
    if (!force && sig === shown) return;
    shown = sig;
    $('.mc-n').textContent = `${list.length}/${MERC.crews}`;
    $('.mc-none').hidden = list.length > 0;
    $('.mc-rows').replaceChildren(...list.map((c) => {
      const st = G.merc.state(c), row = doc.createElement('div');
      row.className = `mc-row ${st}`; row.dataset.crew = String(c.id);
      const rk = MERC.ranks[c.rank];
      row.innerHTML = `<span class="mc-chev">${'<i></i>'.repeat(rk.chev)}</span><span class="nm"></span>
        <span class="mc-left" title="Rent left (play time)"><i class="ti" data-ic="time"></i>${fmtLeft(c.left)}</span>
        <span class="mc-st"></span><span class="mc-keys"></span>`;
      row.querySelector('.nm').textContent = `${c.name} · ${rk.name}`;
      const stEl = row.querySelector('.mc-st'), keys = row.querySelector('.mc-keys');
      if (st === 'mission') {
        stEl.innerHTML = `<i class="ti" data-ic="${MISSION_ICON[c.mission.kind]}"></i>${MISSION_NAMES[c.mission.kind]}`;
        keys.append(key('home', `Send ${c.name} home`, () => { const r = G.mercHome(pid(), c.id); why(r.ok ? '' : r.why); draw(true); }, 'mc-home'));
      } else if (st === 'break') {
        stEl.innerHTML = `<i class="ti" data-ic="wait"></i>back in ${fmtLeft(c.breakUntil - G.T)}`;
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
    open() { el.hidden = false; armed = null; why(''); draw(true); clearInterval(timer); timer = setInterval(() => draw(), 500); },
    close() { el.hidden = true; clearInterval(timer); },
    place(b) { const i = $('.mc-in'); Object.assign(i.style, { left: `${b.left}px`, top: `${b.top}px`, right: `${b.right}px`, bottom: `${b.bottom}px` }); },
    refresh: () => draw(true),
    el,
  };
  dotIcons(el);
  return api;
}
