// The battle simulator's page (games/battle-sim.html, docs/lms/battles.md; Phex, 2026-12-25: "i need a battle simulator in the
// aerie. duel to massbattle"): set two sides up, then watch the fight in 3D. Links: ?in=lms (from the Aerie: Close sends
// { sim: 'leave' }), ?team=0..3 &ships=<fleet> (yours), ?seed=, ?test (window.__sim, and the clock waits for it).
import { FLAGS, RULES, TEAMS, TYPE_IDS, TYPES } from '../lms/rules.js';
import { FLEETS, TEAM_FLEETS, fleetPicture } from '../lms/fleets.js';
import { dotIcon, dotIcons } from '../lms/icons.js';
import { discLabel } from '../lms/hud.js';
import { loadShipArt, shipArt } from '../lms/ship-art.js';
import { createFightPage } from '../lms/fight-page.js';
import { clean, count, createBattle, FLAG_CHOICES, HP, MAX_FLEETS, MIXES, mixed, SIZES } from './battle.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), TEST = q.has('test'), KEEP = 'lms.sim', STEP = 0.05;
const ALL = TEAMS.flatMap((_, team) => TEAM_FLEETS[team].map((ships) => ({ team, ships })));
const FIRST = [{ team: 0, ships: 'gravity', flag: 'mix', n: SIZES[1].n }, { team: 2, ships: 'dice', flag: 'mix', n: SIZES[1].n }];

let sides = FIRST;
try { const had = JSON.parse(localStorage.getItem(KEEP)); if (Array.isArray(had) && had.length === 2) sides = had; } catch { /* none, or a broken one */ }
if (q.has('team')) sides = [{ ...sides[0], team: Number(q.get('team')), ships: q.get('ships') }, sides[1]];
sides = sides.map((s, i) => clean(s, FIRST[i]));
if (sides[0].team === sides[1].team) sides[1] = clean({ ...sides[1], team: (sides[0].team + 2) % 4, ships: null }, FIRST[1]);
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(sides)); } catch { /* private mode */ } };

// ---------- setting up: presets, the two sides facing each other, and the one you tapped below them ----------
const HP_KEEP = 'lms.sim.hp';
let at = 0, hp = 10; try { const had = Number(localStorage.getItem(HP_KEEP)); if (HP.includes(had)) hp = had; } catch { /* private mode */ }
const sizeOf = () => SIZES.find((z) => sides.every((s) => count(s) === count(z)))?.id ?? null;
const mixOf = (s) => MIXES.find((m) => { const want = mixed(count(s), m); return TYPE_IDS.every((t) => want[t] === s.n[t]); })?.id ?? null;
const pictureOf = (team, ships) => new URL(`../lms/factions/${fleetPicture(team, ships)}`, import.meta.url).href;
function button(cls, html, run, title = '') { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; if (title) { b.title = title; b.setAttribute('aria-label', title); } b.addEventListener('click', () => { run(b); paint(); }); return b; }
const lit = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };

for (const z of SIZES) { const b = button('preset', `<b>${count(z)} v ${count(z)}</b><span>${z.name}</span>`, () => { for (const s of sides) s.n = mixed(count(z), MIXES.find((m) => m.id === mixOf(s)) ?? MIXES[0]); }, `${z.name}: ${count(z)} fleet${count(z) > 1 ? 's' : ''} a side`); b.dataset.size = z.id; $('sizes').append(b); }
sides.forEach((_, i) => { const b = button('card', `<span class="who">${i ? 'Rival' : 'You'}</span><img alt=""><span class="name"></span><span class="sum"></span>`, () => { at = i; toFaction(); }); b.dataset.side = i; $('sides').append(b); });
$('sides').children[0].after(Object.assign(document.createElement('i'), { className: 'ti vs' })); dotIcon($('sides').children[1], 'attack');

// the factions, a strip to scroll; one in the other side's colour: that side takes yours in exchange
for (const a of ALL) {
  const b = button('fac', `<img alt="" src="${pictureOf(a.team, a.ships)}"><span>${FLEETS[a.ships].name}</span>`, () => { const o = sides[1 - at], was = { team: sides[at].team, ships: sides[at].ships }; if (o.team === a.team) Object.assign(o, was); Object.assign(sides[at], a); toFaction(true); }, `${FLEETS[a.ships].name}, ${TEAMS[a.team].name}`);
  b.style.setProperty('--c', TEAMS[a.team].color); b.dataset.team = a.team; b.dataset.ships = a.ships; $('facs').append(b);
}
function toFaction(smooth = false) { const b = $('facs').querySelector(`[data-team="${sides[at].team}"][data-ships="${sides[at].ships}"]`), box = $('facs'); box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' }); }

for (const t of TYPE_IDS) {
  const row = document.createElement('div'); row.className = 'row'; row.dataset.type = t; row.innerHTML = `<span class="kind"><i class="ti" data-ic="${t}"></i><span>${TYPES[t].name}</span></span><span class="stp"></span>`;
  const step = (d) => { const s = sides[at], n = s.n[t] + d; s.n[t] = Math.max(count(s) === s.n[t] ? 1 : 0, Math.min(s.n[t] + MAX_FLEETS - count(s), n)); };
  const box = row.querySelector('.stp'); for (const d of [-10, -1, 0, 1, 10]) box.append(d ? button(`by${d}`, `${d < 0 ? '−' : '+'}${Math.abs(d)}`, () => step(d), `${Math.abs(d)} ${d < 0 ? 'fewer' : 'more'}: ${TYPES[t].name}`) : Object.assign(document.createElement('b'), { className: 'n' }));
  $('rows').append(row);
}
for (const m of MIXES) { const b = button('chip', `<i class="ti" data-ic="${m.icon}"></i>${m.name}`, () => { sides[at].n = mixed(count(sides[at]), m); }, `All fleets: ${m.name}`); b.dataset.mix = m.id; $('mixes').append(b); }
for (const f of FLAG_CHOICES) { const b = button('chip', `<i class="ti" data-ic="${f === 'mix' ? 'modifier' : f}"></i>${f === 'mix' ? 'All five' : FLAGS[f].name}`, () => { sides[at].flag = f; }, f === 'mix' ? 'Each fleet another flagship' : FLAGS[f].about); b.dataset.flag = f; $('flags').append(b); }
for (const k of HP) { const b = button('chip', `${k}x`, () => { hp = k; try { localStorage.setItem(HP_KEEP, k); } catch { /* private mode */ } }, `Every ship takes ${k === 1 ? 'as much as in the game' : `${k} times as much`}`); b.dataset.hp = k; $('hps').append(b); }

function paint() {
  sides = sides.map((s, i) => clean(s, FIRST[i])); keep(); const size = sizeOf(), me = sides[at], n = count(me), mix = mixOf(me);
  for (const b of $('sizes').children) lit(b, b.dataset.size === size);
  for (const b of $('sides').querySelectorAll('.card')) {
    const i = Number(b.dataset.side), s = sides[i], src = pictureOf(s.team, s.ships), img = b.querySelector('img'), k = count(s);
    b.style.setProperty('--c', TEAMS[s.team].color); if (img.src !== src) img.src = src; b.querySelector('.name').textContent = FLEETS[s.ships].name; b.querySelector('.sum').textContent = `${k} fleet${k > 1 ? 's' : ''}, ${k * RULES.cap} ships`; lit(b, i === at);
  }
  $('edit').style.setProperty('--c', TEAMS[me.team].color); $('edit').dataset.side = at;
  for (const b of $('facs').children) lit(b, Number(b.dataset.team) === me.team && b.dataset.ships === me.ships);
  for (const r of $('rows').children) { const v = me.n[r.dataset.type]; r.querySelector('.n').textContent = v; r.classList.toggle('none', !v); for (const c of ['by-10', 'by-1']) r.querySelector(`.${c}`).disabled = v < 1 || (v === n && v < 2); for (const c of ['by1', 'by10']) r.querySelector(`.${c}`).disabled = n >= MAX_FLEETS; }
  for (const b of $('mixes').children) lit(b, b.dataset.mix === mix); for (const b of $('flags').children) lit(b, b.dataset.flag === me.flag); for (const b of $('hps').children) lit(b, Number(b.dataset.hp) === hp);
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
$('chance').addEventListener('click', () => {   // as many fleets as you, all else by chance
  const n = { dart: 0, lance: 0, ward: 0 }; for (let k = count(sides[0]); k > 0; k--) n[pick(TYPE_IDS)]++;
  sides[1] = { ...pick(ALL.filter((a) => a.team !== sides[0].team)), flag: pick(FLAG_CHOICES), n }; paint(); toFaction(true);
});
$('swap').addEventListener('click', () => { sides.reverse(); paint(); toFaction(true); });
$('leave').hidden = !q.has('in'); $('leave').addEventListener('click', () => parent.postMessage({ sim: 'leave' }, location.origin));
for (const [id, word] of [['chance', 'Random rival'], ['fightKey', 'Fight'], ['swap', 'Swap']]) discLabel($(id), word);
dotIcons(document.body); paint(); toFaction(); addEventListener('resize', () => toFaction());

// ---------- the fight ----------
let b = null, seed = Number(q.get('seed')) || 1 + Math.floor(Math.random() * 1e6), pace = 1, bank = 0, hintT = 0;
const hint = (text, ms = 2200) => { $('hintLine').textContent = text; $('hintLine').hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { $('hintLine').hidden = true; }, ms); };
const ring = document.createElement('div'); ring.hidden = true;
const fp = createFightPage({
  before: $('after'), ring, hint, game: () => b.g, me: () => 0, picked: () => [], name: (pid) => b.g.P(pid).name, title: 'Battle simulator',
  fleetOf: (pid) => b.sides.find((s) => s.team === b.g.P(pid).team).ships, fleets: () => b.fleets[0].slice(0, 5),
  summary: (team) => { const i = b.sides.findIndex((s) => s.team === team); return i < 0 ? '' : `${b.left(i)} of ${b.of(i)} ships left`; },
  keys: [
    { id: 'setup', icon: 'setup', label: 'Setup', title: 'Change the sides', run: () => fp.leave() },
    { id: 'slow', icon: 'slow', label: 'Slow', title: 'At half the speed; off: as fast as in the game', when: 'fight', run: (k) => { pace = pace === 1 ? 0.5 : 1; k.classList.toggle('lit', pace < 1); } },
    { id: 'again', icon: 'reset', label: 'Again', title: 'The same sides once more', main: true, run: () => start() },
  ],
  onLeave: () => { $('setup').hidden = false; },
});
async function start() {
  $('fightKey').disabled = true;
  await loadShipArt(); await shipArt.all; $('fightKey').disabled = false;
  b = createBattle(sides.map((s) => ({ ...s, n: { ...s.n } })), seed++, hp); bank = 0; $('setup').hidden = true; await fp.view(b.key);
}
$('fightKey').addEventListener('click', () => start());
let last = 0;
function tick(now) {
  requestAnimationFrame(tick); const gap = now - last, dt = Math.min(0.1, gap / 1000) * pace; last = now; if (!fp.isOpen) return;
  const ready = fp.f3 && !fp.el.querySelector('.fp-wait').textContent && fp.f3.state.k > 0.7;
  if (ready && !(TEST && window.__sim.hold)) for (bank += dt; bank >= STEP; bank -= STEP) b.step(STEP);   // it starts when the camera is there
  fp.frame(dt, b.g.events.splice(0), gap);
}
requestAnimationFrame(tick);
if (TEST) window.__sim = { fp, start, paint, hold: false, get b() { return b; }, get sides() { return sides; }, get pace() { return pace; }, get hp() { return hp; }, get at() { return at; } };
