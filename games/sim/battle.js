// The battle simulator's battles (docs/lms/battles.md, "The simulator"): two to four sides that meet at once, fought
// by Last Man Standing's own rules (games/lms/rules.js) on an empty map. No DOM.
//
//   SIZES                      Duel, Skirmish, Battle, Mass battle: { id, name, n: { dart, lance, ward } } fleets a side
//   maxFor(sides)              the most fleets a side can have with that many sides: 30, 20, 15, so never over 1,200 ships
//   side = { team, ships, flag, n: { dart, lance, ward } }    flag: a flagship's modifier, or 'mix' (all five in turn)
//   count(side)                its fleets
//   clean(side, was, max)      a side put right (from storage, from a link): 1 to max fleets, ships its colour may fly; too many
//                              fleets: fewer of each type, in the same shares
//   apart(sides)               each side its own colour: one that has an earlier side's gets a free one
//   MIXES                      what a side's fleets are made of: { id, name, icon, of: { dart, lance, ward } } shares
//   mixed(n, mix)              n fleets in those shares: { dart, lance, ward }
//   HP                         how many times the game's hit points a ship can have here
//   createBattle(sides, seed, hp) { g, step(dt), key, sides, fleets: [side 0's, ...], left(i), of(i) }   g: the game, already fighting;
//                              key: that fight (fights.js); left(i) of of(i): side i's ships that were not lost; me: your
//                              player's id, the first of side 0
import { createGame, FLAG_IDS, RULES, TYPE_IDS } from '../lms/rules.js';
import { FLEETS, fleetOk, TEAM_FLEETS } from '../lms/fleets.js';
import { fightsOf } from '../lms/fights.js';

export const MAX_FLEETS = 30, MAX_SIDES = 4, PER = 5;   // four: the game has four colours, all each other's enemies (Phex, 2026-12-25: "can we rander 4 factions")
export const maxFor = (sides) => Math.min(MAX_FLEETS, Math.floor(2 * MAX_FLEETS / sides));
const N = (dart, lance, ward) => Object.freeze({ dart, lance, ward });
export const SIZES = Object.freeze([{ id: 'duel', name: 'Duel', n: N(1, 0, 0) }, { id: 'skirmish', name: 'Skirmish', n: N(1, 1, 1) }, { id: 'battle', name: 'Battle', n: N(4, 3, 3) }, { id: 'mass', name: 'Mass battle', n: N(10, 10, 10) }]);
export const MIXES = Object.freeze([{ id: 'mixed', name: 'Mixed', icon: 'modifier', of: N(1, 1, 1) }, { id: 'darts', name: 'Darts', icon: 'dart', of: N(1, 0, 0) }, { id: 'lances', name: 'Lances', icon: 'lance', of: N(0, 1, 0) }, { id: 'wards', name: 'Wards', icon: 'ward', of: N(0, 0, 1) }]);
export function mixed(n, { of }) {   // what does not divide goes to the first
  const all = TYPE_IDS.reduce((a, t) => a + of[t], 0), out = {}; let left = n;
  for (const t of TYPE_IDS) left -= out[t] = Math.floor(n * of[t] / all);
  for (const t of TYPE_IDS) if (left > 0 && of[t]) { out[t]++; left--; }
  return out;
}
export const HP = Object.freeze([1, 3, 10]);   // Phex, 2026-12-25: "battle itself needs to last longer. can we have hitpoint multipliers set to 10x?"
export const FLAG_CHOICES = Object.freeze(['mix', ...FLAG_IDS]);
const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const count = (side) => TYPE_IDS.reduce((a, t) => a + side.n[t], 0);

export function clean(side, was, max = MAX_FLEETS) {
  const team = Number.isInteger(side?.team) && TEAM_FLEETS[side.team] ? side.team : was.team, n = {};
  for (const t of TYPE_IDS) n[t] = Math.max(0, Math.min(999, Math.floor(Number(side?.n?.[t] ?? was.n[t])) || 0));
  const all = count({ n });
  if (!all) n.dart = 1;
  if (all > max) { let left = max; const had = TYPE_IDS.filter((t) => n[t] > 0); for (const t of had) left -= n[t] = Math.floor(n[t] * max / all); for (const t of had) if (left > 0) { n[t]++; left--; } }
  return { team, ships: fleetOk(team, side?.ships) ? side.ships : TEAM_FLEETS[team][0], flag: FLAG_CHOICES.includes(side?.flag) ? side.flag : 'mix', n };
}
export function apart(sides) {
  const out = [];
  for (const s of sides) { const taken = (team) => out.some((o) => o.team === team), team = taken(s.team) ? [2, 0, 1, 3].find((k) => !taken(k)) : s.team; out.push(team === s.team ? s : { ...s, team, ships: TEAM_FLEETS[team][0] }); }
  return out;
}

export function createBattle(sides, seed = 1, hp = 1) {
  // a fleet shoots at the biggest one, and among equals at the first in the game's list: with three sides everybody would start on the
  // same one and the last in the list would always win. So who comes first is drawn anew for each fight
  const roll = seeded(seed), people = sides.flatMap((s, i) => Array(Math.ceil(count(s) / PER)).fill(i)), had = sides.map(() => 0);
  for (let i = people.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [people[i], people[j]] = [people[j], people[i]]; }
  const players = people.map((i) => { const k = ++had[i]; return { team: sides[i].team, bot: true, name: i ? sides.length > 2 ? FLEETS[sides[i].ships].name : `Rival ${k}` : k > 1 ? `Ally ${k}` : 'You' }; });
  const g = createGame({ seed, players, teamSize: RULES.teamSize });
  for (const p of g.players) g.testDmg[p.id] = 1 / hp;   // everybody hits that much softer: the same as more hit points
  g.rocks.length = g.bonuses.length = g.monsters.length = g.zones.length = 0;
  const own = sides.map((s, i) => {
    const mine = g.players.filter((_, k) => people[k] === i), kinds = [], left = { ...s.n };
    while (kinds.length < count(s)) for (const t of TYPE_IDS) if (left[t]-- > 0) kinds.push(t);   // mixed over the people
    // round the middle, side 0 on the left: (ux, uy) from the middle to this side, its ranks across that
    const a = Math.PI + i * 2 * Math.PI / sides.length, ux = Math.cos(a), uy = Math.sin(a), near = sides.length > 2 ? 46 : 34, list = [], spot = (out, across) => ({ x: ux * out - uy * across, y: uy * out + ux * across });
    mine.forEach((p, k) => {
      Object.assign(p, spot(g.R * 0.8, (k - (mine.length - 1) / 2) * 260), { shieldOn: false });
      p.fleets.forEach((f, j) => {
        const type = kinds[k * PER + j];
        Object.assign(f, { x: p.x, y: p.y }); if (!type) { f.ships = 0; return; }
        // in ranks, all of them near enough to be in it from the first moment
        Object.assign(f, { type, flag: s.flag === 'mix' ? FLAG_IDS[(k + j) % FLAG_IDS.length] : s.flag, ships: RULES.cap, start: RULES.cap, state: 'hold', order: null, path: null, ...spot(near + j * 24, (k - (mine.length - 1) / 2) * 34 + (j % 2 ? 9 : -9)), hx: -ux, hy: -uy });
        list.push(f);
      });
    });
    return list;
  });
  // the first of two sides start it, right in the middle; then all the others are near enough to be in it at once
  const spots = own.flat().map((f) => [f, f.x, f.y]);
  for (const [f] of spots) if (f !== own[0][0] && f !== own[1][0]) { f.x = 0; f.y = g.R * 4 + f.id * 400; }
  own[0][0].x = -34; own[1][0].x = 34; own[0][0].y = own[1][0].y = 0; g.step(0.001);
  for (const [f, x, y] of spots) Object.assign(f, { x, y });
  g.step(0.001); g.events.length = 0;
  const fight = fightsOf(g)[0];
  // in the game fleets come one after the other, so their effects are never in step; without this equal sides always draw
  const last = new Map(), out = new Set();
  for (const f of own.flat()) { f.fx = roll() * 4; last.set(f, f.ships); }
  // a beaten fleet docks and fills up again: what it came out with is what counts
  const step = (dt) => {
    g.step(dt); for (const e of g.events) if (e.type === 'beaten') { const f = g.F(e.fid); if (!out.has(f)) { out.add(f); last.set(f, e.ships); } }
    for (const f of last.keys()) if (!out.has(f)) last.set(f, f.ships);
  };
  return { g, step, key: fight?.key ?? null, me: own[0][0].owner, sides, fleets: own, left: (i) => own[i].reduce((a, f) => a + last.get(f), 0), of: (i) => own[i].length * RULES.cap };
}
