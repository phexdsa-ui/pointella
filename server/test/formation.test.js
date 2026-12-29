// Fleets flying together (games/lms/formation.js, docs/lms/flags.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, defaultPlayers, TYPES } from '../../games/lms/rules.js';
import { createReplica, cleanArgs, sum, TICK } from '../../games/lms/sync.js';

const game = (o = {}) => { const g = createGame({ seed: 5, players: defaultPlayers(4), teamSize: 4, ...o }); g.rocks.length = 0; g.monsters.length = 0; return g; };
const run = (g, s, each) => { for (let i = 0; i < s / TICK; i++) { g.step(TICK); each?.(); } };
const ids = (g, p = 0) => g.P(p).fleets.map((f) => f.id);
const spread = (g, p = 0) => { const f = g.P(p).fleets, x = f.map((q) => q.x), y = f.map((q) => q.y); return Math.hypot(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)); };
const away = (g, d) => { const p = g.P(0), l = Math.hypot(p.x, p.y) || 1; return { kind: 'point', x: p.x - p.x / l * d, y: p.y - p.y / l * d }; };
const slow = (g) => Math.min(...g.P(0).fleets.map((f) => TYPES[f.type].speed));

test('without it they scatter, together they stay close and arrive together, in a wedge', () => {
  const a = game(), b = game(), to = away(a, 3000);
  a.send(0, ids(a), to); run(a, 15);
  assert.ok(b.send(0, ids(b), to, { form: true }).formed); run(b, 15);
  assert.ok(spread(a) > 900, `${spread(a)}`); assert.ok(spread(b) < 650, `${spread(b)}`);
  assert.ok(Math.abs(b.eta(b.P(0).fleets[0]) - b.eta(b.P(0).fleets[4])) < 0.01);
  run(b, 60); assert.equal(b.forms.length, 0);
  assert.ok(b.P(0).fleets.every((f) => f.state === 'hold' && f.pace == null)); assert.ok(spread(b) > 200 && spread(b) < 650, `${spread(b)}`);
  const c = b.P(0).fleets.reduce((k, f) => [k[0] + f.x / 5, k[1] + f.y / 5], [0, 0]); assert.ok(Math.hypot(c[0] - to.x, c[1] - to.y) < 200);
});
test('the middle flies at the slowest one\'s speed', () => {
  const g = game(); g.send(0, ids(g), away(g, 4000), { form: true }); run(g, 12);
  const q = g.forms[0], x = q.x, y = q.y; run(g, 4); assert.ok(Math.abs(Math.hypot(q.x - x, q.y - y) / 4 - q.v) < 3 && q.v <= slow(g));
});
test('switched on it is for every order, but home; a second order breaks it, at full speed', () => {
  const g = game(); g.together(0, true); const to = away(g, 4000);
  assert.ok(g.send(0, ids(g), to).formed); run(g, 3);
  const r = g.send(0, ids(g), to); assert.ok(r.broke && !r.formed); assert.equal(g.P(0).fleets.every((f) => f.form == null && f.pace == null), true);
  run(g, 0.2); assert.equal(g.forms.length, 0);
  assert.ok(g.send(0, ids(g), away(g, 3000)).formed, 'the next one forms again'); run(g, 1);
  assert.ok(!g.send(0, ids(g), { kind: 'home' }).formed);
});
test('one fleet breaking away leaves the others together; Break away takes all', () => {
  const g = game(); g.send(0, ids(g), away(g, 4000), { form: true }); run(g, 2);
  g.send(0, [ids(g)[0]], away(g, 1000)); run(g, 0.1); assert.equal(g.P(0).fleets.filter((f) => f.form != null).length, 4);
  assert.equal(g.breakAway(0).n, 4); run(g, 0.1); assert.equal(g.forms.length, 0); assert.equal(g.breakAway(0).ok, false);
});
test('attacking together: they let go near the target and the fight starts', () => {
  const g = game(), e = g.players.find((q) => q.team !== g.P(0).team), to = away(g, 2500); e.x = to.x; e.y = to.y;
  g.send(0, ids(g), { kind: 'ms', id: e.id }, { form: true }); let first = null, last = null;
  run(g, 60, () => { const n = g.P(0).fleets.filter((f) => f.battle).length; if (n && first === null) first = g.T; if (n === 5 && last === null) last = g.T; });
  assert.ok(first !== null && last !== null, `${first} ${last}`); assert.ok(last - first < 6, `${last - first}`);
});
test('round the rocks, and never stuck on one that cannot come', () => {
  const g = createGame({ seed: 5, players: defaultPlayers(4), teamSize: 4 }); const p = g.P(0), l = Math.hypot(p.x, p.y);
  g.send(0, ids(g), { kind: 'point', x: -p.x / l * 1500, y: -p.y / l * 1500 }, { form: true }); run(g, 200);
  assert.equal(g.forms.length, 0);
});
test('the network: the order as it was sent, a copy that stays the same, a save in flight', () => {
  const a = game(), b = game(), to = away(a, 3000), arg = cleanArgs(a, 'send', [ids(a), to, { form: true, x: 1 }]);
  assert.deepEqual(arg[2], { form: true }); assert.equal(cleanArgs(a, 'send', [ids(a), to]).length, 2); assert.deepEqual(cleanArgs(a, 'together', ['x']), [false]);
  const r = createReplica(b); a.send(0, ...arg); for (let i = 0; i < 80; i++) a.step(TICK);
  r.take({ n: 80, c: [[0, 'send', 0, ...arg]], h: [80, sum(a)] }); while (r.step()); assert.equal(r.wrong, false);
  const c = game(); c.load(JSON.parse(JSON.stringify(a.save()))); run(a, 5); run(c, 5); assert.equal(sum(c), sum(a));
});
