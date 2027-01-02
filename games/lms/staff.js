// Last Man Standing: your command crew (docs/lms/crew-gear.md). Chill only. No drawing, no page: the rules count, so every phone and
// the server agree, and it goes along with you (travel.js carryOf).
// Phex: each character has a tree of choices; "one can be placed as commander in charge. the others can take seats in the motherships
// chairs"; the trees give outfitting points, "the outfitting gives the stats"; "last lane is something unique. that should also be the
// seated crew skill"; their level needs XP and "is capped with the motherships level".
//
//   CREW, READY, MISSIONS       who there is, who can command from the start, and what unlocks the others
//   TREES[tree]                 { name, icon, at: [levels of its lines], skills: [nine places] }   a skill gives POINTS[line] for its place
//   opens(from, to)             may you go from that skill of a line to that one of the next (0 to 2; null: the first line)
//   UNIQUE[who]                 [{ id, name, about, tap }] two skills only they have: one of them at UNIQ_AT as commander, earlier in a seat
//   freshStaff()                { cmd, seats, crew: { who: { xp, trees, uniq, set } }, gear: { piece: xp }, found, goal: { who, from }, wait: { crew, trees, places }, redo, ships, flags: { flagship: { xp, way } } }   wait: seconds left, a flagship's way beside the places
//   cleanStaff(o)               from the network or a copy, rebuilt
//   crewLevel(p, who)           1 to the ship's level
//   boostOf(ship, level)        how much faster they learn when they are behind
//   pointsOf(c, level)          { place: n } the outfitting points their skills give
//   uniquesOf(p)                the unique skills that work now: [{ who, id, n }]
//   leadOf(p, f)                what the flagship of that fleet is worth now (flagships.js leadFrom); null outside Chill
//   passStaff(st, s)            s seconds go by, also while you are away
//   installStaff(g, { ev, yes, no, near })
//     g.crew(pid, m)            the one command. m.do: pick { who, tree, skill } · uniq { who, n } · redo { who } · crew { cmd, seats: [{ who, skill }] } ·
//                               seat { i, who, skill } (an empty one) · fit { place, set: [three pieces or null] } · mission { who } · talk { who } · way { flag, n } · dock { sid } · undock
//     g.staffXp(pid, n, e)      what you do teaches them (the rules call it with every event that brings XP)
//     g.findPiece(pid, id)      the server's: a piece of 3 points found; found again it gains a level
//     g.staffTick(dt)
import { levelAt, XP_MAX } from './levels.js';
import { PLACES, PLACE_IDS, PIECES, SHIPS, costOf, boonOf, sumBoons, pieceLevel, GEAR_NEED, GEAR_TOP } from './fittings.js';
import { FLAG_KEYS, rankOf, rankAt, upOf, addUp, cleanRanks } from './ranks.js';
import { WAY_AT, isFlag, leadFrom } from './flagships.js';
import { STEP } from './repair.js';
import { t as txt } from '../../ui/text.js';

export const CREW = Object.freeze(['warrior', 'punk-man', 'punk-woman', 'mechanic', 'captain', 'raider', 'green-man', 'femme-fatale', 'polar-bear', 'delinda', 'doge']);
export const READY = Object.freeze(['warrior', 'punk-man', 'punk-woman']);   // they fight the pirates in the opening film
// One simple mission each (Phex: "we make this pretty simple connected to a mission to unlock their commanding skill"): do a thing so many
// times, counted from when you begin it. What and how many: choices. Nova's is the repair at the start.
export const MISSIONS = Object.freeze({
  mechanic: { deed: 'repair', n: 1, text: txt('Repair your ship with Nova') },
  captain: { deed: 'pirates', n: 10, text: txt('Shoot down {n} pirates', { n: 10 }) },
  raider: { deed: 'miner', n: 1500, text: txt('Bring home {n} resources', { n: 1500 }) },
  'green-man': { deed: 'traveller', n: 5, text: txt('Jump to another system {n} times', { n: 5 }) },
  'femme-fatale': { deed: 'hunter', n: 3, text: txt('Beat {n} monsters', { n: 3 }) },
  'polar-bear': { deed: 'builder', n: 4, text: txt('Build or raise {n} structures', { n: 4 }) },
  delinda: { deed: 'restorer', n: 1, text: txt('Repair an ancient ruin') },
  doge: { deed: 'finder', n: 3, text: txt('Open {n} treasures', { n: 3 }) },
});

export const POINTS = Object.freeze([2, 3, 4]), UNIQ_AT = 15, SEAT_AT = Object.freeze([2, 3]), SEATS = Object.freeze([3, 6, 9, 14]);   // SEAT_AT: the crew rank each skill works from in a seat (Proven, Veteran). SEATS: the ship level each chair opens at, as in the bridge
// every place once in every line (2 + 3 + 4 points fill one place), and it can always be walked straight down: a, b, c / a, c, b / c, a, b
const tree = (name, icon, at, [a, b, c]) => Object.freeze({ name, icon, at: Object.freeze(at), skills: Object.freeze([a, b, c, a, c, b, c, a, b]) });
export const TREES = Object.freeze({
  war: tree(txt('War'), 'attack', [4, 8, 12], ['dart', 'lance', 'ward']),
  work: tree(txt('Work'), 'build', [3, 7, 11], ['ship', 'refinery', 'observ']),
  travel: tree(txt('Travel'), 'galaxy', [2, 6, 10], ['bridge', 'engine', 'hangar']),
});
export const TREE_IDS = Object.freeze(Object.keys(TREES));
export const opens = (from, to) => from === null || Math.abs(from - to) <= 1;

const skill = (id, name, about, tap = false) => Object.freeze({ id, name, about, tap });
export const UNIQUE = Object.freeze({
  mechanic: [skill('torque', txt('Big Torque'), txt('Your mothership repairs itself in a fight.')), skill('parts', txt('Spare parts'), txt('A beaten fleet starts again with some of its ships.'))],
  warrior: [skill('laststand', txt('Last stand'), txt('A fleet down to a tenth of its ships hits twice as hard.')), skill('duel', txt('Duel'), txt('Stronger when one fleet fights one fleet.'))],
  captain: [skill('cleanretreat', txt('Clean retreat'), txt('Your fleets retreat without losing ships.')), skill('pincer', txt('Pincer'), txt('Two of your fleets in one fight hit harder.'))],
  raider: [skill('farsight', txt('Farsight'), txt('The richest deposits and treasures are marked for you.')), skill('boarding', txt('Boarding'), txt('A fleet you beat leaves you some ore.'))],
  'femme-fatale': [skill('lastword', txt('Last Word'), txt('A fleet of yours that falls takes ships with it.')), skill('charm', txt('Charm'), txt('Once a fight, one enemy fleet holds its fire for 2 seconds.'), true)],
  'green-man': [skill('failsafe', txt('Failsafe'), txt('Once a day, a fleet about to fall is beamed home.')), skill('straybeam', txt('Stray beam'), txt('One teleport a day costs no energy.'))],
  'punk-man': [skill('loudmouth', txt('Loudmouth'), txt('Monsters turn to the fleet you choose.'), true), skill('encore', txt('Encore'), txt('Speed up twice in a row.'))],
  'punk-woman': [skill('keepaway', txt('Keep Away'), txt('Who attacks your mothership gets hurt.')), skill('plug', txt('Pull the plug'), txt('An enemy fleet you choose loses its effect for 10 seconds.'), true)],
  'polar-bear': [skill('thirdarm', txt('Third arm'), txt('Every 4 hours, the next two things you build need no logistics.'), true), skill('honey', txt('Honey barrel'), txt('Ships near your mothership slowly heal.'))],
  delinda: [skill('mindcrown', txt('Mindcrown'), txt('You see where an enemy fleet is heading.')), skill('calm', txt('Calm mind'), txt('Monsters don\'t notice your miners.'))],
  doge: [skill('moon', txt('To the Moon'), txt('Treasures hold more Dot Coins.')), skill('diamond', txt('Diamond hands'), txt('Once a day, a monster leaves you two treasures.'))],
});

// real time, in seconds: they pass while you are away too, as the points do (points.js passPoints)
export const WAIT = Object.freeze({ crew: 24 * 3600, place: 8 * 3600, trees: 7 * 24 * 3600, dock: 60 });
// how long a skill rests after it worked (Phex on Third arm: "yes give it a cooldown"; the times are choices). Charm: once a fight
const DAY = 24 * 3600;
export const SKILL_WAIT = Object.freeze({ thirdarm: 4 * 3600, loudmouth: 300, plug: 600, failsafe: DAY, straybeam: DAY, diamond: DAY });
// what each does, all small (choices): torque, honey: a share of the hull, of a full fleet, a second · parts, last, word: a share of the ships ·
// duel, pincer, keep, moon: times as much · ore: for a Lance beaten · charm, plug: seconds (charm was 5: that decided every fight of one against one, worth 67% more ships; 2 is worth 25%, and next to nothing between more fleets) · arm: how many things
export const DO_SKILL = Object.freeze({ torque: 0.003, parts: 0.2, last: 0.1, duel: 1.1, pincer: 1.05, ore: 0.5, word: 0.1, charm: 2, plug: 10, keep: 1.5, honey: 0.002, honeyR: 700, moon: 1.25, arm: 2 });
export const TREES_COST = 400;   // Dot Coins for new trees before the week is over, double for each one more in that week (choice: about what a busy player earns in a week)
export const CATCH_UP = 0.25;    // XP more for each level behind the ship's level less 2 (Phex's rule; the quarter is a choice)
export const boostOf = (ship, level) => 1 + CATCH_UP * Math.max(0, ship - 2 - level);

const openPlace = () => [null, null, null], freshSet = () => Object.fromEntries(PLACE_IDS.map((k) => [k, openPlace()]));
export const freshOne = () => ({ xp: 0, trees: { war: [], work: [], travel: [] }, uniq: null, set: freshSet() });
export const freshStaff = () => ({ cmd: READY[0], seats: SEATS.map(() => null), crew: Object.fromEntries(READY.map((w) => [w, freshOne()])), gear: {}, found: {}, goal: null, wait: { crew: 0, trees: 0, places: {}, skills: {} }, redo: 0, rank: {}, up: {}, ships: { dart: 0, lance: 0, ward: 0 }, flags: Object.fromEntries(FLAG_KEYS.map((k) => [k, { xp: 0, way: null }])) });

const num = (v, top = XP_MAX) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), top) : 0), obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const cleanWalk = (w) => { const out = []; if (Array.isArray(w)) for (const s of w.slice(0, 3)) { if (![0, 1, 2].includes(s) || !opens(out.at(-1) ?? null, s)) break; out.push(s); } return out; };
const cleanSet = (o) => Object.fromEntries(PLACE_IDS.map((k) => [k, PLACES[k].spots.map((s, i) => { const id = obj(o)[k]?.[i]; return PIECES[id]?.place === k && PIECES[id].spot === s.id ? id : null; })]));
export function cleanStaff(o) {
  if (!o || typeof o !== 'object') return freshStaff();
  const out = freshStaff(), crew = obj(o.crew), seats = new Set();
  for (const w of CREW) if (crew[w] && typeof crew[w] === 'object') {
    const c = crew[w], t = obj(c.trees);
    out.crew[w] = { xp: num(c.xp), trees: Object.fromEntries(TREE_IDS.map((k) => [k, cleanWalk(t[k])])), uniq: [0, 1].includes(c.uniq) ? c.uniq : null, set: cleanSet(c.set) };
  }
  if (out.crew[o.cmd]) out.cmd = o.cmd;
  out.seats = SEATS.map((_, i) => { const s = Array.isArray(o.seats) ? o.seats[i] : null; if (!s || !out.crew[s.who] || s.who === out.cmd || seats.has(s.who) || ![0, 1].includes(s.skill)) return null; seats.add(s.who); return { who: s.who, skill: s.skill }; });
  for (const id of Object.keys(PIECES)) { const n = num(obj(o.gear)[id], GEAR_NEED[GEAR_TOP]); if (n) out.gear[id] = n; if (PIECES[id].cost === 3 && obj(o.found)[id]) out.found[id] = 1; }
  const q = o.goal; if (q && MISSIONS[q.who] && !out.crew[q.who]) out.goal = { who: q.who, from: num(q.from, 1e9) };
  const u = obj(o.wait), left = (v, top) => num(v, top); out.wait = { crew: left(u.crew, WAIT.crew), trees: left(u.trees, WAIT.trees), places: {}, skills: {} }; for (const k of Object.keys(SKILL_WAIT)) { const n = left(obj(u.skills)[k], SKILL_WAIT[k]); if (n) out.wait.skills[k] = n; } for (const k of [...PLACE_IDS, ...FLAG_KEYS]) { const n = left(obj(u.places)[k], WAIT.place); if (n) out.wait.places[k] = n; }
  const arm = num(o.arm, DO_SKILL.arm); if (arm) out.arm = arm;
  out.redo = num(o.redo, 20); for (const k of SHIPS) out.ships[k] = num(obj(o.ships)[k]);
  for (const k of FLAG_KEYS) { const q = obj(obj(o.flags)[k]); out.flags[k] = { xp: num(q.xp), way: [0, 1].includes(q.way) ? q.way : null }; }
  return cleanRanks(out, o, ['ship', ...SHIPS, ...FLAG_KEYS, ...Object.keys(out.crew)]);
}

// a phone's crew command, rebuilt from what it may hold (sync.js cleanArgs); the rules check whether it may be done
export function cleanCrewAsk(m) {
  if (!m || typeof m !== 'object') return null;
  const who = CREW.includes(m.who) ? m.who : null, n = Number.isInteger(m.n) ? m.n : null, skill = Number.isInteger(m.skill) ? m.skill : null, piece = (id) => id === null || Object.hasOwn(PIECES, id);
  switch (m.do) {
    case 'pick': return who && TREES[m.tree] && skill !== null ? { do: 'pick', who, tree: m.tree, skill } : null;
    case 'uniq': return who && n !== null ? { do: 'uniq', who, n } : null;
    case 'redo': case 'mission': case 'talk': return who ? { do: m.do, who } : null;
    case 'crew': return CREW.includes(m.cmd) && Array.isArray(m.seats) && m.seats.length <= SEATS.length && m.seats.every((s) => s === null || (CREW.includes(s?.who) && Number.isInteger(s.skill))) ? { do: 'crew', cmd: m.cmd, seats: m.seats.map((s) => s && { who: s.who, skill: s.skill }) } : null;
    case 'seat': return who && Number.isInteger(m.i) && skill !== null ? { do: 'seat', i: m.i, who, skill } : null;
    case 'fit': return Object.hasOwn(PLACES, m.place) && Array.isArray(m.set) && m.set.length === 3 && m.set.every(piece) ? { do: 'fit', place: m.place, set: [...m.set] } : null;
    case 'use': return Object.values(UNIQUE).flat().some((u) => u.tap && u.id === m.id) ? { do: 'use', id: m.id, fid: Number.isInteger(m.fid) ? m.fid : null } : null;
    case 'way': return isFlag(m.flag) && [0, 1].includes(n) ? { do: 'way', flag: m.flag, n } : null;
    case 'dock': return { do: 'dock', sid: Number.isInteger(m.sid) ? m.sid : null };
    case 'undock': return { do: 'undock' };
    default: return null;
  }
}

export const shipLevel = (p) => levelAt(p.xp ?? 0);
export const crewLevel = (p, who) => Math.min(levelAt(p.staff?.crew[who]?.xp ?? 0), shipLevel(p));
// the level a rank looks at, of any of its keys (ranks.js)
export const levelOfKey = (p, key) => (key === 'ship' ? shipLevel(p) : SHIPS.includes(key) || isFlag(key) ? Math.min(levelAt(isFlag(key) ? p.staff.flags[key].xp : p.staff.ships[key]), shipLevel(p)) : crewLevel(p, key));
export const promotion = (p, key) => (p.staff ? upOf(p.staff, key, levelOfKey(p, key)) : null);
const QUICK = 0.75;   // Elite: their skills rest a quarter less
export function pointsOf(c, level) {
  const out = {};
  for (const k of TREE_IDS) c.trees[k].forEach((s, line) => { if (level < TREES[k].at[line]) return; const place = TREES[k].skills[line * 3 + s]; out[place] = (out[place] ?? 0) + POINTS[line]; });
  return out;
}
export function uniquesOf(p) {
  const st = p.staff; if (!st) return [];
  const out = [], c = st.crew[st.cmd]; if (c?.uniq != null && crewLevel(p, st.cmd) >= UNIQ_AT) out.push({ who: st.cmd, ...UNIQUE[st.cmd][c.uniq] });
  st.seats.forEach((s, i) => { if (s && shipLevel(p) >= SEATS[i] && rankOf(st, s.who) >= SEAT_AT[s.skill]) out.push({ who: s.who, ...UNIQUE[s.who][s.skill] }); });
  return out;
}

// where a place's gear counts: a ship type for its own, everything else for the mothership and all you do
export const roomOpen = (place, ship) => ship >= ({ refinery: 4, engine: 8, observ: 11 }[place] ?? 1);
// what may be fitted: a piece of 2 points at Proven, of 3 at Veteran and only when found. A ship type has its own rank, a room the mothership's
export function mayFit(p, id) {
  const P = PIECES[id], ship = shipLevel(p); if (!P) return '?';
  if (!roomOpen(P.place, ship)) return txt('This room is not open yet');
  if (rankOf(p.staff, SHIPS.includes(P.place) ? P.place : 'ship') < P.cost) return P.cost === 2 ? txt('Needs the rank Proven') : txt('Needs the rank Veteran');
  if (P.cost === 3 && !p.staff.found[id]) return txt('You have not found it yet');
  return '';
}
const memo = new WeakMap();
// { dart: {...}, lance: {...}, ward: {...}, all: {...} }: what the fitted gear gives now
export function boonsOf(p) {
  const st = p.staff; if (!st) return null;
  const ship = shipLevel(p), had = memo.get(st); if (had?.ship === ship) return had.is;
  const level = crewLevel(p, st.cmd), set = st.crew[st.cmd].set;
  const points = pointsOf(st.crew[st.cmd], level), is = { all: [], skills: new Set(uniquesOf(p).map((u) => u.id)) };
  for (const place of PLACE_IDS) {
    const ids = set[place].filter((id) => id && !mayFit(p, id)), list = []; let left = points[place] ?? 0;
    for (const id of ids) if (PIECES[id].cost <= left) { left -= PIECES[id].cost; list.push(...boonOf(id, st.gear[id], rankOf(st, SHIPS.includes(place) ? place : 'ship') >= 4)); }
    if (SHIPS.includes(place)) is[place] = sumBoons(list); else is.all.push(...list);
  }
  is.all = sumBoons(is.all); memo.set(st, { ship, is }); return is;
}
const leads = new WeakMap();
export function leadOf(p, f) {
  const st = p?.staff, k = f?.flag; if (!st || !st.flags[k]) return null;
  let all = leads.get(st); if (!all) leads.set(st, all = {});
  return all[k] ??= leadFrom(rankOf(st, k), st.flags[k].way, k);
}
const touch = (st) => { memo.delete(st); leads.delete(st); };
// one number of them as a factor: 1.03 for +3 %, 0.97 for a wait that is 3 % shorter
export const factor = (p, key, type = 'all') => { const n = boonsOf(p)?.[type]?.[key] ?? 0; return n ? 1 + (['boostWait', 'comeback', 'build', 'teleport', 'jump', 'epWait', 'mpWait'].includes(key) ? -n : n) / 100 : 1; };
// what your fitted gear counts in your power: 30 for each of its points, a fifth of that more for each level (choices)
export const gearPower = (p) => (p?.staff ? Object.values(p.staff.crew[p.staff.cmd].set).flat().reduce((n, id) => n + (id ? PIECES[id].cost * (30 + 6 * (pieceLevel(p.staff.gear[id]) - 1)) : 0), 0) : 0);
export const hasUnique = (p, id) => !!p?.staff && boonsOf(p).skills.has(id);
export const restOf = (p, id) => SKILL_WAIT[id] * (uniquesOf(p).some((u) => u.id === id && rankOf(p.staff, u.who) >= 4) ? QUICK : 1);
// a skill that rests after it worked: may it now, and then it does
export const spend = (p, id) => { if (!hasUnique(p, id) || p.staff.wait.skills[id] > 0) return false; p.staff.wait.skills[id] = restOf(p, id); return true; };
export const more = (p, key) => Math.floor(boonsOf(p)?.all?.[key] ?? 0);

export function passStaff(st, s) {
  const w = st.wait; if (w.crew > 0) w.crew = Math.max(0, w.crew - s);
  if (w.trees > 0 && (w.trees = Math.max(0, w.trees - s)) === 0) st.redo = 0;
  for (const o of [w.places, w.skills]) for (const k of Object.keys(o)) if ((o[k] -= s) <= 0) delete o[k];
  return st;
}
export const redoCost = (st) => (st.wait.trees > 0 ? TREES_COST * 2 ** Math.max(0, st.redo - 1) : 0);
export const goalNews = (p) => { const q = p.staff?.goal, M = q && MISSIONS[q.who]; return M ? { who: q.who, n: Math.min(M.n, Math.max(0, (p.deeds?.[M.deed] ?? 0) - q.from)), of: M.n } : null; };
// how likely a piece of 3 points is in what you open or beat (choices): a Warden always leaves one, a treasure by the Dot Coins in it
export const FIND = Object.freeze({ monster: 0.05, coins: Object.freeze([[150, 1], [60, 0.3], [25, 0.1]]) });
const FIGHTS = new Set(['kill', 'msDown', 'monsterDown', 'pirateDown']);

export function installStaff(g, { ev, yes, no }) {
  Object.assign(g, { factor, more, hasUnique });   // for economy.js, build.js and war.js, which this file's imports load first
  const calm = (p) => !g.battles.some((b) => b.ms === p.id) && !p.fleets.some((f) => f.battle || f.state === 'monster');
  const docked = (p) => p.docked === true, mine = (p, who) => p.staff.crew[who];
  const DOCK = txt('Dock at a station first'), FIGHT = txt('Not during a fight'), wait = (s) => txt('Possible again in {h} h', { h: Math.ceil(s / 3600) });
  // a place's pieces, checked: each in its own spot, all of them paid with the points there are
  const fits = (p, who, place, set) => {
    if (!PLACES[place] || !Array.isArray(set) || set.length !== 3) return '?';
    for (const [i, id] of set.entries()) { if (id === null) continue; if (PIECES[id]?.place !== place || PIECES[id].spot !== PLACES[place].spots[i].id) return '?'; const why = mayFit(p, id); if (why) return why; }
    return costOf(set.filter(Boolean)) > (pointsOf(mine(p, who), crewLevel(p, who))[place] ?? 0) ? txt('Not enough outfitting points') : '';
  };
  const up = (p, key, deed, n) => { if (addUp(p.staff, key, levelOfKey(p, key), deed, n, g.rand)) { touch(p.staff); ev({ type: 'promoted', pid: p.id, key, rank: rankOf(p.staff, key) }); } };
  const serving = (p) => [p.staff.cmd, ...p.staff.seats.filter(Boolean).map((s) => s.who)];
  const DO = {
    pick(p, { who, tree, skill }) {
      const c = mine(p, who), T = TREES[tree]; if (!c || !T || ![0, 1, 2].includes(skill)) return '?';
      const walk = c.trees[tree], line = walk.length; if (line >= T.at.length) return '?';
      if (crewLevel(p, who) < T.at[line]) return txt('Opens at crew level {n}', { n: T.at[line] });
      if (!opens(walk.at(-1) ?? null, skill)) return txt('No way from the skill above');
      walk.push(skill); return '';
    },
    uniq(p, { who, n }) { const c = mine(p, who); if (!c || ![0, 1].includes(n) || c.uniq !== null) return '?'; if (crewLevel(p, who) < UNIQ_AT) return txt('Opens at crew level {n}', { n: UNIQ_AT }); c.uniq = n; return ''; },
    // all three trees of one character from the start again: one free in a week for the whole crew (Phex), sooner for Dot Coins
    redo(p, { who }) {
      const c = mine(p, who), st = p.staff; if (!c || (c.uniq === null && TREE_IDS.every((k) => !c.trees[k].length))) return '?';
      if (!docked(p)) return DOCK;
      const cost = redoCost(st); if (p.pts.coins < cost) return txt('It costs {n} Dot Coins', { n: cost });
      p.pts.coins -= cost; if (!st.wait.trees) st.wait.trees = WAIT.trees; st.redo++;
      c.trees = { war: [], work: [], travel: [] }; c.uniq = null; return '';
    },
    crew(p, { cmd, seats }) {
      const st = p.staff, ship = shipLevel(p); if (!mine(p, cmd) || !Array.isArray(seats)) return '?';
      if (!docked(p)) return DOCK; if (st.wait.crew > 0) return wait(st.wait.crew);
      const used = new Set([cmd]), out = SEATS.map((at, i) => { const s = seats[i]; if (!s) return null; if (ship < at || !mine(p, s.who) || used.has(s.who) || ![0, 1].includes(s.skill)) return false; used.add(s.who); return { who: s.who, skill: s.skill }; });
      if (out.includes(false)) return '?';
      if (cmd === st.cmd && JSON.stringify(out) === JSON.stringify(st.seats)) return '?';
      st.cmd = cmd; st.seats = out; st.wait.crew = WAIT.crew; return '';
    },
    seat(p, { i, who, skill }) {   // filling an empty one needs no dock and begins no wait
      const st = p.staff; if (!(i in SEATS) || st.seats[i] || !mine(p, who) || ![0, 1].includes(skill) || st.cmd === who || st.seats.some((s) => s?.who === who)) return '?';
      if (shipLevel(p) < SEATS[i]) return txt('Opens at ship level {n}', { n: SEATS[i] });
      st.seats[i] = { who, skill }; return '';
    },
    fit(p, { place, set }) {
      const st = p.staff, had = PLACES[place] && mine(p, st.cmd).set[place], why = fits(p, st.cmd, place, set); if (why) return why;
      if (had.every((id, i) => id === set[i])) return '?';
      if (had.some((id, i) => id && id !== set[i])) { if (!docked(p)) return DOCK; if (st.wait.places[place] > 0) return wait(st.wait.places[place]); st.wait.places[place] = WAIT.place; }
      mine(p, st.cmd).set[place] = [...set]; return '';
    },
    // a flagship's way: the first time at once, the other one later needs the dock and a place's wait
    way(p, { flag, n }) {
      const q = p.staff.flags[flag], w = p.staff.wait.places; if (!q || ![0, 1].includes(n) || q.way === n) return '?';
      if (rankOf(p.staff, flag) < WAY_AT) return txt('Needs the rank Veteran');
      if (q.way !== null) { if (!docked(p)) return DOCK; if (w[flag] > 0) return wait(w[flag]); w[flag] = WAIT.place; }
      q.way = n; return '';
    },
    mission(p, { who }) { const M = MISSIONS[who]; if (!M || mine(p, who) || who === 'mechanic') return '?'; p.staff.goal = { who, from: p.deeds[M.deed] ?? 0 }; return ''; },
    dock(p, { sid }) {
      if (docked(p) || p.docking) return '?'; if (!calm(p)) return FIGHT; if (p.tpTo) return txt('Your ship is on its way');
      if (sid == null) { if (g.dock !== p.team) return txt('No station of your team here'); } else { const s = (g.structs ?? []).find((q) => q.id === sid); if (!s || s.kind !== 'station' || s.team !== p.team || !s.built) return txt('No station of your team here'); }
      p.docking = { sid: sid ?? null, left: WAIT.dock }; ev({ type: 'docking', pid: p.id, team: p.team, x: p.x, y: p.y }); return '';
    },
    // the skills you tap. fid: the enemy's fleet, or for Loudmouth one of yours that fights a monster
    use(p, { id, fid }) {
      if (!hasUnique(p, id)) return '?'; if (p.staff.wait.skills[id] > 0) return txt('Ready again in {n} min', { n: Math.ceil(p.staff.wait.skills[id] / 60) });
      const f = g.F(fid), b = f?.battle ? g.B(f.battle) : null, foe = !!b && g.hostile(f.owner, p.id) && p.fleets.some((q) => q.battle === b.id);
      if (id === 'thirdarm') p.staff.arm = DO_SKILL.arm;
      else if (id === 'charm') { if (!foe) return txt('Choose an enemy fleet in your fight'); if (b.charm?.includes(p.id)) return txt('Once a fight'); (b.charm ??= []).push(p.id); f.charmUntil = g.T + DO_SKILL.charm; }
      else if (id === 'plug') { if (!foe) return txt('Choose an enemy fleet in your fight'); f.jamUntil = g.T + DO_SKILL.plug; }
      else if (id === 'loudmouth') { const m = f?.owner === p.id && f.state === 'monster' ? g.monsters.find((q) => q.id === f.mon) : null; if (!m) return txt('Choose a fleet of yours that fights a monster'); m.loud = f.id; }
      else return '?';
      if (SKILL_WAIT[id]) p.staff.wait.skills[id] = restOf(p, id);
      ev({ type: 'skill', pid: p.id, team: p.team, id, fid: fid ?? null, x: f?.x ?? p.x, y: f?.y ?? p.y }); return '';
    },
    talk(p, { who }) { if (!mine(p, who) || promotion(p, who)?.deed !== 'talk' || !promotion(p, who).open) return '?'; up(p, who, 'talk', 1); return ''; },   // you talked with them: only counts while that is what their promotion asks for
    undock(p) { if (!docked(p) && !p.docking) return '?'; p.docked = false; p.docking = null; return ''; },
  };
  const FREE = new Set(['use', 'mission', 'dock', 'undock', 'pick', 'uniq', 'talk']);
  g.crew = (pid, m) => {
    const p = g.P(pid); if (!p?.staff || p.away || p.merc || !Object.hasOwn(DO, m?.do)) return no('?');
    if (!FREE.has(m.do) && !calm(p)) return no(FIGHT);
    const why = DO[m.do](p, m); if (why) return no(why);
    touch(p.staff); return yes({});
  };
  g.staffXp = (pid, n, e) => {
    const p = g.P(pid), st = p?.staff; if (!st || !(n > 0)) return;
    const ship = shipLevel(p), learn = (who, k) => { const c = st.crew[who], had = crewLevel(p, who); c.xp = Math.min(XP_MAX, c.xp + Math.ceil(n * k * boostOf(ship, levelAt(c.xp)))); const now = crewLevel(p, who); if (now > had) { touch(st); ev({ type: 'crewUp', pid, who, level: now }); } };
    learn(st.cmd, 1); for (const s of st.seats) if (s) learn(s.who, 0.5);
    const fight = FIGHTS.has(e?.type), set = st.crew[st.cmd].set, out = SHIPS.filter((k) => p.fleets.some((f) => f.type === k && f.state !== 'home'));
    if (fight) for (const k of out) st.ships[k] = Math.min(XP_MAX, st.ships[k] + Math.ceil(n / out.length * 2));   // twice: fights are a part of what you do (choice)
    if (fight) { const led = FLAG_KEYS.filter((k) => p.fleets.some((f) => f.flag === k && f.state !== 'home')); for (const k of led) st.flags[k].xp = Math.min(XP_MAX, st.flags[k].xp + Math.ceil(n / led.length * 2)); }
    for (const place of PLACE_IDS) if (SHIPS.includes(place) ? fight && out.includes(place) : place === 'ship' ? fight : !fight) for (const id of set[place]) if (id) st.gear[id] = Math.min(GEAR_NEED[GEAR_TOP], (st.gear[id] ?? 0) + n);
    touch(st);
  };
  // what you did (points.js deedsOf), for the promotions: your mothership's, and of those who serve
  g.staffDeed = (pid, deed, n) => { const p = g.P(pid); if (!p?.staff || p.away) return; up(p, 'ship', deed, n); for (const who of serving(p)) up(p, who, deed, n); if (deed === 'pirates') { const k = SHIPS.find((t) => { const q = promotion(p, t); return q?.open && q.deed === 'print'; }); if (k) up(p, k, 'print', n); } };
  // a fight won, types: the ships that were in it and the flagships that led them
  const flew = (types) => [...new Set(types)].filter((k) => SHIPS.includes(k) || isFlag(k));
  g.staffWon = (pid, types) => { const p = g.P(pid); if (p?.staff) for (const k of flew(types)) up(p, k, 'win', 1); };
  // a monster you fought is beaten: with which ships, was it a Warden, and with a teammate?
  g.staffBeast = (pid, types, warden, together) => {
    const p = g.P(pid); if (!p?.staff) return; g.staffWon(pid, types); for (const k of flew(types)) { up(p, k, 'beast', 1); if (warden) up(p, k, 'warden', 1); }
    if (warden) { up(p, p.staff.cmd, 'wardenCmd', 1); if (together) up(p, 'ship', 'wardenTeam', 1); }
    luck(p, warden ? 1 : FIND.monster);
  };
  // a treasure opened; coins: how rare it was (points.js COINS)
  g.staffOpen = (pid, coins) => { const p = g.P(pid); if (!p?.staff) return; for (const who of serving(p)) up(p, who, 'lost', 1); const k = FLAG_KEYS.find((f) => { const q = promotion(p, f); return q?.open && q.deed === 'part'; }); if (k) up(p, k, 'part', 1); luck(p, FIND.coins.find(([n]) => coins >= n)?.[1] ?? 0); };
  // the strongest pieces are found: one you do not have yet before one again
  function luck(p, k) {
    if (!(k > 0) || g.rand() >= k) return; const all = Object.keys(PIECES).filter((id) => PIECES[id].cost === 3), left = all.filter((id) => !p.staff.found[id]), from = left.length ? left : all;
    g.findPiece(p.id, from[Math.floor(g.rand() * from.length)]);
  }
  g.findPiece = (pid, id) => {
    const p = g.P(pid), st = p?.staff; if (!st || PIECES[id]?.cost !== 3) return no('?');
    const again = !!st.found[id]; if (again) { const at = pieceLevel(st.gear[id]); if (at < GEAR_TOP) st.gear[id] = GEAR_NEED[at + 1]; } st.found[id] = 1; touch(st);
    ev({ type: 'pieceFound', pid, id, again }); return yes({ again });
  };
  g.staffTick = (dt) => {
    for (const p of g.players) {
      const st = p.staff; if (!st || p.away) continue;
      passStaff(st, dt);
      if (!p.defeated && p.hull < g.hullMax) {   // repair drones out of a fight, Big Torque in one
        const k = calm(p) ? (boonsOf(p).all.mend > 0 ? boonsOf(p).all.mend / 100 / 60 : 0) : hasUnique(p, 'torque') ? DO_SKILL.torque : 0; if (k) p.hull = Math.min(g.hullMax, p.hull + g.hullMax * k * dt);
      }
      if (hasUnique(p, 'honey')) for (const f of p.fleets) if (f.ships > 0 && !f.battle && f.state !== 'monster' && f.state !== 'home' && f.ships < g.capOf(f.type) && Math.hypot(f.x - p.x, f.y - p.y) < DO_SKILL.honeyR) { f.heal = (f.heal ?? 0) + g.capOf(f.type) * DO_SKILL.honey * dt; if (f.heal >= 1) { f.heal -= 1; f.ships++; } }
      if (p.docking) {
        if (!calm(p) || p.tpTo) { p.docking = null; ev({ type: 'dockStop', pid: p.id, x: p.x, y: p.y }); }
        else if ((p.docking.left -= dt) <= 0) {
          const s = p.docking.sid === null ? null : (g.structs ?? []).find((q) => q.id === p.docking.sid && q.built); const lost = p.docking.sid !== null && !s; p.docking = null;
          if (!lost) { p.docked = true; ev({ type: 'docked', pid: p.id, sid: s?.id ?? null, x: p.x, y: p.y }); }
        }
      } else if (p.docked && !calm(p)) p.docked = false;
      if (!st.crew.mechanic && (p.fix === STEP.done || (p.fix == null && p.xp > 0))) { st.crew.mechanic = freshOne(); ev({ type: 'crewJoins', pid: p.id, who: 'mechanic' }); }
      const q = goalNews(p); if (q && q.n >= q.of) { st.crew[q.who] = freshOne(); st.goal = null; ev({ type: 'crewJoins', pid: p.id, who: q.who }); }
    }
  };
}
