// The computer's fighter (docs/brawl.md, "The rival"). It plays by the same gestures as a finger (rules.js input) and sees
// what the other one does only after a while, as a person would. Its chance comes from a seed: the same fight again is the same.
//   const foe = createFoe(level, { seed })   level: 'easy' | 'normal' | 'hard'
//   foe.think(bout, i = 1)                   before every tick: what fighter i does now
//   foe.plan                                 the name of what it is up to, for tests and tuning
// see: ticks until it sees something; block, low: how often it blocks what it sees, how often it ducks for a sweep; idle: ticks between two
// ideas; combo: how often it goes on after a blow that landed, at every step; punish: how often it answers a miss or a blocked blow; dodge: how often it dashes back or rolls from what it does not block
export const LEVELS = {
  easy: { title: 'Easy', see: 24, block: 0.25, low: 0.3, idle: [34, 80], combo: 0.35, punish: 0.2, air: 0.1, hyper: 0.3, bold: 0.4, breaks: 0.05, dodge: 0.05 },
  normal: { title: 'Normal', see: 16, block: 0.55, low: 0.55, idle: [20, 50], combo: 0.65, punish: 0.55, air: 0.35, hyper: 0.6, bold: 0.6, breaks: 0.25, dodge: 0.2 },
  hard: { title: 'Hard', see: 10, block: 0.8, low: 0.8, idle: [9, 28], combo: 0.9, punish: 0.9, air: 0.7, hyper: 0.9, bold: 0.75, breaks: 0.5, dodge: 0.4 },
};
const T = (dir) => [{ type: 'swipe', dir, power: 0.7, lean: 0 }], TURN = (from, to) => ({ type: 'turn', from, to });
// what it can do: steps of [ticks to wait after the last one, events, only if the last blow landed]
const PLANS = {
  jabs: { near: 5.4, steps: [[0, [{ type: 'tap' }]], [9, [{ type: 'tap' }], true], [12, [{ type: 'tap' }], true]] },
  mix: { near: 5.4, steps: [[0, [{ type: 'tap' }]], [9, [{ type: 'tap' }], true], [12, T('d'), true]] },
  kick: { near: 6.8, steps: [[0, T('f')]] },
  sweep: { near: 6.2, steps: [[0, T('d')]] },
  grab: { near: 4.9, steps: [[0, [TURN('b', 'f')]]] },
  launch: { near: 6, steps: [[4, [TURN('d', 'u')]], [20, T('u'), true], [14, [{ type: 'tap' }]], [14, [{ type: 'tap' }]], [14, T('d')]] },
  special: { near: 9.5, steps: [[0, [TURN('d', 'f')]]] },
  jump: { near: 8.5, steps: [[0, [{ type: 'swipe', dir: 'u', power: 0.7, lean: 0.7 }]], [16, T('f')]] },
  dive: { near: 7.5, steps: [[0, [{ type: 'swipe', dir: 'u', power: 0.7, lean: 0.7 }]], [18, T('d')]] },
  hyper: { near: 8.5, steps: [[0, [TURN('d', 'f')]], [22, [{ type: 'hold', from: 'd', to: 'f' }]], [16, [{ type: 'release' }]]] },
  ultra: { near: 8.5, steps: [[0, [TURN('d', 'f')]], [22, [{ type: 'hold', from: 'd', to: 'f' }]], [100, [{ type: 'release' }]]] },
};
export function createFoe(level = 'normal', { seed = 1 } = {}) {
  const L = LEVELS[level] ?? LEVELS.normal; let s = seed >>> 0 || 1;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const chance = (p) => rnd() < p, pick = (o) => { let sum = 0; for (const v of Object.values(o)) sum += v; let r = rnd() * sum; for (const [k, v] of Object.entries(o)) if ((r -= v) <= 0) return k; return Object.keys(o)[0]; };
  const seen = []; let rest = 40, plan = null, step = 0, wait = 0, walk = 0, guard = 0, low = false, judged = -1, stick = '', heldSeq = -1;
  const F = {
    level, get plan() { return plan; },
    think(b, i = 1) {
      const f = b.who[i], foe = b.who[1 - i], d = b.gap(i), put = (e) => b.input(e, i);
      if (b.over || b.freeze > 0) return;
      seen.push({ act: foe.act, move: foe.move, seq: foe.seq, at: foe.at, y: foe.y, landed: foe.landed, blocked: foe.blocked, guarding: foe.guarding }); if (seen.length > L.see) seen.shift(); const see = seen[0];
      const hold = (F_, U) => { const k = `${F_},${U}`; if (k !== stick) { stick = k; put({ type: 'stick', on: F_ !== 9, f: F_ === 9 ? 0 : F_, u: U, soon: U }); } }; // 9: no finger down
      if (f.act === 'held') { if (heldSeq !== f.seq) { heldSeq = f.seq; if (chance(L.breaks)) put(T('b')[0]); } return; }
      if (/hurt|air|down|rise|throwing|hyper/.test(f.act)) { plan = null; if (f.act !== 'throwing') { rest = Math.min(rest, 6); if (/rise|hurt/.test(f.act)) { guard = chance(0.02 + L.block * 0.1) ? 20 : guard; } } hold(guard > 0 ? 0 : 9, 0); return; }
      // going on with what it began
      if (plan) {
        const P = PLANS[plan], [gap, events, landed] = P.steps[step] ?? []; hold(9, 0);
        if (!events) { plan = null; rest = L.idle[0] + rnd() * (L.idle[1] - L.idle[0]); return; }
        if (step && ++wait < gap) return;
        if (landed && (!f.landed || !chance(L.combo) || (f.blocked && !chance(0.4)))) { plan = null; rest = L.idle[0] * 0.6 + rnd() * 10; return; }
        for (const e of events) put(e); step++; wait = 0; return;
      }
      const go = (name) => { plan = name; step = 0; wait = 0; guard = 0; walk = 0; };
      // what comes at it: each thing the other one begins is judged once, when it is seen
      if (see.act === 'strike' && see.seq !== judged) {
        judged = see.seq; const from = see.move;
        if (d < 8.5) { if (chance(L.block)) { guard = 24; low = from === 'sweep' && chance(L.low); } else if (chance(L.dodge)) put(chance(0.5) ? T('b')[0] : TURN('f', 'd')); }
      } else if (see.act === 'jump' && see.seq !== judged && d < 9) { judged = see.seq; if (chance(L.air) && d < 6.2) { go('launch'); return; } if (chance(L.block)) { guard = 30; low = false; } }
      // a miss or a blocked blow leaves the other one open
      if (foe.act === 'strike' && see.seq === foe.seq && (!see.landed || see.blocked) && see.at > 12 && judged !== -foe.seq && f.act !== 'block') { judged = -foe.seq; if (d < 6 && chance(L.punish)) { go(chance(L.combo * 0.5) ? 'launch' : 'jabs'); return; } }
      if (guard > 0) { guard--; hold(0, low ? -1 : 0); if (guard === 0 && chance(L.punish) && d < 5.6) go('jabs'); return; }
      if (--rest > 0) { // moving about between two ideas
        if (walk <= 0) { walk = 14 + rnd() * 26; F.way = d > 8 ? 1 : d < 4.6 ? (chance(0.5) ? -1 : 9) : chance(L.bold) ? 1 : chance(0.4) ? -1 : chance(0.3) ? 0 : 9; if (chance(0.08) && d < 8) put({ type: 'side', dir: chance(0.5) ? 'u' : 'd', view: 1 }); }
        walk--; hold(F.way, 0); return;
      }
      // a new idea
      const far = d > 7, blocks = seen.filter((q) => q.guarding).length > seen.length * 0.7;
      if (foe.act === 'down' || foe.act === 'rise') { hold(d > 6 ? 1 : 9, 0); rest = 8; return; }
      if (f.charge >= 3 && d < 9 && chance(L.hyper * 0.6)) { go('ultra'); return; }
      if (f.charge >= 1 && f.charge < 2.6 && d < 9 && chance(L.hyper * 0.25)) { go('hyper'); return; }
      const name = pick(far ? { special: 1, jump: 1.4, walk: 5 } : blocks ? { grab: 4, sweep: 2, dive: 1, jabs: 1 } : { jabs: 4, mix: 2, kick: 2.4, sweep: 1.4, grab: 1.2, launch: level === 'easy' ? 0.3 : 1.6, special: 0.6, dive: 0.7, jump: 0.7 });
      if (name === 'walk') { rest = 14; walk = 14; F.way = 1; hold(1, 0); return; }
      if (d > PLANS[name].near) { hold(1, 0); rest = 3; return; }
      go(name);
    },
  };
  return F;
}
