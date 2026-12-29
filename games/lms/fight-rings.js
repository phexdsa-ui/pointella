// Last Man Standing: the rings over a fight in 3D (fight-page.js, docs/lms/battles.md "The rings at the top"; Phex, 2026-12-27, on the bar
// and the column of fleets: "the information feels redundant to the top bar. so replacing that one would be interesting. and it would work
// ingame and in sim", then "more info like wards/lances/darts left": B2). One for each side: its ships' picture in a ring, on it how many
// ships still fight, under it how many of them are Darts, Lances and Wards. Ships, not fleets (Phex, 2026-12-27: "the counters seem to
// update strange"): in a big battle all fleets come level, so they stood at 300 while the ring went down, then fell all at once.
//
//   const r = createFightRings({ fleetOf })     r.el: goes into the page; fleetOf(pid): the ships a player flies (fleets.js)
//     r.reset()                    another fight
//     r.see(g, fight)              often: who is in it, and who was and has left
//     r.paint(g, fight, first)     draws them, the side of team `first` in front
//     r.plus(team, n)              n ships more have come: +n fades under its ring; see() calls it for who joins the running fight
//     r.rows                       what they show: [{ team, fight, back, lost: parts of the ring, n: fleets, ships, types: { dart, lance, ward }: ships }]   (tests)
// The ring: bright the ships that fight, dim those of fleets that have left, dark the lost ones, of all that came. A monster's ring is its
// health, a besieged side's that of the station: that is what decides there. No rule of its own, and no drawing but the DOM.
import { RULES, TEAMS, TYPES, TYPE_IDS } from './rules.js';
import { FLEETS, fleetOk, fleetPicture, TEAM_FLEETS } from './fleets.js';
import { sidesOf } from './fights.js';
import { dotIcon } from '../../ui/icons.js';
import { MONSTER_COLOUR } from './monsters.js';
import { num, short, t as txt, tn as txn } from '../../ui/text.js';

export function createFightRings({ fleetOf, doc = document }) {
  const el = doc.createElement('div'); el.className = 'fp-rings';
  let came = new Map(), rows = [], begun = false;   // came: fleet id -> { team, owner, type, all: ships it came with, left: ships when last seen, in }
  function see(g, fight) {
    const now = new Set(), more = new Map(), joined = (f, n) => { if (begun && n > 0) more.set(g.P(f.owner).team, (more.get(g.P(f.owner).team) ?? 0) + n); }; for (const f of fight.quiet ? fight.foes : fight.units) {
      now.add(f.id); const q = came.get(f.id); if (!q) { came.set(f.id, { team: g.P(f.owner).team, owner: f.owner, type: f.type, all: f.ships, left: f.ships, in: true }); joined(f, f.ships); continue; }
      if (!q.in) { joined(f, f.ships); q.all += Math.max(0, f.ships - q.left); q.in = true; } q.left = f.ships; q.all = Math.max(q.all, f.ships);   // back again, with new ships
    }
    for (const [id, q] of came) if (q.in && !now.has(id)) { q.in = false; if ((g.F(id)?.ships ?? 0) <= 0) q.left = 0; }
    begun = true; for (const [team, n] of more) plus(team, n);
  }
  // Who joins (Phex, 2026-12-28, on a line of text for it: "the join text is annoying", then "joins could be simple fading +numbers beneath
  // the top signs"). More of them before it has faded: one number for all
  function plus(team, n) {
    const s = [...el.children].find((q) => Number(q.dataset.team) === team); if (!s || !(n > 0)) return; const old = s.querySelector('.plus'), e = doc.createElement('em'); e.className = 'plus';
    e.dataset.n = n + Number(old?.dataset.n ?? 0); e.textContent = `+${num(Number(e.dataset.n))}`; e.setAttribute('aria-hidden', 'true'); old?.remove(); s.append(e); e.addEventListener('animationend', () => e.remove());
  }
  function rowsOf(g, fight, first) {
    const by = new Map(sidesOf(g, fight).map((s) => [s.team, { team: s.team, k: s.k, fight: 0, back: 0, lost: 0, n: 0, ships: 0, all: 0, owner: null, types: Object.fromEntries(TYPE_IDS.map((t) => [t, 0])) }]));
    for (const q of came.values()) {
      if (!by.has(q.team)) by.set(q.team, { team: q.team, fight: 0, back: 0, lost: 0, n: 0, ships: 0, all: 0, owner: null, types: Object.fromEntries(TYPE_IDS.map((t) => [t, 0])) });   // all of them have left
      const r = by.get(q.team); r.all += q.all; r.owner ??= q.owner; if (q.in) { r.fight += q.left; r.ships += q.left; r.n++; r.types[q.type] += q.left; } else r.back += q.left;
    }
    for (const r of by.values()) {
      if (r.team < 0) { r.fight = r.k; r.back = 0; r.lost = 1 - r.k; r.share = true; continue; }
      if (fight.ms && !fight.ms.defeated && fight.ms.team === r.team) { r.fight = Math.max(0, Math.min(1, fight.ms.hull / RULES.hull)); r.back = 0; r.lost = 1 - r.fight; r.share = true; r.owner = fight.ms.id; continue; }
      const all = Math.max(1, r.all); r.lost = Math.max(0, 1 - (r.fight + r.back) / all); r.fight /= all; r.back /= all;
    }
    return [...by.values()].sort((a, b) => (b.team === first) - (a.team === first) || (b.team >= 0) - (a.team >= 0) || a.team - b.team);
  }
  const make = () => {
    const s = doc.createElement('div'); s.className = 'fp-ring'; s.innerHTML = '<div class="d"><img alt=""><i class="m"></i><b></b></div><div class="ty"></div>';
    for (const t of TYPE_IDS) { const e = doc.createElement('span'), i = doc.createElement('i'); e.dataset.t = t; dotIcon(i, t); i.className = 'ti'; e.append(i, doc.createElement('small')); s.children[1].append(e); } return s;
  };
  function paint(g, fight, first) {
    rows = rowsOf(g, fight, first); while (el.children.length > rows.length) el.lastChild.remove(); while (el.children.length < rows.length) el.append(make());
    el.style.setProperty('--n', rows.length);
    rows.forEach((r, i) => {
      const s = el.children[i], d = s.firstChild, img = d.firstChild, put = (e, text) => { if (e.textContent !== text) e.textContent = text; }, beast = r.team < 0, set = (k, v) => { if (s.style.getPropertyValue(k) !== v) s.style.setProperty(k, v); };
      set('--c', beast ? MONSTER_COLOUR[fight.m.kind] : TEAMS[r.team].color); set('--p', `${(r.fight * 100).toFixed(1)}%`); set('--q', `${((r.fight + r.back) * 100).toFixed(1)}%`);
      s.dataset.team = r.team; s.classList.toggle('gone', !beast && !r.n && !r.share); img.hidden = beast; d.children[1].hidden = !beast; s.children[1].hidden = beast;
      if (beast) dotIcon(d.children[1], 'monster');
      else { const id = r.owner == null ? null : fleetOf(r.owner), ships = fleetOk(r.team, id) ? id : TEAM_FLEETS[r.team][0], src = new URL(`./factions/${fleetPicture(r.team, ships)}`, import.meta.url).href; if (img.src !== src) img.src = src; img.title = FLEETS[ships].name; }
      put(d.lastChild, r.share ? `${Math.ceil(r.fight * 100)}%` : num(r.ships));
      for (const e of s.children[1].children) { const n = r.types[e.dataset.t]; put(e.lastChild, short(n, { fine: 9.95 })); e.classList.toggle('none', !n); }
      const what = beast ? txt('{fight}% health', { fight: Math.ceil(r.fight * 100) }) : txn(r.n, '{name}: {more}{ships} ships in {n} fleet fighting: {list}', '{name}: {more}{ships} ships in {n} fleets fighting: {list}', { name: TEAMS[r.team].name, more: r.share ? txt('station {fight}%, ', { fight: Math.ceil(r.fight * 100) }) : '', ships: r.ships, list: TYPE_IDS.map((t) => `${r.types[t]} ${TYPES[t].name}`).join(', ') });
      if (s.title !== what) { s.title = what; s.setAttribute('role', 'img'); s.setAttribute('aria-label', what); }
    });
  }
  return { el, see, paint, plus, reset() { came = new Map(); rows = []; begun = false; el.replaceChildren(); }, get rows() { return rows; } };
}
