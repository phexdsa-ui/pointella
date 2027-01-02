// Last Man Standing: the rules, with no drawing and no page (Phex's side
// project, 2026-12-15). games/lms.html draws it (view.js) and plays it with
// touches (ui.js); bots.js plays the other motherships.
//
//   const g = createGame({ seed, players });   players: [{ team, bot, name }]
//   g.step(dt)                                 seconds; split into small steps
//   g.send(pid, fleetIds, target, { form })              target: { kind: 'point', x, y } | { kind: 'fleet', id }
//                                              | { kind: 'ms', id } | { kind: 'battle', id }
//                                              | { kind: 'bonus', id } | { kind: 'home' }
//   g.boost(pid, fid)  g.retreat(pid, fid)  g.setType(pid, fid, type)
//   g.teleport(pid, x, y)  g.shield(pid)  g.breaker(pid, targetPid)
//   g.fortify(pid)  g.double(pid)  g.help(pid, kind, x, y)
//   g.setFlag(pid, fid, flag)  g.begin()       (opts.setup: the game waits in
//                                              g.phase 'setup' until begin)
//   Every command answers { ok, why }.
//   g.save() / g.load(state)                   the whole game as plain data, for the online game
//   g.jump(pid, system)                        chill in the galaxy (opts.galaxy, travel.js): leave along a lane
//                                              (games/lms/sync.js, server/lms): load keeps the
//                                              fleets and players as the same objects
//   g.events: what happened since the view last emptied it (kills, battles, ...).
//
// The world is a circle of radius RULES.mapR round (0, 0), in world units.
// Every player has a mothership (it never flies: it teleports) and five
// fleets. A fleet is one ship type, flying in that type's constellation; its
// effect runs in a loop from the moment it enters a battle and changes how
// hard it hits or how much it takes (effectAt). Types beat each other in a
// circle: Darts > Lances > Wards > Darts.
//
// Every fleet flies under a flagship (FLAGS, picked in the setup), the
// fleet's weapon modifier: it changes how the fleet hits and what it is
// strong or weak against. Loose items on the map give a second modifier for
// a while (✧ mod), or a charge of a one-use skill (⬢ fortify, ×2 double).
// Motherships start at random spots, never in a no-teleport ring.

import { thingOf, MARKET } from './fairs.js';
import { buildSystem, STEP_S } from './system.js';
import { createEconomy } from './economy.js';
import { createBuilder } from './build.js';
import { createPirates } from './pirates.js';
import { createRepair, broken, fleetsNow } from './repair.js';
import { installJump } from './travel.js';
import { playOf } from './zones.js';
import { XP, XP_MAX, xpOf, levelAt } from './levels.js';
import { freshStaff, installStaff, factor, hasUnique, leadOf, spend, DO_SKILL } from './staff.js';
import { freshPoints, passPoints, deedsOf, addDeed, installPoints } from './points.js';
import { gateOf, WARDEN } from './walls.js';
import { ruinsOf } from './ancients.js';
import { createWar, prizeBoost } from './war.js';
import { planOf } from './system-plan.js';
import { RIFT, riftMap, riftSize, riftPlayers, createRift } from './rift.js';
import { createMercs } from './mercs.js';
import { createGuard } from './guard.js';
import { seeded } from '../../src/core/rng.js';
import { installMarks } from './marks.js';
import { installRally } from './rally.js';
import { installForms, FORM } from './formation.js';
import { installScan, cleanScans } from './scan.js';
import { installJobs, strengthOf } from './jobs.js';
import { installFeed } from './feed.js';
import { t as txt } from '../../ui/text.js';

const WHY = Object.freeze({ attack: txt('not while under attack'), rocks: txt('too close to rocks'), ms: txt('too close to another mothership') });   // why no teleport; compared below

export const TYPES = Object.freeze({
  dart: Object.freeze({ id: 'dart', name: txt('Darts'), icon: '➶', speed: 150, atk: 1.2, hp: 4, value: 1, beats: 'lance',
    effect: txt('Swarm'), about: txt('Fast. Every 4 s they swarm and dodge half the hits. Beat Lances, lose to Wards.') }),
  lance: Object.freeze({ id: 'lance', name: txt('Lances'), icon: '⟰', speed: 100, atk: 1.6, hp: 4, value: 2, beats: 'ward',
    effect: txt('Charge'), about: txt('They charge up, then fire a volley that hits 2.4x. Beat Wards, lose to Darts.') }),
  ward: Object.freeze({ id: 'ward', name: txt('Wards'), icon: '◎', speed: 70, atk: 0.7, hp: 8, value: 3, beats: 'dart',
    effect: txt('Pulse'), about: txt('Slow and tough. Their shield ring pulses and takes 60% less. Beat Darts, lose to Lances.') }),
});
export const TYPE_IDS = ['dart', 'lance', 'ward'];

// The flagships: one a fleet, its weapon modifier (Phex: "flagships to each
// fleet, they represent the modifiers").
export const FLAGS = Object.freeze({
  shift: Object.freeze({ id: 'shift', name: txt('Shifter'), icon: '⇄', about: txt('While its effect is on, it beats the type that beats it.') }),
  pierce: Object.freeze({ id: 'pierce', name: txt('Piercer'), icon: '➹', about: txt('No weak side: full damage even against its counter.') }),
  guard: Object.freeze({ id: 'guard', name: txt('Bulwark'), icon: '⬣', about: txt('Takes 25% less damage, flies 15% slower.') }),
  jam: Object.freeze({ id: 'jam', name: txt('Jammer'), icon: '≋', about: txt('The enemy fleet it aims at loses its effect (swarm, volley, pulse).') }),
  burst: Object.freeze({ id: 'burst', name: txt('Burster'), icon: '✺', about: txt('Hits harder against two or more enemy fleets: some of its damage splashes on.') }),
});
export const FLAG_IDS = Object.keys(FLAGS);   // what each becomes in Chill: flagships.js
export const DEFAULT_FLAGS = ['shift', 'pierce', 'guard', 'jam', 'burst'];

export const TEAMS = Object.freeze([
  { id: 0, name: 'Mint', color: '#5ef0a0' },
  { id: 1, name: 'Rose', color: '#ff4fa3' },
  { id: 2, name: 'Amber', color: '#ffd166' },
  { id: 3, name: 'Lilac', color: '#b388eb' },
]);

export const BONUS_KINDS = Object.freeze({
  ships: { icon: '✚', name: txt('Ships'), about: txt('+30 ships in reserve') },
  repair: { icon: '♥', name: txt('Repair'), about: txt('Mothership hull +80') },
  recharge: { icon: '↻', name: txt('Recharge'), about: txt('Teleport, shield and shieldbreaker ready now') },
  overcharge: { icon: '✦', name: txt('Overcharge'), about: txt('This fleet hits 1.5x for 60 s') },
  // loose items, out in the open with no ring round them; they come back somewhere else
  fortify: { icon: '⬢', name: txt('Fortify'), about: txt('+1 fortify charge'), loose: true },
  double: { icon: '×2', name: txt('2x points'), about: txt('+1 double-points charge'), loose: true },
  mod: { icon: '✧', name: txt('Modifier'), about: txt('A second flagship modifier for this fleet for 90 s'), loose: true },
});

// Server and page must play by the same rules: raise it whenever a change here
// makes a game run differently.
export const RULES_VERSION = 52;   // 52: planets and moons can be scanned (scan.js), whales fed (feed.js), missions call monsters (jobs.js); 51: discovery costs exploration points, a Warden is back after a day and opens the line for who fought it; 50: flagships with levels, ranks and a way of their own (flagships.js); 49: a command crew, its trees, gear and skills, three months to level 15 (staff.js, fittings.js, levels.js); 48: things of your own to build, three drills a deposit, decay (build.js); 47: Dot Coins, points and badges (points.js); 46: the fairs, where nobody builds (fairs.js); 45: main belts of ten shapes (belt-shapes.js); 44: the Aerie Guard patrols the home side (guard.js); 43: a limit of flags for each player (marks.js); 42: one fleet while you repair your ship at the start, its first solar array costs 30 ore (repair.js); 41: flags on the map (marks.js), formation flight (formation.js), rallies (rally.js); 40: the start, repairing your mothership (repair.js); its first solar array and raiders; 39: Darts attack 1.2 and hit points 4 (were 1 and 3); 38: 40 Darts, 20 Lances, 10 Wards a fleet, and fire split by the hit points left

// Space monsters (Phex: "space monsters with dangerous looking animations. those guard
// treasures which give extra points. ships lost in those battles are restored full at
// home (no losses)"). hp: damage to beat it; dps: the damage it does a second (in a
// ship's hp); pts: the treasure; weak: the ship type that hits it 1.5x. My numbers.
export const MONSTERS = Object.freeze({
  kraken: Object.freeze({ id: 'kraken', name: txt('Kraken'), hp: 900, dps: 2.5, pts: 150, weak: 'lance', about: txt('Tough. Eight arms lash at the ships round it.') }),
  maw: Object.freeze({ id: 'maw', name: txt('Void maw'), hp: 450, dps: 5, pts: 120, weak: 'ward', about: txt('Fierce: hits hard, but goes down quickly.') }),
  wyrm: Object.freeze({ id: 'wyrm', name: txt('Star wyrm'), hp: 650, dps: 3, pts: 130, weak: 'dart', about: txt('Coils round its hoard and breathes sparks. Darts catch it best.') }),
  hive: Object.freeze({ id: 'hive', name: txt('Hive queen'), hp: 600, dps: 3.5, pts: 110, weak: 'lance', about: txt('Sends her drones at whoever comes. Lances break the swarm.') }),
  spider: Object.freeze({ id: 'spider', name: txt('Crystal spider'), hp: 750, dps: 2.8, pts: 140, weak: 'dart', about: txt('Crystal legs and venom. Darts get under its guard.') }),
  watcher: Object.freeze({ id: 'watcher', name: txt('Watcher'), hp: 800, dps: 4, pts: 160, weak: 'ward', about: txt('Nine eyes and a beam. Wards stand up to it.') }),
});
export const MONSTER_IDS = Object.freeze(Object.keys(MONSTERS));

export const RULES = Object.freeze({
  mapR: 4800,          // the map's radius with teams of four (Phex: doubled); it grows with the teams (mapFor)
  tpSpotR: 500,        // a refused teleport spot looks this far round for a free one (choice)
  teamSize: 4,         // motherships a team by default (Phex: doubled); the setup picks 2 to 100
  minTeam: 2, maxTeam: 100,
  fleets: 5,
  cap: 20,             // ships a fleet holds, times size: 40 Darts, 20 Lances, 10 Wards
  // how many ships of a type stand for one Lance's place, each that much weaker, so every full fleet is worth the same (Phex, 2026-12-27: "one
  // [Ward] is way larger, so you got technically less, basically setting the numbers of the darts higher and reducing the hit points based on
  // it", 2026-12-29: "fleet changes and math should go live next release"). The reserve counts places: one fills two Darts, a Ward takes two
  size: Object.freeze({ dart: 2, lance: 1, ward: 0.5 }),
  reserve: 100,        // ships in the mothership at the start: the fleets fill twice
  engageR: 110,        // hostile fleets this close start a battle
  battleR: 170,        // a fleet this close to a battle joins it
  msR: 160,            // a fleet this close to a hostile mothership attacks it
  dps: 0.5,            // damage a ship does a second, times its attack
  strong: 1.5, weak: 0.67,
  // at which part of the ships it came with a fleet is beaten and goes home with the rest. 0: it fights to its last ship (Phex, 2026-12-27:
  // "the home at half is anyway a misunderstanding from early days. dont remove it but deactivate it (set to 0)"); it was 0.5 until rules 34
  defeatAt: 0,
  retreatS: 3, retreatLoss: 0.1,
  boost: 1.8, boostS: 5, boostCd: 20,
  teleportCd: 90,      // the first teleport is free (at the start), then this recharge
  teleportDelay: 3,    // a teleport charges this long before it happens (tap it to abort)
  replenishS: 120, replenishN: 40,
  hull: 1000, guns: 10, // the mothership's own guns, in ships' attack
  dockRefill: 4,       // places a second a docked fleet takes from the reserve
  shieldS: 45, shieldCd: 60, breakerCd: 75,
  fortifyS: 30, fortify: 0.5,   // damage taken by your fleets; one charge at the start, more from the map
  skillMax: 3,         // charges of fortify / double you can hold
  items: 12, itemRespawn: 75, modS: 90,   // loose items on the map
  burst: 0.35, jamS: 0.6, guard: 0.75, guardSpeed: 0.85,   // flagship numbers
  spawnGap: 1100,      // motherships start at least this far apart
  msKill: 25,          // points for bringing a mothership down
  noTpR: 380,          // no teleport round a bonus
  pathBudget: 12,      // searches round rocks a tick (more wait for the next): keeps a big map's ticks even
  pickupR: 55, bonusRespawn: 60,
  teamBonusRespawn: 90, teamShips: 20,   // team bonuses: the effect for every teammate (ships: 20 each)
  gameS: 15 * 60,
  monsters: 6,         // monsters on a map with teams of four; more on a bigger map
  monsterR: 150,       // a fleet this close to the monster it was sent to fights it
  monsterBack: 180,    // a beaten monster (and its treasure) comes back after this
  monsterWeak: 1.5,
  // chill mode (Phex: "just join and be there. no points. just people and (really hard) monsters and
  // treasures"): monsters this much tougher and harder hitting, and this many times as many. My numbers.
  chillHp: 4, chillDps: 2.5, chillMonsters: 2,
  chillTeam: 10,       // the chill world starts with this many seats a team and grows past them (Phex: "chill mode has no player limit. one mode for all")
  // chill boss fights (Phex: "in chill mode the monsters also need aid from "family". classic boss
  // fights"): at 2/3 and 1/3 of its health a monster calls kinN of its family. While any of them
  // stands, kinShare of the fleets' damage goes to them, and each adds kinDps of the boss's own
  // damage. Below rageAt it rages: rage times the damage. My numbers.
  kinN: 3, kinHp: 0.08, kinShare: 0.7, kinDps: 0.25, kinR: 190, rageAt: 0.2, rage: 1.5,
});

// What a ship type's effect does t seconds into a battle: on (the visible
// part of the loop), k (0..1 through the current part), atk and def
// multipliers (def is damage taken).
export function effectAt(type, t) {
  if (type === 'dart') { const p = t % 4; const on = p >= 2.8; return { on, k: on ? (p - 2.8) / 1.2 : p / 2.8, atk: 1, def: on ? 0.5 : 1 }; }
  if (type === 'lance') { const p = t % 3.5; const on = p >= 2.7; return { on, k: on ? (p - 2.7) / 0.8 : p / 2.7, atk: on ? 2.4 : 0.65, def: 1 }; }
  const p = t % 3; const on = p < 1; return { on, k: on ? p : (p - 1) / 2, atk: 1, def: on ? 0.4 : 1 };
}

// How hard type a hits type b.
// What a fleet's effect does now: effectAt, unless a Jammer has hit it.
const OFF = { dart: { on: false, k: 0, atk: 1, def: 1 }, lance: { on: false, k: 0, atk: 0.65, def: 1 }, ward: { on: false, k: 0, atk: 1, def: 1 } };
export function effectNow(f, T) { return T < (f.jamUntil ?? 0) ? OFF[f.type] : effectAt(f.type, f.fx); }

// Does fleet f fly under this modifier now (its flagship, or a picked-up one)?
export function hasFlag(f, id, T) { return f.flag === id || (f.mod === id && T < (f.modUntil ?? 0)); }

// How hard fleet u hits a target of type tt, with u's modifiers; fx: u's effect now.
// L: what its flagship has become (staff.js leadOf), for the flagship's own effect, not for one picked up on the map.
export function hitCounter(u, tt, fx, T, L = null) {
  let c = counter(u.type, tt);
  if (!tt) return c;
  const S = L?.flag === 'shift' ? L : null;
  if (hasFlag(u, 'shift', T) && (fx.on || (S?.longer && T >= (u.jamUntil ?? 0) && sinceOn(u.type, u.fx) < S.longer))) { if (TYPES[tt].beats === u.type) c = 1 + (RULES.strong - 1) * (S?.more ?? 1); else if (TYPES[u.type].beats === tt) c = 1; }
  if (S?.first && u.fx < S.first) c = Math.max(c, RULES.strong);
  if (hasFlag(u, 'pierce', T) && c < 1) c = L?.flag === 'pierce' ? 1 + (1 - c) * (L.more - 1) + (L.nose ?? 0) : 1;
  return c;
}
// seconds since a type's effect last went off, t seconds into a battle (Infinity: it was not on yet)
export function sinceOn(type, t) { const [len, end] = type === 'dart' ? [4, 4] : type === 'lance' ? [3.5, 3.5] : [3, 1]; return t < end ? Infinity : (t - end) % len; }
// how much of a hit gets through a Bulwark, and how fast it flies
export const guardTakes = (f, T, L) => (!hasFlag(f, 'guard', T) ? 1 : L?.flag === 'guard' ? 1 - (1 - RULES.guard) * L.more - (L.fortress ?? 0) : RULES.guard);
export const guardSpeed = (f, T, L) => (!hasFlag(f, 'guard', T) ? 1 : Math.min(1, RULES.guardSpeed + (L?.light ?? 0)));

export function counter(a, b) {
  if (!a || !b) return 1;
  if (TYPES[a].beats === b) return RULES.strong;
  if (TYPES[b].beats === a) return RULES.weak;
  return 1;
}

export const rng = seeded; // .save() and .load() are in g.save and g.load

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// A spatial hash, so a game of 400 motherships and 2000 fleets only looks at
// what is near: grid.add(o), grid.each(x, y, r, fn) calls fn(o) for everything
// in the cells round (x, y) out to r (fn returns true to stop).
const GCELL = 256;
export function createGrid(cell = GCELL) {
  const m = new Map();
  const key = (ix, iy) => (ix + 2048) * 4096 + (iy + 2048);
  return {
    clear() { m.clear(); },
    add(o) { const k = key(Math.floor(o.x / cell), Math.floor(o.y / cell)); let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(o); },
    each(x, y, r, fn) {
      const x0 = Math.floor((x - r) / cell), x1 = Math.floor((x + r) / cell), y0 = Math.floor((y - r) / cell), y1 = Math.floor((y + r) / cell);
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const a = m.get(key(i, j)); if (a) for (const o of a) if (fn(o)) return true; }
      return false;
    },
  };
}
// distance from point p to the segment a-b
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

export const DEFAULT_TYPES = ['dart', 'lance', 'ward', 'lance', 'dart'];

// The map for teams of n (Phex: "player numbers per team choseable from 2 - 100 and
// the map size being adjusted accordingly"): the same room for every
// mothership, so the radius grows with the square root of the team size; the
// clock grows a little with it, the bonuses, rocks and orbs with the area.
export function mapFor(teamSize = RULES.teamSize) {
  const n = Math.max(RULES.minTeam, Math.min(RULES.maxTeam, Math.round(teamSize)));
  const s = Math.sqrt(n / 4);
  return { teamSize: n, s, R: Math.round(RULES.mapR * s), gameS: Math.round(15 * Math.max(1, Math.sqrt(s))) * 60 };
}

// Four teams of n; player 0 is you, the rest bots.
export function defaultPlayers(teamSize = RULES.teamSize) {
  const out = [];
  for (let t = 0; t < 4; t++) for (let k = 0; k < teamSize; k++) out.push({ team: t, bot: !(t === 0 && k === 0), name: t === 0 && k === 0 ? 'You' : `${TEAMS[t].name} ${k + 1}` });
  return out;
}

export function createGame(opts = {}) {
  // mode 'rift' (rift.js, docs/lms/rift-breach.md): two teams on a long band, anchors, HQs
  const riftOn = opts.mode === 'rift';
  const list = opts.players ?? (riftOn ? riftPlayers(opts.teamSize ?? 10) : defaultPlayers(mapFor(opts.teamSize).teamSize));
  // the map's size follows the biggest team
  const biggest = Math.max(1, ...[0, 1, 2, 3].map((t) => list.filter((p) => p.team === t).length));
  const map = riftOn ? { teamSize: Math.max(2, opts.teamSize ?? biggest), s: 1 } : mapFor(opts.teamSize ?? Math.max(RULES.teamSize, biggest));
  const rand = rng(opts.seed ?? 7);
  // the rift's band, drawn from the seed; R then only frames it (the path grid is 2R square)
  const rm = riftOn ? riftMap(rand, map.teamSize, opts.rift ?? {}) : null;
  const R = rm ? Math.ceil(Math.max(rm.L, rm.W) / 2 + 400) : map.R;
  const S = rm ? Math.sqrt(rm.L * rm.W / (Math.PI * RULES.mapR * RULES.mapR)) : map.s, AREA = S * S;
  // mode 'chill': one open world, no clock, no points, no fights between people, empty seats
  // (away) instead of bots; people take and leave seats any time (g.seat / g.unseat)
  const chill = opts.mode === 'chill';
  // chill: the map is a star system (system.js; Phex: "make chill modes map a star system")
  // a galaxy system is built from its plan, the same the galaxy map draws (system-plan.js)
  const galSys = chill && opts.galaxy ? opts.galaxy.gal.systems[opts.galaxy.here] : null;
  const sys = chill ? buildSystem(R, rand, galSys ? planOf(galSys) : null, galSys?.name ?? '') : null;
  // the galaxy: the system's zone and special change its world (zones.js); null: the plain chill world
  const play = chill && opts.galaxy ? playOf(opts.galaxy.gal.systems[opts.galaxy.here]) : null;
  const plain = !sys && !rm;   // Battle's round map
  const g = {
    R, teamSize: map.teamSize, gameS: chill ? Infinity : rm ? riftSize(map.teamSize).gameS : map.gameS, mode: chill ? 'chill' : rm ? 'rift' : 'battle',
    T: 0, over: null, phase: opts.setup ? 'setup' : 'play', events: [], helps: [], rand,
    play, players: [], fleets: [], battles: [], bonuses: [], rocks: [], zones: [], monsters: [], deposits: [], banks: [], structs: [], haulers: [], pirates: [], pirateAt: 0, sys, eco: null, bld: null, pir: null,
  };
  // g.size[type]: how many ships of it stand for one Lance, each that much weaker (RULES.size; the battle simulator can set all to 1).
  // g.capOf(type): a full fleet's ships. g.worth(f): what is left of f in Lances, so a full fleet of any type is worth RULES.cap: whatever
  // compares or adds up fleets of different types goes by that, never by ships
  g.size = { ...RULES.size };
  g.capOf = (type) => RULES.cap * g.size[type];
  g.worth = (f) => f.ships / g.size[f.type];
  let nextId = 1;
  const ev = (e) => { g.events.push({ T: g.T, ...e }); if (g.events.length > 400) g.events.splice(0, 100); if (chill) { for (const [pid, n] of xpOf(e)) gain(pid, n, e); for (const [pid, id, n] of deedsOf(e)) { const p = g.players[pid]; if (p && !p.away && !p.merc) { addDeed(p, id, n); g.staffDeed?.(pid, id, n); } } } };
  // your ship's level (levels.js): points for what you do in Chill, kept with your seat
  function gain(pid, n, e) {
    const p = g.players[pid]; if (!p || p.away || p.merc || !(n > 0)) return;
    const was = levelAt(p.xp); p.xp = Math.min(XP_MAX, p.xp + n); g.staffXp?.(pid, n, e);
    const lv = levelAt(p.xp); if (lv > was) ev({ type: 'level', pid, team: p.team, lv, x: p.x, y: p.y });
  }

  // ---------- the map: bonuses in no-teleport rings, rocks round them ----------
  const kinds = Object.keys(BONUS_KINDS);
  if (sys) {
    // the star system instead: the sun's core and the belt are the rocks, a no-teleport
    // ring round the sun and round every planet (riding along), treasure on moons and the comet
    for (const r of sys.rocks) g.rocks.push(r);
    g.zones.push({ x: 0, y: 0, r: sys.sun.corona });
    sys.bodies.forEach((o, i) => { if (o.zone) g.zones.push({ x: 0, y: 0, r: o.zone, on: i }); });
    for (const it of sys.items) {
      g.bonuses.push({ id: nextId++, x: 0, y: 0, kind: it.kind, loose: true, team: false, on: it.on, off: it.off, mod: it.kind === 'mod' ? FLAG_IDS[Math.floor(rand() * FLAG_IDS.length)] : null, active: true, back: 0 });
    }
  }
  // where everything that rides the system is at T: rings, items and monsters smoothly,
  // the belt's rocks in steps of STEP_S (true when they stepped: the path grid must follow)
  let beltAt = -1;
  const ride = (T) => {
    sys.update(T);
    const put = (o, smooth) => { const q = sys.rideAt(o, T, smooth); o.x = q.x; o.y = q.y; };
    for (const z of g.zones) if (z.on != null) put(z, true);
    for (const b of g.bonuses) if (b.on != null) put(b, true);
    for (const m of g.monsters) if (m.on != null || m.belt) put(m, true);
    for (const d of g.deposits) if (d.on != null || d.belt) put(d, true);
    const st = sys.step(T);
    if (st === beltAt) return false;
    beltAt = st;
    for (const r of g.rocks) if (r.belt) put(r, false);
    return true;
  };
  if (sys) ride(0);
  if (rm) {
    // the rift's band: its edges, ridges, rift and islands are the rocks; a bonus pocket in a no-teleport ring each
    for (const r of rm.rocks) g.rocks.push(r);
    for (const q of rm.pockets) {
      g.bonuses.push({ id: nextId++, x: q.x, y: q.y, kind: q.kind, team: false, active: true, back: 0 });
      g.zones.push({ x: q.x, y: q.y, r: RULES.noTpR });
    }
  }
  for (let k = 0; k < (plain ? 8 : 0); k++) {   // four out between the teams, four nearer the middle
    const a = k < 4 ? Math.PI / 4 + k * Math.PI / 2 : (k - 4) * Math.PI / 2, d = (k < 4 ? 2500 : 1400) * S;
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    g.bonuses.push({ id: nextId++, x, y, kind: kinds[k % 4], team: k >= 4, active: true, back: 0 });   // the inner four help the whole team
    g.zones.push({ x, y, r: RULES.noTpR });
    const gap = Math.floor(rand() * 4);
    for (let s = 0; s < 8; s++) {
      if (s === gap || s === gap + 4) continue;   // two ways in, on opposite sides
      const b = a + s * Math.PI / 4 + 0.2;
      g.rocks.push({ x: x + Math.cos(b) * 240, y: y + Math.sin(b) * 240, r: 72 + rand() * 14 });
    }
  }
  if (plain) g.bonuses.push({ id: nextId++, x: 0, y: 0, kind: 'ships', team: true, active: true, back: 0 });
  if (plain) g.zones.push({ x: 0, y: 0, r: RULES.noTpR });
  for (let s = 0; s < (plain ? 6 : 0); s++) {
    const b = s * Math.PI / 3 + 0.5;
    if (s === 1 || s === 4) continue;
    g.rocks.push({ x: Math.cos(b) * 250, y: Math.sin(b) * 250, r: 85 + rand() * 15 });
  }
  // a few loose rocks out in the open
  for (let s = 0; s < (plain ? 12 : 0); s++) {
    const b = s * Math.PI / 6 + rand() * 0.3, d = (2900 + rand() * 600) * S;
    g.rocks.push({ x: Math.cos(b) * d, y: Math.sin(b) * d, r: 60 + rand() * 40 });
  }

  // a free spot in the open: in the map, out of the no-teleport rings, off the rocks
  const zoneAt = (x, y, pad) => g.zones.some((z) => Math.hypot(x - z.x, y - z.y) < z.r + pad);
  const rockAt = (x, y, pad) => g.rocks.some((r) => Math.hypot(x - r.x, y - r.y) < r.r + pad);
  function openSpot(rMin, rMax, ok = () => true) {
    let x = 0, y = 0;
    for (let k = 0; k < 600; k++) {
      if (rm) {   // the rift: anywhere on the band between the HQ sections
        x = (rand() - 0.5) * (rm.L - 2 * rm.hqLen); y = (rand() - 0.5) * (rm.W - 400);
      } else {
        const a = rand() * Math.PI * 2, d = rMin + Math.sqrt(rand()) * (rMax - rMin);
        x = Math.cos(a) * d; y = Math.sin(a) * d;
      }
      if (!zoneAt(x, y, 80) && !rockAt(x, y, 150) && !sys?.busy(x, y) && ok(x, y, k)) break;
    }
    return { x, y };
  }
  g.openSpot = openSpot;

  // a bigger map: more bonuses in their rings (half of them team ones) and more loose rocks, for the same density
  for (let k = 0, extra = plain ? Math.round(8 * (AREA - 1)) : 0; k < extra; k++) {
    const { x, y } = openSpot(900, R - 700, (px, py) => g.zones.every((z) => Math.hypot(z.x - px, z.y - py) > 1200));
    const a = rand() * Math.PI * 2;
    g.bonuses.push({ id: nextId++, x, y, kind: kinds[k % 4], team: k % 2 === 1, active: true, back: 0 });
    g.zones.push({ x, y, r: RULES.noTpR });
    const gap = Math.floor(rand() * 4);
    for (let s = 0; s < 8; s++) {
      if (s === gap || s === gap + 4) continue;
      const b = a + s * Math.PI / 4 + 0.2;
      g.rocks.push({ x: x + Math.cos(b) * 240, y: y + Math.sin(b) * 240, r: 72 + rand() * 14 });
    }
  }
  for (let k = 0, extra = plain ? Math.round(12 * (AREA - 1)) : 0; k < extra; k++) {
    const { x, y } = openSpot(1200, R - 300);
    g.rocks.push({ x, y, r: 60 + rand() * 40 });
  }

  // loose items: one-use skill charges and modifiers, out in the open
  const LOOSE = chill || rm ? ['fortify', 'fortify', 'mod'] : ['fortify', 'double', 'mod'];   // chill: no points, the rift: no points race, so no 2x
  for (let k = 0, items = Math.max(6, Math.round(RULES.items * AREA)); k < items; k++) {
    const kind = LOOSE[k % 3];
    const at = openSpot(700, R - 300, (x, y) => g.bonuses.every((b) => Math.hypot(b.x - x, b.y - y) > 500));
    g.bonuses.push({ id: nextId++, ...at, kind, loose: true, team: false, mod: kind === 'mod' ? FLAG_IDS[Math.floor(rand() * FLAG_IDS.length)] : null, active: true, back: 0 });
  }

  // ---------- players ----------
  // Every mothership starts at a random spot, away from the others (Phex:
  // "placement should be random and not together ... just not in the no
  // teleport areas").
  const spawns = [];
  // the rift's rules (rift.js); its start spots are in each team's HQ section
  g.rift = rm ? createRift(g, rm, { ev, TYPES, RULES, dockAll: (p) => dockAll(p) }) : null;
  function addPlayer(p, i, at) {
    const pl = {
      id: i, team: p.team, bot: !chill && !!p.bot, away: chill && !!p.away, name: p.name ?? `P${i + 1}`, treasures: 0, found: {}, xp: 0, fix: null, ...(chill && { scanned: [], fed: {}, pts: freshPoints(), deeds: {}, show: [], staff: freshStaff(), docked: false, docking: null }),
      x: at.x, y: at.y,
      hull: RULES.hull, defeated: false, lastStand: 'none', // 'armed' after defeat, 'using' in its first fight, 'spent' (burning)
      reserve: RULES.reserve, points: 0, kills: 0, nextShips: RULES.replenishS,
      tpReady: 0, tpTo: null, shieldOn: false, shieldUntil: 0, shieldReady: 0, breakerReady: 0,
      fortifyN: 1, fortifyUntil: 0, doubleN: 1, double: null,
      fleets: [],
    };
    for (let f = 0; f < RULES.fleets; f++) {
      const fl = {
        id: nextId++, owner: i, idx: f, type: (p.types ?? DEFAULT_TYPES)[f], flag: (p.flags ?? DEFAULT_FLAGS)[f],
        mod: null, modUntil: 0, jamUntil: 0, ships: 0,
        x: pl.x, y: pl.y, hx: 1, hy: 0, state: 'home', order: null, path: null, repath: 0,
        battle: null, start: 0, dmg: 0, did: [0, 0, 0], fx: 0, boostUntil: 0, boostReady: 0,
        retreat: 0, overUntil: 0, beaten: null, fill: 0, mon: null, monLost: 0,
      };
      fl.ships = fl.start = g.capOf(fl.type);
      pl.fleets.push(fl);
      g.fleets.push(fl);
    }
    g.players.push(pl);
    return pl;
  }
  list.forEach((p, i) => {
    const at = rm ? g.rift.spawn(p.team, i) : openSpot(900, R - 400, (x, y, k) => spawns.every((s) => Math.hypot(s.x - x, s.y - y) > (k < 400 ? RULES.spawnGap : RULES.spawnGap / 2)));
    spawns.push(at);
    addPlayer(p, i, at);
  });
  for (const p of g.players) dockAll(p);

  // ---------- space monsters: out in the open, away from motherships and rings ----------
  const monOff = Math.floor(rand() * MONSTER_IDS.length);
  const monHp = (kind, m) => m?.job ? MONSTERS[kind].hp * RULES.chillHp * strengthOf(m.job).hp : MONSTERS[kind].hp * (chill ? RULES.chillHp : 1) * (play?.monHp ?? 1) * (m?.warden ? WARDEN.hp : 1);
  g.monHp = monHp;
  for (let k = 0, n = rm ? 0 : Math.round(Math.max(3, Math.round(RULES.monsters * AREA)) * (chill ? RULES.chillMonsters : 1) * (play?.monN ?? 1)); k < n; k++) {
    const at = openSpot(1300, R - 600, (x, y) => g.players.every((p) => Math.hypot(p.x - x, p.y - y) > 1300)
      && g.bonuses.every((b) => Math.hypot(b.x - x, b.y - y) > 700) && g.monsters.every((m) => Math.hypot(m.x - x, m.y - y) > 1400));
    const kind = MONSTER_IDS[(k + monOff) % MONSTER_IDS.length];
    g.monsters.push({ id: nextId++, kind, x: at.x, y: at.y, hp: monHp(kind), alive: true, back: 0, by: null, phase: 0, rage: false, kin: [] });
  }
  // the galaxy (walls.js): a gate system of the outer arms has its Warden, a watcher six times as tough;
  // beating it opens the Warden line for everyone who fought it (the server keeps that)
  g.gate = chill && opts.galaxy ? gateOf(opts.galaxy.gal, opts.galaxy.here) : null;
  g.wardenWins = [];   // [{ T, who }] each time a Warden went down
  // step 4b (war.js): people fight in the battle zones and the core; a prize system is taken by a team alone there;
  // g.mineBoost[team]: the mining a team's prizes give (the server sets it with g.prizes, for every copy at once)
  // the Aerie (galaxy layout 5): the team whose Merc dock is here, else null (mercs.js rents only there)
  g.dock = galSys?.aerie ?? null;
  g.sysId = galSys?.id ?? null; g.fair = galSys?.fair ?? null; g.toy = thingOf(galSys); g.hub = g.fair != null && galSys.spot === 0;   // a fair (fairs.js): it belongs to no team, nobody builds there; what stands there, only a look
  g.war = chill && opts.galaxy ? createWar(g, { system: galSys, ev, holder: opts.galaxy.prizeHolder ?? -1 }) : null;
  g.mineBoost = [1, 1, 1, 1];
  if (g.gate === 'warden') {
    const at = openSpot(1300, R - 600, (x, y) => g.players.every((p) => Math.hypot(p.x - x, p.y - y) > 1600) && g.monsters.every((m) => Math.hypot(m.x - x, m.y - y) > 1000));
    const m = { id: nextId++, kind: 'watcher', x: at.x, y: at.y, alive: true, back: 0, by: null, phase: 0, rage: false, kin: [], warden: true };
    m.hp = monHp('watcher', m); g.monsters.push(m);
  }
  // the core (ancients.js): the ruins of the ancient structures, each waiting to be repaired on its spot
  g.ruins = (chill && opts.galaxy ? ruinsOf(opts.galaxy.gal, opts.galaxy.here) : []).map((kind, i) => {
    const at = openSpot(1500 + i * 600, R - 900, (x, y) => g.players.every((p) => Math.hypot(p.x - x, p.y - y) > 1200) && g.monsters.every((m) => Math.hypot(m.x - x, m.y - y) > 700));
    return { kind, x: at.x, y: at.y };
  });
  // the Aerie (galaxy layout 5): its great ring station with the Merc dock, out in the open (mercs.md, step 3);
  // only something to look at and tap (choice: renting works anywhere in your own Aerie)
  g.station = g.dock != null ? (() => { const at = openSpot(1600, R - 1500, (x, y) => g.players.every((p) => Math.hypot(p.x - x, p.y - y) > 1400)); return { kind: 'aerie', team: g.dock, x: at.x, y: at.y, r: 520 }; })() : null;
  // the star system's lairs: the first monsters move in (a kraken on a moon, a wyrm at
  // the ice planet, hives in the belt's corridor) and ride along
  if (sys) {
    sys.lairs.forEach((l, k) => {
      const m = g.monsters[k];
      if (!m) return;
      m.kind = l.kind; m.hp = monHp(l.kind);
      if (l.belt) m.belt = { ...l.belt }; else { m.on = l.on; m.off = l.off; }
    });
    // the economy (economy.js): deposits to mine, a bank, energy
    g.eco = createEconomy(g, { sys, rand, newId: () => nextId++, ev, play });
    g.bld = createBuilder(g, { sys, R, newId: () => nextId++, ev, yes: (e) => yes(e), no: (w) => no(w) });
    g.pir = createPirates(g, { R, rand, newId: () => nextId++, ev, TYPES, RULES, play });
    g.fix = createRepair(g, { ev, yes: (e) => yes(e), no: (w) => no(w), tpWhy: (p, x, y) => tpWhy(p, x, y), dockAll: (p) => dockAll(p) });   // the start: your ship is a wreck (repair.js)
    // mercs (mercs.js): crews rented at the Aerie and called for missions
    g.merc = createMercs(g, { ev, yes: (e) => yes(e), no: (w) => no(w), RULES, TYPES, R });
    ride(0);
  }

  // ---------- helpers ----------
  // the rocks in a grid; built again if the list of rocks changes (tests clear it)
  const rockGrid = createGrid();
  let MAXROCK = 0, rocksSeen = null, rocksLen = -1;
  const rocksNow = () => {
    if (rocksSeen === g.rocks && rocksLen === g.rocks.length) return;
    rockGrid.clear(); for (const r of g.rocks) rockGrid.add(r);
    MAXROCK = Math.max(0, ...g.rocks.map((r) => r.r)); rocksSeen = g.rocks; rocksLen = g.rocks.length;
  };
  rocksNow();
  const fleetById = new Map(g.fleets.map((f) => [f.id, f]));
  const P = (id) => g.players[id];
  const F = (id) => fleetById.get(id);
  // battles by id: rebuilt only when the list changes (a battle starts or ends)
  let battleList = null, battleLen = -1;
  const battleById = new Map();
  g.M = (id) => g.monsters.find((m) => m.id === id);
  const B = (id) => {
    if (battleList !== g.battles || battleLen !== g.battles.length) { battleById.clear(); for (const b of g.battles) battleById.set(b.id, b); battleList = g.battles; battleLen = g.battles.length; }
    return battleById.get(id);
  };
  const hostile = (a, b) => (!chill || !!g.war?.zone) && P(a).team !== P(b).team;   // chill: nobody fights people, but in a galaxy's battle zones and core
  g.P = P; g.F = F; g.B = B; g.hostile = hostile;
  g.inZone = (x, y) => g.zones.some((z) => Math.hypot(x - z.x, y - z.y) < z.r);
  g.inRock = (x, y, pad = 0) => rocksNow() || rockGrid.each(x, y, MAXROCK + pad, (r) => Math.hypot(x - r.x, y - r.y) < r.r + pad);
  g.teamPoints = (t) => g.players.filter((p) => p.team === t).reduce((s, p) => s + p.points, 0);
  g.fleetAt = (f) => ({ x: f.x, y: f.y });
  g.msUnderAttack = (pid) => g.battles.some((b) => b.ms === pid);

  function dockAt(p, f) {
    if (f.cargo) g.eco?.unload(p, f);   // chill: cargo into the bank
    // ships lost to a monster come back whole at home (Phex: "no losses")
    if (f.monLost) { ev({ type: 'whole', fid: f.id, pid: p.id, team: p.team, n: f.monLost, x: p.x, y: p.y }); f.ships += f.monLost; f.monLost = 0; }
    const a = f.idx / RULES.fleets * Math.PI * 2 - Math.PI / 2;
    f.x = p.x + Math.cos(a) * 125; f.y = p.y + Math.sin(a) * 125; f.hx = Math.cos(a); f.hy = Math.sin(a);
  }
  function dockAll(p) { for (const f of p.fleets) if (f.state === 'home') dockAt(p, f); }

  // chill: a person takes an empty seat, or leaves it (the server calls these, for everyone at
  // once; they are not commands from a phone). A seat left empty waits with its fleets at home.
  // carry (galaxy, travel.js): what the person brings from the system they jumped from
  g.seat = (pid, name, carry) => {
    const p = P(pid);
    if (!chill || !p) return no(txt('not a chill seat'));
    p.away = false; p.merc = null; p.together = false; p.leader = false; if (name) p.name = name;
    // whoever sat here before: their collection goes, and no ships have piled up while it was empty
    p.treasures = 0; p.found = {}; p.xp = carry?.xp ?? 0; p.fix = carry?.fix ?? null; p.pts = { ...(carry?.pts ?? freshPoints()) }; p.deeds = { ...carry?.deeds }; p.show = [...(carry?.show ?? [])]; p.scanned = cleanScans(carry?.scanned); p.fed = {}; p.staff = structuredClone(carry?.staff ?? freshStaff()); p.docked = false; p.docking = null; p.far = 0; p.reserve = RULES.reserve; p.nextShips = g.T + RULES.replenishS;
    p.hull = RULES.hull; p.defeated = false; p.lastStand = 'none';   // a seat left by a beaten mothership (war.js) is whole again
    g.eco?.reset(p);   // a fresh bank
    p.comeback = [];
    if (carry) { for (const k of ['ore', 'ice', 'gas', 'energy', 'crystal', 'antimatter']) p[k] = carry[k] ?? 0; p.treasures = carry.treasures; p.found = { ...carry.found };
      p.comeback = (carry.comeback ?? []).map(([n, left]) => [n, g.T + left]); }   // ships lost in a battle zone: still on their way home
    g.merc?.arrive(pid, carry?.mercs);   // your crews come with you (mercs.js)
    g.fix?.arrive(p);   // a repair under way goes on by an ore rock here (repair.js)
    ev({ type: 'seatIn', pid, team: p.team, x: p.x, y: p.y });
    return yes({});
  };
  // chill has no player limit (Phex: "chill mode has no player limit. one mode for all"): when every
  // seat is taken the server adds one, on the team with the fewest, at a free spot. Empty until g.seat.
  // team: on that team (the galaxy keeps you on your arm's team), else the one with the fewest
  g.addSeat = (want) => {
    if (!chill) return no(txt('only the chill world grows'));
    const n = TEAMS.map((t) => g.players.filter((p) => p.team === t.id && !p.merc).length), team = TEAMS.some((t) => t.id === want) ? want : n.indexOf(Math.min(...n)), i = g.players.length;
    const at = openSpot(900, R - 400, (x, y, k) => g.players.every((q) => Math.hypot(q.x - x, q.y - y) > (k < 400 ? RULES.spawnGap / 2 : RULES.spawnGap / 4)));
    const p = addPlayer({ team, away: true, name: `${TEAMS[team].name} ${n[team] + 1}` }, i, at);
    for (const f of p.fleets) fleetById.set(f.id, f);   // a grown seat's fleets answer commands too
    p.reserve = RULES.reserve; p.nextShips = g.T + RULES.replenishS;
    g.eco?.reset(p);
    dockAll(p);
    ev({ type: 'seatAdded', pid: i, team, x: p.x, y: p.y });
    return yes({ pid: i });
  };
  // the server, when a prize changes hands anywhere in the galaxy: how many each team holds (not a phone's command)
  g.prizes = (counts) => {
    if (!g.war || !Array.isArray(counts) || counts.length !== 4) return no(txt('not in a galaxy'));
    g.mineBoost = counts.map((n) => prizeBoost(n));
    return yes({});
  };
  // the server, when a person discovered a system (not a phone's command): points for their level
  g.earn = (pid, what, n = 0) => {   // 'job': a mission's own (jobs.js, missions.js)
    if (chill && P(pid) && what === 'job' && n > 0) { gain(pid, Math.min(1000, Math.floor(n))); return yes({}); }
    if (!chill || !P(pid) || what !== 'found') return no('?');
    gain(pid, XP.found); addDeed(P(pid), 'pathfinder', 1); g.staffDeed?.(pid, 'pathfinder', 1); return yes({});
  };
  g.unseat = (pid) => {
    const p = P(pid);
    if (!chill || !p) return no(txt('not a chill seat'));
    g.merc?.gone(pid);   // your crews' missions end here; they go with you in your carry
    g.fix?.gone(p);
    p.away = true; p.tpTo = null;
    for (const f of p.fleets) {
      f.ships += f.monLost ?? 0; f.monLost = 0;
      Object.assign(f, { state: 'home', order: null, path: null, mon: null, battle: null, retreat: 0, boostUntil: 0, x: p.x, y: p.y });
    }
    dockAll(p);
    ev({ type: 'seatOut', pid, team: p.team, x: p.x, y: p.y });
    return yes({});
  };

  // ---------- paths round the rocks (A* on a coarse grid, then straightened) ----------
  const CELL = 80, N = Math.ceil(2 * R / CELL), PAD = 34;
  const blocked = new Uint8Array(N * N);
  const cx = (i) => -R + (i + 0.5) * CELL;
  const outside = rm ? (x, y) => g.rift.off(x, y) : (x, y) => Math.hypot(x, y) > R - 40;   // the rift: off the band
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = cx(i), y = cx(j);
    blocked[j * N + i] = outside(x, y) || g.inRock(x, y, PAD) ? 1 : 0;
  }
  // the star system's belt stepped: the rock grid and the path grid's belt cells again,
  // fleets a rock stepped onto pushed off it, paths that now cross a rock searched again
  function beltMoved(push) {
    rocksLen = -1; rocksNow();
    const a0 = sys.belt.r0 - 2 * CELL, a1 = sys.belt.r1 + 2 * CELL;
    for (let j = 0; j < N; j++) {
      const y = cx(j);
      if (Math.abs(y) > a1) continue;
      for (let i = 0; i < N; i++) {
        const x = cx(i), d = Math.hypot(x, y);
        if (d < a0 || d > a1) continue;
        blocked[j * N + i] = d > R - 40 || g.inRock(x, y, PAD) ? 1 : 0;
      }
    }
    if (!push) return;
    for (const f of g.fleets) {
      if (f.state === 'home') continue;
      const d = Math.hypot(f.x, f.y);
      // inside the band's wall: out to its nearer side, along the way from the sun
      if (d > a0 && d < a1 && g.inRock(f.x, f.y, 14)) {
        if (sys.shape) {   // another shape than the double ring: the nearest free spot in or out
          for (let s = 40; s <= 480; s += 40) { const to = [d + s, d - s].find((q) => !g.inRock(f.x * q / d, f.y * q / d, 14)); if (to !== undefined) { f.x *= to / d; f.y *= to / d; break; } }
        } else {
          const band = sys.bands.reduce((a, b) => (Math.abs(b.d - d) < Math.abs(a.d - d) ? b : a));
          const to = band.d + (d < band.d ? -1 : 1) * (160 * sys.k + 14);
          f.x *= to / (d || 1); f.y *= to / (d || 1);
        }
      }
      if (d > a0 - 400 && d < a1 + 400) rockGrid.each(f.x, f.y, MAXROCK + 14, (r) => {
        const q = Math.hypot(f.x - r.x, f.y - r.y);
        if (q < r.r + 14) { const k = (r.r + 14) / (q || 1); f.x = r.x + (f.x - r.x) * k; f.y = r.y + (f.y - r.y) * k; }
        return false;
      });
      if (f.state === 'move' && f.path?.length) {
        let ax = f.x, ay = f.y;
        for (const w of f.path) { if (!g.los(ax, ay, w.x, w.y)) { f.path = null; break; } ax = w.x; ay = w.y; }
      }
    }
  }
  let losStamp = 0;
  // nothing in the way from a to b: walk the segment through the rock grid
  g.los = (ax, ay, bx, by, pad = PAD - 6) => {
    rocksNow();
    const l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l / GCELL)), reach = GCELL * 0.5 + MAXROCK + pad;
    const mark = ++losStamp;   // each rock looked at once a call
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
      if (rockGrid.each(x, y, reach, (r) => { if (r._los === mark) return false; r._los = mark; return segDist(r.x, r.y, ax, ay, bx, by) <= r.r + pad; })) return false;
    }
    return true;
  };
  const cellOf = (x, y) => [Math.max(0, Math.min(N - 1, Math.floor((x + R) / CELL))), Math.max(0, Math.min(N - 1, Math.floor((y + R) / CELL)))];
  function freeNear(i, j) {
    if (!blocked[j * N + i]) return [i, j];
    for (let d = 1; d < 8; d++) for (let a = -d; a <= d; a++) for (const [di, dj] of [[a, -d], [a, d], [-d, a], [d, a]]) {
      const ii = i + di, jj = j + dj;
      if (ii >= 0 && jj >= 0 && ii < N && jj < N && !blocked[jj * N + ii]) return [ii, jj];
    }
    return [i, j];
  }
  // stamps instead of clearing the arrays for every search (a big map has 360,000 cells)
  const gs = new Float32Array(N * N), from = new Int32Array(N * N), seen = new Uint32Array(N * N), touched = new Uint32Array(N * N);
  let stamp = 0;
  // the open list: a binary heap in typed arrays (no garbage per search)
  let hk = new Float64Array(1 << 14), hv = new Int32Array(1 << 14), hn = 0;
  const hpush = (key, v) => {
    if (hn === hk.length) { const k2 = new Float64Array(hn * 2), v2 = new Int32Array(hn * 2); k2.set(hk); v2.set(hv); hk = k2; hv = v2; }
    let c = hn++;
    while (c) { const p = (c - 1) >> 1; if (hk[p] <= key) break; hk[c] = hk[p]; hv[c] = hv[p]; c = p; }
    hk[c] = key; hv[c] = v;
  };
  const hpop = () => {
    const top = hv[0], key = hk[--hn], v = hv[hn];
    let c = 0;
    for (;;) { const l = 2 * c + 1, r = l + 1; let m = -1, mk = key; if (l < hn && hk[l] < mk) { m = l; mk = hk[l]; } if (r < hn && hk[r] < mk) m = r; if (m < 0) break; hk[c] = hk[m]; hv[c] = hv[m]; c = m; }
    if (hn) { hk[c] = key; hv[c] = v; }
    return top;
  };
  // searches round rocks are the costly part: at most PATH_BUDGET a tick,
  // the rest get null and keep their old path (or fly straight) a moment longer
  g.pathBudget = Infinity;
  g.findPath = (ax, ay, bx, by) => {
    if (g.los(ax, ay, bx, by)) return [{ x: bx, y: by }];
    if (g.pathBudget <= 0) return null;
    g.pathBudget--;
    const [si, sj] = freeNear(...cellOf(ax, ay)), [ti, tj] = freeNear(...cellOf(bx, by));
    const s = sj * N + si, t = tj * N + ti;
    stamp++;
    const G = (q) => (touched[q] === stamp ? gs[q] : Infinity);
    hn = 0; hpush(0, s); gs[s] = 0; touched[s] = stamp; from[s] = -1;
    // a little greedy (x1.2): far quicker on a big map, paths barely longer
    const h = (k) => { const i = k % N, j = (k / N) | 0; const dx = Math.abs(i - ti), dy = Math.abs(j - tj); return 1.2 * (Math.max(dx, dy) + 0.414 * Math.min(dx, dy)); };
    let found = false;
    while (hn) {
      const k = hpop();
      if (seen[k] === stamp) continue;
      seen[k] = stamp;
      if (k === t) { found = true; break; }
      const i = k % N, j = (k / N) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        const q = jj * N + ii;
        if (blocked[q] || seen[q] === stamp) continue;
        if (di && dj && (blocked[j * N + ii] || blocked[jj * N + i])) continue;   // no cutting corners
        const c = gs[k] + (di && dj ? 1.414 : 1);
        if (c < G(q)) { gs[q] = c; touched[q] = stamp; from[q] = k; hpush(c + h(q), q); }
      }
    }
    if (!found) return [{ x: bx, y: by }];
    const cells = [];
    for (let k = t; k !== -1; k = from[k]) cells.push({ x: cx(k % N), y: cx((k / N) | 0) });
    cells.reverse();
    cells[cells.length - 1] = { x: bx, y: by };
    // straighten: from where we are, go on to the last point still in sight
    const out = [];
    let at = { x: ax, y: ay }, k = 0;
    while (k < cells.length) {
      // gallop out (1, 2, 4, ... cells on) while in sight, then halve back: a few looks, not one a cell
      const sees = (m) => g.los(at.x, at.y, cells[m].x, cells[m].y);
      let far = k, step = 1;
      while (far + step < cells.length && sees(far + step)) { far += step; step *= 2; }
      for (step >>= 1; step >= 1; step >>= 1) if (far + step < cells.length && sees(far + step)) far += step;
      out.push(cells[far]);
      at = cells[far];
      k = far + 1;
    }
    return out;
  };

  // ---------- commands ----------
  const no = (why) => ({ ok: false, why });
  const yes = (extra) => ({ ok: true, ...extra });

  let bonusList = null, bonusLen = -1;
  const bonusMap = new Map();
  const bonusById = (id) => {
    if (bonusList !== g.bonuses || bonusLen !== g.bonuses.length) { bonusMap.clear(); for (const b of g.bonuses) bonusMap.set(b.id, b); bonusList = g.bonuses; bonusLen = g.bonuses.length; }
    return bonusMap.get(id);
  };
  g.targetPos = targetPos;   // where a flying fleet is heading (view.js: Mindcrown)
  function targetPos(f) {
    const o = f.order;
    if (!o) return null;
    if (o.kind === 'point') return o;
    if (o.kind === 'home') return P(f.owner);
    if (o.kind === 'ms') return P(o.id);
    if (o.kind === 'fleet') { const t = F(o.id); return t && t.state !== 'home' && t.ships > 0 ? t : null; }
    if (o.kind === 'battle') return B(o.id) ?? null;
    if (o.kind === 'bonus') { const b = bonusById(o.id); return b?.active ? b : null; }
    if (o.kind === 'monster') { const m = g.M(o.id); return m?.alive ? m : null; }
    if (o.kind === 'deposit') return g.eco?.dep(o.id) ?? null;
    if (o.kind === 'portal') { const s = g.bld?.s(o.id); return s?.built ? s : null; }
    if (o.kind === 'pirate') return g.pir?.p(o.id) ?? null;
    return null;
  }

  // formation flight (formation.js, docs/lms/flags.md): g.together turns it on for all your orders, { form: true } is for one
  g.boostX = RULES.boost;
  const edgeClamp = (x, y) => { if (rm) return g.rift.clamp(x, y); const r = Math.hypot(x, y), k = r > R - 60 ? (R - 60) / r : 1; return { x: x * k, y: y * k }; };
  const forms = installForms(g, { newId: () => nextId++, targetOf: (f) => targetPos(f), clamp: edgeClamp });
  g.together = (pid, on) => { const p = P(pid); if (!p || p.away) return no(txt('not now')); p.together = !!on; return yes({ on: p.together }); };
  // Break away: at full speed to where they were going
  g.breakAway = (pid) => { let n = 0; for (const f of P(pid)?.fleets ?? []) if (forms.of(f) || (f.pace != null && f.state === 'move')) { forms.leave(f); f.path = null; f.repath = 0; n++; } return n ? yes({ n }) : no(txt('not in a formation')); };

  g.send = (pid, ids, target, how = null) => {
    const p = P(pid);
    if (g.over) return no(txt('the game is over'));
    const now = fleetsNow(p), fleets = ids.map(F).filter((f) => f && f.owner === pid && now.includes(f));   // a wreck has one fleet (repair.js)
    if (!fleets.length) return no(txt('no fleet'));
    if (!target) return no(txt('no target'));
    if (target.kind === 'point' && rm) target = { kind: 'point', ...g.rift.clamp(target.x, target.y) };
    else if (target.kind === 'point') {
      const r = Math.hypot(target.x, target.y);
      if (r > R - 60) target = { kind: 'point', x: target.x / r * (R - 60), y: target.y / r * (R - 60) };
    }
    if (target.kind === 'ms' && !hostile(pid, target.id) && target.id !== pid) target = { kind: 'ms', id: target.id };
    if (target.kind === 'ms' && target.id === pid) target = { kind: 'home' };
    if (target.kind === 'home' && fleets.every((f) => f.state === 'home')) return no(txt('already home'));
    let sent = 0;
    const why = [], went = [], broke = !how?.form && !how?.rally && fleets.some((f) => f.state === 'move' && forms.of(f));   // an order to a formation breaks it
    for (const f of fleets) {
      if (f.retreat > 0) { why.push('retreating'); continue; }
      if (f.state === 'battle') { why.push(txt('in battle: retreat first')); continue; }
      if (f.state === 'home' && f.battle) { why.push('defending'); continue; }
      if (f.ships <= 0) { why.push('empty'); continue; }
      if (target.kind === 'monster' && !g.M(target.id)?.alive) { why.push(txt('that monster is gone')); continue; }
      if (target.kind === 'home' && f.state === 'home') continue;
      // chill: a fleet sent to mine with a full hold, or a load of another kind, docks at home first and then
      // goes (Phex: "when sending to mine, dont fly there with fully loaded fleets")
      const dep = target.kind === 'deposit' && f.cargo > 0 && f.state !== 'home' ? g.eco?.dep(target.id) : null;
      const unloadFirst = !!dep && (f.cargoKind !== dep.kind || f.cargo >= g.worth(f) * (g.eco?.hold(f) ?? Infinity) - 1e-6);
      f.order = unloadFirst ? { kind: 'home', then: { ...target } } : { ...target };
      f.state = 'move';
      f.path = null; f.repath = 0; f.rally = null; forms.leave(f);
      if (!unloadFirst) went.push(f);
      sent++;
    }
    if (!sent) return no(why[0] ?? txt('nothing to send'));
    if (target.kind === 'fleet' || target.kind === 'ms') { const t = targetPos(fleets[0]); if (t) ev({ type: 'order', pid, x: t.x, y: t.y }); }
    const formed = !broke && !how?.rally && (how?.form || p.together) && FORM.kinds.includes(target.kind) && went.length > 1 && !!forms.start({ fleets: went, to: target, team: p.team, by: pid });
    return yes({ sent, ...(broke && { broke }), ...(formed && { formed }) });
  };

  // chill: a build site (build.js); the team's bank pays, a convoy carries it there
  g.build = (pid, kind, x, y) => (g.bld ? g.bld.build(pid, kind, x, y) : no(txt('only in a chill world')));
  // the 🏗 page's actions (built.md): mend a structure of your team, take your own down, and Defend:
  // your fleets at home fly to it
  g.repair = (pid, sid) => (g.bld ? g.bld.repair(pid, sid) : no(txt('only in a chill world')));
  // the server's alone (the repair of everything you have in the galaxy, server/lms/match.js): what it costs, the mending, and how much you have in other systems
  g.payMend = (pid, cost) => { const p = g.P(pid), C = Object.entries(cost ?? {}); if (!g.bld || !p || p.away || !C.length || C.some(([k, n]) => !(n > 0) || !((p[k] ?? 0) >= n))) return no('?'); for (const [k, n] of C) p[k] -= n; return yes({}); };
  g.mendFree = (pid, sid) => (g.bld ? g.bld.mendFree(pid, sid) : no('?'));
  g.setFar = (pid, n) => { const p = g.P(pid); if (!g.bld || !p || p.away || !(n >= 0)) return no('?'); p.far = Math.floor(n); return yes({}); };
  g.takeDown = (pid, sid) => (g.bld ? g.bld.takeDown(pid, sid) : no(txt('only in a chill world')));
  g.upgrade = (pid, sid) => (g.bld ? g.bld.upgrade(pid, sid) : no(txt('only in a chill world')));   // structure levels (levels.md)
  // the trading post (docs/lms/market.md): only while your mothership is at the Market
  g.trade = (pid, from, to, n) => {
    const p = P(pid); if (!p || p.away || !g.eco) return no(txt('only in a chill world'));
    return g.fair === MARKET ? g.eco.trade(p, from, to, n) : no(txt('The trading post is at the Market'));
  };
  g.defend = (pid, sid) => {
    const p = P(pid), s = (g.structs ?? []).find((q) => q.id === sid);
    if (!p || !s || s.team !== p.team) return no(txt('not your team\'s'));
    const ids = g.fleets.filter((f) => f.owner === pid && f.state === 'home' && f.ships > 0).map((f) => f.id);
    if (!ids.length) return no(txt('no fleet at home'));
    const r = g.send(pid, ids, { kind: 'point', x: s.x, y: s.y });
    return r.ok ? yes({ sent: r.sent }) : r;
  };

  // how fast a fleet flies now, and when it gets where it is going (null when it is not flying)
  g.speedOf = (f) => Math.min(f.pace ?? Infinity, TYPES[f.type].speed * guardSpeed(f, g.T, leadOf(P(f.owner), f)) * factor(P(f.owner), 'speed', f.type));
  g.eta = (f) => {
    if (!f || f.state !== 'move') return null;
    if (forms.of(f)) return forms.eta(f);
    const t = targetPos(f);
    if (!t) return null;
    let len = 0, ax = f.x, ay = f.y;
    for (const w of f.path ?? []) { len += Math.hypot(w.x - ax, w.y - ay); ax = w.x; ay = w.y; }
    len += Math.hypot(t.x - ax, t.y - ay);
    const v = g.speedOf(f), bt = Math.max(0, f.boostUntil - g.T), fast = v * RULES.boost * bt;
    return len <= fast ? len / (v * RULES.boost) : bt + (len - fast) / v;
  };

  g.boost = (pid, fid) => {
    const f = F(fid);
    if (!f || f.owner !== pid) return no(txt('no fleet'));
    if (f.state === 'home' || f.state === 'battle') return no(txt('only while flying'));
    const q = P(pid), again = f.encore === true && hasUnique(q, 'encore') && g.T >= f.boostUntil, rest = g.T < f.boostReady;   // Encore: twice in a row
    if (rest && !again) return no(txt('ready in {boostReady} s', { boostReady: Math.ceil(f.boostReady - g.T) }));
    if (hasUnique(q, 'encore')) f.encore = !rest;
    f.boostUntil = g.T + RULES.boostS * factor(q, 'boostFor'); f.boostReady = g.T + RULES.boostCd * factor(q, 'boostWait');
    ev({ type: 'boost', fid, x: f.x, y: f.y, team: P(pid).team });
    return yes();
  };

  g.retreat = (pid, fid) => {
    const f = F(fid);
    if (!f || f.owner !== pid) return no(txt('no fleet'));
    if (f.state === 'home') return no(txt('already home'));
    if (f.retreat > 0) return no(txt('already retreating'));
    f.retreat = RULES.retreatS;
    ev({ type: 'retreatStart', fid, x: f.x, y: f.y, team: P(pid).team });
    return yes();
  };

  g.setType = (pid, fid, type) => {
    const f = F(fid);
    if (!f || f.owner !== pid) return no(txt('no fleet'));
    if (!TYPES[type]) return no(txt('no such type'));
    if (f.state !== 'home' || f.battle) return no(txt('only at home'));
    // as much as it was worth, in whole ships; what is over goes to the reserve
    const n = Math.floor(g.worth(f) * g.size[type]), turn = g.size[type] / g.size[f.type];
    P(pid).reserve += g.worth(f) - n / g.size[type];
    f.dmg *= TYPES[type].hp / TYPES[f.type].hp / turn; f.monLost = Math.floor((f.monLost ?? 0) * turn); f.ships = f.start = n; f.fill = 0;
    f.type = type;
    return yes();
  };

  g.setFlag = (pid, fid, flag) => {
    const f = F(fid);
    if (!f || f.owner !== pid) return no(txt('no fleet'));
    if (!FLAGS[flag]) return no(txt('no such flagship'));
    // chill has no setup before a match (docs/lms/start-screen.md): there a flagship changes at home, like a type
    if (g.phase !== 'setup' && !chill) return no(txt('only in the setup'));
    if (f.state !== 'home' || f.battle) return no(txt('only at home'));
    f.flag = flag;
    return yes();
  };
  g.begin = () => {
    if (g.phase !== 'setup') return no(txt('already playing'));
    g.phase = 'play';
    ev({ type: 'begin' });
    return yes();
  };

  // Teleport: it charges for RULES.teleportDelay s, then the mothership jumps,
  // and with it its docked fleets and the fleets named in fids (Phex: "the group
  // comes along ... its an implicit recall. delaying the teleport and all its
  // consequences ... an abort by tapping it"). Nothing happens until it jumps:
  // no recharge, no move. Fleets fighting (a battle or a monster) or retreating stay.
  // landing: the rift's jump still lands on an anchor lost on the way (the danger of a slow jump)
  const tpWhy = (p, x, y, landing = false) => {
    if (g.msUnderAttack(p.id)) return WHY.attack;
    if (rm && !landing) { const w = g.rift.tpWhy(p, x, y); if (w) return w; } else if (Math.hypot(x, y) > R - 200) return txt('too close to the edge');
    if (g.inZone(x, y)) return txt('no teleport round a bonus');
    if (g.inRock(x, y, 120)) return WHY.rocks;
    if (g.players.some((q) => q !== p && Math.hypot(q.x - x, q.y - y) < 260)) return WHY.ms;
    if (g.players.some((q) => q !== p && q.tpTo && Math.hypot(q.tpTo.x - x, q.tpTo.y - y) < 260)) return txt('another mothership is going there');
    return null;
  };
  g.teleport = (pid, x, y, fids = []) => {
    const p = P(pid);
    if (p.tpTo) return no(txt('already teleporting'));
    if (broken(p)) return no(txt('repair your ship first'));
    if (!g.eco && g.T < p.tpReady) return no(txt('ready in {tpReady} s', { tpReady: Math.ceil(p.tpReady - g.T) }));
    const why = tpWhy(p, x, y);
    if (why) return no(why);
    // chill: no timer, it costs energy (Phex: "teleportation shouldnt be on a timer but needs energy")
    const cost = g.eco?.tpCost(p, x, y, fids.length) ?? 0;
    if (g.eco && p.energy < cost) return no(txt('needs {cost} energy (you have {energy})', { cost, energy: Math.floor(p.energy) }));
    // the rift: the jump takes its time, by the way along the lanes (rift.js tpTime; Phex: "teleportations must take time")
    const wait = rm ? g.rift.tpTime(p, x, y, wayLen(p.x, p.y, x, y)) : RULES.teleportDelay;
    p.tpTo = { x, y, at: g.T + wait, from: g.T, fids: fids.filter((id) => F(id)?.owner === pid) };
    ev({ type: 'teleportStart', pid, fx: p.x, fy: p.y, x, y, team: p.team });
    return yes({ at: p.tpTo.at, cost });
  };
  g.cancelTeleport = (pid) => {
    const p = P(pid);
    if (!p.tpTo) return no(txt('not teleporting'));
    const t = p.tpTo; p.tpTo = null;
    if (rm) p.tpReady = Math.max(p.tpReady, g.T + RIFT.tpCd / 2);   // the rift: a stopped jump still costs half the recharge (choice)
    leaveEnd(p, false);
    ev({ type: 'teleportStop', pid, x: t.x, y: t.y, team: p.team, why: 'aborted' });
    return yes();
  };
  // Where a teleport tapped at (x, y) can go (Phex: "selecting a teleport spot is impossible ... it needs an
  // autoarrange teleport when just pressing at the center or when clicking from zoomed out view"): the spot
  // itself when it is free, else the free spot nearest to it in the same place to go to. In Rift Breach that
  // place is the anchor ring your team holds the tap is in (or within reach of: a zoomed out tap), else
  // your HQ section; elsewhere a ring of TP_SPOT_R round the tap. Reads only: not a command, no g.rand.
  // { x, y, moved, wait } (wait: the jump's seconds, when asked), or { why }.
  const TP_STEP = 60;
  g.tpSpot = (pid, x, y, { reach = 0, wait = false } = {}) => {
    const p = P(pid);
    if (!p) return { why: txt('no mothership') };
    const done = (q, moved) => ({ x: q.x, y: q.y, moved, ...(wait && { wait: rm ? g.rift.tpTime(p, q.x, q.y, wayLen(p.x, p.y, q.x, q.y)) : RULES.teleportDelay }) });
    const first = tpWhy(p, x, y);
    if (!first) return done({ x, y }, false);
    if (first === WHY.attack) return { why: first };
    let c = { x, y }, maxR = RULES.tpSpotR, byTap = true;
    if (rm) {
      const held = (a) => { const s = g.rift.anchor(a.id); return s.own === p.team && !s.contested; };
      const a = g.rift.map.anchors.filter(held).map((q) => ({ q, d: Math.hypot(q.x - x, q.y - y) }))
        .filter((o) => o.d < RIFT.ringR + reach).sort((u, v) => u.d - v.d)[0]?.q;
      if (a) { byTap = Math.hypot(a.x - x, a.y - y) < RIFT.ringR; c = byTap ? { x, y } : { x: a.x, y: a.y }; maxR = RIFT.ringR * 2; }
      else if (g.rift.inHq(p.team, x, y, -reach)) { const k = g.rift.clamp(x, y); c = k; maxR = RULES.tpSpotR * 1.6; }
      else return { why: first };
    }
    if (!byTap && !tpWhy(p, c.x, c.y)) return done(c, true);   // a zoomed out tap: the anchor's middle when free
    for (let d = TP_STEP; d <= maxR; d += TP_STEP) {
      const n = Math.max(6, Math.round(2 * Math.PI * d / TP_STEP));
      let best = null;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2, q = { x: c.x + Math.cos(t) * d, y: c.y + Math.sin(t) * d };
        if (tpWhy(p, q.x, q.y)) continue;
        const k = Math.hypot(q.x - x, q.y - y);
        if (!best || k < best.k) best = { ...q, k };
      }
      if (best) return done(best, true);
    }
    return { why: first === WHY.rocks || first === WHY.ms ? txt('no free spot there') : first };
  };
  // the length of the way a fleet would fly from a to b (round the rocks)
  function wayLen(ax, ay, bx, by) {
    const keep = g.pathBudget; g.pathBudget = Infinity;
    const w = g.findPath(ax, ay, bx, by); g.pathBudget = keep;
    let n = 0, x = ax, y = ay;
    for (const q of w ?? [{ x: bx, y: by }]) { n += Math.hypot(q.x - x, q.y - y); x = q.x; y = q.y; }
    return n;
  }
  // The rift: a mothership on its way is half at each end (Phex: "the stations materialising, animated at
  // start and origin at the same time"; choice: it can be hit at either end, each hit counting half). The
  // fight at its landing end is a battle with b.msEnd = its id. When it lands that fight becomes its own
  // (b.ms) and the one left at the start loses it; when the jump stops, the landing end's fight loses it.
  function leaveEnd(p, landed) {
    for (const b of g.battles) {
      if (landed && b.ms === p.id) b.ms = null;
      if (b.msEnd === p.id) { b.msEnd = null; if (landed && !g.battles.some((x) => x.ms === p.id)) b.ms = p.id; }
    }
  }
  function teleportNow(p) {
    const t = p.tpTo; p.tpTo = null;
    const why = tpWhy(p, t.x, t.y, true);
    if (why) { leaveEnd(p, false); ev({ type: 'teleportStop', pid: p.id, x: t.x, y: t.y, team: p.team, why }); return; }
    if (g.eco) {
      const cost = g.eco.tpCost(p, t.x, t.y, t.fids.length);
      if (p.energy < cost) { ev({ type: 'teleportStop', pid: p.id, x: t.x, y: t.y, team: p.team, why: txt('not enough energy') }); return; }
      p.energy -= cost; if (!cost) spend(p, 'straybeam');
    }
    p.docked = false; const fx = p.x, fy = p.y;
    p.x = t.x; p.y = t.y;
    leaveEnd(p, true);
    const came = [];
    for (const id of t.fids) {
      const f = F(id);
      if (!f || f.state === 'home' || f.ships <= 0 || f.battle || f.retreat > 0 || f.state === 'monster' || f.state === 'battle') continue;
      f.state = 'home'; f.order = null; f.path = null; f.mon = null; f.dmg = 0;
      came.push(f.id);
    }
    dockAll(p);
    p.tpReady = g.eco ? 0 : g.T + (rm ? RIFT.tpCd : RULES.teleportCd);
    ev({ type: 'teleport', pid: p.id, fx, fy, x: t.x, y: t.y, team: p.team, fleets: came });
  }

  g.shield = (pid) => {
    if (chill) return no(txt('not in chill mode'));
    const p = P(pid);
    if (p.shieldOn) return no(txt('already up'));
    if (g.T < p.shieldReady) return no(txt('ready in {shieldReady} s', { shieldReady: Math.ceil(p.shieldReady - g.T) }));
    if (g.msUnderAttack(pid)) return no(WHY.attack);
    p.shieldOn = true; p.shieldUntil = g.T + RULES.shieldS;
    ev({ type: 'shield', pid, x: p.x, y: p.y, team: p.team });
    return yes();
  };
  function dropShield(p, why) {
    if (!p.shieldOn) return;
    p.shieldOn = false; p.shieldReady = g.T + RULES.shieldCd;
    ev({ type: 'shieldDown', pid: p.id, x: p.x, y: p.y, why, team: p.team });
  }

  g.breaker = (pid, tid) => {
    if (chill) return no(txt('not in chill mode'));
    const p = P(pid), t = P(tid);
    if (!t || !hostile(pid, tid)) return no(txt('pick an enemy mothership'));
    if (g.T < p.breakerReady) return no(txt('ready in {breakerReady} s', { breakerReady: Math.ceil(p.breakerReady - g.T) }));
    if (!t.shieldOn) return no(txt('it has no shield'));
    p.breakerReady = g.T + RULES.breakerCd;
    dropShield(t, 'broken');
    ev({ type: 'breaker', pid, tid, fx: p.x, fy: p.y, x: t.x, y: t.y, team: p.team });
    return yes();
  };

  g.fortify = (pid) => {
    const p = P(pid);
    if (g.T < p.fortifyUntil) return no(txt('already on'));
    if (p.fortifyN <= 0) return no(txt('none left: pick up :fortify: on the map'));
    p.fortifyN--; p.fortifyUntil = g.T + RULES.fortifyS;
    ev({ type: 'fortify', pid, x: p.x, y: p.y, team: p.team });
    return yes();
  };

  // 2x points for every fight you are in now, or else the next one
  g.double = (pid) => {
    if (chill) return no(txt('not in chill mode'));
    if (rm) return no(txt('no points race in Rift Breach'));
    const p = P(pid);
    if (p.double) return no(txt('already on'));
    if (p.doubleN <= 0) return no(txt('none left: pick up :double: on the map'));
    p.doubleN--;
    const now = new Set(p.fleets.filter((f) => f.battle).map((f) => f.battle));
    for (const b of g.battles) if (b.ms === pid) now.add(b.id);
    p.double = { battles: now, next: now.size === 0 };
    ev({ type: 'double', pid, x: p.x, y: p.y, team: p.team, now: now.size });
    return yes({ now: now.size });
  };

  g.help = (pid, kind, x, y) => {
    if (chill) return no(txt('not in chill mode'));
    const p = P(pid);
    const h = { id: nextId++, from: pid, team: p.team, kind, x: x ?? p.x, y: y ?? p.y, T: g.T };
    g.helps.push(h);
    if (g.helps.length > 40) g.helps.shift();
    ev({ type: 'help', ...h });
    return yes({ help: h });
  };

  // flags on the map (marks.js, docs/lms/flags.md): g.plant, g.unplant, g.claim, g.marks
  const marks = installMarks(g, { ev, yes, no, newId: () => nextId++, chill, clamp: edgeClamp });
  const rally = installRally(g, { ev, yes, no, marks, forms, clamp: edgeClamp });   // g.join, g.quitRally, g.rallyAttack, g.go, g.callOff, g.leader

  // ---------- testers (docs/lms/testers.md) ----------
  // g.testDmg[pid]: a tester's damage modifier in a game of their own (Phex: "i would add a damage modifier"). Set
  // only by the page's Tester tab, never by the server, not saved: a game with people in it never has it.
  g.testDmg = {};
  const testDmg = (pid) => g.testDmg[pid] ?? 1;
  // g.testHull[pid]: how many times the hit points that player's ships have. g.latecomer(p, at): one more player in a running game, docked at
  // that spot. Both only for the battle simulator (games/sim/): a game with people in it never has them.
  g.testHull = {};
  g.latecomer = (p, at) => { const q = addPlayer(p, g.players.length, at); for (const f of q.fleets) fleetById.set(f.id, f); return q; };
  const full = g.worth;

  // ---------- battles ----------
  function newBattle(x, y, ms = null) {
    const b = { id: nextId++, x, y, ms, t: 0, lastStand: new Set() };
    g.battles.push(b);
    ev({ type: 'battle', bid: b.id, x, y });
    return b;
  }
  function join(f, b) {
    if (f.battle === b.id) return;
    f.battle = b.id;
    if (f.state !== 'home') f.state = 'battle';
    f.mon = null;
    f.start = f.ships; f.dmg = 0; f.fx = 0; f.path = null; f.did = [0, 0, 0];
    const p = P(f.owner);
    if (p.double?.next) { p.double.battles.add(b.id); p.double.next = false; }
  }
  const attacking = (f, target) => f.order && ((f.order.kind === 'fleet' && f.order.id === target.id) || f.order.kind === 'ms');
  function msBattle(p, attacker) {
    let b = g.battles.find((x) => x.ms === p.id);
    if (!b) {
      b = newBattle(p.x, p.y, p.id);
      if (attacker) dropShield(P(attacker.owner), 'attacked');
    }
    for (const d of p.fleets) if (d.state === 'home' && d.ships > 0 && d.beaten !== b.id) join(d, b);
    return b;
  }

  const outGrid = createGrid(), msGrid = createGrid(), battleGrid = createGrid();
  function engage() {
    const free = [];
    outGrid.clear(); msGrid.clear(); battleGrid.clear();
    for (const f of g.fleets) {
      if (f.ships <= 0 || f.state === 'home') continue;
      outGrid.add(f);
      if (!f.battle && f.retreat <= 0) free.push(f);
    }
    if (!free.length) return;
    for (const p of g.players) msGrid.add(p);
    // the teams in each battle
    const teamsIn = new Map();
    for (const b of g.battles) { const bm = b.ms ?? b.msEnd ?? null; teamsIn.set(b.id, new Set(bm != null && !P(bm).defeated ? [P(bm).team] : [])); battleGrid.add(b); }
    for (const f of g.fleets) if (f.battle && f.ships > 0) teamsIn.get(f.battle)?.add(P(f.owner).team);
    const joinT = (f, b) => { join(f, b); teamsIn.get(b.id)?.add(P(f.owner).team) ?? teamsIn.set(b.id, new Set([P(f.owner).team])); };
    const placeBattle = (b) => { battleGrid.add(b); teamsIn.set(b.id, new Set(b.ms != null ? [P(b.ms).team] : [])); return b; };
    for (const f of free) {
      if (f.battle) continue;
      const team = P(f.owner).team;
      // a battle near by with an enemy in it
      battleGrid.each(f.x, f.y, RULES.battleR, (b) => {
        if (B(b.id) !== b || Math.hypot(f.x - b.x, f.y - b.y) > RULES.battleR) return false;
        const ts = teamsIn.get(b.id);
        if (ts && [...ts].some((t) => t !== team)) { joinT(f, b); return true; }
        return false;
      });
      if (f.battle) continue;
      // a hostile mothership
      msGrid.each(f.x, f.y, RULES.msR, (p) => {
        if (!hostile(p.id, f.owner) || p.defeated || p.shieldOn || Math.hypot(f.x - p.x, f.y - p.y) >= RULES.msR) return false;
        const had = g.battles.find((x) => x.ms === p.id);
        const b = msBattle(p, f);
        if (!had) placeBattle(b);
        for (const d of p.fleets) if (d.battle === b.id) teamsIn.get(b.id).add(p.team);
        joinT(f, b);
        return true;
      });
      if (f.battle) continue;
      // the rift: a hostile mothership's landing end (leaveEnd above)
      if (rm) for (const p of g.players) {
        if (!p.tpTo || !hostile(p.id, f.owner) || p.defeated || p.shieldOn || Math.hypot(f.x - p.tpTo.x, f.y - p.tpTo.y) >= RULES.msR) continue;
        let b = g.battles.find((x) => x.msEnd === p.id);
        if (!b) { b = placeBattle(newBattle(p.tpTo.x, p.tpTo.y)); b.msEnd = p.id; teamsIn.get(b.id).add(p.team); dropShield(P(f.owner), 'attacked'); }
        joinT(f, b);
        break;
      }
      if (f.battle) continue;
      // a hostile fleet
      outGrid.each(f.x, f.y, RULES.engageR, (o) => {
        if (o === f || o.ships <= 0 || o.state === 'home' || !hostile(o.owner, f.owner)) return false;
        if (Math.hypot(f.x - o.x, f.y - o.y) > RULES.engageR) return false;
        if (o.battle) { const b = B(o.battle); if (b) { joinT(f, b); return true; } return false; }
        if (o.retreat > 0) return false;
        const b = placeBattle(newBattle((f.x + o.x) / 2, (f.y + o.y) / 2));
        if (attacking(f, o)) dropShield(P(f.owner), 'attacked');
        if (attacking(o, f)) dropShield(P(o.owner), 'attacked');
        joinT(f, b); joinT(o, b);
        return true;
      });
    }
  }

  // ships: how many; worth: how many places of a fleet they were (RULES.size)
  function award(pid, ships, worth, value, b, x, y) {
    const p = P(pid);
    let mult = 1;
    if (p.double?.battles.has(b.id)) mult *= 2;
    if (p.defeated) {
      if (p.lastStand === 'armed') { p.lastStand = 'using'; b.lastStand.add(pid); }
      if (p.lastStand === 'using' && b.lastStand.has(pid)) mult *= 2;
      else mult = 0;
    }
    const pts = worth * value * mult;
    p.points += pts; p.kills += ships;
    ev({ type: 'kill', pid, team: p.team, ships, worth, pts, x, y, mult });
  }

  const bonusGrid = createGrid();
  function fight(b, dt, list) {
    b.t += dt;
    const units = list.filter((f) => f.battle === b.id && f.ships > 0);
    const ms = b.ms != null ? P(b.ms) : b.msEnd != null ? P(b.msEnd) : null;
    const msAlive = ms && !ms.defeated;
    const half = ms?.tpTo && rm ? 0.5 : 1;   // the rift: on its way, it is half at each end
    // Who hits whom: a side's fire goes to all enemy fleets at once, split by the hit points they have left (Phex, 2026-12-28: "how about each one
    // targets related to hitpoints left split among all types?", "4k hitpoints [Darts], 4k hitpoints lances and 2k hitpoints wards they get hit
    // 40% 40% 20%"). Until rules 37 a type shot at the biggest fleet of the type it beats, so in a big battle all Darts were gone early.
    // Nobody loses ships before all have shot. The sums are made once a side, so 1,200 fleets are 1,200 steps, not 1,200 x 1,200
    const hpOf = (t) => TYPES[t.type].hp / g.size[t.type] * (g.testHull[t.owner] ?? 1) * factor(P(t.owner), 'hp', t.type), K = TYPE_IDS.length;
    const life = new Map(), soft = new Map();   // hit points left; how much of a hit gets through
    for (const t of units) {
      life.set(t, Math.max(0, t.ships * hpOf(t) - t.dmg));
      soft.set(t, effectNow(t, g.T).def * (g.T < P(t.owner).fortifyUntil ? RULES.fortify : 1) * guardTakes(t, g.T, leadOf(P(t.owner), t)));
    }
    const sides = new Map();   // team -> { owner: one of it, foes, all: their hit points, of: [per type], soft: [per type, the mean], fire: [per type], guns: who shot }
    const side = (owner) => {
      const k = P(owner).team; let q = sides.get(k); if (q) return q;
      const foes = units.filter((u) => hostile(u.owner, owner)), of = Array(K).fill(0), through = Array(K).fill(0); let all = 0;
      for (const t of foes) { const i = TYPE_IDS.indexOf(t.type), n = life.get(t); all += n; of[i] += n; through[i] += n * soft.get(t); }
      sides.set(k, q = { owner, foes, all, of, soft: through.map((n, i) => (of[i] > 0 ? n / of[i] : 0)), fire: Array(K).fill(0), guns: [] }); return q;
    };
    const shoot = (q, from, did, d, counter) => {
      q.guns.push({ from, did });
      for (let i = 0; i < K; i++) { if (!(q.of[i] > 0)) continue; const n = d * counter(TYPE_IDS[i]); q.fire[i] += n; did[i] += n * q.of[i] / q.all * q.soft[i]; }
    };
    const most = (list) => list.reduce((a, c) => (full(c) > full(a) ? c : a));   // the first of the biggest
    const jams = [], hull = [];
    for (const u of units) {
      u.fx += dt;
      if (u.retreat > 0 || g.T < (u.charmUntil ?? 0)) continue;
      const q = side(u.owner), fx = effectNow(u, g.T), over = g.T < u.overUntil ? 1.5 : 1, me = P(u.owner), L = leadOf(me, u);
      let d = (L?.dmg ?? 1) * full(u) * TYPES[u.type].atk * fx.atk * over * RULES.dps * dt * testDmg(u.owner) * factor(me, 'dmg', u.type);
      if (me.staff) {   // the unique skills that hit (staff.js)
        if (u.ships <= u.start * DO_SKILL.last && hasUnique(me, 'laststand')) d *= 2;
        if (units.length === 2 && hasUnique(me, 'duel')) d *= DO_SKILL.duel;
        if (hasUnique(me, 'pincer') && units.some((t) => t !== u && t.owner === u.owner)) d *= DO_SKILL.pincer;
      }
      if (!q.foes.length) { if (msAlive && hostile(ms.id, u.owner)) hull.push([u.owner, d * factor(me, 'siege', u.type) * (1 + (L?.breaker ?? 0)) * hitCounter(u, ms.type, fx, g.T, L)]); continue; }   // nobody left before it: the mothership
      if (!(q.all > 0)) continue;
      // Burster: against two or more fleets a share splashes on
      const more = q.foes.length > 1 && hasFlag(u, 'burst', g.T) ? 1 + (L?.flag === 'burst' ? RULES.burst * L.more + (L.big ?? 0) : RULES.burst) : 1;
      if (L?.backfire && msAlive && hostile(ms.id, u.owner)) hull.push([u.owner, d * L.backfire * hitCounter(u, ms.type, fx, g.T, L)]);
      shoot(q, u, u.did, d * more, (type) => hitCounter(u, type, fx, g.T, L));
      // Jammer: the fleet it aims at, the biggest of the type it beats, has no effect for a moment
      if (hasFlag(u, 'jam', g.T)) { const k = `aim ${u.type}`; q[k] ??= most(q.foes.some((t) => TYPES[u.type].beats === t.type) ? q.foes.filter((t) => TYPES[u.type].beats === t.type) : q.foes);
        const J = L?.flag === 'jam' ? L : null, s = RULES.jamS * (J?.more ?? 1) + (J?.long ?? 0); jams.push([q[k], s]);
        if (J?.wide && q.foes.length > 1 && g.T % 2 < 2 * J.wide) jams.push([q[`${k} 2`] ??= most(q.foes.filter((t) => t !== q[k])), 0.15]);   // Wide jam: the next biggest too
      }
    }
    if (msAlive) { const q = side(ms.id); if (q.foes.length && q.all > 0) shoot(q, ms, (ms.did ??= [0, 0, 0]), RULES.guns * RULES.dps * dt * testDmg(ms.id) * half * factor(ms, 'guns') * (hasUnique(ms, 'keepaway') ? DO_SKILL.keep : 1), () => 1); }
    for (const [t, s] of jams) t.jamUntil = Math.max(t.jamUntil ?? 0, g.T + s);   // never shorter than Pull the plug made it
    for (const [owner, d] of hull) {
      const p = ms;
      if (p.defeated) break;
      p.hull -= d * half / factor(p, 'hull');
      if (p.hull <= 0) {
        p.hull = 0; p.defeated = true; p.lastStand = 'armed'; p.shieldOn = false;
        if (p.tpTo) { const t = p.tpTo; p.tpTo = null; leaveEnd(p, false); ev({ type: 'teleportStop', pid: p.id, x: t.x, y: t.y, team: p.team, why: 'beaten' }); }
        P(owner).points += RULES.msKill;
        ev({ type: 'msDown', pid: p.id, by: owner, x: p.x, y: p.y, team: p.team, pts: RULES.msKill });
        if (P(owner).team !== p.team) g.war?.down(p, P(owner).team);
      }
    }
    const under = new Map();   // team -> who shoots at it
    for (const t of units) {
      const i = TYPE_IDS.indexOf(t.type), tp = P(t.owner), hp = hpOf(t);
      let at = under.get(tp.team); if (!at) under.set(tp.team, at = [...sides.values()].filter((q) => q.guns.length && hostile(t.owner, q.owner)));
      if (!at.length) continue;
      for (const q of at) t.dmg += q.fire[i] * life.get(t) / q.all * soft.get(t);
      let killed = 0; const by = new Map();
      while (t.dmg >= hp && t.ships > 0) {
        t.dmg -= hp; t.ships--; killed++;
        // everybody hit it: the ship counts for who has done the most to its type that has not counted yet, so over a battle each gets their share
        let best = null; for (const q of at) for (const s of q.guns) if (!best || s.did[i] > best.did[i]) best = s;
        best.did[i] -= hp; const owner = best.from.owner ?? best.from.id; by.set(owner, (by.get(owner) ?? 0) + 1); g.onKill?.(best.from, 1);   // onKill: the simulator's, who beat how many
      }
      if (!killed) continue;
      for (const [owner, n] of by) award(owner, n, n / g.size[t.type], TYPES[t.type].value, b, t.x, t.y);
      if ([...by.keys()].some((o) => P(o).team !== tp.team)) g.war?.lost(tp, killed / g.size[t.type]);
    }
    // beaten fleets go home with what is left: nothing, with defeatAt at 0, and they fill up from the reserve there
    for (const u of units) {
      if (u.battle !== b.id) continue;
      const me = P(u.owner), down = u.ships <= Math.floor(u.start * RULES.defeatAt);
      // Failsafe: nearly gone, and away from home: beamed there with what is left
      if (!down && me.staff && u.ships <= u.start * DO_SKILL.last && Math.hypot(u.x - me.x, u.y - me.y) > 200 && spend(me, 'failsafe')) {
        const fx = u.x, fy = u.y; u.battle = null; u.beaten = b.id; u.retreat = 0; u.dmg = 0; u.state = 'home'; u.order = null; u.path = null; dockAt(me, u);
        ev({ type: 'beamed', fid: u.id, pid: u.owner, team: me.team, fx, fy, x: u.x, y: u.y, ships: u.ships }); continue;
      }
      if (down) {
        const foes = units.filter((t) => t.ships > 0 && hostile(t.owner, u.owner));
        if (foes.length && hasUnique(me, 'lastword')) for (const t of foes) t.dmg += u.start * hpOf(u) * DO_SKILL.word / foes.length;
        for (const o of new Set(foes.map((t) => t.owner))) if (hasUnique(P(o), 'boarding')) g.eco?.earn(P(o), 'ore', Math.round(u.start / g.size[u.type] * DO_SKILL.ore));
        u.battle = null; u.beaten = b.id; u.retreat = 0; u.dmg = 0;
        const fromX = u.x, fromY = u.y;
        u.state = 'home'; u.order = null; u.path = null;
        dockAt(P(u.owner), u); if (hasUnique(me, 'parts')) u.ships = Math.max(u.ships, Math.floor(u.start * DO_SKILL.parts));
        ev({ type: 'beaten', fid: u.id, pid: u.owner, team: P(u.owner).team, fx: fromX, fy: fromY, x: u.x, y: u.y, ships: u.ships });
      }
    }
    // is it over?
    const teams = new Set(units.filter((f) => f.battle === b.id && f.ships > 0).map((f) => P(f.owner).team));
    if (ms && !ms.defeated) teams.add(ms.team);
    if (teams.size < 2) endBattle(b, teams);
  }

  function endBattle(b, teams) {
    if (teams.size === 1) for (const p of g.players) if (p.staff && teams.has(p.team)) { const won = p.fleets.filter((f) => f.battle === b.id && f.ships > 0).flatMap((f) => [f.type, f.flag]); if (won.length) g.staffWon?.(p.id, won); }
    g.battles = g.battles.filter((x) => x !== b);
    for (const f of g.fleets) {
      if (f.beaten === b.id) f.beaten = null;
      if (f.battle !== b.id) continue;
      f.battle = null; f.fx = 0;
      if (f.state === 'home') continue;
      const t = targetPos(f);
      f.state = t && f.order?.kind !== 'battle' ? 'move' : 'hold';
      if (f.state === 'hold') f.order = null;
      f.path = null;
    }
    for (const pid of b.lastStand) { const p = P(pid); if (p.lastStand === 'using') { p.lastStand = 'spent'; ev({ type: 'burn', pid, x: p.x, y: p.y, team: p.team }); } }
    for (const p of g.players) if (p.double) { p.double.battles.delete(b.id); if (!p.double.battles.size && !p.double.next) p.double = null; }
    ev({ type: 'battleEnd', bid: b.id, x: b.x, y: b.y, team: teams.size === 1 ? [...teams][0] : null });
  }

  // ---------- moving ----------
  function move(f, dt) {
    if (f.state === 'battle') {
      const b = B(f.battle);
      if (!b) return;
      // circle the battle on our side
      const p = P(f.owner), a = Math.atan2(p.y - b.y, p.x - b.x) + (f.idx - 2) * 0.35 + Math.sin(b.t * 0.6 + f.idx) * 0.15;
      const tx = b.x + Math.cos(a) * 70, ty = b.y + Math.sin(a) * 70;
      f.x += (tx - f.x) * Math.min(1, dt * 2); f.y += (ty - f.y) * Math.min(1, dt * 2);
      const hx = b.x - f.x, hy = b.y - f.y, l = Math.hypot(hx, hy) || 1;
      f.hx = hx / l; f.hy = hy / l;
      return;
    }
    if (f.state === 'monster') {
      const m = g.M(f.mon);
      if (!m?.alive) { leaveMonster(f); return; }
      // circle it, the fleets of a player spread round it
      const a = Math.atan2(f.y - m.y, f.x - m.x) + dt * 0.25, r = RULES.monsterR - 30;
      const tx = m.x + Math.cos(a) * r, ty = m.y + Math.sin(a) * r;
      f.x += (tx - f.x) * Math.min(1, dt * 2); f.y += (ty - f.y) * Math.min(1, dt * 2);
      const hx = m.x - f.x, hy = m.y - f.y, l = Math.hypot(hx, hy) || 1;
      f.hx = hx / l; f.hy = hy / l;
      return;
    }
    if (f.state === 'mine') {
      // a lair's monster guards its planet (Phex picked "attacks miners at its planet"): a fleet mining
      // there is pulled into a fight; passing fleets are left alone. Beat it to mine in peace.
      const dep = g.eco.dep?.(f.dep), m = dep && dep.on != null && !hasUnique(P(f.owner), 'calm') ? g.monsters.find((q) => q.alive && q.on === dep.on) : null;
      if (m) { f.state = 'monster'; f.mon = m.id; f.order = null; f.path = null; f.start = f.ships; f.dmg = 0; f.fx = 0; f.lair = true; ev({ type: 'monsterFight', fid: f.id, pid: f.owner, mid: m.id, x: f.x, y: f.y, guard: true }); return; }
      g.eco.mine(f, dt); return;
    }
    if (f.state !== 'move') return;
    const t = targetPos(f);
    if (!t) { f.state = 'hold'; f.order = null; f.path = null; return; }
    const o = f.order;
    // arrived?
    const d = Math.hypot(t.x - f.x, t.y - f.y);
    if (o.kind === 'home' && d < 80) {
      f.state = 'home'; f.order = null; f.path = null; dockAt(P(f.owner), f);
      if (o.then) { f.order = o.then; f.state = 'move'; f.repath = 0; }   // unloaded on the way to a deposit: on it goes
      return;
    }
    if (o.kind === 'point' && d < 12) { f.state = 'hold'; f.order = null; f.path = null; return; }
    if (o.kind === 'monster' && d < RULES.monsterR) { f.state = 'monster'; f.mon = o.id; f.order = null; f.path = null; f.start = f.ships; f.dmg = 0; f.fx = 0; ev({ type: 'monsterFight', fid: f.id, pid: f.owner, mid: o.id, x: f.x, y: f.y }); return; }
    if (o.kind === 'deposit' && d < 150) { g.eco.startMine(f, o.id); return; }
    if (o.kind === 'portal' && d < 110) { g.bld.jump(f, t); f.state = 'hold'; f.order = null; f.path = null; return; }
    if (o.kind === 'bonus' && d < RULES.pickupR) { pickup(f, t); f.state = 'hold'; f.order = null; f.path = null; return; }
    if (o.kind === 'ms' && !hostile(f.owner, o.id) && d < 120) { f.state = 'hold'; f.order = null; return; }
    if (o.kind === 'ms' && hostile(f.owner, o.id)) {
      const p = P(o.id);
      if (p.defeated) { f.state = 'hold'; f.order = null; return; }
      if (p.shieldOn && d < RULES.msR + 60) { f.state = 'hold'; f.order = null; ev({ type: 'blocked', fid: f.id, pid: f.owner, x: f.x, y: f.y }); return; }
    }
    // follow the path; in a formation to its place there
    const slot = forms.steer(f), to = slot ?? t;
    f.repath -= dt;
    if (!f.path || !f.path.length || f.repath <= 0) {
      const end = f.path?.[f.path.length - 1];
      let late = false;
      if (!f.path || !end || Math.hypot(end.x - to.x, end.y - to.y) > 40 || f.repath <= -1) {
        const np = g.findPath(f.x, f.y, to.x, to.y);
        if (np) f.path = np;
        else { late = true; if (!f.path?.length) f.path = [{ x: to.x, y: to.y }]; }   // over this tick's budget: try again soon
      }
      f.repath = late ? 0.05 + (f.id % 7) * 0.05 : (o.kind === 'fleet' || o.kind === 'battle') && Math.hypot(t.x - f.x, t.y - f.y) < 900 ? 0.6 : 3;   // a far target can be looked at less often
    }
    let w = f.path[0];
    while (f.path.length > 1 && Math.hypot(w.x - f.x, w.y - f.y) < 18) { f.path.shift(); w = f.path[0]; }
    if (f.path.length === 1) w = to;
    const own = TYPES[f.type].speed * guardSpeed(f, g.T, leadOf(P(f.owner), f)), sp = (slot ? own : Math.min(own, f.pace ?? own)) * (g.T < f.boostUntil ? RULES.boost : 1);
    const dx = w.x - f.x, dy = w.y - f.y, l = Math.hypot(dx, dy);
    if (l > 0.01) {
      const s = Math.min(l, sp * dt);
      f.x += dx / l * s; f.y += dy / l * s;
      f.hx += (dx / l - f.hx) * Math.min(1, dt * 6); f.hy += (dy / l - f.hy) * Math.min(1, dt * 6);
      const hl = Math.hypot(f.hx, f.hy) || 1; f.hx /= hl; f.hy /= hl;
    }
    // never inside a rock
    rocksNow();
    rockGrid.each(f.x, f.y, MAXROCK + 14, (r) => {
      const q = Math.hypot(f.x - r.x, f.y - r.y);
      if (q < r.r + 14) { const k = (r.r + 14) / (q || 1); f.x = r.x + (f.x - r.x) * k; f.y = r.y + (f.y - r.y) * k; }
      return false;
    });
  }

  function pickup(f, b) {
    if (!b.active) return;
    const p = P(f.owner);
    b.active = false; b.back = g.T + (b.loose ? RULES.itemRespawn : b.team ? RULES.teamBonusRespawn : RULES.bonusRespawn);
    if (b.loose) {   // a one-use skill charge, or a modifier for this fleet (Phex: "the 1x use items should be collectible on the map")
      if (b.kind === 'fortify') p.fortifyN = Math.min(RULES.skillMax, p.fortifyN + 1);
      if (b.kind === 'double') p.doubleN = Math.min(RULES.skillMax, p.doubleN + 1);
      if (b.kind === 'mod') { f.mod = b.mod; f.modUntil = g.T + RULES.modS; }
      ev({ type: 'pickup', fid: f.id, pid: p.id, team: p.team, kind: b.kind, mod: b.mod, x: b.x, y: b.y, loose: true, n: 1 });
      return;
    }
    // a team bonus gives its effect to every teammate still standing (Phex: "there should be team bonus items")
    const who = b.team ? g.players.filter((q) => q.team === p.team && (!q.defeated || q === p)) : [p];
    for (const q of who) {
      if (b.kind === 'ships') q.reserve += b.team ? RULES.teamShips : 30;
      if (b.kind === 'repair') q.hull = q.defeated ? q.hull : Math.min(RULES.hull, q.hull + 80);
      if (b.kind === 'recharge') { q.tpReady = Math.min(q.tpReady, g.T); q.breakerReady = g.T; if (!q.shieldOn) q.shieldReady = g.T; }
      if (b.kind === 'overcharge') { if (b.team) { for (const o of q.fleets) if (o.state !== 'home') o.overUntil = g.T + 60; } else f.overUntil = g.T + 60; }
    }
    ev({ type: 'pickup', fid: f.id, pid: p.id, team: p.team, kind: b.kind, x: b.x, y: b.y, teamBonus: !!b.team, n: who.length });
  }

  // ---------- space monsters ----------
  // a fleet done with its monster flies home, where its lost ships come back
  function leaveMonster(f) {
    f.mon = null; f.dmg = 0; f.fx = 0; if (f.lair) f.lair = false;
    f.order = { kind: 'home' }; f.state = 'move'; f.path = null; f.repath = 0;
  }
  function calmDown(m) { delete m.loud; m.phase = 0; m.rage = false; m.kin = []; }
  function monsters(dt) {
    for (const m of g.monsters) {
      if (!m.alive) {
        if (m.job) continue;   // a mission's monster comes once (jobs.js takes it away)
        if (g.T >= m.back) { m.alive = true; m.hp = monHp(m.kind, m); m.by = null; calmDown(m); ev({ type: 'monsterBack', mid: m.id, kind: m.kind, x: m.x, y: m.y }); }
        continue;
      }
      const units = g.fleets.filter((f) => f.state === 'monster' && f.mon === m.id && f.ships > 0 && !f.battle);
      if (!units.length) {   // it heals when left alone; healed whole, its family goes home and it calms down
        if (m.job?.tier !== 'legend') m.hp = Math.min(monHp(m.kind, m), m.hp + monHp(m.kind, m) * 0.02 * dt);   // the week's legend keeps its wounds (jobs.js)
        if (m.hp >= monHp(m.kind, m) && (m.phase || m.kin.length)) { calmDown(m); ev({ type: 'familyGone', mid: m.id, kind: m.kind, x: m.x, y: m.y }); }
        if (m.job && m.kin.length) { m.kin = []; m.rage = false; }   // its family does not wait
        continue;
      }
      const M = MONSTERS[m.kind];
      // the fleets hit it; while its family stands, most of that hits them
      let hit = 0;
      for (const u of units) {
        u.fx += dt;
        if (u.retreat > 0) continue;
        const fx = effectNow(u, g.T), over = g.T < u.overUntil ? 1.5 : 1;
        hit += (leadOf(P(u.owner), u)?.dmg ?? 1) * full(u) * TYPES[u.type].atk * fx.atk * over * RULES.dps * dt * (u.type === M.weak ? RULES.monsterWeak : 1) * testDmg(u.owner) * factor(P(u.owner), 'dmg', u.type) * factor(P(u.owner), 'hunt', u.type);
        m.by = u.owner;
      }
      if (m.kin.length) {
        let toKin = hit * RULES.kinShare;
        hit -= toKin;
        while (toKin > 0 && m.kin.length) {
          const k = m.kin[0], d = Math.min(k.hp, toKin);
          k.hp -= d; toKin -= d;
          if (k.hp <= 0) { m.kin.shift(); ev({ type: 'kinDown', mid: m.id, kind: m.kind, left: m.kin.length, x: m.x, y: m.y }); }
        }
        hit += toKin;
      }
      if (g.bld) hit += g.bld.turretHit(m, units, dt);   // turrets near the fight help
      if (g.guard) hit += g.guard.hit(m, monHp(m.kind, m), dt);   // the Aerie Guard, for a miner a lair's monster went for
      m.hp -= hit;
      if (chill && m.hp > 0) {
        // a boss fight: at 2/3 and 1/3 it calls its family, near the end it rages
        const left = m.hp / monHp(m.kind, m);
        while (m.phase < 2 && left <= (2 - m.phase) / 3) {
          m.phase++;
          for (let i = 0; i < RULES.kinN; i++) m.kin.push({ id: nextId++, hp: monHp(m.kind, m) * RULES.kinHp, a: rand() * Math.PI * 2 });
          ev({ type: 'family', mid: m.id, kind: m.kind, phase: m.phase, n: RULES.kinN, x: m.x, y: m.y });
        }
        if (!m.rage && left < RULES.rageAt) { m.rage = true; ev({ type: 'rage', mid: m.id, kind: m.kind, x: m.x, y: m.y }); }
      }
      if (m.hp <= 0) {
        m.hp = 0; m.alive = false; m.back = g.T + (m.job ? 8 : m.warden ? WARDEN.backS : RULES.monsterBack);
        if (m.kin.length || m.phase) ev({ type: 'familyGone', mid: m.id, kind: m.kind, x: m.x, y: m.y });
        calmDown(m);
        const p = P(m.by);
        if (chill) {
          // no points: everyone who fought it gets its treasure for their collection
          const who = [...new Set(units.map((u) => g.merc ? g.merc.ownerOf(P(u.owner)) : u.owner))];   // a merc's share is its renter's
          for (const id of who) { const q = P(id), n = spend(q, 'diamond') ? 2 : 1; q.treasures += n; q.found[m.kind] = (q.found[m.kind] ?? 0) + n; }
          if (m.warden) g.wardenWins.push({ T: g.T, who: [...who] });
          ev({ type: 'monsterDown', mid: m.id, kind: m.kind, pid: p.id, team: p.team, pts: 0, who, x: m.x, y: m.y, ...(m.warden && { warden: true }), ...(m.job && { job: m.job.id }) });
          for (const id of who) g.staffBeast?.(id, units.filter((u) => u.owner === id).flatMap((u) => [u.type, u.flag]), !!m.warden, who.some((q) => q !== id && P(q).team === P(id).team));
        } else {
          p.points += M.pts;
          ev({ type: 'monsterDown', mid: m.id, kind: m.kind, pid: p.id, team: p.team, pts: M.pts, x: m.x, y: m.y });
        }
        for (const u of units) leaveMonster(u);
        continue;
      }
      // it hits back: the biggest fleet first, a share on the rest
      const big = units.find((u) => u.id === m.loud) ?? units.reduce((a, c) => (full(c) > full(a) ? c : a));   // Loudmouth: the one that shouted
      for (const u of units) {
        const share = u === big ? 0.6 : 0.4 / Math.max(1, units.length - 1);
        const def = effectNow(u, g.T).def * (g.T < P(u.owner).fortifyUntil ? RULES.fortify : 1) * guardTakes(u, g.T, leadOf(P(u.owner), u));
        u.dmg += M.dps * (chill ? RULES.chillDps : 1) * (m.job ? strengthOf(m.job).dps : play?.monDps ?? 1) * (m.rage ? RULES.rage : 1) * (1 + m.kin.length * RULES.kinDps) * dt * (units.length === 1 ? 1 : share) * def;
        const hp = TYPES[u.type].hp / g.size[u.type] * factor(P(u.owner), 'hp', u.type);
        while (u.dmg >= hp && u.ships > 0) { u.dmg -= hp; u.ships--; u.monLost = (u.monLost ?? 0) + 1; }
        // beaten (defeatAt): home, whole again there. With none left it is out of reach on its way, as in the Rift (rift.js hurt)
        if (u.ships <= Math.floor(u.start * RULES.defeatAt)) { ev({ type: 'monsterBeat', fid: u.id, pid: u.owner, mid: m.id, x: u.x, y: u.y }); leaveMonster(u); }
      }
    }
  }

  // ---------- the clock ----------
  function tick(dt) {
    g.T += dt;
    g.pathBudget = RULES.pathBudget;
    if (sys && ride(g.T)) beltMoved(true);
    marks.tick(); rally.tick(); forms.tick(dt);
    g.war?.step(dt);
    for (const p of g.players) {
      if (p.tpTo && g.T >= p.tpTo.at) teleportNow(p);
      if (p.shieldOn && g.T >= p.shieldUntil) dropShield(p, 'time');
      if (p.away) continue;   // an empty seat waits, as it is
      if (p.pts && !p.merc) passPoints(p.pts, dt, 2 - factor(p, 'mpWait'), 2 - factor(p, 'epWait'));
      if (!p.defeated && g.T >= p.nextShips) { const n = RULES.replenishN * factor(p, 'newShips'); p.reserve += n; p.nextShips += RULES.replenishS; ev({ type: 'ships', pid: p.id, x: p.x, y: p.y, team: p.team, n: Math.round(n) }); }
      // docked fleets fill up from the reserve
      for (const f of p.fleets) {
        const cap = g.capOf(f.type), cost = 1 / g.size[f.type];   // places of the reserve one ship takes
        if (f.state !== 'home' || f.battle || f.ships >= cap || p.reserve < cost) { f.fill = 0; continue; }
        f.fill = (f.fill ?? 0) + RULES.dockRefill * factor(p, 'refill') * dt;
        while (f.fill >= cost && f.ships < cap && p.reserve >= cost) { f.fill -= cost; f.ships++; p.reserve -= cost; }
      }
    }
    for (const b of g.bonuses) {
      if (b.active || g.T < b.back) continue;
      if (b.loose && b.on == null) {   // a loose item comes back somewhere else, maybe as another modifier
        const at = openSpot(700, R - 300, (x, y) => g.players.every((p) => Math.hypot(p.x - x, p.y - y) > 400));
        b.x = at.x; b.y = at.y;
        if (b.kind === 'mod') b.mod = FLAG_IDS[Math.floor(rand() * FLAG_IDS.length)];
      }
      b.active = true; ev({ type: 'bonusBack', x: b.x, y: b.y, kind: b.kind });
    }
    g.eco?.tick(dt);
    g.bld?.tick(dt);
    g.pir?.tick(dt);
    g.fix?.tick(); g.staffTick?.(dt);
    g.merc?.tick(dt);
    g.guard?.tick(dt);
    for (const f of g.fleets) move(f, dt);
    for (const f of g.fleets) {
      if (f.retreat <= 0) continue;
      f.retreat -= dt;
      if (f.retreat > 0) continue;
      f.retreat = 0;
      const lost = f.ships > 0 && !hasUnique(P(f.owner), 'cleanretreat') ? Math.ceil(f.ships * RULES.retreatLoss) : 0;
      f.ships -= lost;
      const fromX = f.x, fromY = f.y;
      f.battle = null; f.state = 'home'; f.order = null; f.path = null; f.dmg = 0;
      dockAt(P(f.owner), f);
      ev({ type: 'retreat', fid: f.id, pid: f.owner, team: P(f.owner).team, lost, fx: fromX, fy: fromY, x: f.x, y: f.y });
    }
    engage();
    // who is in which battle, once a tick
    const inB = new Map();
    for (const f of g.fleets) if (f.battle && f.ships > 0) { let a = inB.get(f.battle); if (!a) inB.set(f.battle, (a = [])); a.push(f); }
    for (const b of [...g.battles]) fight(b, dt, inB.get(b.id) ?? []);
    monsters(dt); g.jobsTick?.();
    g.rift?.tick(dt);   // anchors, HQs, beaten motherships back, the clock
    // pickups by fleets that fly over a bonus
    bonusGrid.clear();
    for (const b of g.bonuses) if (b.active) bonusGrid.add(b);
    for (const f of g.fleets) {
      if (f.state !== 'move' && f.state !== 'hold') continue;
      bonusGrid.each(f.x, f.y, RULES.pickupR, (b) => { if (b.active && Math.hypot(f.x - b.x, f.y - b.y) < RULES.pickupR) pickup(f, b); return false; });
    }
    // the end: one team still standing, or the clock (a chill world never ends)
    if (!g.over && !chill && !rm) {
      const alive = new Set(g.players.filter((p) => !p.defeated).map((p) => p.team));
      if (alive.size <= 1 || g.T >= g.gameS) {
        const rank = TEAMS.map((t) => ({ team: t.id, points: g.teamPoints(t.id), alive: alive.has(t.id) }))
          .filter((r) => g.players.some((p) => p.team === r.team))
          .sort((a, b) => (alive.size <= 1 ? (b.alive ? 1 : 0) - (a.alive ? 1 : 0) : 0) || b.points - a.points);
        g.over = { why: alive.size <= 1 ? 'standing' : 'time', winner: rank[0].team, rank };
        ev({ type: 'over', ...g.over });
      }
    }
  }

  g.step = (dt) => {
    if (g.over || g.phase !== 'play') return;
    let left = Math.min(dt, 1);
    while (left > 1e-6) { const s = Math.min(left, 0.05); tick(s); left -= s; }
  };

  // ---------- the whole game as plain data (JSON-safe), and back ----------
  // Not in it: the rocks and rings (the seed gives the same ones) and g.events.
  const copyFleet = (f) => ({ ...f, did: [...(f.did ?? [0, 0, 0])], order: f.order && { ...f.order, ...(f.order.then && { then: { ...f.order.then } }) }, path: f.path && f.path.map((w) => ({ x: w.x, y: w.y })) });
  g.save = () => ({
    T: g.T, over: g.over, phase: g.phase, nextId, rand: rand.save(), helps: g.helps.map((h) => ({ ...h })),
    players: g.players.map(({ fleets, double, tpTo, comeback, did, ...p }) => ({ ...p, ...(p.pts && { pts: { ...p.pts }, deeds: { ...p.deeds }, show: [...p.show] }), ...(p.staff && { staff: structuredClone(p.staff), docking: p.docking && { ...p.docking } }), ...(did && { did: [...did] }), ...(comeback && { comeback: comeback.map((c) => [...c]) }), tpTo: tpTo && { ...tpTo, fids: [...tpTo.fids] }, double: double && { battles: [...double.battles], next: double.next } })),
    fleets: g.fleets.map(copyFleet),
    battles: g.battles.map((b) => ({ ...b, lastStand: [...b.lastStand] })),
    bonuses: g.bonuses.map((b) => ({ ...b })),
    monsters: g.monsters.map((m) => ({ ...m, kin: m.kin.map((k) => ({ ...k })), ...(m.job && { job: { ...m.job } }) })),
    deposits: g.deposits.map((d) => ({ ...d })),
    banks: (g.banks ?? []).map((b) => ({ ...b })),
    structs: g.structs.map((x) => ({ ...x })),
    haulers: g.haulers.map((h) => ({ ...h, load: { ...h.load } })),
    pirates: g.pirates.map((p) => ({ ...p })), pirateAt: g.pirateAt,
    wardenWins: g.wardenWins.map((w) => ({ T: w.T, who: [...w.who] })),
    ...(g.war && { war: g.war.save(), mineBoost: [...g.mineBoost] }),
    ...(rm && { rift: g.rift.save(), gameS: g.gameS }),
    ...(g.merc && { mercs: g.merc.save() }), ...(g.guard && { guard: g.guard.save() }),
    marks: marks.save(), forms: forms.save(),
  });
  g.load = (s) => {
    g.T = s.T; g.over = s.over; g.phase = s.phase; nextId = s.nextId; rand.load(s.rand);
    g.helps = s.helps.map((h) => ({ ...h }));
    while (g.players.length < s.players.length) addPlayer({ team: s.players[g.players.length].team }, g.players.length, { x: 0, y: 0 });   // a chill world that grew
    nextId = s.nextId;   // the ids those fleets took come from the save below
    s.players.forEach((p, i) => Object.assign(g.players[i], p, { ...(p.pts && { pts: { ...p.pts }, deeds: { ...p.deeds }, show: [...p.show] }), ...(p.staff && { staff: structuredClone(p.staff), docking: p.docking && { ...p.docking } }), did: p.did ? [...p.did] : undefined, tpTo: p.tpTo ? { ...p.tpTo, fids: [...p.tpTo.fids] } : null, double: p.double && { battles: new Set(p.double.battles), next: p.double.next } }));
    s.fleets.forEach((f, i) => Object.assign(g.fleets[i], copyFleet(f)));
    g.battles = s.battles.map((b) => ({ ...b, lastStand: new Set(b.lastStand) }));
    g.bonuses = s.bonuses.map((b) => ({ ...b }));
    g.monsters = s.monsters.map((m) => ({ ...m, kin: (m.kin ?? []).map((k) => ({ ...k })) }));
    if (s.deposits) g.deposits = s.deposits.map((d) => ({ ...d }));
    if (s.banks) g.banks = s.banks.map((b) => ({ ...b }));
    if (s.structs) g.structs = s.structs.map((x) => ({ ...x }));
    if (s.haulers) g.haulers = s.haulers.map((h) => ({ ...h, load: { ...h.load } }));
    if (s.pirates) { g.pirates = s.pirates.map((p) => ({ ...p })); g.pirateAt = s.pirateAt; }
    g.wardenWins = (s.wardenWins ?? []).map((w) => ({ T: w.T, who: [...(w.who ?? [])] }));
    if (g.war) { g.war.load(s.war); g.mineBoost = s.mineBoost ? [...s.mineBoost] : [1, 1, 1, 1]; }
    s.players.forEach((p, i) => { g.players[i].comeback = p.comeback ? p.comeback.map((c) => [...c]) : g.players[i].comeback && []; });
    if (rm && s.rift) { g.rift.load(s.rift); g.gameS = s.gameS; }
    if (g.merc) g.merc.load(s.mercs);
    g.guard?.load(s.guard);
    marks.load(s.marks); forms.load(s.forms);
    fleetById.clear(); for (const f of g.fleets) fleetById.set(f.id, f);   // a world that grew, ids from the save
    if (sys) { beltAt = -1; ride(g.T); beltMoved(false); }   // the system from the clock
  };

  // the galaxy (opts.galaxy = { gal, here, explore }, travel.js): this chill game is one of its systems, g.jump leaves it
  g.hullMax = RULES.hull;
  if (chill) { installPoints(g); installStaff(g, { ev, yes, no }); installScan(g, { ev }); installFeed(g, { ev }); installJobs(g, { ev, openSpot, R, newId: () => nextId++ }); }
  if (chill && opts.galaxy) installJump(g, opts.galaxy.gal, opts.galaxy.here, !!opts.galaxy.explore);
  g.guard = chill && galSys ? createGuard(g, { system: galSys, R, ev }) : null;   // where a safe system has patrols
  // mercs: the brain gets the rules' own commands, before the server or a phone wraps them (sync.js)
  g.merc?.use({ send: g.send, addSeat: g.addSeat, unseat: g.unseat });

  return g;
}
