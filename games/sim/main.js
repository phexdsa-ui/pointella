// The battle simulator's page (games/battle-sim.html, docs/lms/battles.md; Phex, 2026-12-25: "i need a battle simulator in the
// aerie. duel to massbattle", "can we rander 4 factions"): set two to four sides up, then watch the fight in 3D. Links: ?in=lms (from the Aerie: Close sends
// { sim: 'leave' }), ?team=0..3 &ships=<fleet> (yours), ?seed=, ?test (window.__sim, and the clock waits for it).
import { FLAGS, RULES, TEAMS, TYPE_IDS, TYPES } from '../lms/rules.js';
import { FLEETS, TEAM_FLEETS, fleetPicture } from '../lms/fleets.js';
import { dotIcon, dotIcons } from '../lms/icons.js';
import { createFps } from '../../ui/fps.js';
import { VERSION } from '../../version.js';
import { discLabel } from '../lms/hud.js';
import { loadFleet, loadHigh, loadShipArt, shipArt } from '../lms/ship-art.js';
import { createFightPage } from '../lms/fight-page.js';
import { apart, clean, count, createBattle, FLAG_CHOICES, HP, massFor, MAX_N, MAX_SIDES, MIXES, mixed, SIZES } from './battle.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), TEST = q.has('test'), KEEP = 'lms.sim', STEP = 0.05;
const ALL = TEAMS.flatMap((_, team) => TEAM_FLEETS[team].map((ships) => ({ team, ships })));
const FIRST = [[0, 'gravity'], [2, 'dice'], [1, 'terran'], [3, 'alien']].map(([team, ships]) => ({ team, ships, flag: 'mix', n: SIZES[1].n }));

let sides = FIRST.slice(0, 2);
try { const had = JSON.parse(localStorage.getItem(KEEP)); if (Array.isArray(had) && had.length >= 2 && had.length <= MAX_SIDES) sides = had; } catch { /* none, or a broken one */ }
if (q.has('team')) sides = [{ ...sides[0], team: Number(q.get('team')), ships: q.get('ships') }, ...sides.slice(1)];
const tidy = () => { sides = apart(sides.map((s, i) => clean(s, FIRST[i]))); at = Math.min(at, sides.length - 1); };
let at = 0; tidy();
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(sides)); } catch { /* private mode */ } };

// ---------- setting up: presets, the sides facing each other, and the one you tapped below them ----------
const HP_KEEP = 'lms.sim.hp', FINE_KEEP = 'lms.sim.fine', DETAIL_KEEP = 'lms.sim.details';
// Details (Phex, 2026-12-26: "can i simply get an control to adjust the details"): how many ships may be the finer ones, 0 to 10; 5 is what the former High drew
const FINER = [0, 20, 45, 70, 100, 130, 180, 250, 350, 500, 800];
let detail = 0; try { const had = localStorage.getItem(DETAIL_KEEP); detail = had == null ? (localStorage.getItem(FINE_KEEP) === '1' ? 5 : 0) : Math.max(0, Math.min(10, Math.round(Number(had)) || 0)); } catch { /* private mode */ }
let hp = 10; try { const had = Number(localStorage.getItem(HP_KEEP)); if (HP.includes(had)) hp = had; } catch { /* private mode */ }
const big = (z) => (z.id === 'mass' ? massFor(sides.length) : count(z));
const sizeOf = () => SIZES.find((z) => sides.every((s) => count(s) === big(z)))?.id ?? null;
const mixOf = (s) => MIXES.find((m) => { const want = mixed(count(s), m); return TYPE_IDS.every((t) => want[t] === s.n[t]); })?.id ?? null;
const pictureOf = (team, ships) => new URL(`../lms/factions/${fleetPicture(team, ships)}`, import.meta.url).href;
function button(cls, html, run, title = '') { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; if (title) { b.title = title; b.setAttribute('aria-label', title); } b.addEventListener('click', () => { run(b); paint(); }); return b; }
const lit = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };

for (const z of SIZES) { const b = button('preset', `<b></b><span>${z.name}</span>`, () => { for (const s of sides) s.n = mixed(big(z), MIXES.find((m) => m.id === mixOf(s)) ?? MIXES[0]); }, z.name); b.dataset.size = z.id; $('sizes').append(b); }
const whoIs = (i) => (!i ? 'You' : sides.length > 2 ? `Rival ${i}` : 'Rival');
function cards() {   // two: face to face; three: yours over the two others; four: two rows
  $('sides').replaceChildren(...sides.map((_, i) => { const b = button('card', '<span class="who"></span><img alt=""><span class="name"></span><span class="sum"></span>', () => { at = i; toFaction(); }); b.dataset.side = i; return b; })); $('sides').dataset.n = sides.length;
  if (sides.length === 2) { $('sides').children[0].after(Object.assign(document.createElement('i'), { className: 'ti vs' })); dotIcon($('sides').children[1], 'attack'); }
}
function howMany(n) {   // a new side: a colour nobody flies yet, as many fleets as you
  const mass = sizeOf() === 'mass'; while (sides.length > n) sides.pop();
  while (sides.length < n) { const a = FIRST.find((f) => !sides.some((s) => s.team === f.team)); sides.push({ ...a, n: { ...sides[0].n } }); }
  if (mass) for (const s of sides) s.n = mixed(massFor(n), MIXES.find((m) => m.id === mixOf(s)) ?? MIXES[0]);
  tidy(); cards(); toFaction();
}
for (let n = 2; n <= MAX_SIDES; n++) { const b = button('chip', String(n), () => howMany(n), `${n} sides, everybody against everybody`); b.dataset.n = n; $('many').append(b); }

// the factions, a strip to scroll; one in another side's colour: that side takes yours in exchange
for (const a of ALL) {
  const b = button('fac', `<img alt="" src="${pictureOf(a.team, a.ships)}"><span>${FLEETS[a.ships].name}</span>`, () => { const o = sides.find((s, i) => i !== at && s.team === a.team), was = { team: sides[at].team, ships: sides[at].ships }; if (o) Object.assign(o, was); Object.assign(sides[at], a); toFaction(true); }, `${FLEETS[a.ships].name}, ${TEAMS[a.team].name}`);
  b.style.setProperty('--c', TEAMS[a.team].color); b.dataset.team = a.team; b.dataset.ships = a.ships; $('facs').append(b);
}
function toFaction(smooth = false) { const b = $('facs').querySelector(`[data-team="${sides[at].team}"][data-ships="${sides[at].ships}"]`), box = $('facs'); box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' }); }

for (const t of TYPE_IDS) {
  const row = document.createElement('div'); row.className = 'row'; row.dataset.type = t; row.innerHTML = `<span class="kind"><i class="ti" data-ic="${t}"></i><span>${TYPES[t].name}</span></span><span class="stp"></span>`;
  const step = (d) => { const s = sides[at], n = s.n[t] + d; s.n[t] = Math.max(count(s) === s.n[t] ? 1 : 0, Math.min(MAX_N, n)); };
  const box = row.querySelector('.stp'); for (const d of [-10, -1, 0, 1, 10]) box.append(d ? button(`by${d}`, `${d < 0 ? '−' : '+'}${Math.abs(d)}`, () => step(d), `${Math.abs(d)} ${d < 0 ? 'fewer' : 'more'}: ${TYPES[t].name}`) : Object.assign(document.createElement('b'), { className: 'n' }));
  $('rows').append(row);
}
for (const m of MIXES) { const b = button('chip', `<i class="ti" data-ic="${m.icon}"></i>${m.name}`, () => { sides[at].n = mixed(count(sides[at]), m); }, `All fleets: ${m.name}`); b.dataset.mix = m.id; $('mixes').append(b); }
for (const f of FLAG_CHOICES) { const b = button('chip', `<i class="ti" data-ic="${f === 'mix' ? 'modifier' : f}"></i>${f === 'mix' ? 'All five' : FLAGS[f].name}`, () => { sides[at].flag = f; }, f === 'mix' ? 'Each fleet another flagship' : FLAGS[f].about); b.dataset.flag = f; $('flags').append(b); }
for (const k of HP) { const b = button('chip', `${k}x`, () => { hp = k; try { localStorage.setItem(HP_KEEP, k); } catch { /* private mode */ } }, `Every ship takes ${k === 1 ? 'as much as in the game' : `${k} times as much`}`); b.dataset.hp = k; $('hps').append(b); }

// Details: a chip in the setup and a key in the fight open the same slider
const chip = button('chip', '', () => dial($('dial').hidden), 'Details: how many ships are finer ones'); $('fine').append(chip);
function dial(open) { $('dial').hidden = !open; chip.setAttribute('aria-expanded', open); paintDetail(); }
function setDetail(v) { const was = detail; detail = v; try { localStorage.setItem(DETAIL_KEEP, v); } catch { /* private mode */ } paintDetail(); if (v && !was) finer(); }
function paintDetail() {
  chip.textContent = detail ? String(detail) : 'Light'; lit(chip, detail > 0); $('dialN').textContent = detail ? `up to ${FINER[detail]} finer ships` : 'light ships only'; if (Number($('dialIn').value) !== detail) $('dialIn').value = detail;
  document.querySelector('.fp-details')?.classList.toggle('lit', !$('dial').hidden);
}
$('dialIn').addEventListener('input', (e) => setDetail(Number(e.target.value)));
addEventListener('pointerdown', (e) => { if (!$('dial').hidden && !e.target.closest('#dial, .fp-details, #fine')) dial(false); }, true);   // a tap elsewhere shuts it
let asking = 0;
async function finer() {   // the finer ships of the sides as they are now; the fight goes on with the light ones until they are here
  const mine = ++asking, of = sides.length * 8, t0 = performance.now(); let n = 0; const say = () => { if (mine === asking && detail) hint(`Getting the finer ships, ${n} of ${of}`, 1500); }, late = setTimeout(say, 400);
  const ok = (await Promise.all(sides.map((s) => loadHigh(s.team, s.ships, () => { n++; if (n < of && performance.now() - t0 > 400) say(); })))).every(Boolean); clearTimeout(late);
  if (mine === asking && detail && !ok) hint('Some finer ships did not load. Are you online? The light ones fly for them', 4000);
}

function paint() {
  tidy(); keep(); const size = sizeOf(), many = sides.length, me = sides[at], n = count(me), mix = mixOf(me);
  for (const b of $('sizes').children) { const k = big(SIZES.find((z) => z.id === b.dataset.size)); b.querySelector('b').textContent = many > 2 ? `${many} × ${k}` : `${k} v ${k}`; lit(b, b.dataset.size === size); }
  for (const b of $('many').children) lit(b, Number(b.dataset.n) === many);
  for (const b of $('sides').querySelectorAll('.card')) {
    const i = Number(b.dataset.side), s = sides[i], src = pictureOf(s.team, s.ships), img = b.querySelector('img'), k = count(s);
    b.style.setProperty('--c', TEAMS[s.team].color); if (img.src !== src) img.src = src; b.querySelector('.who').textContent = whoIs(i); b.querySelector('.name').textContent = FLEETS[s.ships].name; b.querySelector('.sum').textContent = many > 2 ? `${k} fleet${k > 1 ? 's' : ''}` : `${k} fleet${k > 1 ? 's' : ''}, ${k * RULES.cap} ships`; b.title = `${whoIs(i)}: ${FLEETS[s.ships].name}, ${k * RULES.cap} ships`; lit(b, i === at);
  }
  $('edit').style.setProperty('--c', TEAMS[me.team].color); $('edit').dataset.side = at;
  for (const b of $('facs').children) lit(b, Number(b.dataset.team) === me.team && b.dataset.ships === me.ships);
  for (const r of $('rows').children) { const v = me.n[r.dataset.type]; r.querySelector('.n').textContent = v; r.classList.toggle('none', !v); for (const c of ['by-10', 'by-1']) r.querySelector(`.${c}`).disabled = v < 1 || (v === n && v < 2); for (const c of ['by1', 'by10']) r.querySelector(`.${c}`).disabled = v >= MAX_N; }
  for (const b of $('mixes').children) lit(b, b.dataset.mix === mix); for (const b of $('flags').children) lit(b, b.dataset.flag === me.flag); for (const b of $('hps').children) lit(b, Number(b.dataset.hp) === hp);
  paintDetail();
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
$('chance').addEventListener('click', () => {   // the others: as many fleets as you, all else by chance
  for (let i = 1; i < sides.length; i++) {
    const n = { dart: 0, lance: 0, ward: 0 }; for (let k = count(sides[0]); k > 0; k--) n[pick(TYPE_IDS)]++;
    sides[i] = { ...pick(ALL.filter((a) => !sides.slice(0, i).some((s) => s.team === a.team))), flag: pick(FLAG_CHOICES), n };
  }
  paint(); toFaction(true);
});
$('swap').addEventListener('click', () => { sides.push(sides.shift()); paint(); toFaction(true); });   // everybody moves up one
$('leave').hidden = !q.has('in'); $('leave').addEventListener('click', () => parent.postMessage({ sim: 'leave' }, location.origin));
for (const [id, word] of [['chance', 'Random'], ['fightKey', 'Fight'], ['swap', 'Swap']]) discLabel($(id), word);
dotIcons(document.body); cards(); paint(); toFaction(); addEventListener('resize', () => toFaction());

// ---------- the fight ----------
let b = null, seed = Number(q.get('seed')) || 1 + Math.floor(Math.random() * 1e6), pace = 1, bank = 0, hintT = 0;
const hint = (text, ms = 2200) => { $('hintLine').textContent = text; $('hintLine').hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { $('hintLine').hidden = true; }, ms); };
const ring = document.createElement('div'); ring.hidden = true;
const fp = createFightPage({
  before: $('after'), ring, hint, game: () => b.g, me: () => b.me, picked: () => [], name: (pid) => b.g.P(pid).name, details: () => FINER[detail], title: 'Battle simulator',
  fleetOf: (pid) => b.sides.find((s) => s.team === b.g.P(pid).team).ships, fleets: () => b.fleets[0].slice(0, 5),
  summary: (team) => { const i = b.sides.findIndex((s) => s.team === team); return i < 0 ? '' : `${b.left(i)} of ${b.of(i)} ships left`; },
  keys: [
    { id: 'setup', icon: 'setup', label: 'Setup', title: 'Change the sides', run: () => fp.leave() },
    { id: 'slow', icon: 'slow', label: 'Slow', title: 'At half the speed; off: as fast as in the game', when: 'fight', run: (k) => { pace = pace === 1 ? 0.5 : 1; k.classList.toggle('lit', pace < 1); } },
    { id: 'details', icon: 'modifier', label: 'Details', title: 'How many ships are finer ones, downloaded once', run: () => dial($('dial').hidden) },
    { id: 'again', icon: 'reset', label: 'Again', title: 'The same sides once more', main: true, run: () => start() },
  ],
  onLeave: () => { dial(false); $('setup').hidden = false; },
});
// how fast it runs (Phex, 2026-12-25: "fps would help"): ui/fps.js, a tap opens the details
const meter = document.createElement('div'); meter.className = 'fp-meter'; fp.el.append(meter);
const fps = createFps({ into: meter, build: VERSION?.app ? `app build ${VERSION.build}` : undefined, info:   // the app's own number is written in when it is built (android/sim)
  () => { const f = fp.f3; return f ? `${f.state.ships.toLocaleString('en')} ships${f.state.high ? ` · ${f.state.high} fine` : ''}\n${(f.stage.three.info.render.triangles / 1e6).toFixed(2)} M triangles` : ''; } });
// the ships of the sides; the first time they come from the net (docs/resources.md): how far that is, on the screen
async function ships(say = false) {
  const t = say ? setInterval(() => { if (shipArt.n < shipArt.of) hint(`Getting the ships, ${shipArt.n} of ${shipArt.of}`, 1500); }, 500) : 0;
  try { await loadShipArt({ fleetsOnly: true }); await shipArt.all; await Promise.all(sides.map((s) => loadFleet(s.team, s.ships))); } finally { clearInterval(t); }
  if (shipArt.ready || q.get('ships') === '0') return true;
  hint('The ships did not load. Are you online? They come once, then it plays offline', 5000); return false;
}
async function start() {
  $('fightKey').disabled = true;
  const there = await ships(true); $('fightKey').disabled = false; if (!there) return; if (detail) finer();
  b = createBattle(sides.map((s) => ({ ...s, n: { ...s.n } })), seed++, hp); bank = 0; dial(false); $('setup').hidden = true; await fp.view(b.key);
}
$('fightKey').addEventListener('click', () => start());
let last = 0;
function tick(now) {
  requestAnimationFrame(tick); const gap = now - last, dt = Math.min(0.1, gap / 1000) * pace; last = now; if (!fp.isOpen) { fps.pause(); return; }
  const t0 = performance.now();
  const ready = fp.f3 && !fp.el.querySelector('.fp-wait').textContent && fp.f3.state.k > 0.7;
  if (ready && !(TEST && window.__sim.hold)) for (bank += dt; bank >= STEP; bank -= STEP) b.step(STEP);   // it starts when the camera is there
  const t1 = performance.now(); fp.frame(dt, b.g.events.splice(0), gap);
  if (!ready) { fps.pause(); return; } fps.add('rules', t1 - t0); fps.add('3D', performance.now() - t1); fps.frame(now);   // loading and flying in do not count
}
requestAnimationFrame(tick);

// ---------- the app (android/sim): all ships at the first start, and the bubble when a newer build is out ----------
if (window.Android && !q.has('in')) ships(true);
let updLoad = null;
const loadUpdate = () => (updLoad ??= import('../dice-update.js').then(({ startDiceUpdate }) => startDiceUpdate({ el: $('upd') })));   // it takes over the two below and reads what they kept
window.diceUpdate = (m) => { window.__diceUpdate = m; return loadUpdate(); };
window.diceUpdating = (s) => { window.__diceUpdating = s; return loadUpdate(); };
if (window.__diceUpdate || window.__diceUpdating) loadUpdate();
window.__started = true;   // these pages run (WebSet.java goes back to its own ones without this)
if (TEST) window.__sim = { fp, fps, start, paint, hold: false, get b() { return b; }, get sides() { return sides; }, get pace() { return pace; }, get hp() { return hp; }, get at() { return at; }, get detail() { return detail; }, FINER };
