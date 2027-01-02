// Last Man Standing: the chill galaxy online, step 2 (docs/lms/galaxy.md). No DOM: the server and
// the page both use it.
//
//   installJump(g, gal, here, explore)   a chill game that is system `here` of galaxy `gal` (buildGalaxy) gets
//                               g.jump(pid, to): your mothership and fleets leave along a lane;
//                               explore: the exploration phase, to any system, for nothing
//   jumpCost(gal, from, to, explore)  the energy a jump costs, null: no such lane
//                               g.giveWing(pid, n): n ore out of your bank into your Wing bank (the server keeps it)
//   startsOf(gal, team)        the systems everyone of a team knows from the start
//   nextTo(gal, knows, to)     a lane leads there from a system you know: it can be discovered (knows: id => do you know it)
//   teleportOf(gal, from, to)   the Aerie's teleporter goes there: your Aerie to your Wing halls and back, free
//   ferryOf(gal, from, to)      the ferry goes there: any Aerie to any fair and back, and from fair to fair, free
//   carryOf(p, T, g)            what a person takes along: their own bank, their treasures, their ship's points (levels.js), ships on their way home, their mercs (g.merc)
//   systemRecord(g)             a sleeping system's changes from its fresh state from its seed
//   wakeSystem(g, rec)          a fresh game from the seed, back to how it was put to sleep
//
// Travel is choice C (Phex: lanes, and portals of crystal later): a jump goes one lane, the whole
// force at once (mothership and fleets), and costs energy by the lane's length, no timer (Phex on
// teleporting: "shouldnt be on a timer but needs energy").
//
// For now the server is in the exploration phase (Phex 2026-12-18: "for now the server is in
// "exploration phase". meaning players can teleport anywhere as they like for free"): explore lets a
// jump go to any system and costs nothing. The server says which in every start message.
//
// Discovery is each person's own (Phex 2027-01-02: "scanning should be personal. I actually wouldnt even show systems which are not
// discovered personally"): a system you do not know costs DISCOVER.ep exploration points, and a lane has to lead there from one you know.
// What you know is kept by the server (server/lms/galaxy.js), so it says with each jump if it is a discovery: o.fresh, o.lit (a repaired
// beacon lights the core for your team: no points there).

import { addDeed, cleanPoints, cleanDeeds, cleanShow } from './points.js';
import { cleanStaff, factor, hasUnique, DO_SKILL } from './staff.js';
import { wakeMarks } from './marks.js';
import { XP_MAX } from './levels.js';
import { FIX, STEP, broken } from './repair.js';
import { MERC, RANK_IDS, MERC_LOOKS } from './mercs.js';
import { t as txt } from '../../ui/text.js';

export const JUMP = Object.freeze({
  base: 20,          // energy a jump costs at least (choice)
  perUnit: 600,      // and more by the lane's length: a lane is 0.02 to 0.19 galaxy units, so 33 to 134 (choice)
});

export const DISCOVER = Object.freeze({ ep: 4 });   // exploration points for a new system (told to Phex 2027-01-02)

export const startsOf = (gal, team) => [gal.homes[team], ...(gal.aeries ? [gal.aeries[team]] : []), ...(gal.halls?.[team] ?? []), ...(gal.owns ? [gal.owns[team]] : []), ...(gal.fairs ?? []).flat()];
export const noWay = () => txt('No lane leads there from a system you know. Discover the ones on the way first');
export const nextTo = (gal, knows, to) => !!gal.near[to]?.some(knows);

// the Aerie's teleporter (docs/lms/wings.md step 3b; Phex: "it will have a teleporter to the clans home system"):
// from a team's Aerie to its Wing hall places and its own-hall system, and back, for nothing (choice: free, no lane)
export const teleportOf = (gal, from, to) => {
  const a = gal?.systems[from], b = gal?.systems[to], hall = (s) => s.hall != null || s.own != null;
  return !!a && !!b && ((a.aerie != null && hall(b) && b.arm === a.aerie) || (b.aerie != null && hall(a) && a.arm === b.aerie));
};

// the ferry to the fairs (docs/lms/fairs.md; choice: free, so all four are as near for every team). No way past a wall or into another
// team's island: it lands only at a fair or at an Aerie, and another team's Aerie is shut as ever (walls.js border)
export const ferryOf = (gal, from, to) => {
  const a = gal?.systems[from], b = gal?.systems[to], port = (s) => s.fair != null || s.aerie != null;
  return !!a && !!b && from !== to && port(a) && port(b) && (a.fair != null || b.fair != null);
};

export const jumpCost = (gal, from, to, explore = false) => {
  if (!gal?.systems[from] || !gal.systems[to] || from === to) return null;
  if (explore || teleportOf(gal, from, to) || ferryOf(gal, from, to)) return 0;
  if (!gal.near[from].includes(to)) return null;
  const a = gal.systems[from], b = gal.systems[to];
  return Math.round(JUMP.base + JUMP.perUnit * Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)));
};

const RES = ['ore', 'ice', 'gas', 'energy', 'crystal', 'antimatter'];
// the first solar array (repair.js) still with its convoy: what it cost comes along again
const onTheWay = (p, k, g) => { const s = g?.fix?.starter(p.id); return s && !s.built ? FIX.array[k] ?? 0 : 0; };
// T: the clock of the system they leave (ships lost in a battle zone take the time they still need along, war.js)
export const carryOf = (p, T = 0, g = null) => ({ ...Object.fromEntries(RES.map((k) => [k, Math.floor((p[k] ?? 0) + onTheWay(p, k, g))])), ...(p.fix != null && { fix: p.fix }), treasures: p.treasures ?? 0, found: { ...(p.found ?? {}) }, xp: p.xp ?? 0,
  ...(p.pts && { pts: { ...p.pts }, deeds: { ...p.deeds }, show: [...p.show] }), ...(p.staff && { staff: structuredClone(p.staff) }),
  ...(p.comeback?.length && { comeback: p.comeback.map(([n, at]) => [n, Math.max(0, at - T)]) }),
  ...(g?.merc?.crews[p.id]?.length && { mercs: g.merc.carry(p.id) }) });

// A carry from the network or a copy, rebuilt: only numbers that can be
export function cleanCarry(c) {
  if (!c || typeof c !== 'object') return null;
  const n = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const half = (v) => n(v * 2) / 2;   // ships on their way home: a Dart is half a place (RULES.size)
  const found = {};
  if (c.found && typeof c.found === 'object') for (const [k, v] of Object.entries(c.found)) if (/^[\w-]{1,20}$/.test(k)) found[k] = n(v);
  const comeback = Array.isArray(c.comeback) ? c.comeback.filter((e) => Array.isArray(e) && half(e[0]) > 0).slice(0, 50).map((e) => [half(e[0]), Math.min(n(e[1]), 3600)]) : [];
  // mercs (mercs.js): up to 3 crews, each checked; rent left at most 8 hours, a break at most 10 minutes
  const mercs = Array.isArray(c.mercs) ? c.mercs.filter((q) => q && typeof q === 'object' && RANK_IDS.includes(q.rank) && n(q.left) > 0).slice(0, MERC.crews).map((q) => ({
    name: typeof q.name === 'string' && q.name.trim() ? q.name.trim().slice(0, 24) : 'Merc', rank: q.rank, look: MERC_LOOKS.includes(q.look) ? q.look : 'clockwork',
    left: Math.min(n(q.left), 8 * 3600), paid: q.paid ? 1 : 0, rest: Math.min(n(q.rest), MERC.breakS) })) : [];
  const deeds = cleanDeeds(c.deeds);
  return { ...Object.fromEntries(RES.map((k) => [k, n(c[k])])), treasures: n(c.treasures), found, xp: Math.min(n(c.xp), XP_MAX), pts: cleanPoints(c.pts), deeds, show: cleanShow(c.show, deeds), staff: cleanStaff(c.staff), ...(c.fix != null && { fix: Math.min(n(c.fix), STEP.done) }), ...(comeback.length && { comeback }), ...(mercs.length && { mercs }) };
}

export function installJump(g, gal, here, explore = false) {
  g.galaxy = { gal, here, explore };
  g.jump = (pid, to, o = null) => {
    const p = g.P(pid);
    if (g.mode !== 'chill' || !p || p.away) return { ok: false, why: txt('not here') };
    if (broken(p) && p.fix !== STEP.jump) return { ok: false, why: txt('repair your ship first') };
    const lane = jumpCost(gal, here, to, explore), cost = lane === null ? null : p.fix === STEP.jump ? 0 : Math.round(lane * factor(p, 'jump'));   // the first jump costs nothing (repair.js)
    if (cost === null) return { ok: false, why: to === here ? txt('you are there') : txt('no lane from here to there') };
    if ((p.energy ?? 0) < cost) return { ok: false, why: txt('the jump needs {cost} energy (you have {energy})', { cost, energy: Math.floor(p.energy ?? 0) }) };
    const ep = o?.fresh && !o.lit && p.pts && p.fix !== STEP.jump ? DISCOVER.ep : 0;
    if (ep && p.pts.ep < ep) return { ok: false, why: txt('Discovering a system takes {n} exploration points, you have {have}. One more comes every hour', { n: ep, have: p.pts.ep }) };
    if (ep) p.pts.ep -= ep;
    p.energy -= cost; g.fix?.jumps(p); addDeed(p, 'traveller', 1); g.staffDeed?.(p.id, 'traveller', 1);
    const carry = carryOf(p, g.T, g);
    g.unseat(pid);
    g.events.push({ T: g.T, type: 'jump', pid, team: p.team, to, x: p.x, y: p.y });
    return { ok: true, to, cost, carry };
  };
  // a treasure analysed at a Wing hall (docs/lms/wings.md step 4b): the server's command when the bar is full, so every
  // copy of the game loses it at the same tick (not a phone's: cleanArgs refuses it)
  // coins: the Dot Coins that were in it (points.js COINS)
  g.spendTreasure = (pid, kind, coins = 0) => {
    const p = g.P(pid);
    if (!p || p.away || !(p.found?.[kind] > 0)) return { ok: false, why: txt('No such treasure') };
    p.found[kind]--; p.treasures = Math.max(0, (p.treasures ?? 0) - 1);
    addDeed(p, 'finder', 1); if (p.pts && coins > 0) p.pts.coins += Math.floor(coins * (hasUnique(p, 'moon') ? DO_SKILL.moon : 1));   // not by g.grant: that is a command of its own, and would count twice online
    g.staffDeed?.(pid, 'finder', 1); g.staffOpen?.(pid, coins); return { ok: true };
  };
  // the Wing bank (docs/lms/wings.md step 3b): ore out of your own bank into your Wing's, which pays for the hall;
  // the server checks you are in a Wing before it plays the command, and puts the ore in the Wing bank after
  g.giveWing = (pid, n) => {
    const p = g.P(pid); n = Math.floor(n);
    if (g.mode !== 'chill' || !p || p.away) return { ok: false, why: txt('not here') };
    if (!(n > 0)) return { ok: false, why: '?' };
    if ((p.ore ?? 0) < n) return { ok: false, why: txt('you have {ore} ore', { ore: Math.floor(p.ore ?? 0) }) };
    p.ore -= n;
    g.events.push({ T: g.T, type: 'wingGive', pid, n });
    return { ok: true, n };
  };
}

// ---------- sleeping systems: only what changed (the plan: "each system = today's star system from its own seed; only changes stored") ----------
// Kept: the clock (it stops while the system sleeps: choice), the structures and convoys, the team banks,
// how full each deposit is and the ids so far. Not kept: monsters, pirates, items, the seats (they come
// back fresh from the seed; people bring their own bank along).
export function systemRecord(g) {
  const s = g.save();
  return { T: s.T, nextId: s.nextId, structs: s.structs, haulers: s.haulers, banks: s.banks, deposits: s.deposits.map((d) => [d.id, d.amt]), pirateAt: s.pirateAt, marks: s.marks.filter((m) => m.kind === 'event') };
}

export function wakeSystem(g, rec) {
  if (!rec) return g;
  const s = g.save(), amt = new Map((rec.deposits ?? []).map(([id, a]) => [id, a]));
  s.T = rec.T; s.nextId = Math.max(s.nextId, rec.nextId ?? 0);
  s.structs = rec.structs ?? []; s.haulers = rec.haulers ?? []; if (rec.banks) s.banks = rec.banks;
  for (const d of s.deposits) if (amt.has(d.id)) d.amt = amt.get(d.id);
  if (rec.pirateAt !== undefined) s.pirateAt = Math.max(rec.pirateAt, rec.T + 90);   // no raid the moment it wakes (choice)
  s.marks = wakeMarks(rec.marks, rec.T);   // what was planned here (marks.js)
  // seats waiting at home do not get piles of ships from the clock jumping ahead
  for (const p of s.players) p.nextShips += rec.T;
  g.load(s);
  return g;
}
