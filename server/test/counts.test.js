// How many play, day by day (server/lms/counts.js, docs/lms/testers.md "Player numbers"): the counter, and through the lobby.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCounts, dayOf, KEEP_DAYS } from '../lms/counts.js';
import { createLobby } from '../lms/match.js';
import { openDisk } from '../lms/disk.js';
import { VERSION } from '../../games/lms/sync.js';

const HOUR = 3600000;
const world = (at = Date.UTC(2027, 0, 2, 12)) => { const w = { at, here: [] }; w.now = () => w.at; w.run = (c, s) => { for (let i = 0; i < s; i += 5) { w.at += 5000; c.step(5, () => w.here); } }; return w; };

test('most at once and when, active after a minute, each once a day', () => {
  const w = world(), c = createCounts({ now: w.now });
  w.here = ['a', 'b']; w.run(c, 30);
  assert.equal(c.days()[0].most, 2); assert.equal(c.days()[0].active, 0, 'half a minute is a look, not a visit');
  w.here = ['a', 'b', 'c']; w.run(c, 30); const peak = w.at - 25000;
  w.here = ['a']; w.run(c, 600);
  w.here = []; w.run(c, 60); w.here = ['a']; w.run(c, 120);   // back again: still one
  assert.deepEqual(c.days(), [{ day: '2027-01-02', most: 3, at: peak, active: 2 }], 'c was here for half a minute only');
});

test('a day ends at midnight in Vienna, also in summer', () => {
  assert.equal(dayOf(Date.UTC(2027, 0, 2, 22, 59)), '2027-01-02'); assert.equal(dayOf(Date.UTC(2027, 0, 2, 23, 0)), '2027-01-03');
  assert.equal(dayOf(Date.UTC(2027, 6, 2, 22, 0)), '2027-07-03');
  const w = world(Date.UTC(2027, 0, 2, 22, 55)), c = createCounts({ now: w.now });
  w.here = ['a']; w.run(c, 600);
  assert.deepEqual(c.days().map((d) => [d.day, d.most, d.active]), [['2027-01-03', 1, 1], ['2027-01-02', 1, 1]], 'newest first, counted in both');
  assert.equal(c.days(1).length, 1);
});

test('a restart counts nobody twice, and the list of who was counted goes with the day', async () => {
  const disk = await openDisk(':memory:'), w = world();
  let c = createCounts({ disk, now: w.now });
  w.here = ['a', 'b']; w.run(c, 90); c.save();
  c = createCounts({ disk, now: w.now }); w.here = ['a', 'd']; w.run(c, 90); c.save();
  assert.equal(c.days()[0].active, 3); assert.equal(c.days()[0].most, 2);
  w.at += 24 * HOUR; c = createCounts({ disk, now: w.now });
  assert.deepEqual(disk.all('counting'), [], 'started on the next day: gone');
  w.here = ['a']; w.run(c, 90); w.at += 24 * HOUR; w.here = []; w.run(c, 5);
  assert.deepEqual(disk.all('counting'), [], 'midnight while it runs: gone too');
  assert.ok(disk.all('count').every(([, v]) => Object.keys(v).sort().join() === 'active,at,most'), 'a day is numbers only');
  for (let i = 0; i < KEEP_DAYS + 5; i++) disk.put('count', `2020-${String(i).padStart(4, '0')}`, { most: 1, at: 1, active: 1 });
  c = createCounts({ disk, now: w.now }); w.at += 24 * HOUR; w.run(c, 5);
  assert.ok(disk.all('count').length <= KEEP_DAYS + 1);
});

test('through the lobby: with the tester code only, and who only looks is nobody', async () => {
  const disk = await openDisk(':memory:'), lobby = createLobby({ disk, testerCode: '1234' });
  const phone = () => { const got = []; const c = lobby.connect((x) => got.push(JSON.parse(x))); c.message(JSON.stringify({ t: 'hello', v: VERSION })); return { got, say: (m) => c.message(JSON.stringify(m)), close: () => c.close(), last: (t) => got.filter((m) => m.t === t).at(-1) }; };
  const ann = phone(), eve = phone();
  ann.say({ t: 'quick', name: 'Ann', size: 2 });
  for (let i = 0; i < 70; i++) lobby.step(1);
  ann.say({ t: 'numbers' }); assert.equal(ann.last('numbers'), undefined, 'no tester: no answer');
  ann.say({ t: 'tester', code: '1234' }); ann.say({ t: 'numbers' });
  assert.equal(ann.last('numbers').now, 1); assert.deepEqual(ann.last('numbers').days.map((d) => [d.most, d.active]), [[1, 1]]);
  assert.equal(lobby.playersFor('nope'), null); assert.equal(lobby.playersFor('1234').days[0].active, 1);
  assert.ok(!JSON.stringify(lobby.playersFor('1234')).includes('Ann'));
  eve.close(); ann.close(); assert.equal(lobby.playersFor('1234').now, 0);
  lobby.handover(); assert.equal(disk.all('count').length, 1, 'kept when the server stops');
});
