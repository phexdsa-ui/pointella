// Flags on the map (games/lms/marks.js, docs/lms/flags.md): the rules, the messages, a system that slept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, defaultPlayers } from '../../games/lms/rules.js';
import { createReplica, cleanArgs, sum, TICK } from '../../games/lms/sync.js';
import { MARK, MARK_EACH, EVENT_AFTER, wakeMarks } from '../../games/lms/marks.js';

const game = (o = {}) => createGame({ seed: 5, players: defaultPlayers(4), teamSize: 4, ...o });
const run = (g, s) => { for (let i = 0; i < s / TICK; i++) g.step(TICK); };
const mate = (g, p) => g.players.find((q) => q.team === g.P(p).team && q.id !== p).id;
const foe = (g, p) => g.players.find((q) => q.team !== g.P(p).team).id;

test('defend: the team sees it, on a mothership it moves along, its time runs out', () => {
  const g = game(), r = g.plant(0, 'defend', 0, 0, { on: { kind: 'ms', id: mate(g, 0) } });
  assert.ok(r.ok); const m = g.marks[0], p = g.P(mate(g, 0));
  assert.deepEqual([m.x, m.y], [p.x, p.y]);
  p.x += 500; run(g, 0.1); assert.equal(m.x, p.x);
  assert.equal(g.marksFor(g.P(0).team).length, 1); assert.equal(g.marksFor(g.P(foe(g, 0)).team).length, 0);
  run(g, MARK.defend.s); assert.equal(g.marks.length, 0);
  assert.ok(g.events.some((e) => e.type === 'markGone' && e.why === 'time'));
});
test('the primary target: only on an enemy, one a team, gone with its target', () => {
  const g = game(), a = foe(g, 0), b = g.players.filter((q) => q.team === g.P(a).team)[1].id;
  assert.equal(g.plant(0, 'prime', 0, 0).ok, false);
  assert.equal(g.plant(0, 'prime', 0, 0, { on: { kind: 'ms', id: mate(g, 0) } }).ok, false);
  assert.ok(g.plant(0, 'prime', 0, 0, { on: { kind: 'ms', id: a } }).ok);
  assert.ok(g.plant(mate(g, 0), 'prime', 0, 0, { on: { kind: 'ms', id: b } }).ok);
  assert.deepEqual(g.marks.map((m) => m.on.id), [b]);
  g.P(b).defeated = true; run(g, 0.1); assert.equal(g.marks.length, 0);
});
test('teleport here: numbers, one place a player, gone when they are there', () => {
  const g = game(), q = mate(g, 0);
  for (let i = 0; i < 3; i++) g.plant(0, 'tp', 3000 + i * 600, 0);
  assert.deepEqual(g.marks.map((m) => m.n), [1, 2, 3]);
  const [one, two] = g.marks;
  assert.ok(g.claim(q, one.id).on); assert.equal(g.claim(0, one.id).ok, false);
  g.claim(q, two.id); assert.equal(one.who, null); assert.equal(two.who, q);
  assert.equal(g.claim(foe(g, 0), one.id).ok, false);
  g.P(q).x = two.x; g.P(q).y = two.y; run(g, 0.1);
  assert.deepEqual(g.marks.map((m) => m.n), [1, 3]);
  g.plant(0, 'tp', 0, 3000); assert.equal(g.marks.at(-1).n, 2);   // the free number again
  const team = g.players.filter((p) => p.team === g.P(0).team).map((p) => p.id);
  for (let i = 0; i < 9; i++) g.plant(0, 'tp', 0, i * 100); assert.equal(g.marks.length, MARK.tp.each);   // one player's
  for (const p of team) for (let i = 0; i < 9; i++) g.plant(p, 'tp', 0, i * 100); assert.equal(g.marks.length, MARK.tp.max);   // and the team's
});
test('a limit for each player: of each kind, and five together; room again when one goes', () => {
  const g = game({ mode: 'chill' }), q = mate(g, 0), at = Date.now() + 6e5, prey = { on: { kind: 'monster', id: g.monsters.find((m) => m.alive).id } };
  assert.ok(g.plant(0, 'rally', 0, 0).ok); const no = g.plant(0, 'rally', 900, 0); assert.equal(no.ok, false); assert.match(no.why, /you have 1/);
  assert.ok(g.plant(q, 'rally', 900, 0).ok, 'a teammate still can');
  assert.ok(g.plant(0, 'event', 0, 0, { at, left: 600 }).ok); assert.equal(g.plant(0, 'event', 0, 0, { at, left: 600 }).ok, false);
  const on = { on: { kind: 'ms', id: q } };
  assert.ok(g.plant(0, 'defend', 0, 0, on).ok); assert.ok(g.plant(0, 'defend', 500, 0).ok); assert.equal(g.plant(0, 'defend', 900, 0).ok, false);
  assert.ok(g.plant(0, 'defend', 0, 0, on).ok, 'the same thing again renews it');
  assert.ok(g.plant(0, 'tp', 0, 500).ok); const mine = () => g.marks.filter((m) => m.by === 0); assert.equal(mine().length, MARK_EACH);
  const full = g.plant(0, 'tp', 0, 900); assert.equal(full.ok, false); assert.match(full.why, /5 flags/); assert.match(g.mayPlant(0, 'tp'), /5 flags/); assert.equal(g.mayPlant(q, 'tp'), null);
  assert.equal(g.plant(0, 'prime', 0, 0, prey).ok, false);
  g.unplant(0, mine().find((m) => m.kind === 'tp').id); assert.ok(g.plant(0, 'prime', 0, 0, prey).ok);
  assert.ok(g.plant(0, 'prime', 0, 0, prey).ok, 'a new target takes the old one\'s place, at five too'); assert.equal(mine().length, MARK_EACH);
});
test('taking one down: your own, or one whose planter is gone', () => {
  const g = game(), q = mate(g, 0); g.P(0).bot = false;
  const { id } = g.plant(0, 'defend', 100, 100);
  assert.equal(g.unplant(q, id).ok, false); assert.equal(g.unplant(foe(g, 0), id).ok, false);
  assert.ok(g.unplant(0, id).ok); assert.equal(g.marks.length, 0);
  const b = g.plant(0, 'defend', 100, 100).id; g.P(0).defeated = true; assert.ok(g.unplant(q, b).ok);
});
test('events: Chill only, with a time ahead, and they outlive a sleep', () => {
  assert.equal(game().plant(0, 'event', 0, 0, { at: Date.now() + 6e5, left: 600 }).ok, false);
  const g = game({ mode: 'chill' }), at = Date.now() + 6e5;
  assert.ok(g.plant(0, 'event', 0, 0, { at, left: 600, what: 'monster' }).ok);
  assert.equal(g.plant(0, 'event', 0, 0, { at, left: -5 }).ok, false);
  assert.equal(g.plant(0, 'event', 0, 0, { at, left: 8 * 86400 }).ok, false);
  assert.equal(g.marksFor(g.P(0).team, at + EVENT_AFTER * 1000 + 1).length, 0);
  const list = g.save().marks, w = wakeMarks(list, 50, at - 1000);
  assert.equal(w[0].until, 51 + EVENT_AFTER); assert.equal(wakeMarks(list, 50, at + EVENT_AFTER * 1000 + 1).length, 0);
});
test('the network: arguments rebuilt, the start counted by the server, a copy stays the same', () => {
  const a = game({ mode: 'chill' }), b = game({ mode: 'chill' }), at = Date.now() + 6e5;
  assert.equal(cleanArgs(a, 'plant', ['mine', 1, 2]), null); assert.equal(cleanArgs(a, 'plant', ['tp', 'x', 2]), null);
  const args = cleanArgs(a, 'plant', ['event', 10, 20, { at, left: 5, what: 'nonsense', x: 1 }]);
  assert.equal(args[3].what, 'meet'); assert.ok(Math.abs(args[3].left - 600) < 2); assert.equal('x' in args[3], false);
  const r = createReplica(b);
  a.plant(0, ...args); a.plant(0, 'tp', 500, 500, { on: null }); a.claim(1, a.marks[1].id);
  for (let i = 0; i < 40; i++) a.step(TICK);
  r.take({ n: 40, c: [[0, 'plant', 0, ...args], [0, 'plant', 0, 'tp', 500, 500, { on: null }], [0, 'claim', 1, a.marks[1].id]], h: [40, sum(a)] });
  while (r.step()); assert.equal(r.wrong, false); assert.equal(b.marks.length, 2);
  const c = game({ mode: 'chill' }); c.load(JSON.parse(JSON.stringify(a.save()))); assert.equal(sum(c), sum(a));
});
