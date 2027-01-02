// Last Man Standing: the chill world's economy, step 1: resources and energy
// (Phex 2026-12-16: "resources to gather and structures to build"; picked "C" with
// "teleportation shouldnt be on a timer but needs energy. energy also has to be
// gathered or produced"). No DOM: the server runs it too. Plan: the doc "Chill mode
// resources and structures plan"; docs/lms/economy.md.
//
//   const eco = createEconomy(g, { sys, rand, newId, ev })   chill only (g.eco)
//   g.deposits: [{ id, kind, x, y, amt, max, on | belt }]   what fleets mine; they ride the system
//   player: p.ore, p.ice, p.gas, p.energy                   each player's own bank (Phex: "per player resources too")
//   g.banks[team]: { ore, ice, gas, energy }                the team's shared bank (Phex: "shared bank yes")
//   eco.earn(p, kind, n)                                    90% to the player, 10% to the team ("10% of a players earnings go into team")
//   fleet:  f.cargo, f.cargoKind, f.dep                      what it carries, the deposit it mines
//   eco.startMine(f, id)  eco.mine(f, dt)  eco.unload(p, f)  eco.tick(dt)
//   eco.tpCost(p, x, y, n)                                   a teleport's energy (n fleets along)
// Everything comes from the game clock and g.rand, so every copy agrees.

import { sin, cos } from './system.js';
import { t as txt } from '../../ui/text.js';

// crystal and antimatter: the galaxy's rare resources, only in some systems (zones.js)
export const RES = ['ore', 'ice', 'gas', 'energy', 'crystal', 'antimatter'];
// my numbers (choice), for Phex to confirm
export const ECO = Object.freeze({
  start: Object.freeze({ ore: 0, ice: 0, gas: 0, energy: 150, crystal: 0, antimatter: 0 }),
  energyMax: 2000,                   // a player's energy at most
  teamEnergyMax: 5000,               // a team bank's energy at most
  teamShare: 0.1,                    // Phex: "10% of a players earnings go into team"
  trickle: 0.5,                      // energy a second from each seated mothership, so nobody is ever stuck
  hold: Object.freeze({ dart: 2, lance: 3, ward: 5 }),   // cargo for each Lance's worth of the fleet
  rate: 0.25,                        // what a ship gathers a second
  mineR: 150,                        // a fleet this close to its deposit mines it
  deposit: Object.freeze({           // how much a deposit holds, and how fast it fills again (a second)
    ore: Object.freeze({ max: 400, regen: 2 }),
    ice: Object.freeze({ max: 300, regen: 1.5 }),
    gas: Object.freeze({ max: 250, regen: 1 }),
    energy: Object.freeze({ max: 300, regen: 3 }),
    crystal: Object.freeze({ max: 120, regen: 0.3 }),      // rare: slow to fill again (choice)
    antimatter: Object.freeze({ max: 60, regen: 0.15 }),
  }),
  tpBase: 30, tpPerK: 10, tpFleet: 10,   // teleport: base + per 1,000 units + per fleet along
});

// The trading post at the Market (docs/lms/market.md): what you have for what you need, at a loss. Crystal and antimatter stay rare.
// All numbers are choices.
export const TRADE = Object.freeze({ kinds: Object.freeze(['ore', 'ice', 'gas', 'energy']), rate: 0.6, least: 10 });
export const tradeFor = (n) => Math.floor(n * TRADE.rate + 1e-9);

export function createEconomy(g, { sys, rand, newId, ev, play = null }) {
  const D = (kind) => ECO.deposit[kind];
  const add = (kind, at) => {
    const d = { id: newId(), kind, x: 0, y: 0, amt: D(kind).max, max: D(kind).max, ...at };
    g.deposits.push(d);
    return d;
  };
  g.deposits = [];
  // ore: rich asteroids on the corridor side of both belt bands
  // (a belt of another shape says where: belt-shapes.js; as many, with the same dice, so every deposit keeps its number)
  for (const b of [0, 1]) {
    for (let k = 0; k < 3; k++) {
      const a = (k + 0.5) * Math.PI * 2 / 3 + b * 0.7 + rand() * 0.5;
      add('ore', { belt: sys.ores ? { ...sys.ores[b * 3 + k] } : { b, a, d: sys.bands[b].d + (b === 0 ? 1 : -1) * 150 * sys.k } });
    }
  }
  // ice: on every moon and on the ice planet; gas: in the ringed planet's ring
  sys.bodies.forEach((o, i) => {
    if (o.kind === 'moon') add('ice', { on: i, off: o.r + 90 * sys.k });
    if (o.kind === 'planet' && o.look === 'sky') add('ice', { on: i, off: -(o.r + 120 * sys.k) });
    if (o.kind === 'planet' && o.ringed) add('gas', { on: i, off: o.r * 1.75 });
  });
  // energy: four spots at the edge of the sun's corona, and the comet's tail
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, r = sys.sun.corona + 200 * sys.k;
    add('energy', { x: cos(a) * r, y: sin(a) * r });
  }
  add('energy', { on: sys.comet, off: 140 * sys.k });   // in its tail, away from the sun
  // the galaxy: what the zone and the special add (zones.js; choice: where). Crystal grows on the planets,
  // antimatter sits close to the sun, salvage (ore) in the outer reaches, comet ice and energy on the comet.
  const extra = play?.deposits ?? {}, lairOn = new Set(sys.lairs.filter((l) => l.on != null).flatMap((l) => [l.on, sys.bodies[l.on]?.parent])),
    planets = sys.bodies.map((o, i) => [o, i]).filter(([o]) => o.kind === 'planet').sort(([, a], [, b]) => lairOn.has(a) - lairOn.has(b) || a - b);   // planets with no lair first (a lair's monster guards its planet)
  for (const kind of ['crystal', 'antimatter', 'ore', 'ice', 'energy']) for (let n = 0; n < (extra[kind] ?? 0); n++) {
    if (kind === 'crystal' && planets.length) { const [o, i] = planets[n % planets.length]; add('crystal', { on: i, off: (n % 2 ? -1 : 1) * (o.r + 110 * sys.k) }); }
    else if (kind === 'crystal') { const a = rand() * Math.PI * 2, r = sys.sun.corona + 600 * sys.k; add('crystal', { x: cos(a) * r, y: sin(a) * r }); }   // no planets (the Heart): by the star
    else if (kind === 'antimatter') { const a = rand() * Math.PI * 2, r = sys.sun.corona * 0.82; add('antimatter', { x: cos(a) * r, y: sin(a) * r }); }
    else if (kind === 'ore') { const a = rand() * Math.PI * 2, r = sys.R * (0.8 + rand() * 0.08); add('ore', { x: cos(a) * r, y: sin(a) * r }); }
    else add(kind, { on: sys.comet, off: (n + 2) * 140 * sys.k * (kind === 'ice' ? -1 : 1) });
  }

  g.banks = [0, 1, 2, 3].map(() => ({ ...ECO.start }));
  for (const p of g.players) Object.assign(p, ECO.start);
  for (const f of g.fleets) Object.assign(f, { cargo: 0, cargoKind: null, dep: null });

  const byId = (id) => g.deposits.find((d) => d.id === id);
  const room = (f) => g.worth(f) * eco.hold(f) - f.cargo;
  const eco = {
    dep: byId,
    bank: (p) => g.banks[p.team],
    hold: (f) => ECO.hold[f.type] * g.factor(g.P(f.owner), 'hold', f.type),   // cargo for each Lance's worth of it (g.worth): a full fleet carries RULES.cap times that
    // a fleet reached its deposit: it circles it and fills its hold (a load of another kind is dropped)
    startMine(f, id) {
      const d = byId(id);
      if (!d) return;
      if (f.cargoKind && f.cargoKind !== d.kind) { f.cargo = 0; }
      f.cargoKind = d.kind; f.dep = id; f.state = 'mine'; f.order = null; f.path = null;
      ev({ type: 'mine', fid: f.id, pid: f.owner, kind: d.kind, x: d.x, y: d.y });
    },
    mine(f, dt) {
      const d = byId(f.dep);
      if (!d) { f.state = 'hold'; f.dep = null; return; }
      // circle it, like a monster (turned with the + and x sin/cos, so every copy agrees)
      const w = dt * 0.35, c = cos(w), sn = sin(w), r = ECO.mineR - 40;
      let ux = f.x - d.x, uy = f.y - d.y;
      const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      const tx = d.x + (ux * c - uy * sn) * r, ty = d.y + (ux * sn + uy * c) * r;
      f.x += (tx - f.x) * Math.min(1, dt * 2); f.y += (ty - f.y) * Math.min(1, dt * 2);
      const hx = d.x - f.x, hy = d.y - f.y, l = Math.hypot(hx, hy) || 1;
      f.hx = hx / l; f.hy = hy / l;
      const boost = g.mineBoost?.[g.P(f.owner)?.team] ?? 1;   // the team's prizes in the galaxy (war.js)
      const take = Math.min(g.worth(f) * ECO.rate * boost * g.factor(g.P(f.owner), 'dig') * dt, d.amt, Math.max(0, room(f)));
      d.amt -= take; f.cargo += take;
      // full at a planet with your team's orbital dock: it takes the cargo and the fleet mines on (planets.md)
      if (room(f) <= 1e-6 && d.amt > 1e-6 && g.bld?.dockUnload(f, d)) return;
      // full, or the deposit ran dry: home with it
      if (room(f) <= 1e-6 || d.amt <= 1e-6) {
        ev({ type: 'loaded', fid: f.id, pid: f.owner, kind: f.cargoKind, n: Math.floor(f.cargo), x: f.x, y: f.y });
        f.state = 'move'; f.order = { kind: 'home' }; f.path = null; f.dep = null; f.repath = 0;
      }
    },
    // docking at home: the cargo goes into the bank
    unload(p, f) {
      if (!f.cargo || !f.cargoKind) return;
      const n = Math.floor(f.cargo * (f.cargoKind === 'ore' || f.cargoKind === 'ice' || f.cargoKind === 'gas' ? g.factor(p, 'bring') : 1));
      eco.earn(p, f.cargoKind, n);
      ev({ type: 'unload', fid: f.id, pid: p.id, kind: f.cargoKind, n, x: p.x, y: p.y });
      f.cargo = 0; f.cargoKind = null;
    },
    tick(dt) {
      for (const d of g.deposits) d.amt = Math.min(d.max, d.amt + D(d.kind).regen * dt);
      for (const p of g.players) if (!p.away) eco.earn(p, 'energy', ECO.trickle * dt);
    },
    tpCost(p, x, y, n = 0) {
      if (g.hasUnique(p, 'straybeam') && !p.staff.wait.skills.straybeam) return 0;   // one a day costs nothing (rules.js counts it)
      return Math.round(g.factor(p, 'teleport') * (ECO.tpBase + Math.hypot(x - p.x, y - p.y) / 1000 * ECO.tpPerK + n * ECO.tpFleet));
    },
    // what a player earns: most for them, a tenth for the team
    earn(p, kind, n) {
      if (kind === 'energy') n *= g.factor(p, 'energy');
      const b = g.banks[p.team], t = n * ECO.teamShare;
      p[kind] = Math.min(kind === 'energy' ? ECO.energyMax : Infinity, p[kind] + n - t);
      b[kind] = Math.min(kind === 'energy' ? ECO.teamEnergyMax : Infinity, b[kind] + t);
    },
    // the trading post: n of one kind for 60% of another, from your own bank into your own (the team's gets no share of it)
    trade(p, from, to, n) {
      if (from === to || !TRADE.kinds.includes(from) || !TRADE.kinds.includes(to) || !Number.isInteger(n) || n < TRADE.least) return { ok: false, why: txt('At least {n}', { n: TRADE.least }) };
      if (p[from] < n) return { ok: false, why: txt('You don\'t have that much') };
      const got = tradeFor(n); if (to === 'energy' && p.energy + got > ECO.energyMax) return { ok: false, why: txt('Your energy store is too full for that') };
      p[from] -= n; p[to] += got; return { ok: true, got };
    },
    // a person takes a seat: a fresh bank of their own; the team's stays; what the seat's fleets carried is lost
    reset(p) { Object.assign(p, ECO.start); for (const f of p.fleets) Object.assign(f, { cargo: 0, cargoKind: null, dep: null }); },
  };
  return eco;
}
