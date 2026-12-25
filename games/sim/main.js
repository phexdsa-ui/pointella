// The battle simulator's page (games/battle-sim.html, docs/lms/battles.md; Phex, 2026-12-25: "i need a battle simulator in the
// aerie. duel to massbattle"): set two sides up, then watch the fight in 3D. Links: ?in=lms (from the Aerie: Close sends
// { sim: 'leave' }), ?team=0..3 &ships=<fleet> (yours), ?seed=, ?test (window.__sim, and the clock waits for it).
import { FLAGS, RULES, TEAMS, TYPE_IDS, TYPES } from '../lms/rules.js';
import { FLEETS, TEAM_FLEETS, fleetPicture } from '../lms/fleets.js';
import { dotIcon, dotIcons } from '../lms/icons.js';
import { discLabel } from '../lms/hud.js';
import { loadShipArt, shipArt } from '../lms/ship-art.js';
import { createFightPage } from '../lms/fight-page.js';
import { clean, count, createBattle, FLAG_CHOICES, MAX_FLEETS, SIZES } from './battle.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), TEST = q.has('test'), KEEP = 'lms.sim', STEP = 0.05;
const ALL = TEAMS.flatMap((_, team) => TEAM_FLEETS[team].map((ships) => ({ team, ships })));
const FIRST = [{ team: 0, ships: 'gravity', flag: 'mix', n: SIZES[1].n }, { team: 2, ships: 'dice', flag: 'mix', n: SIZES[1].n }];

let sides = FIRST;
try { const had = JSON.parse(localStorage.getItem(KEEP)); if (Array.isArray(had) && had.length === 2) sides = had; } catch { /* none, or a broken one */ }
if (q.has('team')) sides = [{ ...sides[0], team: Number(q.get('team')), ships: q.get('ships') }, sides[1]];
sides = sides.map((s, i) => clean(s, FIRST[i]));
if (sides[0].team === sides[1].team) sides[1] = clean({ ...sides[1], team: (sides[0].team + 2) % 4, ships: null }, FIRST[1]);
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(sides)); } catch { /* private mode */ } };

// ---------- setting up ----------
const sizeOf = () => SIZES.find((z) => sides.every((s) => count(s) === count(z)))?.id ?? null;
for (const z of SIZES) { const b = document.createElement('button'); b.dataset.size = z.id; b.textContent = z.name; b.title = `${count(z)} fleet${count(z) > 1 ? 's' : ''} a side`; b.addEventListener('click', () => { for (const s of sides) s.n = { ...z.n }; paint(); }); $('sizes').append(b); }
sides.forEach((_, i) => {
  const el = document.createElement('section'); el.className = 'side'; el.dataset.side = i;
  el.innerHTML = `<b class="who">${i ? 'Rival' : 'You'}</b><div class="pic"><img alt=""><button class="prev" data-ic="back" title="Other ships" aria-label="Other ships, back"></button><button class="next" data-ic="next" title="Other ships" aria-label="Other ships, next"></button></div><span class="name"></span>
  ${TYPE_IDS.map((t) => `<div class="step" data-type="${t}"><button class="pt-disc less" title="Fewer ${TYPES[t].name}" aria-label="Fewer ${TYPES[t].name}" data-ic="lower"></button><span class="v" title="${TYPES[t].name}"><i class="ti" data-ic="${t}"></i><span class="n"></span></span><button class="pt-disc plus" title="More ${TYPES[t].name}" aria-label="More ${TYPES[t].name}" data-ic="raise"></button></div>`).join('')}
  <button class="flagk"><i class="ti"></i><span></span></button><span class="sum"></span>`;
  const turn = (d) => { let k = ALL.findIndex((a) => a.team === sides[i].team && a.ships === sides[i].ships); do k = (k + d + ALL.length) % ALL.length; while (ALL[k].team === sides[1 - i].team); Object.assign(sides[i], ALL[k]); paint(); };
  el.querySelector('.prev').addEventListener('click', () => turn(-1)); el.querySelector('.next').addEventListener('click', () => turn(1));
  for (const st of el.querySelectorAll('.step')) for (const [c, d] of [['less', -1], ['plus', 1]]) st.querySelector(`.${c}`).addEventListener('click', () => { sides[i].n[st.dataset.type] += d; paint(); });
  el.querySelector('.flagk').addEventListener('click', () => { sides[i].flag = FLAG_CHOICES[(FLAG_CHOICES.indexOf(sides[i].flag) + 1) % FLAG_CHOICES.length]; paint(); });
  $('sides').append(el);
});
function paint() {
  sides = sides.map((s, i) => clean(s, FIRST[i])); keep(); const size = sizeOf();
  for (const b of $('sizes').children) { b.classList.toggle('on', b.dataset.size === size); b.setAttribute('aria-pressed', b.dataset.size === size); }
  sides.forEach((s, i) => {
    const el = $('sides').children[i], n = count(s), src = new URL(`../lms/factions/${fleetPicture(s.team, s.ships)}`, import.meta.url).href, img = el.querySelector('img');
    el.style.setProperty('--c', TEAMS[s.team].color); if (img.src !== src) img.src = src; el.querySelector('.name').textContent = FLEETS[s.ships].name;
    for (const st of el.querySelectorAll('.step')) { const v = s.n[st.dataset.type]; st.querySelector('.n').textContent = v; st.querySelector('.less').disabled = v < 1 || n < 2; st.querySelector('.plus').disabled = n >= MAX_FLEETS; }
    const f = el.querySelector('.flagk'); dotIcon(f.querySelector('.ti'), s.flag === 'mix' ? 'modifier' : s.flag); f.querySelector('span').textContent = s.flag === 'mix' ? 'All flagships' : FLAGS[s.flag].name; f.title = s.flag === 'mix' ? 'Each fleet another flagship' : FLAGS[s.flag].about;
    el.querySelector('.sum').textContent = `${n} fleet${n > 1 ? 's' : ''}, ${n * RULES.cap} ships`;
  });
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
$('chance').addEventListener('click', () => {   // as many fleets as you, all else by chance
  const n = { dart: 0, lance: 0, ward: 0 }; for (let k = count(sides[0]); k > 0; k--) n[pick(TYPE_IDS)]++;
  sides[1] = { ...pick(ALL.filter((a) => a.team !== sides[0].team)), flag: pick(FLAG_CHOICES), n }; paint();
});
$('swap').addEventListener('click', () => { sides.reverse(); paint(); });
$('leave').hidden = !q.has('in'); $('leave').addEventListener('click', () => parent.postMessage({ sim: 'leave' }, location.origin));
for (const [id, word] of [['chance', 'Random rival'], ['fightKey', 'Fight'], ['swap', 'Swap']]) discLabel($(id), word);
dotIcons(document.body); paint();

// ---------- the fight ----------
let b = null, seed = Number(q.get('seed')) || 1 + Math.floor(Math.random() * 1e6), pace = 0.5, bank = 0, hintT = 0;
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
fp.el.querySelector('.fp-slow').classList.add('lit');   // a duel is over in five seconds else
async function start() {
  $('fightKey').disabled = true;
  await loadShipArt(); await shipArt.all; $('fightKey').disabled = false;
  b = createBattle(sides.map((s) => ({ ...s, n: { ...s.n } })), seed++); bank = 0; $('setup').hidden = true; await fp.view(b.key);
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
if (TEST) window.__sim = { fp, start, paint, hold: false, get b() { return b; }, get sides() { return sides; }, get pace() { return pace; } };
