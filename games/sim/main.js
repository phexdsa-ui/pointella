// The battle simulator's page (games/battle-sim.html, docs/lms/battles.md; Phex, 2026-12-25: "i need a battle simulator in the
// aerie. duel to massbattle", "can we rander 4 factions"): set two to four sides up, then watch the fight in 3D. Links: ?in=lms (from the Aerie: Close sends
// { sim: 'leave' }), ?team=0..3 &ships=<fleet> (yours), ?seed=, ?test (window.__sim, and the clock waits for it). ?in=studio: the preview of the
// studio (games/studio.html), whose toolbars do the work of the keys here: games/studio/battle.js, only loaded there.
import { FLAGS, RULES, TEAMS, TYPES } from '../lms/rules.js';
import { FLEETS, TEAM_FLEETS, fleetPicture } from '../lms/fleets.js';
import { dotIcons } from '../../ui/icons.js';
import { createFps } from '../../ui/fps.js';
import { costText } from './cost.js';
import { LATE } from './late.js';
import { CAP } from './pools.js';
import { VERSION } from '../../version.js';
import { discLabel } from '../lms/hud.js';
import { loadFleet, loadHigh, loadShipArt, shipArt } from '../lms/ship-art.js';
import { createFightPage } from '../lms/fight-page.js';
import { fullKey } from '../../ui/fullscreen.js';
import { apart, clean, count, createBattle, CREWS, FLAG_CHOICES, HP, HP_FIRST, HP_MAX, MATHS, MAX_N, MAX_SIDES, MIXES, resize, shipsOf, SIZES } from './battle.js';
import { createShotEditor } from './shot-editor.js';
import { manyBoard, mvpBadge, resultBoard } from './result.js';
import { createMany } from './many.js';
import { nameOf as setupName, readSetup, setupFile } from './sim-file.js';
import { write } from '../../src/studio/file.js';
import { copyText, createUndos, fileError, onFile, recall, saveText } from '../../ui/desk.js';
import { createSlider, logScale } from './slider.js';
import { EFFECTS } from '../lms/fight-extra.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), TEST = q.has('test'), KEEP = 'lms.sim', STEP = 0.05;
const STUDIO = q.get('in') === 'studio'; let studio = null;   // what the studio works with, only in it
const ALL = TEAMS.flatMap((_, team) => TEAM_FLEETS[team].map((ships) => ({ team, ships })));
const FIRST = [[0, 'gravity'], [2, 'dice'], [1, 'terran'], [3, 'alien']].map(([team, ships]) => ({ team, ships, flag: 'mix', mix: 'mixed', n: { dart: 1, lance: 1, ward: 1 } }));

let sides = FIRST.slice(0, 2);
{ const had = recall(KEEP); if (Array.isArray(had) && had.length >= 2 && had.length <= MAX_SIDES) sides = had; }
if (q.has('team')) sides = [{ ...sides[0], team: Number(q.get('team')), ships: q.get('ships') }, ...sides.slice(1)];
const tidy = () => { sides = apart(sides.map((s, i) => clean(s, FIRST[i]))); };
let at = -1; tidy();   // at: the side whose page is open, -1: none
const save = (k, v) => { if (studio?.looking) return; try { localStorage.setItem(k, v); } catch { /* private mode */ } }, had = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

// ---------- setting up (Phex, 2026-12-26, on the page before: "thats too overloaded"): four slots, one slider for all, a page for each side ----------
const HP_KEEP = 'lms.sim.hp', FINE_KEEP = 'lms.sim.finer', MATHS_KEEP = 'lms.sim.maths', CREW_KEEP = 'lms.sim.ratio';
let maths = MATHS.includes(had(MATHS_KEEP)) ? had(MATHS_KEEP) : MATHS[0];   // which rules a fight is fought by (Phex, 2026-12-27: "test it now", ./pools.js)
let ratio = Object.hasOwn(CREWS, had(CREW_KEEP) ?? '') ? had(CREW_KEEP) : 'size';   // how many ships a fleet has (Phex, 2026-12-27: "some ratio ... would make sense?", battle.js CREWS)
let hp = HP_FIRST; { const v = Number(had(HP_KEEP)); if (v >= 1 && v <= HP_MAX) hp = Math.round(v); }
// Finer ships, 0 to 100: up to ALL_BIG more and more of the flagships, from there on of the others too, half of them at HALF
const ALL_BIG = 33, HALF = 66;
let fine = ALL_BIG; { const v = had(FINE_KEEP); if (v != null && v >= 0 && v <= 100) fine = Math.round(v); }
const details = () => ({ flags: Math.min(1, fine / ALL_BIG), ships: fine <= ALL_BIG ? 0 : fine <= HALF ? (fine - ALL_BIG) / (HALF - ALL_BIG) / 2 : 0.5 + (fine - HALF) / (100 - HALF) / 2 });
const fineText = () => { const d = details(), pc = (v) => `${Math.round(v * 100)}%`; return !fine ? 'None' : fine < ALL_BIG ? `${pc(d.flags)} of the big ones` : fine === ALL_BIG ? 'All big ones' : fine === 100 ? 'All' : `All big, ${pc(d.ships)} of the rest`; };

const pictureOf = (team, ships) => new URL(`../lms/factions/${fleetPicture(team, ships)}`, import.meta.url).href;
function button(cls, html, run, title = '') { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; if (title) { b.title = title; b.setAttribute('aria-label', title); } b.addEventListener('click', () => { run(b); paint(); }); return b; }
const lit = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
// All factions (Phex, 2026-12-26: "can we have an option to use more models? (like all of an faction)", "add a whole faction switch to the first side in each
// selection", "all factions means i.e. Orb + Reef + Gravity"): each side has its own switch in its slot, on: it flies all three factions of its colour; looks only, off to begin with (choice)
const whole = (team) => !!sides.find((s) => s.team === team)?.whole, allWhole = (on) => sides.every((s) => s.whole === on);
const wings = (s) => (s.whole ? [s.ships, ...TEAM_FLEETS[s.team].filter((q) => q !== s.ships)] : [s.ships]), nameOf = (s) => wings(s).map((q) => FLEETS[q].name).join(' + ');   // whose ships it flies
const whoIs = (i) => (!i ? 'You' : sides.length > 2 ? `Rival ${i}` : 'Rival'), fleets = (n) => `${n} fleet${n > 1 ? 's' : ''}`;
const scale = logScale(SIZES.at(-1).v);

// how many fleets: −10 −1 the number +1 +10 over the slider with the sizes; the same card for all sides and on a side's page
function howMany(box, { of, label }) {   // of(): the sides it sets
  const step = document.createElement('div'), n = document.createElement('b'), sub = document.createElement('p'), set = (f) => { for (const s of of()) resize(s, f(count(s))); }; step.className = 'st'; sub.className = 'sub';
  for (const d of [-10, -1, 0, 1, 10]) step.append(d ? button(`by${d}`, `${d < 0 ? '−' : '+'}${Math.abs(d)}`, () => set((k) => k + d), `${Math.abs(d)} ${d < 0 ? 'fewer' : 'more'}`) : n);
  const s = createSlider({ label, marks: SIZES.map((z) => ({ ...z, top: z.v })), ...scale, onInput: (v) => { set(() => v); paint(); } });
  box.append(step, sub, s.el, s.words);
  return (text) => {
    const k = of().map(count), lo = Math.min(...k), hi = Math.max(...k); n.textContent = lo === hi ? hi : `${lo} to ${hi}`; n.classList.toggle('two', lo !== hi); sub.textContent = lo === hi ? text : 'Move it: all sides the same again'; s.set(lo === hi ? hi : Math.sqrt(lo * hi));
    for (const [d, off] of [[-10, hi <= 1], [-1, hi <= 1], [1, lo >= MAX_N], [10, lo >= MAX_N]]) step.querySelector(`.by${d}`).disabled = off;
  };
}
const paintAll = howMany($('all'), { of: () => sides, label: 'Fleets on every side' }), paintOne = howMany($('one'), { of: () => [sides[Math.max(0, at)]], label: 'Fleets of this side' });

// the slots: as many sides as are filled (Phex: "number is simply defined by filling the slot")
let slots = [];
const addSide = (a = FIRST.find((f) => !sides.some((s) => s.team === f.team)), n = count(sides[0])) => { sides.push(resize({ ...FIRST[0], ...a }, n)); tidy(); cards(); };
function cards() {
  slots = sides.map((_, i) => {
    const el = document.createElement('div'); el.className = 'slot'; el.dataset.side = i;
    const open = button('open', '<span class="who"></span><img alt=""><span class="name"></span>', () => page(i)), s = createSlider({ label: 'Fleets', ...scale, onInput: (v) => { resize(sides[i], v); paint(); } }), k = Object.assign(document.createElement('b'), { className: 'k' }), row = document.createElement('div'); row.className = 'q'; row.append(s.el, k);
    const crew = button('crew', '<i class="disc"><i class="ti" data-ic="group"></i></i>All<br>factions', () => { sides[i].whole = !sides[i].whole; }, 'All factions: this side flies all three of its colour together, and a mothership leads them'); el.append(open, crew, row); if (i && sides.length > 2) { const x = button('out', '<i class="ti" data-ic="close"></i>', () => { sides.splice(i, 1); tidy(); cards(); }, 'Take this side out'); el.append(x); }
    return { el, open, crew, s, k };
  });
  const free = Array.from({ length: MAX_SIDES - sides.length }, () => button('slot add', '<span class="plus">+</span>Add a side', () => { if (studio) return studio.free(); addSide(); }));   // a colour nobody flies yet, as many fleets as you
  $('slots').replaceChildren(...slots.map((q) => q.el), ...free); dotIcons($('slots'));
}

// a side's own page: its faction, how many, what flies, its flagships
function page(i) { if (studio && i >= 0) return studio.tapped(i); at = i; $('main').hidden = i >= 0; $('page').hidden = i < 0; options(false); if (i >= 0) { paint(); $('page').scrollTop = $('set').scrollTop = 0; toFaction(); } }
$('back').addEventListener('click', () => { page(-1); paint(); });
const fly = (i, a) => { const o = sides.find((s, k) => k !== i && s.team === a.team), was = { team: sides[i].team, ships: sides[i].ships }; if (o) Object.assign(o, was); Object.assign(sides[i], a); };   // one in another side's colour: that side takes this one's in exchange
for (const a of ALL) {   // a strip to scroll
  const b = button('fac', `<img alt="" src="${pictureOf(a.team, a.ships)}"><span>${FLEETS[a.ships].name}</span>`, () => { fly(at, a); toFaction(true); }, `${FLEETS[a.ships].name}, ${TEAMS[a.team].name}`);
  b.style.setProperty('--c', TEAMS[a.team].color); b.dataset.team = a.team; b.dataset.ships = a.ships; $('facs').append(b);
}
function toFaction(smooth = false) { if (at < 0) return; const b = $('facs').querySelector(`[data-team="${sides[at].team}"][data-ships="${sides[at].ships}"]`), box = $('facs'); box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' }); }
const choice = (box, icon, word, run, title) => { const b = button('pick', `<i class="pt-disc"><i class="ti" data-ic="${icon}"></i></i>${word}`, run, title); $(box).append(b); return b; };
for (const m of MIXES) choice('mixes', m.icon, m.name, () => { sides[at].mix = m.id; resize(sides[at], count(sides[at])); }, m.id === 'mixed' ? 'As many of each type' : `All fleets: ${m.name}`).dataset.mix = m.id;
for (const f of FLAG_CHOICES) choice('flags', f === 'mix' ? 'modifier' : f, f === 'mix' ? 'All five' : FLAGS[f].name, () => { sides[at].flag = f; }, f === 'mix' ? 'Each fleet another flagship' : FLAGS[f].about).dataset.flag = f;

// Options: hit points and finer ships; in the fight its key Details opens what the fleets of all sides are made of, and finer ships
const hpS = createSlider({ label: 'Hit points', marks: HP.map((v) => ({ v, word: `${v}x` })), ...logScale(HP_MAX), onInput: (v) => { hp = v; save(HP_KEEP, v); paintOptions(); } });
const fineS = createSlider({ label: 'Finer ships', marks: [[0, 'None'], [ALL_BIG, 'All big'], [HALF, 'Half'], [100, 'All']].map(([v, word]) => ({ v, word })), at: (v) => v / 100, of: (p) => Math.round(p * 100), onInput: setFine });
$('life').append(hpS.el, hpS.words); $('fine').append(fineS.el, fineS.words);
for (const [id, icon, word, title] of [['one', 'dart', 'One kind', 'Each fleet flies its own kind of ship behind its flagship'], ['all', 'group', 'All factions', 'Each side flies all three factions of its colour, and a mothership leads it']]) choice('crew', icon, word, () => { for (const s of sides) s.whole = id === 'all'; if (fine && fp.isOpen) finer(); }, title).dataset.crew = id;
for (const [id, icon, word, title] of [['today', 'attack', 'Today', 'The game\'s own rules: every fleet on its own'], ['pools', 'group', 'Pools', 'A test for large battles: all fleets of a side and type are worked out as one']]) choice('maths', icon, word, () => { maths = id; save(MATHS_KEEP, id); }, title).dataset.maths = id;
for (const [id, icon, word, title] of [['even', 'group', 'Even', '20 ships in every fleet'], ['size', 'ward', 'By size', 'As in the game: 40 small Darts, 20 Lances or 10 big Wards; every full fleet is equally strong']]) choice('ratio', icon, word, () => { ratio = id; save(CREW_KEEP, id); paint(); }, title).dataset.ratio = id;
// Effects: the extra ones of the fight (../lms/fight-extra.js), a round switch each and one slider for all of them; kept on the device.
// Choices: all on and Medium to begin with; only the simulator has them so far
const FX_KEEP = 'lms.sim.fx', FX_AT = [[0, 'None'], [50, 'Medium'], [100, 'Max']], fxSet = { amount: 0.5, off: [] };
try { const v = JSON.parse(had(FX_KEEP)); if (v?.amount >= 0 && v.amount <= 1) fxSet.amount = v.amount; if (Array.isArray(v?.off)) fxSet.off = EFFECTS.map((e) => e.id).filter((id) => v.off.includes(id)); } catch { /* as they come */ }
const fxS = createSlider({ label: 'Effects', marks: FX_AT.map(([v, word]) => ({ v, word })), at: (v) => v / 100, of: (p) => Math.round(p * 100), onInput: (v) => { fxSet.amount = v / 100; paintEffects(); } });
$('fxHow').append(fxS.el, fxS.words);
for (const e of EFFECTS) { const pickOne = document.createElement('button'); pickOne.className = 'pick'; pickOne.dataset.fx = e.id; pickOne.title = e.about; pickOne.innerHTML = `<i class="pt-disc"><i class="ti" data-ic="${e.icon}"></i></i>${e.word}`; pickOne.addEventListener('click', () => { fxSet.off = fxSet.off.includes(e.id) ? fxSet.off.filter((id) => id !== e.id) : [...fxSet.off, e.id]; paintEffects(); }); $('fx').append(pickOne); }
function paintEffects() {
  save(FX_KEEP, JSON.stringify(fxSet)); const v = Math.round(fxSet.amount * 100); fxS.set(v); for (const p of $('fx').children) lit(p, !fxSet.off.includes(p.dataset.fx));
  $('effects').classList.toggle('none', !v); $('fxN').textContent = FX_AT.find(([at]) => at === v)?.[1] ?? `${v}%`;
}
// Join: who comes into the running fight (late.js; Phex, 2026-12-27: "a simulation for a real player joining?"): you with your five fleets,
// and simulated players late. Choices: nobody else to begin with; the one slider is what an account brings, attack and hit points alike
const LATE_KEEP = 'lms.sim.late', lateSet = { how: 'none', level: 0 };
try { const v = JSON.parse(had(LATE_KEEP)); if (v?.how in LATE) lateSet.how = v.how; if (v?.level >= 0 && v.level <= CAP) lateSet.level = v.level; } catch { /* as they come */ }
const lateTo = (v) => { Object.assign(lateSet, v); save(LATE_KEEP, JSON.stringify(lateSet)); if (b) Object.assign(b.late, lateSet); paintJoin(); };
const bonusS = createSlider({ label: 'Account bonus', marks: [0, 25, 50].map((v) => ({ v, word: v ? `${v}%` : 'None' })), at: (v) => v / (CAP * 100), of: (p) => Math.round(p * CAP * 100), onInput: (v) => lateTo({ level: v / 100 }) });
$('account').append(bonusS.el, bonusS.words);
choice('you', 'joining', 'Join', () => { const n = b.join(lateSet.level); hint(n ? `You join with ${n === 1 ? '1 fleet' : `${n} fleets`}` : 'All your fleets are in the fight'); paintJoin(); }, 'Your fleets that are not in the fight come in full').dataset.you = 'join';
choice('you', 'retreat', 'Leave', () => { const n = b.leave(); hint(n ? `Your fleets leave in ${RULES.retreatS} seconds, a tenth of the ships stays behind` : 'None of your fleets is left to go'); paintJoin(); }, 'Your fleets leave the fight, a tenth of the ships stays behind').dataset.you = 'leave';
for (const [id, icon, word, title] of [['none', 'close', 'None', 'Nobody else comes'], ['some', 'group', 'Some', 'About one more player for every three a side has; four in ten leave early'], ['many', 'people', 'Many', 'As many players again as a side has; four in ten leave early']]) choice('others', icon, word, () => lateTo({ how: id }), title).dataset.late = id;
function paintJoin() {
  for (const p of $('others').querySelectorAll('.pick')) lit(p, p.dataset.late === lateSet.how);
  const v = Math.round(lateSet.level * 100); bonusS.set(v); $('bonusN').textContent = v ? `+${v}%` : 'None'; if (!b) return;
  const mine = b.mine(), n = mine.filter((q) => !q.out && !q.away).length; $('youN').textContent = `${n} of ${b.g.P(b.me).fleets.length} in it`;
  $('lateN').textContent = b.came ? `${b.came} came${b.went ? `, ${b.went} left` : ''}` : '';
}
function joinMenu(open) { if (open) { options(false); effectsMenu(false); } $('joining').hidden = !open; document.querySelector('.fp-late')?.classList.toggle('lit', open); paintJoin(); dials(); }
addEventListener('pointerdown', (e) => { if (!$('joining').hidden && !e.target.closest('#joining, .fp-late')) joinMenu(false); }, true);
function watchLate() {   // who comes shows under the ring of the side (fight-rings.js), the open menu counts them
  if ($('joining').hidden) return; if (b.g.battles.length) paintJoin(); else joinMenu(false);
}
function dials() { fp?.el.classList.toggle('dials', !$('effects').hidden || !$('joining').hidden || (!$('options').hidden && $('options').classList.contains('fight'))); document.querySelector('.fp-effects')?.classList.toggle('lit', !$('effects').hidden); }
function effectsMenu(open) { if (open) { options(false); joinMenu(false); } $('effects').hidden = !open; paintEffects(); dials(); }
addEventListener('pointerdown', (e) => { if (!$('effects').hidden && !e.target.closest('#effects, .fp-effects')) effectsMenu(false); }, true);   // a tap elsewhere shuts it
function options(open, fight = false) { if (open) { setups(false); manyMenu(false); effectsMenu(false); joinMenu(false); } $('options').hidden = !open; $('life').hidden = fight; $('maths').hidden = $('ratio').hidden = fight; $('crew').hidden = !fight; $('options').classList.toggle('fight', fight); $('main').classList.toggle('dim', open && !fight); dials(); paintOptions(); }
function setFine(v) { const was = fine; fine = v; save(FINE_KEEP, v); paintOptions(); if (v && !was && fp.isOpen) finer(); }
function paintOptions() { hpS.set(hp); fineS.set(fine); for (const b of $('crew').querySelectorAll('.pick')) lit(b, allWhole(b.dataset.crew === 'all')); for (const b of $('maths').querySelectorAll('.pick')) lit(b, b.dataset.maths === maths); for (const b of $('ratio').querySelectorAll('.pick')) lit(b, b.dataset.ratio === ratio); $('hpN').textContent = `${hp}x`; $('fineN').textContent = fineText(); $('optKey').classList.toggle('lit', !$('options').hidden); $('optKey').setAttribute('aria-expanded', !$('options').hidden); document.querySelector('.fp-details')?.classList.toggle('lit', !$('options').hidden); }
// ---------- setups: kept on the device, or as a file for the studio's other tools (sim-file.js) ----------
const KEPT = 'lms.sim.setups', KEPT_MAX = 20; let kept = [];
try { kept = JSON.parse(had(KEPT)).map((x) => readSetup(x)).filter((x) => x.setup).map((x) => x.file).slice(0, KEPT_MAX); } catch { /* none yet */ }
const setupNow = () => ({ sides: sides.map((s) => ({ ...s, n: { ...s.n } })), hp, maths, ratio, late: { ...lateSet } }), fileNow = () => setupFile(setupNow());
function useSetup(x) { page(-1); sides = x.sides; hp = x.hp; maths = x.maths; ratio = x.ratio; save(HP_KEEP, hp); save(MATHS_KEEP, maths); save(CREW_KEEP, ratio); lateTo(x.late); cards(); paint(); }
const small = (f) => [`${f.battle.hp}x`, ...(f.battle.maths === 'pools' ? ['pools'] : []), ...(f.battle.ratio === 'even' ? ['even'] : []), ...(f.battle.late.how !== 'none' ? ['late'] : [])].join(' · ');
function paintKept() {
  $('kept').replaceChildren(...kept.map((f, i) => { const row = document.createElement('div'); row.className = 'kp'; row.append(button('to', `${f.battle.sides.map((s) => `<i style="--c:${TEAMS[s.team].color}"></i>`).join('')}<span></span><small>${small(f)}</small>`, () => { useSetup(readSetup(f).setup); setups(false); hint(`${f.title} is set up`); }), button('no', '<i class="ti" data-ic="close"></i>', () => { kept.splice(i, 1); keepKept(); }, `Forget ${f.title}`)); row.querySelector('span').textContent = f.title; return row; })); dotIcons($('kept'));
}
function keepKept() { save(KEPT, JSON.stringify(kept)); paintKept(); }
choice('files', 'ok', 'Keep', () => { const f = fileNow(), same = (x) => JSON.stringify(x.battle) === JSON.stringify(f.battle); kept = [f, ...kept.filter((x) => !same(x))].slice(0, KEPT_MAX); keepKept(); $('kept').scrollTop = 0; hint('Kept on this device'); }, 'Keep this setup on the device').dataset.file = 'keep';
if (!window.Android) {   // the apps' pages have no downloads
  choice('files', 'save', 'Save', () => { const f = fileNow(); hint(`${saveText(`${f.id}-battle.json`, write(f))} is in your downloads`); }, 'This setup as a file').dataset.file = 'save';
  choice('files', 'takeout', 'Open', () => $('file').click(), 'A setup from a file').dataset.file = 'open';
}
choice('files', 'copy', 'Copy', async () => { if (await copyText(write(fileNow()))) hint('This setup is copied as text'); else hint('The browser does not let the page copy', 3000); }, 'This setup as text').dataset.file = 'copy';
onFile($('file'), (text, name) => { const x = readSetup(text); if (x.error) return hint(fileError(name, x.error), 4000); useSetup(x.setup); setups(false); hint(`${setupName(x.setup)} is set up`); });
function setups(open) { if (open) { options(false); manyMenu(false); paintKept(); } $('setups').hidden = !open; $('keepKey').classList.toggle('lit', open); $('main').classList.toggle('dim', open); }
$('keepKey').addEventListener('click', () => setups($('setups').hidden));

// ---------- many fights at once: how even is this setup (many.js) ----------
let times = 100, many = null, manySeed = Number(q.get('seed')) || 1 + Math.floor(Math.random() * 1e6);
const timesS = createSlider({ label: 'Fights', marks: [20, 100, 500].map((v) => ({ v, word: String(v) })), at: (v) => Math.log(v / 10) / Math.log(100), of: (p) => { const v = 10 * 100 ** p; return Math.round(v / (v < 100 ? 5 : 50)) * (v < 100 ? 5 : 50); }, onInput: (v) => { times = v; paintMany(); } });
$('times').append(timesS.el, timesS.words);
const manyKey = choice('manyGo', 'attack', 'Fight', () => { if (many && !many.done) many.stop(); else fightMany(); }, 'Fight them all'); manyKey.id = 'manyRun';
async function fightMany() {   // a slice at a time, so the page stays awake
  const m = many = createMany(setupNow(), { fights: times, seed: manySeed }); manySeed += times; let shown = 0;
  while (!m.step(24)) { if (performance.now() - shown > 250) { shown = performance.now(); paintMany(); } await new Promise((r) => { setTimeout(r); }); if (many !== m) return; }
  if (many === m) { paintMany(); studio?.fought(m.sum()); }
}
const pc = (v) => `${Math.round(v * 100)}%`;
function paintMany() {
  timesS.set(times); $('timesN').textContent = times; const r = many?.sum(), on = !!many && !many.done; manyKey.lastChild.textContent = on ? 'Stop' : r ? 'Again' : 'Fight'; lit(manyKey, on);
  if (!r) return; const names = sides.map((s) => (s.whole ? TEAMS[s.team].name : FLEETS[s.ships].name)), best = r.sides.reduce((a, s, i) => (s.share > r.sides[a].share ? i : a), 0);
  $('says').textContent = on ? `${r.fights} of ${r.of} fights` : !r.fights ? 'None fought' : r.word === 'even' ? 'Even, as far as these fights can tell' : r.word === 'few' ? 'Looks even, but these are too few fights to tell' : `Not even: ${names[best]} wins ${pc(r.sides[best].share)}`;
  $('sums').replaceChildren(...(r.fights ? [manyBoard({ rows: r.sides.map((s, i) => ({ ...s, name: names[i], color: TEAMS[sides[i].team].color, you: !i })), sum: r })] : []));
}
function manyMenu(open) { if (open) { options(false); setups(false); many = null; $('sums').replaceChildren(); $('says').textContent = 'The same setup over and over, without pictures: who wins how often?'; paintMany(); } else { many?.stop(); many = null; } $('many').hidden = !open; $('manyKey').classList.toggle('lit', open); $('main').classList.toggle('dim', open); }
$('manyKey').addEventListener('click', () => manyMenu($('many').hidden));
addEventListener('pointerdown', (e) => { if (!$('setups').hidden && !e.target.closest('#setups, #keepKey')) setups(false); if (!$('many').hidden && !e.target.closest('#many, #manyKey')) manyMenu(false); }, true);   // a tap elsewhere shuts them

$('optKey').addEventListener('click', () => options($('options').hidden));
addEventListener('pointerdown', (e) => { if (!$('options').hidden && !e.target.closest('#options, .fp-details, #optKey')) options(false); }, true);   // a tap elsewhere shuts it
let asking = 0;
async function finer() {   // the finer ships of the sides as they are now; the fight goes on with the light ones until they are here
  const mine = ++asking, all = sides.flatMap((s) => wings(s).map((q) => [s.team, q])), of = all.length * 8, t0 = performance.now(); let n = 0; const say = () => { if (mine === asking && fine) hint(`Getting the finer ships, ${n} of ${of}`, 1500); }, late = setTimeout(say, 400);
  const ok = (await Promise.all(all.map(([team, q]) => loadHigh(team, q, () => { n++; if (n < of && performance.now() - t0 > 400) say(); })))).every(Boolean); clearTimeout(late);
  if (mine === asking && fine && !ok) hint('Some finer ships did not load. Are you online? The light ones fly for them', 4000);
}

function paint() {
  tidy(); save(KEEP, JSON.stringify(sides)); if (slots.length !== sides.length) cards();
  slots.forEach(({ el, open, crew, s: bar, k }, i) => {
    const s = sides[i], n = count(s), src = pictureOf(s.team, s.ships), img = open.querySelector('img'), mix = s.mix === 'mixed' ? '' : `, ${MIXES.find((m) => m.id === s.mix).name}`;
    el.style.setProperty('--c', TEAMS[s.team].color); if (img.src !== src) img.src = src; open.querySelector('.who').textContent = whoIs(i); open.querySelector('.name').textContent = nameOf(s) + mix; open.querySelector('.name').classList.toggle('all', s.whole); k.textContent = n; lit(crew, s.whole); k.classList.toggle('long', n > 999); bar.set(n);
    open.title = `${whoIs(i)}: ${nameOf(s)}, ${fleets(n)}, ${shipsOf(s, ratio)} ships`; open.setAttribute('aria-label', open.title);
  });
  paintAll('fleets on every side'); paintOptions(); studio?.painted();
  if (at < 0) return;
  const me = sides[at], src = pictureOf(me.team, me.ships); $('page').style.setProperty('--c', TEAMS[me.team].color); $('page').dataset.side = at; $('whose').textContent = whoIs(at); if ($('hero').src !== src) $('hero').src = src; paintOne(`fleets of ${FLEETS[me.ships].name}`);
  for (const b of $('facs').children) lit(b, Number(b.dataset.team) === me.team && b.dataset.ships === me.ships);
  for (const b of $('mixes').children) lit(b, b.dataset.mix === me.mix); for (const b of $('flags').children) lit(b, b.dataset.flag === me.flag);
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
$('chance').addEventListener('click', () => {   // the others by chance; how many each has and its switch stay as they are set
  for (let i = 1; i < sides.length; i++) sides[i] = resize({ ...pick(ALL.filter((a) => !sides.slice(0, i).some((s) => s.team === a.team))), flag: pick(FLAG_CHOICES), mix: pick(MIXES).id, whole: sides[i].whole }, count(sides[i]));
  paint();
});
$('leave').hidden = !q.has('in'); $('leave').addEventListener('click', () => parent.postMessage({ sim: 'leave' }, location.origin));
for (const [id, word] of [['keepKey', 'Setups'], ['chance', 'Random'], ['manyKey', 'Many'], ['fightKey', 'Fight'], ['optKey', 'Options']]) discLabel($(id), word);

// ---------- the fight ----------
let b = null; dotIcons(document.body); cards(); paint(); addEventListener('resize', () => toFaction());
let seed = Number(q.get('seed')) || 1 + Math.floor(Math.random() * 1e6), pace = 1, bank = 0, hintT = 0;
const hint = (text, ms = 2200) => { if (studio) return studio.say(text); $('hintLine').textContent = text; $('hintLine').hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { $('hintLine').hidden = true; }, ms); };
const slow = () => { pace = pace === 1 ? 0.5 : 1; fp.el.querySelector('.fp-slow').classList.toggle('lit', pace < 1); };
const ring = document.createElement('div'); ring.hidden = true;
const fp = createFightPage({
  before: $('after'), ring, hint, game: () => b.g, me: () => b.me, picked: () => [], name: (pid) => b.g.P(pid).name, details, whole, effects: () => fxSet, title: 'Battle simulator',
  // your own fleets at the side (Phex, 2026-12-27: "i'm missing the ability to select my own fleet and see if it got destroyed, or focus on
  // my fleet"): only how they stand, since nobody comes back here ("confusing in the sim only")
  own: () => b.mine().map((q) => { const [key, word, icon] = q.out ? ['beaten', 'Beaten', 'close'] : q.away ? ['away', 'Away', 'retreat'] : ['fighting', 'Fighting', 'attack'], who = `Your ${TYPES[q.f.type].name} fleet`; return { ...q, key, word, icon, title: q.out ? q.ships ? `${who} is beaten, ${q.ships} of ${q.all} ships got away` : `${who} is gone, all ${q.all} ships are lost` : q.away ? `${who} left with ${q.ships} ships. Join brings it back` : `${who}: ${q.ships} of ${q.all} ships. Tap to follow it` }; }),
  fleetOf: (pid) => b.sides.find((s) => s.team === b.g.P(pid).team).ships,
  board: (won) => {
    const rows = b.sides.map((s, i) => ({ name: s.whole ? TEAMS[s.team].name : FLEETS[s.ships].name, color: TEAMS[s.team].color, you: !i, won: s.team === won?.team, ...b.tally(i) })), first = rows.find((r) => r.won);
    const hero = first ? b.best(rows.indexOf(first)) : null;   // who is left flies past, up to the one that beat the most ships
    return { best: hero, badge: hero && hero.ships ? mvpBadge({ who: b.g.P(hero.pid).name, flag: FLAGS[hero.flag].name, ships: hero.ships, color: first.color }) : null, text: !first ? 'Nobody is left' : first.you ? 'You win!' : `${first.name} wins`, colour: first?.color ?? '', el: resultBoard({ rows, seconds: b.g.T, maths: b.maths }) };
  },
  keys: [
    { id: 'setup', icon: 'setup', label: 'Setup', title: 'Change the sides', run: () => fp.leave() },
    { id: 'late', icon: 'joining', label: 'Join', title: 'Join or leave the running fight, and who else comes late', when: 'fight', run: () => joinMenu($('joining').hidden) },
    { id: 'slow', icon: 'slow', label: 'Slow', title: 'At half the speed; off: as fast as in the game', when: 'fight', run: slow },
    { id: 'details', icon: 'modifier', label: 'Details', title: 'What a fleet is made of, and how many ships are finer ones, downloaded once', run: () => options($('options').hidden, true) },
    { id: 'effects', icon: 'glow', label: 'Effects', title: 'Which extra effects there are, and how strong', run: () => effectsMenu($('effects').hidden) },
    { id: 'again', icon: 'reset', label: 'Again', title: 'The same sides once more', main: true, run: () => start() },
  ],
  views: [{ id: 'shots', icon: 'photo', label: 'Samples', title: 'Make camera samples: the shots Cinematic shows', run: () => { options(false); effectsMenu(false); joinMenu(false); shots.open(); } }],   // Phex: "i guess we need an editor to make camera samples"
  onLeave: () => { studio?.tell(); shots.close(); options(false); effectsMenu(false); joinMenu(false); $('setup').hidden = false; },
});
const shots = createShotEditor({ fp, hint });
fullKey($('full'));   // Phex: "lacking a full screen"; the fight has its own key for it
// how fast it runs (Phex, 2026-12-25: "fps would help"): ui/fps.js, a tap opens the details
const meter = document.createElement('div'); meter.className = 'fp-meter'; fp.el.append(meter);
const fps = createFps({ into: meter, build: VERSION?.app ? `app build ${VERSION.build}` : undefined, info:   // the app's own number is written in when it is built (android/sim)
  () => { const f = fp.f3; return f ? `${f.state.ships.toLocaleString('en')} ships${f.state.high ? ` · ${f.state.high} fine` : ''}\n${(f.stage.three.info.render.triangles / 1e6).toFixed(2)} M triangles\n${costText(b.cost)}` : ''; } });
// the ships of the sides; the first time they come from the net (docs/resources.md): how far that is, on the screen
async function ships(say = false) {
  const t = say ? setInterval(() => { if (shipArt.n < shipArt.of) hint(`Getting the ships, ${shipArt.n} of ${shipArt.of}`, 1500); }, 500) : 0;
  try { await loadShipArt({ fleetsOnly: true }); await shipArt.all; await Promise.all(sides.flatMap((s) => wings(s).map((q) => loadFleet(s.team, q)))); } finally { clearInterval(t); }
  if (shipArt.ready || q.get('ships') === '0') return true;
  hint('The ships did not load. Are you online? They come once, then it plays offline', 5000); return false;
}
async function start() {
  $('fightKey').disabled = true;
  const there = await ships(true); $('fightKey').disabled = false; if (!there) return; if (fine) finer();
  b = createBattle(sides.map((s) => ({ ...s, n: { ...s.n } })), seed++, hp, maths, ratio, { ...lateSet }); bank = 0; options(false); setups(false); manyMenu(false); effectsMenu(false); joinMenu(false); $('setup').hidden = true; shots.close(); studio?.tell(); await fp.view(b.key); shots.use(); studio?.tell();
}
$('fightKey').addEventListener('click', () => start());
let last = 0;
function tick(now) {
  requestAnimationFrame(tick); const gap = now - last, dt = Math.min(0.1, gap / 1000) * pace; last = now; if (!fp.isOpen) { fps.pause(); return; }
  const t0 = performance.now();
  const ready = fp.f3 && !fp.el.querySelector('.fp-wait').textContent && fp.f3.state.k > 0.7;
  if (ready && !shots.still && !(TEST && window.__sim.hold)) for (bank += dt; bank >= STEP; bank -= STEP) b.step(STEP);   // it starts when the camera is there
  const t1 = performance.now(); if (shots.still) fp.frame(1e-4, [], gap, Math.min(0.1, gap / 1000)); else { fp.frame(dt, b.g.events.splice(0), gap); watchLate(); } shots.tick();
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
// ---------- in the studio (games/studio/battle.js): what a finger does on a side's slot ----------
let drag = null; const slotAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'), marked = (el) => { for (const s of $('slots').children) s.classList.toggle('to', s === el); };
function fingers() {
  $('slots').addEventListener('pointerdown', (e) => { const el = e.target.closest('.open')?.parentNode; fingers.moved = false; if (!el || drag || studio.looking || !['move', 'turn', 'size'].includes(studio.way)) return; const i = +el.dataset.side; drag = { id: e.pointerId, i, x: e.clientX, y: e.clientY, way: studio.way, side: { ...sides[i] }, n: count(sides[i]) }; });
  addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 7) return; if (!drag.moved) { drag.moved = fingers.moved = true; studio.grab(drag.i); }
    if (drag.way === 'move') { const to = slotAt(e); slots[drag.i].el.style.transform = `translate(${dx}px, ${dy}px)`; marked(to?.dataset.side !== undefined && +to.dataset.side !== drag.i ? to : null); }
    else if (drag.way === 'size') { resize(sides[drag.i], drag.n * 2 ** (-dy / 60)); paint(); }
    else { const all = TEAM_FLEETS[drag.side.team], k = all.indexOf(drag.side.ships) + Math.round(dx / 70); sides[drag.i].ships = all[((k % all.length) + all.length) % all.length]; paint(); }
  });
  const end = (e) => { if (drag?.id !== e.pointerId) return; const d = drag; drag = null; if (!d.moved) return; const to = [...$('slots').children].findIndex((s) => s.classList.contains('to')); marked(null); slots[d.i].el.style.transform = ''; if (e.type === 'pointercancel') { if (d.way !== 'move') { sides[d.i] = { ...d.side, n: { ...d.side.n } }; } studio.letGo(null); } else studio.letGo(d.way === 'move' && to >= 0 ? [d.i, to] : null); paint(); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  $('slots').addEventListener('click', (e) => { if (fingers.moved) { fingers.moved = false; e.stopPropagation(); } }, true);   // the end of a drag is no tap
}
if (STUDIO) {
  document.body.classList.add('studio'); const undos = createUndos();
  import('../studio/battle.js').then(({ plug }) => {
    studio = window.studioTool = plug({ undos, get sides() { return sides; }, setupNow, useSetup, fly, addSide, cards, paint, start, fp, slow, joinMenu, effectsMenu, manyMenu, shots,
      details: () => options($('options').hidden, true), is: (id) => !$(id).hidden, get pace() { return pace; }, get slots() { return slots; }, slotAt, marked, chance: () => $('chance').click(), set: (n) => useSetup({ ...setupNow(), ...n }), pictureOf });
    fingers(); studio.painted();
  });
}

window.__started = true;   // these pages run (WebSet.java goes back to its own ones without this)
if (TEST) window.__sim = { fp, fps, shots, start, paint, hold: false, get b() { return b; }, get sides() { return sides; }, get pace() { return pace; }, get hp() { return hp; }, get maths() { return maths; }, get ratio() { return ratio; }, get at() { return at; }, get fine() { return fine; }, whole, details, page, get fx() { return fxSet; }, get late() { return lateSet; }, get many() { return many; }, get kept() { return kept; }, setupNow };
