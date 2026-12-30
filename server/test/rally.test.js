// Rallies (games/lms/rally.js, docs/lms/flags.md): joining, the leader's order, the start, breaking away, the badge on the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, defaultPlayers } from '../../games/lms/rules.js';
import { cleanArgs, sum, TICK } from '../../games/lms/sync.js';
import { RALLY_S } from '../../games/lms/rally.js';
import { createMatch } from '../lms/match.js';

const run = (g, s) => { for (let i = 0; i < s / TICK; i++) g.step(TICK); };
function game() {
  const g = createGame({ seed: 5, players: defaultPlayers(4), teamSize: 4 }); g.rocks.length = 0; g.monsters.length = 0; g.bonuses.length = 0;
  const team = g.players.filter((p) => p.team === g.P(0).team), foe = g.players.find((p) => p.team !== g.P(0).team);
  team.forEach((p, i) => { p.x = -900 + i * 600; p.y = 1200; for (const f of p.fleets) { f.x = p.x; f.y = p.y; } });
  g.players.filter((p) => p.team !== g.P(0).team).forEach((p, i) => { p.x = i * 700 - 2500; p.y = -4500; for (const f of p.fleets) { f.x = p.x; f.y = p.y; } });
  assert.ok(g.plant(0, 'rally', 0, 0).ok);
  return { g, m: g.marks[0], me: team[0], a: team[1], b: team[2], foe };
}
const to = (p) => ({ kind: 'ms', id: p.id });

test('joining: every player has a place of their own at the flag, one rally each', () => {
  const { g, m, me, a, foe } = game();
  assert.equal(g.join(foe.id, m.id).ok, false);
  assert.equal(g.join(me.id, m.id).sent, 5); g.join(a.id, m.id); g.join(a.id, m.id);
  assert.deepEqual(m.in.map((i) => [i.pid, i.k]), [[me.id, 0], [a.id, 1]]);
  run(g, 40);
  const fs = [...me.fleets, ...a.fleets]; assert.ok(fs.every((f) => f.state === 'hold' && f.rally === m.id));
  for (const p of fs) for (const q of fs) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 80, 'nobody on anybody');
  g.plant(a.id, 'rally', 3000, 1000); g.join(a.id, g.marks[1].id);
  assert.deepEqual(m.in.map((i) => i.pid), [me.id]); assert.equal(g.rallyOf(a.id).id, g.marks[1].id);
});
test('with the fleets you picked: only these; later ones close up into the same wedge; the flag counts who is there', () => {
  const { g, m, me } = game(), ids = me.fleets.map((f) => f.id);
  assert.equal(g.join(me.id, m.id, ids.slice(0, 2)).sent, 2); assert.deepEqual(me.fleets.map((f) => f.rally === m.id), [true, true, false, false, false]);
  assert.deepEqual(g.rallyCount(m), { players: 1, fleets: 2, there: 0 }); run(g, 40); assert.deepEqual(g.rallyCount(m), { players: 1, fleets: 2, there: 2 });
  assert.ok(g.join(me.id, m.id, [ids[3]]).ok); assert.equal(g.rallyCount(m).fleets, 3); run(g, 40);
  const fs = me.fleets.filter((f) => f.rally === m.id); for (const p of fs) for (const q of fs) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 80, 'nobody on anybody');
  assert.deepEqual(cleanArgs(g, 'join', [m.id, ids]), [m.id, ids]); assert.deepEqual(cleanArgs(g, 'join', [m.id]), [m.id]); assert.equal(cleanArgs(g, 'join', [m.id, ['x']]), null);
});
test('an order of your own takes those fleets out; with the last one you are out', () => {
  const { g, m, me } = game(); g.join(me.id, m.id);
  g.send(me.id, [me.fleets[0].id], { kind: 'home' }); run(g, 0.1); assert.equal(m.in.length, 1); assert.equal(me.fleets.filter((f) => f.rally === m.id).length, 4);
  g.send(me.id, me.fleets.map((f) => f.id), { kind: 'point', x: 500, y: 500 }); run(g, 0.1); assert.equal(m.in.length, 0);
});
test('only a leader in the rally orders it, on an enemy; it starts after 5 s, all at one speed', () => {
  const { g, m, me, a, foe } = game(); g.join(me.id, m.id); g.join(a.id, m.id); run(g, 40);
  assert.equal(g.rallyAttack(me.id, to(foe)).ok, false); g.leader(me.id, true);
  assert.equal(g.rallyAttack(me.id, to(a)).ok, false);
  assert.ok(g.rallyAttack(me.id, to(foe)).ok); assert.ok(g.events.some((e) => e.type === 'rallyAttack' && e.by === me.id));
  assert.equal(g.join(g.players.find((p) => p.team === me.team && !m.in.some((i) => i.pid === p.id)).id, m.id).ok, false);
  run(g, RALLY_S - 0.5); assert.equal(g.forms.length, 0);
  run(g, 1); assert.equal(g.forms.length, 1); assert.equal(g.marks.length, 0);
  const q = g.forms[0], fs = [...me.fleets, ...a.fleets]; assert.equal(q.rally, m.id); assert.equal(q.at.length, 10);
  assert.equal(new Set(fs.map((f) => g.speedOf(f))).size, 1);
  run(g, 15); const d = fs.map((f) => Math.hypot(f.x - q.x, f.y - q.y)); assert.ok(Math.max(...d) < 1100, `they stay together: ${Math.max(...d)}`);
});
test('all have tapped Go: it starts at once', () => {
  const { g, m, me, a, foe } = game(); g.join(me.id, m.id); g.join(a.id, m.id); g.leader(me.id, true); g.rallyAttack(me.id, to(foe));
  run(g, 1); assert.equal(g.forms.length, 0); g.go(a.id); run(g, 0.1); assert.equal(g.forms.length, 1);
});
test('a second attack on the same target breaks that player away at full speed, the others fly on', () => {
  const { g, m, me, a, foe } = game(); g.join(me.id, m.id); g.join(a.id, m.id); run(g, 30); g.leader(me.id, true); g.rallyAttack(me.id, to(foe)); g.go(a.id); run(g, 3);
  const slow = g.speedOf(a.fleets.find((f) => f.type === 'dart')), r = g.send(a.id, a.fleets.map((f) => f.id), to(foe));
  assert.ok(r.broke); run(g, 0.1);
  assert.ok(g.speedOf(a.fleets.find((f) => f.type === 'dart')) > slow); assert.ok(a.fleets.every((f) => f.form == null)); assert.ok(me.fleets.every((f) => f.form === g.forms[0].id));
});
test('called off, or the target gone: the rally stands on', () => {
  const { g, m, me, a, foe } = game(); g.join(me.id, m.id); g.join(a.id, m.id); g.leader(me.id, true);
  g.rallyAttack(me.id, to(foe)); assert.equal(g.callOff(a.id).ok, false); assert.ok(g.callOff(me.id).ok); assert.equal(m.attack, null);
  g.rallyAttack(me.id, to(foe)); foe.defeated = true; run(g, 0.1); assert.equal(m.attack, null); assert.equal(g.marks.length, 1); assert.equal(m.in.length, 2);
});
test('messages: checked, the badge never comes from a phone; a copy goes on the same', () => {
  const { g, m, me, a, foe } = game();
  assert.equal(cleanArgs(g, 'leader', [true]), null); assert.equal(cleanArgs(g, 'rallyAttack', [{ kind: 'point', x: 0, y: 0 }]), null);
  assert.deepEqual(cleanArgs(g, 'rallyAttack', [to(foe)]), [to(foe)]); assert.deepEqual(cleanArgs(g, 'send', [[1], to(foe), { rally: true }]), [[1], to(foe)]);
  g.join(me.id, m.id); g.join(a.id, m.id); g.leader(me.id, true); run(g, 10); g.rallyAttack(me.id, to(foe)); run(g, 2);
  const c = createGame({ seed: 5, players: defaultPlayers(4), teamSize: 4 }); c.rocks.length = 0; c.load(JSON.parse(JSON.stringify(g.save())));
  for (let i = 0; i < 12; i++) { run(g, 1); run(c, 1); assert.equal(sum(c), sum(g), `second ${i}`); } assert.equal(c.forms.length, 1);
});
test('the badge on the server: testers and the people on its list', () => {
  const on = new Set(['t']), M = createMatch({ size: 2, seed: 3, tester: (t) => on.has(t), leads: (t) => t === 'l' });
  const say = () => {}; for (const t of ['t', 'l', 'x']) M.join(t, say, t, t === 'x' ? 1 : 0);
  const L = (t) => !!M.g.P(M.seats.get(t)?.pid)?.leader;
  assert.deepEqual(['t', 'l'].map(L), [true, true]); if (M.seats.get('x')) assert.equal(L('x'), false);
  on.delete('t'); M.testerNews('t'); assert.equal(L('t'), false);
});
