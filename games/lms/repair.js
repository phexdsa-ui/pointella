// Last Man Standing: the start of Chill, repairing your mothership after the film's disaster (docs/lms/repair-start.md). Phex: "the
// starting sequence should be entering the game with repairing the mothership". No drawing, no page: the rules count the steps, so
// the server and every phone agree, and p.fix goes along with you (travel.js carryOf).
//
//   p.fix   null: never started (everyone who played before), else the step you are at: STEP
//   const fix = createRepair(g, { ev, yes, no, tpWhy, dockAll })   chill only (g.fix)
//   g.wreck(pid)      a new player's ship becomes the wreck, by an ore rock
//   g.mend(pid)       pays the step you are at and repairs it: the core (free), the hangar, the bridge
//   g.mendSkip(pid)   everything works at once, without the gift
//   fix.jumps(p)      called by g.jump at the last step: she flies again
//   fix.arrive(p) / fix.gone(p)   you take or leave a seat with the repair under way
//   fleetsNow(p)      the fleets a player has now: the first one while the ship is broken, else all. g.send moves no other
//   oreRock(g, p)     the rock to fetch ore from: the nearest one with a straight way to it (the belt's rocks drift into the way)
//   fix.tick()        the array stands -> raiders; the raiders are gone -> the bridge
import { NEED } from './levels.js';
import { sin, cos } from './system.js';
import { t as txt } from '../../ui/text.js';

export const STEP = Object.freeze({ core: 0, hangar: 1, power: 2, raid: 3, bridge: 4, jump: 5, done: 6 });
// my numbers (choice), for Phex to confirm
export const FIX = Object.freeze({
  cost: Object.freeze({ [STEP.core]: 0, [STEP.hangar]: 30, [STEP.bridge]: 30 }),   // ore
  array: Object.freeze({ ore: 30 }),             // the first solar array: one trip of one fleet; no ice, that would be a long flight
  gift: Object.freeze({ ore: 70, ice: 10 }),     // enough for a drill
  raiders: 3, hold: 640, from: 1300,             // they stop this far from your ship, outside its own guns
});
export const broken = (p) => p?.fix != null && p.fix < STEP.done;
// Phex: "why do we have suddenly 5 ships and then again 1. should be 1 all the time"
export const fleetsNow = (p) => (broken(p) ? p.fleets.slice(0, 1) : p?.fleets ?? []);
export function oreRock(g, p) {
  const all = g.deposits.filter((d) => d.kind === 'ore').map((d) => ({ d, far: Math.hypot(d.x - p.x, d.y - p.y) })).sort((a, b) => a.far - b.far || a.d.id - b.d.id);
  const free = ({ d }) => { for (let s = 0; s < 0.9; s += 0.05) if (g.inRock(p.x + (d.x - p.x) * s, p.y + (d.y - p.y) * s, 60)) return false; return true; };
  return (all.find((q) => q.far < 2200 && free(q)) ?? all[0])?.d ?? null;
}
// what a structure costs you now
export const priceOf = (p, kind, cost) => (isStarter(p, kind) ? FIX.array : cost);
export const isStarter = (p, kind) => kind === 'solar' && p?.fix === STEP.power;

export function createRepair(g, { ev, yes, no, tpWhy, dockAll }) {
  const starter = (pid) => g.structs.find((s) => s.starter && s.owner === pid);
  // the first free spot by an ore rock with nothing between, the nearest rock first: no randomness, so every copy finds the same
  function place(p) {
    const ore = g.deposits.filter((d) => d.kind === 'ore').map((d) => ({ d, far: Math.round(Math.hypot(d.x - p.x, d.y - p.y)) })).sort((a, b) => a.far - b.far || a.d.id - b.d.id);
    const way = (d, x, y, room) => { for (let s = 0; s < 0.95; s += 0.05) if (g.inRock(x + (d.x - x) * s, y + (d.y - y) * s, room)) return false; return true; };
    // a straight way to the rock and no monster close by; where a map has no such spot, a little less of both
    for (const [room, quiet] of [[110, 1000], [70, 800], [40, 600], [0, 0]]) for (const { d } of ore) for (const r of [700, 850, 550, 1000]) for (let k = 0; k < 36; k++) {
      const a = k / 36 * Math.PI * 2, x = d.x + cos(a) * r, y = d.y + sin(a) * r;
      if (g.monsters.some((m) => Math.hypot(m.x - x, m.y - y) < quiet) || (room && !way(d, x, y, room)) || tpWhy(p, x, y)) continue;
      p.x = x; p.y = y;
      for (const f of p.fleets) if (f.state === 'home') { f.x = x; f.y = y; }
      dockAll(p); return true;
    }
    return false;
  }
  function clear(pid) {
    for (const s of g.structs.filter((q) => q.starter && q.owner === pid)) {
      g.structs.splice(g.structs.indexOf(s), 1);
      for (const h of g.haulers.filter((q) => q.to === s.id)) g.haulers.splice(g.haulers.indexOf(h), 1);
    }
    g.pirates = g.pirates.filter((q) => q.for !== pid);
  }
  function to(p, step) { p.fix = step; ev({ type: 'mended', pid: p.id, team: p.team, fix: step, x: p.x, y: p.y }); if (step === STEP.raid) g.pir.raiders(p, FIX); }
  function done(p, gift) {
    if (gift) for (const [k, n] of Object.entries(FIX.gift)) p[k] += n;
    p.fix = STEP.done;
    ev({ type: 'shipFlies', pid: p.id, team: p.team, gift, pts: gift ? Math.max(0, NEED[2] - (p.xp ?? 0)) : 0, x: p.x, y: p.y });
  }
  g.wreck = (pid) => {
    const p = g.P(pid);
    if (!p || p.away || p.fix != null || p.xp > 0) return no(txt('only at the very start'));
    place(p); to(p, STEP.core);
    return yes({});
  };
  g.mend = (pid) => {
    const p = g.P(pid), cost = FIX.cost[p?.fix];
    if (!p || p.away || cost === undefined) return no(txt('nothing to repair'));
    if (p.ore < cost) return no(txt('needs {cost} ore (you have {ore})', { cost, ore: Math.floor(p.ore) }));
    p.ore -= cost;
    if (p.fix === STEP.bridge && !g.galaxy) { done(p, true); const s = starter(pid); if (s) delete s.starter; }   // no galaxy to jump in: the array stays
    else to(p, p.fix + 1);
    return yes({ fix: p.fix });
  };
  g.mendSkip = (pid) => {
    const p = g.P(pid);
    if (!p || p.away || !broken(p)) return no(txt('nothing to repair'));
    done(p, false); clear(pid);
    return yes({});
  };
  return {
    starter,
    jumps(p) { if (p.fix === STEP.jump) { done(p, true); clear(p.id); } },
    arrive(p) { clear(p.id); if (!broken(p)) return; place(p); if (p.fix === STEP.raid) g.pir.raiders(p, FIX); },
    gone(p) { clear(p.id); },
    tick() {
      for (const p of g.players) {
        if (p.away || !broken(p)) continue;
        if (p.fix === STEP.power && starter(p.id)?.built) to(p, STEP.raid);
        else if (p.fix === STEP.raid && !g.pirates.some((q) => q.for === p.id)) to(p, STEP.bridge);
      }
      // a system that slept or a seat left: nobody's first array stays behind
      for (const s of g.structs.filter((q) => q.starter)) { const p = g.P(s.owner); if (!p || p.away || !broken(p)) clear(s.owner); }
    },
  };
}
