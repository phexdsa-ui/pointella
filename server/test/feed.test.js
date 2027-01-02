// Feeding the space whales (games/lms/feed.js, docs/lms/whales.md): what a meal takes, when one is full, the same for server and phones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../games/lms/rules.js';
import { createLobby } from '../lms/match.js';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { VERSION, cleanArgs, sum } from '../../games/lms/sync.js';
import { FEED, podOf, whaleAt, whaleUnder, whalesOf } from '../../games/lms/feed.js';
import { XP } from '../../games/lms/levels.js';

const gal = buildGalaxy(1);
const world = (seed) => { const g = createGame({ seed, teamSize: 10, mode: 'chill', galaxy: { gal, here: gal.homes[0] } }); g.seat(0, 'Ann'); g.seat(1, 'Ben'); return g; };

test('a meal: 20 gas from your own bank, else 20 ice; then it is full for you for ten minutes', () => {
  const g = world(7), p = g.P(0), [w, calf] = podOf(g.sys).map((q) => q.id), xp = p.xp;
  assert.ok(cleanArgs(g, 'feed', [w])); assert.equal(cleanArgs(g, 'feed', [4]), null);
  p.gas = p.ice = 19; assert.match(g.feed(0, w).why, /too little of both/); assert.equal(p.gas, 19);
  p.gas = 45; p.ice = 30;
  assert.deepEqual(g.feed(0, w), { ok: true, kind: 'gas', n: FEED.n }); assert.deepEqual([p.gas, p.ice, p.xp], [25, 30, xp + XP.fed]);
  const e = g.events.find((q) => q.type === 'whaleFed'), at = whaleAt(g.sys, podOf(g.sys)[0], g.T); assert.deepEqual([e.pid, e.id, e.kind, e.x, e.y], [0, w, 'gas', at.x, at.y]);
  assert.match(g.feed(0, w).why, /hungry again in 10 min/); assert.match(g.feed(0, 'whale-blue').why, /not here/);
  p.gas = 5; assert.equal(g.feed(0, calf).kind, 'ice'); assert.equal(p.ice, 10);
  g.P(1).gas = 20; assert.ok(g.feed(1, w).ok, 'full for Ann, not for Ben');
  const h = world(7); h.load(JSON.parse(JSON.stringify(g.save()))); assert.deepEqual(h.P(0).fed, p.fed); assert.equal(sum(h), sum(g));
  p.gas = 20; g.T += FEED.full + 1; assert.ok(g.feed(0, w).ok, 'hungry again');
  assert.equal(createGame({ seed: 3, teamSize: 4 }).feed, undefined, 'only in Chill');
});

test('every system has a whale and her calf, close together; a spot on one finds it, empty space does not', () => {
  for (const seed of [1, 2, 3, 4]) {
    const g = world(seed), [w, calf] = whalesOf(g.sys); assert.deepEqual([w.id, calf.id], ['whale', 'whale-calf']);
    for (const T of [0, 500, 5000]) { g.T = T; const a = whaleAt(g.sys, w, T), b = whaleAt(g.sys, calf, T); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 900); assert.ok(whaleUnder(g, a.x, a.y)); assert.equal(whaleUnder(g, 0, 0), null); }
  }
});

test('online: the command goes to everyone in the system, and a phone\'s copy agrees', () => {
  const lobby = createLobby({ seed: () => 5 }), run = (s) => { for (let i = 0; i < s * 10; i++) lobby.step(0.1); };
  const ann = { got: [] }; const c = lobby.connect((t) => { const m = JSON.parse(t); ann.got.push(m); if (m.t === 'welcome') ann.token = m.token; }); const say = (m) => c.message(JSON.stringify(m));
  say({ t: 'hello', v: VERSION, token: null }); say({ t: 'galaxy', name: 'Ann' }); run(0.5);
  const at = lobby.matches.find((m) => m.seats.has(ann.token)), me = at.g.P(at.seats.get(ann.token).pid); me.gas = 50;
  say({ t: 'cmd', name: 'feed', args: ['whale'] }); run(0.3); assert.equal(me.gas, 30); assert.ok(me.fed.whale > at.g.T);
  say({ t: 'cmd', name: 'feed', args: ['whale'] }); assert.match(ann.got.findLast((m) => m.t === 'no').why, /full/);
});
