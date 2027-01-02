// Last Man Standing: your ship's level in Chill, 1 to 15 (docs/lms/inside.md). Phex on 2026-12-28: "Earn them, levels first". No drawing, no page: the rules count (rules.js `ev`), so every phone and
// the server have the same number, and it goes with you like your bank (travel.js carryOf). Never lost.
//
//   xpOf(e)          who earns what by an event of the game: [[pid, points]]
//   levelAt(xp)      1 to MAX_LEVEL
//   levelNews(xp)    { level, xp, from, next, k }   next: the points of the level after (null at the top), k: 0..1 of the way there
//   NEED[n]          the points level n needs
import { STRUCT, LEVEL } from './build.js';
import { SCAN } from './scan.js';

export const MAX_LEVEL = 15, XP_MAX = 1e7;
// A busy hour brings about 1,000 points (tests/test-lms-ship-level.html plays one). Phex, 2027-01-02, on a week to level 15: "that game
// shall last some time", then "3 sounds fine" for three months: at one to two hours a day level 3 comes on the first day, 5 on the
// fourth, 7 on the tenth, 9 in week three, 11 in week six, 13 after two months, 15 after three (the steps are a choice)
export const NEED = Object.freeze([0, 0, 60, 900, 2800, 6000, 10000, 15000, 22000, 31000, 42000, 55000, 70000, 87000, 106000, 135000]);
// what brings points (all choices): only what you do yourself, so a drone at work or a ship left alone brings none
export const XP = Object.freeze({
  unload: Object.freeze({ ore: 0.1, energy: 0.06, ice: 0.12, gas: 0.15, crystal: 0.4, antimatter: 0.8 }),   // a unit brought home
  cost: 0.2,         // built or raised: this much of what it cost
  helped: 0.4,       // a teammate's structure mended: this much of what it cost
  repaired: 150,     // an ancient ruin
  monster: 120, warden: 400, pirate: 5,
  kill: 1, mothership: 60,   // the battle zones and the core: a Lance (two Darts, half a Ward), a mothership
  fed: 10,           // a whale
  scanned: SCAN.xp,   // a planet or moon scanned
  found: 60,         // a system you discovered (the server says it: g.earn)
});

const whole = (cost) => Object.values(cost ?? {}).reduce((a, n) => a + n, 0);
export function xpOf(e) {
  switch (e.type) {
    case 'unload': return [[e.pid, Math.round(e.n * (XP.unload[e.kind] ?? 0))]];
    case 'built': return [[e.pid, Math.round(whole(STRUCT[e.kind]?.cost) * XP.cost)]];
    case 'upgraded': return [[e.pid, Math.round(whole(STRUCT[e.kind]?.cost) * LEVEL.cost[e.lv - 1] * XP.cost)]];
    case 'repaired': return [[e.pid, XP.repaired]];
    case 'mending': return e.helps ? [[e.pid, Math.max(1, Math.round(whole(e.cost) * XP.helped))]] : [];   // somebody else's (own-things.md)
    case 'monsterDown': return (e.who ?? []).map((pid) => [pid, e.warden ? XP.warden : XP.monster]);   // everyone who fought it
    case 'pirateDown': return [[e.pid, XP.pirate]];
    case 'whaleFed': return [[e.pid, XP.fed]];
    case 'scanned': return [[e.pid, XP.scanned]];
    case 'kill': return [[e.pid, (e.worth ?? e.ships) * XP.kill]];
    case 'msDown': return [[e.by, XP.mothership]];
    case 'shipFlies': return [[e.pid, e.pts]];   // the start is done: enough for level 2 (repair.js)
    default: return [];
  }
}
export function levelAt(xp) { let n = 1; while (n < MAX_LEVEL && xp >= NEED[n + 1]) n++; return n; }
export function levelNews(xp = 0) {
  const level = levelAt(xp), from = NEED[level], next = level < MAX_LEVEL ? NEED[level + 1] : null;
  return { level, xp: Math.floor(xp), from, next, k: next === null ? 1 : (xp - from) / (next - from) };
}
