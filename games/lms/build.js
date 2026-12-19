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
});
export const STRUCT_IDS = Object.freeze(Object.keys(STRUCT));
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
  const S = (s) => STRUCT[s.kind];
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
        cmdUsed: teamOf(t, false).length,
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
      const s = { id: newId(), kind, team: p.team, owner: pid, x, y, hp: K.hp, built: false };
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
      if (bank.energy < STRUCT.portal.jump) { ev({ type: 'noJump', fid: f.id, pid: f.owner, why: 'not enough energy', x: f.x, y: f.y }); return false; }
      bank.energy -= STRUCT.portal.jump;
      const fx = f.x, fy = f.y, a = f.idx * 1.26;
      f.x = to.x + cos(a) * (STRUCT.portal.r + 50); f.y = to.y + sin(a) * (STRUCT.portal.r + 50);
      ev({ type: 'jump', fid: f.id, pid: f.owner, fx, fy, x: f.x, y: f.y });
      return true;
    },
    turretHit(m, units, dt) {
      let hit = 0;
      const teams = new Set(units.map((u) => g.P(u.owner).team));
      for (const s of g.structs) if (s.kind === 'turret' && s.built && teams.has(s.team) && Math.hypot(s.x - m.x, s.y - m.y) < STRUCT.turret.range) { hit += STRUCT.turret.dps * dt; s.shot = m.id; }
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
        if (h.kind === 'convoy') { to.built = true; ev({ type: 'built', sid: to.id, pid: h.owner, team: h.team, kind: to.kind, x: to.x, y: to.y }); }
        else {
          for (const [k, n] of Object.entries(h.load)) g.eco.earn(g.P(h.owner), k, n);
          const dr = byId(h.from); if (dr) dr.drone = null;
          ev({ type: 'delivered', team: h.team, pid: h.owner, load: { ...h.load }, x: to.x, y: to.y });
        }
      }
      for (const s of g.structs) {
        if (!s.built) continue;
        // what a structure makes is its builder's earnings (a tenth to the team); the station's go to the team
        const K = S(s), p = g.P(s.owner), earn = (k, n) => (K.one ? (g.banks[s.team][k] += n) : g.eco.earn(p, k, n));
        if (s.kind === 'solar') earn('energy', K.energy * dt);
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
