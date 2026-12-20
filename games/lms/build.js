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
//   b.limits(team)             { cmd, cmdUsed, log, logUsed }
//   b.jump(f, s)               a fleet at a portal comes out at its twin
//   b.turretHit(m, units, dt)  what the turrets near a monster add to a fight
//   b.repair(pid, sid)         a hurt structure of your team mends over REPAIR.s; you pay up to half its cost, by the damage
//   b.takeDown(pid, sid)       your own structure goes, half its cost back (to who paid it)
//   b.upgrade(pid, sid)        the next level (LEVEL): you pay (the team bank for the station), a convoy brings it,
//                              the structure keeps working meanwhile; s.lv its level (1 when missing), s.up the one on its way
//   statOf(kind, lv) / kOf(s)  a kind's numbers at a level (STRUCT's at level 1)
//   b.tick(dt)
// Everything comes from the game clock and the commands, so every copy agrees.

import { ECO } from './economy.js';
import { sin, cos } from './system.js';

// my numbers (choice), for Phex to confirm
export const STRUCT = Object.freeze({
  station: Object.freeze({ name: 'Station', cost: Object.freeze({ ore: 150, ice: 50 }), hp: 600, r: 90, cmd: 4, log: 2, one: true, about: 'one a team: more command and logistics, convoys start here, drones dock here' }),
  solar: Object.freeze({ name: 'Solar array', cost: Object.freeze({ ore: 60, ice: 10 }), hp: 200, r: 50, energy: 1.5, about: 'energy from the sun, all the time' }),
  reactor: Object.freeze({ name: 'Gas reactor', cost: Object.freeze({ ore: 80, gas: 20 }), hp: 250, r: 55, burn: 0.5, energy: 3, about: 'burns gas from the bank for twice the energy' }),
  turret: Object.freeze({ name: 'Turret', cost: Object.freeze({ ore: 80, ice: 20 }), hp: 300, r: 45, range: 900, dps: 8, about: 'helps your fleets against monsters near it' }),
  drill: Object.freeze({ name: 'Drill', cost: Object.freeze({ ore: 70 }), hp: 200, r: 45, near: 400, rate: 1, store: 40, about: 'on a deposit: its drone carries what it digs home' }),
  portal: Object.freeze({ name: 'Warp portal', cost: Object.freeze({ ore: 100, gas: 40 }), hp: 300, r: 60, jump: 10, about: 'fleets sent to it come out at your team\'s next portal' }),
  shipyard: Object.freeze({ name: 'Shipyard', cost: Object.freeze({ ore: 150, ice: 40, gas: 20 }), hp: 400, r: 70, log: 2, about: 'more logistics: more convoys and drones at once' }),
  // the galaxy (walls.js): only in a gate system of the rim; built, it opens the ion veil for your team
  anchor: Object.freeze({ name: 'Veil anchor', cost: Object.freeze({ ore: 300, ice: 120, gas: 60, energy: 200 }), hp: 800, r: 80, gate: 'veil', about: 'opens the ion veil for your team: only in a gate system on the rim' }),
  // the core (ancients.js): repaired on their ruins, not built anywhere; a convoy brings the cost, then the repair
  // takes its time (fix, seconds of the system's clock); they don't count against command (all choices)
  gateway: Object.freeze({ name: 'Ancient gate', cost: Object.freeze({ ore: 400, crystal: 60, antimatter: 30, energy: 300 }), hp: 2000, r: 110, ruin: true, fix: 6 * 3600, about: 'repaired, it opens the gravity rift for your team' }),
  forge: Object.freeze({ name: 'Ancient forge', cost: Object.freeze({ ore: 300, crystal: 40, antimatter: 20 }), hp: 1500, r: 95, ruin: true, fix: 2 * 3600, make: 0.05, about: 'repaired, it makes antimatter for your team' }),
  beacon: Object.freeze({ name: 'Ancient beacon', cost: Object.freeze({ ore: 200, crystal: 50, energy: 200 }), hp: 1200, r: 85, ruin: true, fix: 3600, about: 'repaired, it shows your team every system of the core' }),
  bastion: Object.freeze({ name: 'Ancient bastion', cost: Object.freeze({ ore: 500, ice: 200, crystal: 30 }), hp: 3000, r: 100, ruin: true, fix: 2 * 3600, range: 1400, dps: 20, about: 'repaired, its guns help your fleets against monsters and pirates near it' }),
});
export const STRUCT_IDS = Object.freeze(Object.keys(STRUCT));
// the 🏗 page's actions (docs/lms/built.md; Phex: "repair and takedown are fine"): my numbers (choice)
export const REPAIR = Object.freeze({
  s: 20,           // a repair takes this long, whatever the damage
  share: 0.5,      // all of the damage costs this share of the build cost
  back: 0.5,       // taking one down gives this share of its cost back
});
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
export const levels = (kind) => (STRUCT[kind] && !STRUCT[kind].ruin && !STRUCT[kind].gate ? LEVEL.max : 1);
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
export const gainOf = (s) => LEVEL.gain[Math.min(levels(s.kind), s.lv ?? 1) - 1];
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
  const fmt = (c) => Object.entries(c).map(([k, n]) => `${n} ${k}`).join(', ');

  const b = {
    s: byId,
    limits(t) {
      const built = teamOf(t);
      return {
        cmd: BUILD.cmd + built.reduce((n, s) => n + (S(s).cmd ?? 0), 0),
        cmdUsed: teamOf(t, false).filter((s) => !S(s).ruin).length,
        log: BUILD.log + built.reduce((n, s) => n + (S(s).log ?? 0), 0),
        logUsed: g.haulers.filter((h) => h.team === t).length,
      };
    },
    // why a kind can't go at x, y (null: it can); a drill also says its deposit
    spot(pid, kind, x, y) {
      const p = g.P(pid), K = STRUCT[kind];
      if (!K) return { why: 'no such structure' };
      if (K.one && g.structs.some((s) => s.team === p.team && s.kind === kind)) return { why: `your team has its ${K.name.toLowerCase()}` };
      if (K.gate && g.gate !== K.gate) return { why: `only in a gate system on the rim (one with a lane through the ion veil)` };
      if (K.gate && g.structs.some((s) => s.team === p.team && s.kind === kind)) return { why: `your team has a ${K.name.toLowerCase()} here` };
      if (K.ruin) {   // on its ruin: the nearest one of that kind, if no one is repairing it already
        const ru = (g.ruins ?? []).filter((r) => r.kind === kind).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        if (!ru) return { why: `no ${K.name.toLowerCase()} ruin in this system` };
        if (Math.hypot(ru.x - x, ru.y - y) > K.r + 300) return { why: `on its ruin: touch the ${K.name.toLowerCase()} ruin` };
        if (g.structs.some((s) => s.kind === kind && s.x === ru.x && s.y === ru.y)) return { why: `the ${K.name.toLowerCase()} is taken` };
        return { ruin: ru };
      }
      if (Math.hypot(x, y) > R - 200) return { why: 'too close to the edge' };
      if (kind !== 'drill' && (sys.busy(x, y) || g.inRock(x, y, K.r + 30))) return { why: 'not on rocks or the sun' };   // a drill sits on its asteroid
      if (g.inZone(x, y)) return { why: 'not in a no-teleport ring' };
      if (g.structs.some((s) => Math.hypot(s.x - x, s.y - y) < S(s).r + K.r + BUILD.gap)) return { why: 'too close to another structure' };
      if (g.players.some((q) => Math.hypot(q.x - x, q.y - y) < 260)) return { why: 'too close to a mothership' };
      if (kind === 'drill') {
        let best = null, bd = K.near;
        for (const d of g.deposits) { const e = Math.hypot(d.x - x, d.y - y); if (d.kind !== 'energy' && e < bd) { bd = e; best = d; } }
        if (!best) return { why: 'a drill goes next to ore, ice or gas' };
        if (g.structs.some((s) => s.kind === 'drill' && s.dep === best.id)) return { why: 'that deposit has a drill' };
        return { dep: best };
      }
      return {};
    },
    build(pid, kind, x, y) {
      const p = g.P(pid), K = STRUCT[kind];
      if (!K) return no('no such structure');
      const at = b.spot(pid, kind, x, y);
      if (at.why) return no(at.why);
      const L = b.limits(p.team);
      if (L.cmdUsed >= L.cmd) return no(`command full: ${L.cmdUsed} of ${L.cmd} structures`);
      if (L.logUsed >= L.log) return no(`logistics full: ${L.logUsed} of ${L.log} convoys and drones flying`);
      // the station is the team's: the team bank pays it; everything else you pay yourself (choice)
      const bank = K.one ? g.banks[p.team] : p, whose = K.one ? 'your team has' : 'you have';
      for (const [k, n] of Object.entries(K.cost)) if (bank[k] < n) return no(`needs ${fmt(K.cost)} (${whose} ${Math.floor(bank[k])} ${k})`);
      for (const [k, n] of Object.entries(K.cost)) bank[k] -= n;
      if (at.ruin) { x = at.ruin.x; y = at.ruin.y; }
      const s = { id: newId(), kind, team: p.team, owner: pid, x, y, hp: K.hp, built: false, since: g.T };
      if (at.dep) { s.dep = at.dep.id; s.dx = x - at.dep.x; s.dy = y - at.dep.y; s.store = 0; s.drone = null; }
      g.structs.push(s);
      const from = stationOf(p.team) ?? p;
      g.haulers.push({ id: newId(), kind: 'convoy', team: p.team, owner: pid, x: from.x, y: from.y, to: s.id, load: { ...K.cost }, hp: 25 });
      ev({ type: 'site', sid: s.id, pid, team: p.team, kind, x, y });
      return yes({ id: s.id });
    },
    jump(f, s) {
      const twins = g.structs.filter((o) => o.kind === 'portal' && o.team === s.team && o.built);
      const i = twins.indexOf(s);
      if (i < 0 || twins.length < 2) { ev({ type: 'noJump', fid: f.id, pid: f.owner, why: 'no twin portal', x: f.x, y: f.y }); return false; }
      const to = twins[(i + 1) % twins.length], bank = g.P(f.owner);
      const jumpE = S(s).jump;
      if (bank.energy < jumpE) { ev({ type: 'noJump', fid: f.id, pid: f.owner, why: 'not enough energy', x: f.x, y: f.y }); return false; }
      bank.energy -= jumpE;
      const fx = f.x, fy = f.y, a = f.idx * 1.26;
      f.x = to.x + cos(a) * (STRUCT.portal.r + 50); f.y = to.y + sin(a) * (STRUCT.portal.r + 50);
      ev({ type: 'jump', fid: f.id, pid: f.owner, fx, fy, x: f.x, y: f.y });
      return true;
    },
    // what mending s costs now: its share of the build cost, by the damage taken (whole units, at least 1 of each)
    repairCost(s) {
      const K = S(s), miss = Math.max(0, K.hp - s.hp) / K.hp;
      return Object.fromEntries(Object.entries(paidOf(s.kind, s.lv)).map(([k, n]) => [k, Math.max(1, Math.ceil(n * REPAIR.share * miss))]));
    },
    repair(pid, sid) {
      const p = g.P(pid), s = byId(sid);
      if (!p || !s || s.team !== p.team) return no('not your team\'s');
      if (!s.built) return no('not built yet');
      if (s.rep > 0) return no('already mending');
      if (s.hp >= S(s).hp - 0.5) return no('not hurt');
      const cost = b.repairCost(s), bank = S(s).one ? g.banks[p.team] : p, whose = S(s).one ? 'your team has' : 'you have';
      for (const [k, n] of Object.entries(cost)) if ((bank[k] ?? 0) < n) return no(`needs ${fmt(cost)} (${whose} ${Math.floor(bank[k] ?? 0)} ${k})`);
      for (const [k, n] of Object.entries(cost)) bank[k] -= n;
      s.rep = REPAIR.s; s.repHp = (S(s).hp - s.hp) / REPAIR.s;
      ev({ type: 'mending', sid: s.id, pid, team: s.team, kind: s.kind, x: s.x, y: s.y, cost });
      return yes({ cost });
    },
    takeDown(pid, sid) {
      const p = g.P(pid), s = byId(sid);
      if (!p || !s) return no('nothing there');
      if (s.owner !== pid) return no('only the one who built it');
      if (S(s).ruin) return no('an ancient one stays');
      const back = Object.fromEntries(Object.entries(paidOf(s.kind, s.lv)).map(([k, n]) => [k, Math.floor(n * REPAIR.back)]));
      const bank = S(s).one ? g.banks[p.team] : p;
      for (const [k, n] of Object.entries(back)) bank[k] = (bank[k] ?? 0) + n;
      g.structs.splice(g.structs.indexOf(s), 1);
      for (const h of [...g.haulers]) if (h.to === s.id || h.from === s.id) g.haulers.splice(g.haulers.indexOf(h), 1);
      ev({ type: 'takenDown', sid: s.id, pid, team: s.team, kind: s.kind, x: s.x, y: s.y, back });
      return yes({ back });
    },
    upgrade(pid, sid) {
      const p = g.P(pid), s = byId(sid);
      if (!p || !s || s.team !== p.team) return no('not your team\'s');
      if (levels(s.kind) < 2) return no('this one has no levels');
      if (!s.built) return no('not built yet');
      const lv = s.lv ?? 1;
      if (s.up) return no('its next level is on its way');
      if (lv >= levels(s.kind)) return no('top level');
      const L = b.limits(p.team);
      if (L.logUsed >= L.log) return no(`logistics full: ${L.logUsed} of ${L.log} convoys and drones flying`);
      const cost = upCost(s.kind, lv), bank = STRUCT[s.kind].one ? g.banks[p.team] : p, whose = STRUCT[s.kind].one ? 'your team has' : 'you have';
      for (const [k, n] of Object.entries(cost)) if ((bank[k] ?? 0) < n) return no(`needs ${fmt(cost)} (${whose} ${Math.floor(bank[k] ?? 0)} ${k})`);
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
      for (const s of g.structs) if ((s.kind === 'turret' || s.kind === 'bastion') && s.built && teams.has(s.team) && Math.hypot(s.x - m.x, s.y - m.y) < S(s).range) { hit += S(s).dps * dt; s.shot = m.id; }
      return hit;
    },
    tick(dt) {
      // drills ride their deposits
      for (const s of g.structs) if (s.dep != null) { const d = g.eco.dep(s.dep); if (d) { s.x = d.x + s.dx; s.y = d.y + s.dy; } }
      // convoys and drones fly straight: haulers thread their way through
      for (const h of [...g.haulers]) {
        const to = h.kind === 'convoy' ? byId(h.to) : home(h);
        if (!to) { g.haulers.splice(g.haulers.indexOf(h), 1); continue; }
        const dx = to.x - h.x, dy = to.y - h.y, d = Math.hypot(dx, dy), v = (h.kind === 'convoy' ? BUILD.convoy : BUILD.drone) * dt;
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
      for (const s of g.structs) {
        if (!s.built && s.fixAt != null && g.T >= s.fixAt) { s.built = true; s.fixAt = null; ev({ type: 'repaired', sid: s.id, pid: s.owner, team: s.team, kind: s.kind, x: s.x, y: s.y }); }
        if (!s.built) continue;
        if (s.rep > 0) {   // mending (repair)
          s.hp = Math.min(S(s).hp, s.hp + s.repHp * dt); s.rep -= dt;
          if (s.rep <= 0 || s.hp >= S(s).hp) { s.rep = 0; s.repHp = 0; s.hp = Math.min(S(s).hp, s.hp); }
        }
        // what a structure makes is its builder's earnings (a tenth to the team); the station's go to the team
        const K = S(s), p = g.P(s.owner), earn = (k, n) => (K.one ? (g.banks[s.team][k] += n) : g.eco.earn(p, k, n));
        if (s.kind === 'solar') earn('energy', K.energy * dt);
        if (s.kind === 'forge') g.banks[s.team].antimatter += K.make * dt;   // the team's (choice)
        if (s.kind === 'reactor' && p.gas >= K.burn * dt && p.energy < ECO.energyMax) { p.gas -= K.burn * dt; earn('energy', K.energy * dt); }
        if (s.kind === 'drill') {
          const d = g.eco.dep(s.dep);
          if (d) { const take = Math.min(K.rate * dt, d.amt, K.store - s.store); d.amt -= take; s.store += take; }
          if (s.drone == null && s.store >= BUILD.load) {
            const L = b.limits(s.team);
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
