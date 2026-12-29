// The battle simulator's battles (docs/lms/battles.md, "The simulator"): two to four sides that meet at once, fought
// by Last Man Standing's own rules (games/lms/rules.js) on an empty map. No DOM.
//
//   SIZES                      Duel to Giant: { v, word }, v fleets on every side: the fixed points of the slider
//   side = { team, ships, flag, mix, n: { dart, lance, ward } }    flag: a flagship's modifier, or 'mix' (all five in turn); mix: one of MIXES
//   resize(side, n)            it has n fleets now, 1 to MAX_N, of the same mix
//   count(side)                its fleets
//   clean(side, was)           a side put right (from storage, from a link): at least one fleet, ships its colour may fly
//   apart(sides)               each side its own colour: one that has an earlier side's gets a free one
//   MIXES                      what a side's fleets are made of: { id, name, icon, of: { dart, lance, ward } } shares
//   mixed(n, mix)              n fleets in those shares: { dart, lance, ward }
//   HP, HP_MAX, HP_FIRST       how many times the game's hit points a ship can have here: the slider's fixed points, its end, and what it starts with
//   MATHS                      by which rules it is fought: 'today' the game's own, 'pools' the test for large battles (pools.js)
//   CREWS                      how many ships a fleet has, by its type: 'size' as in the game (RULES.size: 40 Darts, 20 Lances, 10 Wards), 'even' 20 of each
//   shipsOf(side, crew)        all its ships
//   createBattle(sides, seed, hp, maths, crew, late) { g, step(dt), key, sides, fleets: [side 0's, ...], left(i), of(i), tally(i) }   g: the game, already fighting;
//                              key: that fight (fights.js); left(i) of of(i): side i's ships that were not lost; tally(i): { survivors, retreated, lost },
//                              still in the fight, gone home with a beaten fleet, and shot down; me: your
//                              player's id, the first of side 0; mine(): your fleets, five at most: [{ f, ships, all: it came with, out: beaten, away: it left; ships: with so many left }]; maths: which rules; pools: null, or { pools, ms }: them, and what their last tick took; cost: what a step takes (cost.js)
import { createGame, FLAG_IDS, RULES, TYPE_IDS } from '../lms/rules.js';
import { FLEETS, fleetOk, TEAM_FLEETS } from '../lms/fleets.js';
import { fightsOf } from '../lms/fights.js';
import { createCost } from './cost.js';
import { bonusOf, createLate } from './late.js';
import { grown } from './pools.js';
import { poolFight } from './pool-fight.js';

//                              late: { how, level } who joins the running fight (late.js), also battle.late, to be set in the fight; join(level): your fleets
//                              that are not in it come in full, with that account; leave(): they retreat; both -> how many; came, went: players so far
export const MAX_SIDES = 4, PER = 5;   // four: the game has four colours, all each other's enemies (Phex, 2026-12-25: "can we rander 4 factions")
export const MAX_N = 3000;   // no limit asked for (Phex, 2026-12-26: "simply dont limit it"); this is where a side's setting up takes seconds
const N = (dart, lance, ward) => Object.freeze({ dart, lance, ward });
export const SIZES = Object.freeze([[1, 'Duel'], [3, 'Skirmish'], [10, 'Battle'], [30, 'Mass'], [100, 'Huge'], [300, 'Giant']].map(([v, word]) => Object.freeze({ v, word })));
export const MIXES = Object.freeze([{ id: 'mixed', name: 'Mixed', icon: 'modifier', of: N(1, 1, 1) }, { id: 'darts', name: 'Darts', icon: 'dart', of: N(1, 0, 0) }, { id: 'lances', name: 'Lances', icon: 'lance', of: N(0, 1, 0) }, { id: 'wards', name: 'Wards', icon: 'ward', of: N(0, 0, 1) }]);
export function mixed(n, { of }) {   // what does not divide goes to the first
  const all = TYPE_IDS.reduce((a, t) => a + of[t], 0), out = {}; let left = n;
  for (const t of TYPE_IDS) left -= out[t] = Math.floor(n * of[t] / all);
  for (const t of TYPE_IDS) if (left > 0 && of[t]) { out[t]++; left--; }
  return out;
}
export const HP = Object.freeze([1, 3, 10, 30]), HP_MAX = 30, HP_FIRST = 3;   // Phex, 2026-12-25: "battle itself needs to last longer. can we have hitpoint multipliers set to 10x?"
export const MATHS = Object.freeze(['today', 'pools']);
// Phex, 2026-12-27: "some ratio between [Wards], lances, and darts would make sense? Meaning one [Ward] is way larger, so you got technically
// less, basically setting the numbers of the darts higher and reducing the hit points based on it". So many ships stand for one of the
// game's: 40 Darts, 20 Lances, 10 Wards, and each is that much weaker or stronger. A full fleet is worth what it was
export const CREWS = Object.freeze({ even: N(1, 1, 1), size: RULES.size });
export const shipsOf = (side, crew = 'size') => TYPE_IDS.reduce((a, t) => a + side.n[t] * RULES.cap * CREWS[crew][t], 0);
export const FLAG_CHOICES = Object.freeze(['mix', ...FLAG_IDS]);
const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const count = (side) => TYPE_IDS.reduce((a, t) => a + side.n[t], 0);

export const mixById = (id) => MIXES.find((m) => m.id === id);
export const resize = (side, n) => Object.assign(side, { n: mixed(Math.max(1, Math.min(MAX_N, Math.round(n))), mixById(side.mix)) });

export function clean(side, was) {
  const team = Number.isInteger(side?.team) && TEAM_FLEETS[side.team] ? side.team : was.team, n = {};
  for (const t of TYPE_IDS) n[t] = Math.max(0, Math.floor(Number(side?.n?.[t] ?? was.n[t])) || 0);
  // kept before there was a mix: more than one fleet, all of a type, are that; anything else is mixed
  const all = count({ n }), mix = mixById(side?.mix)?.id ?? (all > 1 && MIXES.find((m) => TYPE_IDS.every((t) => mixed(all, m)[t] === n[t]))?.id) ?? 'mixed';
  return resize({ team, ships: fleetOk(team, side?.ships) ? side.ships : TEAM_FLEETS[team][0], flag: FLAG_CHOICES.includes(side?.flag) ? side.flag : 'mix', mix: mix || 'mixed', whole: side?.whole === true }, all);
}
export function apart(sides) {
  const out = [];
  for (const s of sides) { const taken = (team) => out.some((o) => o.team === team), team = taken(s.team) ? [2, 0, 1, 3].find((k) => !taken(k)) : s.team; out.push(team === s.team ? s : { ...s, team, ships: TEAM_FLEETS[team][0] }); }
  return out;
}

export function createBattle(sides, seed = 1, hp = 1, maths = 'today', crew = 'size', lateSet = {}) {
  // a fleet shoots at the biggest one, and among equals at the first in the game's list: with three sides everybody would start on the
  // same one and the last in the list would always win. So who comes first is drawn anew for each fight
  const roll = seeded(seed), people = sides.flatMap((s, i) => Array(Math.ceil(count(s) / PER)).fill(i)), had = sides.map(() => 0);
  for (let i = people.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [people[i], people[j]] = [people[j], people[i]]; }
  const players = people.map((i) => { const k = ++had[i]; return { team: sides[i].team, bot: true, name: i ? sides.length > 2 ? FLEETS[sides[i].ships].name : `Rival ${k}` : k > 1 ? `Ally ${k}` : 'You' }; });
  const g = createGame({ seed, players, teamSize: RULES.teamSize });
  Object.assign(g.size, CREWS[crew]);
  for (const p of g.players) g.testDmg[p.id] = 1 / hp;   // everybody hits that much softer: the same as more hit points
  g.rocks.length = g.bonuses.length = g.monsters.length = g.zones.length = 0;
  const own = sides.map((s, i) => {
    const mine = g.players.filter((_, k) => people[k] === i), kinds = [], left = { ...s.n };
    while (kinds.length < count(s)) for (const t of TYPE_IDS) if (left[t]-- > 0) kinds.push(t);   // mixed over the people
    // round the middle, side 0 on the left: (ux, uy) from the middle to this side, its ranks across that
    const a = Math.PI + i * 2 * Math.PI / sides.length, ux = Math.cos(a), uy = Math.sin(a), list = [], spot = (out, across) => ({ x: ux * out - uy * across, y: uy * out + ux * across });
    // up to six people side by side; more: five over each other (fight-3d.js heightOf), those stacks in a block a bit wider than deep
    const many = mine.length > 6, stacks = many ? Math.ceil(mine.length / 5) : mine.length, wide = many ? Math.ceil(Math.sqrt(stacks * 2)) : stacks, near = sides.length > 2 ? Math.max(46, wide * 17 + 12) : 34;
    mine.forEach((p, k) => {
      const at = many ? Math.floor(k / 5) : k, row = Math.floor(at / wide), across = (at % wide - (wide - 1) / 2) * 34;
      Object.assign(p, spot(g.R * 0.8, (k - (mine.length - 1) / 2) * 260), { shieldOn: false });
      p.fleets.forEach((f, j) => {
        const type = kinds[k * PER + j];
        Object.assign(f, { x: p.x, y: p.y }); if (!type) { f.ships = 0; return; }
        // in ranks, all of them near enough to be in it from the first moment
        Object.assign(f, { type, flag: s.flag === 'mix' ? FLAG_IDS[(k + j) % FLAG_IDS.length] : s.flag, ships: g.capOf(type), start: g.capOf(type), state: 'hold', order: null, path: null, ...spot(near + row * 128 + j * 24, across + (j % 2 ? 9 : -9)), hx: -ux, hy: -uy });
        list.push(f);
      });
    });
    return list;
  });
  // the first of two sides start it, right in the middle; then all the others are near enough to be in it at once
  const spots = own.flat().map((f) => [f, f.x, f.y]);
  for (const [f] of spots) if (f !== own[0][0] && f !== own[1][0]) { f.x = 0; f.y = g.R * 4 + f.id * 400; }
  // a fleet joins from RULES.battleR away, so they all come in close, and only then stand where they belong
  own[0][0].x = -34; own[1][0].x = 34; own[0][0].y = own[1][0].y = 0; g.step(0.001);
  for (const [f, x, y] of spots) { const k = Math.min(1, RULES.battleR * 0.8 / Math.hypot(x, y)); Object.assign(f, { x: x * k, y: y * k }); }
  g.step(0.001); for (const [f, x, y] of spots) Object.assign(f, { x, y });
  g.events.length = 0;
  const fight = fightsOf(g)[0];
  // in the game fleets come one after the other, so their effects are never in step; without this equal sides always draw
  const last = new Map(), out = new Set(), deeds = new Map();   // deeds: ships each fleet beat; by the pools those of who is still in it are asked for at the end
  g.onKill = (f, n) => deeds.set(f, (deeds.get(f) ?? 0) + n);
  for (const f of own.flat()) { f.fx = roll() * 4; }
  // a beaten fleet docks and fills up again: what it came out with is what counts
  const cost = createCost(), pools = maths === 'pools' ? poolFight(g, own, { hp, roll }) : null;
  // ---------- who comes in later ----------
  const sideOf = (pid) => sides.findIndex((s) => s.team === g.P(pid).team), inIt = (f) => f.battle != null && g.battles.some((q) => q.id === f.battle);
  const span = 22 * hp, late = createLate({ roll, span, sides: own.map((l) => Math.ceil(l.length / PER)), ...lateSet }), leaving = [];
  const live = (i) => own[i].some(inIt), before = sides.map(() => 0);   // before: ships of fleets that got away and came again
  let came = 0, went = 0;
  function enter(p, level, t = g.battles[0]) {
    const i = sideOf(p.id), bonus = bonusOf(level), up = grown(bonus), go = p.fleets.filter((f) => !inIt(f)); if (!t || !go.length) return 0;
    // what an account brings is fixed as its player comes in: with some of the fleets still in it, all of them have it by today's rules
    g.testDmg[p.id] = up.attack / hp; g.testHull[p.id] = up.hull;
    const a = Math.PI + i * 2 * Math.PI / sides.length;
    go.forEach((f, k) => {
      if (last.has(f)) before[i] += last.get(f); last.delete(f); out.delete(f); if (!own[i].includes(f)) own[i].push(f);
      const n = g.capOf(f.type), far = 260, off = (k - (go.length - 1) / 2) * 34; whole[i] += n;
      Object.assign(f, { ships: n, start: n, battle: t.id, state: 'battle', beaten: null, order: null, path: null, retreat: 0, dmg: 0, jamUntil: 0, fx: roll() * 4, leap: true, x: t.x + Math.cos(a) * far - Math.sin(a) * off, y: t.y + Math.sin(a) * far + Math.cos(a) * off, hx: -Math.cos(a), hy: -Math.sin(a) });
      pools?.join(f, i, bonus);
    });
    return go.length;
  }
  function exit(p) { const go = p.fleets.filter((f) => inIt(f) && f.retreat <= 0); for (const f of go) f.retreat = RULES.retreatS; return go.length; }
  function lateOnes() {
    if (!g.battles.length) return;
    for (const q of late.due(g.T, live)) {
      const s = sides[q.side], a = Math.PI + q.side * 2 * Math.PI / sides.length;
      const p = g.latecomer({ team: s.team, bot: true, name: `Late ${++came}`, types: Array.from({ length: PER }, () => pickType(s)), flags: Array.from({ length: PER }, (_, k) => (s.flag === 'mix' ? FLAG_IDS[(came + k) % FLAG_IDS.length] : s.flag)) }, { x: Math.cos(a) * g.R * 0.8, y: Math.sin(a) * g.R * 0.8 });
      enter(p, q.level); g.events.push({ type: 'late', pid: p.id, side: q.side }); if (q.stays < Infinity) leaving.push({ p, at: g.T + q.stays });
    }
    for (let i = leaving.length - 1; i >= 0; i--) if (g.T >= leaving[i].at) { if (exit(leaving[i].p)) went++; leaving.splice(i, 1); }
  }
  // of the types its side is made of, in the same shares
  const pickType = (s) => { let r = roll() * count(s); for (const t of TYPE_IDS) if ((r -= s.n[t]) < 0) return t; return TYPE_IDS.find((t) => s.n[t]); };
  const step = (dt) => {
    lateOnes();
    const t0 = performance.now(), on = g.battles.length > 0; if (pools) pools.step(dt); else g.step(dt);
    if (on) cost.add(performance.now() - t0, pools?.ms);
    for (const e of g.events) if (e.type === 'beaten' || e.type === 'retreat') { const f = g.F(e.fid); if (!last.has(f)) { if (e.type === 'beaten') out.add(f); last.set(f, e.ships ?? f.ships); } }
  };
  const whole = own.map((list) => list.reduce((a, f) => a + g.capOf(f.type), 0));
  const tally = (i) => { const sum = (list) => list.reduce((a, f) => a + (last.get(f) ?? f.ships), 0), survivors = sum(own[i].filter((f) => !last.has(f))), retreated = before[i] + sum(own[i].filter((f) => last.has(f))); return { survivors, retreated, lost: whole[i] - survivors - retreated }; };
  // The most valuable one of a side (Phex, 2026-12-28: "maybe we will adding a MVP badge to the most heroic ships owner"): of its fleets that
  // are left the one that beat the most ships. By the pools a fleet's share of what its pool shot down
  const did = (f) => (deeds.get(f) ?? 0) + (pools?.pools.look(f.id)?.kills ?? 0);
  function best(i) {
    const left = own[i].filter((f) => !last.has(f) && f.ships > 0); if (!left.length) return null;
    const f = left.reduce((a, q) => (did(q) > did(a) || (did(q) === did(a) && q.ships > a.ships) ? q : a)); return { hero: f.id, pid: f.owner, flag: f.flag, ships: Math.round(did(f)), fleets: left.map((q) => q.id) };
  }
  const me = own[0][0].owner, mine = () => g.P(me).fleets.filter((f) => own[0].includes(f)).map((f) => ({ f, ships: last.get(f) ?? f.ships, all: g.capOf(f.type), out: out.has(f), away: last.has(f) && !out.has(f) }));
  return { g, step, mine, best, beat: did, key: fight?.key ?? null, me, late, join: (level = 0) => enter(g.P(me), level), leave: () => exit(g.P(me)), get came() { return came; }, get went() { return went; }, sides, fleets: own, maths, crew, pools, cost, tally, left: (i) => { const t = tally(i); return t.survivors + t.retreated; }, of: (i) => whole[i] };
}
