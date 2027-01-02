// The daily missions (games/lms/missions.js, docs/lms/missions.md): when a set comes and goes, what counts for which, what it brings, and the server's part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALWAYS, DAY, DRAWN, REWARDS, TASKS, cleanMissions, count, deedsFor, doneOf, freshMissions, tasksOf, visit } from '../../games/lms/missions.js';
import { createLobby } from '../lms/match.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { VERSION, cleanArgs } from '../../games/lms/sync.js';
import { createGame } from '../../games/lms/rules.js';

const H = 3600000, D0 = 20000 * DAY;

test('a set lasts 24 hours from the first login, the next comes at 00:00 UTC beside it (Phex)', () => {
  const m = freshMissions(), t = D0 + 22 * H;
  assert.ok(visit(m, 'ann', t)); assert.equal(m.sets.length, 1); assert.equal(m.sets[0].until, t + DAY);
  assert.ok(!visit(m, 'ann', t + H), 'the same day: no second one');
  assert.ok(visit(m, 'ann', D0 + 24 * H + 1)); assert.equal(m.sets.length, 2, 'past midnight: both');
  assert.ok(visit(m, 'ann', t + DAY)); assert.equal(m.sets.length, 1, '24 hours are over'); assert.equal(m.sets[0].day, 20001);
  visit(m, 'ann', D0 + 5 * DAY); assert.equal(m.sets.length, 1, 'days away: only the one of today');
  const back = m.sets[0].day; m.sets = []; assert.ok(!visit(m, 'ann', back * DAY + 2 * H), 'a day brings one set, also when it is gone');
});

test('five tasks: three always, two drawn, the same for one person and day, all drawn sooner or later', () => {
  const seen = new Set(); for (let i = 0; i < 200; i++) { const m = freshMissions(); visit(m, `p${i}`, D0 + i * DAY); const ids = tasksOf(m.sets[0]).map((q) => q.id); assert.equal(new Set(ids).size, 5); assert.deepEqual(ids.slice(0, 3), ALWAYS); ids.slice(3).forEach((k) => seen.add(k)); }
  assert.deepEqual([...seen].sort(), [...DRAWN].sort());
  const a = freshMissions(), b = freshMissions(); visit(a, 'ann', D0); visit(b, 'ann', D0 + H); assert.deepEqual(a.sets[0].draw, b.sets[0].draw);
});

test('the older set is filled first, what is over goes to the next; three done bring coins, all five a treasure', () => {
  const m = freshMissions(); visit(m, 'ann', D0 + 20 * H); visit(m, 'ann', D0 + 25 * H); const now = D0 + 25 * H, [old, neu] = m.sets, goal = TASKS.haul.goal;
  count(m, 'haul', goal - 20, now); assert.deepEqual([old.n.haul, neu.n.haul], [goal - 20, undefined]);
  assert.deepEqual(count(m, 'haul', 100, now).done, ['haul']); assert.deepEqual([old.n.haul, neu.n.haul], [goal, 80]);
  assert.equal(count(m, 'nothing', 5, now), null);
  const one = freshMissions(); visit(one, 'ben', D0); const s = one.sets[0], got = [];
  for (const q of tasksOf(s)) got.push(...count(one, q.id, q.goal, D0).gifts);
  assert.deepEqual(got.map((r) => [r.need, r.coins, r.treasure]), REWARDS.map((r) => [r.need, r.coins, r.treasure])); assert.equal(doneOf(s), 5);
  assert.equal(count(one, 'feed', 2, D0), null, 'given once'); assert.equal(count(m, 'feed', 1, D0 + 9 * DAY), null, 'over is over');
  assert.deepEqual(cleanMissions(JSON.parse(JSON.stringify(m))), m); assert.deepEqual(cleanMissions({ sets: [{ day: 1, until: 5, draw: ['scan', 'scan'] }, null] }).sets, []);
});

test('what happens in the game counts for the right task', () => {
  const of = (e) => deedsFor({ pid: 4, ...e });
  assert.deepEqual(of({ type: 'unload', n: 40 }), [[4, 'haul', 40]]); assert.deepEqual(of({ type: 'whaleFed' }), [[4, 'feed', 1]]); assert.deepEqual(of({ type: 'scanned' }), [[4, 'scan', 1]]);
  assert.deepEqual(of({ type: 'mending', helps: true }), [[4, 'build', 1], [4, 'help', 1]]); assert.deepEqual(of({ type: 'mending' }), [[4, 'build', 1]]); assert.deepEqual(of({ type: 'kill' }), []);
});

test('a treasure given by the server lies with the others; no phone can ask for it', () => {
  const gal = buildGalaxy(1), g = createGame({ seed: 7, teamSize: 10, mode: 'chill', galaxy: { gal, here: gal.homes[0] } }); g.seat(0, 'Ann');
  assert.ok(g.grant(0, 'treasure', 1, 'kraken').ok); assert.deepEqual([g.P(0).treasures, g.P(0).found.kraken], [1, 1]); assert.ok(!g.grant(0, 'treasure', -1).ok);
  assert.equal(cleanArgs(g, 'grant', ['treasure', 1]), null);
});

test('online: your set comes at the login, counts what you do, gives at once, lives over a jump and in the copies, and the next comes at midnight', () => {
  let clock = D0 + 23 * H; const lobby = createLobby({ seed: () => 5, now: () => clock }), run = (s) => { for (let i = 0; i < s * 10; i++) lobby.step(0.1); };
  const ann = { got: [] }; const c = lobby.connect((t) => { const m = JSON.parse(t); ann.got.push(m); if (m.t === 'welcome') ann.token = m.token; }); const say = (m) => c.message(JSON.stringify(m)), last = () => ann.got.findLast((m) => m.t === 'missions');
  say({ t: 'hello', v: VERSION, token: null }); say({ t: 'galaxy', name: 'Ann' }); run(0.5);
  const gx = lobby.galaxy, at = () => lobby.matches.find((m) => m.seats.has(ann.token)), me = () => at().g.P(at().seats.get(ann.token).pid);
  assert.equal(last().sets.length, 1); assert.equal(last().sets[0].left, DAY / 1000);
  const ms = gx.missionsOf(ann.token); ms.sets[0].draw = ['scan', 'fair']; me().gas = 100;
  for (const id of ['whale', 'whale-calf']) say({ t: 'cmd', name: 'feed', args: [id] }); run(0.3);
  assert.equal(last().sets[0].n.feed, 2); assert.deepEqual(last().news.done, ['feed']); assert.equal(me().pts.coins, 0);
  const k = at().g.sys.bodies.findIndex((o) => o.kind === 'planet'); say({ t: 'cmd', name: 'scan', args: [k] }); run(0.3); assert.equal(last().sets[0].n.scan, 1);
  const pid = at().seats.get(ann.token).pid; at().g.events.push({ T: at().g.T, type: 'unload', pid, kind: 'ore', n: 300 }); run(0.3);
  assert.equal(me().pts.coins, 30, 'three done'); assert.deepEqual(last().news.gifts.map((r) => r.need), [3]); run(2); assert.equal(me().pts.coins, 30, 'each event once');
  clock += 2 * H; run(21); assert.equal(last().sets.length, 2, 'midnight: the next beside it'); assert.equal(last().sets[0].left, 22 * 3600);
  const next = createLobby({ seed: () => 6, now: () => clock }); next.galaxy.take(JSON.parse(JSON.stringify(gx.copy(lobby.matches)))); assert.deepEqual(next.galaxy.missionsOf(ann.token), cleanMissions(ms));
});
