// The battle simulator inside the studio (docs/studio.md, "How a tool moves in"): what games/studio.html asks of games/battle-sim.html?in=studio.
// What a tool offers is written at the top of interior.js. A battle is two to four sides and the rules of the fight. The preview has the slots of
// the sides, or the fight in 3D.
//   X, what the page lends (games/sim/main.js): undos, sides, setupNow, useSetup(setup), set(part of a setup), fly(i, { team, ships }), addSide({ team, ships }, n), cards, paint,
//   start, fp, slow, pace, joinMenu(on), effectsMenu(on), details, manyMenu(on), is(id): that menu is open, shots, slots, slotAt(e), marked(slot), chance, pictureOf(team, ships)
import { drawIcon } from '../../ui/icons.js';
import { FLAGS, TEAMS } from '../lms/rules.js';
import { FLEET_ABOUT, FLEETS, TEAM_FLEETS } from '../lms/fleets.js';
import { count, FLAG_CHOICES, HP_MAX, MAX_N, MAX_SIDES, MIXES, resize, shipsOf } from '../sim/battle.js';
import { LATE } from '../sim/late.js';
import { CAP } from '../sim/pools.js';
import { checkSetup, nameOf, readSetup, setupFile } from '../sim/sim-file.js';
import { recall, store } from '../../ui/desk.js';
import { write } from '../../src/studio/file.js';

const KEEP = 'lms.sim.file', plain = (t, most) => String(t ?? '').replace(/[<>]/g, '').trim().slice(0, most), one = (n, w) => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`, sign = (x) => JSON.stringify(x);
const FLEET_LIST = TEAMS.map((t) => ({ title: t.name, list: TEAM_FLEETS[t.id].map((f) => ({ id: `fleet ${t.id} ${f}`, title: FLEETS[f].name, about: FLEET_ABOUT[f] })) }));
const MIX_LIST = MIXES.map((m) => ({ id: `mix ${m.id}`, title: m.name, icon: m.icon, about: m.id === 'mixed' ? 'As many of each type' : `All fleets: ${m.name}` })), FLAG_LIST = FLAG_CHOICES.map((f) => ({ id: `flag ${f}`, title: f === 'mix' ? 'All five' : FLAGS[f].name, icon: f === 'mix' ? 'modifier' : f, about: f === 'mix' ? 'Each fleet another flagship' : FLAGS[f].about }));
const LATE_WORDS = { none: 'Nobody', some: 'Some', many: 'Many' }, short = (list) => list.map((x) => ({ id: x.id.split(' ')[1], title: x.title }));

export function plug(X) {
  const { undos } = X, heard = [], fresh = new Set(); let own = null, told = false, at = 'battle', head = { was: {}, title: null }, settled = null, timer = 0, held = false, sum = null; // sum: what many fights of this very setup said
  { const k = recall(KEEP); if (k?.was) head = { was: k.was, title: k.title ?? null }; }
  const tell = () => { if (told) return; told = true; requestAnimationFrame(() => { told = false; for (const f of heard) f(); }); };
  const S = () => X.setupNow(), i = () => (at.startsWith('side') ? +at.split(' ')[1] : -1), side = () => X.sides[i()], file = () => setupFile(S(), head.was, head.title), snap = () => JSON.stringify({ setup: S(), head }), who = (k) => (k ? X.sides.length > 2 ? `Rival ${k}` : 'Rival' : 'You');
  const result = () => { if (sum && sum.of !== sign(S())) sum = null; return sum; }, fighting = () => X.fp.isOpen;
  const readHead = (f, setup) => ({ was: { ...f, battle: undefined }, title: f.title && f.title !== nameOf(setup) && f.title !== 'Untitled' ? f.title : null });
  const keepHead = () => { if (!own) store(KEEP, head); };
  function commit() { clearTimeout(timer); if (own || held) return; const now = snap(); if (settled !== null && now !== settled) { undos.push(settled); if (fighting()) T.say('The fight goes on as it was. Again fights it as it is now'); } settled = now; keepHead(); tell(); } // a step to take back is what changed since the last one
  const change = (fn) => { if (own) return tell(); commit(); fn(); X.paint(); if (i() >= X.sides.length) at = 'battle'; mark(); commit(); };
  const back = (text) => { const x = JSON.parse(text); head = x.head; X.useSetup(x.setup); if (i() >= X.sides.length) at = 'battle'; mark(); };
  const mark = () => { X.slots.forEach((s, k) => s.el.classList.toggle('on', k === i())); document.body.dataset.way = T.way; };
  const leave = () => { if (fighting()) X.fp.leave(); X.manyMenu(false); };
  const give = (id, to) => { const [what, a, b] = id.split(' '), all = to < 0 ? X.sides : [X.sides[to]]; if (what === 'fleet') X.fly(to, { team: +a, ships: b }); else if (what === 'mix') for (const s of all) { s.mix = a; resize(s, count(s)); } else for (const s of all) s.flag = a; };
  const T = {
    kind: 'battle', brush: 'fleet 0 gravity', way: 'pick', said: null, asks: null, tell, get at() { return at; },
    get ready() { return true; }, get title() { return file().title; }, get story() { return file().story ?? ''; }, get steps() { return undos.length + (settled !== null && !own && snap() !== settled ? 1 : 0); }, get looking() { return !!own; },
    on(fn) { heard.push(fn); }, say(text, bad) { T.said = text ? { text, bad } : null; tell(); },
    painted() { mark(); if (own || held) return tell(); if (settled === null) return commit(); clearTimeout(timer); timer = setTimeout(commit, 350); tell(); }, // its own sliders and switches in the picture: a step once they rest
    fought(r) { if (own || !r.fights) return; const best = r.sides.reduce((a, s, k) => (s.share > r.sides[a].share ? k : a), 0); sum = { of: sign(S()), word: r.word, best, share: r.sides[best].share, fights: r.fights }; tell(); },
    tree() { const C = T.checks(); return [{ id: 'battle', title: T.title, icon: 'attack', depth: 0, place: true, on: at === 'battle', how: C.some((c) => c.id === 'battle') ? 'look' : '' }, ...X.sides.map((s, k) => ({ id: `side ${k}`, title: `${who(k)}: ${FLEETS[s.ships].name}, ${count(s)}`, icon: 'ships', depth: 1, on: k === i(), fresh: fresh.has(sign(s)), how: C.some((c) => c.id === `side ${k}`) ? 'look' : '' }))]; },
    go(id) { at = /^side /.test(id) && X.sides[+id.split(' ')[1]] ? id : 'battle'; if (side()) fresh.delete(sign(side())); mark(); tell(); }, let() { T.go('battle'); },
    where() { const s = side(), x = S(), r = result(); return { here: `${one(X.sides.length, 'side')}: ${nameOf(x)}. Hit points ${x.hp}x.`, picked: s ? `${who(i())}, the side of ${FLEETS[s.ships].name} (battle.sides[${i()}])` : null, more: r ? `${r.fights} fights without pictures: ${r.word === 'even' ? 'even' : r.word === 'few' ? 'too few to tell' : `${FLEETS[X.sides[r.best].ships].name} wins ${Math.round(r.share * 100)}%`}.` : '' }; },
    picked() {
      const s = side(), x = S(), base = { story: T.story, checks: T.checks().filter((c) => !s || c.id === at) };
      if (s) return { ...base, title: who(i()), about: `${one(shipsOf(s, x.ratio), 'ship')} in ${one(count(s), 'fleet')}. The story below is the battle's`, thing: true, values: [{ key: 'fleet', word: 'Fleet', kind: 'pick', value: `fleet ${s.team} ${s.ships}`, list: FLEET_LIST.flatMap((g) => g.list.map((f) => ({ id: f.id, title: `${f.title} · ${g.title}` }))) }, { key: 'n', word: 'Fleets', kind: 'number', step: 1, min: 1, max: MAX_N, value: count(s) }, { key: 'mix', word: 'What flies', kind: 'pick', value: s.mix, list: short(MIX_LIST) }, { key: 'flag', word: 'Flagships', kind: 'pick', value: s.flag, list: short(FLAG_LIST) }, { key: 'whole', word: 'Ships', kind: 'pick', value: s.whole ? 'all' : 'one', list: [{ id: 'one', title: 'This fleet' }, { id: 'all', title: 'All three of its colour' }] }] };
      return { ...base, title: T.title, about: `${one(X.sides.length, 'side')}. Tap one to change it`, thing: false, values: [{ key: 'title', word: 'Name', kind: 'text', value: T.title, max: 60 }, { key: 'n', word: 'Fleets each', kind: 'number', step: 1, min: 1, max: MAX_N, value: Math.max(...X.sides.map(count)) }, { key: 'hp', word: 'Hit points', kind: 'number', unit: 'x', step: 1, min: 1, max: HP_MAX, value: x.hp }, { key: 'ratio', word: 'Ships in one', kind: 'pick', value: x.ratio, list: [{ id: 'size', title: 'By size, as in the game' }, { id: 'even', title: '20 in every fleet' }] }, { key: 'maths', word: 'Maths', kind: 'pick', value: x.maths, list: [{ id: 'today', title: 'The game\'s own' }, { id: 'pools', title: 'Pools, a test' }] }, { key: 'late', word: 'Come late', kind: 'pick', value: x.late.how, list: Object.keys(LATE).map((id) => ({ id, title: LATE_WORDS[id] ?? id })) }, { key: 'level', word: 'Their bonus', kind: 'number', unit: '%', step: 5, min: 0, max: CAP * 100, value: Math.round(x.late.level * 100) }] };
    },
    set(key, value, live = false) {
      if (own) return; const n = Number(value), x = S(), num = (lo, hi) => Math.max(lo, Math.min(hi, Math.round(n)));
      if (['n', 'hp', 'level'].includes(key)) { if (!Number.isFinite(n)) return tell(); if (live && key !== 'n') return; if (live) { held = true; for (const s of side() ? [side()] : X.sides) resize(s, num(1, MAX_N)); X.paint(); return tell(); } held = false; } else if (live) return;
      if (key === 'title' || key === 'story') return change(() => { const v = plain(value, key === 'title' ? 60 : 4000); if (key === 'title') head = { ...head, title: v && v !== nameOf(x) ? v : null }; else head = { ...head, was: { ...file(), battle: undefined, story: v } }; });
      if (key === 'n') { for (const s of side() ? [side()] : X.sides) resize(s, num(1, MAX_N)); X.paint(); return commit(); }
      if (side()) return change(() => { if (key === 'whole') side().whole = value === 'all'; else give(key === 'fleet' ? value : `${key} ${value}`, i()); });
      change(() => X.set(key === 'late' ? { late: { ...x.late, how: value } } : key === 'level' ? { late: { ...x.late, level: num(0, CAP * 100) / 100 } } : { [key]: key === 'hp' ? num(1, HP_MAX) : value }));
    },
    // the fingers of the page
    tapped(k) { if (own) return; if (T.way === 'paint') T.paint(`side ${k}`); else T.go(`side ${k}`); }, free() { if (!own) { T.asks = 'add'; tell(); } },
    grab(k) { commit(); held = true; T.go(`side ${k}`); }, letGo(swap) { held = false; if (swap) { const [a, b] = swap; [X.sides[a], X.sides[b]] = [X.sides[b], X.sides[a]]; X.cards(); at = `side ${b}`; T.say(b && a ? null : `${FLEETS[X.sides[0].ships].name} is your side now`); } X.paint(); commit(); },
    setWay(way) { T.way = way; mark(); tell(); }, brushes: () => [...FLEET_LIST, { title: 'What flies', list: MIX_LIST }, { title: 'Flagships', list: FLAG_LIST }],
    paint(id) { T.go(id); if (!side()) return T.say('Tap a side to give it the brush', true); change(() => give(T.brush, i())); },
    can: (id) => !!side() && (id === 'double' ? X.sides.length < MAX_SIDES : X.sides.length > 2), canAdd: () => true,
    add(id, to = null) { // to: the side it was dropped on
      if (own) return; const [what, team, ships] = id.split(' '), there = X.sides.findIndex((s) => s.team === +team);
      if (what !== 'fleet') { const k = to ?? i(); change(() => give(id, k)); return T.say(k < 0 ? 'Every side has it' : `${who(k)}: done`); }
      if (to !== null) { change(() => give(id, to)); return T.go(`side ${to}`); } if (there >= 0) { change(() => { X.sides[there].ships = ships; }); T.go(`side ${there}`); return T.say(`${TEAMS[team].name} was here already: it flies ${FLEETS[ships].name} now`); }
      change(() => X.addSide({ team: +team, ships })); T.go(`side ${X.sides.length - 1}`);
    },
    double() { if (own || !side() || !T.can('double')) return; const { mix, flag, whole } = side(), n = count(side()), team = TEAMS.find((t) => !X.sides.some((s) => s.team === t.id)).id; change(() => X.addSide({ team, ships: TEAM_FLEETS[team][0], mix, flag, whole }, n)); T.go(`side ${X.sides.length - 1}`); T.say('Another side just as strong, in a colour that was free'); },
    remove() { if (own || !side()) return; if (!T.can('remove')) return T.say('A fight needs two sides', true); const k = i(); change(() => { X.sides.splice(k, 1); X.cards(); at = 'battle'; }); T.say('The side is out. Undo brings it back'); },
    kinds: () => [...TEAMS.map((t) => ({ id: `team ${t.id}`, title: t.name })), { id: 'mix', title: 'What flies' }, { id: 'flag', title: 'Flagships' }],
    kit(kind) { const n = (f) => X.sides.filter(f).length; if (kind === 'mix') return MIX_LIST.map((m) => ({ ...m, n: n((s) => `mix ${s.mix}` === m.id) })); if (kind === 'flag') return FLAG_LIST.map((f) => ({ ...f, n: n((s) => `flag ${s.flag}` === f.id) })); return FLEET_LIST[+kind.split(' ')[1]].list.map((f) => ({ ...f, n: n((s) => `fleet ${s.team} ${s.ships}` === f.id) })); },
    picture(c, id) {
      const [what, team, ships] = id.split(' '), g = c.getContext('2d'); c.width = c.height = 184; c.wants = id; if (what !== 'fleet') return drawIcon(g, (what === 'mix' ? MIX_LIST : FLAG_LIST).find((x) => x.id === id).icon, 92, 92, 110, 0);
      const p = new Image(); p.onload = () => { if (c.wants !== id) return; const k = Math.min(172 / p.width, 172 / p.height); g.clearRect(0, 0, 184, 184); g.drawImage(p, 92 - p.width * k / 2, 92 - p.height * k / 2, p.width * k, p.height * k); }; p.src = X.pictureOf(+team, ships);
    },
    lift(id, x, y) { if (own || fighting()) return false; const el = X.slotAt({ clientX: x, clientY: y }), k = el?.dataset.side; if (!el || (k === undefined && !id.startsWith('fleet'))) { X.marked(null); return false; } X.marked(el); return true; },
    drop(id, good) { const el = document.querySelector('.slot.to'), k = el?.dataset.side; X.marked(null); if (!good || !el) return T.say('Let go over a side, or just tap it'); T.add(id, k === undefined ? null : +k); },
    options() { const f = fighting(), menu = (id, word, icon, box) => ({ id, word, icon, on: X.is(box), off: !f || !!X.fp.over }); return [{ id: 'fight', word: f ? 'The sides' : 'Fight', icon: f ? 'back' : 'attack' }, { id: 'again', word: 'Again', icon: 'reset', off: !f }, { id: 'slow', word: 'Slow', icon: 'slow', on: X.pace < 1, off: !f }, menu('join', 'Join', 'joining', 'joining'), { ...menu('details', 'Details', 'modifier', 'options'), off: !f }, { ...menu('effects', 'Effects', 'glow', 'effects'), off: !f }, { id: 'many', word: 'Many', icon: 'range', on: X.is('many'), off: f }, { id: 'chance', word: 'Other rivals', icon: 'roll', off: f }]; },
    option(id) { if (own) return null; ({ fight: () => (fighting() ? X.fp.leave() : (commit(), X.start())), again: () => (commit(), X.start()), slow: X.slow, join: () => X.joinMenu(!X.is('joining')), details: X.details, effects: () => X.effectsMenu(!X.is('effects')), many: () => X.manyMenu(!X.is('many')), chance: () => change(X.chance) })[id]?.(); tell(); return null; },
    views() { if (!fighting() || !X.fp.f3) return []; const now = X.fp.f3.camera.style; return [['cinema', 'film', 'Cinematic'], ['free', 'look', 'Free'], ['locked', 'lock', 'Locked'], ['flat', 'above', 'Flat']].map(([id, icon, word]) => ({ id, icon, word, on: now === id })).concat({ id: 'shots', icon: 'photo', word: 'Camera samples', on: false }); },
    view(id) { if (id === 'shots') { X.joinMenu(false); X.effectsMenu(false); X.shots.open(); } else X.fp.f3?.camera.setStyle(id); tell(); },
    checks() { const r = result(); return [...checkSetup(S()).map((f) => ({ how: f.how, what: f.what, id: f.at ? `side ${f.at.side}` : 'battle' })), ...(r?.word === 'uneven' ? [{ how: 'look', what: `Not even: ${FLEETS[X.sides[r.best].ships].name} won ${Math.round(r.share * 100)}% of ${r.fights} fights`, id: 'battle' }] : [])]; },
    text: () => write(file()),
    take(text, { by = 'person' } = {}) {
      T.look(null); const r = readSetup(text); if (r.error) return r.error; commit(); const had = X.sides.map(sign), id = file().id; leave(); head = readHead(r.file, r.setup); if (by === 'ai') head.was.id = id; else fresh.clear();
      X.useSetup(r.setup); if (by === 'ai') for (const s of X.sides) if (!had.includes(sign(s))) fresh.add(sign(s)); if (side()) fresh.delete(sign(side())); else at = 'battle'; mark(); commit(); return null;
    },
    look(text) {
      if (text === null) { if (own) { const o = own; back(o); own = null; back(o); settled = snap(); tell(); } return null; }
      const r = readSetup(text); if (r.error) return r.error; if (!own) { commit(); leave(); own = snap(); } head = readHead(r.file, r.setup); X.useSetup(r.setup); at = 'battle'; mark(); tell(); return null;
    },
    undo() { T.look(null); commit(); const u = undos.pop(); if (!u) return; back(u); settled = snap(); clearTimeout(timer); keepHead(); tell(); },
  };
  if (!head.was.id) head.was = { ...file(), battle: undefined }; // its id stays the same from here on
  return T;
}
