// Last Man Standing: the Missions page (docs/lms/missions.md; picture: Phex's mock-up "Missions of today"). Left the daily sets, right the week's
// legend, then the missions for points, and what teammates called into this system. Upright one under the other.
//
//   const mv = createMissionsView({ before, missions, points, onGo, hint })
//     missions   missions-host.js      points()   your mission points now      onGo({ x, y })   look there: the page shuts
//   mv.open() / mv.close() / mv.isOpen / mv.refresh()
// A key with a price asks once more before it takes the points (choice).
import { REWARDS, TASKS, doneOf, tasksOf } from './missions.js';
import { TIERS, dear, titleOf } from './jobs.js';
import { prizeText } from './missions-host.js';
import { BACK } from './points.js';
import { MONSTERS } from './rules.js';
import { createWindow } from '../../ui/window.js';
import { countdown, inLang, t as txt } from '../../ui/text.js';

const ORDER = { elite: 0, simple: 1, hard: 2 }, SURE_MS = 4000, pic = (kind) => `url("${new URL(`./beast-pics/${kind}.webp`, import.meta.url).href}")`;
const CROWD = { simple: '', hard: txt('Better with 2'), elite: txt('For about 3 players'), legend: txt('For 5 players or more') };
export function createMissionsView({ before, missions, points, onGo = () => {}, hint = () => {}, doc = document }) {
  const win = createWindow({ id: 'missions', before, doc, html: `<div class="ms-in pt-panel">
  <div class="ms-top"><i class="ti" data-ic="mp"></i><b class="ms-title">Missions</b><span class="ms-mp" title="Mission points"><i class="ti" data-ic="mp"></i><b></b><small></small></span><button class="pt-key ms-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <div class="ms-b"><div class="ms-l"></div><div class="ms-r"></div></div>
</div>` });
  const { el, $, tag, icon, button } = win; let open = false, said = '', timer = 0, sure = null, sureAt = 0;
  const secs = (until) => (until - Date.now()) / 1000;
  const head = (ic, word, until) => { const h = tag('h4', 'ms-h'), left = until ? tag('small', 'ms-left') : null; h.append(icon(ic), tag('span', '', word)); if (left) { left.dataset.until = until; h.append(left); } return h; };
  const bar = (k) => { const b = tag('span', 'ms-bar'), i = tag('i', ''); i.style.width = `${Math.round(k * 100)}%`; b.append(i); return b; };
  function set(s, i, many) {
    const out = [head('time', many < 2 ? txt('Daily missions') : i ? txt('The new set') : txt('The older set'), s.until)];
    for (const q of tasksOf(s)) {
      const T = TASKS[q.id], r = tag('div', `ms-row${q.done ? ' done' : ''}`), g = tag('span', 'g'); r.dataset.task = q.id; g.append(tag('b', '', T.name(q.goal)));
      if (!q.done) g.append(q.goal > 1 ? bar(q.n / q.goal) : tag('small', '', T.about())); r.append(icon(T.icon), g, q.done ? icon('ok') : tag('span', 'n', `${q.n}/${q.goal}`)); out.push(r);
    }
    const gifts = tag('div', 'ms-gifts'), n = doneOf(s);
    for (const [k, r] of REWARDS.entries()) { const c = tag('span', `ms-gift${s.got > k ? ' done' : ''}`); c.append(icon(r.treasure ? 'treasure' : 'credit'), tag('b', '', `${Math.min(n, r.need)}/${r.need}`), tag('small', '', r.treasure ? txt('a treasure and {n} Dot Coins', { n: r.coins }) : txt('{n} Dot Coins', { n: r.coins }))); gifts.append(c); }
    out.push(gifts); return out;
  }
  function key(j, other) {
    if (j.done) return icon('ok');
    const cost = TIERS[j.tier].cost, pays = other || !j.paid, asks = pays && sure === j.id, here = j.here && !pays;
    const go = () => {
      if (here) { api.close(); onGo({ x: j.here.x, y: j.here.y }); return; }
      if (pays && points() < cost) { hint(dear(cost, points()), 3000); return; }
      if (pays && !asks) { sure = j.id; sureAt = Date.now(); fill(); return; }
      sure = null; const r = missions.ask(other ? 'join' : pays ? 'start' : 'call', j.id); if (!r.ok) hint(inLang(r.why), 3500); fill();
    };
    const word = here ? txt('Go') : asks ? (other ? txt('Pay in?') : txt('Call it?')) : pays ? String(cost) : Number.isInteger(j.at) ? txt('Bring it here') : txt('Call it');
    const b = button(`ms-key${asks || j.tier === 'elite' || j.tier === 'legend' ? ' main' : ''}`, here ? 'Go' : pays ? txt('{n} mission points', { n: cost }) : word, go);
    b.append(icon(here ? 'pin' : pays ? 'mp' : 'monster'), tag('span', '', word)); b.classList.toggle('short', pays && points() < cost); return b;
  }
  function card(j, other = null) {
    const r = tag('div', `ms-job ${j.tier}${j.done ? ' done' : ''}`), p = tag('span', 'ms-pic'), g = tag('span', 'g'), prize = tag('span', 'ms-prize'), life = other?.life ?? j.life; r.dataset.job = j.id; p.style.backgroundImage = pic(j.kind);
    const tier = TIERS[j.tier].name, about = [txt('{tier}: {name}, level {n}', { tier, name: inLang(MONSTERS[j.kind].name), n: j.lv }), other ? txt('called by {who}', { who: other.who }) : CROWD[j.tier]].filter(Boolean).join(' · ');
    g.append(tag('b', '', titleOf(j)), tag('small', '', about)); prize.append(icon(j.tier === 'legend' ? 'crown' : 'treasure'), tag('b', '', prizeText(j))); g.append(prize);
    if (!j.done && life < 1) { const b = bar(life); b.classList.add('life'); g.append(b, tag('small', '', j.tier === 'legend' ? txt('{n}% health left, it keeps its wounds', { n: Math.ceil(life * 100) }) : txt('{n}% health left', { n: Math.ceil(life * 100) }))); }
    r.append(p, g, key(other ? { ...j, here: other.here } : j, !!other)); return r;
  }
  function fill() {
    if (!open) return; if (sure && Date.now() - sureAt > SURE_MS) sure = null;
    const sets = missions.sets, jobs = missions.jobs, others = missions.others(), legends = jobs.filter((j) => j.tier === 'legend'), days = jobs.filter((j) => j.tier !== 'legend').sort((a, b) => a.until - b.until || ORDER[a.tier] - ORDER[b.tier]), top = $('.ms-b').scrollTop, tops = [$('.ms-l').scrollTop, $('.ms-r').scrollTop];
    $('.ms-mp b').textContent = points(); $('.ms-mp small').textContent = `/${BACK.full}`;
    $('.ms-l').replaceChildren(...sets.flatMap((s, i) => set(s, i, sets.length)));
    const right = []; if (others.length) right.push(head('team', txt('Called by your team')), ...others.map((o) => card(o.job, o)));
    for (const j of legends) right.push(head('crown', txt('Mission of the week'), j.until), card(j));
    let until = 0; for (const j of days) { if (j.until !== until) right.push(head('mp', txt('Missions for points'), (until = j.until))); right.push(card(j)); }
    right.push(tag('p', 'ms-note', txt('You pay once and can try as often as you like until the time is up. Friends help for free, or pay in for the same reward.')));
    $('.ms-r').replaceChildren(...right); win.icons(); times(); $('.ms-b').scrollTop = top; [$('.ms-l').scrollTop, $('.ms-r').scrollTop] = tops; said = missions.key() + sure;
  }
  const times = () => { for (const n of el.querySelectorAll('.ms-left')) { const s = Math.max(0, secs(Number(n.dataset.until))), h = Math.floor(s / 3600); n.textContent = h >= 48 ? txt('{d} d {h} h left', { d: Math.floor(h / 24), h: h % 24 }) : txt('{time} left', { time: countdown(s) }); } };
  const tick = () => { if (!open) return; if (sure && Date.now() - sureAt > SURE_MS) sure = null; if (missions.key() + sure !== said) fill(); else times(); timer = setTimeout(tick, 1000); };
  const api = {
    open() { open = true; sure = null; el.hidden = false; fill(); clearTimeout(timer); timer = setTimeout(tick, 1000); },
    close() { open = false; el.hidden = true; }, refresh: fill, el, get isOpen() { return open; },
  };
  $('.ms-close').addEventListener('click', () => api.close()); el.addEventListener('click', (e) => { if (e.target === el) api.close(); });
  doc.defaultView.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) api.close(); });
  return api;
}
