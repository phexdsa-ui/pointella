// Last Man Standing: the chill galaxy, step 3b (docs/lms/galaxy.md › The walls). No DOM: the server
// and the page both use it.
//
//   shutWalls(gal, team, from, to, opened, explore)   the ones of them that are shut for this person (opened: w => is it open)
//   crossing(gal, from, to)   the walls a jump from `from` to `to` goes through inward, outermost first
//   gateOf(gal, id)           'veil' | 'warden' | 'rift' | null: the wall this system is a gate of
//   border(gal, team, to)     ['border'] when `to` is in another team's island (the islands layout), else []
//   WALLS[id]                 how each one opens
//
// Phex: "barriers between zones. serious barriers", and they must let latecomers in: "people who
// come later may need help from those who are inside already". So a wall stops only the way in
// (out is always free), and it opens per team: once your team opened it, it stays open for every
// teammate, newcomers too. The Warden line is the one that opens per person (Phex 2027-01-02: "a player also must not be able to
// pass without having defeated one"), and it stands in the exploration phase too. Phex 2026-12-19 (card): "Walls off while exploring": while the server
// is in the exploration phase nothing is stopped; the openings can be made all the same.

import { BARRIERS } from './galaxy.js';
import { t as txt, lower } from '../../ui/text.js';

const DEPTH = { rim: 0, outer: 1, inner: 2, wild: 2, core: 3, fair: 0 };   // the wilds: past the Warden at the tip, like a battle zone

// choice: the numbers and the words
export const WALLS = Object.freeze({
  veil: Object.freeze({ name: txt('Ion veil'), how: txt('build a veil anchor in a gate system on the rim') }),
  warden: Object.freeze({ name: txt('Warden line'), how: txt('beat the Warden in a gate system on the gate side: it opens for everyone who fought it') }),
  rift: Object.freeze({ name: txt('Gravity rift'), how: txt('repair the ancient gate at a landing') }),
  // not a wall that opens: another team's island is closed to you (Phex: "safe home", the islands mock)
  border: Object.freeze({ name: txt('Team border'), how: txt('that is another team\'s island: meet them in a battle zone') }),
});
export const WALL_IDS = Object.freeze(BARRIERS.map((b) => b.id));   // outermost first: veil, warden, rift
export const WARDEN = Object.freeze({ hp: 6, backS: 24 * 3600 });   // a Warden: 6x its kind's health; back after a day (Phex 2027-01-02)

// a landing sits on the rift's outer bank (choice, step 4a): you reach it to repair its ancient gate, and the rift
// stops the way from there into the core
// a Wing hall place in the wilds counts as home: the Aerie's teleporter takes every member there, but the way on is behind the walls
const depth = (s) => (s?.hall != null ? 0 : s?.landing ? 2 : DEPTH[s?.zone]);
export function crossing(gal, from, to) {
  const a = depth(gal.systems[from]), b = depth(gal.systems[to]);
  if (a === undefined || b === undefined || b <= a) return [];
  return WALL_IDS.slice(a, b);
}

// another team's island: no way in, ever (choice: also not to a teammate's guest; out of it is free)
export function border(gal, team, to) {
  const s = gal.systems[to];
  return s && s.arm >= 0 && s.arm !== team && (s.zone === 'rim' || s.zone === 'outer' || s.zone === 'wild') ? ['border'] : [];   // the wilds are the team's own too
}

// the walls a jump would go through that are shut for a person; explore: the exploration phase, only the Warden line stands
export function shutWalls(gal, team, from, to, opened, explore) {
  const way = crossing(gal, from, to).filter((w) => !opened(w));
  return explore ? way.filter((w) => w === 'warden') : [...border(gal, team, to), ...way];
}

// what a refused jump says
export const shutWhy = (w) => (w === 'warden' ? txt('The Warden line is shut for you: help to beat a Warden in a gate system on the gate side') : w === 'border' ? txt('That is another team\'s island: meet them in a battle zone') : txt('The {name} is shut for your team: {how}', { name: lower(WALLS[w].name), how: WALLS[w].how }));

// a gate: a system right at a wall, on its outer side, with a lane through it (a landing for the rift)
export function gateOf(gal, id) {
  const s = gal.systems[id];
  if (!s) return null;
  if (s.landing) return 'rift';
  if (s.hall != null) return null;   // a Wing hall place: a way out, no gate
  // a lane deeper in: the rim's to the gate side, the gate side's to a battle zone or the wilds (the tip)
  const d = depth(s);
  if (d > 1 || !gal.near[id].some((j) => depth(gal.systems[j]) > d)) return null;
  return d === 0 ? 'veil' : 'warden';
}
