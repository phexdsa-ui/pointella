// Last Man Standing: the chill world's economy, step 2: build sites, convoys,
// structures, drills and drones (Phex 2026-12-16: "to build you need to wait for
// a convoy to deliver resources", "things stay till destroyed", "overall limits
// based on an command and a logistics attribute"). No DOM: the server runs it too.
// Plan: docs/lms/economy.md.
//
//   const b = createBuilder(g, { sys, R, newId, ev, yes, no })   chill only (g.bld)
//   g.structs:  [{ id, kind, team, owner, x, y, hp, built, dep?, dx?, dy?, store?, drone? }]
//   g.haulers:  [{ id, kind: 'convoy' | 'drone', team, owner, x, y, to, from, load }]
//   b.build(pid, kind, x, y)   a site: you pay (the team bank pays the station), a convoy carries it there
//   b.limits(team)             { cmd, cmdUsed, log, logUsed }   the team's, for what everybody uses
//   b.own(pid)                 the same for what is a player's own (ownKind: drill, solar array, reactor, turret), over the whole galaxy
//   b.room(pid, kind)          the one of the two that counts for a kind
//   b.jump(f, s)               a fleet at a portal comes out at its twin
//   b.turretHit(m, units, dt)  what the turrets near a monster add to a fight
//   b.repair(pid, sid)         a hurt structure of your team mends over REPAIR.s; you pay up to half its cost, by the damage
//   b.takeDown(pid, sid)       your own structure goes, half its cost back (to who paid it)
//   b.upgrade(pid, sid)        the next level (LEVEL): you pay (the team bank for the station), a convoy brings it,
//                              the structure keeps working meanwhile; s.lv its level (1 when missing), s.up the one on its way
//   statOf(kind, lv) / kOf(s)  a kind's numbers at a level (STRUCT's at level 1)
//   b.held(k)                  the team holding planet or moon k (its suppression network stands), or null
//   b.guardOf(k)               the monster whose lair is body k
// Planet structures (planet: true, docs/lms/planets.md) sit on a planet or moon (s.on, riding it at s.dx, s.dy);
// the team bank pays them (bank: true, Phex: "Team bank pays").
//   b.mendFree(pid, sid)       the server's: it was paid somewhere else (the repair of all, server/lms/match.js)
//   decayOf(s, seconds)        the health it loses in that time (DECAY); decayList(structs, seconds): a sleeping system's
//   b.tick(dt)
// Everything comes from the game clock and the commands, so every copy agrees.

import { ECO } from './economy.js';
import { isStarter, priceOf } from './repair.js';
import { rankOf } from './ranks.js';
import { sin, cos } from './system.js';
import { t as txt, lower } from '../../ui/text.js';

// my numbers (choice), for Phex to confirm
export const STRUCT = Object.freeze({
  station: Object.freeze({ name: txt('Station'), cost: Object.freeze({ ore: 150, ice: 50 }), hp: 600, r: 90, cmd: 4, log: 2, one: true, about: txt('one a team: more command and logistics, convoys start here, drones dock here') }),
  solar: Object.freeze({ name: txt('Solar array'), cost: Object.freeze({ ore: 60, ice: 10 }), hp: 200, r: 50, energy: 1.5, about: txt('energy from the sun, all the time') }),
  reactor: Object.freeze({ name: txt('Gas reactor'), cost: Object.freeze({ ore: 80, gas: 20 }), hp: 250, r: 55, burn: 0.5, energy: 3, about: txt('burns gas from the bank for twice the energy') }),
  turret: Object.freeze({ name: txt('Turret'), cost: Object.freeze({ ore: 80, ice: 20 }), hp: 300, r: 45, range: 900, dps: 8, about: txt('helps your fleets against monsters near it') }),
  drill: Object.freeze({ name: txt('Drill'), cost: Object.freeze({ ore: 70 }), hp: 200, r: 45, near: 400, rate: 1, store: 40, about: txt('on a deposit: its drone carries what it digs home') }),
  portal: Object.freeze({ name: txt('Warp portal'), cost: Object.freeze({ ore: 100, gas: 40 }), hp: 300, r: 60, jump: 10, about: txt('fleets sent to it come out at your team\'s next portal') }),
  shipyard: Object.freeze({ name: txt('Shipyard'), cost: Object.freeze({ ore: 150, ice: 40, gas: 20 }), hp: 400, r: 70, log: 2, about: txt('more logistics: more convoys and drones at once') }),
  // the galaxy (walls.js): only in a gate system of the rim; built, it opens the ion veil for your team
  anchor: Object.freeze({ name: txt('Veil anchor'), cost: Object.freeze({ ore: 300, ice: 120, gas: 60, energy: 200 }), hp: 800, r: 80, gate: 'veil', about: txt('opens the ion veil for your team: only in a gate system on the rim') }),
  // the core (ancients.js): repaired on their ruins, not built anywhere; a convoy brings the cost, then the repair
  // takes its time (fix, seconds of the system's clock); they don't count against command (all choices)
  gateway: Object.freeze({ name: txt('Ancient gate'), cost: Object.freeze({ ore: 400, crystal: 60, antimatter: 30, energy: 300 }), hp: 2000, r: 110, ruin: true, fix: 6 * 3600, about: txt('repaired, it opens the gravity rift for your team') }),
  forge: Object.freeze({ name: txt('Ancient forge'), cost: Object.freeze({ ore: 300, crystal: 40, antimatter: 20 }), hp: 1500, r: 95, ruin: true, fix: 2 * 3600, make: 0.05, about: txt('repaired, it makes antimatter for your team') }),
  beacon: Object.freeze({ name: txt('Ancient beacon'), cost: Object.freeze({ ore: 200, crystal: 50, energy: 200 }), hp: 1200, r: 85, ruin: true, fix: 3600, about: txt('repaired, it lights the core: discovering its systems takes your team no points') }),
  // planets (docs/lms/planets.md; Phex: "when its guards are dead a supression network should be buildable. obviously
  // it shall cost something"): only on a planet or moon whose guard is beaten; the team bank pays (Phex); while it has
  // power the guard stays down and your team holds the planet. Numbers: my choices
  network: Object.freeze({ name: txt('Suppression network'), cost: Object.freeze({ ore: 200, ice: 80, gas: 40, energy: 150 }), hp: 500, r: 70, planet: true, bank: true, power: 0.3, flat: true, about: txt('on a planet whose guard is beaten: while it has power the guard stays down and your team holds the planet') }),
  // planet upgrades (docs/lms/planets.md): only on a planet your team holds, one of each, three levels each, the team
  // bank pays (Phex); they work while your team holds the planet. Numbers per level: my choices
  rig: Object.freeze({ name: txt('Deep mining rig'), cost: Object.freeze({ ore: 120, ice: 40 }), hp: 300, r: 55, planet: true, bank: true, held: true,
    depMax: Object.freeze([1.5, 2, 3]), depFill: Object.freeze([1.5, 2, 2.5]), about: txt('deeper deposits on its planet that fill faster again, for everyone who mines there') }),
  dock: Object.freeze({ name: txt('Orbital dock'), cost: Object.freeze({ ore: 120, ice: 40, gas: 20 }), hp: 400, r: 60, planet: true, bank: true, held: true,
    about: txt('your team\'s fleets unload here and mine on; level 2 they get lost ships back here; level 3 it is a warp portal too') }),
  grid: Object.freeze({ name: txt('Defence grid'), cost: Object.freeze({ ore: 100, gas: 30, energy: 60 }), hp: 400, r: 55, planet: true, bank: true, held: true,
    range: 900, dps: 8, about: txt('shoots pirates near its planet; level 2 the network takes a third less damage; level 3 it fights the guard if it wakes') }),
  bastion: Object.freeze({ name: txt('Ancient bastion'), cost: Object.freeze({ ore: 500, ice: 200, crystal: 30 }), hp: 3000, r: 100, ruin: true, fix: 2 * 3600, range: 1400, dps: 20, about: txt('repaired, its guns help your fleets against monsters and pirates near it') }),
});
export const STRUCT_IDS = Object.freeze(Object.keys(STRUCT));
// the 🏗 page's actions (docs/lms/built.md; Phex: "repair and takedown are fine"): my numbers (choice)
export const REPAIR = Object.freeze({
  s: 20,           // a repair takes this long, whatever the damage
  share: 0.5,      // all of the damage costs this share of the build cost
  back: 0.5,       // taking one down gives this share of its cost back
});
// what is a player's own and what the team's (docs/lms/own-things.md; Phex: "i am kinda not happy with players limited due to the team in
// mining. they need own things to build too"). The numbers: choices
export const OWN_KINDS = Object.freeze(['drill', 'solar', 'reactor', 'turret']);
export const ownKind = (kind) => OWN_KINDS.includes(kind);
export const OWN = Object.freeze({
  cmd: 3, log: 2,       // at ship level 1; one more of each with every rank's level (ranks.js)
  hub: 1,               // a station and each shipyard of your team: this much logistics of your own in their system
  drills: 3,            // players with a drill on one deposit (Phex: yes)
});
// everything built wears down and has to be repaired (Phex: "structures decay and need to be repaird"); days from full to nothing: choices Phex agreed to
export const DECAY = Object.freeze({
  own: Object.freeze([2, 3, 4]), team: 7,   // by level; the team's
  half: 0.5,            // under this share of its health it works at half speed
  take: 0.25,           // under this a teammate who repairs it takes it over (Phex: "25% is right")
});
const lasts = (s) => (STRUCT[s.kind]?.ruin || s.starter ? Infinity : ownKind(s.kind) ? DECAY.own[Math.min(3, s.lv ?? 1) - 1] + (s.long ? 1 : 0) : DECAY.team) * 86400;
export const decayOf = (s, sec) => (s.built && !(s.rep > 0) ? statOf(s.kind, s.lv ?? 1).hp * sec / lasts(s) : 0);
export const lastsFor = (s) => (s.hp / statOf(s.kind, s.lv ?? 1).hp) * lasts(s);   // seconds until it is gone
export const worn = (s) => { const k = s.hp / statOf(s.kind, s.lv ?? 1).hp; return !s.built || STRUCT[s.kind]?.ruin ? 'fine' : k < DECAY.take ? 'save' : k < DECAY.half ? 'half' : 'fine'; };
const pace = (s) => (worn(s) === 'fine' ? 1 : 0.5);
// a system that slept: what is left of its structures after that many seconds, and which fell apart
export function decayList(structs, sec) {
  const left = [], gone = [];
  for (const s of structs ?? []) {
    if (!STRUCT[s.kind] || !(sec > 0)) { left.push(s); continue; }
    const q = { ...s }, full = statOf(q.kind, q.lv ?? 1).hp, k = q.rep > 0 ? Math.min(q.rep, sec) : 0;
    if (k) { q.hp = Math.min(full, q.hp + (q.repHp ?? 0) * k); q.rep -= k; if (q.rep <= 0) { q.rep = null; q.repHp = null; } }   // a repair that was under way ends
    if (q.built || q.fixAt == null) q.hp -= full * (sec - k) / lasts(q);   // a site nobody comes back to goes too
    if (q.hp > 0) left.push(q); else gone.push(q);
  }
  return { left, gone };
}
// what mending s costs now: its share of the build cost, by the damage taken (whole units, at least 1 of each)
export function mendCost(s) {
  const K = statOf(s.kind, s.lv ?? 1), miss = Math.max(0, K.hp - s.hp) / K.hp;
  return Object.fromEntries(Object.entries(paidOf(s.kind, s.lv)).map(([k, n]) => [k, Math.max(1, Math.ceil(n * REPAIR.share * miss))]));
}
// structure levels (docs/lms/levels.md): my numbers (choice), for Phex to confirm. Ruins and the veil anchor have one level.
export const LEVEL = Object.freeze({
  max: 3,
  cost: Object.freeze([1, 1.5, 2.5]),    // what reaching level n costs, times the build cost (level 1 is the build)
  hp: Object.freeze([1, 1.5, 2]),        // health
  gain: Object.freeze([1, 1.5, 2]),      // energy, damage, digging and its store, what a forge makes
  range: Object.freeze([1, 1.15, 1.3]),  // fire range
  jump: Object.freeze([1, 0.7, 0.5]),    // a portal's energy a jump
  cmd: 2,                                // the station: command a level more
  log: 1,                                // the station and the shipyard: logistics a level more
});
export const levels = (kind) => (STRUCT[kind] && !STRUCT[kind].ruin && !STRUCT[kind].gate && !STRUCT[kind].flat ? LEVEL.max : 1);
// the planet upgrades (held: true): what each does at a level
export const PLANET_UP = Object.freeze(['rig', 'dock', 'grid']);
// who pays a kind: the team bank (the station, planet structures) or who builds it
export const teamPays = (kind) => !!(STRUCT[kind]?.one || STRUCT[kind]?.bank);
// the suppression network (choices): the guard wakes this long after the network goes dark or falls
export const NETWORK = Object.freeze({ wake: 30 });
const LV = new Map();
export function statOf(kind, lv = 1) {
  const K = STRUCT[kind], i = Math.max(1, Math.min(levels(kind), lv | 0 || 1)) - 1;
  if (!K || !i) return K;
  const key = `${kind}:${i}`;
  if (LV.has(key)) return LV.get(key);
  const o = { ...K, hp: Math.round(K.hp * LEVEL.hp[i]) };
  const r1 = (x) => Math.round(x * 100) / 100;
  if (K.energy) o.energy = r1(K.energy * LEVEL.gain[i]);
  if (K.dps) o.dps = r1(K.dps * LEVEL.gain[i]);
  if (K.range) o.range = Math.round(K.range * LEVEL.range[i]);
  if (K.rate) { o.rate = r1(K.rate * LEVEL.gain[i]); o.store = Math.round(K.store * LEVEL.gain[i]); }
  if (K.jump) o.jump = Math.round(K.jump * LEVEL.jump[i]);
  if (K.cmd) o.cmd = K.cmd + LEVEL.cmd * i;
  if (K.log) o.log = K.log + LEVEL.log * i;
  LV.set(key, Object.freeze(o));
  return LV.get(key);
}
export const kOf = (s) => statOf(s.kind, s.lv ?? 1);
export const gainOf = (s) => LEVEL.gain[Math.min(levels(s.kind), s.lv ?? 1) - 1] * pace(s);
const times = (cost, f) => Object.fromEntries(Object.entries(cost).map(([k, n]) => [k, Math.round(n * f)]));
// what the next level costs (null at the top)
export const upCost = (kind, lv = 1) => (lv < levels(kind) ? times(STRUCT[kind].cost, LEVEL.cost[lv]) : null);
// all that was paid for a structure at level lv: what repair and take down count
export const paidOf = (kind, lv = 1) => times(STRUCT[kind].cost, LEVEL.cost.slice(0, Math.min(levels(kind), lv)).reduce((a, b) => a + b, 0));

export const BUILD = Object.freeze({
  cmd: 3,          // structures a team may keep (sites count) before a station
  log: 2,          // convoys and drones flying at once before a station
  gap: 120,        // room between structures
  convoy: 150,     // a convoy's speed
  drone: 170,      // a drone's speed
  load: 20,        // what a drone carries
});

export function createBuilder(g, { sys, R, newId, ev, yes, no }) {
  g.structs = [];
  g.haulers = [];
  const S = kOf;
  const byId = (id) => g.structs.find((s) => s.id === id);
  const teamOf = (t, built = true) => g.structs.filter((s) => s.team === t && (!built || s.built));
  const stationOf = (t) => g.structs.find((s) => s.team === t && s.kind === 'station' && s.built);
  const home = (h) => stationOf(h.team) ?? g.P(h.owner);
  const fmt = (c) => Object.entries(c).map(([k, n]) => `${n} ${txt(k)}`).join(', ');
  const payer = (kind, p) => (teamPays(kind) ? g.banks[p.team] : p), whoseOf = (kind) => (teamPays(kind) ? txt('your team has') : txt('you have'));
  const guardOf = (k) => g.monsters.find((m) => m.on === k) ?? null;
  // the planet or moon nearest a spot, within reach of its disc
  const ownHaul = (h) => h.kind === 'drone' || ownKind(byId(h.to)?.kind);   // flies for somebody's own structure
  const bodyNear = (x, y, slack) => { let best = -1, bd = Infinity; sys.bodies?.forEach((o, k) => { if (o.kind !== 'planet' && o.kind !== 'moon') return; const q = sys.at(k), d = Math.hypot(q.x - x, q.y - y) - o.r; if (d < slack && d < bd) { bd = d; best = k; } }); return best; };

  const mend = (s) => { s.rep = REPAIR.s; s.repHp = (S(s).hp - s.hp) / REPAIR.s; };
  const b = {
    s: byId,
    guardOf,
    held(k) { return g.structs.find((s) => s.kind === 'network' && s.on === k && s.built)?.team ?? null; },
    // a planet upgrade of team t on body k that works (built, the planet held by t), or null
    upOn(kind, k, t) { const s = g.structs.find((q) => q.kind === kind && q.on === k && q.team === t && q.built); return s && b.held(k) === t ? s : null; },
    // a mining fleet full at a deposit: its team's dock on that planet takes the cargo (true), so it mines on
    dockUnload(f, d) {
      const p = g.P(f.owner), s = d?.on != null ? b.upOn('dock', d.on, p.team) : null;
      if (!s) return false;
      g.eco.unload(p, f);
      if ((s.lv ?? 1) >= 2 && f.monLost) { ev({ type: 'whole', fid: f.id, pid: p.id, team: p.team, n: f.monLost, x: s.x, y: s.y }); f.ships += f.monLost; f.monLost = 0; }
      return true;
    },
    limits(t) {
      const built = teamOf(t);
      return {
        cmd: BUILD.cmd + built.reduce((n, s) => n + (S(s).cmd ?? 0), 0),
        cmdUsed: teamOf(t, false).filter((s) => !S(s).ruin && !ownKind(s.kind)).length,
        log: BUILD.log + built.reduce((n, s) => n + (S(s).log ?? 0), 0),
        logUsed: g.haulers.filter((h) => h.team === t && !h.starter && !ownHaul(h)).length,
      };
    },
    own(pid) {
      const p = g.P(pid), up = rankOf(p.staff, 'ship') - 1;
      return {
        cmd: OWN.cmd + up + g.more(p, 'cmd'), cmdUsed: g.structs.filter((s) => s.owner === pid && ownKind(s.kind) && !s.starter).length + (p.far ?? 0),
        log: OWN.log + up + g.more(p, 'log') + teamOf(p.team).filter((s) => s.kind === 'station' || s.kind === 'shipyard').length * OWN.hub,
        logUsed: g.haulers.filter((h) => h.owner === pid && !h.starter && ownHaul(h)).length,
      };
    },
    room: (pid, kind) => (ownKind(kind) ? b.own(pid) : b.limits(g.P(pid).team)),
    // why a kind can't go at x, y (null: it can); a drill also says its deposit
    spot(pid, kind, x, y) {
      if (g.fair != null) return { why: txt('nobody builds at a fair') };
      const p = g.P(pid), K = STRUCT[kind];
      if (!K) return { why: txt('no such structure') };
      if (K.one && g.structs.some((s) => s.team === p.team && s.kind === kind)) return { why: txt('your team has its {name}', { name: lower(K.name) }) };
      if (K.gate && g.gate !== K.gate) return { why: txt('only in a gate system on the rim (one with a lane through the ion veil)') };
      if (K.gate && g.structs.some((s) => s.team === p.team && s.kind === kind)) return { why: txt('your team has a {name} here', { name: lower(K.name) }) };
      if (K.held) {   // a planet upgrade: on a planet your team holds, one of each
        const k = bodyNear(x, y, 400);
        if (k < 0) return { why: txt('on a planet or moon: tap one') };
        if (b.held(k) !== p.team) return { why: txt('only on a planet your team holds (its suppression network stands)') };
        if (g.structs.some((s) => s.kind === kind && s.on === k)) return { why: txt('it has a {name}', { name: lower(K.name) }) };
        return { on: k };
      }
      if (K.planet) {   // on a planet or moon whose guard is beaten (Phex), one each
        const k = bodyNear(x, y, 400);
        if (k < 0) return { why: txt('on a planet or moon: tap one') };
        const m = guardOf(k);
        if (!m) return { why: txt('only where a guard lives') };
        if (m.alive) return { why: txt('beat its guard first') };
        if (g.structs.some((s) => s.kind === kind && s.on === k)) return { why: txt('it has a {name}', { name: lower(K.name) }) };
        return { on: k };
      }
      if (K.ruin) {   // on its ruin: the nearest one of that kind, if no one is repairing it already
        const ru = (g.ruins ?? []).filter((r) => r.kind === kind).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        if (!ru) return { why: txt('no {name} ruin in this system', { name: lower(K.name) }) };
        if (Math.hypot(ru.x - x, ru.y - y) > K.r + 300) return { why: txt('on its ruin: touch the {name} ruin', { name: lower(K.name) }) };
        if (g.structs.some((s) => s.kind === kind && s.x === ru.x && s.y === ru.y)) return { why: txt('the {name} is taken', { name: lower(K.name) }) };
        return { ruin: ru };
      }
      if (Math.hypot(x, y) > R - 200) return { why: txt('too close to the edge') };
      if (kind !== 'drill' && (sys.busy(x, y) || g.inRock(x, y, K.r + 30))) return { why: txt('not on rocks or the sun') };   // a drill sits on its asteroid
      if (g.inZone(x, y)) return { why: txt('not in a no-teleport ring') };
      if (g.structs.some((s) => Math.hypot(s.x - x, s.y - y) < S(s).r + K.r + BUILD.gap)) return { why: txt('too close to another structure') };
      if (g.players.some((q) => Math.hypot(q.x - x, q.y - y) < 260)) return { why: txt('too close to a mothership') };
      if (kind === 'drill') {
        let best = null, bd = K.near;
        for (const d of g.deposits) { const e = Math.hypot(d.x - x, d.y - y); if (d.kind !== 'energy' && e < bd) { bd = e; best = d; } }
        const on = g.structs.filter((s) => s.kind === 'drill' && s.dep === best?.id);
        if (!best) return { why: txt('a drill goes next to ore, ice or gas') };
        if (on.some((s) => s.owner === pid)) return { why: txt('you have a drill on that deposit') };
        if (on.length >= OWN.drills) return { why: txt('that deposit has {n} drills', { n: on.length }) };
        return { dep: best };
      }
      return {};
    },
    build(pid, kind, x, y) {
      const p = g.P(pid), K = STRUCT[kind];
      if (!K) return no(txt('no such structure'));
      const at = b.spot(pid, kind, x, y);
      if (at.why) return no(at.why);
      // the start's first solar array (repair.js): one, cheaper, from your own ship, and beside the team's limits
      const starter = isStarter(p, kind), cost = priceOf(p, kind, K.cost);
      if (starter && g.fix.starter(pid)) return no(txt('it is on its way'));
      const L = starter ? { cmd: 1, cmdUsed: 0, log: 1, logUsed: 0 } : b.room(pid, kind), mine = ownKind(kind);
      if (L.cmdUsed >= L.cmd) return no(mine ? txt('your command is full: {cmdUsed} of {cmd} structures of your own', { cmdUsed: L.cmdUsed, cmd: L.cmd }) : txt('command full: {cmdUsed} of {cmd} structures', { cmdUsed: L.cmdUsed, cmd: L.cmd }));
      const arm = p.staff?.arm > 0;   // Third arm: needs no logistics
      if (L.logUsed >= L.log && !arm) return no(txt('logistics full: {logUsed} of {log} convoys and drones flying', { logUsed: L.logUsed, log: L.log }));
      // the station is the team's: the team bank pays it, and the planet structures (Phex); everything else you pay yourself (choice)
      const bank = payer(kind, p), whose = whoseOf(kind);
      for (const [k, n] of Object.entries(cost)) if (bank[k] < n) return no(txt('needs {cost} ({whose} {bank} {k})', { cost: fmt(cost), whose, bank: Math.floor(bank[k]), k: txt(k) }));
      for (const [k, n] of Object.entries(cost)) bank[k] -= n;
      if (arm && --p.staff.arm <= 0) delete p.staff.arm;
      if (at.ruin) { x = at.ruin.x; y = at.ruin.y; }
      let ride = null;
      if (at.on != null) {   // it rides its planet, on the side the tap was (by the sun when on its middle)
        const q = sys.at(at.on), o = sys.bodies[at.on]; let dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy);
        if (d < 1) { dx = -q.x; dy = -q.y; d = Math.hypot(dx, dy) || 1; }
        // round the planet: the network on the tapped side, each upgrade a quarter turn on from it (choice)
        const turn = { network: 0, rig: 1, dock: 2, grid: 3 }[kind] ?? 0, ns = g.structs.find((q2) => q2.kind === 'network' && q2.on === at.on);
        if (ns && turn) { const a0 = Math.atan2(ns.dy, ns.dx) + turn * Math.PI / 2; dx = Math.cos(a0); dy = Math.sin(a0); d = 1; }
        const off = o.r + K.r + 40; ride = { on: at.on, dx: dx / d * off, dy: dy / d * off }; x = q.x + ride.dx; y = q.y + ride.dy;
      }
      const s = { id: newId(), kind, team: p.team, owner: pid, x, y, hp: K.hp, built: false, since: g.T, ...ride, ...(starter && { starter: true }) };
      if (at.dep) { s.dep = at.dep.id; s.dx = x - at.dep.x; s.dy = y - at.dep.y; s.store = 0; s.drone = null; }
      g.structs.push(s);
      const from = starter ? p : stationOf(p.team) ?? p;
      g.haulers.push({ id: newId(), kind: 'convoy', team: p.team, owner: pid, x: from.x, y: from.y, to: s.id, load: { ...cost }, hp: 25, ...(starter && { starter: true }) });
      ev({ type: 'site', sid: s.id, pid, team: p.team, kind, x, y });
      return yes({ id: s.id });
    },
    jump(f, s) {
      // a level 3 orbital dock is a portal too (planets.md), while its team holds its planet
      const twins = g.structs.filter((o) => o.team === s.team && o.built && (o.kind === 'portal' || (o.kind === 'dock' && (o.lv ?? 1) >= 3 && b.held(o.on) === o.team)));
      const i = twins.indexOf(s);
      if (i < 0 || twins.length < 2) { ev({ type: 'noJump', fid: f.id, pid: f.owner, why: txt('no twin portal'), x: f.x, y: f.y }); return false; }
      const to = twins[(i + 1) % twins.length], bank = g.P(f.owner);
      const jumpE = S(s).jump ?? STRUCT.portal.jump;
      if (bank.energy < jumpE) { ev({ type: 'noJump', fid: f.id, pid: f.owner, why: txt('not enough energy'), x: f.x, y: f.y }); return false; }
      bank.energy -= jumpE;
      const fx = f.x, fy = f.y, a = f.idx * 1.26;
      f.x = to.x + cos(a) * (STRUCT.portal.r + 50); f.y = to.y + sin(a) * (STRUCT.portal.r + 50);
      ev({ type: 'jump', fid: f.id, pid: f.owner, fx, fy, x: f.x, y: f.y });
      return true;
    },
    repairCost: mendCost,
    repair(pid, sid) {
      const p = g.P(pid), s = byId(sid);
      if (!p || !s || s.team !== p.team) return no(txt('not your team\'s'));
      if (!s.built) return no(txt('not built yet'));
      if (s.rep > 0) return no(txt('already mending'));
      if (s.hp >= S(s).hp - 0.5) return no(txt('not hurt'));
      const cost = b.repairCost(s), bank = payer(s.kind, p), whose = whoseOf(s.kind);
      for (const [k, n] of Object.entries(cost)) if ((bank[k] ?? 0) < n) return no(txt('needs {cost} ({whose} {bank} {k})', { cost: fmt(cost), whose, bank: Math.floor(bank[k] ?? 0), k: txt(k) }));
      for (const [k, n] of Object.entries(cost)) bank[k] -= n;
      // under a quarter of its health it is theirs who saves it, with a free place of their own; else the help earns points (levels.js)
      const other = s.owner !== pid, took = other && b.canTake(pid, s), was = s.owner;
      mend(s); if (took) s.owner = pid;
      ev({ type: 'mending', sid: s.id, pid, team: s.team, kind: s.kind, x: s.x, y: s.y, cost, ...(other && { helps: true }), ...(took && { took: was }) });
      return yes({ cost, ...(took && { took: true }) });
    },
    canTake(pid, s) { const L = ownKind(s.kind) && !s.starter && s.owner !== pid && worn(s) === 'save' ? b.own(pid) : null; return !!L && L.cmdUsed < L.cmd; },
    mendFree(pid, sid) {
      const s = byId(sid); if (!s?.built || s.owner !== pid || s.rep > 0 || s.hp >= S(s).hp - 0.5) return no('?');
      mend(s); ev({ type: 'mending', sid: s.id, pid, team: s.team, kind: s.kind, x: s.x, y: s.y, cost: {}, far: true });
      return yes({});
    },
    takeDown(pid, sid) {
      const p = g.P(pid), s = byId(sid);
      if (!p || !s) return no(txt('nothing there'));
      if (s.owner !== pid) return no(txt('only the one who built it'));
      if (S(s).ruin) return no(txt('an ancient one stays'));
      if (s.starter) return no(txt('your ship needs it'));
      const back = Object.fromEntries(Object.entries(paidOf(s.kind, s.lv)).map(([k, n]) => [k, Math.floor(n * REPAIR.back)]));
      const bank = payer(s.kind, p);
      for (const [k, n] of Object.entries(back)) bank[k] = (bank[k] ?? 0) + n;
      g.structs.splice(g.structs.indexOf(s), 1);
      for (const h of [...g.haulers]) if (h.to === s.id || h.from === s.id) g.haulers.splice(g.haulers.indexOf(h), 1);
      ev({ type: 'takenDown', sid: s.id, pid, team: s.team, kind: s.kind, x: s.x, y: s.y, back });
      return yes({ back });
    },
    upgrade(pid, sid) {
      const p = g.P(pid), s = byId(sid);
      if (!p || !s || s.team !== p.team) return no(txt('not your team\'s'));
      if (levels(s.kind) < 2) return no(txt('this one has no levels'));
      if (s.starter) return no(txt('repair your ship first'));
      if (!s.built) return no(txt('not built yet'));
      const lv = s.lv ?? 1;
      if (s.up) return no(txt('its next level is on its way'));
      if (lv >= levels(s.kind)) return no(txt('top level'));
      const L = b.room(pid, s.kind);
      if (L.logUsed >= L.log) return no(txt('logistics full: {logUsed} of {log} convoys and drones flying', { logUsed: L.logUsed, log: L.log }));
      const cost = upCost(s.kind, lv), bank = payer(s.kind, p), whose = whoseOf(s.kind);
      for (const [k, n] of Object.entries(cost)) if ((bank[k] ?? 0) < n) return no(txt('needs {cost} ({whose} {bank} {k})', { cost: fmt(cost), whose, bank: Math.floor(bank[k] ?? 0), k: txt(k) }));
      for (const [k, n] of Object.entries(cost)) bank[k] -= n;
      s.up = lv + 1;
      const from = stationOf(p.team) ?? p;
      g.haulers.push({ id: newId(), kind: 'convoy', team: p.team, owner: pid, x: from.x, y: from.y, to: s.id, load: { ...cost }, hp: 25, up: s.up });
      ev({ type: 'upgrading', sid: s.id, pid, team: s.team, kind: s.kind, lv: s.up, cost, x: s.x, y: s.y });
      return yes({ lv: s.up, cost });
    },
    turretHit(m, units, dt) {
      let hit = 0;
      const teams = new Set(units.map((u) => g.P(u.owner).team));
      for (const s of g.structs) if ((s.kind === 'turret' || s.kind === 'bastion') && s.built && teams.has(s.team) && Math.hypot(s.x - m.x, s.y - m.y) < S(s).range) { hit += S(s).dps * pace(s) * dt; s.shot = m.id; }
      // a level 3 defence grid fights its planet's guard when it wakes, whoever fights it (planets.md)
      for (const s of g.structs) if (s.kind === 'grid' && (s.lv ?? 1) >= 3 && m.on === s.on && b.upOn('grid', s.on, s.team) === s) { hit += S(s).dps * pace(s) * dt; s.shot = m.id; }
      return hit;
    },
    tick(dt) {
      // drills ride their deposits
      for (const s of g.structs) if (s.dep != null) { const d = g.eco.dep(s.dep); if (d) { s.x = d.x + s.dx; s.y = d.y + s.dy; } }
      // planet structures ride their planet
      for (const s of g.structs) if (s.on != null) { const q = sys.at(s.on); s.x = q.x + s.dx; s.y = q.y + s.dy; }
      // deep mining rigs: deeper deposits on their planet that fill faster again (for everyone who mines there)
      for (const d of g.deposits ?? []) {
        if (d.on == null) continue;
        d.max0 ??= d.max;
        const rig = g.structs.find((q) => q.kind === 'rig' && q.on === d.on && q.built && b.held(d.on) === q.team), i = rig ? Math.min(3, rig.lv ?? 1) - 1 : -1;
        d.max = i < 0 ? d.max0 : Math.round(d.max0 * STRUCT.rig.depMax[i]);
        if (i >= 0) d.amt = Math.min(d.max, d.amt + (ECO.deposit[d.kind]?.regen ?? 0) * (STRUCT.rig.depFill[i] - 1) * dt);
        else if (d.amt > d.max) d.amt = d.max;
      }
      // the race (choice): a network's guard woke before its convoy landed: the site is lost, half the cost back
      for (const s of [...g.structs]) if (!s.built && s.kind === 'network' && guardOf(s.on)?.alive) {
        const back = Object.fromEntries(Object.entries(STRUCT.network.cost).map(([k, n]) => [k, Math.floor(n * REPAIR.back)])), bank = g.banks[s.team];
        for (const [k, n] of Object.entries(back)) bank[k] = (bank[k] ?? 0) + n;
        g.structs.splice(g.structs.indexOf(s), 1);
        for (const h of [...g.haulers]) if (h.to === s.id) g.haulers.splice(g.haulers.indexOf(h), 1);
        ev({ type: 'networkLost', sid: s.id, pid: s.owner, team: s.team, kind: s.kind, on: s.on, back, x: s.x, y: s.y });
      }
      // convoys and drones fly straight: haulers thread their way through
      for (const h of [...g.haulers]) {
        const to = h.kind === 'convoy' ? byId(h.to) : home(h);
        if (!to) { g.haulers.splice(g.haulers.indexOf(h), 1); continue; }
        const dx = to.x - h.x, dy = to.y - h.y, d = Math.hypot(dx, dy), v = (h.kind === 'convoy' ? BUILD.convoy / g.factor(g.P(h.owner), 'build') : BUILD.drone) * dt;
        if (d > v + 40) { h.x += dx / d * v; h.y += dy / d * v; h.hx = dx / d; h.hy = dy / d; continue; }
        g.haulers.splice(g.haulers.indexOf(h), 1);
        if (h.kind === 'convoy' && h.up) {   // the next level lands: the new health on top of what it has
          const was = S(to).hp; to.lv = h.up; to.up = null; to.hp += S(to).hp - was;
          ev({ type: 'upgraded', sid: to.id, pid: h.owner, team: h.team, kind: to.kind, lv: to.lv, x: to.x, y: to.y });
        } else if (h.kind === 'convoy' && S(to).fix) { to.fixAt = g.T + S(to).fix; ev({ type: 'repairing', sid: to.id, pid: h.owner, team: h.team, kind: to.kind, until: to.fixAt, x: to.x, y: to.y }); }
        else if (h.kind === 'convoy') { to.built = true; ev({ type: 'built', sid: to.id, pid: h.owner, team: h.team, kind: to.kind, x: to.x, y: to.y }); }
        else {
          for (const [k, n] of Object.entries(h.load)) g.eco.earn(g.P(h.owner), k, n);
          const dr = byId(h.from); if (dr) dr.drone = null;
          ev({ type: 'delivered', team: h.team, pid: h.owner, load: { ...h.load }, x: to.x, y: to.y });
        }
      }
      // everything wears down (DECAY); at nothing it is gone
      for (const s of [...g.structs]) {
        if (s.owner != null && ownKind(s.kind)) { const q = g.P(s.owner); if (q?.staff) s.long = rankOf(q.staff, 'ship') >= 4; }   // an Elite ship's own last a day longer
        s.hp -= decayOf(s, dt); if (s.hp > 0 || !s.built) continue;
        g.structs.splice(g.structs.indexOf(s), 1);
        for (const h of [...g.haulers]) if (h.to === s.id || h.from === s.id) g.haulers.splice(g.haulers.indexOf(h), 1);
        ev({ type: 'fellApart', id: s.id, pid: s.owner, team: s.team, kind: s.kind, x: s.x, y: s.y });
      }
      for (const s of g.structs) {
        if (!s.built && s.fixAt != null && g.T >= s.fixAt) { s.built = true; s.fixAt = null; ev({ type: 'repaired', sid: s.id, pid: s.owner, team: s.team, kind: s.kind, x: s.x, y: s.y }); }
        if (!s.built) continue;
        if (s.rep > 0) {   // mending (repair)
          s.hp = Math.min(S(s).hp, s.hp + s.repHp * dt); s.rep -= dt;
          if (s.rep <= 0 || s.hp >= S(s).hp) { s.rep = 0; s.repHp = 0; s.hp = Math.min(S(s).hp, s.hp); }
        }
        // what a structure makes is its builder's earnings (a tenth to the team); the station's go to the team
        const K = S(s), p = g.P(s.owner), earn = (k, n) => (K.one ? (g.banks[s.team][k] += n) : g.eco.earn(p, k, n));
        if (s.kind === 'solar') earn('energy', K.energy * pace(s) * dt);
        if (s.kind === 'forge') g.banks[s.team].antimatter += K.make * dt;   // the team's (choice)
        if (s.kind === 'network') {   // power from the team bank; powered, the guard stays down (Phex: "for good" while it has power: my pick)
          const bank = g.banks[s.team], need = K.power * dt, was = !!s.dark;
          s.dark = bank.energy < need;
          if (!s.dark) { bank.energy -= need; const m = guardOf(s.on); if (m && !m.alive) m.back = g.T + NETWORK.wake; }   // so it wakes NETWORK.wake after the power or the network goes
          if (s.dark !== was) ev({ type: s.dark ? 'networkDark' : 'networkLit', sid: s.id, team: s.team, on: s.on, x: s.x, y: s.y });
        }
        if (s.kind === 'reactor' && p.gas >= K.burn * dt && p.energy < ECO.energyMax) { p.gas -= K.burn * pace(s) * dt; earn('energy', K.energy * pace(s) * dt); }
        if (s.kind === 'drill') {
          const d = g.eco.dep(s.dep);
          if (d) { const take = Math.min(K.rate * pace(s) * dt, d.amt, K.store - s.store); d.amt -= take; s.store += take; }
          if (s.drone == null && s.store >= BUILD.load) {
            const L = b.own(s.owner);
            if (L.logUsed < L.log) {
              const h = { id: newId(), kind: 'drone', team: s.team, owner: s.owner, x: s.x, y: s.y, from: s.id, load: { [d?.kind ?? 'ore']: BUILD.load }, hp: 25 };
              s.store -= BUILD.load; s.drone = h.id; g.haulers.push(h);
            }
          }
        }
      }
    },
  };
  return b;
}
