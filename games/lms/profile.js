// Last Man Standing: your profile (docs/lms/profile.md), one page for who you are in Chill: your Wing's banner, level and power on the
// left (upright on top), and tabs: your gear and your crew (staff-view.js), badges, what your power is made of, your points.
//
//   const pf = createProfile({ before, state, onShow, onWing, ask })
//     state()    { name, pic (a CSS url), wing: { name, tag, crest, role } or null, level (levels.js levelNews), power (points.js powerOf), pts, deeds, show }
//     onShow(ids)  which badges others see       onWing()  a tap on the banner       ask()  it opens: what you built may be counted afresh
//     staff(kit, redraw, up)   makes the Gear and Crew tabs (staff-view.js); none: they are not there
//   pf.open(tab) / pf.close() / pf.isOpen / pf.tab / pf.show(tab) / pf.refresh()
//   badgeCanvas(id, deeds, size)   a badge: a hexagon of dots (lit: the way to the next level), its icon, its level as dots under it
import { BACK, BADGES, BADGE_IDS, SHOWN, badgeOf } from './points.js';
import { POINT_LOOK, fillOf } from './points-view.js';
import { dotRing } from './gauges.js';
import { crestCanvas, crestColour } from './crest.js';
import { BRAND } from '../../ui/brand.js';
import { drawIcon } from '../../ui/icons.js';
import { createWindow } from '../../ui/window.js';
import { countdown, num, t as txt } from '../../ui/text.js';

const C = BRAND.color, TAU = Math.PI * 2;
export const LEVEL_COL = Object.freeze([C['rim-strong'], C['ink-muted'], C['mood-mint'], C['mood-sky'], C['mood-lilac'], C['mood-amber']]);   // the ranks' colours (choice)
const ROLE = { founder: txt('Founder'), steward: txt('Steward'), member: txt('Member') };
export const TABS = Object.freeze([['gear', 'outfit', txt('Gear')], ['crew', 'people', txt('Crew')], ['badges', 'tester', txt('Badges')], ['power', 'power', txt('Power')], ['points', 'credit', txt('Points')]]);
const POWER_ROWS = [['ships', 'ships', txt('Your fleets'), txt('Every ship you have')], ['level', 'inside', txt('Ship level'), txt('200 a level')], ['built', 'built', txt('What you built'), txt('60 for each structure that stands')], ['gear', 'outfit', txt('Your gear'), txt('What is fitted, by its points and levels')]];

export function badgeCanvas(id, deeds, size, doc = document) {
  const cv = doc.createElement('canvas'), b = badgeOf(id, deeds), c = LEVEL_COL[b.level], k = 2 * size / 100; cv.className = 'pf-bdg'; cv.width = size * 2; cv.height = Math.round(size * 2.24); cv.style.width = `${size}px`; cv.style.height = `${size * 1.12}px`;
  const g = cv.getContext('2d'), P = [...Array(6)].map((_, i) => [50 + Math.cos(i * TAU / 6 - TAU / 4) * 43, 48 + Math.sin(i * TAU / 6 - TAU / 4) * 43]); g.scale(k, k);
  g.globalAlpha = b.level ? 0.22 : 0.1; g.fillStyle = c; g.beginPath(); for (const p of P) g.lineTo(...p); g.fill();
  const N = 36, on = Math.round(b.k * N);
  for (let i = 0; i < N; i++) { const a = P[Math.floor(i / 6)], e = P[(Math.floor(i / 6) + 1) % 6], u = (i % 6) / 6, lit = i < on; g.globalAlpha = lit ? 1 : 0.45; g.fillStyle = lit ? (b.level ? c : C['ink-muted']) : C['rim-strong']; g.beginPath(); g.arc(a[0] + (e[0] - a[0]) * u, a[1] + (e[1] - a[1]) * u, lit ? 3.1 : 2.1, 0, TAU); g.fill(); }
  g.globalAlpha = b.level ? 1 : 0.45; drawIcon(g, BADGES[id].icon, 50, 48, size < 40 ? 52 : 48, 0); g.globalAlpha = 1;
  BADGES[id].steps.forEach((_, i, S) => { g.fillStyle = i < b.level ? c : C['rim-strong']; g.beginPath(); g.arc(50 + (i - (S.length - 1) / 2) * 13, 104, i < b.level ? 4.6 : 3.6, 0, TAU); g.fill(); });
  return cv;
}

export function createProfile({ before, state, onShow = () => {}, onWing = () => {}, ask = () => {}, staff = null, doc = document }) {
  const win = createWindow({ id: 'profile', before, doc, html: `<div class="pf-in pt-panel">
  <div class="pf-top"><i class="ti" data-ic="me"></i><b class="pf-title">Profile</b><button class="pt-key pf-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <div class="pf-b"><div class="pf-me"></div><div class="pf-rt"><nav class="pt-tabs pf-tabs" role="tablist" aria-label="Profile"></nav><div class="pf-c" role="tabpanel"></div></div></div>
</div>` });
  const { el, $, tag, wordKey, icon } = win, tabs = new Map();
  let open = false, tab = 'badges', picked = null, timer = 0, said = '';
  const up = () => doc.defaultView.innerHeight > doc.defaultView.innerWidth, sv = staff?.(win, () => open && fill(), up) ?? null;
  for (const [id, ic, name] of TABS) { if (!sv && (id === 'gear' || id === 'crew')) continue; const b = tag('button', 'pt-tab'); b.type = 'button'; b.dataset.tab = id; b.dataset.ic = ic; b.title = name; b.setAttribute('role', 'tab'); b.append(tag('span', '', name)); b.addEventListener('click', () => { if (tab === id) sv?.home(id); show(id); }); tabs.set(id, b); $('.pf-tabs').append(b); }
  function me(s) {
    const head = tag('div', 'pf-hd'), pic = tag('span', 'pf-pic'), box = $('.pf-me'), lv = tag('div', 'pf-lv'); pic.style.backgroundImage = s.pic; head.append(pic, tag('b', 'pf-name', s.name));
    const out = [head];
    if (s.wing) {   // Phex: "the wing icon and name need to be prominent in the profile"
      const w = tag('button', 'pf-wing'), t = tag('span', 'g'); w.type = 'button'; w.style.setProperty('--w', crestColour(s.wing.crest.a)); t.append(tag('b', '', s.wing.name), tag('small', '', [s.wing.tag, ROLE[s.wing.role]].filter(Boolean).join(' · ')));
      w.append(crestCanvas(s.wing.crest, up() && doc.defaultView.innerHeight > 720 ? 64 : 46), t); w.addEventListener('click', () => { api.close(); onWing(); }); out.push(w);
    }
    const n = s.level, cell = (name, ic, v, more, k) => { const d = tag('div', 'pf-cell'), b = tag('b', ''); b.append(icon(ic), tag('span', '', v)); d.append(tag('small', '', name), b); if (k != null) { const bar = tag('span', 'pf-bar'), i = tag('i', ''); i.style.width = `${Math.round(k * 100)}%`; bar.append(i); d.append(bar); } d.append(tag('small', 'more', more)); return d; };
    lv.append(cell(txt('Ship level'), 'inside', String(n.level), n.next == null ? txt('The highest level') : txt('{n} to go', { n: num(n.next - n.xp) }), n.k), cell(txt('Power'), 'power', num(s.power.total), ''));
    out.push(lv);
    const sh = tag('div', 'pf-sh'), r = tag('div', 'r'); for (const id of s.show) r.append(badgeCanvas(id, s.deeds, up() ? 46 : 40, doc));
    sh.append(tag('small', '', s.show.length ? txt('Badges others see') : txt('Pick up to {n} badges for others to see', { n: SHOWN })), r); out.push(sh);
    box.replaceChildren(...out);
  }
  const line = (ic, name, more, v, col) => { const d = tag('div', 'pf-row'), g = tag('span', 'g'), n = tag('span', 'n', v); g.append(tag('b', '', name), tag('small', '', more)); if (col) n.style.color = col; d.append(ic, g, n); return d; };
  function badges(s) {
    picked ??= [...BADGE_IDS].sort((a, b) => badgeOf(b, s.deeds).level - badgeOf(a, s.deeds).level || badgeOf(b, s.deeds).k - badgeOf(a, s.deeds).k)[0];   // the best one first
    const grid = tag('div', 'pf-bgs'), det = tag('div', 'pf-det'), b = badgeOf(picked, s.deeds), t = tag('span', 'g'), on = s.show.includes(picked);
    for (const id of BADGE_IDS) { const q = tag('button', 'pf-bd'), lv = badgeOf(id, s.deeds).level; q.type = 'button'; q.dataset.id = id; q.classList.toggle('on', id === picked); q.classList.toggle('no', !lv); q.classList.toggle('shown', s.show.includes(id)); q.setAttribute('aria-pressed', String(id === picked)); q.append(badgeCanvas(id, s.deeds, 50, doc), tag('span', '', BADGES[id].name)); q.addEventListener('click', () => { picked = id; fill(); }); grid.append(q); }
    t.append(tag('b', 't', b.level ? txt('{name}, level {level}', { name: BADGES[picked].name, level: b.level }) : BADGES[picked].name), tag('small', '', `${BADGES[picked].about}: ${b.next === null ? num(b.n) : txt('{n} of {next}', { n: num(b.n), next: num(b.next) })}`));
    det.append(badgeCanvas(picked, s.deeds, 50, doc), t);
    if (b.level) { const full = !on && s.show.length >= SHOWN, k = wordKey(on ? 'ok' : 'watch', on ? txt('Shown') : txt('Show'), full ? txt('Three are shown: take one away first') : txt('Others see it beside your name'), () => { onShow(on ? s.show.filter((x) => x !== picked) : [...s.show, picked]); fill(); }, on ? 'on' : 'main'); k.disabled = full; det.append(k); }
    return [grid, det];
  }
  const rows = { gear: () => sv.gear(), crew: () => sv.crew(), badges,
    power: (s) => [...POWER_ROWS.map(([k, ic, name, more]) => line(icon(ic), name, more, num(s.power[k]))), Object.assign(line(icon('power'), txt('Power'), txt('One number to compare before a fight'), num(s.power.total), C['mood-amber']), { className: 'pf-row sum' })],
    points: (s) => Object.entries(POINT_LOOK).map(([k, L]) => {
      const r = tag('span', 'pf-ring'), timed = k === 'mp' || k === 'ep', d = line(r, L.name, L.from, num(s.pts[k]), L.col), n = d.querySelector('.n'); r.append(tag('canvas', ''), icon(L.icon)); d.dataset.k = k;
      if (timed) n.append(tag('span', 'of', ` / ${BACK.full}`), tag('small', '', s.pts[k] >= BACK.full ? txt('Full') : txt('+1 in {time}', { time: countdown(Math.ceil(s.pts[`${k}In`])) })));
      return d; }) };
  function fill() {
    const s = state(), own = sv?.side(tab), news = sv?.news(s.staff) ?? {}; if (own) $('.pf-me').replaceChildren(...own); else me(s); $('.pf-me').dataset.own = own ? tab : ''; for (const id of ['gear', 'crew']) tabs.get(id)?.classList.toggle('new', !!news[id]); for (const [id, b] of tabs) { b.classList.toggle('on', id === tab); b.setAttribute('aria-selected', String(id === tab)); }
    const c = $('.pf-c'), roll = '.pf-bgs, .sf-roll, .sf-places, .sf-list, .sf-trees', top = c.dataset.tab === tab ? c.querySelector(roll)?.scrollTop ?? 0 : 0; c.dataset.tab = tab; $('.pf-b').dataset.tab = tab; c.replaceChildren(...rows[tab](s)); const list = c.querySelector(roll); if (list) list.scrollTop = top;
    win.icons(); for (const r of c.querySelectorAll('.pf-row[data-k]')) dotRing(r.querySelector('canvas'), fillOf(r.dataset.k, s.pts), POINT_LOOK[r.dataset.k].col, 24);
    said = key(s);
  }
  // what would look different now: so nothing is rebuilt under a finger for nothing
  const key = (s) => JSON.stringify([s.name, s.pic.length, s.wing, s.level.level, Math.floor(s.level.k * 100), s.power, s.show, sv?.key(tab), tab === 'points' ? [s.pts, Math.ceil(s.pts.mpIn), Math.ceil(s.pts.epIn)].map((x) => (typeof x === 'object' ? [x.coins, x.mp, x.ep, x.tp] : x)) : 0, tab === 'badges' ? s.deeds : 0]);
  function show(t) { if (tabs.has(t)) tab = t; fill(); }
  const tick = () => { if (!open) return; if (key(state()) !== said) fill(); timer = setTimeout(tick, 1000); };
  $('.pf-close').addEventListener('click', () => api.close());
  el.addEventListener('click', (e) => { if (e.target === el) api.close(); });
  doc.defaultView.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { if (sv?.back(tab)) fill(); else api.close(); } });
  doc.defaultView.addEventListener('resize', () => open && fill());
  const api = {
    open(t = tab) { open = true; el.hidden = false; ask(); show(t); clearTimeout(timer); timer = setTimeout(tick, 1000); },
    close() { open = false; el.hidden = true; clearTimeout(timer); sv?.home('gear'); sv?.home('crew'); },
    refresh() { if (open) fill(); },
    get isOpen() { return open; }, get tab() { return tab; }, get picked() { return picked; }, show, el, staff: sv,
  };
  return api;
}
