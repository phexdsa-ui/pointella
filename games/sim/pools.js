// Pooled maths for large battles, a test in the battle simulator (docs/lms/pooled-battles.md). Phex, 2026-12-27: "my idea for large
// battles would be to keep it pool solveable due to leave/join hooks and a simple all in one calculation with a final transformation
// per tick". No DOM, and nothing of a player's battle uses it yet.
//
// A pool is all fleets of one side and one type. It keeps one number for how much of everybody's health is left (F) and the sums of
// what its fleets bring. A tick is pool against pool, so it costs the same with 10 fleets and with 10,000. A single fleet is only
// worked out when it leaves or someone looks: its health is F now over F when it joined.
//
//   finals(type, { flag, size, ships, hp, bonus })   the hook's first half: everything about a fleet, its flagship and its account in a few
//                      final numbers, once: { type, ships, hull, aim: [against Darts, Lances, Wards], splash: [same], jam }
//                      size: how many ships of the type stand for one, each that much weaker (rules.js g.size)
//   grown(bonus)       { attack: { research: 0.1, captain: 0.05 }, hull: {...} } -> { attack, hull } as multipliers: what is of one
//                      kind is added, the kinds are multiplied, each kind ends at CAP
//   createPools({ sides, size: { dart, lance, ward }, turn }) ->   turn: a whole number, where the rounding points begin (a fight's seed)
//     join(id, side, numbers, leaveAt)   leaveAt: at which part of its health it goes home (0: it stays to its last ship. That one
//                      goes at the fleet's own rounding point, or all of a pool would be gone in the same moment)
//     leave(id) -> how it stands, and it is out
//     look(id)  -> { health: 0..1, ships, kills, points }   kills are shared out like the damage; null when it is not in it
//     ships(id) -> only how many ships it has: for the screen, which asks for every fleet at every step
//     tick(dt)  -> the ids that went home in it: [{ id, side, ...look }]
//     fleets(side), size, pools (for tests), save(), load(plain)
//
// Whole numbers: what is added at a join is a whole number and exactly that is taken off at the leave, so nothing drifts and an
// empty pool is exactly zero. Everything else is + - * / and rounding, which every phone and server does alike.
import { effectAt, hitCounter, RULES, TYPE_IDS, TYPES } from '../lms/rules.js';

export const CAP = 0.5;         // no kind of bonus gives more than this (choice)
const JAM = 0.5;                // enemy fleets one Jammer keeps the effect off (choice: about what today's rules come to)
const FEW = 5;                  // a type shoots only at the one it beats while that is at least one part in so many of the enemy's hull left; at fewer it turns to the others too (choice)
const GONE = 0.01;               // less than this of one ship: none is left
const ONE = 2 ** 30, LOW = 2 ** 18, FINE = 1000, K = TYPE_IDS.length;   // F of a new pool; under LOW it is set up anew; whole numbers are thousandths
const LOOP = { dart: 4, lance: 3.5, ward: 3 }, PARTS = 420;
const mean = (type, f) => { let a = 0; for (let i = 0; i < PARTS; i++) a += f(effectAt(type, (i + 0.5) * LOOP[type] / PARTS)); return a / PARTS; };
// a type's effect over its whole loop: how much of a hit it takes, and how much of its attack is left when a Jammer keeps the effect off
const TAKES = TYPE_IDS.map((t) => mean(t, (fx) => fx.def)), JAMMED = TYPE_IDS.map((t) => (t === 'lance' ? 0.65 : 1) / mean(t, (fx) => fx.atk));
const PREY = TYPE_IDS.map((t) => TYPE_IDS.indexOf(TYPES[t].beats));
const AIMS = new Map();
function aims(type, flag) {   // attack of one ship against each type, over the loop, by the rules' own counters
  const k = `${type} ${flag}`; let a = AIMS.get(k); if (!a) AIMS.set(k, a = TYPE_IDS.map((tt) => TYPES[type].atk * RULES.dps * mean(type, (fx) => fx.atk * hitCounter({ type, flag }, tt, fx, 0)))); return a;
}

export function grown(bonus = {}) {
  const of = (kinds = {}) => Object.values(kinds).reduce((a, v) => a * (1 + Math.min(CAP, [v].flat().reduce((x, y) => x + y, 0))), 1);
  return { attack: of(bonus.attack), hull: of(bonus.hull) };
}
export function finals(type, { flag = null, size = 1, ships = RULES.cap * size, hp = 1, bonus } = {}) {
  const g = grown(bonus), i = TYPE_IDS.indexOf(type), one = aims(type, flag).map((a) => a * ships / size * g.attack);
  return { type, ships, hull: ships / size * TYPES[type].hp * hp * g.hull / TAKES[i] / (flag === 'guard' ? RULES.guard : 1), aim: one, splash: one.map((a) => (flag === 'burst' ? a * RULES.burst : 0)), jam: flag === 'jam' ? 1 : 0 };
}

const zeros = () => Array(K).fill(0);
const before = (a, b) => a.at > b.at || (a.at === b.at && a.id < b.id);   // who goes home first
function push(h, x) { let i = h.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (!before(h[i], h[p])) break; [h[i], h[p]] = [h[p], h[i]]; i = p; } }
function pop(h) {
  const top = h[0], end = h.pop(); if (!h.length) return top;
  h[0] = end; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < h.length && before(h[c], h[m])) m = c; if (m === i) break; [h[i], h[m]] = [h[m], h[i]]; i = m; }
  return top;
}

export function createPools({ sides = 2, size = { dart: 1, lance: 1, ward: 1 }, turn = 0 } = {}) {
  let all = new Map();
  // W: the sums over its fleets, each fleet's number as it would have been with F = ONE. aimed, splashed: ships shot down so far for
  // one unit of such a number, by the type of who was hit: what a fleet did is its number times how far they went since it joined
  const pools = Array.from({ length: sides * K }, (_, i) => ({ side: Math.floor(i / K), k: i % K, F: ONE, n: 0, rest: 0, W: { full: 0, hull: 0, ships: 0, jam: 0, aim: zeros(), splash: zeros() }, aimed: zeros(), splashed: zeros(), line: [] }));
  const poolOf = (f) => pools[f.side * K + f.k];

  const add = (p, w, s) => { p.n += s; for (const q of ['full', 'hull', 'ships', 'jam']) p.W[q] += s * w[q]; for (let k = 0; k < K; k++) { p.W.aim[k] += s * w.aim[k]; p.W.splash[k] += s * w.splash[k]; } };
  function enter(f, p) {   // f.F0 is set
    const up = (v) => Math.round(v * FINE * ONE / f.F0), { of } = f;
    f.w = { full: Math.round(of.ships * FINE), hull: up(of.hull), ships: up(of.ships), jam: up(of.jam), aim: of.aim.map(up), splash: of.splash.map(up) };
    f.a0 = [...p.aimed]; f.s0 = [...p.splashed]; f.at = Math.floor(f.F0 * Math.max(f.leaveAt || (1 - f.odd) / of.ships, GONE / of.ships)); add(p, f.w, 1); push(p.line, f);
  }
  const did = (f, p) => f.did.map((n, k) => n + f.w.aim[k] * (p.aimed[k] - f.a0[k]) + f.w.splash[k] * (p.splashed[k] - f.s0[k]));
  // whole ships. All of a pool are as healthy as each other, and rounded alike they would all lose a ship in the same moment, a hundred at
  // once. So each rounds at its own point (odd: 0 to 1, evenly over those who joined one after the other): together they fall one by one
  function shipsOf(f) { const n = f.of.ships * Math.min(1, poolOf(f).F / f.F0); return n <= GONE ? 0 : Math.max(f.leaveAt || poolOf(f).F > f.at ? 1 : 0, Math.floor(n + f.odd - (f.leaveAt ? 0 : 1e-6))); }
  function stand(f) {
    const p = poolOf(f), health = Math.min(1, p.F / f.F0), d = did(f, p);
    return { health, ships: shipsOf(f), kills: d.reduce((a, n) => a + n, 0), points: d.reduce((a, n, k) => a + n * TYPES[TYPE_IDS[k]].value / size[TYPE_IDS[k]], 0) };
  }
  function out(f) { const s = stand(f), p = poolOf(f); add(p, f.w, -1); all.delete(f.id); f.gone = true; if (!p.n) { p.F = ONE; p.rest = 0; p.line = []; } return s; }
  // F only falls. Every halving everybody who was there has gone home, so once in twelve of them setting up anew costs next to nothing
  function anew(p) {
    const up = ONE / p.F, mine = [...all.values()].filter((f) => poolOf(f) === p); p.line = [];
    for (const f of mine) { f.did = did(f, p); add(p, f.w, -1); f.F0 = Math.round(f.F0 * up); }
    p.F = ONE; p.rest = 0; for (const f of mine) enter(f, p);
  }

  function tick(dt) {
    const live = pools.filter((p) => p.n), hits = [];
    // what it draws of the enemy's fire: its hull, times its mean health to the 16th: today everybody shoots at the biggest fleet, so the
    // full ones go down first and all come level. Multiplied out, since Math.pow may differ between phones
    for (const p of live) { let h = p.W.ships * p.F / ONE / p.W.full; for (let i = 0; i < 4; i++) h *= h; p.now = p.W.hull * p.F * h; p.take = 0; }
    // Jammers keep the effect of some enemy fleets off, spread over all of them
    for (const p of live) {
      let jam = 0, n = 0; for (const q of live) if (q.side === p.side) n += q.n; else jam += q.W.jam * q.F / ONE / FINE;
      p.jammed = Math.min(1, JAM * jam / n);
    }
    for (const p of live) {
      const foes = live.filter((q) => q.side !== p.side); if (!foes.length) continue;
      // the type it beats first. Today's rules send all fire there, however few are left: in a big battle the Wards of all sides shot the last
      // Darts down in a quarter of the time (Phex: "darts still die early"). So the fewer they are, the more goes to the other types
      const prey = foes.filter((q) => q.k === PREY[p.k]), rest = foes.filter((q) => q.k !== PREY[p.k]), hull = (l) => l.reduce((a, q) => a + q.W.hull * q.F, 0);
      const most = rest.length ? Math.min(1, FEW * hull(prey) / hull(foes)) : 1, firm = 1 - p.jammed + p.jammed * JAMMED[p.k], per = p.F / ONE / FINE * dt * firm;   // damage for one unit of a fleet's number
      for (const [to, what, count, part] of [[prey, 'aim', 'aimed', most], [rest, 'aim', 'aimed', 1 - most], [foes, 'splash', 'splashed', 1]]) {   // a Burster's splash at all
        const sum = to.reduce((a, q) => a + q.now, 0); if (!(sum > 0)) continue;
        for (const q of to) { const u = per * part * (q.now / sum) * (1 - q.jammed + q.jammed / TAKES[q.k]), d = p.W[what][q.k] * u; if (d > 0) { q.take += d; hits.push([p, q, count, u]); } }
      }
    }
    const home = [];
    for (const p of live) {
      if (!p.take) continue;
      const d = p.take * FINE * ONE / p.W.hull + p.rest, whole = Math.floor(d); p.real = Math.min(1, p.F / d); p.rest = d - whole; p.F = Math.max(1, p.F - whole);
    }
    for (const [p, q, count, u] of hits) p[count][q.k] += u * q.real * q.W.ships / q.W.hull;   // ships shot down for one unit of the number; no more than were there
    for (const p of live) {
      while (p.line.length && (p.line[0].gone || p.line[0].at >= p.F)) { const f = pop(p.line); if (!f.gone) home.push({ id: f.id, side: f.side, ...out(f) }); }
      if (p.n && p.F < LOW) anew(p);
    }
    return home;
  }

  return {
    pools, tick, get size() { return all.size; },
    fleets: (side) => pools.reduce((a, p) => a + (p.side === side ? p.n : 0), 0),
    join(id, side, of, leaveAt = RULES.defeatAt) { if (all.has(id) || !(of.ships > 0)) return false; const f = { id, side, k: TYPE_IDS.indexOf(of.type), of, leaveAt, odd: (Math.imul(++turn, 0x9e3779b1) >>> 0) / 2 ** 32, did: zeros() }, p = poolOf(f); f.F0 = p.F; all.set(id, f); enter(f, p); return true; },
    ships(id) { const f = all.get(id); return f ? shipsOf(f) : 0; },
    leave(id) { const f = all.get(id); return f ? out(f) : null; },
    look(id) { const f = all.get(id); return f ? stand(f) : null; },
    save: () => JSON.parse(JSON.stringify({ turn, pools: pools.map(({ F, n, rest, W, aimed, splashed }) => ({ F, n, rest, W, aimed, splashed })), fleets: [...all.values()] })),
    load(v) { const s = JSON.parse(JSON.stringify(v)); turn = s.turn; all = new Map(s.fleets.map((f) => [f.id, f])); s.pools.forEach((p, i) => Object.assign(pools[i], p, { line: [] })); for (const f of all.values()) push(poolOf(f).line, f); },
  };
}
