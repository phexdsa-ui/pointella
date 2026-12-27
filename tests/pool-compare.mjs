// The pooled maths against today's rules (docs/lms/pooled-battles.md): random battles of two to four sides, fought by both, and what a
// step takes. No page, no browser. About half a minute for 60 battles.
//
//   node tests/pool-compare.mjs [battles] [seed]
//
// "Clear": today's rules let the same side win with another seed too, with more than 15% of its ships left. The rest are close
// ones, where today's rules do not agree with themselves from one seed to the next either.
import { createBattle, mixed, MIXES } from '../games/sim/battle.js';
import { FLAG_IDS, rng } from '../games/lms/rules.js';

const N = Number(process.argv[2]) || 60, rand = rng(Number(process.argv[3]) || 1), pick = (a) => a[Math.floor(rand() * a.length)];
const C = [[0, 'gravity'], [2, 'dice'], [1, 'terran'], [3, 'alien']], of = (list) => list.map((s, i) => ({ team: C[i][0], ships: C[i][1], ...s }));
function run(list, seed, maths) {
  const b = createBattle(of(list), seed, 10, maths); let w = null;
  for (let i = 0; i < 20000 && b.g.battles.length; i++) { b.step(0.05); for (const e of b.g.events.splice(0)) if (e.type === 'battleEnd') w = e.team; }
  return { w, live: list.map((_, i) => b.tally(i).survivors / b.of(i)), s: b.g.T };
}
const off = (a, b) => Math.max(...a.live.map((v, i) => Math.abs(v - b.live[i]))), sum = { all: 0, self: 0, clear: 0, same: 0, off: 0, time: 0 };
for (let i = 0; i < N; i++) {
  const base = pick([12, 30, 60, 100]), list = Array.from({ length: pick([2, 2, 3, 4]) }, () => ({ n: mixed(Math.round(base * (0.8 + 0.4 * rand())), pick([MIXES[0], MIXES[0], ...MIXES])), flag: pick(['mix', 'mix', 'mix', ...FLAG_IDS]) }));
  const a = run(list, i + 1, 'today'), z = run(list, i + 1001, 'today'), p = run(list, i + 1, 'pools');
  sum.all += p.w === a.w; sum.self += z.w === a.w;
  if (z.w === a.w && Math.max(...a.live) > 0.15) { sum.clear++; sum.same += p.w === a.w; sum.off += off(a, p); sum.time += Math.abs(p.s / a.s - 1); }
}
console.log(`${N} battles: pools and today's rules have the same winner in ${sum.all}; today's rules with another seed in ${sum.self}`);
console.log(`${sum.clear} clear ones: the same winner in ${sum.same}, ships left ${(100 * sum.off / sum.clear).toFixed(1)} points apart, time ${(100 * sum.time / sum.clear).toFixed(0)}% apart`);
for (const n of [40, 400, 1200, 4000, 12000]) {
  const make = (maths) => createBattle(of(C.map(() => ({ flag: 'mix', n: mixed(n / 4, MIXES[0]) }))), 5, 1000, maths), a = make('today'), p = make('pools');
  const us = (f, k) => { for (let i = 0; i < 20; i++) f(); const t = performance.now(); for (let i = 0; i < k; i++) f(); return Math.round((performance.now() - t) / k * 1000).toLocaleString('en'); };
  console.log(`${n} fleets: today ${us(() => a.g.step(0.05), 200)} µs a step, pools ${us(() => p.pools.pools.tick(0.05), 5000)} µs, pools with every fleet worked out for the screen ${us(() => p.step(0.05), 200)} µs`);
}
