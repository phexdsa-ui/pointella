// Last Man Standing: the chill world's economy, step 3: pirates (Phex 2026-12-16:
// "i want pirate fleets - weak - easy to kill. but dangerous enough for drones and
// convoys"). No DOM: the server runs it too. Plan: docs/lms/economy.md.
//
//   const pir = createPirates(g, { R, rand, newId, ev, TYPES, RULES })   chill only (g.pir)
//   g.pirates: [{ id, x, y, hx, hy, hp, prey, flee, left }]
//   g.pirateAt: when the next raid comes
//   pir.tick(dt)  pir.p(id)
// A raid comes in from the edge when there is something to raid: it goes for the
// nearest convoy, drone or structure, never motherships or fleets, and runs from
// fleets that come close. Fleets near a pirate shoot it (no need to fight), turrets
// too; a beaten pirate drops ore for whoever beat it. A pirate that hits a convoy or
// drone long enough destroys it and its load; a structure loses health and goes at 0.
// Randomness only from g.rand, so every copy agrees.

import { sin, cos } from './system.js';
import { LEVEL, gainOf } from './build.js';

// my numbers (choice), for Phex to confirm
export const PIRATE = Object.freeze({
  first: 90,        // the first raid, seconds into a world
  every: 150,       // then one every so often (a little random)
  max: 4,           // pirates out at once
  n: 2,             // pirates in a raid
  hp: 40,           // easy to kill: 20 darts take one in 4 s
  speed: 180,       // faster than convoys (150) and drones (170)
  fleeSpeed: 125,   // loaded down when they run: darts catch them, lances and wards don't
  reach: 160,       // how close they shoot
  dps: 5,           // against convoys, drones and structures
  haulerHp: 25,     // what a convoy or drone takes
  fleeR: 450,       // a fleet this close: they run
  shootR: 220,      // fleets this close shoot them
  loot: 30,         // ore for whoever beats one
  msR: 500, msDps: 6,   // a seated mothership shoots pirates this close
  turretDps: 8, turretR: 900, bastionDps: 20, bastionR: 1400,
  stay: 300,        // then they go home
});

// play (zones.js): the galaxy system's zone: raids more often (pirates), none (0), more in each (raidN)
export function createPirates(g, { R, rand, newId, ev, TYPES, RULES, play = null }) {
  const often = play?.pirates ?? 1;
  g.pirates = [];
  g.pirateAt = PIRATE.first;
  const byId = (id) => g.pirates.find((p) => p.id === id);
  const prey = () => [...g.haulers, ...g.structs];
  const preyById = (id) => g.haulers.find((h) => h.id === id) ?? g.structs.find((s) => s.id === id);
  const hunters = () => g.fleets.filter((f) => f.ships > 0 && f.state !== 'home' && f.state !== 'battle' && !g.P(f.owner).away);

  function raid() {
    const n = Math.min(PIRATE.n + (play?.raidN ?? 0), PIRATE.max - g.pirates.length);
    const a = rand() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const b = a + (k - (n - 1) / 2) * 0.08, r = R - 250;
      g.pirates.push({ id: newId(), x: cos(b) * r, y: sin(b) * r, hx: -cos(b), hy: -sin(b), hp: PIRATE.hp, prey: null, flee: false, left: PIRATE.stay });
    }
    ev({ type: 'pirates', n, x: cos(a) * (R - 250), y: sin(a) * (R - 250) });
  }
  function down(p, by) {
    g.pirates.splice(g.pirates.indexOf(p), 1);
    if (by && g.merc?.isMerc(by)) by = g.P(by.merc.owner);   // a merc's loot is its renter's
    if (by) g.eco.earn(by, 'ore', PIRATE.loot);
    ev({ type: 'pirateDown', id: p.id, pid: by?.id ?? null, loot: by ? PIRATE.loot : 0, x: p.x, y: p.y });
  }
  function lose(o) {
    if (o.kind === 'convoy' || o.kind === 'drone') {
      g.haulers.splice(g.haulers.indexOf(o), 1);
      if (o.kind === 'drone') { const d = g.bld.s(o.from); if (d) d.drone = null; }
      if (o.kind === 'convoy') { const s = g.bld.s(o.to); if (s && !s.built) g.structs.splice(g.structs.indexOf(s), 1); if (s && o.up) s.up = null; }   // no convoy, no site (or no next level)
      ev({ type: 'haulerLost', kind: o.kind, team: o.team, pid: o.owner, x: o.x, y: o.y });
    } else {
      g.structs.splice(g.structs.indexOf(o), 1);
      ev({ type: 'structLost', id: o.id, kind: o.kind, team: o.team, pid: o.owner, x: o.x, y: o.y });
    }
  }
  const step = (p, tx, ty, v) => {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, s = Math.min(v, d);
    p.x += dx / d * s; p.y += dy / d * s; p.hx = dx / d; p.hy = dy / d;
    const r = Math.hypot(p.x, p.y); if (r > R - 60) { p.x *= (R - 60) / r; p.y *= (R - 60) / r; }
  };

  return {
    p: byId,
    // the start (repair.js): three for one player. They come to p.hold from that ship and stay there, take nothing, never run
    raiders(p, { raiders, from, hold }) {
      const r = Math.hypot(p.x, p.y) || 1, sx = -p.x / r, sy = -p.y / r, spots = (a) => {   // round the ship, from the sun's side on: the first side with no rock on the way
        const ux = sx * cos(a) - sy * sin(a), uy = sx * sin(a) + sy * cos(a);
        return { ux, uy, at: Array.from({ length: raiders }, (_, k) => { const side = (k - (raiders - 1) / 2) * 130; return [p.x + ux * hold - uy * side, p.y + uy * hold + ux * side]; }) };
      };
      const free = ({ at }) => at.every(([x, y]) => { for (let s = 0.3; s <= 1.2; s += 0.1) if (g.inRock(p.x + (x - p.x) * s, p.y + (y - p.y) * s, 90)) return false; return Math.hypot(x, y) < R - 200; });
      let S = spots(0); for (let k = 0; k < 24; k++) { const q = spots(k / 24 * Math.PI * 2); if (free(q)) { S = q; break; } }
      const { ux, uy } = S;
      for (const [x, y] of S.at) {
        g.pirates.push({ id: newId(), x: x + ux * (from - hold), y: y + uy * (from - hold), hx: -ux, hy: -uy, hp: PIRATE.hp, prey: null, flee: false, left: PIRATE.stay, for: p.id, tx: x, ty: y });
      }
      ev({ type: 'pirates', n: raiders, for: p.id, x: p.x + ux * hold, y: p.y + uy * hold });
    },
    tick(dt) {
      if (often && g.T >= g.pirateAt) {   // the rim: no raids (Phex's plan: "safe")
        if (prey().length && g.pirates.length < PIRATE.max) raid();
        g.pirateAt = g.T + PIRATE.every / often * (0.75 + rand() * 0.5);
      }
      const hunt = hunters();
      for (const p of [...g.pirates]) {
        p.left -= dt;
        // fleets close by: run from the nearest; fleets in reach shoot
        let near = null, nd = PIRATE.fleeR, hit = 0, by = null, best = 0;
        for (const f of hunt) {
          const d = Math.hypot(f.x - p.x, f.y - p.y);
          if (d < nd) { nd = d; near = f; }
          if (d < PIRATE.shootR) { const h = g.worth(f) * TYPES[f.type].atk * RULES.dps * dt; hit += h; if (h > best) { best = h; by = g.P(f.owner); } }
        }
        for (const q of g.players) if (!q.away && Math.hypot(q.x - p.x, q.y - p.y) < PIRATE.msR) { hit += PIRATE.msDps * dt; if (!by) by = q; }   // a mothership guards what is near it
        for (const s of g.structs) if (s.kind === 'turret' && s.built && Math.hypot(s.x - p.x, s.y - p.y) < PIRATE.turretR * LEVEL.range[(s.lv ?? 1) - 1]) { hit += PIRATE.turretDps * gainOf(s) * dt; s.shotP = p.id; if (!by) by = g.P(s.owner); }
        for (const s of g.structs) if (s.kind === 'grid' && s.built && g.bld.upOn('grid', s.on, s.team) === s && Math.hypot(s.x - p.x, s.y - p.y) < PIRATE.turretR * LEVEL.range[(s.lv ?? 1) - 1]) { hit += PIRATE.turretDps * gainOf(s) * dt; s.shotP = p.id; if (!by) by = g.P(s.owner); }   // a planet's defence grid (planets.md)
        for (const s of g.structs) if (s.kind === 'bastion' && s.built && Math.hypot(s.x - p.x, s.y - p.y) < PIRATE.bastionR) { hit += PIRATE.bastionDps * dt; s.shotP = p.id; if (!by) by = g.P(s.owner); }   // the core's ancient guns
        p.hp -= hit; p.hit = hit > 0;
        if (p.hp <= 0) { down(p, by); continue; }
        if (p.for != null) { if (Math.hypot(p.tx - p.x, p.ty - p.y) > 2) step(p, p.tx, p.ty, PIRATE.speed * dt); continue; }
        p.flee = !!near;
        const v = PIRATE.speed * dt;
        if (near) { step(p, p.x + (p.x - near.x), p.y + (p.y - near.y), PIRATE.fleeSpeed * dt); continue; }
        if (p.left <= 0) {   // time's up: back to the edge and gone
          const r = Math.hypot(p.x, p.y) || 1;
          step(p, p.x / r * R, p.y / r * R, v);
          if (r > R - 120) { g.pirates.splice(g.pirates.indexOf(p), 1); ev({ type: 'piratesGone', id: p.id, x: p.x, y: p.y }); }
          continue;
        }
        // the nearest prey (a new look every tick: there are few)
        let o = preyById(p.prey);
        if (!o) { let bd = Infinity; for (const q of prey()) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; o = q; } } p.prey = o?.id ?? null; }
        if (!o) { step(p, p.x * 0.9, p.y * 0.9, v * 0.3); continue; }
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d > PIRATE.reach * 0.85) step(p, o.x, o.y, v);
        else { const ux = (p.x - o.x) / (d || 1), uy = (p.y - o.y) / (d || 1), w = p.id % 2 ? 0.5 : -0.5, rr = PIRATE.reach * (p.id % 2 ? 0.8 : 0.6); step(p, o.x + (ux - uy * w) * rr, o.y + (uy + ux * w) * rr, v * 0.4); }   // circle it as they shoot
        if (d < PIRATE.reach) {
          const shield = o.kind === 'network' && (g.bld.upOn('grid', o.on, o.team)?.lv ?? 1) >= 2 ? 2 / 3 : 1;   // a level 2 defence grid: a third less (planets.md)
          o.hp = (o.hp ?? PIRATE.haulerHp) - PIRATE.dps * shield * dt; p.firing = o.id;
          if (o.hp <= 0) { lose(o); p.prey = null; p.firing = null; }
        } else p.firing = null;
      }
    },
  };
}
