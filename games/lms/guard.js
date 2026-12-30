// Last Man Standing: the Aerie Guard, each faction's own army (docs/lms/guard.md). Phex: "i want a default Bot Wing - [TAG]
// The Aerie Guard", "simply for having (a) something to see and (b) it will be the NPC army responsible for why the safe era
// is safe". It flies patrols through the home side of its faction's island: past the people who are there, and round the Aerie.
// A lair's monster that goes for a miner of its team gets the Guard on it. No DOM: the server runs it too, and every copy of
// the game works the patrols out alike (no g.rand, so nothing else in a system changes by it).
//
//   guardsAt(system)          how many patrols a galaxy system has (GUARD.home at home and at the Aerie, one in the rest of the
//                             home side, none elsewhere)
//   guardCount(gal, team)     all of a faction's patrols: the Guard's number in the list of Wings
//   createGuard(g, { system, R, ev })   g.guard, or null where none flies
//   g.guard.list: [{ n, team, x, y, a, help, at }]   a: where its bow points; help: the monster it is after, or null;
//                             at: it is there and shoots
//   g.guard.tick(dt) · g.guard.hit(m, units, dt)   what it takes off that monster
//   ESCORT                    its five fleets round it, as { type, flag, x, y }: only to look at, nothing can hit them
import { longTag } from './wings.js';
import { t as txt } from '../../ui/text.js';

// all choices, for Phex to change
export const GUARD = Object.freeze({
  home: 2,          // patrols at home and at the Aerie; 1 in the other home side systems
  speed: 110,       // on patrol; a fleet of Wards does about as much
  rush: 340,        // on its way to help
  turn: 0.6,        // radians a second
  pass: 430,        // it passes a mothership this far off
  round: 1350,      // how far out it goes round the Aerie
  reach: 620,       // it shoots from here
  killS: 75,        // alone it would beat a lair's monster in so many seconds
  rest: 600,        // after helping it only patrols for so long: no monster hunts for free
  again: 12,        // it looks for its way anew so often (the belt moves)
});
export const GUARD_TAG = 'TAG', GUARD_NAME = txt('The Aerie Guard');
export const GUARD_CREST = Object.freeze({ bits: 0b1100_1000_1110_1111_1011_1010_0000, sym: 1, a: 'amber', b: 'ink', shape: 'shield' });   // a bird with its wings up
export const ESCORT = Object.freeze([['dart', 'shift', 230, -120], ['dart', 'pierce', 230, 120], ['lance', 'guard', 20, -230], ['lance', 'jam', 20, 230], ['ward', 'burst', -230, 0]]
  .map(([type, flag, x, y]) => Object.freeze({ type, flag, x, y })));

export function guardsAt(s) {
  if (!s || s.zone !== 'rim' || s.hall != null || s.own != null) return 0;
  return s.home != null || s.aerie != null ? GUARD.home : 1;
}
export const guardCount = (gal, team) => gal.systems.reduce((n, s) => n + (s.arm === team ? guardsAt(s) : 0), 0);
export const guardName = (q) => `[${longTag(q.team, GUARD_TAG)}] ${txt('Aerie Guard {n}', { n: q.n })}`;

export function createGuard(g, { system, R, ev }) {
  const count = guardsAt(system); if (!count) return null;
  const team = system.arm, TAU = Math.PI * 2, frac = (v) => v - Math.floor(v);
  const free = (x, y) => Math.hypot(x, y) < R - 500 && !g.inRock(x, y, 160) && !g.inZone(x, y);
  // where a patrol goes next: past someone of its team who is here, then to a spot somewhere else, by turns
  function next(q) {
    for (let i = 0; i < 40; i++) {
      const k = q.k++;
      if (g.station) { const a = q.n * TAU / count + k * 0.7, x = g.station.x + Math.cos(a) * GUARD.round, y = g.station.y + Math.sin(a) * GUARD.round; if (free(x, y)) return { x, y }; continue; }
      const here = k % 2 ? [] : g.players.filter((p) => p.team === team && !p.away && !(p.merc && p.merc.owner >= 0));
      const p = here[(k / 2 + q.n) % (here.length || 1) | 0], a = k * 2.39996 + q.n * 2;
      const x = p ? p.x + Math.cos(a) * GUARD.pass : Math.cos(a) * R * (0.3 + 0.5 * frac(k * 0.618)), y = p ? p.y + Math.sin(a) * GUARD.pass : Math.sin(a) * R * (0.3 + 0.5 * frac(k * 0.618));
      if (free(x, y)) return { x, y };
    }
    return { x: q.x, y: q.y };
  }
  function way(q, to) { const keep = g.pathBudget; g.pathBudget = Infinity; q.path = (g.findPath(q.x, q.y, to.x, to.y) ?? [to]).map((w) => ({ x: w.x, y: w.y })); g.pathBudget = keep; q.again = g.T + GUARD.again; }
  // to the next point of its way, turning in curves; true at its end
  function fly(q, dt, speed) {
    const w = q.path[0]; if (!w) return true;
    const d = Math.hypot(w.x - q.x, w.y - q.y), want = Math.atan2(w.y - q.y, w.x - q.x), off = Math.atan2(Math.sin(want - q.a), Math.cos(want - q.a));
    const most = GUARD.turn * (speed > GUARD.speed ? 3 : 1) * dt;
    q.a += Math.max(-most, Math.min(most, off));
    if (d < 60) { q.path.shift(); return !q.path.length; }
    // straight at it, only the bow comes round slowly: a curve could take it through the belt
    const step = Math.min(d, speed * dt * (0.35 + 0.65 * Math.max(0, Math.cos(off))));
    q.x += (w.x - q.x) / d * step; q.y += (w.y - q.y) / d * step;
    return false;
  }
  const api = { team, list: [] };
  for (let i = 0; i < count; i++) {
    const q = { n: i + 1, team, x: 0, y: 0, a: 0, k: i * 5, path: [], again: 0, help: null, at: false, shot: false, rest: 0 };
    q.k++; const at = next({ ...q, k: q.k }); q.x = at.x; q.y = at.y; q.k += 2;
    api.list.push(q);
  }
  // miners of its team that a lair's monster went for (rules.js marks them: f.lair)
  const calls = () => g.monsters.filter((m) => m.alive && g.fleets.some((f) => f.lair && f.state === 'monster' && f.mon === m.id && f.ships > 0 && g.P(f.owner).team === team));
  api.tick = (dt) => {
    const list = calls();
    for (const q of api.list) {
      if (q.help != null && !list.some((m) => m.id === q.help)) {   // it is over
        if (q.shot) q.rest = g.T + GUARD.rest;
        q.help = null; q.at = false; q.shot = false; q.path = [];
      }
      if (q.help == null && list.length && g.T >= q.rest) {
        const m = list.filter((o) => !api.list.some((z) => z !== q && z.help === o.id)).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y) || a.id - b.id)[0];
        if (m) { q.help = m.id; q.path = []; const f = g.fleets.find((o) => o.lair && o.mon === m.id); ev({ type: 'guardHelp', n: q.n, pid: f.owner, mid: m.id, team, x: m.x, y: m.y }); }
      }
      const m = q.help != null ? g.M(q.help) : null;
      if (m) {
        const d = Math.hypot(m.x - q.x, m.y - q.y);
        q.at = d < GUARD.reach;
        if (q.at) { const off = Math.atan2(m.y - q.y, m.x - q.x) - q.a; q.a += Math.max(-dt, Math.min(dt, Math.atan2(Math.sin(off), Math.cos(off)))); continue; }
        if (!q.path.length || g.T >= q.again) way(q, m);
        fly(q, dt, GUARD.rush);
        continue;
      }
      if (!q.path.length) { q.to = next(q); way(q, q.to); } else if (g.T >= q.again) way(q, q.to);
      fly(q, dt, GUARD.speed);
    }
  };
  api.hit = (m, full, dt) => { let n = 0; for (const q of api.list) if (q.at && q.help === m.id) { q.shot = true; n += full / GUARD.killS * dt; } return n; };
  const copy = (q) => ({ ...q, path: q.path.map((w) => ({ ...w })), ...(q.to && { to: { ...q.to } }) });
  api.save = () => api.list.map(copy);
  api.load = (s) => { if (Array.isArray(s) && s.length === count) api.list = s.map(copy); };
  return api;
}
